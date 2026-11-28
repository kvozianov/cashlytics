import type { CSSProperties } from "react"
import { DashLink, SectionHeading, Tag } from "@/components/system"

const personas = [
  {
    id: "freelancer",
    name: "Maya Chen",
    short: "Maya",
    role: "Freelance product designer",
    segment: "Irregular income",
    situation: "Four or five clients, invoices paid whenever they get round to it, business and personal spending on one card.",
    weakPoint: "Not enough put aside for tax, and one client paying more than 30 days late.",
  },
  {
    id: "starter",
    name: "Daniel Okafor",
    short: "Daniel",
    role: "Junior data analyst, first full-time job",
    segment: "First stable income",
    situation: "A monthly salary, a small taxable side gig, rent, and a growing list of subscriptions.",
    weakPoint: "Subscriptions creeping up month by month, and no emergency buffer yet.",
  },
  {
    id: "business",
    name: "Brew & Bloom",
    short: "Brew & Bloom",
    role: "Two-person coffee kiosk",
    segment: "Small business",
    situation: "Daily card-sales payouts, supplier bills, payroll, rent and an equipment loan.",
    weakPoint: "Supplier costs rising faster than sales, and a thin cash runway.",
  },
]

const d = (ms: number) => ({ "--d": `${ms}ms` }) as CSSProperties

/** The three fictional people the demo is built around, one row each. */
export function Personas() {
  return (
    <section id="who-its-for" aria-labelledby="personas-title" className="scroll-mt-20">
      <div className="mx-auto w-full max-w-[1440px] px-page pb-section">
        <SectionHeading
          id="personas-title"
          index={6}
          eyebrow="Who it’s for"
          note={<Tag size="sm">Fictional</Tag>}
          title="Three people,"
          titleFaint="three weak points."
          lead="Open the demo as any of them. Each data set is built to surface one real-life weak point, so you can watch Cashlytics find it."
        />

        <ul className="mt-14 border-t border-border-strong sm:mt-16 lg:mt-24">
          {personas.map((p, i) => (
            <li
              key={p.id}
              data-animate=""
              className="reveal grid grid-cols-4 gap-x-4 gap-y-5 border-b border-border py-8 sm:grid-cols-8 sm:gap-x-6 lg:grid-cols-12 lg:py-10"
              style={d(i * 70)}
            >
              <p className="t-label col-span-full text-muted-foreground lg:col-span-1 lg:pt-2.5">{String(i + 1).padStart(2, "0")}</p>
              <div className="col-span-full sm:col-span-3 lg:col-span-3">
                <h3 className="t-title">{p.name}</h3>
                <p className="t-small mt-1.5 text-muted-foreground">{p.role}</p>
                <p className="t-label mt-3 text-muted-foreground">{p.segment}</p>
              </div>
              <div className="col-span-full sm:col-span-5 lg:col-span-4">
                <p className="t-label text-muted-foreground">Situation</p>
                <p className="t-body mt-2">{p.situation}</p>
              </div>
              <div className="col-span-full sm:col-span-5 sm:col-start-4 lg:col-span-4 lg:col-start-auto">
                <p className="t-label text-muted-foreground">The weak point the demo surfaces</p>
                <p className="t-body mt-2 font-medium">{p.weakPoint}</p>
                <DashLink href={`/demo?persona=${p.id}`} className="mt-3">
                  Open as {p.short}
                </DashLink>
              </div>
            </li>
          ))}
        </ul>
        <p className="t-label mt-6 max-w-[60ch] text-muted-foreground">
          All three are fictional. Their names, businesses and transactions are made up and generated in your browser.
        </p>
      </div>
    </section>
  )
}
