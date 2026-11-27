'use client'

import { memo, useMemo } from 'react'

import { CategoryBadge, Money } from '@/components/demo/ui'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { totals, type Totals } from '@/lib/demo/analytics'
import { needsReview } from '@/lib/demo/categorize'
import { monthKey, weekday } from '@/lib/demo/dates'
import { formatDate, formatMonth, signedMoney } from '@/lib/demo/format'
import type { Transaction } from '@/lib/demo/types'
import { cn } from '@/lib/utils'

import { PAGE_SIZE } from './ledger-utils'

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

interface RowProps {
  tx: Transaction
  selecting: boolean
  selected: boolean
  active: boolean
  showBankText: boolean
  onToggle: (id: string, range: boolean) => void
  onOpen: (id: string) => void
}

/** One line of the statement: what, category, amount. Bank text only when asked for. */
const TxRow = memo(function TxRow({ tx, selecting, selected, active, showBankText, onToggle, onOpen }: RowProps) {
  const review = needsReview(tx)
  return (
    <li
      className={cn(
        'group relative flex items-center gap-3 py-3 pr-1 pl-3 transition-colors duration-150 sm:pl-4',
        'hover:bg-muted/60',
        selected && 'bg-brand/[0.07] hover:bg-brand/10 dark:bg-brand/[0.12] dark:hover:bg-brand/15',
        active && 'bg-muted',
      )}
    >
      {selecting && (
        <Checkbox
          checked={selected}
          onClick={(e) => {
            e.stopPropagation()
            onToggle(tx.id, e.shiftKey)
          }}
          aria-label={`Select ${tx.merchant}, ${formatDate(tx.date)}`}
          className="relative z-10 size-4"
        />
      )}
      <div className="flex min-w-0 flex-1 flex-col gap-1.5 md:flex-row md:items-center md:gap-4">
        <div className="min-w-0 md:flex-1">
          <button
            type="button"
            onClick={(e) => (selecting ? onToggle(tx.id, e.shiftKey) : onOpen(tx.id))}
            className="block max-w-full truncate text-left text-[15px] leading-snug after:absolute after:inset-0 after:content-[''] focus-visible:outline-none focus-visible:after:outline-2 focus-visible:after:-outline-offset-2 focus-visible:after:outline-ring"
          >
            {tx.merchant}
          </button>
          {showBankText && <p className="t-label mt-0.5 truncate normal-case text-muted-foreground">{tx.description}</p>}
        </div>
        <div className="flex min-w-0 items-center gap-2 md:w-64 md:shrink-0">
          <CategoryBadge categoryId={tx.categoryId} size="sm" className="min-w-0" />
          {review && (
            <span className="t-label shrink-0 text-warning" title="Waiting in To review">
              Review
            </span>
          )}
        </div>
      </div>
      <Money
        value={tx.amount}
        signed
        tone={tx.categoryId === 'transfer' ? 'plain' : 'auto'}
        className="shrink-0 self-start text-right text-[15px] leading-snug md:w-28 md:self-center"
      />
    </li>
  )
})

interface DayGroup {
  date: string
  items: Transaction[]
}
interface MonthGroup {
  month: string
  days: DayGroup[]
}

function groupPage(rows: Transaction[]): MonthGroup[] {
  const months: MonthGroup[] = []
  for (const t of rows) {
    const m = monthKey(t.date)
    let mg = months[months.length - 1]
    if (!mg || mg.month !== m) {
      mg = { month: m, days: [] }
      months.push(mg)
    }
    let dg = mg.days[mg.days.length - 1]
    if (!dg || dg.date !== t.date) {
      dg = { date: t.date, items: [] }
      mg.days.push(dg)
    }
    dg.items.push(t)
  }
  return months
}

function monthTotalsOf(rows: Transaction[]): Map<string, Totals> {
  const buckets = new Map<string, Transaction[]>()
  for (const t of rows) {
    const k = monthKey(t.date)
    const list = buckets.get(k)
    if (list) list.push(t)
    else buckets.set(k, [t])
  }
  return new Map([...buckets].map(([k, list]) => [k, totals(list)]))
}

interface LedgerProps {
  rows: Transaction[]
  page: number
  onPage: (page: number) => void
  grouped: boolean
  selecting: boolean
  showBankText: boolean
  selected: Set<string>
  activeId: string | null
  onToggle: (id: string, range: boolean) => void
  onOpen: (id: string) => void
}

/** The statement: month bands with one net figure, date gutters, quiet rows, one totals line. */
export function Ledger({ rows, page, onPage, grouped, selecting, showBankText, selected, activeId, onToggle, onOpen }: LedgerProps) {
  const pages = Math.max(1, Math.ceil(rows.length / PAGE_SIZE))
  const current = Math.min(page, pages)
  const slice = useMemo(() => rows.slice((current - 1) * PAGE_SIZE, current * PAGE_SIZE), [rows, current])
  const monthTotals = useMemo(() => monthTotalsOf(rows), [rows])
  const sum = useMemo(() => totals(rows), [rows])
  const groups = useMemo(() => (grouped ? groupPage(slice) : []), [grouped, slice])

  const row = (t: Transaction) => (
    <TxRow
      key={t.id}
      tx={t}
      selecting={selecting}
      selected={selected.has(t.id)}
      active={activeId === t.id}
      showBankText={showBankText}
      onToggle={onToggle}
      onOpen={onOpen}
    />
  )

  const go = (p: number) => {
    onPage(p)
    document.getElementById('ledger-top')?.scrollIntoView({ block: 'start', behavior: 'smooth' })
  }

  return (
    <div data-tour="ledger" className="min-w-0 border-t border-border">
      <div id="ledger-top" className="scroll-mt-[calc(var(--ledger-top)+1rem)]" />
      {grouped ? (
        groups.map((mg) => {
          const mt = monthTotals.get(mg.month)!
          return (
            <section key={mg.month} aria-label={formatMonth(mg.month, { long: true })}>
              <header
                className="sticky top-[var(--ledger-top)] z-20 flex h-11 items-center justify-between gap-3 border-b border-border bg-background"
                title={`Money in ${signedMoney(mt.income)} · money out ${signedMoney(-mt.expenses)}`}
              >
                <h3 className="t-label text-muted-foreground">{formatMonth(mg.month, { long: true })}</h3>
                <span className="flex items-baseline gap-2">
                  <span className="t-label text-muted-foreground">Net</span>
                  <Money value={mt.net} signed tone={mt.net > 0 ? 'auto' : 'plain'} className="text-[14px] font-medium" />
                </span>
              </header>
              {mg.days.map((dg) => (
                <div key={dg.date} className="grid grid-cols-[2.75rem_minmax(0,1fr)] border-b border-border sm:grid-cols-[3.5rem_minmax(0,1fr)]">
                  <div>
                    <div className="sticky top-[calc(var(--ledger-top)+2.75rem)] flex flex-col items-start py-3 tabular-nums">
                      <span className="text-[15px] leading-snug font-medium">{Number(dg.date.slice(8, 10))}</span>
                      <span className="t-label text-[10px] text-muted-foreground">{WEEKDAYS[weekday(dg.date)]}</span>
                    </div>
                  </div>
                  <ul className="min-w-0 divide-y divide-border" aria-label={formatDate(dg.date, { weekday: true })}>
                    {dg.items.map(row)}
                  </ul>
                </div>
              ))}
            </section>
          )
        })
      ) : (
        <div>
          {slice.map((t) => (
            <div key={t.id} className="grid grid-cols-[2.75rem_minmax(0,1fr)] border-b border-border sm:grid-cols-[3.5rem_minmax(0,1fr)]">
              <div className="flex flex-col items-start py-3 tabular-nums">
                <span className="text-[15px] leading-snug font-medium">{Number(t.date.slice(8, 10))}</span>
                <span className="t-label text-[10px] text-muted-foreground">{MONTHS[Number(t.date.slice(5, 7)) - 1]}</span>
              </div>
              <ul className="min-w-0">{row(t)}</ul>
            </div>
          ))}
        </div>
      )}

      <footer className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 border-t border-border-strong py-4">
        <p
          className="flex flex-wrap items-baseline gap-x-2 text-sm text-muted-foreground"
          title={`Money in ${signedMoney(sum.income)} · money out ${signedMoney(-sum.expenses)}. Transfers between your own accounts are not counted.`}
        >
          <span className="tabular-nums">
            {rows.length.toLocaleString('en-US')} {rows.length === 1 ? 'transaction' : 'transactions'}, net
          </span>
          <Money value={sum.net} signed tone={sum.net > 0 ? 'auto' : 'plain'} className="text-[15px] font-medium" />
        </p>
        {pages > 1 && (
          <nav aria-label="Pages" className="flex items-center gap-1">
            <Button variant="outline" size="sm" className="max-sm:h-11 max-sm:px-4" disabled={current <= 1} onClick={() => go(current - 1)}>
              Previous
            </Button>
            <span className="px-3 text-sm text-muted-foreground tabular-nums" aria-live="polite">
              {current} of {pages}
            </span>
            <Button variant="outline" size="sm" className="max-sm:h-11 max-sm:px-4" disabled={current >= pages} onClick={() => go(current + 1)}>
              Next
            </Button>
          </nav>
        )}
      </footer>
    </div>
  )
}
