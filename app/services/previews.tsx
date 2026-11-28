import type { ReactNode } from "react"
import { Search } from "lucide-react"
import { Tag } from "@/components/system"
import { cn } from "@/lib/utils"

// Static, illustrative mock-ups of the demo screens. The numbers are chosen to
// add up, but they are not read from the demo.

function usd(value: number, decimals = 0) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(value)
}

function signed(value: number) {
  return value >= 0 ? `+${usd(value, 2)}` : `−${usd(Math.abs(value), 2)}`
}

function Amount({ value, className }: { value: number; className?: string }) {
  return <span className={cn("tabular-nums", value > 0 ? "text-success" : "text-foreground", className)}>{signed(value)}</span>
}

function Screen({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn("space-y-5 p-5 text-[13px] leading-snug sm:p-6", className)}>{children}</div>
}

/** A short bar: the dash that marks a category, a status or a filled step. */
function Mark({ className }: { className?: string }) {
  return <span aria-hidden="true" className={cn("inline-block h-[2px] w-3 shrink-0 bg-foreground", className)} />
}

/** A row of dashes filled to a share, the meter used across the demo. */
function DashMeter({ value, of = 20, className, tone = "ink" }: { value: number; of?: number; className?: string; tone?: "ink" | "warning" }) {
  const filled = Math.round(value * of)
  return (
    <span aria-hidden="true" className={cn("flex gap-[3px]", className)}>
      {Array.from({ length: of }, (_, i) => (
        <span
          key={i}
          className={cn("h-[2px] flex-1", i < filled ? (tone === "warning" ? "bg-warning" : "bg-foreground") : "bg-border")}
        />
      ))}
    </span>
  )
}

/* ------------------------------------------------------------------ */

const txRows = [
  { date: "Nov 10", description: "LUMEN HEALTH INV-014", category: "Client income", cat: "bg-cat-3", amount: 2400 },
  { date: "Nov 9", description: "WEWORK *MEMBERSHIP", category: "Workspace & lease", cat: "bg-cat-1", amount: -350, reason: "Your rule: “wework”" },
  { date: "Nov 9", description: "UBER *TRIP HELP.UBER.COM", category: "Transport", cat: "bg-cat-9", amount: -18.4, reason: "Matched “uber”" },
  { date: "Nov 8", description: "AMZN MKTP US*2K4L1", category: null, cat: "", amount: -84.12 },
]

export function TrackingPreview() {
  return (
    <Screen>
      <div className="flex items-center gap-2">
        <div className="flex h-9 min-w-0 flex-1 items-center gap-2 rounded-md border border-input bg-background px-3 text-muted-foreground">
          <Search className="size-3.5 shrink-0" aria-hidden="true" />
          <span className="truncate">Search transactions</span>
        </div>
        <Tag tone="warning">Review 3</Tag>
      </div>

      <ul className="divide-y divide-border border-y border-border">
        {txRows.map((tx) => (
          <li key={tx.description} className="py-3">
            <div className="flex items-baseline gap-3">
              <span className="t-label w-12 shrink-0 text-muted-foreground">{tx.date}</span>
              <div className="min-w-0 flex-1">
                <p className="truncate font-mono text-[11.5px] text-foreground">{tx.description}</p>
                {tx.category ? (
                  <p className="mt-1 flex items-center gap-2 text-[12px] text-muted-foreground">
                    <Mark className={cn("w-2.5", tx.cat)} />
                    <span className="truncate">
                      {tx.category}
                      {tx.reason && <span className="max-sm:hidden"> · {tx.reason}</span>}
                    </span>
                  </p>
                ) : (
                  <p className="mt-1 text-[12px] text-warning">Needs review · low confidence</p>
                )}
              </div>
              <Amount value={tx.amount} />
            </div>
            {!tx.category && (
              <div className="mt-2.5 flex flex-wrap gap-1.5 pl-15">
                {["Equipment", "Shopping"].map((s) => (
                  <span key={s} className="inline-flex h-6 items-center rounded-full border border-dashed border-foreground/40 px-2.5 text-[12px]">
                    {s}?
                  </span>
                ))}
              </div>
            )}
          </li>
        ))}
      </ul>

      <p className="flex items-center gap-2 text-[12px] text-muted-foreground">
        <Mark className="bg-success" />
        Rule saved: future “wework” charges go to Workspace &amp; lease.
      </p>
    </Screen>
  )
}

/* ------------------------------------------------------------------ */

const quarters = [
  { label: "Q1", due: "30 Apr", amount: 2370, paid: true },
  { label: "Q2", due: "31 Jul", amount: 2370, paid: true },
  { label: "Q3", due: "31 Oct", amount: 2370, paid: true },
  { label: "Q4", due: "31 Jan", amount: 2370, paid: false },
]

export function TaxPreview() {
  const profit = 47400
  const rate = 0.2
  const estimate = profit * rate
  const paid = quarters.filter((q) => q.paid).reduce((sum, q) => sum + q.amount, 0)

  return (
    <Screen>
      <div>
        <p className="t-label text-muted-foreground">Estimated tax this year</p>
        <p className="t-figure mt-3 text-[2.5rem]">{usd(estimate)}</p>
        <p className="mt-2 text-[12px] text-muted-foreground tabular-nums">
          {usd(profit)} taxable profit × {rate * 100}% illustrative rate
        </p>
        <DashMeter value={paid / estimate} className="mt-4" />
        <p className="mt-2 text-[12px] text-muted-foreground tabular-nums">
          {usd(paid)} paid · {usd(estimate - paid)} to go
        </p>
      </div>

      <ul className="grid grid-cols-2 gap-x-4 gap-y-4 sm:grid-cols-4">
        {quarters.map((q) => (
          <li key={q.label} className={cn("border-t pt-2.5", q.paid ? "border-border-strong" : "border-border")}>
            <p className="flex items-center justify-between gap-2">
              <span className="t-label text-muted-foreground">{q.label}</span>
              {q.paid ? (
                <Tag size="sm" tone="success">
                  Paid
                </Tag>
              ) : (
                <Tag size="sm">Next</Tag>
              )}
            </p>
            <p className="mt-2 tabular-nums">{usd(q.amount)}</p>
            <p className="text-[12px] text-muted-foreground">due {q.due}</p>
          </li>
        ))}
      </ul>

      <p className="rounded-md border border-border bg-background px-3.5 py-3 leading-relaxed">
        Set aside <span className="font-medium tabular-nums">{usd(480)}</span> from INV-014.{" "}
        <span className="text-muted-foreground">What if income rises 10%? Tax goes up by {usd(estimate * 0.1)}.</span>
      </p>
    </Screen>
  )
}

/* ------------------------------------------------------------------ */

const balance = [6200, 6900, 6400, 7800, 8600, 9100]
const projected = [9500, 9300, 9850]
const budgets = [
  { name: "Eating out & coffee", spent: 276, limit: 300 },
  { name: "Software & tools", spent: 118, limit: 150 },
  { name: "Transport", spent: 64, limit: 120 },
]

export function AnalyticsPreview() {
  const all = [...balance, ...projected]
  const w = 300
  const h = 96
  const min = 5500
  const max = 10500
  const step = w / (all.length - 1)
  const pt = (v: number, i: number) => `${(i * step).toFixed(1)},${(h - ((v - min) / (max - min)) * h).toFixed(1)}`
  const actualPts = balance.map(pt).join(" ")
  const projectedPts = [balance[balance.length - 1], ...projected].map((v, i) => pt(v, i + balance.length - 1)).join(" ")
  const splitX = (balance.length - 1) * step

  return (
    <Screen>
      <div>
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="t-label text-muted-foreground">Balance, with 3-month forecast</p>
            <p className="t-figure mt-3 text-[2rem]">{usd(balance[balance.length - 1])}</p>
          </div>
          <div className="text-right">
            <p className="t-label text-muted-foreground">In 3 months</p>
            <p className="mt-3 tabular-nums">{usd(projected[projected.length - 1])}</p>
          </div>
        </div>
        <svg viewBox={`0 0 ${w} ${h}`} className="mt-4 h-auto w-full overflow-visible" aria-hidden="true">
          <rect x={splitX} y={0} width={w - splitX} height={h} className="fill-muted" />
          <line x1={0} x2={w} y1={h} y2={h} strokeWidth={1} className="stroke-border" vectorEffect="non-scaling-stroke" />
          <polyline points={actualPts} fill="none" strokeWidth={2} strokeLinejoin="miter" className="stroke-foreground" vectorEffect="non-scaling-stroke" />
          <polyline
            points={projectedPts}
            fill="none"
            strokeWidth={2}
            strokeDasharray="6 4"
            className="stroke-brand"
            vectorEffect="non-scaling-stroke"
          />
        </svg>
        <div className="t-label mt-2 flex justify-between text-muted-foreground">
          <span>Jun</span>
          <span>Today</span>
          <span>Feb</span>
        </div>
      </div>

      <ul className="space-y-3.5 border-t border-border pt-4">
        {budgets.map((b) => {
          const pct = b.spent / b.limit
          const near = pct >= 0.9
          return (
            <li key={b.name}>
              <div className="flex items-baseline justify-between gap-3">
                <span>{b.name}</span>
                <span className="text-[12px] text-muted-foreground tabular-nums">
                  {usd(b.spent)} of {usd(b.limit)}
                  {near && <span className="ml-1.5 text-warning">· {Math.round(pct * 100)}%</span>}
                </span>
              </div>
              <DashMeter value={pct} className="mt-2" tone={near ? "warning" : "ink"} />
            </li>
          )
        })}
      </ul>
    </Screen>
  )
}

/* ------------------------------------------------------------------ */

const invoices = [
  { number: "INV-014", client: "Lumen Health", amount: 2400, status: "paid", note: "Paid today" },
  { number: "INV-015", client: "Pollen Studio", amount: 1850, status: "sent", note: "Due in 6 days" },
  { number: "INV-012", client: "Northwind Logistics", amount: 3200, status: "overdue", note: "34 days late" },
  { number: "INV-016", client: "Kestrel Apps", amount: 900, status: "draft", note: "Not sent yet" },
] as const

function StatusTag({ status }: { status: (typeof invoices)[number]["status"] }) {
  if (status === "paid") return <Tag size="sm" tone="success">Paid</Tag>
  if (status === "overdue") return <Tag size="sm" tone="destructive">Overdue</Tag>
  if (status === "draft")
    return (
      <Tag size="sm" className="border-dashed text-muted-foreground">
        Draft
      </Tag>
    )
  return <Tag size="sm">Sent</Tag>
}

export function InvoicesPreview() {
  return (
    <Screen>
      <ul className="divide-y divide-border border-y border-border">
        {invoices.map((inv) => (
          <li key={inv.number} className="flex items-center gap-3 py-3">
            <div className="min-w-0 flex-1">
              <p className="truncate font-medium">
                {inv.client}
                <span className="t-label ml-2 font-normal text-muted-foreground">{inv.number}</span>
              </p>
              <p className="mt-0.5 text-[12px] text-muted-foreground">{inv.note}</p>
            </div>
            <StatusTag status={inv.status} />
            <span className="w-16 shrink-0 text-right tabular-nums">{usd(inv.amount)}</span>
          </li>
        ))}
      </ul>

      <div className="flex items-center gap-3 rounded-md bg-foreground px-3.5 py-3 text-background">
        <Mark className="bg-current" />
        <p>
          INV-014 marked paid · <span className="tabular-nums">+$2,400</span> added to income
        </p>
      </div>
    </Screen>
  )
}

/* ------------------------------------------------------------------ */

const checks = [
  { name: "Savings rate", score: 80 },
  { name: "Emergency buffer", score: 35 },
  { name: "Tax readiness", score: 55 },
]

export function InsightsPreview() {
  const score = 68
  return (
    <Screen>
      <div className="grid grid-cols-[auto_minmax(0,1fr)] items-end gap-x-6">
        <div>
          <p className="t-label text-muted-foreground">Health score</p>
          <p className="t-figure mt-3 text-[2.5rem]">
            {score}
            <span className="ml-1 text-[14px] tracking-normal text-muted-foreground">/ 100</span>
          </p>
        </div>
        <ul className="space-y-2">
          {checks.map((c) => (
            <li key={c.name} className="grid grid-cols-[minmax(0,1fr)_5.5rem] items-center gap-3 text-[12px] text-muted-foreground">
              <span className="truncate">{c.name}</span>
              <DashMeter value={c.score / 100} of={10} />
            </li>
          ))}
        </ul>
      </div>

      <div className="border-t border-border pt-4">
        <div className="flex items-center gap-2">
          <Tag size="sm" tone="warning">
            Weak point
          </Tag>
        </div>
        <p className="mt-2.5 font-medium">Tax set-aside is $1,580 short</p>
        <p className="mt-1 text-[12px] leading-relaxed text-muted-foreground">You set aside 14% of income; your illustrative rate is 20%.</p>
        <p className="mt-2.5 flex items-center gap-2 font-medium">
          <Mark className="w-4" />
          Review tax set-aside
        </p>
      </div>

      <p className="flex items-center justify-between gap-3 rounded-md border border-border bg-background px-3.5 py-3">
        <span>
          <span className="t-label mr-2 text-muted-foreground">2-min lesson</span>
          Set aside tax as you earn
        </span>
      </p>

      <p className="flex items-center gap-2.5 rounded-md border border-input px-3 py-2.5">
        <span className="font-mono text-[11.5px]">coffee 4.50 yesterday</span>
        <Mark className="w-3 bg-muted-foreground" />
        <span className="truncate text-muted-foreground">Eating out &amp; coffee</span>
        <span className="ml-auto tabular-nums">−$4.50</span>
      </p>
    </Screen>
  )
}
