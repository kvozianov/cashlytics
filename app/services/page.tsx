import type { Metadata } from "next"
import type { CSSProperties, ComponentType } from "react"
import { Header } from "@/components/header"
import { Footer } from "@/components/footer"
import { HeroFigure } from "@/components/marketing/hero-figure"
import { Figure, RevealLines, SmoothScroll } from "@/components/motion"
import {
  ButtonLink,
  Col,
  Container,
  DashLink,
  Eyebrow,
  Fig,
  Grid,
  LedgerRow,
  PageHero,
  Rule,
  SectionHeading,
  Stat,
  Tag,
} from "@/components/system"
import { AnalyticsPreview, InsightsPreview, InvoicesPreview, TaxPreview, TrackingPreview } from "./previews"
import { ServicesIndex, type IndexItem } from "./services-index"

export const metadata: Metadata = {
  title: "Services | Cashlytics",
  description:
    "Tracking, tax, analytics, invoices, and insights and learning: what each Cashlytics service does in the live demo today, what is planned, and the planned prices.",
}

type Service = {
  id: string
  group: "Manage" | "Plan" | "Learn"
  title: string
  /** the second, quieter line of the headline */
  gist: string
  description: string
  demo: string[]
  planned: string[]
  href: string
  screen: string
  price: number
  Preview: ComponentType
}

const services: Service[] = [
  {
    id: "tracking",
    group: "Manage",
    title: "Income & expense tracking,",
    gist: "every row filed with a reason.",
    description:
      "Every transaction in one list, filed into a category by a rule engine that shows its reasoning. You stay in control: correct anything, and the correction becomes a rule.",
    demo: ["Automatic categorisation", "Your own rules", "Review queue for unsure matches", "Search and filters", "CSV import and export"],
    planned: ["Bank sync", "Receipt scanning", "Multi-currency"],
    href: "/demo/transactions",
    screen: "Transactions",
    price: 9,
    Preview: TrackingPreview,
  },
  {
    id: "tax",
    group: "Plan",
    title: "Tax,",
    gist: "known while you still earn it.",
    description:
      "Know roughly what you owe while you are still earning it. The estimate uses illustrative rates you can change; it is a planning aid, not tax advice, and follows no country’s rules.",
    demo: ["Live estimate", "Quarterly schedule", "Deductible tracking", "Set-aside suggestion", "What-if scenarios"],
    planned: ["Country-specific rules", "Form preparation", "Audit trail"],
    href: "/demo/tax",
    screen: "Tax estimate",
    price: 15,
    Preview: TaxPreview,
  },
  {
    id: "analytics",
    group: "Plan",
    title: "Analytics,",
    gist: "where the money goes next.",
    description:
      "See where the money goes and where it is heading: monthly cash flow, category trends, budgets and goals, and a forecast built from what repeats.",
    demo: ["Dashboard", "Trends", "Cash-flow forecast", "Budgets", "Goals"],
    planned: ["Custom reports", "Scheduled exports"],
    href: "/demo",
    screen: "Overview, budgets",
    price: 12,
    Preview: AnalyticsPreview,
  },
  {
    id: "invoices",
    group: "Plan",
    title: "Invoices,",
    gist: "and a paid one is income.",
    description:
      "Bill clients and keep track of who has paid. A paid invoice is not a separate record: it becomes income and moves your tax estimate straight away.",
    demo: ["Create and preview", "Status tracking", "Mark paid (flows into income and tax)", "Print to PDF"],
    planned: ["Online payments", "Automatic reminders", "Recurring invoices", "Client portal"],
    href: "/demo/invoices",
    screen: "Invoices",
    price: 10,
    Preview: InvoicesPreview,
  },
  {
    id: "insights",
    group: "Learn",
    title: "Insights & learning,",
    gist: "what to fix, and how.",
    description:
      "The part that tells you what to fix. Rule-based checks score your financial health, find weak points and odd spending, and link each one to a short lesson.",
    demo: ["Health score", "Weak-point detection", "Subscription audit", "Spending anomalies", "Micro-lessons", "One-line quick add"],
    planned: ["AI assistant for questions in plain language", "Predictive analytics"],
    href: "/demo/insights",
    screen: "Insights",
    price: 20,
    Preview: InsightsPreview,
  },
]

const separately = services.reduce((sum, s) => sum + s.price, 0)
const bundlePrice = 49

const pad = (n: number) => String(n).padStart(2, "0")

const indexItems: IndexItem[] = [
  ...services.map((s, i) => ({ id: s.id, n: pad(i + 1), title: s.title.replace(/,$/, ""), group: s.group })),
  { id: "bundle", n: pad(services.length + 1), title: "All five together", group: "Bundle" },
]

export default function ServicesPage() {
  return (
    <>
      <SmoothScroll />
      <Header />
      <main id="main">
        <PageHero
          id="services-title"
          eyebrow="Services"
          note="Manage · Plan · Learn"
          title={["Five services,", <span key="f" className="text-faint">one set of numbers.</span>]}
          lead="Each service lists what you can try in the live demo today and what is still planned. Prices are planned too: Cashlytics is a concept prototype and is not on sale."
          tags={["Concept prototype", "Prices planned"]}
          figure={<HeroFigure state="sorted" n={1} caption="Sorted by category" />}
        >
          <ButtonLink href="/demo" size="lg">
            Try the live demo
          </ButtonLink>
          <DashLink href="/pricing">See planned pricing</DashLink>
        </PageHero>

        <Container className="pb-section">
          <Grid className="gap-y-16">
            <Col className="lg:hidden">
              <MobileIndex />
            </Col>
            <Col span={3} className="max-lg:hidden">
              <div className="sticky top-28">
                <ServicesIndex items={indexItems} />
              </div>
            </Col>
            <Col span={9} start={4}>
              {services.map((service, i) => (
                <Module key={service.id} service={service} index={i} />
              ))}
            </Col>
          </Grid>
        </Container>

        <Bundle />
      </main>
      <Footer />
    </>
  )
}

function MobileIndex() {
  return (
    <nav aria-label="Services on this page">
      <p className="t-label border-t border-border pt-5 pb-3 text-muted-foreground">Index</p>
      <ol className="grid grid-cols-2 gap-x-4 sm:grid-cols-3 sm:gap-x-6">
        {indexItems.map((item) => (
          <li key={item.id}>
            <a
              href={`#${item.id}`}
              className="flex min-h-11 items-baseline gap-3 border-t border-border py-3 text-[15px] leading-snug tracking-[-0.01em] text-foreground transition-colors hover:text-brand"
            >
              <span className="t-label text-muted-foreground">{item.n}</span>
              {item.title}
            </a>
          </li>
        ))}
      </ol>
    </nav>
  )
}

const d = (ms: number) => ({ "--d": `${ms}ms` }) as CSSProperties

function Module({ service, index }: { service: Service; index: number }) {
  const { Preview } = service
  return (
    <article
      id={service.id}
      aria-labelledby={`${service.id}-title`}
      className="scroll-mt-28 not-first:pt-section"
    >
      <Rule draw />
      <div data-animate="" className="flex items-baseline justify-between gap-6 pt-5">
        <Eyebrow index={index + 1}>{service.group}</Eyebrow>
        <p className="t-label reveal text-right text-muted-foreground" style={d(120)}>
          {service.demo.length} in the demo · {service.planned.length} planned
        </p>
      </div>

      <RevealLines
        id={`${service.id}-title`}
        className="t-display-2 mt-10 sm:mt-14"
        lines={[service.title, <span key="g" className="text-faint">{service.gist}</span>]}
      />

      <div className="mt-12 grid grid-cols-1 gap-y-14 sm:mt-16 xl:grid-cols-9 xl:gap-x-6">
        <div data-animate="" className="reveal xl:col-span-4" style={d(120)}>
          <p className="t-body max-w-[46ch]">{service.description}</p>

          <h3 className="t-label mt-10 flex items-baseline justify-between border-b border-border-strong pb-3">
            <span>In the demo</span>
            <span className="text-muted-foreground">{pad(service.demo.length)}</span>
          </h3>
          <ul>
            {service.demo.map((item) => (
              <li key={item} className="flex min-h-11 items-center gap-3 border-b border-border py-2">
                <span aria-hidden="true" className="h-[2px] w-3 shrink-0 bg-foreground" />
                {item}
              </li>
            ))}
          </ul>

          <h3 className="t-label mt-10 flex items-baseline justify-between border-b border-border-strong pb-3">
            <span>Planned, not built</span>
            <span className="text-muted-foreground">{pad(service.planned.length)}</span>
          </h3>
          <ul>
            {service.planned.map((item) => (
              <li key={item} className="flex min-h-11 items-center gap-3 border-b border-border py-2 text-muted-foreground">
                <span aria-hidden="true" className="h-px w-3 shrink-0 bg-faint" />
                <span className="min-w-0 flex-1">{item}</span>
                <Tag size="sm" className="text-muted-foreground">
                  Planned
                </Tag>
              </li>
            ))}
          </ul>

          <LedgerRow
            total
            className="mt-10"
            label="Planned price"
            note="Not on sale"
            value={`$${service.price} / month`}
            still
          />
          <DashLink href={service.href} className="mt-6">
            Open {service.screen.split(",")[0].toLowerCase()} in the demo
          </DashLink>
        </div>

        <div data-animate="" className="reveal self-start xl:sticky xl:top-28 xl:col-span-5" style={d(220)}>
          <Fig n={index + 2} caption={`${service.screen} screen`} note="Illustrative">
            <Preview />
          </Fig>
        </div>
      </div>
    </article>
  )
}

function Bundle() {
  return (
    <section id="bundle" aria-labelledby="bundle-title" className="scroll-mt-28">
      <Container className="pb-section">
        <SectionHeading
          id="bundle-title"
          index={services.length + 1}
          eyebrow="Planned bundle"
          note="Not on sale"
          title="All five together,"
          titleFaint="on one set of numbers."
          lead="A bundle price for all five services, because they are most useful when they share the same data. Like every price on this site, it is planned and not on sale."
        />

        <Grid className="mt-16 gap-y-14 lg:mt-24">
          <Col smSpan={8} span={5}>
            <Stat
              size="xl"
              label="All five · planned"
              value={
                <>
                  <Figure value={bundlePrice} prefix="$" />
                  <span className="ml-3 text-[1rem] tracking-normal text-muted-foreground">/ month</span>
                </>
              }
              note={`Instead of $${separately} a month for the five separately.`}
            />
            <div className="mt-10 flex flex-wrap items-center gap-x-6 gap-y-3">
              <ButtonLink href="/demo" size="lg">
                Try the demo
              </ButtonLink>
              <DashLink href="/pricing">See planned pricing</DashLink>
            </div>
          </Col>

          <Col smSpan={8} span={6} start={7}>
            <div className="border-t border-border">
              {services.map((s) => (
                <LedgerRow key={s.id} still label={s.title.replace(/,$/, "")} value={`$${s.price}`} />
              ))}
              <LedgerRow
                still
                tone="muted"
                label="Separately"
                value={<s className="decoration-1">${separately} / month</s>}
              />
              <LedgerRow still total label="All five" value={`$${bundlePrice} / month`} className="mt-6" />
              <LedgerRow still label="Due today" value="$0.00" hint="Nothing is charged anywhere on this site." />
            </div>
          </Col>
        </Grid>
      </Container>
    </section>
  )
}
