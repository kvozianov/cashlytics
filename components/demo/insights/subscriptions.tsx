'use client'

import { useState } from 'react'

import { DashNote } from '@/components/demo/ui'
import { Switch } from '@/components/ui/switch'
import { money, pct } from '@/lib/demo/format'
import { useKpis, usePersona, useSubscriptions } from '@/lib/demo/hooks'
import { cn } from '@/lib/utils'

/** Recurring charges with a what-if "cancel" switch on each. */
export function SubscriptionsAudit() {
  const persona = usePersona()
  const subs = useSubscriptions()
  const year = useKpis('last-12-months')
  const [cancelled, setCancelled] = useState<{ persona: string; set: string[] }>({ persona: persona.id, set: [] })
  const [showAll, setShowAll] = useState(false)
  const picked = cancelled.persona === persona.id ? cancelled.set : []

  const active = subs.filter((s) => s.active)
  const monthly = active.reduce((s, x) => s + x.monthlyCost, 0)
  const saving = active.filter((s) => picked.includes(s.merchant)).reduce((s, x) => s + x.yearlyCost, 0)
  const rateAfter = year.income > 0 ? (year.net + saving) / year.income : 0
  const rows = showAll ? active : active.slice(0, 8)

  const toggle = (merchant: string, on: boolean) =>
    setCancelled({ persona: persona.id, set: on ? [...picked, merchant] : picked.filter((m) => m !== merchant) })

  if (!active.length) {
    return <p className="text-muted-foreground">No recurring charges found. The rules look for the same merchant charging a similar amount every month or year.</p>
  }

  return (
    <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_17rem]">
      <div className="min-w-0">
        <p className="max-w-2xl text-lg text-pretty">
          {active.length} recurring charges cost <span className="font-medium tabular-nums">{money(monthly * 12, { whole: true })}</span> a year.
        </p>
        <ul className="mt-6 divide-y divide-border border-y border-border">
          {rows.map((s) => {
            const isCancelled = picked.includes(s.merchant)
            const id = `cancel-${s.merchant.replace(/\W+/g, '-').toLowerCase()}`
            return (
              <li key={s.merchant} className="grid min-h-14 grid-cols-[minmax(0,1fr)_auto_auto] items-center gap-x-4 py-3">
                <div className="min-w-0">
                  <p className={cn('truncate text-[15px] transition-colors duration-200', isCancelled && 'text-muted-foreground line-through decoration-1')}>{s.merchant}</p>
                  {s.priceChange && (
                    <p className="mt-0.5 text-xs text-destructive">
                      price up from {money(s.priceChange.from)}
                    </p>
                  )}
                </div>
                <span className="text-right text-sm tabular-nums">
                  {money(s.amount)}
                  <span className="text-muted-foreground">/{s.cadence === 'monthly' ? 'mo' : 'yr'}</span>
                </span>
                <span className="flex items-center gap-2">
                  <Switch id={id} checked={isCancelled} onCheckedChange={(on) => toggle(s.merchant, on)} aria-label={`Cancel ${s.merchant} (what-if)`}
                    className="relative after:absolute after:-inset-x-1 after:-inset-y-3 after:content-['']"
                  />
                  <label htmlFor={id} className="hidden text-xs text-muted-foreground sm:inline">
                    Cancel
                  </label>
                </span>
              </li>
            )
          })}
        </ul>
        {active.length > 8 && (
          <button type="button" onClick={() => setShowAll((v) => !v)} className="mt-3 min-h-11 text-sm font-medium underline underline-offset-4 hover:text-brand">
            {showAll ? 'Show fewer' : `Show all ${active.length}`}
          </button>
        )}
      </div>

      <aside aria-live="polite" className="h-fit space-y-3 border-t border-border pt-4 lg:sticky lg:top-[calc(var(--demo-topbar-h)+1.5rem)]">
        <p className="t-label text-muted-foreground">What if you cancelled them?</p>
        {picked.length ? (
          <>
            <p className="t-figure text-[2.5rem] text-success">+{money(saving, { whole: true })}</p>
            <p className="text-sm text-pretty">
              a year back.{year.income > 0 && <> You would keep {pct(rateAfter)} of your income instead of {pct(year.savingsRate)}.</>}
            </p>
            <button type="button" onClick={() => setCancelled({ persona: persona.id, set: [] })} className="min-h-11 text-sm underline underline-offset-4 hover:text-brand sm:min-h-0">
              Clear
            </button>
          </>
        ) : (
          <p className="text-sm text-pretty">Flip “Cancel” on a row to see what it frees up in a year.</p>
        )}
        <DashNote className="pt-2">What-if only: nothing is cancelled</DashNote>
      </aside>
    </div>
  )
}
