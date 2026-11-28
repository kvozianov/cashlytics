'use client'

import { useEffect, useLayoutEffect, useRef, type CSSProperties } from 'react'

import { money, moneyCompact, signedMoney } from '@/lib/demo/format'
import type { FieldStats } from '@/lib/field/data'
import type { FieldLayout, FieldStateName } from '@/lib/field/layouts'
import { cn } from '@/lib/utils'

import { toStateIndex, useFieldController, useFieldSnapshot } from './context'

const LABEL = 'font-mono text-[11px] leading-[1.35] font-normal tracking-[0.04em] uppercase'
const FIGURE = 'font-sans font-medium tabular-nums tracking-[-0.02em]'
const BRAND: CSSProperties = { color: 'var(--brand, #1D2BFF)' }

/** Stage space → a position in the stage box, using the stage's live aspect ratio. */
function at(x: number, y: number, aspect: number): CSSProperties {
  return { left: `calc((${x} / var(--field-aspect, ${aspect}) + 1) * 50%)`, top: `${((1 - y) / 2) * 100}%` }
}

function widthOf(w: number, aspect: number): string {
  return `calc(${w} / var(--field-aspect, ${aspect}) * 50%)`
}

/** Width from stage x to the right edge of the stage. */
function toRightEdge(x: number, aspect: number): string {
  return `calc((1 - ${x} / var(--field-aspect, ${aspect})) * 50%)`
}

function shortLabel(label: string): string {
  if (label === 'Tax payments') return 'Tax paid'
  return label.split('&')[0].trim()
}

// for columns narrower than a short name: a few letters each
const TINY: Record<string, string> = {
  housing: 'Rent',
  groceries: 'Groc.',
  insurance: 'Insur.',
  'tax-payment': 'Tax',
  dining: 'Dining',
  workspace: 'Space',
  equipment: 'Equip.',
  software: 'Softw.',
  subscriptions: 'Subs.',
  transport: 'Transp.',
  utilities: 'Util.',
  'phone-internet': 'Phone',
  entertainment: 'Fun',
  education: 'Educ.',
  shopping: 'Shop.',
  marketing: 'Mktg.',
  'professional-services': 'Prof.',
  'business-insurance': 'Insur.',
  'health-fitness': 'Health',
  'personal-care': 'Care',
  gifts: 'Gifts',
  debt: 'Loans',
  fees: 'Fees',
  supplies: 'Stock',
  other: 'Other',
}

/** A column name of at most seven letters, for very narrow columns. */
export function tinyLabel(key: string, label: string): string {
  if (TINY[key]) return TINY[key]
  const word = shortLabel(label).split(' ')[0]
  return word.length <= 6 ? word : `${word.slice(0, 4)}.`
}

/**
 * HTML labels laid over a settled figure: column names and totals, block amounts, the score
 * and weak points, the table rows. Each set fades with its state and follows the pointer
 * tilt. Pass `state` to render one set; leave it out to render every set.
 */
export function FieldLabels({ state, className }: { state?: FieldStateName | number; className?: string }) {
  const c = useFieldController()
  const { ready, stats, layouts } = useFieldSnapshot()
  const rootRef = useRef<HTMLDivElement>(null)
  const tiltRef = useRef<HTMLDivElement>(null)
  const only = state === undefined ? null : toStateIndex(state)

  useEffect(() => {
    const box = { x: NaN, y: NaN, w: NaN, h: NaN }
    const tilt = { x: NaN, y: NaN, h: NaN }
    const opacities = new Map<Element, number>()
    return c.onFrame(() => {
      const root = rootRef.current
      const inner = tiltRef.current
      if (!root || !inner) return
      const s = c.stage
      if (s.x !== box.x || s.y !== box.y || s.width !== box.w || s.height !== box.h) {
        box.x = s.x
        box.y = s.y
        box.w = s.width
        box.h = s.height
        // labels are placed in stage units over the stage's real aspect, like the dashes
        root.style.setProperty('--field-aspect', String(s.width / s.height))
        if (!c.local) {
          root.style.transform = `translate3d(${s.x}px, ${s.y}px, 0)`
          root.style.width = `${s.width}px`
          root.style.height = `${s.height}px`
        }
      }
      // follow the camera's pointer tilt, so labels stay on their dashes
      if (Math.abs(c.tiltX - tilt.x) > 0.01 || Math.abs(c.tiltY - tilt.y) > 0.01 || s.height !== tilt.h) {
        tilt.x = c.tiltX
        tilt.y = c.tiltY
        tilt.h = s.height
        inner.style.transform = `perspective(${Math.round(s.height * 1.5)}px) rotateX(${(-c.tiltY).toFixed(2)}deg) rotateY(${(-c.tiltX).toFixed(2)}deg)`
      }
      for (const el of inner.children) {
        const k = Number((el as HTMLElement).dataset.fieldState)
        const p = c.presence(k)
        const o = p < 0.01 ? 0 : p > 0.99 ? 1 : Math.round(p * 1000) / 1000
        if (opacities.get(el) === o) continue
        opacities.set(el, o)
        const style = (el as HTMLElement).style
        style.opacity = String(o)
        style.visibility = o === 0 ? 'hidden' : 'visible'
      }
    })
  }, [c])

  if (!ready || !stats || !layouts) return null
  const show = (k: number) => only === null || only === k

  return (
    <div
      ref={rootRef}
      className={cn('pointer-events-none @container', c.local ? 'absolute inset-0' : 'fixed top-0 left-0 z-0', className)}
    >
      <div ref={tiltRef} className="absolute inset-0 will-change-transform">
        {show(2) && <SortedLabels layout={layouts[2]} />}
        {show(3) && <SplitLabels layout={layouts[3]} stats={stats} />}
        {show(4) && <DialLabels layout={layouts[4]} stats={stats} />}
        {show(5) && <RowLabels layout={layouts[5]} />}
      </div>
    </div>
  )
}

function Group({ state, children, ref }: { state: number; children: React.ReactNode; ref?: React.Ref<HTMLDivElement> }) {
  return (
    <div ref={ref} data-field-state={state} className="absolute inset-0" style={{ opacity: 0, visibility: 'hidden' }}>
      {children}
    </div>
  )
}

/**
 * Every `[data-fit]` element in `group` shows the first of its `[data-fit-form]` children that
 * fits its box (no word wider than the box, at most `data-fit-lines` lines, default 1) and hides
 * the rest; the last form is the fallback. Re-measured when the group resizes and when fonts load.
 */
function useFit(group: React.RefObject<HTMLDivElement | null>, deps: unknown) {
  useLayoutEffect(() => {
    const box = group.current
    if (!box) return
    const fit = () => {
      for (const el of box.querySelectorAll<HTMLElement>('[data-fit]')) {
        const forms = Array.from(el.querySelectorAll<HTMLElement>('[data-fit-form]'))
        if (!forms.length) continue
        const lines = Number(el.dataset.fit) || 1
        const lh = parseFloat(getComputedStyle(el).lineHeight) || 14
        let chosen = forms.length - 1
        for (const f of forms) f.style.display = 'none'
        for (let k = 0; k < forms.length - 1; k++) {
          forms[k].style.display = ''
          const fits = el.scrollWidth <= el.clientWidth + 0.5 && el.scrollHeight <= lh * lines + 1
          forms[k].style.display = 'none'
          if (fits) {
            chosen = k
            break
          }
        }
        forms[chosen].style.display = ''
      }
    }
    fit()
    const ro = new ResizeObserver(fit)
    ro.observe(box)
    let live = true
    document.fonts?.ready.then(() => live && fit())
    return () => {
      live = false
      ro.disconnect()
    }
  }, [group, deps])
}

/**
 * Column names and totals. Every label is one column pitch wide (minus a gutter) and shows the
 * longest form of the name that fits it (the full name on up to two lines, the short name, or
 * a few letters) and the total in full or compact; all columns use the same type size.
 */
function SortedLabels({ layout }: { layout: FieldLayout }) {
  const groupRef = useRef<HTMLDivElement>(null)
  useFit(groupRef, layout)
  const cols = layout.anchors.columns ?? []
  const a = layout.aspect
  const pitch = cols.length > 1 ? cols[1].x - cols[0].x : 0.3
  const width = `calc(${widthOf(pitch, a)} - 10px)`
  return (
    <Group state={2} ref={groupRef}>
      {cols.map((col, i) => (
        <div
          key={col.key}
          className="@container/col absolute pt-2.5"
          // the last label stops short of the stage's edge
          style={{ ...at(col.x, col.baseline, a), width: i === cols.length - 1 ? `min(${width}, ${toRightEdge(col.x, a)} - 6px)` : width }}
        >
          {/* two lines reserved, so every total sits on one line across the columns */}
          <p data-fit="2" className={cn(LABEL, 'line-clamp-2 min-h-[2lh] text-[10px] tracking-normal text-muted-foreground @[4.5rem]/col:text-[11px] @[4.5rem]/col:tracking-[0.04em]')}>
            {col.label !== shortLabel(col.label) && <span data-fit-form>{col.label}</span>}
            <span data-fit-form>{shortLabel(col.label)}</span>
            <span data-fit-form>{tinyLabel(col.key, col.label)}</span>
          </p>
          <p data-fit className={cn(FIGURE, 'mt-0.5 text-[13px] whitespace-nowrap text-foreground @[4.5rem]/col:text-[15px]')}>
            <span data-fit-form>{money(col.total, { whole: true })}</span>
            <span data-fit-form>{moneyCompact(col.total)}</span>
          </p>
        </div>
      ))}
    </Group>
  )
}

/**
 * Spent · tax · yours under their squares. Each label may run as far as the next square; the
 * tax label shortens to "Tax" where "Tax to set aside" would wrap. The last one sits at its
 * square and is nudged back inside the stage if its amount is wider than the room left. The
 * "Illustrative" tag rides on top of the blue square, so nothing hangs below the plate.
 */
function SplitLabels({ layout, stats }: { layout: FieldLayout; stats: FieldStats }) {
  const groupRef = useRef<HTMLDivElement>(null)
  useFit(groupRef, layout)
  useKeepInside(groupRef, layout)
  const blocks = layout.anchors.blocks ?? []
  const a = layout.aspect
  const tax = blocks.find((b) => b.key === 'tax' && !b.empty)
  return (
    <Group state={3} ref={groupRef}>
      {blocks.map((b, i) => {
        const next = blocks[i + 1]
        return (
          <div
            key={b.key}
            data-keep-inside={next ? undefined : 'start'}
            className={cn('absolute pt-2 @[30rem]:pt-3', !next && 'w-max')}
            style={next ? { ...at(b.x, b.y, a), width: `calc(${widthOf(next.x - b.x, a)} - 8px)` } : at(b.x, b.y, a)}
          >
            <div>
              {b.key === 'tax' ? (
                <p data-fit className={cn(LABEL, 'text-muted-foreground')}>
                  <span data-fit-form>Tax to set aside</span>
                  <span data-fit-form>Tax</span>
                </p>
              ) : (
                <p className={cn(LABEL, 'text-muted-foreground')}>{b.label}</p>
              )}
              <p className={cn(FIGURE, 'mt-0.5 text-[clamp(14px,4.6cqw,22px)] leading-[1.15] whitespace-nowrap @[30rem]:mt-1')} style={b.key === 'tax' ? BRAND : undefined}>
                {money(b.amount, { whole: true })}
              </p>
            </div>
          </div>
        )
      })}
      {tax && (
        <p
          className={cn(LABEL, 'absolute -translate-y-full rounded-full border border-current px-1.5 text-[9.5px] leading-[1.5] text-muted-foreground')}
          style={{ ...at(tax.x, tax.y + tax.size, a), marginTop: -5 }}
        >
          Illustrative
        </p>
      )}
      <p className={cn(LABEL, 'absolute text-muted-foreground')} style={{ ...at(blocks[0]?.x ?? 0, (blocks[0]?.y ?? 0) + Math.max(...blocks.map((b) => b.size), 0), a), transform: 'translateY(-100%)', paddingBottom: 10 }}>
        {stats.split.year} so far · {money(stats.split.income, { whole: true })} in
      </p>
    </Group>
  )
}

/**
 * Nudges every `[data-keep-inside]` child of `group` back inside it (with a small inset), by
 * translating its first child. The attribute says how the element is anchored: `left` (its
 * right edge on the anchor, centred vertically), `right` (its left edge, centred vertically) or
 * `start` (its top-left corner).
 */
function useKeepInside(group: React.RefObject<HTMLDivElement | null>, deps: unknown) {
  useLayoutEffect(() => {
    const box = group.current
    if (!box) return
    const inset = 6
    const fit = () => {
      const W = box.clientWidth
      const H = box.clientHeight
      for (const el of box.querySelectorAll<HTMLElement>('[data-keep-inside]')) {
        const inner = el.firstElementChild as HTMLElement | null
        if (!inner) continue
        // layout boxes (offset*) ignore the transforms: the pointer tilt and the anchoring translate
        const mode = el.dataset.keepInside
        const w = el.offsetWidth
        const h = el.offsetHeight
        const left = el.offsetLeft - (mode === 'left' ? w : 0)
        const top = el.offsetTop - (mode === 'start' ? 0 : h / 2)
        const dx = Math.max(0, inset - left) + Math.min(0, W - inset - (left + w))
        const dy = Math.max(0, inset - top) + Math.min(0, H - inset - (top + h))
        inner.style.transform = dx || dy ? `translate(${Math.round(dx)}px, ${Math.round(dy)}px)` : ''
      }
    }
    fit()
    const ro = new ResizeObserver(fit)
    ro.observe(box)
    for (const el of box.querySelectorAll('[data-keep-inside]')) ro.observe(el)
    let live = true
    document.fonts?.ready.then(() => live && fit())
    return () => {
      live = false
      ro.disconnect()
    }
  }, [group, deps])
}

function DialLabels({ layout, stats }: { layout: FieldLayout; stats: FieldStats }) {
  const dial = layout.anchors.dial
  const groupRef = useRef<HTMLDivElement>(null)
  useKeepInside(groupRef, layout)
  if (!dial) return null
  const a = layout.aspect
  return (
    <Group state={4} ref={groupRef}>
      <div className="absolute -translate-x-1/2 -translate-y-1/2 text-center" style={at(dial.cx, dial.cy, a)}>
        <p className={cn(FIGURE, 'text-[clamp(2.25rem,14cqw,6.5rem)] leading-[0.9] tracking-[-0.045em] @max-[34rem]:text-[2.25rem]')}>{dial.score}</p>
        <p className={cn(LABEL, 'mt-2 text-muted-foreground @max-[34rem]:mt-1 @max-[34rem]:text-[10px]')}>
          of 100<span className="hidden @[34rem]:inline"> · </span>
          <br className="@[34rem]:hidden" />
          {stats.health.label}
        </p>
      </div>
      {dial.weak.map((w, i) => (
        <div
          key={w.id}
          data-keep-inside={w.side}
          className={cn('absolute -translate-y-1/2', w.side === 'left' ? '-translate-x-full pr-2 text-right' : 'pl-2')}
          style={at(w.x, w.y, a)}
        >
          {layout.compact ? (
            <p className={LABEL}>{i + 1}</p>
          ) : (
            <div className="max-w-[15rem]">
              <p className="font-sans text-[13px] leading-tight font-medium text-pretty @[44rem]:text-[14px]">{w.title}</p>
              <p className={cn(LABEL, 'mt-0.5 text-muted-foreground')}>{w.metric}</p>
            </div>
          )}
        </div>
      ))}
      {layout.compact && (
        // small stages: the weak points as a numbered list in the free corner, clear of the ring
        <ol className="absolute bottom-0 left-0 space-y-2" style={{ width: `min(46%, ${widthOf(dial.cx - (2 * dial.radius - dial.inner) - 0.05 + a, a)})` }}>
          {dial.weak.map((w, i) => (
            <li key={w.id} className="flex gap-2">
              <span className={cn(LABEL, 'text-muted-foreground')}>{i + 1}</span>
              <span>
                <span className="block font-sans text-[12.5px] leading-tight font-medium @[40rem]:text-[14px]">{w.title}</span>
                <span className={cn(LABEL, 'block text-muted-foreground')}>{w.metric}</span>
              </span>
            </li>
          ))}
        </ol>
      )}
    </Group>
  )
}

function RowLabels({ layout }: { layout: FieldLayout }) {
  const rows = layout.anchors.rows ?? []
  const a = layout.aspect
  if (!rows.length) return null
  const { x0, x1 } = rows[0]
  const text = x0 + Math.min(0.32, (x1 - x0) * 0.16)
  const mid = x0 + (x1 - x0) * 0.58
  return (
    <Group state={5}>
      {rows.map((r) => (
        <div key={r.rowIndex} className="absolute -translate-y-1/2" style={{ ...at(text, r.y, a), width: widthOf(x1 - text, a) }}>
          <div className="flex items-baseline gap-3">
            <p className="min-w-0 flex-1 truncate font-sans text-[14px] leading-tight @[40rem]:text-[16px]">{r.merchant}</p>
            <p
              className={cn(LABEL, 'hidden min-w-0 truncate text-muted-foreground @[34rem]:block')}
              style={{ width: `${((x1 - mid) / (x1 - text)) * 100 - 22}%` }}
            >
              {r.category}
            </p>
            <p className={cn(FIGURE, 'shrink-0 text-right text-[14px] @[40rem]:text-[16px]')} style={r.isIncome ? BRAND : undefined}>
              {signedMoney(r.amount)}
            </p>
          </div>
        </div>
      ))}
    </Group>
  )
}
