'use client'

import Link from 'next/link'

import { CategoryBadge, Money } from '@/components/demo/ui'
import { useDemoState } from '@/lib/demo/hooks'
import { cn } from '@/lib/utils'

/** The newest transactions: what, category, amount. */
export function Recent({ className }: { className?: string }) {
  const state = useDemoState()
  const rows = state.transactions.slice(0, 6)
  return (
    <section aria-labelledby="recent-title" className={cn('min-w-0', className)}>
      <h3 id="recent-title" className="t-label text-muted-foreground">
        Latest transactions
      </h3>
      {rows.length ? (
        <ul className="mt-4 divide-y divide-border border-t border-border">
          {rows.map((t) => (
            <li key={t.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-1 py-2.5 sm:grid-cols-[minmax(0,1fr)_10rem_6rem]">
              <span className="min-w-0 truncate text-sm">{t.merchant}</span>
              <span className="col-start-1 row-start-2 sm:col-start-2 sm:row-start-1">
                <CategoryBadge categoryId={t.categoryId} size="sm" />
              </span>
              <Money value={t.amount} className="text-right text-sm" />
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-4 border-t border-border pt-3 text-sm text-muted-foreground">No transactions yet. Use Add in the top bar.</p>
      )}
      <Link href="/demo/transactions" className="group mt-3 inline-flex min-h-11 items-center gap-3 text-sm font-medium transition-colors duration-200 hover:text-brand">
        <span aria-hidden="true" className="h-[2px] w-8 shrink-0 origin-left scale-x-50 bg-current transition-transform duration-250 ease-out group-hover:scale-x-100 group-focus-visible:scale-x-100 motion-reduce:transition-none" />
        <span className="-translate-x-4 transition-transform duration-250 ease-out group-hover:translate-x-0 group-focus-visible:translate-x-0 motion-reduce:transition-none">All transactions</span>
      </Link>
    </section>
  )
}
