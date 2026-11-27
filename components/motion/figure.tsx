"use client"

import { useEffect, useRef } from "react"
import { cn } from "@/lib/utils"

type FigureProps = {
  value: number
  format?: "number" | "usd" | "percent"
  decimals?: number
  /** ms for the count */
  duration?: number
  /** text before / after the number, e.g. "+" or " rows" */
  prefix?: string
  suffix?: string
  className?: string
}

function formatter(format: FigureProps["format"], decimals: number) {
  return new Intl.NumberFormat("en-US", {
    style: format === "usd" ? "currency" : format === "percent" ? "percent" : "decimal",
    currency: "USD",
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  })
}

const easeOut = (t: number) => 1 - Math.pow(1 - t, 4)

/**
 * A figure that counts up once, the first time it scrolls into view. The
 * server renders the final value; a figure already on screen when the page
 * loads is left alone. The final value also reserves the width, so nothing
 * shifts while it counts.
 */
export function Figure({ value, format = "number", decimals = 0, duration = 900, prefix = "", suffix = "", className }: FigureProps) {
  const ref = useRef<HTMLSpanElement>(null)
  const finalRef = useRef<HTMLSpanElement>(null)
  const liveRef = useRef<HTMLSpanElement>(null)
  const finalText = `${prefix}${formatter(format, decimals).format(value)}${suffix}`

  useEffect(() => {
    const el = ref.current
    const final = finalRef.current
    const live = liveRef.current
    if (!el || !final || !live || typeof IntersectionObserver === "undefined") return
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return
    const box = el.getBoundingClientRect()
    if (box.top < window.innerHeight && box.bottom > 0) return

    const f = formatter(format, decimals)
    const text = (n: number) => `${prefix}${f.format(n)}${suffix}`
    const show = (counting: boolean) => {
      live.hidden = !counting
      final.style.visibility = counting ? "hidden" : ""
    }
    let raf = 0
    live.textContent = text(0)
    show(true)
    const io = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return
        io.disconnect()
        const start = performance.now()
        const tick = (now: number) => {
          const t = Math.min(1, (now - start) / duration)
          live.textContent = text(value * easeOut(t))
          if (t < 1) raf = requestAnimationFrame(tick)
          else show(false)
        }
        raf = requestAnimationFrame(tick)
      },
      { rootMargin: "0px 0px -10% 0px" },
    )
    io.observe(el)
    return () => {
      io.disconnect()
      cancelAnimationFrame(raf)
      show(false)
    }
  }, [value, format, decimals, duration, prefix, suffix])

  return (
    <span ref={ref} className={cn("inline-grid tabular-nums", className)}>
      <span className="sr-only">{finalText}</span>
      <span ref={finalRef} aria-hidden="true" className="col-start-1 row-start-1">
        {finalText}
      </span>
      <span ref={liveRef} aria-hidden="true" hidden className="col-start-1 row-start-1" />
    </span>
  )
}
