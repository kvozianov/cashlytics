'use client'

import Link from 'next/link'
import { useMemo } from 'react'

import { DashNote } from '@/components/demo/ui'
import { money } from '@/lib/demo/format'
import { useClientStats } from '@/lib/demo/hooks'
import { cn } from '@/lib/utils'

const LATE_DAYS = 14

/** Who you bill, how much, and how long they take. The late payer gets a note in the margin. */
export function ClientsPanel() {
  const stats = useClientStats()
  const rows = useMemo(() => [...stats].filter((s) => s.invoiced > 0 || s.outstanding > 0).sort((a, b) => b.invoiced - a.invoiced), [stats])
  const latest = useMemo(() => {
    const late = rows.filter((r) => (r.avgDaysLate ?? 0) >= LATE_DAYS || r.maxDaysOverdue > 0)
    return late.sort((a, b) => (b.avgDaysLate ?? 0) + b.maxDaysOverdue - ((a.avgDaysLate ?? 0) + a.maxDaysOverdue))[0]?.client.id
  }, [rows])
  const total = rows.reduce((s, r) => s + r.invoiced, 0)

  return (
    <section aria-labelledby="clients-title" className="min-w-0">
      <div className="flex items-baseline justify-between gap-3 border-b border-border-strong pb-2">
        <h2 id="clients-title" className="text-[15px] font-medium">
          Clients
        </h2>
        <p className="t-label text-muted-foreground">Billed · avg days late</p>
      </div>
      {rows.length === 0 ? (
        <p className="py-6 text-sm text-muted-foreground">No clients billed yet.</p>
      ) : (
        <ul className="divide-y divide-border">
          {rows.map((r) => {
            const late = (r.avgDaysLate ?? 0) >= LATE_DAYS || r.maxDaysOverdue > 0
            const flagged = r.client.id === latest
            return (
              <li key={r.client.id} className="py-3">
                <div className="flex items-baseline gap-4">
                  <span className="min-w-0 flex-1 truncate text-[14px] font-medium">{r.client.name}</span>
                  <span className="shrink-0 text-[14px] tabular-nums">{money(r.invoiced, { whole: true })}</span>
                  <span className={cn('w-16 shrink-0 text-right text-[13px] whitespace-nowrap tabular-nums', late ? 'font-medium text-destructive' : 'text-muted-foreground')}>
                    {r.avgDaysLate === null ? '—' : r.avgDaysLate <= 0 ? 'on time' : `+${r.avgDaysLate}d`}
                  </span>
                </div>
                <div className="mt-0.5 flex flex-wrap items-center gap-x-3 text-[12.5px] text-muted-foreground tabular-nums">
                  <span>Net {r.client.termsDays}</span>
                  <span>{r.paidCount} paid</span>
                  {r.outstanding > 0 && <span>{money(r.outstanding, { whole: true })} open</span>}
                  {r.maxDaysOverdue > 0 && <span className="text-destructive">{r.maxDaysOverdue}d overdue now</span>}
                  {late && <span className="sr-only">Late payer.</span>}
                </div>
                {flagged && (
                  <DashNote className="mt-2 text-destructive">
                    Pays {r.avgDaysLate ?? r.maxDaysOverdue} days late on average. Ask for a deposit?
                  </DashNote>
                )}
              </li>
            )
          })}
        </ul>
      )}
      {total > 0 && (
        <p className="border-t border-border pt-3 text-[12.5px] text-pretty text-muted-foreground">
          Days late = payment date minus due date, averaged over paid invoices. This is what the late-payer weak point in{' '}
          <Link href="/demo/insights" className="text-foreground underline decoration-foreground/25 underline-offset-4 hover:text-brand hover:decoration-brand">
            Insights
          </Link>{' '}
          is built from.
        </p>
      )}
    </section>
  )
}
