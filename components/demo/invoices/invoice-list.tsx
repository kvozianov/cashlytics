'use client'

import { FileText } from 'lucide-react'
import { useMemo, useState } from 'react'

import { DashButton } from '@/components/demo/tax/quiet'
import { EmptyState } from '@/components/demo/ui'
import { money } from '@/lib/demo/format'
import { useInvoices } from '@/lib/demo/hooks'
import { useDemo } from '@/lib/demo/store'
import { cn } from '@/lib/utils'

import { STATUS_FILTERS, STATUS_LABEL, type StatusFilter } from './format'
import { StatusChip } from './status-chip'

const LIMIT = 8

interface InvoiceListProps {
  filter: StatusFilter
  onFilter: (f: StatusFilter) => void
  onOpen: (id: string) => void
  onSample: () => void
  onNew: () => void
}

export function InvoiceList({ filter, onFilter, onOpen, onSample, onNew }: InvoiceListProps) {
  const { persona } = useDemo()
  const rows = useInvoices()

  const counts = useMemo(() => {
    const c: Record<StatusFilter, number> = { all: rows.length, draft: 0, sent: 0, overdue: 0, paid: 0 }
    for (const r of rows) c[r.status]++
    return c
  }, [rows])

  const [all, setAll] = useState(false)
  const visible = useMemo(
    () =>
      rows
        .filter((r) => filter === 'all' || r.status === filter)
        .sort((a, b) => {
          // Problems first in "all"; the most overdue leads, everything else is newest first.
          const rank = (s: string) => (filter === 'all' ? ({ overdue: 0, draft: 1, sent: 2, paid: 3 } as Record<string, number>)[s] : 0)
          const late = a.status === 'overdue' && b.status === 'overdue' ? a.invoice.dueDate.localeCompare(b.invoice.dueDate) : 0
          return rank(a.status) - rank(b.status) || late || b.invoice.issueDate.localeCompare(a.invoice.issueDate) || b.invoice.number.localeCompare(a.invoice.number)
        }),
    [rows, filter],
  )
  const shown = all ? visible : visible.slice(0, LIMIT)

  return (
    <section aria-labelledby="invoice-list-title" data-tour="invoice-list" className="min-w-0 space-y-5">
      <h2 id="invoice-list-title" className="sr-only">
        Invoices
      </h2>
      <div
        className="flex h-11 w-fit max-w-full items-center gap-0.5 overflow-x-auto rounded-full border border-border p-[3px] [scrollbar-width:none] sm:h-10"
        role="group"
        aria-label="Filter by status"
      >
        {STATUS_FILTERS.map((f) => (
          <button
            key={f}
            type="button"
            aria-pressed={filter === f}
            onClick={() => onFilter(f)}
            className={cn(
              'flex h-full shrink-0 items-center gap-1.5 rounded-full px-3 text-[13px] font-medium whitespace-nowrap transition-[background-color,color] duration-200 ease-out sm:px-3.5 sm:text-sm',
              filter === f ? 'bg-foreground text-background' : 'text-muted-foreground hover:text-foreground',
            )}
          >
            {f === 'all' ? 'All' : STATUS_LABEL[f]}
            {(f === 'overdue' || f === 'draft') && counts[f] > 0 && (
              <span className={cn('font-mono text-[11px] tabular-nums [font-stretch:88%]', filter !== f && f === 'overdue' ? 'text-destructive' : 'opacity-70')}>{counts[f]}</span>
            )}
          </button>
        ))}
      </div>

      {visible.length === 0 ? (
        <div>
          {rows.length === 0 || persona.id === 'starter' ? (
            <EmptyState
              icon={FileText}
              title={rows.length === 0 ? 'No invoices yet' : `No ${filter === 'all' ? '' : STATUS_LABEL[filter as Exclude<StatusFilter, 'all'>].toLowerCase()} invoices`}
              description="An invoice asks a client to pay for work you did. Once it is paid here, the money lands in your income and the tax estimate updates by itself."
              action={{ label: 'Create a sample invoice', onClick: onSample }}
            />
          ) : (
            <EmptyState
              icon={FileText}
              title={`No ${STATUS_LABEL[filter as Exclude<StatusFilter, 'all'>].toLowerCase()} invoices`}
              description={filter === 'overdue' ? 'Every sent invoice is within its terms. Nice.' : 'Nothing in this list right now.'}
              action={{ label: 'New invoice', onClick: onNew }}
            />
          )}
        </div>
      ) : (
        <>
          <ul className="divide-y divide-border border-y border-border">
            {shown.map(({ invoice, status, total, client }) => (
              <li key={invoice.id} data-tour={status === 'overdue' ? 'invoice-overdue' : status === 'sent' ? 'invoice-unpaid' : undefined}>
                <button
                  type="button"
                  onClick={() => onOpen(invoice.id)}
                  className="grid w-full grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-1 py-3.5 pr-1 pl-1 text-left transition-colors duration-150 hover:bg-muted/60 focus-visible:-outline-offset-2 sm:grid-cols-[minmax(0,1fr)_11rem_7rem] sm:pl-3"
                >
                  <span className="row-span-2 min-w-0 self-start sm:row-span-1 sm:self-center">
                    <span className="block truncate text-[15px] leading-snug">{client?.name ?? '—'}</span>
                    <span className="t-label block text-muted-foreground">{invoice.number}</span>
                  </span>
                  <span className="col-start-2 row-start-2 justify-self-end sm:col-start-auto sm:row-start-auto sm:justify-self-start">
                    <StatusChip status={status} size="sm" />
                  </span>
                  <span className="col-start-2 row-start-1 text-right text-[15px] leading-snug font-medium tracking-[-0.01em] tabular-nums sm:col-start-auto sm:row-start-auto">
                    {money(total, { whole: total % 1 === 0 })}
                  </span>
                </button>
              </li>
            ))}
          </ul>
          {visible.length > LIMIT && (
            <DashButton onClick={() => setAll((a) => !a)}>{all ? 'Show fewer' : `Show all ${visible.length}`}</DashButton>
          )}
        </>
      )}
    </section>
  )
}
