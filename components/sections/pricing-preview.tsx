import type { CSSProperties } from "react"
import { DashLink, SectionHeading, Tag } from "@/components/system"
import { cn } from "@/lib/utils"
import { plans } from "./plans"

/** The three planned tiers as one hairline table. Nothing here is for sale. */
export function PricingPreview() {
  return (
    <section aria-labelledby="pricing-preview-title">
      <div className="mx-auto w-full max-w-[1440px] px-page pb-section">
        <SectionHeading
          id="pricing-preview-title"
          index={9}
          eyebrow="Pricing"
          note={<Tag size="sm">Planned</Tag>}
          title="Three plans,"
          titleFaint="none on sale."
          lead="How Cashlytics was meant to be packaged after a launch. The demo is free and needs no account."
        />

        <div className="mt-14 grid grid-cols-1 border-t border-border-strong sm:mt-16 md:grid-cols-3 lg:mt-24">
          {plans.map((plan, i) => (
            <article
              key={plan.id}
              aria-labelledby={`plan-${plan.id}`}
              data-animate=""
              className={cn(
                "reveal flex flex-col border-b border-border py-8 md:border-b-0 md:py-10",
                i > 0 && "md:border-l md:pl-6 lg:pl-8",
                i < plans.length - 1 && "md:pr-6 lg:pr-8",
              )}
              style={{ "--d": `${i * 70}ms` } as CSSProperties}
            >
              <div className="flex items-baseline justify-between gap-4">
                <h3 id={`plan-${plan.id}`} className="t-title">
                  {plan.name}
                </h3>
                {plan.highlight && <p className="t-label text-right text-muted-foreground">{plan.highlight}</p>}
              </div>
              <p className="t-small mt-2 text-muted-foreground">{plan.audience}</p>
              <p className="mt-8 flex items-baseline gap-2">
                <span className="t-figure text-[clamp(2.75rem,4.4vw,4rem)]">${plan.price}</span>
                <span className="t-label text-muted-foreground">a month · planned</span>
              </p>
              <ul className="mt-8 border-t border-border">
                {plan.features.slice(0, 5).map((f) => (
                  <li key={f.name} className="t-small flex items-baseline gap-3 border-b border-border py-2.5">
                    <span aria-hidden="true" className="h-[2px] w-3 shrink-0 translate-y-[-0.3em] bg-foreground" />
                    <span className="min-w-0 flex-1">{f.name}</span>
                    {f.status === "planned" && (
                      <Tag size="sm" className="shrink-0">
                        Planned
                      </Tag>
                    )}
                  </li>
                ))}
              </ul>
            </article>
          ))}
        </div>

        <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between md:border-t md:border-border md:pt-6">
          <p className="t-label text-muted-foreground">Nothing is on sale, and nothing is charged anywhere on this site.</p>
          <DashLink href="/pricing">Compare the plans</DashLink>
        </div>
      </div>
    </section>
  )
}
