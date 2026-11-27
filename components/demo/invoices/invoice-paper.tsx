import type { CSSProperties } from 'react'

import { formatDate, money } from '@/lib/demo/format'
import { invoiceSubtotal, invoiceTaxAmount, invoiceTotal, lineTotal } from '@/lib/demo/invoices'
import type { Client, InvoiceLine, InvoiceStatus, ISODate, Persona } from '@/lib/demo/types'
import { cn } from '@/lib/utils'

import { letterhead, termsLabel } from './format'
import { StatusChip } from './status-chip'

export interface PaperInvoice {
  number: string
  issueDate: ISODate
  dueDate: ISODate
  lines: Pick<InvoiceLine, 'description' | 'quantity' | 'unitPrice'>[]
  taxRate?: number
  notes?: string
  paidDate?: ISODate
}

interface InvoicePaperProps {
  invoice: PaperInvoice
  client?: Pick<Client, 'name' | 'email'>
  from: Pick<Persona, 'id' | 'name' | 'role'>
  /** Status tag on the sheet; `none` for a live preview without one. */
  status: InvoiceStatus | 'none'
  /** Fill the status tag: the status has just changed. */
  highlight?: boolean
  /** Version for the printer: no internal marks that the client should not see. */
  printable?: boolean
  className?: string
  id?: string
}

// The sheet is a document, so it stays ink on white in both themes (and on paper).
const SHEET: CSSProperties = {
  colorScheme: 'light',
  ['--card' as string]: '#ffffff',
  ['--background' as string]: '#ffffff',
  ['--card-foreground' as string]: '#0b0b0d',
  ['--foreground' as string]: '#0b0b0d',
  ['--muted' as string]: '#f1f1ef',
  ['--muted-foreground' as string]: '#5e5e64',
  ['--border' as string]: 'rgb(11 11 13 / 0.12)',
  ['--border-strong' as string]: '#0b0b0d',
  ['--brand' as string]: '#1d2bff',
  ['--brand-foreground' as string]: '#ffffff',
  ['--success' as string]: '#0a7d4f',
  ['--success-foreground' as string]: '#ffffff',
  ['--destructive' as string]: '#c8321e',
  ['--destructive-foreground' as string]: '#ffffff',
  ['--warning' as string]: '#8a5a00',
}

/** The invoice as a document: letterhead, bill-to, line items, totals, terms. */
export function InvoicePaper({ invoice, client, from, status, highlight = false, printable = false, className, id }: InvoicePaperProps) {
  const head = letterhead(from)
  const subtotal = invoiceSubtotal(invoice)
  const tax = invoiceTaxAmount(invoice)
  const total = invoiceTotal(invoice)
  const terms = termsLabel(invoice.issueDate, invoice.dueDate)
  const lines = invoice.lines.filter((l) => l.description.trim() || l.quantity || l.unitPrice)
  // A printed copy goes to the client, so it carries no internal "sent" mark.
  const tag = status === 'none' || (printable && status === 'sent') ? null : status

  return (
    <article
      id={id}
      aria-label={`Invoice ${invoice.number}`}
      style={SHEET}
      className={cn('invoice-paper relative rounded-md border border-border bg-card text-card-foreground', className)}
    >
      <div className="px-6 py-8 sm:px-12 sm:py-12">
        <header className="flex flex-wrap items-start justify-between gap-x-8 gap-y-6">
          <div className="min-w-0">
            <p className="text-xl leading-tight font-medium tracking-[-0.02em] sm:text-2xl">{head.name}</p>
            <p className="mt-1 text-[13px] text-muted-foreground">{head.role}</p>
            <p className="mt-0.5 text-[13px] break-all text-muted-foreground">{head.email}</p>
          </div>
          <div className="sm:text-right">
            <p className="t-label text-muted-foreground">Invoice</p>
            <p className="t-figure mt-2 text-[1.75rem] sm:text-[2rem]">{invoice.number}</p>
            {tag && (
              <div className="mt-3 flex sm:justify-end">
                <StatusChip status={tag} filled={highlight} />
              </div>
            )}
          </div>
        </header>

        <div className="mt-10 grid gap-6 border-t border-border-strong pt-5 sm:grid-cols-[minmax(0,1fr)_auto] sm:gap-12">
          <div className="min-w-0">
            <p className="t-label text-muted-foreground">Bill to</p>
            <p className="mt-2 font-medium">{client?.name ?? <span className="text-muted-foreground">Choose a client</span>}</p>
            {client?.email && <p className="text-[13px] break-all text-muted-foreground">{client.email}</p>}
          </div>
          <dl className="grid grid-cols-[auto_1fr] items-baseline gap-x-6 gap-y-1.5 text-[13.5px] tabular-nums sm:text-right">
            <dt className="t-label text-left text-muted-foreground">Issued</dt>
            <dd>{formatDate(invoice.issueDate)}</dd>
            <dt className="t-label text-left text-muted-foreground">Due</dt>
            <dd>{formatDate(invoice.dueDate)}</dd>
            <dt className="t-label text-left text-muted-foreground">Terms</dt>
            <dd>{terms}</dd>
            {invoice.paidDate && (
              <>
                <dt className="t-label text-left text-muted-foreground">Paid</dt>
                <dd>{formatDate(invoice.paidDate)}</dd>
              </>
            )}
          </dl>
        </div>

        <div className="mt-10">
          <div className="t-label flex items-baseline gap-4 border-b border-border-strong pb-2 text-muted-foreground">
            <span className="flex-1">Description</span>
            <span className="hidden w-32 text-right sm:block">Qty × rate</span>
            <span className="w-24 text-right">Amount</span>
          </div>
          <ul className="divide-y divide-border">
            {lines.length === 0 && <li className="py-3 text-sm text-muted-foreground">Add a line item to see it here.</li>}
            {lines.map((line, i) => (
              <li key={i} className="py-3 text-[14px]">
                <div className="flex items-baseline gap-4">
                  <span className="min-w-0 flex-1 break-words">{line.description || <span className="text-muted-foreground">Untitled item</span>}</span>
                  <span className="hidden w-32 shrink-0 text-right text-[13px] text-muted-foreground tabular-nums sm:block">
                    {fmtQty(line.quantity)} × {money(line.unitPrice)}
                  </span>
                  <span className="w-24 shrink-0 text-right tabular-nums">{money(lineTotal(line))}</span>
                </div>
                <p className="text-[12.5px] text-muted-foreground tabular-nums sm:hidden">
                  {fmtQty(line.quantity)} × {money(line.unitPrice)}
                </p>
              </li>
            ))}
          </ul>

          <dl className="mt-1 ml-auto grid w-full max-w-80 grid-cols-[1fr_auto] items-baseline gap-x-6 border-t border-border pt-3 text-[14px] tabular-nums">
            <dt className="text-muted-foreground">Subtotal</dt>
            <dd className="text-right">{money(subtotal)}</dd>
            {invoice.taxRate ? (
              <>
                <dt className="mt-1 text-muted-foreground">Tax {+(invoice.taxRate * 100).toFixed(2)}%</dt>
                <dd className="mt-1 text-right">{money(tax)}</dd>
              </>
            ) : null}
            <dt aria-hidden="true" className="col-span-2 mt-3 h-0 border-t border-border-strong" />
            <dt className="pt-3 font-medium">Total due</dt>
            <dd className="t-figure pt-3 text-right text-[1.75rem]">{money(total)}</dd>
          </dl>
        </div>

        {invoice.notes && (
          <div className="mt-10 max-w-prose">
            <p className="t-label text-muted-foreground">Notes</p>
            <p className="mt-2 text-[13.5px] whitespace-pre-line">{invoice.notes}</p>
          </div>
        )}

        <footer className="mt-12 flex flex-wrap items-end justify-between gap-x-6 gap-y-3 border-t border-border pt-4 text-[12.5px] text-muted-foreground">
          <p className="max-w-sm text-pretty">
            Please pay {money(total)} by {formatDate(invoice.dueDate)}, quoting {invoice.number}.
          </p>
          <p className="t-label">Fictional · demo document, not a real bill</p>
        </footer>
      </div>
    </article>
  )
}

function fmtQty(q: number) {
  return Number.isInteger(q) ? String(q) : q.toFixed(2).replace(/0$/, '')
}
