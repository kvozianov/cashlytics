import { ArrowDownRight, ArrowUpRight, Minus } from 'lucide-react'
import type { ReactNode } from 'react'

import { signedPct, signedPoints } from '@/lib/demo/format'
import { cn } from '@/lib/utils'

export interface StatCardProps {
  label: string
  /** Main figure; pass a string or a `<Money />`. */
  value: ReactNode
  /** Change vs the previous period: 0.12 = +12 %; null/undefined hides it. */
  delta?: number | null
  /** `pct` (relative change, default) or `points` (percentage points, for rates). */
  deltaKind?: 'pct' | 'points'
  /** Which direction is good news; for spending pass `down`. */
  goodWhen?: 'up' | 'down'
  /** Small text under the value, e.g. `vs Oct 1–11`. */
  hint?: ReactNode
  className?: string
}

/** A figure with its label: hairline above, mono label, large tabular figure, optional change and hint. */
export function StatCard({ label, value, delta, deltaKind = 'pct', goodWhen = 'up', hint, className }: StatCardProps) {
  const hasDelta = delta !== null && delta !== undefined && Number.isFinite(delta)
  const flat = hasDelta && Math.abs(delta) < 0.005
  const up = hasDelta && delta > 0
  const good = hasDelta && !flat && (goodWhen === 'up' ? up : !up)
  const Icon = flat ? Minus : up ? ArrowUpRight : ArrowDownRight
  return (
    <div className={cn('flex min-w-0 flex-col border-t border-border pt-4', className)}>
      <p className="t-label text-muted-foreground">{label}</p>
      <div className="t-figure mt-4 text-[2rem] sm:text-[2.5rem]">{value}</div>
      {(hasDelta || hint) && (
        <div className="mt-3 flex flex-wrap items-center gap-x-2 gap-y-1 text-[13px] text-muted-foreground">
          {hasDelta && (
            <span className={cn('inline-flex items-center gap-0.5 tabular-nums', good ? 'text-success' : 'text-foreground')}>
              <Icon aria-hidden="true" className="size-3.5" />
              <span className="sr-only">{flat ? 'No change' : up ? 'Up' : 'Down'}</span>
              {deltaKind === 'points' ? signedPoints(delta) : signedPct(delta)}
            </span>
          )}
          {hint && <span>{hint}</span>}
        </div>
      )}
    </div>
  )
}
