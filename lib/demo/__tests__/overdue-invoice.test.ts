import { describe, expect, it } from 'vitest'

import { totals } from '../analytics'
import { addDays, endOfMonth } from '../dates'
import { generateState } from '../generate'
import { healthScore } from '../insights'
import { clientStats, daysOverdue, invoiceStatus, invoiceTotal } from '../invoices'
import { demoReducer } from '../reducer'
import { estimateTax } from '../tax'
import type { DemoState, ISODate } from '../types'
import { stateFor } from './fixtures'

const DATES = ['2026-11-11', '2026-11-28', '2026-03-20', '2026-07-31', '2027-01-05']

function overdueNorthwind(state: DemoState, today: ISODate) {
  return state.invoices.filter((inv) => inv.clientId === 'northwind' && invoiceStatus(inv, today) === 'overdue')
}

/** The row the tour spotlights: the invoices list puts overdue first, newest first within them. */
function spotlighted(state: DemoState, today: ISODate) {
  return state.invoices
    .filter((inv) => invoiceStatus(inv, today) === 'overdue')
    .sort((a, b) => b.issueDate.localeCompare(a.issueDate) || b.number.localeCompare(a.number))[0]
}

describe('freelancer overdue invoice', () => {
  // The demo's walkthrough opens Maya's overdue Northwind invoice and marks it paid, so a
  // fresh freelancer state needs one on any day.
  it('has exactly one overdue Northwind invoice, 8 to 45 days late, on every day of a year', () => {
    const days = Array.from({ length: 365 }, (_, i) => addDays('2026-01-01', i))
    const wrong: string[] = []
    for (const today of [...days, '2027-12-31', '2028-02-29', '2028-03-01']) {
      const late = overdueNorthwind(generateState('freelancer', today), today).map((inv) => daysOverdue(inv, today))
      if (late.length !== 1 || late[0] < 8 || late[0] > 45) wrong.push(`${today}: ${late.join(', ') || 'none'}`)
    }
    expect(wrong).toEqual([])
  })

  it.each(DATES)('is unpaid, unlinked and priced like her other Northwind work on %s', (today) => {
    const state = stateFor('freelancer', today)
    const [inv] = overdueNorthwind(state, today)
    expect(inv.status).toBe('sent')
    expect(inv.paidDate).toBeUndefined()
    expect(inv.transactionId).toBeUndefined()
    expect(state.transactions.some((t) => t.invoiceId === inv.id)).toBe(false)

    const others = state.invoices.filter((i) => i.clientId === 'northwind' && i.id !== inv.id)
    const paid = others.filter((i) => i.status === 'paid')
    const average = paid.reduce((s, i) => s + invoiceTotal(i), 0) / paid.length
    expect(invoiceTotal(inv)).toBeGreaterThan(average * 0.7)
    expect(invoiceTotal(inv)).toBeLessThan(average * 1.4)
    // Everything older is settled; anything newer is still within its terms.
    for (const other of others) {
      if (other.issueDate < inv.issueDate) expect(other.status).toBe('paid')
      else expect(invoiceStatus(other, today)).toBe('sent')
    }
    expect(clientStats(state, today).find((s) => s.client.id === 'northwind')!.avgDaysLate!).toBeGreaterThanOrEqual(25)
  })

  it('stays the same invoice for the whole month, a day later each day', () => {
    const first = '2026-11-01'
    const [start] = overdueNorthwind(stateFor('freelancer', first), first)
    for (let today = first; today <= endOfMonth(first); today = addDays(today, 1)) {
      const [inv] = overdueNorthwind(generateState('freelancer', today), today)
      expect(inv).toEqual(start)
      expect(daysOverdue(inv, today)).toBe(daysOverdue(start, first) + Number(today.slice(8)) - 1)
    }
  })

  it.each(DATES)('is the invoice the tour spotlights on %s', (today) => {
    const state = stateFor('freelancer', today)
    expect(spotlighted(state, today)).toEqual(overdueNorthwind(state, today)[0])
  })

  describe('marking it paid', () => {
    const today = '2026-11-28'
    const markPaid = () => {
      const state = stateFor('freelancer', today)
      const [inv] = overdueNorthwind(state, today)
      return { state, inv, next: demoReducer(state, { type: 'markInvoicePaid', id: inv.id, date: today }) }
    }

    it('books one linked income transaction', () => {
      const { inv, next } = markPaid()
      const linked = next.transactions.filter((t) => t.invoiceId === inv.id)
      expect(linked).toHaveLength(1)
      expect(linked[0]).toMatchObject({ date: today, amount: invoiceTotal(inv), categoryId: 'client-income', source: 'invoice' })
      expect(next.invoices.find((i) => i.id === inv.id)).toMatchObject({ status: 'paid', paidDate: today, transactionId: linked[0].id })
      expect(overdueNorthwind(next, today)).toEqual([])
    })

    it('raises income and the tax estimate, and moves the health score', () => {
      const { state, inv, next } = markPaid()
      expect(totals(next.transactions).income - totals(state.transactions).income).toBeCloseTo(invoiceTotal(inv), 2)
      const delta = estimateTax(next, 2026, today).estimatedTax - estimateTax(state, 2026, today).estimatedTax
      expect(delta).toBeCloseTo(invoiceTotal(inv) * state.taxSettings.rate, 1)
      const receivables = (s: DemoState) => healthScore(s, today).components.find((c) => c.id === 'receivables')!.score
      expect(receivables(next)).toBeGreaterThan(receivables(state))
      expect(healthScore(next, today).score).not.toBe(healthScore(state, today).score)
    })
  })
})
