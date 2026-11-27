import { cn } from '@/lib/utils'

import { toneVar, type ChartTone } from './sparkline'

export interface ScoreTicksProps {
  value: number
  max?: number
  /** Number of ticks across the scale. Default 50 (one per two points). */
  count?: number
  tone?: ChartTone
  /** Accessible name, e.g. "Financial health 68 out of 100". Without it the scale is decorative. */
  label?: string
  /** Show the 0 / max labels under the ticks. Default true. */
  scale?: boolean
  className?: string
}

/** A score as a row of short vertical ticks, filled up to the value. */
export function ScoreTicks({ value, max = 100, count = 50, tone = 'ink', label, scale = true, className }: ScoreTicksProps) {
  const ratio = Math.min(1, Math.max(0, Number.isFinite(value) ? value / (max || 1) : 0))
  const filled = Math.round(ratio * count)
  return (
    <div
      {...(label ? { role: 'meter', 'aria-label': label, 'aria-valuemin': 0, 'aria-valuemax': max, 'aria-valuenow': Math.round(value) } : { 'aria-hidden': true })}
      className={cn('w-full', className)}
    >
      <div aria-hidden="true" className="flex h-5 items-stretch justify-between">
        {Array.from({ length: count }, (_, i) => (
          <span
            key={i}
            className="w-[2px] transition-[background-color] duration-300 ease-out motion-reduce:transition-none"
            style={{ backgroundColor: i < filled ? toneVar[tone] : 'var(--border)' }}
          />
        ))}
      </div>
      {scale && (
        <div aria-hidden="true" className="t-label mt-2 flex justify-between text-[10px] text-muted-foreground">
          <span>0</span>
          <span>{max}</span>
        </div>
      )}
    </div>
  )
}
