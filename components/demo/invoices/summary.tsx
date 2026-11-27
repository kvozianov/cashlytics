'use client'

import { useMemo } from 'react'

import { Odometer } from '@/components/system'
import { filterByRange, PERIODS } from '@/lib/demo/analytics'
import { diffDays } from '@/lib/demo/dates'
import { count, money } from '@/lib/demo/format'
import { usePeriod, useReceivables } from '@/lib/demo/hooks'
import { ageingBuckets, invoiceTotal } from '@/lib/demo/invoices'
import { useDemo } from '@/lib/demo/store'
import { cn } from '@/lib/utils'

/** Words first, then the two figures that matter: what you are waiting for and what is late. */
export function InvoiceSummary() {
  const recv = useReceivables()
  const sentence =
    recv.outstandingCount === 0
      ? 'Nobody owes you anything right now.'
      : `You are waiting on ${count(recv.outstandingCount, 'invoice')}.${recv.overdueCount ? ` ${recv.overdueCount === 1 ? 'One is' : `${recv.overdueCount} are`} past due.` : ' None is late.'}`

  return (
    <section aria-label="What you are owed" className="space-y-8">
      <p className="t-lead max-w-xl text-balance">{sentence}</p>
      <dl className="grid max-w-2xl grid-cols-2 gap-x-6 sm:gap-x-10">
        <div className="border-t border-border pt-4">
          <dt className="t-label text-muted-foreground">Waiting to be paid</dt>
          <dd className="t-figure mt-4 text-[clamp(2.25rem,4.2vw,3.75rem)]">
            <Odometer value={Math.round(recv.outstanding)} format="usd" rollOnMount={false} />
          </dd>
        </div>
        <div className="border-t border-border pt-4">
          <dt className="t-label text-muted-foreground">Overdue</dt>
          <dd className={cn('t-figure mt-4 text-[clamp(2.25rem,4.2vw,3.75rem)] transition-colors duration-200', recv.overdue > 0 && 'text-destructive')}>
            <Odometer value={Math.round(recv.overdue)} format="usd" rollOnMount={false} />
          </dd>
        </div>
      </dl>
    </section>
  )
}

/** Detail view: how old the unpaid money is, how fast clients pay, what came in this period. */
export function PaymentSpeed() {
  const { state, today } = useDemo()
  const { period, range } = usePeriod()

  const { paidInPeriod, paidCount, avgDays } = useMemo(() => {
    const paid = state.invoices.filter((i) => i.status === 'paid' && i.paidDate)
    const inPeriod = filterByRange(
      paid.map((i) => ({ ...i, date: i.paidDate! })),
      range,
    )
    const recent = paid.filter((i) => diffDays(today, i.paidDate!) <= 365)
    const days = recent.map((i) => diffDays(i.paidDate!, i.issueDate))
    return {
      paidInPeriod: inPeriod.reduce((s, i) => s + invoiceTotal(i), 0),
      paidCount: inPeriod.length,
      avgDays: days.length ? Math.round(days.reduce((s, d) => s + d, 0) / days.length) : null,
    }
  }, [state.invoices, range, today])
  const periodLabel = PERIODS.find((p) => p.id === period)?.label.toLowerCase() ?? 'this period'

  return (
    <div className="max-w-3xl space-y-6">
      <dl className="grid gap-x-10 gap-y-6 sm:grid-cols-2">
        <div className="border-t border-border pt-3">
          <dt className="t-label text-muted-foreground">Paid, {periodLabel}</dt>
          <dd className="mt-3 text-2xl font-medium tracking-[-0.02em] tabular-nums">
            {money(paidInPeriod, { whole: true })} <span className="text-sm font-normal tracking-normal text-muted-foreground">· {count(paidCount, 'invoice')}</span>
          </dd>
        </div>
        <div className="border-t border-border pt-3">
          <dt className="t-label text-muted-foreground">Average days, invoice to payment</dt>
          <dd className="mt-3 text-2xl font-medium tracking-[-0.02em] tabular-nums">{avgDays ?? '—'}</dd>
        </div>
      </dl>
      <Ageing />
    </div>
  )
}

function Ageing() {
  const { state, today } = useDemo()
  const buckets = useMemo(() => {
    const b = ageingBuckets(state.invoices, today)
    const over60 = { id: '60+', label: '60+ days', amount: b[3].amount + b[4].amount, count: b[3].count + b[4].count }
    return [
      { ...b[0], label: 'Not yet due' },
      { ...b[1], label: '1–30 days late' },
      { ...b[2], label: '31–60 days late' },
      { ...over60, label: '60+ days late' },
    ]
  }, [state.invoices, today])
  const total = buckets.reduce((s, b) => s + b.amount, 0)
  const tones = ['bg-foreground', 'bg-warning', 'bg-destructive/60', 'bg-destructive']

  return (
    <div className="space-y-2">
      <p className="t-label text-muted-foreground">How long unpaid money has been waiting</p>
      {total <= 0 ? (
        <p className="text-sm text-muted-foreground">Nothing outstanding. Every sent invoice is paid.</p>
      ) : (
        <div>
          <div className="flex h-2 w-full gap-[2px]" role="img" aria-label={buckets.map((b) => `${b.label}: ${money(b.amount, { whole: true })}`).join(', ')}>
            {buckets.map((b, i) =>
              b.amount > 0 ? (
                <span key={b.id} className={cn('h-full transition-[flex-grow] duration-500 ease-out', tones[i])} style={{ flexGrow: b.amount, flexBasis: 0, minWidth: 6 }} />
              ) : null,
            )}
          </div>
          <ul className="mt-3 grid gap-x-6 gap-y-1.5 text-[13px] sm:grid-cols-2">
            {buckets.map((b, i) => (
              <li key={b.id} className={cn('flex items-center gap-2', b.amount === 0 && 'text-muted-foreground')}>
                <span aria-hidden="true" className={cn('h-[2px] w-3 shrink-0', b.amount ? tones[i] : 'bg-border')} />
                <span className="flex-1">{b.label}</span>
                <span className="tabular-nums">{money(b.amount, { whole: true })}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  )
}
