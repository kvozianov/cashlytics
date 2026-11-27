'use client'

import { useEffect, useRef } from 'react'

import { signedMoney } from '@/lib/demo/format'

import { useFieldController } from './context'

/** The actual row under the pointer, in a settled figure: `SQ *BLUE BOTTLE · −$7.36 · Eating out`. */
export function FieldTooltip() {
  const c = useFieldController()
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const el = ref.current
    if (!el) return
    const offHover = c.onHover((h) => {
      const row = h && c.data?.rows[h.rowIndex]
      if (!h || !row) {
        el.style.opacity = '0'
        return
      }
      el.textContent = `${row.description} · ${signedMoney(row.amount)} · ${row.categoryLabel}`
      el.style.opacity = '1'
    })
    // follow the dash while the camera tilts
    let lx = NaN
    let ly = NaN
    const offFrame = c.onFrame(() => {
      const h = c.hover
      if (!h) return
      const x = Math.round(h.x + 12)
      const y = Math.round(h.y - 30)
      if (x === lx && y === ly) return
      lx = x
      ly = y
      el.style.transform = `translate3d(${x}px, ${y}px, 0)`
    })
    return () => {
      offHover()
      offFrame()
    }
  }, [c])

  return (
    <div
      ref={ref}
      role="presentation"
      aria-hidden
      className="pointer-events-none fixed top-0 left-0 z-50 max-w-[min(26rem,80vw)] truncate rounded-[4px] border border-foreground/15 bg-background/95 px-2 py-1 font-mono text-[11px] leading-4 tracking-[0.04em] whitespace-nowrap text-foreground uppercase opacity-0 transition-opacity duration-150 ease-out"
    />
  )
}
