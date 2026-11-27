import { buildDataset, todayISO } from "@/lib/field/data"

/** What the page prints before the field has built its own copy of the data. */
export type LandingFacts = {
  date: string
  /** Maya Chen's rows: the foreground of the field. */
  rows: number
  score: number
  recent: { id: string; merchant: string; category: string; amount: number; isIncome: boolean }[]
}

/**
 * The same figures the field computes in the browser, computed once on the server so
 * the copy reads complete without JavaScript. The browser replaces them with the
 * visitor's own date as soon as the field has its data.
 */
export function landingFacts(): LandingFacts {
  const data = buildDataset(todayISO())
  return {
    date: data.stats.date,
    rows: data.stats.rows.foreground,
    score: data.stats.health.score,
    recent: data.recent.map((i) => {
      const r = data.rows[i]
      return { id: r.id, merchant: r.merchant, category: r.categoryLabel, amount: r.amount, isIncome: r.isIncome }
    }),
  }
}
