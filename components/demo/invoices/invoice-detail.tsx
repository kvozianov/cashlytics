'use client'

import Link from 'next/link'
import { Check, Copy, PencilLine, Printer, Send, Trash2 } from 'lucide-react'
import { useEffect, useId, useMemo, useRef, useState } from 'react'

import { DashNote } from '@/components/demo/ui'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet'
import { accountBalances } from '@/lib/demo/analytics'
import { isValidISODate } from '@/lib/demo/dates'
import { formatDate, money, relativeDays, signedMoney } from '@/lib/demo/format'
import { daysOverdue, invoiceStatus, invoiceTotal } from '@/lib/demo/invoices'
import { demoReducer } from '@/lib/demo/reducer'
import { useDemo } from '@/lib/demo/store'
import { estimateTax } from '@/lib/demo/tax'
import type { Invoice } from '@/lib/demo/types'
import { cn } from '@/lib/utils'

import { STATUS_LABEL } from './format'
import { InvoicePaper } from './invoice-paper'
import { ChangeList, takeSnapshot, type Snapshot } from './knock-on'
import { PrintPortal } from './print-portal'
import { StatusChip } from './status-chip'

interface InvoiceDetailProps {
  invoiceId: string | null
  onClose: () => void
  onEdit: (invoice: Invoice) => void
  onDuplicate: (invoice: Invoice) => void
}

export function InvoiceDetail({ invoiceId, onClose, onEdit, onDuplicate }: InvoiceDetailProps) {
  const { state } = useDemo()
  const invoice = invoiceId ? state.invoices.find((i) => i.id === invoiceId) : undefined
  return (
    <Sheet open={!!invoice} onOpenChange={(o) => !o && onClose()}>
      <SheetContent side="right" className="w-full gap-0 overflow-y-auto p-0 sm:max-w-3xl">
        {invoice && <DetailBody key={invoice.id} invoice={invoice} onClose={onClose} onEdit={onEdit} onDuplicate={onDuplicate} />}
      </SheetContent>
    </Sheet>
  )
}

interface PaidMoment {
  before: Snapshot
  amount: number
  movedToReserve?: number
}

function DetailBody({ invoice, onClose, onEdit, onDuplicate }: { invoice: Invoice; onClose: () => void; onEdit: (i: Invoice) => void; onDuplicate: (i: Invoice) => void }) {
  const { state, today, persona, actions } = useDemo()
  const uid = useId()
  const client = state.clients.find((c) => c.id === invoice.clientId)
  const status = invoiceStatus(invoice, today)
  const total = invoiceTotal(invoice)
  const late = daysOverdue(invoice, today)

  const [paying, setPaying] = useState(false)
  const [moment, setMoment] = useState<PaidMoment | null>(null)
  // The status tag fills with its tone for a beat after the payment lands.
  const [flash, setFlash] = useState(false)
  const movedRef = useRef<HTMLDivElement>(null)

  function markPaid(date: string, accountId: string) {
    const before = takeSnapshot(state, today)
    actions.markInvoicePaid(invoice.id, date, { accountId })
    setPaying(false)
    setMoment({ before, amount: total })
    setFlash(true)
  }

  useEffect(() => {
    if (!flash) return
    const t = window.setTimeout(() => setFlash(false), 1400)
    return () => window.clearTimeout(t)
  }, [flash])

  // The knock-on list takes the form's place; make sure it is in view.
  useEffect(() => {
    if (!moment) return
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    movedRef.current?.scrollIntoView({ block: 'nearest', behavior: reduce ? 'auto' : 'smooth' })
  }, [moment])

  const justPaid = !!moment && status === 'paid'
  const action = 'max-sm:h-11 max-sm:px-4'

  return (
    <>
      <SheetHeader className="gap-4 border-b border-border px-5 pt-6 pb-5 text-left sm:px-8">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2 pr-8">
          <SheetTitle className="text-xl font-medium tracking-[-0.02em] tabular-nums">{invoice.number}</SheetTitle>
          <span key={status} className="animate-in fade-in-0 duration-200 ease-out motion-reduce:animate-none" aria-live="polite">
            <StatusChip status={status} filled={justPaid && flash} />
          </span>
          <span className="ml-auto text-xl font-medium tracking-[-0.02em] tabular-nums">{money(total)}</span>
        </div>
        <SheetDescription className="text-left">
          {client?.name ?? 'Unknown client'} · issued {formatDate(invoice.issueDate)} ·{' '}
          {status === 'paid' && invoice.paidDate
            ? `paid ${formatDate(invoice.paidDate)}`
            : status === 'overdue'
              ? `${late} days overdue`
              : `due ${relativeDays(invoice.dueDate, today)}`}
        </SheetDescription>
        <div className="flex flex-wrap gap-2">
          {status === 'draft' && (
            <Button size="sm" className={action} onClick={() => actions.markInvoiceSent(invoice.id)}>
              <Send aria-hidden="true" />
              Mark sent
            </Button>
          )}
          {(status === 'sent' || status === 'overdue') && !paying && (
            <Button size="sm" className={action} onClick={() => setPaying(true)}>
              <Check aria-hidden="true" />
              Mark paid
            </Button>
          )}
          {status !== 'paid' && (
            <Button size="sm" variant="outline" className={action} onClick={() => onEdit(invoice)}>
              <PencilLine aria-hidden="true" />
              Edit
            </Button>
          )}
          <Button size="sm" variant="outline" className={action} onClick={() => onDuplicate(invoice)}>
            <Copy aria-hidden="true" />
            Duplicate
          </Button>
          <Button size="sm" variant="outline" className={action} onClick={() => window.print()}>
            <Printer aria-hidden="true" />
            Print or save as PDF
          </Button>
          {status !== 'paid' && (
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button size="sm" variant="ghost" className={cn('text-destructive hover:text-destructive', action)}>
                  <Trash2 aria-hidden="true" />
                  Delete
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader className="text-left">
                  <AlertDialogTitle>Delete {invoice.number}?</AlertDialogTitle>
                  <AlertDialogDescription>
                    The {STATUS_LABEL[status].toLowerCase()} invoice to {client?.name ?? 'this client'} for {money(total)} will be removed from this demo. Reset the
                    demo to get the original data back.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Keep it</AlertDialogCancel>
                  <AlertDialogAction
                    onClick={() => {
                      actions.deleteInvoice(invoice.id)
                      onClose()
                    }}
                  >
                    Delete invoice
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          )}
        </div>
      </SheetHeader>

      <div className="space-y-8 px-5 py-7 sm:px-8">
        {paying && <MarkPaidForm uid={uid} invoice={invoice} onCancel={() => setPaying(false)} onConfirm={markPaid} />}

        {justPaid && (
          <div ref={movedRef} className="scroll-mt-4">
            <KnockOn moment={moment} onMoved={(amount) => setMoment((m) => (m ? { ...m, movedToReserve: amount } : m))} />
          </div>
        )}

        <div className="space-y-3">
          {status === 'overdue' && (
            <DashNote className="text-destructive">
              {late} days late. Nudge {client?.name.split(' ')[0] ?? 'them'}?
            </DashNote>
          )}
          <InvoicePaper invoice={invoice} client={client} from={persona} status={status} highlight={justPaid && flash} />
        </div>

        <Timeline invoice={invoice} />
      </div>

      <PrintPortal>
        <InvoicePaper invoice={invoice} client={client} from={persona} status={status} printable />
      </PrintPortal>
    </>
  )
}

function MarkPaidForm({ uid, invoice, onCancel, onConfirm }: { uid: string; invoice: Invoice; onCancel: () => void; onConfirm: (date: string, accountId: string) => void }) {
  const { state, today } = useDemo()
  const accounts = state.accounts.filter((a) => a.purpose !== 'tax')
  const [date, setDate] = useState(today)
  const [accountId, setAccountId] = useState(accounts.find((a) => a.purpose === 'everyday')?.id ?? accounts[0]?.id ?? '')
  const dateError = !isValidISODate(date) ? 'Enter a valid date.' : date > today ? 'A payment cannot arrive in the future.' : date < invoice.issueDate ? 'That is before the invoice was issued.' : ''

  // Run the same reducer on a copy to show what will move before anything does.
  const preview = useMemo(() => {
    if (dateError) return null
    const year = Number(today.slice(0, 4))
    const next = demoReducer(state, { type: 'markInvoicePaid', id: invoice.id, date, accountId })
    const taxBefore = estimateTax(state, year, today).estimatedTax
    const taxAfter = estimateTax(next, year, today).estimatedTax
    return { taxDelta: taxAfter - taxBefore }
  }, [state, invoice.id, date, accountId, today, dateError])

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault()
        if (!dateError) onConfirm(date, accountId)
      }}
      noValidate
      className="animate-in fade-in-0 slide-in-from-top-1 space-y-5 rounded-md border border-border-strong bg-card p-5 duration-200 ease-out motion-reduce:animate-none"
      aria-labelledby={`${uid}-paid-title`}
    >
      <div className="space-y-1">
        <h3 id={`${uid}-paid-title`} className="text-[17px] font-medium tracking-[-0.01em]">
          Record the payment
        </h3>
        <p className="text-[13.5px] text-muted-foreground">Creates one income transaction of {money(invoiceTotal(invoice))} linked to this invoice.</p>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor={`${uid}-paid-date`}>Date received</Label>
          <Input
            id={`${uid}-paid-date`}
            type="date"
            value={date}
            max={today}
            onChange={(e) => setDate(e.target.value)}
            aria-invalid={!!dateError}
            aria-describedby={`${uid}-paid-date-err`}
            className="tabular-nums max-sm:h-11"
            autoFocus
          />
          <p id={`${uid}-paid-date-err`} className="text-[12px] text-destructive">
            {dateError}
          </p>
        </div>
        <div className="space-y-1.5">
          <Label htmlFor={`${uid}-paid-acct`}>Paid into</Label>
          <Select value={accountId} onValueChange={setAccountId}>
            <SelectTrigger id={`${uid}-paid-acct`} className="w-full max-sm:data-[size=default]:h-11">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {accounts.map((a) => (
                <SelectItem key={a.id} value={a.id}>
                  {a.name} ··{a.last4}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>
      {preview && (
        <p className="text-[13.5px] text-muted-foreground tabular-nums">
          Will add <span className="font-medium text-success">{signedMoney(invoiceTotal(invoice))}</span> to income
          {Math.abs(preview.taxDelta) >= 1 && (
            <>
              {' '}
              · tax estimate <span className="text-foreground">{signedMoney(preview.taxDelta, { whole: true })}</span>
            </>
          )}
        </p>
      )}
      <div className="flex flex-wrap gap-2">
        <Button type="submit" className="max-sm:h-11 max-sm:px-5" disabled={!!dateError}>
          <Check aria-hidden="true" />
          Mark as paid
        </Button>
        <Button type="button" variant="ghost" className="max-sm:h-11" onClick={onCancel}>
          Cancel
        </Button>
      </div>
    </form>
  )
}

/** After "mark paid": everything that moved elsewhere in the demo, with links to see it there. */
function KnockOn({ moment, onMoved }: { moment: PaidMoment; onMoved: (amount: number) => void }) {
  const { state, today, actions } = useDemo()
  const after = takeSnapshot(state, today)
  const { before } = moment
  const reserve = state.accounts.find((a) => a.purpose === 'tax')
  const everyday = state.accounts.find((a) => a.purpose === 'everyday') ?? state.accounts[0]
  const toReserve = Math.max(0, Math.round(moment.amount * before.suggestedRate))
  const available = accountBalances(state, today).find((b) => b.account.id === everyday.id)?.balance ?? 0
  const canMove = toReserve > 0 && available >= toReserve

  function move() {
    const target = reserve?.id ?? actions.openTaxReserve()
    actions.transfer(everyday.id, target, toReserve, { note: 'Tax set-aside' })
    onMoved(toReserve)
  }

  return (
    <section
      aria-labelledby="knock-on-title"
      className="animate-in fade-in-0 slide-in-from-bottom-2 rounded-md border border-border bg-card px-5 pt-5 pb-4 duration-200 ease-out motion-reduce:animate-none sm:px-6"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <h3 id="knock-on-title" className="text-[17px] font-medium tracking-[-0.01em]">
          Paid. Here is what moved.
        </h3>
        <p className="t-label text-success">{money(moment.amount)} in</p>
      </div>
      <ChangeList
        className="mt-3 border-t border-border"
        changes={[
          { label: `Income · ${after.periodLabel.toLowerCase()}`, before: before.income, after: after.income, href: '/demo', hrefLabel: 'open the overview' },
          { label: 'Tax estimate, this year', before: before.estimatedTax, after: after.estimatedTax, goodWhen: 'neutral', href: '/demo/tax', hrefLabel: 'open tax' },
          { label: 'Health score', before: before.health, after: after.health, kind: 'number', href: '/demo/insights', hrefLabel: 'open insights' },
        ]}
      />
      <div className="flex flex-col gap-3 border-t border-border pt-4 sm:flex-row sm:items-center sm:justify-between">
        {moment.movedToReserve ? (
          <p className="animate-in fade-in-0 flex min-h-9 items-center gap-2 text-[13.5px] duration-200" role="status">
            <Check aria-hidden="true" className="size-4 text-success" />
            {money(moment.movedToReserve, { whole: true })} is now in the tax reserve.
          </p>
        ) : toReserve > 0 ? (
          <>
            <p className="text-[13.5px] text-pretty">Put part of this payment aside for the tax it adds.</p>
            <Button size="sm" variant="outline" onClick={move} disabled={!canMove} className="shrink-0 max-sm:h-11">
              Move {money(toReserve, { whole: true })} to tax reserve
            </Button>
          </>
        ) : (
          <p className="text-[13.5px] text-muted-foreground">
            No extra set-aside needed for this one.{' '}
            <Link href="/demo/tax#set-aside" className="text-foreground underline decoration-foreground/25 underline-offset-4 hover:text-brand hover:decoration-brand">
              See why
            </Link>
          </p>
        )}
      </div>
    </section>
  )
}

function Timeline({ invoice }: { invoice: Invoice }) {
  const { today } = useDemo()
  const status = invoiceStatus(invoice, today)
  const steps = [
    { label: 'Created', date: invoice.issueDate, done: true },
    { label: 'Sent', date: invoice.sentDate, done: !!invoice.sentDate },
    { label: status === 'overdue' ? 'Due (missed)' : 'Due', date: invoice.dueDate, done: invoice.dueDate <= today || status === 'paid', late: status === 'overdue' },
    { label: 'Paid', date: invoice.paidDate, done: status === 'paid' },
  ]
  return (
    <section aria-label="Invoice timeline">
      <h3 className="t-label mb-3 text-muted-foreground">Timeline</h3>
      <ol className="grid grid-cols-4 gap-x-2 sm:gap-x-3">
        {steps.map((s) => (
          <li key={s.label} className={cn('border-t-2 pt-2.5 transition-colors duration-200', s.late ? 'border-destructive' : s.done ? 'border-foreground' : 'border-border')}>
            <p className={cn('text-[13px] font-medium', s.late ? 'text-destructive' : !s.done && 'text-muted-foreground')}>{s.label}</p>
            <p className="text-[12.5px] text-muted-foreground tabular-nums">
              {s.date ? formatDate(s.date, { year: false }) : '—'}
              <span className="sr-only">{s.done ? ' (done)' : ' (not yet)'}</span>
            </p>
          </li>
        ))}
      </ol>
    </section>
  )
}
