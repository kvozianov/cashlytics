import type { Metadata } from "next"
import type { CSSProperties } from "react"
import Link from "next/link"
import { Header } from "@/components/header"
import { Footer } from "@/components/footer"
import { HeroFigure } from "@/components/marketing/hero-figure"
import { SmoothScroll } from "@/components/motion"
import {
  ButtonLink,
  Col,
  Container,
  DashLink,
  Eyebrow,
  Grid,
  PageHero,
  Rule,
  SectionHeading,
  Tag,
} from "@/components/system"
import { Comparison } from "./comparison"

export const metadata: Metadata = {
  title: "Planned pricing | Cashlytics",
  description:
    "The pricing planned for Cashlytics, a concept prototype that is not on sale. Nothing can be bought here; the live demo is free and needs no account.",
}

const faqs = [
  {
    question: "Can I sign up or buy a plan?",
    answer:
      "Not yet. Cashlytics is a concept prototype, not a running service, so there are no accounts and no payments. The prices on this page are the ones we planned. The live demo is free and needs no account.",
  },
  {
    question: "Is my data safe in the demo?",
    answer:
      "The demo starts with fictional data generated in your browser. Anything you add or change is kept in your browser’s local storage and is never sent to a server. You can reset it at any time.",
  },
  {
    question: "Where do the tax numbers come from?",
    answer:
      "From illustrative flat rates (20% for the freelancer and the coffee kiosk, 15% on the side income in the first-job persona) that you can change on the tax screen. They follow no country’s law and are not tax advice.",
  },
  {
    question: "Is any of this AI?",
    answer:
      "No. Categorisation and insights in the demo are rule-based, and each result shows the rule behind it. An AI assistant that answers questions in plain language is on the planned list.",
  },
  {
    question: "What does “Planned” mean on a feature?",
    answer: "It is part of the product design but not built. Everything without that label can be tried in the demo today.",
  },
  {
    question: "Who built this?",
    answer:
      "Kirill Vozianov built the prototype as part of a two-person team for the TeenMBA final at De Montfort University Kazakhstan in April 2026, where the project took 1st place.",
    link: { href: "/about", label: "Read the project story" },
  },
]

export default function PricingPage() {
  return (
    <>
      <SmoothScroll />
      <Header />
      <main id="main">
        <PageHero
          id="pricing-title"
          eyebrow="Planned pricing"
          note="None on sale"
          title={["What Cashlytics", <span key="f" className="text-faint">would cost.</span>]}
          lead="These are the plans designed for a future launch. Cashlytics is a concept prototype and is not on sale."
          tags={["Planned", "Not on sale"]}
          figure={<HeroFigure state="setAside" n={1} caption="Spent · tax to set aside · yours" />}
        >
          <p role="note" className="mb-3 max-w-[44ch] basis-full text-foreground">
            You can’t sign up or pay for anything on this site. Features marked{" "}
            <Tag size="sm" className="translate-y-[-1px] align-middle">
              Planned
            </Tag>{" "}
            are not built yet; everything else works in the free live demo.
          </p>
          <ButtonLink href="/demo" size="lg">
            Try the free demo
          </ButtonLink>
          <DashLink href="#compare">Compare the plans</DashLink>
        </PageHero>

        <section id="compare" aria-labelledby="compare-title" className="scroll-mt-20">
          <Container className="pb-section">
            <SectionHeading
              id="compare-title"
              index={1}
              eyebrow="Compare"
              note="Planned · not on sale"
              title="Three plans,"
              titleFaint="one ledger."
              lead="Plans across the top, features down the side. A dash means included; rows tagged Planned are not built yet."
            />
            <div className="mt-16 lg:mt-24">
              <Comparison />
            </div>
          </Container>
        </section>

        <NothingCharged />

        <section aria-labelledby="faq-title">
          <Container className="pb-section">
            <SectionHeading
              id="faq-title"
              index={3}
              eyebrow="Questions"
              note={`${String(faqs.length).padStart(2, "0")} answers`}
              title="Honest answers"
              titleFaint="to fair questions."
            />
            <div className="mt-16 border-t border-border-strong lg:mt-24">
              {faqs.map((faq, i) => (
                <details key={faq.question} className="faq group border-b border-border">
                  <summary className="grid min-h-11 cursor-pointer list-none grid-cols-[3rem_minmax(0,1fr)_1.5rem] items-baseline gap-x-4 py-6 sm:grid-cols-8 sm:gap-x-6 lg:grid-cols-12 [&::-webkit-details-marker]:hidden">
                    <span className="t-label text-muted-foreground sm:col-span-2 lg:col-span-4">
                      Q.{String(i + 1).padStart(2, "0")}
                    </span>
                    <span className="text-[clamp(1.25rem,1.9vw,1.75rem)] leading-[1.2] font-medium tracking-[-0.02em] transition-colors duration-200 group-hover:text-brand sm:col-span-5 lg:col-span-7">
                      {faq.question}
                    </span>
                    <span aria-hidden="true" className="relative size-6 self-center justify-self-end sm:col-span-1">
                      <span className="absolute top-1/2 left-1 h-[2px] w-4 -translate-y-1/2 bg-foreground" />
                      <span className="absolute top-1/2 left-1 h-[2px] w-4 -translate-y-1/2 rotate-90 bg-foreground transition-transform duration-250 ease-out group-open:rotate-0" />
                    </span>
                  </summary>
                  <div className="grid grid-cols-[3rem_minmax(0,1fr)] gap-x-4 pb-8 sm:grid-cols-8 sm:gap-x-6 lg:grid-cols-12">
                    <p className="faq-answer t-body col-start-2 max-w-[60ch] text-muted-foreground sm:col-span-5 sm:col-start-3 lg:col-span-6 lg:col-start-5">
                      {faq.answer}
                      {faq.link && (
                        <>
                          {" "}
                          <Link href={faq.link.href} className="font-medium text-foreground underline decoration-1 hover:text-brand">
                            {faq.link.label}
                          </Link>
                          .
                        </>
                      )}
                    </p>
                  </div>
                </details>
              ))}
            </div>
          </Container>
        </section>

        <section aria-labelledby="pricing-cta-title">
          <Container className="pb-section">
            <SectionHeading
              id="pricing-cta-title"
              index={4}
              eyebrow="Try it"
              note="No account"
              title="The demo is free."
              titleFaint="No account needed."
              lead="Every feature without a Planned tag runs in your browser, on fictional data."
            >
              <div className="col-span-full mt-10 flex flex-wrap items-center gap-x-6 gap-y-3">
                <ButtonLink href="/demo" size="lg">
                  Try the demo
                </ButtonLink>
                <DashLink href="/services">See the services</DashLink>
              </div>
            </SectionHeading>
          </Container>
        </section>
      </main>
      <Footer />
    </>
  )
}

/** The one plain fact of this page, set as large as the type goes. */
function NothingCharged() {
  return (
    <section aria-labelledby="charged-title">
      <Container className="pb-section">
        <div data-animate="">
          <Rule draw />
          <div className="flex items-baseline justify-between gap-6 pt-5">
            <Eyebrow index={2}>Not on sale</Eyebrow>
            <p className="t-label reveal text-right text-muted-foreground" style={{ "--d": "120ms" } as CSSProperties}>
              Due today
            </p>
          </div>
        </div>
        <Grid className="mt-10 items-end gap-y-10 sm:mt-14 lg:mt-20">
          <Col smSpan={8} span={7}>
            <p
              aria-hidden="true"
              data-animate=""
              className="t-figure overflow-clip pb-[0.04em] text-[clamp(8rem,30vw,22rem)] leading-[0.8] tracking-[-0.06em]"
            >
              <span className="rl-line">
                <span className="rl-inner">$0</span>
              </span>
            </p>
            <Rule strong draw delay={300} className="mt-6" />
          </Col>
          <Col smSpan={6} span={4} start={9} className="lg:pb-8">
            <h2 id="charged-title" className="t-title">
              Nothing is charged anywhere on this site.
            </h2>
            <p className="t-body mt-5 text-muted-foreground">
              There are no accounts and no payments, so there is nothing to cancel. The prices above describe how the
              product was meant to be packaged.
            </p>
            <DashLink href="/demo" className="mt-6">
              Open the free demo
            </DashLink>
          </Col>
        </Grid>
      </Container>
    </section>
  )
}
