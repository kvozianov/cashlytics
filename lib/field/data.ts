import { byCategory, categorySpendForMonth, flowOf, totals } from '@/lib/demo/analytics'
import { getCategory } from '@/lib/demo/categories'
import { addMonthsToKey, monthKey, toISODate } from '@/lib/demo/dates'
import { generateState, windowStart } from '@/lib/demo/generate'
import { healthScore, weakPoints } from '@/lib/demo/insights'
import { getPersona } from '@/lib/demo/personas'
import { estimateTax } from '@/lib/demo/tax'
import type { CategoryId, CategoryKind, DemoState, ISODate, PersonaId, Transaction } from '@/lib/demo/types'

/** One transaction, flattened for the field. One row = one dash. */
export interface FieldRow {
  id: string
  persona: PersonaId
  date: ISODate
  /** Signed USD: positive = money in. */
  amount: number
  categoryId: CategoryId
  categoryLabel: string
  kind: CategoryKind
  merchant: string
  description: string
  /** Counts as income in the demo's own maths (`flowOf`). */
  isIncome: boolean
  /** Counts as spending in the demo's own maths. */
  isExpense: boolean
}

/** A column of the sorted figure: one category, or the grouped tail. */
export interface FieldColumn {
  key: string
  label: string
  /** Spending in the column over the whole statement window, positive USD. */
  total: number
  count: number
  categoryIds: CategoryId[]
}

export interface FieldWeakPoint {
  id: string
  title: string
  metric: string
  severity: 'high' | 'medium' | 'low'
  /** Health component the weak point drags down, when there is one. */
  componentId: string | null
}

export interface FieldHealthComponent {
  id: string
  label: string
  score: number
  weight: number
}

export interface FieldStats {
  date: ISODate
  /** The seed the demo data is generated from (the date). */
  seed: string
  rows: { total: number; foreground: number; background: number }
  persona: { id: PersonaId; name: string; role: string }
  window: { start: ISODate; end: ISODate; months: number }
  /** Whole statement window. */
  income: number
  spent: number
  net: number
  columns: FieldColumn[]
  /** Year to date, the period the tax engine works on. */
  split: {
    year: number
    income: number
    /** Spending this year, excluding tax payments (they are part of the tax block). */
    spent: number
    /** The tax engine's `estimatedTax`: tax on what was earned this year, so far. */
    tax: number
    /** income − spent − tax, never below zero. */
    yours: number
  }
  tax: {
    year: number
    estimatedTax: number
    projectedAnnualTax: number
    paid: number
    setAside: number
    shortfall: number
    suggestedSetAsideRate: number
  }
  health: {
    score: number
    label: string
    grade: string
    components: FieldHealthComponent[]
    weakPoints: FieldWeakPoint[]
  }
}

export interface FieldDataset {
  rows: FieldRow[]
  /** Rows `0 … foreground − 1` are the freelancer's; the rest are the background layer. */
  foreground: number
  stats: FieldStats
  /** Row indices (into `rows`) of the eight most recent foreground rows, newest first. */
  recent: number[]
  /** Row indices tied to each weak point (same order as `stats.health.weakPoints`). */
  weakRows: number[][]
}

export const FOREGROUND: PersonaId = 'freelancer'
const BACKGROUND: PersonaId[] = ['starter', 'business']
const MAX_COLUMNS = 8

const round2 = (n: number) => Math.round(n * 100) / 100

function toRows(state: DemoState): FieldRow[] {
  return [...state.transactions]
    .sort((a, b) => (a.date === b.date ? a.id.localeCompare(b.id) : a.date.localeCompare(b.date)))
    .map((t) => {
      const c = getCategory(t.categoryId)
      const f = flowOf(t)
      return {
        id: t.id,
        persona: state.personaId,
        date: t.date,
        amount: t.amount,
        categoryId: t.categoryId,
        categoryLabel: c.label,
        kind: c.kind,
        merchant: t.merchant,
        description: t.description,
        isIncome: f.income > 0,
        isExpense: f.expense > 0,
      }
    })
}

/** Top categories by spending; the tail is grouped into "Other" so there are at most eight columns. */
export function columnsOf(transactions: readonly Transaction[]): FieldColumn[] {
  const all = byCategory(transactions, 'expense')
  const head = all.length > MAX_COLUMNS ? all.slice(0, MAX_COLUMNS - 1) : all
  const tail = all.length > MAX_COLUMNS ? all.slice(MAX_COLUMNS - 1) : []
  const columns: FieldColumn[] = head.map((c) => ({
    key: c.categoryId,
    label: getCategory(c.categoryId).label,
    total: c.total,
    count: c.count,
    categoryIds: [c.categoryId],
  }))
  if (tail.length) {
    columns.push({
      key: 'other',
      label: 'Other',
      total: round2(tail.reduce((s, c) => s + c.total, 0)),
      count: tail.reduce((s, c) => s + c.count, 0),
      categoryIds: tail.map((c) => c.categoryId),
    })
  }
  return columns
}

const WEAK_TO_COMPONENT: Record<string, string> = {
  'tax-shortfall': 'tax-readiness',
  'late-payer': 'receivables',
  'low-buffer': 'buffer',
  'thin-runway': 'buffer',
  'low-savings-rate': 'savings-rate',
  'subscription-creep': 'savings-rate',
  'cost-growth': 'savings-rate',
  'over-budget': 'budgets',
  'income-concentration': 'income-stability',
}

/** The rows a weak point is about, most recent first, so they can be pulled out of the dial. */
function rowsForWeakPoint(w: { id: string; title: string }, state: DemoState, date: ISODate, rows: readonly FieldRow[], count: number, skip: ReadonlySet<number>): number[] {
  const pick = (test: (r: FieldRow) => boolean) => {
    const out: number[] = []
    for (let i = count - 1; i >= 0 && out.length < 6; i--) if (!skip.has(i) && test(rows[i])) out.push(i)
    return out
  }
  switch (w.id) {
    case 'tax-shortfall':
      return pick((r) => r.categoryId === 'tax-payment' || (r.categoryId === 'transfer' && /tax/i.test(r.description)))
    case 'late-payer': {
      const client = w.title.replace(/ pays late$/, '').split(' ')[0].toLowerCase()
      const own = pick((r) => r.isIncome && r.description.toLowerCase().includes(client))
      return own.length ? own : pick((r) => r.categoryId === 'client-income')
    }
    case 'over-budget': {
      const month = addMonthsToKey(monthKey(date), -1)
      const spend = categorySpendForMonth(state.transactions, month)
      const over = new Set(state.budgets.filter((b) => (spend.get(b.categoryId) ?? 0) > b.monthlyLimit).map((b) => b.categoryId))
      return pick((r) => over.has(r.categoryId) && monthKey(r.date) === month)
    }
    case 'subscription-creep':
      return pick((r) => r.categoryId === 'subscriptions' || r.categoryId === 'software')
    case 'income-concentration':
      return pick((r) => r.isIncome)
    case 'low-buffer':
    case 'thin-runway':
      return pick((r) => r.categoryId === 'transfer')
    default:
      return pick((r) => r.isExpense && r.categoryId !== 'tax-payment')
  }
}

const cache = new Map<string, FieldDataset>()

/** Every transaction of the three fictional personas for a date, plus the figures the story needs. */
export function buildDataset(date: ISODate): FieldDataset {
  const hit = cache.get(date)
  if (hit) return hit

  const fgState = generateState(FOREGROUND, date)
  const bgStates = BACKGROUND.map((p) => generateState(p, date))
  const fgRows = toRows(fgState)
  const rows = [...fgRows, ...bgStates.flatMap(toRows)]
  const foreground = fgRows.length

  const persona = getPersona(FOREGROUND)
  const year = Number(date.slice(0, 4))
  const all = totals(fgState.transactions)
  const tax = estimateTax(fgState, year, date)
  const ytd = fgState.transactions.filter((t) => t.date >= `${year}-01-01` && t.date <= date)
  const ytdTotals = totals(ytd)
  const ytdTaxPaid = ytd.reduce((s, t) => s + (t.categoryId === 'tax-payment' ? flowOf(t).expense : 0), 0)
  const splitSpent = round2(ytdTotals.expenses - ytdTaxPaid)
  const splitTax = tax.estimatedTax
  const health = healthScore(fgState, date)
  const weak = weakPoints(fgState, date).slice(0, 3)
  const start = windowStart(date)

  const stats: FieldStats = {
    date,
    seed: date,
    rows: { total: rows.length, foreground, background: rows.length - foreground },
    persona: { id: FOREGROUND, name: persona.name, role: persona.role },
    window: { start, end: date, months: Math.round((Date.parse(date) - Date.parse(start)) / (30.44 * 864e5)) },
    income: all.income,
    spent: all.expenses,
    net: all.net,
    columns: columnsOf(fgState.transactions),
    split: {
      year,
      income: ytdTotals.income,
      spent: splitSpent,
      tax: splitTax,
      yours: round2(Math.max(0, ytdTotals.income - splitSpent - splitTax)),
    },
    tax: {
      year,
      estimatedTax: tax.estimatedTax,
      projectedAnnualTax: tax.projectedAnnualTax,
      paid: tax.paid,
      setAside: tax.setAside,
      shortfall: tax.shortfall,
      suggestedSetAsideRate: tax.suggestedSetAsideRate,
    },
    health: {
      score: health.score,
      label: health.label,
      grade: health.grade,
      components: health.components.map((c) => ({ id: c.id, label: c.label, score: c.score, weight: c.weight })),
      weakPoints: weak.map((w) => ({
        id: w.id,
        title: w.title,
        metric: w.metric,
        severity: w.severity,
        componentId: health.components.some((c) => c.id === WEAK_TO_COMPONENT[w.id]) ? WEAK_TO_COMPONENT[w.id] : null,
      })),
    },
  }

  const recent: number[] = []
  for (let i = foreground - 1; i >= 0 && recent.length < 8; i--) recent.push(i)

  const taken = new Set<number>(recent)
  const weakRows = weak.map((w) => {
    const ids = rowsForWeakPoint(w, fgState, date, rows, foreground, taken)
    ids.forEach((i) => taken.add(i))
    return ids
  })

  const dataset: FieldDataset = { rows, foreground, stats, recent, weakRows }
  cache.set(date, dataset)
  return dataset
}

/** Today in the visitor's time zone: the demo's seed. */
export function todayISO(now: Date = new Date()): ISODate {
  return toISODate(now)
}
