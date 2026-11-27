import { Fragment, type CSSProperties } from "react"
import { Figure } from "@/components/motion"
import { Tag } from "@/components/system"
import { plans, type Plan } from "@/components/sections/plans"
import { cn } from "@/lib/utils"

type Cell = boolean | string
type PlanId = Plan["id"]
type Row = { name: string; planned?: boolean } & Record<PlanId, Cell>

const comparison: { category: string; rows: Row[] }[] = [
  {
    category: "Manage",
    rows: [
      { name: "Income and expense tracking", basic: true, pro: true, business: true },
      { name: "Automatic categories and your own rules", basic: true, pro: true, business: true },
      { name: "CSV import and export", basic: true, pro: true, business: true },
      { name: "Business and personal categories", basic: false, pro: false, business: true },
      { name: "Bank sync", planned: true, basic: "2 accounts", pro: "Unlimited", business: "Unlimited" },
      { name: "Receipt scanning", planned: true, basic: false, pro: true, business: true },
    ],
  },
  {
    category: "Plan",
    rows: [
      { name: "Dashboard, budgets and goals", basic: true, pro: true, business: true },
      { name: "Tax estimate, schedule and set-aside", basic: false, pro: true, business: true },
      { name: "Cash-flow forecast", basic: false, pro: true, business: true },
      { name: "Invoices", basic: "5 a month", pro: "Unlimited", business: "Unlimited" },
      { name: "Online invoice payments", planned: true, basic: false, pro: false, business: true },
    ],
  },
  {
    category: "Learn",
    rows: [
      { name: "Micro-lessons", basic: true, pro: true, business: true },
      { name: "Health score and weak points", basic: false, pro: true, business: true },
      { name: "AI assistant", planned: true, basic: false, pro: false, business: true },
    ],
  },
  {
    category: "Team",
    rows: [
      { name: "People per account", planned: true, basic: "1", pro: "1", business: "Up to 10" },
      { name: "Custom reports and scheduled exports", planned: true, basic: false, pro: false, business: true },
      { name: "API access", planned: true, basic: false, pro: false, business: true },
    ],
  },
]

const DEFAULT_PLAN: PlanId = "pro"

// Below 768 px only the plan picked in the switcher is shown. Plain radios and
// :has() do it, so the switch works before (and without) any script.
const showOnPhone: Record<PlanId, string> = {
  basic: "max-md:hidden max-md:group-has-[#plan-basic:checked]/cmp:block",
  pro: "max-md:hidden max-md:group-has-[#plan-pro:checked]/cmp:block",
  business: "max-md:hidden max-md:group-has-[#plan-business:checked]/cmp:block",
}

// The table is laid on the page grid: the feature takes six of twelve columns,
// each plan two. Explicit roles keep it a table for assistive tech.
const row =
  "grid grid-cols-[minmax(0,1fr)_6.5rem] gap-x-4 md:grid-cols-[minmax(0,1.7fr)_repeat(3,minmax(0,1fr))] md:gap-x-6 lg:grid-cols-12"
const featureCell = "lg:col-span-6"
const planCell = "lg:col-span-2"

export function Comparison() {
  return (
    <div className="group/cmp">
      <fieldset className="mb-10 md:hidden">
        <legend className="t-label mb-3 text-muted-foreground">Show plan</legend>
        <div className="flex w-full rounded-full border border-border p-1">
          {plans.map((plan) => (
            <label
              key={plan.id}
              className="relative flex h-11 flex-1 cursor-pointer items-center justify-center rounded-full text-[15px] font-medium tracking-[-0.01em] text-muted-foreground transition-colors duration-200 has-checked:bg-foreground has-checked:text-background has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-ring"
            >
              <input
                type="radio"
                name="plan"
                id={`plan-${plan.id}`}
                value={plan.id}
                defaultChecked={plan.id === DEFAULT_PLAN}
                className="sr-only"
              />
              {plan.name}
            </label>
          ))}
        </div>
      </fieldset>

      <table role="table" className="block w-full">
        <caption className="sr-only">
          Planned plans compared. Rows tagged planned are not built yet; nothing is on sale.
        </caption>
        <thead role="rowgroup" className="block">
          <tr role="row" className={cn(row, "border-b border-border-strong pb-6")}>
            <th role="columnheader" scope="col" className={cn("self-end text-left font-normal max-md:hidden", featureCell)}>
              <span className="t-label block text-muted-foreground">Feature</span>
              <span className="t-label mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-muted-foreground">
                <span className="inline-flex items-center gap-2">
                  <span aria-hidden="true" className="h-[2px] w-5 bg-foreground" />
                  Included
                </span>
                <span className="inline-flex items-center gap-2">
                  <span aria-hidden="true" className="h-px w-2.5 bg-faint" />
                  Not included
                </span>
              </span>
            </th>
            {plans.map((plan) => (
              <th
                key={plan.id}
                role="columnheader"
                scope="col"
                className={cn("text-left font-normal max-md:col-span-full", planCell, showOnPhone[plan.id])}
              >
                <span className="t-label mb-3 block min-h-[1.4em] text-brand max-md:empty:hidden">{plan.highlight}</span>
                <span className="t-title block">{plan.name}</span>
                <span className="mt-4 flex items-baseline gap-1.5">
                  <span className="t-figure text-[clamp(2.5rem,3.4vw,3rem)]">
                    <Figure value={plan.price} prefix="$" />
                  </span>
                  <span className="text-[14px] text-muted-foreground">/ month</span>
                </span>
                <span className="t-small mt-3 block text-muted-foreground">{plan.audience}</span>
              </th>
            ))}
          </tr>
        </thead>
        <tbody role="rowgroup" className="block border-b border-border">
          {comparison.map((group, g) => (
            <Fragment key={group.category}>
              <tr role="row" className="block">
                <th role="columnheader" scope="colgroup" colSpan={4} className="block pt-12 pb-3 text-left font-normal">
                  <span className="t-label flex items-center gap-3 text-muted-foreground">
                    <span className="text-foreground">{String(g + 1).padStart(2, "0")}</span>
                    {group.category}
                  </span>
                </th>
              </tr>
              {group.rows.map((r) => (
                <tr key={r.name} role="row" data-animate="" className={cn(row, "min-h-13 items-center border-t border-border py-3")}>
                  <th role="rowheader" scope="row" className={cn("text-left font-normal", featureCell)}>
                    <span className={r.planned ? "text-muted-foreground" : "text-foreground"}>{r.name}</span>
                    {r.planned && (
                      <Tag size="sm" className="ml-2.5 translate-y-[-1px] align-middle text-muted-foreground">
                        Planned
                      </Tag>
                    )}
                  </th>
                  {plans.map((plan, i) => (
                    <td key={plan.id} role="cell" className={cn(planCell, showOnPhone[plan.id])}>
                      <CellValue value={r[plan.id]} delay={120 + i * 90} />
                    </td>
                  ))}
                </tr>
              ))}
            </Fragment>
          ))}
        </tbody>
      </table>
    </div>
  )
}

function CellValue({ value, delay }: { value: Cell; delay: number }) {
  if (value === true) {
    return (
      <>
        <span
          aria-hidden="true"
          className="rule-draw block h-[2px] w-6 bg-foreground"
          style={{ "--d": `${delay}ms` } as CSSProperties}
        />
        <span className="sr-only">Included</span>
      </>
    )
  }
  if (value === false) {
    return (
      <>
        <span aria-hidden="true" className="block h-px w-2.5 bg-faint" />
        <span className="sr-only">Not included</span>
      </>
    )
  }
  return <span className="tabular-nums">{value}</span>
}
