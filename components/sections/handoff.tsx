"use client"

import { useRouter } from "next/navigation"
import Link from "next/link"
import { useEffect, useRef, type CSSProperties, type MouseEvent } from "react"
import { useField, useFieldExclusion } from "@/components/field"
import type { LandingFacts } from "@/components/landing/facts"
import { ArrowUpRight, Eyebrow, Rule, Tag, pillButton } from "@/components/system"
import { signedMoney } from "@/lib/demo/format"
import { cn } from "@/lib/utils"

// opens on Maya, so the rows match the ones in the frame
const HREF = "/demo/transactions?persona=freelancer"
const d = (ms: number) => ({ "--d": `${ms}ms` }) as CSSProperties

/**
 * The page hands over to the product: the field lands as the rows of a transactions
 * frame and the real rows fade in over the dashes. Opening the demo from here grows
 * the frame to fill the screen before the demo loads.
 */
export function Handoff({ facts }: { facts: LandingFacts }) {
  const router = useRouter()
  const { ready } = useField()
  const heading = useRef<HTMLDivElement>(null)
  const frame = useRef<HTMLDivElement>(null)
  const body = useRef<HTMLDivElement>(null)
  const pending = useRef<Expansion | null>(null)
  useFieldExclusion(heading)
  useFieldExclusion(body)

  useEffect(() => {
    router.prefetch(HREF)
    // the sheet outlives the page once the demo is on its way; before that it goes with it
    return () => {
      if (pending.current && !pending.current.pushed) pending.current.cancel()
      pending.current = null
    }
  }, [router])

  const open = (e: MouseEvent<HTMLAnchorElement>) => {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
    const el = frame.current
    if (!el || pending.current || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return
    e.preventDefault()
    pending.current = expand(el.getBoundingClientRect(), () => router.push(HREF), () => {
      pending.current = null
    })
  }

  return (
    <section aria-labelledby="handoff-title" className="relative">
      <div className="mx-auto w-full max-w-[1440px] px-page pb-section">
        <div data-animate="">
          <Rule draw />
          <div className="flex items-baseline justify-between gap-6 pt-5">
            <Eyebrow index={5}>The demo</Eyebrow>
            <p className="t-label reveal text-right text-muted-foreground" style={d(120)}>
              Runs in your browser
            </p>
          </div>
        </div>

        <div className="mt-10 grid grid-cols-4 gap-x-4 gap-y-12 sm:mt-14 sm:grid-cols-8 sm:gap-x-6 lg:mt-20 lg:grid-cols-12">
          <div ref={heading} className="col-span-full sm:col-span-6 lg:col-span-5 lg:self-center">
            <h2 id="handoff-title" data-animate="" className="t-display-2 reveal" style={d(80)}>
              The same rows, <span className="text-faint">inside the demo.</span>
            </h2>
            <div data-animate="" className="reveal" style={d(180)}>
              <p className="t-lead mt-6 text-muted-foreground lg:mt-8">
                The transactions screen: every row of Maya’s fictional statement, sorted, with the reason next to it. Nothing
                you do there leaves your browser.
              </p>
              <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-3 lg:mt-10">
                <Link href={HREF} onClick={open} className={pillButton({ size: "lg" })}>
                  Open the live demo
                  <ArrowUpRight />
                </Link>
              </div>
              <p className="t-label mt-5 text-muted-foreground">No sign-up · fictional data</p>
            </div>
          </div>

          <div
            ref={frame}
            data-animate=""
            className="reveal col-span-full overflow-hidden rounded-md border border-border sm:col-span-8 lg:col-span-7 lg:col-start-6"
            style={d(120)}
          >
            <div className="flex h-10 items-center justify-between gap-4 border-b border-border bg-card px-4">
              <p className="t-label truncate text-foreground">
                Transactions <span className="text-muted-foreground">· Maya Chen</span>
              </p>
              <Tag size="sm">
                Fictional<span className="hidden sm:inline">&nbsp;data</span>
              </Tag>
            </div>
            <div ref={body} data-field-stage="frame" className="relative h-[min(92vw,30rem)] sm:h-[clamp(22rem,56svh,36rem)]">
              {/* the rows as plain HTML until the field has drawn them (and with no script at all) */}
              <ol
                aria-label="The eight most recent rows"
                className={cn(
                  "absolute inset-x-4 top-[19%] bottom-[11%] flex flex-col justify-between transition-opacity duration-500 sm:inset-x-[10%]",
                  ready ? "pointer-events-none opacity-0" : "opacity-100",
                )}
              >
                {facts.recent.map((row) => (
                  <li key={row.id} className="flex items-baseline gap-3 border-b border-border pb-1.5 last:border-0">
                    <span className="min-w-0 flex-1 truncate text-[14px] sm:text-[16px]">{row.merchant}</span>
                    <span className="t-label hidden w-[30%] truncate text-muted-foreground sm:block">{row.category}</span>
                    <span className={cn("shrink-0 text-right text-[14px] font-medium tabular-nums sm:text-[16px]", row.isIncome && "text-brand")}>
                      {signedMoney(row.amount)}
                    </span>
                  </li>
                ))}
              </ol>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}

type Expansion = { pushed: boolean; cancel: () => void }

const EASE = "cubic-bezier(0.16, 1, 0.3, 1)"

/**
 * Grows a sheet from the frame's box to the whole screen, then opens the demo under it.
 * The sheet stays until the demo has painted its first real screen (or 1.2 s have passed),
 * so neither the old page nor an empty frame shows in between.
 */
function expand(from: DOMRect, navigate: () => void, onDone: () => void): Expansion {
  const vw = window.innerWidth
  const vh = window.innerHeight
  const sheet = document.createElement("div")
  sheet.setAttribute("aria-hidden", "true")
  sheet.className = "fixed inset-0 z-[100] origin-top-left rounded-md border border-border bg-background will-change-transform"
  const bar = document.createElement("div")
  bar.className = "h-10 border-b border-border bg-card"
  sheet.appendChild(bar)
  document.body.appendChild(sheet)

  const grow = sheet.animate(
    [
      { transform: `translate(${from.left}px, ${from.top}px) scale(${from.width / vw}, ${from.height / vh})`, borderRadius: "4px", borderColor: "var(--border)" },
      { transform: "none", borderRadius: "0px", borderColor: "transparent" },
    ],
    { duration: 450, easing: EASE, fill: "forwards" },
  )
  bar.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 300, easing: EASE, fill: "forwards" })

  const state: Expansion = { pushed: false, cancel: () => finish(false) }
  const timers: number[] = []
  let raf = 0
  let done = false

  function finish(fade: boolean) {
    if (done) return
    done = true
    timers.forEach((t) => window.clearTimeout(t))
    cancelAnimationFrame(raf)
    window.removeEventListener("popstate", onPop)
    onDone()
    if (!fade) return sheet.remove()
    sheet.style.pointerEvents = "none"
    const remove = () => sheet.remove()
    sheet.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 180, easing: EASE, fill: "forwards" }).finished.then(remove, remove)
    // in a throttled tab the fade may never finish
    window.setTimeout(remove, 400)
  }
  // the demo's main area only exists once its data is ready; two frames later it has painted
  const watch = () => {
    raf = requestAnimationFrame(document.querySelector("#demo-main > *") ? () => (raf = requestAnimationFrame(() => finish(true))) : watch)
  }
  const go = () => {
    if (state.pushed || done) return
    state.pushed = true
    navigate()
    watch()
    timers.push(window.setTimeout(() => finish(true), 1200))
  }
  // Back before the demo has painted: drop the sheet at once
  const onPop = () => finish(false)

  grow.finished.then(go, go)
  // never hold the visitor if the animation is throttled
  timers.push(window.setTimeout(go, 600))
  window.addEventListener("popstate", onPop)
  return state
}
