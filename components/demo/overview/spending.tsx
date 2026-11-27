'use client'

import Link from 'next/link'
import { useMemo, useState } from 'react'

import { ChartSummary, Donut, foldCategories } from '@/components/demo/charts'
import { money, pct } from '@/lib/demo/format'
import { useCategoryBreakdown } from '@/lib/demo/hooks'
import { useDemo } from '@/lib/demo/store'
import { cn } from '@/lib/utils'

import { PERIOD_WORDS } from './words'

/** Where the money went in the selected period: a ring and the top categories, each linking into transactions. */
export function Spending({ className }: { className?: string }) {
  const { state } = useDemo()
  const current = useCategoryBreakdown('expense')
  const folded = useMemo(() => foldCategories(current, 5), [current])
  const [hover, setHover] = useState<string | null>(null)
  const words = PERIOD_WORDS[state.period]

  return (
    <section aria-labelledby="spending-title" className={cn('min-w-0', className)}>
      <h3 id="spending-title" className="t-label text-muted-foreground">
        Where the money went · {words.short}
      </h3>
      {folded.length === 0 ? (
        <p className="mt-4 border-t border-border pt-3 text-sm text-muted-foreground">No spending in this period. Pick a longer period in the top bar.</p>
      ) : (
        <div className="mt-4 grid items-center gap-6 border-t border-border pt-5 sm:grid-cols-[8rem_minmax(0,1fr)] sm:gap-8">
          <Donut
            slices={folded.map((f) => ({ key: f.key, label: f.label, value: f.total, color: f.color }))}
            activeKey={hover}
            onActiveChange={setHover}
            label={`Spending by category, ${words.short}`}
            className="w-28 sm:w-32"
          />
          <ol className="min-w-0" onMouseLeave={() => setHover(null)}>
            {folded.map((f) => (
              <li key={f.key} onMouseEnter={() => setHover(f.key)} onFocus={() => setHover(f.key)} onBlur={() => setHover(null)}>
                <Link
                  href={f.key === 'other' ? '/demo/transactions' : `/demo/transactions?category=${f.key}`}
                  className={cn('-mx-2 flex min-h-9 items-center gap-3 rounded-md px-2 text-sm transition-colors duration-150 hover:bg-muted', hover === f.key && 'bg-muted')}
                >
                  <span aria-hidden="true" className="h-[3px] w-3 shrink-0" style={{ backgroundColor: f.color }} />
                  <span className="min-w-0 flex-1 truncate">{f.label}</span>
                  <span className="shrink-0 tabular-nums">{money(f.total, { whole: true })}</span>
                </Link>
              </li>
            ))}
          </ol>
          <ChartSummary>
            Largest: {folded[0].label}, {money(folded[0].total, { whole: true })}, {pct(folded[0].share)} of spending.
          </ChartSummary>
        </div>
      )}
    </section>
  )
}
