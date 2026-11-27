'use client'

import Link from 'next/link'
import { ChevronDown } from 'lucide-react'
import { useMemo, useState } from 'react'

import { DashNote } from '@/components/demo/ui'
import { money, pct } from '@/lib/demo/format'
import { useDemo } from '@/lib/demo/store'
import { cn } from '@/lib/utils'

import { needsWantsSplit } from './model'

const PARTS = [
  { id: 'needs', label: 'Needs', target: 0.5, tone: 'bg-foreground', text: 'text-background', hint: 'Rent, bills, groceries, transport, insurance, loan payments' },
  { id: 'wants', label: 'Wants', target: 0.3, tone: 'bg-faint', text: 'text-foreground', hint: 'Eating out, shopping, subscriptions, trips' },
  { id: 'saved', label: 'Left to save', target: 0.2, tone: 'bg-success', text: 'text-background', hint: 'Income minus everything spent' },
] as const

const BUSINESS_HINT = {
  needs: 'Stock, payroll, the stall lease, insurance, the loan',
  wants: 'Marketing, software, equipment, fees',
  saved: 'Profit kept after all costs',
} as const

/** The persona's real spending laid over the 50/30/20 rule of thumb. */
export function FiftyThirtyTwenty() {
  const { state, today, persona } = useDemo()
  const split = useMemo(() => needsWantsSplit(state, today), [state, today])
  const business = persona.kind === 'business'
  const [open, setOpen] = useState(false)

  if (split.income <= 0) {
    return null
  }
  const share = { needs: split.needs / split.income, wants: split.wants / split.income, saved: Math.max(0, split.saved) / split.income }
  const overspent = split.saved < 0
  const worst = PARTS.map((p) => ({ ...p, gap: p.id === 'saved' ? p.target - share.saved : share[p.id] - p.target })).sort((a, b) => b.gap - a.gap)[0]

  return (
    <section aria-labelledby="split-title" className="border-t border-border pt-2">
      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-1">
        <h2 id="split-title" className="text-[17px] font-medium tracking-[-0.01em]">
          <button
            type="button"
            aria-expanded={open}
            aria-controls="split-body"
            onClick={() => setOpen((o) => !o)}
            className="flex min-h-11 items-center gap-2 text-left transition-colors duration-150 hover:text-brand"
          >
            How your spending splits: the 50 / 30 / 20 check
            <ChevronDown aria-hidden="true" className={cn('size-4 shrink-0 text-muted-foreground transition-transform duration-200 ease-out', open && 'rotate-180')} />
          </button>
        </h2>
        {open && (
          <Link href="/demo/learn?lesson=budget-50-30-20" className="text-[13.5px] underline decoration-foreground/25 underline-offset-4 hover:text-brand hover:decoration-brand">
            Two-minute lesson
          </Link>
        )}
      </div>
      {open && (
      <div id="split-body" className="animate-in fade-in-0 space-y-6 pt-4 pb-2 duration-200 ease-out motion-reduce:animate-none">
        <p className="text-[14px] text-muted-foreground">
          {business
            ? 'A personal-budget rule of thumb; for the kiosk read it as essential costs, other costs and what is kept.'
            : 'A starting point, not a law: half for needs, under a third for wants, a fifth or more saved.'}
        </p>
        <div>
          <div className="t-label mb-2 flex justify-between text-muted-foreground">
            <span>You, last 3 months</span>
            <span>{money(split.income, { whole: true })} / month in</span>
          </div>
          <div className="flex h-7 w-full gap-[2px] overflow-hidden" role="img" aria-label={PARTS.map((p) => `${p.label} ${pct(share[p.id])}`).join(', ')}>
            {PARTS.map((p) =>
              share[p.id] > 0 ? (
                <div key={p.id} className={cn('t-label flex items-center px-2', p.tone, p.text)} style={{ flexGrow: share[p.id], flexBasis: 0 }}>
                  {share[p.id] >= 0.08 && pct(share[p.id])}
                </div>
              ) : null,
            )}
          </div>
          <div className="t-label mt-4 mb-2 text-muted-foreground">Rule of thumb</div>
          <div className="flex h-[3px] w-full gap-[2px]" aria-hidden="true">
            {PARTS.map((p) => (
              <div key={p.id} className={cn('opacity-40', p.tone)} style={{ flexGrow: p.target, flexBasis: 0 }} />
            ))}
          </div>
        </div>

        <dl className="grid gap-x-6 gap-y-5 sm:grid-cols-3">
          {PARTS.map((p) => {
            const amount = p.id === 'saved' ? split.saved : split[p.id]
            const off = p.id === 'saved' ? share.saved < p.target - 0.02 : share[p.id] > p.target + 0.02
            return (
              <div key={p.id} className="border-t border-border pt-3">
                <dt className="flex items-center gap-2 text-[13.5px] font-medium">
                  <span aria-hidden="true" className={cn('h-[3px] w-3', p.tone)} />
                  {p.label}
                  <span className="font-normal text-muted-foreground">· aim {pct(p.target)}</span>
                </dt>
                <dd className={cn('mt-1.5 text-2xl font-medium tracking-[-0.02em] tabular-nums', off && 'text-destructive')}>
                  {pct(p.id === 'saved' && overspent ? split.saved / split.income : share[p.id])}
                  <span className="ml-2 text-[13px] font-normal tracking-normal text-muted-foreground">{money(amount, { whole: true })}</span>
                </dd>
                <dd className="mt-1 text-[12.5px] text-muted-foreground">{business ? BUSINESS_HINT[p.id] : p.hint}</dd>
              </div>
            )
          })}
        </dl>
        {worst.gap > 0.03 && (
          <DashNote tone="brand">
            {worst.id === 'saved'
              ? overspent
                ? 'Spending more than comes in. Trim the biggest want first.'
                : `Saving ${pct(share.saved)}; the rule says ${pct(worst.target)}.`
              : `${worst.label} take ${pct(share[worst.id])}; the rule says ${pct(worst.target)}.`}
          </DashNote>
        )}
      </div>
      )}
    </section>
  )
}
