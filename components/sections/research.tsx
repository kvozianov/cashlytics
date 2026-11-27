import type { CSSProperties } from "react"
import { SectionHeading } from "@/components/system"

const pairs = [
  {
    problem: "Money is scattered",
    detail: "Statements, spreadsheets and receipts in different places, with no single picture of where things stand.",
    answer: "One overview of income, spending, balances and what is still owed to you.",
  },
  {
    problem: "Tracking is manual",
    detail: "Typing transactions in and sorting them by hand is the first habit people drop.",
    answer: "Rule-based categories with the reason shown, a review queue for unsure rows, and CSV import.",
  },
  {
    problem: "Tax is a yearly surprise",
    detail: "Without an employer withholding it, people with side or irregular income find out what they owe too late.",
    answer: "A running estimate as you earn, a quarterly schedule and a suggested amount to set aside from each payment.",
  },
  {
    problem: "Weak points stay hidden",
    detail: "A late-paying client, a thin buffer or subscription creep rarely shows until it hurts.",
    answer: "A health score and weak points ranked by impact, each with real numbers and one next step.",
  },
  {
    problem: "Not much financial knowledge",
    detail: "Generic advice is easy to find and hard to apply to your own situation.",
    answer: "Two-minute lessons that end with a sentence about your own numbers.",
  },
  {
    problem: "Too many separate tools",
    detail: "A budgeting app, an invoicing tool, a tax spreadsheet: none of them know about each other.",
    answer: "Invoices, transactions, tax and goals share one set of data. Mark an invoice paid and everything updates.",
  },
]

/** The six pain points from the audience research, each beside the part of the product that answers it. */
export function Research() {
  return (
    <section aria-labelledby="research-title">
      <div className="mx-auto w-full max-w-[1440px] px-page pb-section">
        <SectionHeading
          id="research-title"
          index={7}
          eyebrow="The research"
          note="Six pain points"
          title="Six problems,"
          titleFaint="and what answers each."
          lead="From the team’s audience research with young earners, freelancers and small business owners."
        />

        <div className="mt-14 sm:mt-16 lg:mt-24">
          <div aria-hidden="true" className="t-label hidden grid-cols-12 gap-x-6 border-b border-border-strong pb-3 text-muted-foreground lg:grid">
            <span className="col-span-1">Nº</span>
            <span className="col-span-5">The problem</span>
            <span className="col-span-6">What answers it</span>
          </div>
          <ol className="max-lg:border-t max-lg:border-border-strong">
            {pairs.map((pair, i) => (
              <li
                key={pair.problem}
                data-animate=""
                className="reveal grid grid-cols-4 gap-x-4 gap-y-3 border-b border-border py-7 sm:grid-cols-8 sm:gap-x-6 lg:grid-cols-12 lg:py-9"
                style={{ "--d": `${i * 50}ms` } as CSSProperties}
              >
                <span className="t-label col-span-full text-muted-foreground sm:col-span-1 sm:pt-1.5">{String(i + 1).padStart(2, "0")}</span>
                <div className="col-span-full sm:col-span-7 lg:col-span-5">
                  <h3 className="text-[clamp(1.25rem,1.7vw,1.625rem)] leading-[1.2] font-medium tracking-[-0.02em]">{pair.problem}</h3>
                  <p className="t-small mt-2 max-w-[44ch] text-muted-foreground">{pair.detail}</p>
                </div>
                <p className="t-body col-span-full mt-2 flex gap-3 sm:col-span-7 sm:col-start-2 lg:col-span-6 lg:col-start-auto lg:mt-0 lg:pt-1">
                  <span aria-hidden="true" className="mt-[0.72em] h-[2px] w-4 shrink-0 bg-foreground" />
                  <span>
                    <span className="sr-only">What answers it: </span>
                    {pair.answer}
                  </span>
                </p>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  )
}
