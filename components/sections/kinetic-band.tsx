"use client"

import { useEffect, useRef } from "react"

const PHRASE = "Manage — Plan — Learn — "

/**
 * One line of very large type that runs sideways with the scroll. Its weight follows
 * the scroll speed through the variable axis: light at rest, heavy at speed, easing
 * back. Both values are written to one element, once per frame, only while it is on
 * screen. With reduced motion it is a still line.
 */
export function KineticBand() {
  const section = useRef<HTMLElement>(null)
  const line = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const el = line.current
    const box = section.current
    if (!el || !box || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return

    let raf = 0
    let lastY = window.scrollY
    let lastT = performance.now()
    let speed = 0
    let weight = 300
    let shownX = NaN
    let shownW = NaN

    const frame = (now: number) => {
      raf = requestAnimationFrame(frame)
      const dt = Math.max(1, now - lastT) / 1000
      lastT = now
      const y = window.scrollY
      const v = Math.abs(y - lastY) / dt
      lastY = y
      // speed rises fast and settles back within about 400 ms of stopping; the curve
      // is steep at the start, so an ordinary scroll already reads as heavier
      speed += (v - speed) * (1 - Math.exp(-(v > speed ? 14 : 16) * dt))
      const k = 1 - Math.min(1, speed / 2200)
      const target = 300 + 500 * (1 - k * k)
      weight += (target - weight) * (1 - Math.exp(-(target > weight ? 14 : 15) * dt))

      const r = box.getBoundingClientRect()
      const vh = window.innerHeight
      // 0 as the band enters at the bottom, 1 as it leaves at the top
      const p = (vh - r.top) / (vh + r.height)
      const x = (0.06 - p * 0.62) * window.innerWidth

      const rx = Math.round(x * 2) / 2
      const rw = Math.round(weight)
      if (rx !== shownX) {
        shownX = rx
        el.style.setProperty("--band-x", `${rx}px`)
      }
      if (rw !== shownW) {
        shownW = rw
        el.style.setProperty("--band-w", String(rw))
      }
    }

    const io = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting && !raf) {
        lastT = performance.now()
        lastY = window.scrollY
        raf = requestAnimationFrame(frame)
      } else if (!entry.isIntersecting && raf) {
        cancelAnimationFrame(raf)
        raf = 0
        // a fast scroll past leaves it heavy; come back to it at rest
        speed = 0
        weight = 300
        shownW = 300
        el.style.setProperty("--band-w", "300")
      }
    })
    io.observe(box)
    return () => {
      io.disconnect()
      cancelAnimationFrame(raf)
    }
  }, [])

  return (
    <section ref={section} aria-label="Manage, plan, learn" className="relative overflow-clip py-[14svh] sm:py-[18svh]">
      <p className="sr-only">Manage. Plan. Learn.</p>
      <div
        ref={line}
        aria-hidden="true"
        className="w-max text-[clamp(5rem,20vw,22rem)] leading-[0.86] tracking-[-0.055em] whitespace-nowrap will-change-transform select-none [--band-w:500] [contain:layout_paint] motion-safe:[--band-w:300]"
        style={{ transform: "translate3d(var(--band-x, 0px), 0, 0)", fontWeight: "var(--band-w)" }}
      >
        {PHRASE.repeat(3)}
      </div>
    </section>
  )
}
