'use client'

'use client'

import Link from 'next/link'
import { ArrowRight, ArrowUpRight } from 'lucide-react'
import { useEffect, useState, type ReactNode } from 'react'

import { Odometer } from '@/components/system'
import { kpis, liquidBalance, PERIODS } from '@/lib/demo/analytics'
import { money, signedMoney } from '@/lib/demo/format'
import { healthScore } from '@/lib/demo/insights'
import { receivablesSummary } from '@/lib/demo/invoices'
import { estimateTax } from '@/lib/demo/tax'
import type { DemoState, ISODate } from '@/lib/demo/types'
import { cn } from '@/lib/utils'

/** The numbers other pages show, taken at one moment so a change can be shown as before → after. */
export interface Snapshot {
  periodLabel: string
  income: number
  estimatedTax: number
  shortfall: number
  setAside: number
  suggestedRate: number
  health: number
  outstanding: number
  overdueCount: number
  liquid: number
}

export function takeSnapshot(state: DemoState, today: ISODate): Snapshot {
  const year = Number(today.slice(0, 4))
  const tax = estimateTax(state, year, today)
  const recv = receivablesSummary(state.invoices, today)
  return {
    periodLabel: PERIODS.find((p) => p.id === state.period)?.label ?? 'This period',
    income: kpis(state, state.period, today).income,
    estimatedTax: tax.estimatedTax,
    shortfall: tax.shortfall,
    setAside: tax.setAside,
    suggestedRate: tax.suggestedSetAsideRate,
    health: healthScore(state, today).score,
    outstanding: recv.outstanding,
    overdueCount: recv.overdueCount,
    liquid: liquidBalance(state, today),
  }
}

export interface Change {
  label: ReactNode
  before: number
  after: number
  kind?: 'usd' | 'number'
  /** Which direction is good news (colours the delta). */
  goodWhen?: 'up' | 'down' | 'neutral'
  href?: string
  hrefLabel?: string
}

/** One line of a before → after list: old figure struck through, new one rolling into place. */
export function ChangeRow({ label, before, after, kind = 'usd', goodWhen = 'up', href, hrefLabel, index = 0 }: Change & { index?: number }) {
  const delta = after - before
  const moved = Math.abs(delta) >= 0.5
  const good = moved && (goodWhen === 'up' ? delta > 0 : delta < 0)
  const fmt = (v: number) => (kind === 'usd' ? money(v, { whole: true }) : String(Math.round(v)))
  // Start on the old figure and roll to the new one as the row lands.
  const [shown, setShown] = useState(before)
  useEffect(() => {
    const t = window.setTimeout(() => setShown(after), 120 + index * 50)
    return () => window.clearTimeout(t)
  }, [after, index])
  return (
    <li
      className="animate-in fade-in-0 slide-in-from-bottom-1 fill-mode-backwards grid grid-cols-[minmax(0,1fr)_auto] items-baseline gap-x-4 gap-y-1 py-3 duration-200 ease-out motion-reduce:animate-none sm:grid-cols-[minmax(0,1fr)_auto_5.5rem]"
      style={{ animationDelay: `${index * 50}ms` }}
    >
      <span className="min-w-0 text-[14px]">
        {href ? (
          <Link href={href} className="group transition-colors duration-150 hover:text-brand">
            <span className="underline decoration-foreground/25 underline-offset-4 group-hover:decoration-brand">{label}</span>
            <ArrowUpRight aria-hidden="true" className="ml-1 inline-block size-3.5 align-[-0.125em] text-muted-foreground transition-[color,translate] duration-200 ease-out group-hover:translate-x-px group-hover:-translate-y-px group-hover:text-brand" />
            {hrefLabel && <span className="sr-only">({hrefLabel})</span>}
          </Link>
        ) : (
          label
        )}
      </span>
      <span className="flex items-baseline justify-end gap-2 text-[15px] tabular-nums">
        <s className={cn('text-[13px] text-muted-foreground decoration-1', !moved && 'no-underline')}>{fmt(before)}</s>
        <ArrowRight aria-hidden="true" className="size-3 self-center text-muted-foreground" />
        <span className="sr-only">now</span>
        <Odometer value={Math.round(shown)} format={kind === 'usd' ? 'usd' : 'number'} className="font-medium" rollOnMount={false} />
      </span>
      <span
        className={cn(
          't-label col-start-2 text-right sm:col-start-auto',
          !moved || goodWhen === 'neutral' ? 'text-muted-foreground' : good ? 'text-success' : 'text-destructive',
        )}
      >
        {!moved ? 'No change' : kind === 'usd' ? signedMoney(delta, { whole: true }) : `${delta > 0 ? '+' : '−'}${Math.abs(Math.round(delta))}`}
      </span>
    </li>
  )
}

export function ChangeList({ changes, className }: { changes: Change[]; className?: string }) {
  return (
    <ul className={cn('divide-y divide-border', className)}>
      {changes.map((c, i) => (
        <ChangeRow key={i} index={i} {...c} />
      ))}
    </ul>
  )
}
