'use client'

import { formatMonth, money } from '@/lib/demo/format'
import type { FieldStats } from '@/lib/field/data'
import { cn } from '@/lib/utils'

import { useFieldSnapshot } from './context'

const n = (v: number) => v.toLocaleString('en-US')

/** The plate caption for a state, with the real figures. */
export function captionFor(step: number, s: FieldStats): string {
  const spendingRows = s.columns.reduce((sum, c) => sum + c.count, 0)
  const from = formatMonth(s.window.start.slice(0, 7), { year: true })
  const to = formatMonth(s.window.end.slice(0, 7), { year: true })
  const lines = [
    `Fig. 0 — ${n(s.rows.total)} fictional transactions, unsorted · seed ${s.seed}`,
    `Fig. 1 — One statement, ${n(s.rows.foreground)} rows in date order · ${from} – ${to}`,
    `Fig. 2 — Sorted by category · ${n(spendingRows)} spending rows · ${money(s.spent, { whole: true })} in ${s.window.months} months`,
    `Fig. 3 — ${s.split.year} so far · ${money(s.split.spent, { whole: true })} spent · ${money(s.split.tax, { whole: true })} tax, illustrative · ${money(s.split.yours, { whole: true })} yours`,
    `Fig. 4 — Health score ${s.health.score} of 100 · ${s.health.weakPoints.length} weak point${s.health.weakPoints.length === 1 ? '' : 's'} pulled out`,
    `Fig. 5 — The 8 most recent rows · fictional data`,
    `Fig. 6 — ${n(s.rows.total)} rows, one mark`,
  ]
  return lines[Math.max(0, Math.min(lines.length - 1, step))]
}

/** `FIG. n — …`: rewrites itself as the field changes state. */
export function FieldCaption({ className }: { className?: string }) {
  const { ready, stats, step } = useFieldSnapshot()
  const text = ready && stats ? captionFor(step, stats) : ''
  return (
    <p aria-live="polite" className={cn('font-mono text-[11px] leading-4 tracking-[0.04em] text-muted-foreground uppercase', className)}>
      {text || '\u00a0'}
    </p>
  )
}
