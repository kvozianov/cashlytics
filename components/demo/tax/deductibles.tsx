'use client'

import Link from 'next/link'
import { useMemo } from 'react'

import { CategoryBadge } from '@/components/demo/ui'
import { Switch } from '@/components/ui/switch'
import { getCategory } from '@/lib/demo/categories'
import { money } from '@/lib/demo/format'
import { useDemo } from '@/lib/demo/store'
import { marginalRate, type TaxEstimate } from '@/lib/demo/tax'
import type { CategoryId, TaxSettings } from '@/lib/demo/types'
import { cn } from '@/lib/utils'

import { deductibleRows, taxSavedByDeductions } from './model'

/** Business costs by category with a deductible switch each, and what the deductions save. */
export function Deductibles({ estimate, settings, onCommit }: { estimate: TaxEstimate; settings: TaxSettings; onCommit: (patch: Partial<TaxSettings>) => void }) {
  const { state, today } = useDemo()
  const rows = useMemo(() => deductibleRows({ transactions: state.transactions, taxSettings: settings }, estimate.year, today), [state.transactions, settings, estimate.year, today])
  const saved = taxSavedByDeductions(estimate, settings)
  const rate = marginalRate(estimate.base, settings)

  const toggle = (id: CategoryId, on: boolean) => {
    const overrides = { ...(settings.deductibleOverrides ?? {}) }
    if (on === getCategory(id).deductibleByDefault) delete overrides[id]
    else overrides[id] = on
    onCommit({ deductibleOverrides: overrides })
  }

  return (
    <section
      id="deductibles"
      aria-labelledby="deductibles-title"
      className="scroll-mt-40 rounded-md outline-offset-8 transition-[outline-color] duration-300 data-[flash]:outline-2 data-[flash]:outline-brand sm:scroll-mt-28"
    >
      <div className="mb-5 flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
        <div className="space-y-1">
          <h2 id="deductibles-title" className="text-lg font-medium tracking-[-0.01em]">
            Deductible costs, {estimate.year}
          </h2>
          <p className="text-[14px] text-muted-foreground">Switch a category off if it was not really for the work. Everything recomputes.</p>
        </div>
        <p className="text-right">
          <span className="t-label block text-muted-foreground">Tax saved</span>
          <span className="mt-1 block text-2xl font-medium tracking-[-0.02em] text-success tabular-nums">{money(saved, { whole: true })}</span>
        </p>
      </div>
      {rows.length === 0 ? (
        <p className="border-y border-border py-6 text-[14px] text-pretty text-muted-foreground">
          No business costs recorded this year, so nothing reduces the taxable income. Costs you buy for the work (software, equipment, a course) can go in{' '}
          <Link href="/demo/transactions" className="text-foreground underline decoration-foreground/25 underline-offset-4 hover:text-brand hover:decoration-brand">
            Transactions
          </Link>{' '}
          under a business category.
        </p>
      ) : (
        <ul className="divide-y divide-border border-y border-border">
          {rows.map((r) => (
            <li key={r.categoryId} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-0.5 py-3 sm:grid-cols-[minmax(0,1fr)_6rem_8rem_auto]">
              <div className="col-start-1 row-start-1 flex min-w-0 items-center gap-2">
                <CategoryBadge categoryId={r.categoryId} size="sm" className="min-w-0" />
                <span className="hidden text-[12.5px] text-muted-foreground tabular-nums sm:inline">{r.count}×</span>
              </div>
              <span
                className={cn(
                  'col-start-1 row-start-2 text-[14px] tabular-nums sm:col-start-2 sm:row-start-1 sm:text-right',
                  !r.deductible && 'text-muted-foreground line-through decoration-1',
                )}
              >
                {money(r.total, { whole: true })}
              </span>
              <span
                className={cn(
                  'col-start-1 row-start-3 text-[13px] tabular-nums sm:col-start-3 sm:row-start-1 sm:text-right',
                  r.deductible ? 'text-success' : 'text-muted-foreground',
                )}
              >
                {r.deductible ? `saves ${money(r.total * rate, { whole: true })}` : 'not counted'}
              </span>
              <Switch
                className="col-start-2 row-span-3 row-start-1 sm:col-start-4 sm:row-span-1"
                checked={r.deductible}
                onCheckedChange={(on) => toggle(r.categoryId, on)}
                aria-label={`Count ${getCategory(r.categoryId).label} as deductible`}
              />
            </li>
          ))}
        </ul>
      )}
      <p className="pt-3 text-[13px] text-pretty text-muted-foreground">
        A deduction saves the tax rate, not the whole cost: {money(100)} of costs at {Math.round(rate * 100)}% saves {money(100 * rate)}.{' '}
        <Link href="/demo/learn?lesson=deductible" className="text-foreground underline decoration-foreground/25 underline-offset-4 hover:text-brand hover:decoration-brand">
          Two-minute lesson
        </Link>
      </p>
    </section>
  )
}
