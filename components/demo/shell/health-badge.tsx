'use client'

import Link from 'next/link'

import { useHealthScore } from '@/lib/demo/hooks'
import { cn } from '@/lib/utils'

/** Compact financial health score that links to Insights: label, figure, a hairline scale. */
export function HealthBadge({ collapsed = false, className }: { collapsed?: boolean; className?: string }) {
  const health = useHealthScore()
  const label = `Financial health ${health.score} out of 100, ${health.label}. Open insights.`
  if (collapsed) {
    return (
      <Link
        href="/demo/insights"
        aria-label={label}
        title={label}
        className={cn('flex h-11 items-center justify-center rounded-md transition-colors hover:bg-muted', className)}
      >
        <span className="t-figure text-lg">{health.score}</span>
      </Link>
    )
  }
  return (
    <Link href="/demo/insights" aria-label={label} className={cn('group block rounded-md px-3 py-3 transition-colors duration-150 hover:bg-muted', className)}>
      <span className="flex items-baseline justify-between gap-2">
        <span className="t-label text-muted-foreground">Health</span>
        <span className="text-xs text-muted-foreground">
          Grade {health.grade} · {health.label}
        </span>
      </span>
      <span className="mt-2 flex items-baseline gap-1">
        <span className="t-figure text-[1.75rem]">{health.score}</span>
        <span className="text-xs text-muted-foreground">/100</span>
      </span>
      <span aria-hidden="true" className="mt-2.5 block h-[2px] bg-border">
        <span className="block h-full bg-foreground transition-[width] duration-300 ease-out motion-reduce:transition-none" style={{ width: `${health.score}%` }} />
      </span>
    </Link>
  )
}
