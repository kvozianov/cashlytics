'use client'

import { useLayoutEffect, useRef, useState } from 'react'

import { formatMonth, money, moneyCompact } from '@/lib/demo/format'
import type { FieldStats } from '@/lib/field/data'
import { STATE_COUNT } from '@/lib/field/layouts'
import { cn } from '@/lib/utils'

import { useFieldController, useFieldSnapshot } from './context'

const n = (v: number) => v.toLocaleString('en-US')

/** A state's caption in both lengths, with and without the `Fig. n — ` lead. */
export interface FieldCaptionText {
  step: number
  /** `Fig. 2 — Sorted by category · 772 spending rows · $71,585 in 13 months` */
  full: string
  /** `Fig. 2 — By category · 772 rows · $72k`, for narrow containers. */
  compact: string
  /** `full` without the `Fig. n — ` lead. */
  body: string
  /** `compact` without the `Fig. n — ` lead. */
  compactBody: string
}

function bodies(step: number, s: FieldStats): [string, string] {
  const spendingRows = s.columns.reduce((sum, c) => sum + c.count, 0)
  const from = formatMonth(s.window.start.slice(0, 7), { year: true })
  const to = formatMonth(s.window.end.slice(0, 7), { year: true })
  const weak = s.health.weakPoints.length
  switch (step) {
    case 0:
      return [`${n(s.rows.total)} fictional transactions, unsorted · seed ${s.seed}`, `${n(s.rows.total)} rows, unsorted`]
    case 1:
      return [`One statement, ${n(s.rows.foreground)} rows in date order · ${from} – ${to}`, `${n(s.rows.foreground)} rows by date · ${from} – ${to}`]
    case 2:
      return [
        `Sorted by category · ${n(spendingRows)} spending rows · ${money(s.spent, { whole: true })} in ${s.window.months} months`,
        `By category · ${n(spendingRows)} rows · ${moneyCompact(s.spent)}`,
      ]
    case 3:
      return [
        `${s.split.year} so far · ${money(s.split.spent, { whole: true })} spent · ${money(s.split.tax, { whole: true })} tax, illustrative · ${money(s.split.yours, { whole: true })} yours`,
        `${s.split.year} · ${moneyCompact(s.split.spent)} spent · ${moneyCompact(s.split.tax)} tax, illustrative · ${moneyCompact(s.split.yours)} yours`,
      ]
    case 4:
      return [
        `Health score ${s.health.score} of 100 · ${weak} weak point${weak === 1 ? '' : 's'} pulled out`,
        `Health ${s.health.score} of 100 · ${weak} weak point${weak === 1 ? '' : 's'}`,
      ]
    case 5:
      return ['The 8 most recent rows · fictional data', '8 latest rows · fictional']
    default:
      return [`${n(s.rows.total)} rows, one mark`, `${n(s.rows.total)} rows, one mark`]
  }
}

/** Both lengths of a state's caption, with the real figures. */
export function captionText(step: number, s: FieldStats): FieldCaptionText {
  const k = Math.max(0, Math.min(STATE_COUNT - 1, Math.round(step)))
  const [body, compactBody] = bodies(k, s)
  return { step: k, full: `Fig. ${k} — ${body}`, compact: `Fig. ${k} — ${compactBody}`, body, compactBody }
}

/** The plate caption for a state, with the real figures. `compact` gives the short form. */
export function captionFor(step: number, s: FieldStats, opts: { compact?: boolean } = {}): string {
  const t = captionText(step, s)
  return opts.compact ? t.compact : t.full
}

export interface FieldCaptionProps {
  className?: string
  /**
   * `'auto'` (default) switches to the short form when the long one would need more than
   * `lines` lines at the caption's width; `true` / `false` force one form.
   */
  compact?: boolean | 'auto'
  /** Lines the caption may wrap to (the height is reserved, so nothing below moves). Default 2. */
  lines?: 1 | 2
}

const STEPS = Array.from({ length: STATE_COUNT }, (_, k) => k)

/**
 * `FIG. n — …`: rewrites itself as the field changes state. It wraps to `lines` lines and keeps
 * the height of its tallest caption at the current width, so it never jumps as the text changes.
 */
export function FieldCaption({ className, compact = 'auto', lines = 2 }: FieldCaptionProps) {
  const { ready, stats, step } = useFieldSnapshot()
  // a plate shows one state only: hold room for its caption, not the longest of all of them
  const fixed = useFieldController().fixed
  const steps = fixed === null ? STEPS : [fixed]
  const ref = useRef<HTMLParagraphElement>(null)
  const measureRef = useRef<HTMLSpanElement>(null)
  const [tooLong, setTooLong] = useState(false)
  const auto = compact === 'auto'

  // 'auto': does any long caption need more lines than allowed at this width?
  useLayoutEffect(() => {
    const el = ref.current
    const box = measureRef.current
    if (!auto || !el || !box || !stats) return
    const check = () => {
      const lh = parseFloat(getComputedStyle(el).lineHeight) || 16
      let over = false
      for (const child of box.children) if ((child as HTMLElement).offsetHeight > lh * lines + 1) over = true
      setTooLong(over)
    }
    check()
    const ro = new ResizeObserver(check)
    ro.observe(el)
    return () => ro.disconnect()
  }, [auto, stats, lines])

  const short = compact === true || (auto && tooLong)
  const texts = stats ? steps.map((k) => captionText(k, stats)) : null
  const current = stats ? captionText(step, stats) : null
  const text = ready && current ? (short ? current.compact : current.full) : ''
  const clamp = lines === 1 ? 'truncate' : 'line-clamp-2 whitespace-normal'

  return (
    <p
      ref={ref}
      aria-live="polite"
      className={cn('relative font-mono text-[11px] leading-4 tracking-[0.04em] text-muted-foreground uppercase', className)}
      // before the figures arrive, hold the room the caption will take
      style={texts ? undefined : { minHeight: `${lines}lh` }}
    >
      <span className="grid">
        {texts?.map((t) => (
          <span key={t.step} aria-hidden className={cn('invisible [grid-area:1/1]', clamp)}>
            {short ? t.compact : t.full}
          </span>
        ))}
        <span className={cn('[grid-area:1/1]', clamp)}>{text || ' '}</span>
      </span>
      {auto && texts && (
        <span ref={measureRef} aria-hidden className="pointer-events-none invisible absolute inset-x-0 top-0 whitespace-normal">
          {texts.map((t) => (
            <span key={t.step} className="block">
              {t.full}
            </span>
          ))}
        </span>
      )}
    </p>
  )
}
