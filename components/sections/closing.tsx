import type { CSSProperties } from "react"
import { FieldExclusion } from "@/components/landing/field-exclusion"
import { ButtonLink, Eyebrow, Rule } from "@/components/system"

const lines = ["Two minutes", "is enough to see", "how it fits together."]
const d = (ms: number) => ({ "--d": `${ms}ms` }) as CSSProperties

/** The last call: open the demo. The field gathers into the mark just below, in the footer. */
export function Closing() {
  return (
    <section aria-labelledby="closing-title" className="relative">
      <div className="mx-auto w-full max-w-[1440px] px-page py-section">
        <div data-animate="">
          <Rule draw />
          <Eyebrow className="pt-5">Try it</Eyebrow>
        </div>
        <FieldExclusion className="mt-10 w-fit max-w-full sm:mt-14 lg:mt-20">
          <h2 id="closing-title" data-animate="" className="t-display-1 max-w-[16ch] text-balance" style={d(60)}>
            {lines.map((line, i) => (
              <span key={line} className="rl-line">
                <span className={i === 0 ? "rl-inner" : "rl-inner text-faint"} style={{ "--i": i } as CSSProperties}>
                  {line}
                </span>
                {i < lines.length - 1 && " "}
              </span>
            ))}
          </h2>
        </FieldExclusion>
        <FieldExclusion className="mt-8 max-w-[36rem] sm:mt-10">
          <div data-animate="" className="reveal" style={d(240)}>
            <p className="t-lead text-muted-foreground">
              Open the demo, pick a persona and mark an invoice paid. Income, the tax estimate and the health score change at
              once. No sign-up, and nothing you enter leaves your browser.
            </p>
            <ButtonLink href="/demo" size="lg" className="mt-8">
              Open the live demo
            </ButtonLink>
          </div>
        </FieldExclusion>
      </div>
    </section>
  )
}
