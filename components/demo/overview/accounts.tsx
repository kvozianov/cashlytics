'use client'

import { money } from '@/lib/demo/format'
import { useAccountBalances } from '@/lib/demo/hooks'
import { cn } from '@/lib/utils'

/** Balance per account and the total. */
export function Accounts({ className }: { className?: string }) {
  const { accounts, total } = useAccountBalances()
  return (
    <section aria-labelledby="accounts-title" className={cn('min-w-0', className)}>
      <h3 id="accounts-title" className="t-label text-muted-foreground">
        Accounts
      </h3>
      <ul className="mt-4 divide-y divide-border border-t border-border">
        {accounts.map(({ account, balance }) => (
          <li key={account.id} className="flex items-baseline justify-between gap-4 py-2.5 text-sm">
            <span className="min-w-0 truncate">
              {account.name}
              {account.purpose === 'tax' && <span className="text-muted-foreground"> · not spendable</span>}
            </span>
            <span className="shrink-0 tabular-nums">{money(balance, { whole: true })}</span>
          </li>
        ))}
      </ul>
      <div className="flex items-baseline justify-between gap-4 border-t border-border-strong pt-2.5 text-sm font-medium">
        <span>Total</span>
        <span className="tabular-nums">{money(total, { whole: true })}</span>
      </div>
    </section>
  )
}
