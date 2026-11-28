'use client'

import { usePathname, useRouter } from 'next/navigation'
import { X } from 'lucide-react'
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'

import { useReducedMotionSafe } from '@/components/motion/use-reduced-motion-safe'
import { Button } from '@/components/ui/button'
import { useInvoices } from '@/lib/demo/hooks'
import { cn } from '@/lib/utils'

import { caption, FALLBACK_TARGET, TOUR_STEPS } from './steps'
import { markTourSeen, useTourSeen } from './tour-storage'

interface TourContextValue {
  active: boolean
  start: () => void
  /** First visit, no tour running: the shell shows the invitation. */
  invite: boolean
  dismissInvite: () => void
}

const TourContext = createContext<TourContextValue>({ active: false, start: () => {}, invite: false, dismissInvite: () => {} })

/** Start the guided tour from anywhere inside the demo shell. */
export function useTour(): TourContextValue {
  return useContext(TourContext)
}

interface Rect {
  top: number
  left: number
  width: number
  height: number
}

const PAD = 6

function visible(el: Element): boolean {
  const r = el.getBoundingClientRect()
  return r.width > 0 && r.height > 0
}

function findTarget(selectors: string[], allowFallback: boolean): HTMLElement | null {
  for (const s of selectors) {
    const el = Array.from(document.querySelectorAll<HTMLElement>(s)).find(visible)
    if (el) return el
  }
  return allowFallback ? document.querySelector<HTMLElement>(FALLBACK_TARGET) : null
}

const GAP = 12
const EDGE = 16
/** Clears the sticky demo strip and top bar. */
const TOP = 112

function overlaps(a: Rect, b: Rect): boolean {
  return a.left < b.left + b.width && b.left < a.left + a.width && a.top < b.top + b.height && b.top < a.top + a.height
}

/**
 * Where the caption card goes on wide screens: beside or under the spotlight, never over it or over
 * anything the page marks with data-tour-avoid (the key figures). null keeps it in the corner.
 */
function placeCard(spot: Rect, card: { width: number; height: number }, target: HTMLElement): { top: number; left: number } | null {
  const vw = window.innerWidth
  const vh = window.innerHeight
  const avoid = Array.from(document.querySelectorAll<HTMLElement>('[data-tour-avoid]'))
    .filter((el) => !el.contains(target) && !target.contains(el) && visible(el))
    .map((el) => {
      const r = el.getBoundingClientRect()
      return { top: r.top, left: r.left, width: r.width, height: r.height }
    })
  const clampX = (x: number) => Math.min(Math.max(EDGE, x), vw - card.width - EDGE)
  const clampY = (y: number) => Math.min(Math.max(TOP, y), vh - card.height - EDGE)
  const below = spot.top + spot.height + GAP
  const candidates = [
    { top: below, left: clampX(spot.left) },
    { top: clampY(spot.top), left: spot.left + spot.width + GAP },
    { top: spot.top - GAP - card.height, left: clampX(spot.left) },
    { top: clampY(spot.top), left: spot.left - GAP - card.width },
    // Under whatever is in the way below the spotlight.
    ...avoid.filter((a) => a.top >= spot.top).map((a) => ({ top: a.top + a.height + GAP, left: clampX(spot.left) })),
    { top: vh - card.height - 24, left: vw - card.width - 24 },
  ]
  for (const c of candidates) {
    const box = { ...c, width: card.width, height: card.height }
    const fits = c.left >= EDGE && c.left + card.width <= vw - EDGE && c.top >= TOP && c.top + card.height <= vh - EDGE
    if (fits && !overlaps(box, spot) && !avoid.some((a) => overlaps(box, a))) return c
  }
  return null
}

/** A Radix dialog, sheet or menu is open on top of the page: let it handle Escape. */
function layerOpen(): boolean {
  return !!document.querySelector('[role="dialog"][data-state="open"], [role="alertdialog"][data-state="open"], [role="menu"][data-state="open"]')
}

/**
 * Five steps across the demo with a spotlight on a real element. The page stays usable
 * underneath (the spotlight does not catch clicks), so step 3 can wait for the visitor
 * to mark an invoice paid.
 */
export function TourProvider({ children }: { children: ReactNode }) {
  const router = useRouter()
  const pathname = usePathname()
  const seen = useTourSeen()
  const invoices = useInvoices()
  const [index, setIndex] = useState<number | null>(null)
  const [watchId, setWatchId] = useState<string | null>(null)
  const [paid, setPaid] = useState(false)
  const opener = useRef<HTMLElement | null>(null)

  // The most overdue invoice first; with nothing overdue, any that is still waiting.
  const unpaid = useMemo(() => {
    const overdue = invoices.filter((r) => r.status === 'overdue').sort((x, y) => x.invoice.dueDate.localeCompare(y.invoice.dueDate))
    return overdue[0] ?? invoices.find((r) => r.status === 'sent')
  }, [invoices])
  const watched = watchId ? invoices.find((r) => r.invoice.id === watchId) : undefined

  // The invoice picked at step 3 was paid (in this tab or another): remember it for the tax caption.
  if (watched?.status === 'paid' && !paid) setPaid(true)

  const start = useCallback(() => {
    opener.current = document.activeElement instanceof HTMLElement ? document.activeElement : null
    setWatchId(null)
    setPaid(false)
    setIndex(0)
  }, [])

  const close = useCallback((how: 'done' | 'dismissed') => {
    setIndex(null)
    markTourSeen(how)
    const back = opener.current
    opener.current = null
    if (back?.isConnected) back.focus({ preventScroll: true })
  }, [])

  const go = useCallback(
    (next: number) => {
      if (next >= TOUR_STEPS.length) return close('done')
      if (TOUR_STEPS[next].id === 'invoices' && !watchId) setWatchId(unpaid?.invoice.id ?? null)
      setIndex(Math.max(0, next))
    },
    [close, watchId, unpaid],
  )

  const invite = seen === false && index === null
  const dismissInvite = useCallback(() => markTourSeen('dismissed'), [])
  const value = useMemo(() => ({ active: index !== null, start, invite, dismissInvite }), [index, start, invite, dismissInvite])
  const step = index === null ? null : TOUR_STEPS[index]

  // Each step lives on its own page.
  useEffect(() => {
    if (step && pathname !== step.path) router.push(step.path)
  }, [step, pathname, router])

  return (
    <TourContext.Provider value={value}>
      {children}
      {step && index !== null && (
        <TourStepView
          key="tour"
          index={index}
          onPage={pathname === step.path}
          text={caption(step.id, { paid, hasUnpaid: !!unpaid || !!watched, overdue: (watched ?? unpaid)?.status === 'overdue' })}
          waiting={step.id === 'invoices' && !!watchId && !paid}
          onBack={() => go(index - 1)}
          onNext={() => go(index + 1)}
          onClose={() => close(index === TOUR_STEPS.length - 1 ? 'done' : 'dismissed')}
        />
      )}
    </TourContext.Provider>
  )
}

interface StepViewProps {
  index: number
  onPage: boolean
  text: string
  /** Step 3 before the invoice is paid: "Next" reads "Skip this step". */
  waiting: boolean
  onBack: () => void
  onNext: () => void
  onClose: () => void
}

function TourStepView({ index, onPage, text, waiting, onBack, onNext, onClose }: StepViewProps) {
  const step = TOUR_STEPS[index]
  const reduced = useReducedMotionSafe()
  const cardRef = useRef<HTMLDivElement>(null)
  const nextRef = useRef<HTMLButtonElement>(null)
  const last = index === TOUR_STEPS.length - 1
  // Results are tagged with the step they belong to, so a new step starts clean without resetting state.
  const stepKey = onPage ? step.id : null
  const [found, setFound] = useState<{ key: string; el: HTMLElement } | null>(null)
  const target = found && found.key === stepKey ? found.el : null
  const [measured, setMeasured] = useState<{ el: HTMLElement; rect: Rect } | null>(null)
  const rect = measured && measured.el === target ? measured.rect : null
  const [cardSize, setCardSize] = useState<{ width: number; height: number } | null>(null)

  // Find the step's element once its page has rendered; fall back to the page heading.
  useEffect(() => {
    if (!stepKey) return
    let tries = 0
    let timer = 0
    const look = () => {
      const el = findTarget(step.targets, tries >= 30)
      if (el) {
        setFound({ key: stepKey, el })
        el.scrollIntoView({ block: 'center', behavior: reduced ? 'auto' : 'smooth' })
        return
      }
      tries++
      timer = window.setTimeout(look, 100)
    }
    timer = window.setTimeout(look, 0)
    return () => window.clearTimeout(timer)
  }, [step, stepKey, reduced])

  // Follow the element while the page scrolls, resizes or re-renders.
  useEffect(() => {
    if (!target || !stepKey) return
    let frame = 0
    const tick = () => {
      const el = target.isConnected ? target : findTarget(step.targets, true)
      if (el && el !== target) {
        setFound({ key: stepKey, el })
        return
      }
      if (el) {
        const r = el.getBoundingClientRect()
        const next = { top: Math.round(r.top) - PAD, left: Math.round(r.left) - PAD, width: Math.round(r.width) + PAD * 2, height: Math.round(r.height) + PAD * 2 }
        setMeasured((prev) =>
          prev && prev.el === el && prev.rect.top === next.top && prev.rect.left === next.left && prev.rect.width === next.width && prev.rect.height === next.height
            ? prev
            : { el, rect: next },
        )
      }
      frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [target, step, stepKey])

  useEffect(() => {
    const card = cardRef.current
    if (!card) return
    const ro = new ResizeObserver(([entry]) => {
      const box = entry.borderBoxSize?.[0]
      setCardSize(box ? { width: box.inlineSize, height: box.blockSize } : { width: card.offsetWidth, height: card.offsetHeight })
    })
    ro.observe(card)
    return () => ro.disconnect()
  }, [])

  // Card next to the spotlight on wide screens; pinned to a corner (or the bottom on phones) otherwise.
  const cardPos = rect && cardSize && target && window.innerWidth >= 640 ? placeCard(rect, cardSize, target) : null

  // Focus the primary button when the tour opens; it stays there from step to step.
  useEffect(() => {
    nextRef.current?.focus({ preventScroll: true })
  }, [])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !layerOpen()) {
        onClose()
      }
    }
    // Capture phase: runs before an open sheet or dialog handles the same Escape and closes itself.
    window.addEventListener('keydown', onKey, true)
    return () => window.removeEventListener('keydown', onKey, true)
  }, [onClose])

  return (
    <>
      {rect && (
        <div
          aria-hidden="true"
          className={cn(
            'pointer-events-none fixed z-40 rounded-md outline-2 outline-offset-2 outline-brand',
            'shadow-[0_0_0_9999px_var(--overlay)]',
            !reduced && 'transition-[top,left,width,height] duration-300 ease-out',
          )}
          style={{ top: rect.top, left: rect.left, width: rect.width, height: rect.height }}
        />
      )}
      <div
        ref={cardRef}
        role="dialog"
        aria-modal="false"
        aria-labelledby="tour-title"
        aria-describedby="tour-text"
        className={cn(
          'fixed inset-x-3 bottom-3 z-40 rounded-md border border-border bg-popover p-5 text-popover-foreground shadow-elevated sm:inset-x-auto sm:right-6 sm:bottom-6 sm:w-[23rem]',
          cardPos && 'sm:right-auto sm:bottom-auto',
        )}
        style={cardPos ? { top: cardPos.top, left: cardPos.left } : undefined}
      >
        <div className="flex items-center justify-between gap-3">
          <p className="t-label text-muted-foreground">
            Tour · {index + 1} of {TOUR_STEPS.length}
          </p>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close the tour"
            className="-m-2 flex size-9 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          >
            <X className="size-4" />
          </button>
        </div>
        <ol aria-hidden="true" className="mt-3 flex gap-1">
          {TOUR_STEPS.map((s, i) => (
            <li
              key={s.id}
              className={cn('h-[2px] flex-1 transition-colors duration-200', i === index ? 'bg-brand' : i < index ? 'bg-foreground' : 'bg-border')}
            />
          ))}
        </ol>
        <div aria-live="polite">
          <h2 id="tour-title" className="mt-5 text-lg leading-snug font-medium tracking-[-0.015em]">
            {step.title}
          </h2>
          <p id="tour-text" className="mt-2 text-sm leading-relaxed text-pretty text-muted-foreground">
            {text}
          </p>
        </div>
        <div className="mt-5 flex items-center gap-2">
          {index > 0 && (
            <Button type="button" variant="ghost" onClick={onBack} className="-ml-3 h-11 sm:h-9">
              Back
            </Button>
          )}
          <button
            type="button"
            onClick={onClose}
            className="min-h-11 px-1 text-sm text-muted-foreground underline-offset-4 transition-colors hover:text-foreground hover:underline sm:min-h-9"
          >
            Skip tour
          </button>
          <Button ref={nextRef} type="button" variant={waiting ? 'outline' : 'default'} onClick={onNext} className="ml-auto h-11 px-5 sm:h-9 sm:px-4">
            {last ? 'Finish' : waiting ? 'Skip this step' : 'Next'}
          </Button>
        </div>
      </div>
    </>
  )
}

/**
 * First visit only. It sits in the layout (the sidebar on wide screens, under the top bar
 * otherwise) rather than floating, so it never covers the page. Dismissed for good with the X.
 */
export function TourInvite({ layout = 'row', className }: { layout?: 'row' | 'stack'; className?: string }) {
  const { invite, start, dismissInvite } = useTour()
  if (!invite) return null
  const dismiss = (
    <button
      type="button"
      onClick={dismissInvite}
      aria-label="Dismiss the tour invitation"
      className={cn(
        'flex size-11 shrink-0 items-center justify-center rounded-full text-muted-foreground transition-colors duration-150 hover:bg-muted hover:text-foreground',
        layout === 'stack' && 'absolute top-1.5 right-1.5 size-9',
      )}
    >
      <X aria-hidden="true" className="size-4" />
    </button>
  )
  return (
    <aside
      aria-label="Guided tour"
      className={cn(
        'relative rounded-md border border-border bg-popover text-sm text-popover-foreground shadow-elevated motion-safe:animate-in motion-safe:fade-in motion-safe:duration-200',
        layout === 'row' ? 'flex items-center gap-2 py-1 pr-1 pl-4' : 'p-4',
        className,
      )}
    >
      {layout === 'row' ? (
        <p className="min-w-0 flex-1 text-muted-foreground">
          New here?{' '}
          <button
            type="button"
            onClick={start}
            className="min-h-11 font-medium text-foreground underline decoration-brand decoration-2 underline-offset-4 transition-colors duration-150 hover:text-brand"
          >
            Take the 60-second tour
          </button>
        </p>
      ) : (
        <>
          <p className="pr-8 text-[13px] leading-snug text-muted-foreground">New here? See the demo in five steps.</p>
          <Button type="button" size="sm" onClick={start} className="mt-3 w-full">
            Take the 60-second tour
          </Button>
        </>
      )}
      {dismiss}
    </aside>
  )
}
