import type { Metadata } from "next"
import type { CSSProperties } from "react"
import { Header } from "@/components/header"
import { Footer, GITHUB_URL } from "@/components/footer"
import { HeroFigure } from "@/components/marketing/hero-figure"
import { Figure, SmoothScroll } from "@/components/motion"
import { ButtonLink, Col, Container, DashLink, Grid, PageHero, SectionHeading, Stat } from "@/components/system"
import { RoadmapTimeline } from "./roadmap"

export const metadata: Metadata = {
  title: "About the project | Cashlytics",
  description:
    "How Cashlytics started: a concept built in April 2026 by a two-person team for the TeenMBA final at De Montfort University Kazakhstan, where it took 1st place. What is real today and what is not.",
}

const facts = [
  { label: "Event", value: "Final of the TeenMBA programme, De Montfort University Kazakhstan" },
  { label: "Date", value: "April 2026" },
  { label: "Team", value: "Two people" },
  { label: "Result", value: "1st place and a 35% tuition scholarship" },
  { label: "Prototype", value: "Built by Kirill Vozianov, who also led the market and audience research" },
  { label: "Strategy", value: "Strategy and financial model developed by the team together" },
  { label: "Rebuilt", value: "Site and in-browser demo, November 2026" },
]

const audience = [
  { title: "Young adults with a first stable income", detail: "Learning to budget, save and handle a side income for the first time." },
  { title: "Freelancers and small business owners", detail: "Irregular cash flow, invoices to chase and tax that nobody withholds for them." },
  { title: "Busy professionals", detail: "Want a clear picture without spending evenings on spreadsheets." },
  { title: "People with several income streams", detail: "A salary, a side project and some freelance work, all taxed and tracked differently." },
]

const painPoints = [
  "Poor financial organisation",
  "Hard tax calculation and paperwork",
  "Limited financial knowledge",
  "Manual tracking",
  "No way to spot weak points in a financial strategy",
  "Too many separate tools",
]

const offers = [
  "Money management, tax calculation and education in one tool",
  "Finds the weak points in a user’s financial strategy",
  "Automates routine paperwork",
  "Works for individuals and for small businesses",
  "Easy for people with little financial experience",
]

const roadmap = [
  { step: 1, title: "MVP launch", detail: "A first working product with real accounts for a small group of users." },
  { step: 2, title: "Feature expansion", detail: "Integrations such as bank connections and receipt capture." },
  { step: 3, title: "Scaling users", detail: "Grow from early users to a wider audience." },
  { step: 4, title: "Monetisation optimisation", detail: "Test and tune the planned subscription plans." },
  { step: 5, title: "Mass market", detail: "A product for anyone who earns and wants to understand their money." },
]

const realToday = [
  "This website and the live demo at /demo",
  "Three fictional personas with 13 months of generated transactions",
  "Rule-based categorisation, tax estimate, invoices, budgets, goals, insights and lessons, all working in the browser",
  "The full source code, public on GitHub",
]

const notReal = [
  "No backend, no accounts and no sign-up",
  "No connection to any bank",
  "No customers and no revenue",
  "No AI: everything automatic is rule-based",
  "Tax figures are illustrative, not advice for any country",
]

const engines = [
  {
    name: "Generator",
    file: "generate.ts",
    detail:
      "Thirteen months of bank-style transactions, invoices, budgets and goals from a seeded generator. The same month always gives the same data, and it always ends today.",
  },
  {
    name: "Categoriser",
    file: "categorize.ts",
    detail:
      "A rule engine, not a model: your own rules first, then a merchant dictionary, then keyword patterns. Every result carries a confidence and a plain reason; anything under 70% sure waits for review.",
  },
  {
    name: "Tax",
    file: "tax.ts",
    detail:
      "A generic estimate on profit, flat rate or brackets, with quarterly payments, a suggested set-aside rate and a what-if. Illustrative; it follows no country’s law.",
  },
  {
    name: "Insights",
    file: "insights.ts",
    detail:
      "A health score from six weighted checks, and weak points sorted by impact, each with real numbers, an action and a lesson.",
  },
  {
    name: "State",
    file: "store.tsx",
    detail: "One store per tab, saved to local storage. Nothing you do leaves the browser, and a reset brings the sample data back.",
  },
]

const d = (ms: number) => ({ "--d": `${ms}ms` }) as CSSProperties

export default function AboutPage() {
  return (
    <>
      <SmoothScroll />
      <Header />
      <main id="main">
        <PageHero
          id="about-title"
          eyebrow="About the project"
          note="Concept prototype"
          title={[
            <span key="p" className="inline-flex items-center gap-[0.22em]">
              <span className="inline-block rounded-full bg-foreground px-[0.36em] pt-[0.04em] pb-[0.1em] leading-[0.92] text-background">
                1st place
              </span>
              <span className="text-faint">·</span>
            </span>,
            <span key="t" className={awardLine}>
              <span className="whitespace-nowrap">TeenMBA final 2026 ·</span>
            </span>,
            <span key="u" className={`${awardLine} text-faint`}>
              <span className="whitespace-nowrap">De Montfort University</span>{" "}
              <span className="whitespace-nowrap">Kazakhstan</span>
            </span>,
          ]}
          lead="Cashlytics is a concept for a financial-analytics service for individuals, freelancers and small businesses, built around three ideas: manage, plan, learn."
          tags={["Concept prototype", "Fictional data"]}
          figure={<HeroFigure state="mark" n={1} caption="Gathered into the mark" />}
        >
          <ButtonLink href="/demo" size="lg">
            Open the live demo
          </ButtonLink>
          <DashLink href={GITHUB_URL}>Code on GitHub</DashLink>
        </PageHero>

        {/* 01 — the project */}
        <section aria-labelledby="story-title">
          <Container className="pb-section">
            <SectionHeading
              id="story-title"
              index={1}
              eyebrow="The project"
              note="April 2026"
              title="A school competition idea,"
              titleFaint="turned into something you can use."
            />
            <Grid className="mt-16 gap-y-16 lg:mt-24">
              <Col smSpan={7} span={6} className="space-y-6 border-t border-border pt-4">
                <p className="t-label text-muted-foreground">The story</p>
                <p data-animate="" className="t-lead reveal !mt-5">
                  Cashlytics was built in April 2026 by a two-person school team for the final of the TeenMBA programme
                  at De Montfort University Kazakhstan. The project took 1st place, and with it a 35% tuition
                  scholarship.
                </p>
                <p data-animate="" className="t-body reveal max-w-[60ch] text-muted-foreground" style={d(80)}>
                  Kirill Vozianov built the prototype and led the market and audience research. The team developed the
                  strategy and the financial model together.
                </p>
                <p data-animate="" className="t-body reveal max-w-[60ch] text-muted-foreground" style={d(160)}>
                  The research pointed to a gap. People who start earning on their own, from a first job, freelance
                  work or a small business, have to track money, plan for tax and make sensible decisions, often with
                  little financial knowledge and a handful of tools that do not talk to each other. Cashlytics puts
                  those jobs in one place and explains itself along the way.
                </p>
                <p data-animate="" className="t-body reveal max-w-[60ch] text-muted-foreground" style={d(240)}>
                  Since the final, the prototype has grown into a clickable demo that runs entirely in the browser on
                  fictional data, so anyone can try the product instead of reading about it. The site and the demo
                  were rebuilt in November 2026.
                </p>
              </Col>

              <Col smSpan={8} span={5} start={8}>
                <Stat
                  size="xl"
                  label="Tuition scholarship"
                  value={<Figure value={35} suffix="%" duration={1100} />}
                  note="Awarded with 1st place at the TeenMBA final."
                />
                <dl className="mt-12 border-t border-border-strong">
                  {facts.map((fact) => (
                    <div key={fact.label} className="grid grid-cols-[6.5rem_minmax(0,1fr)] gap-x-4 border-b border-border py-3.5 sm:grid-cols-[8rem_minmax(0,1fr)]">
                      <dt className="t-label pt-[0.3em] text-muted-foreground">{fact.label}</dt>
                      <dd className="text-[15px] leading-snug">{fact.value}</dd>
                    </div>
                  ))}
                </dl>
              </Col>
            </Grid>
          </Container>
        </section>

        {/* 02 — research */}
        <section aria-labelledby="research-title">
          <Container className="pb-section">
            <SectionHeading
              id="research-title"
              index={2}
              eyebrow="Audience research"
              note="From the pitch"
              title="Who we were"
              titleFaint="designing for."
              lead="A summary of the research presented in the pitch: four audience groups, the problems they share, and what Cashlytics would do differently."
            />

            <Grid as="ul" className="mt-16 gap-y-10 lg:mt-24">
              {audience.map((group, i) => (
                <Col
                  as="li"
                  key={group.title}
                  smSpan={4}
                  span={3}
                  className="border-t border-border-strong pt-5"
                >
                  <span className="t-label text-muted-foreground">Group {String(i + 1).padStart(2, "0")}</span>
                  <h3 className="mt-6 text-[1.375rem] leading-[1.15] font-medium tracking-[-0.02em]">{group.title}</h3>
                  <p className="t-small mt-3 max-w-[32ch] text-muted-foreground">{group.detail}</p>
                </Col>
              ))}
            </Grid>

            <Grid className="mt-20 gap-y-14 lg:mt-28">
              <Col smSpan={8} span={6}>
                <h3 className="t-label flex items-baseline justify-between border-b border-border-strong pb-3">
                  <span>Pain points they share</span>
                  <span className="text-muted-foreground">{String(painPoints.length).padStart(2, "0")}</span>
                </h3>
                <ol>
                  {painPoints.map((point, i) => (
                    <li key={point} className="flex min-h-13 items-baseline gap-4 border-b border-border py-3.5">
                      <span className="t-label w-6 shrink-0 text-muted-foreground">{String(i + 1).padStart(2, "0")}</span>
                      <span className="text-[1.0625rem] text-muted-foreground">{point}</span>
                    </li>
                  ))}
                </ol>
              </Col>
              <Col smSpan={8} span={6} start={7}>
                <h3 className="t-label flex items-baseline justify-between border-b border-border-strong pb-3">
                  <span>What Cashlytics offers instead</span>
                  <span className="text-muted-foreground">{String(offers.length).padStart(2, "0")}</span>
                </h3>
                <ul>
                  {offers.map((point) => (
                    <li key={point} className="flex min-h-13 items-baseline gap-4 border-b border-border py-3.5">
                      <span aria-hidden="true" className="h-[2px] w-6 shrink-0 translate-y-[-0.3em] bg-foreground" />
                      <span className="text-[1.0625rem]">{point}</span>
                    </li>
                  ))}
                </ul>
              </Col>
            </Grid>

            <p className="mt-12 flex flex-wrap items-center gap-x-6 gap-y-1 text-muted-foreground">
              The three demo personas are fictional people built from these groups.
              <DashLink href="/#who-its-for">Meet them</DashLink>
            </p>
          </Container>
        </section>

        {/* 03 — what is real */}
        <section aria-labelledby="status-title">
          <Container className="pb-section">
            <SectionHeading
              id="status-title"
              index={3}
              eyebrow="Status"
              note="As of November 2026"
              title="What is real today,"
              titleFaint="and what is not."
            />
            <StatusLedger />
          </Container>
        </section>

        {/* 04 — roadmap */}
        <section aria-labelledby="roadmap-title">
          <Container className="pb-section">
            <SectionHeading
              id="roadmap-title"
              index={4}
              eyebrow="Roadmap"
              note="Every step planned"
              title="Five steps from the pitch,"
              titleFaint="and where the project is now."
              lead="The roadmap from the pitch deck. None of the five steps has started: the project is a clickable prototype."
            />
            <div className="mt-16 lg:mt-24">
              <RoadmapTimeline steps={roadmap} />
            </div>
          </Container>
        </section>

        {/* 05 — how the demo works */}
        <section aria-labelledby="engines-title">
          <Container className="pb-section">
            <SectionHeading
              id="engines-title"
              index={5}
              eyebrow="How the demo works"
              note="All client-side"
              title="Rule engines,"
              titleFaint="not a model."
              lead="Everything runs in your browser. The code that matters is plain TypeScript, and the engines behind the demo have their own tests."
            />
            <ul className="mt-16 border-t border-border-strong lg:mt-24">
              {engines.map((engine) => (
                <li key={engine.name} className="border-b border-border py-6">
                  <Grid className="gap-y-2">
                    <Col smSpan={2} span={3}>
                      <h3 className="text-[1.375rem] leading-[1.15] font-medium tracking-[-0.02em]">{engine.name}</h3>
                    </Col>
                    <Col smSpan={5} span={6} start={4}>
                      <p className="t-body max-w-[62ch] text-muted-foreground">{engine.detail}</p>
                    </Col>
                    <Col smSpan={1} span={3} start={10} className="max-sm:hidden sm:text-right">
                      <code className="t-label text-muted-foreground normal-case">{engine.file}</code>
                    </Col>
                  </Grid>
                </li>
              ))}
            </ul>
            <div className="mt-12 flex flex-wrap items-center gap-x-6 gap-y-3">
              <ButtonLink href="/demo" size="lg">
                Try the live demo
              </ButtonLink>
              <DashLink href="/demo/about">How the demo works</DashLink>
              <DashLink href={GITHUB_URL}>View the code on GitHub</DashLink>
            </div>
          </Container>
        </section>
      </main>
      <Footer />
    </>
  )
}

const awardLine = "block text-[0.6em] leading-[1.02] tracking-[-0.035em]"

/**
 * Two columns that share their hairlines: row n on the left and row n on the
 * right always sit on the same rule, however long either line runs.
 */
function StatusLedger() {
  const rows = Math.max(realToday.length, notReal.length)
  const column = (items: string[], side: "real" | "not") => (
    <>
      {items.map((item, i) => (
        <li
          key={item}
          className={side === "real" ? "lg:col-start-1 lg:row-start-(--r)" : "lg:col-start-2 lg:row-start-(--r)"}
          style={{ "--r": i + 2 } as CSSProperties}
        >
          <span className="flex h-full items-baseline gap-4 border-b border-border py-4">
            <span
              aria-hidden="true"
              className={side === "real" ? "h-[2px] w-4 shrink-0 translate-y-[-0.3em] bg-foreground" : "h-px w-4 shrink-0 translate-y-[-0.3em] bg-faint"}
            />
            <span className="text-[1.0625rem] leading-snug">{item}</span>
          </span>
        </li>
      ))}
      {Array.from({ length: rows - items.length }, (_, k) => (
        <li
          key={`empty-${k}`}
          aria-hidden="true"
          className={side === "real" ? "border-b border-border max-lg:hidden lg:col-start-1 lg:row-start-(--r)" : "border-b border-border max-lg:hidden lg:col-start-2 lg:row-start-(--r)"}
          style={{ "--r": items.length + k + 2 } as CSSProperties}
        />
      ))}
    </>
  )
  const head = (label: string, count: number, side: "real" | "not") => (
    <h3
      className={
        "t-label flex items-baseline justify-between border-b border-border-strong pb-3 lg:row-start-1 " +
        (side === "real" ? "lg:col-start-1" : "mt-14 lg:col-start-2 lg:mt-0")
      }
    >
      <span>{label}</span>
      <span className="text-muted-foreground">{String(count).padStart(2, "0")} lines</span>
    </h3>
  )
  return (
    <div className="mt-16 grid grid-cols-1 lg:mt-24 lg:grid-cols-2 lg:gap-x-6">
      {head("Real", realToday.length, "real")}
      <ul className="contents">{column(realToday, "real")}</ul>
      {head("Not real (yet)", notReal.length, "not")}
      <ul className="contents">{column(notReal, "not")}</ul>
    </div>
  )
}
