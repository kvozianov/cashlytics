'use client'

import { Check } from 'lucide-react'
import { useState, type ReactNode } from 'react'

import { Odometer } from '@/components/system'
import { Button } from '@/components/ui/button'
import { accountBalances } from '@/lib/demo/analytics'
import { diffDays } from '@/lib/demo/dates'
import { formatDate, money, pct } from '@/lib/demo/format'
import { useDemo } from '@/lib/demo/store'
import { nextTaxDue, type TaxEstimate, type TaxQuarter } from '@/lib/demo/tax'
import type { TaxSettings } from '@/lib/demo/types'
import { cn } from '@/lib/utils'

import { RecordPaymentDialog } from './schedule'

/** The estimate in one sentence and one line of arithmetic. */
export function EstimateHero({ estimate, settings }: { estimate: TaxEstimate; settings: TaxSettings }) {
  const bracketed = !!settings.brackets?.length
  const effective = estimate.base > 0 ? estimate.estimatedTax / estimate.base : 0
  return (
    <section aria-labelledby="estimate-title" className="space-y-5">
      <h2 id="estimate-title" className="t-lead text-muted-foreground">
        Tax on what you have earned this year, so far
      </h2>
      <p className="t-figure text-[clamp(3.5rem,8vw,6.5rem)] tracking-[-0.045em] text-brand">
        <Odometer value={Math.round(estimate.estimatedTax)} format="usd" rollOnMount={false} />
      </p>
      <p className="max-w-xl text-[15px] text-pretty text-muted-foreground">
        <Fig>{money(estimate.taxableIncome, { whole: true })}</Fig> earned − <Fig>{money(estimate.deductions, { whole: true })}</Fig> in business costs
        {estimate.allowance > 0 && (
          <>
            {' '}
            − a <Fig>{money(estimate.allowance, { whole: true })}</Fig> allowance
          </>
        )}
        , taxed at <Fig>{bracketed ? `${pct(effective, 1)} on average` : pct(settings.rate)}</Fig>.
      </p>
    </section>
  )
}

function Fig({ children }: { children: ReactNode }) {
  return <span className="font-medium text-foreground tabular-nums">{children}</span>
}

/** Paid or set aside against what is owed, as one hairline bar and one sentence, with the one action that fixes a gap. */
export function CoverCard({ estimate }: { estimate: TaxEstimate }) {
  const { state, today, actions } = useDemo()
  const [moved, setMoved] = useState<number | null>(null)
  const owed = estimate.estimatedTax
  const covered = estimate.paid + estimate.setAside
  const ratio = owed > 0 ? covered / owed : 1
  const gap = Math.ceil(estimate.shortfall)
  const short = gap > 0
  const reserve = state.accounts.find((a) => a.purpose === 'tax')
  const everyday = state.accounts.find((a) => a.purpose === 'everyday') ?? state.accounts[0]
  const available = accountBalances(state, today).find((b) => b.account.id === everyday.id)?.balance ?? 0
  const move = Math.max(0, Math.min(gap, Math.floor(available)))
  const fill = `${Math.max(0, Math.min(1, ratio)) * 100}%`

  function moveNow() {
    const target = reserve?.id ?? actions.openTaxReserve()
    actions.transfer(everyday.id, target, move, { note: 'Tax set-aside' })
    setMoved(move)
  }

  return (
    <section aria-labelledby="cover-title" className="space-y-5 border-t border-border pt-5 lg:border-t-0 lg:border-l lg:pt-0 lg:pl-10">
      <h2 id="cover-title" className="text-xl leading-snug tracking-[-0.01em] text-pretty">
        {short ? (
          <>
            <span className="font-medium text-destructive tabular-nums">
              <Odometer value={gap} format="usd" rollOnMount={false} />
            </span>{' '}
            of it is not paid or set aside yet.
          </>
        ) : (
          'All of it is paid or set aside.'
        )}
      </h2>
      <div className="space-y-2">
        <div
          className="relative h-[3px] bg-border"
          role="img"
          aria-label={`${pct(Math.min(ratio, 9.99))} of the estimate is paid or set aside`}
        >
          <div className={cn('absolute inset-y-0 left-0 transition-[width] duration-500 ease-out motion-reduce:transition-none', short ? 'bg-foreground' : 'bg-success')} style={{ width: fill }} />
        </div>
        <div className="flex items-baseline justify-between gap-3">
          <p className="t-label text-muted-foreground">
            Paid or set aside <span className="text-foreground">{money(covered, { whole: true })}</span>
          </p>
          <p className="t-label text-muted-foreground">{pct(Math.min(ratio, 9.99))}</p>
        </div>
      </div>
      <p className="text-[14px] text-muted-foreground">Rule of thumb: put {pct(estimate.suggestedSetAsideRate)} of every payment aside.</p>
      {moved !== null && !short ? (
        <p className="animate-in fade-in-0 flex items-center gap-2 text-[14px] duration-200" role="status">
          <Check aria-hidden="true" className="size-4 text-success" />
          Moved {money(moved, { whole: true })} from {everyday.name} to {reserve?.name ?? 'the tax reserve'}.
        </p>
      ) : short ? (
        <div className="space-y-1.5">
          <Button onClick={moveNow} disabled={move <= 0} className="max-sm:h-11 max-sm:px-5">
            {move < gap ? `Move ${money(move, { whole: true })} to the tax reserve` : 'Move it to the tax reserve'}
          </Button>
          {move < gap && <p className="text-[12.5px] text-warning">Only {money(move, { whole: true })} is in {everyday.name} right now.</p>}
        </div>
      ) : null}
    </section>
  )
}

/** One line: the next payment, or the late ones, with a way to record it. */
export function NextPayment({ estimate }: { estimate: TaxEstimate }) {
  const { today } = useDemo()
  const [paying, setPaying] = useState<TaxQuarter | null>(null)
  const next = nextTaxDue(estimate)
  if (!next) return null
  const overdue = estimate.quarters.filter((q) => q.status === 'overdue')
  const days = diffDays(next.dueDate, today)
  const open = Math.max(0, next.amount - next.paid)

  return (
    <section aria-label="Next tax payment" className="flex flex-col gap-3 border-y border-border py-5 sm:flex-row sm:items-center sm:justify-between">
      <p className={cn('flex flex-wrap items-baseline gap-x-3 gap-y-1 text-[15px] text-pretty', overdue.length && 'text-destructive')}>
        <span className="t-label text-muted-foreground">Next payment</span>
        {overdue.length > 1
          ? `${overdue.length} quarterly payments are late. The oldest is ${next.label}.`
          : next.status === 'overdue'
            ? `${next.label} was due on ${formatDate(next.dueDate)} and is not paid yet.`
            : `${next.label}, about ${money(open, { whole: true })}, due in ${days} ${days === 1 ? 'day' : 'days'}.`}
      </p>
      {open > 0.5 && (
        <Button variant="outline" className="shrink-0 self-start max-sm:h-11 sm:self-auto" onClick={() => setPaying(next)}>
          Record {next.label} payment
        </Button>
      )}
      <RecordPaymentDialog quarter={paying} estimate={estimate} onClose={() => setPaying(null)} onRecorded={() => setPaying(null)} />
    </section>
  )
}
