'use client'

import Link from 'next/link'

import { BarCompare } from '@/components/demo/charts'
import { CategoryBadge } from '@/components/demo/ui'
import { addMonthsToKey, monthKey } from '@/lib/demo/dates'
import { formatMonth, money } from '@/lib/demo/format'
import { useAnomalies, useToday } from '@/lib/demo/hooks'

/** Categories that jumped last month compared with their usual level. */
export function Anomalies({ className }: { className?: string }) {
  const list = useAnomalies()
  const today = useToday()
  const month = addMonthsToKey(monthKey(today), -1)
  return (
    <div className={className}>
      <p className="max-w-2xl text-lg text-pretty">
        {list.length
          ? `${list.length === 1 ? 'One category' : `${list.length} categories`} jumped in ${formatMonth(month, { long: true, year: false })} compared with the three months before.`
          : `Nothing jumped in ${formatMonth(month, { long: true, year: false })}: every category stayed close to its usual level.`}
      </p>
      {list.length > 0 && (
        <ul className="mt-8 grid gap-x-12 gap-y-10 md:grid-cols-2">
          {list.slice(0, 4).map((a) => (
            <li key={a.categoryId} className="space-y-4 border-t border-border pt-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <Link href={`/demo/transactions?category=${a.categoryId}`} className="inline-flex min-h-11 items-center rounded-md transition-colors hover:text-brand sm:min-h-0">
                  <CategoryBadge categoryId={a.categoryId} className="text-[15px] text-foreground" />
                </Link>
                <span className="text-[15px] text-destructive tabular-nums">+{money(a.amount - a.average, { whole: true })}</span>
              </div>
              <BarCompare
                format={(n) => money(n, { whole: true })}
                items={[
                  { label: 'Usual month', value: a.average, tone: 'muted' },
                  { label: formatMonth(a.month, { year: false }), value: a.amount, tone: 'signal' },
                ]}
              />
            </li>
          ))}
        </ul>
      )}
      <p className="mt-8 text-xs text-muted-foreground">Flagged when a category is 35% and at least $75 above its three-month average.</p>
    </div>
  )
}
