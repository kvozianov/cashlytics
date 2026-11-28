"use client"

import { useRef, type CSSProperties, type ReactNode } from "react"
import { FieldCaption, useFieldExclusion, useFieldHoldStage } from "@/components/field"
import { HoldToSort } from "@/components/landing/hold-to-sort"
import { ScrollCue } from "@/components/landing/scroll-cue"
import { AwardPlate, ButtonLink, DashLink, Tag } from "@/components/system"
import { cn } from "@/lib/utils"
import styles from "./hero.module.css"

const lines: ReactNode[] = [
  <>
    Manage <span className="text-faint">your money.</span>
  </>,
  <>
    Plan <span className="text-faint">your tax.</span>
  </>,
  <>
    Learn <span className="text-faint">what to fix.</span>
  </>,
]

const facts = ["No sign-up", "Fictional data", "Runs in your browser"]

const d = (ms: number) => ({ "--d": `${ms}ms` }) as CSSProperties

/**
 * The first screen: the noise of every fictional transaction across the viewport, the
 * type set bottom-left like a poster. The type block is cut out of the field, and the
 * upper right is where "hold to sort" builds its columns.
 */
export function Hero() {
  const head = useRef<HTMLDivElement>(null)
  const body = useRef<HTMLDivElement>(null)
  const rail = useRef<HTMLDivElement>(null)
  const holdStage = useRef<HTMLDivElement>(null)
  useFieldExclusion(head)
  useFieldExclusion(body)
  useFieldExclusion(rail)
  useFieldHoldStage(holdStage)

  return (
    <section aria-labelledby="hero-title" data-boot-reveal="" className="relative flex min-h-svh flex-col">
      <div className="relative mx-auto flex w-full max-w-[1440px] flex-1 flex-col justify-end px-page pt-20 pb-5 sm:pt-28 sm:pb-8 lg:pb-9">
        <div ref={head} className="w-fit max-w-full">
          <div data-animate="" className="reveal" style={d(0)}>
            <AwardPlate />
          </div>
          <h1
            id="hero-title"
            data-animate=""
            className={cn(
              styles.title,
              "t-display-1 mt-5 text-[calc((100vw-2.5rem)/9.1)] sm:mt-6 sm:text-[min(calc((100vw-4rem)/9.1),6rem)] lg:mt-7 lg:text-[min(6.4vw,6.125rem)]",
            )}
            style={d(60)}
          >
            {lines.map((line, i) => (
              <span key={i} className="rl-line">
                <span className="rl-inner" style={{ "--i": i } as CSSProperties}>
                  {line}
                </span>
                {i < lines.length - 1 && " "}
              </span>
            ))}
          </h1>
        </div>

        <div className="mt-6 grid grid-cols-4 gap-x-4 sm:mt-8 sm:grid-cols-8 sm:gap-x-6 lg:mt-9 lg:grid-cols-12">
          <div ref={body} className="col-span-full sm:col-span-6 lg:col-span-6">
            <p data-animate="" className="t-lead reveal max-w-[40rem] text-muted-foreground" style={d(220)}>
              Cashlytics sorts income and expenses, estimates your tax as you earn and points to the weak spots in your
              money, each with a two-minute lesson. Designed for freelancers, people in their first job and small business
              owners.
            </p>
            <div data-animate="" className="reveal mt-6 flex flex-wrap items-center gap-x-7 gap-y-1 sm:mt-8" style={d(300)}>
              <ButtonLink href="/demo" size="lg">
                Try the live demo
              </ButtonLink>
              <DashLink href="/services">See the services</DashLink>
            </div>
            <ul data-animate="" aria-label="About the demo" className="reveal mt-5 flex flex-wrap gap-2 sm:mt-6" style={d(380)}>
              {facts.map((fact) => (
                <li key={fact}>
                  <Tag>{fact}</Tag>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* where hold-to-sort builds its columns: a window of noise under the type on phones, the free upper right on desktop */}
        <div
          ref={holdStage}
          aria-hidden="true"
          className={cn(
            styles.stage,
            "pointer-events-none mt-6 h-[30svh] w-full sm:h-[20svh] lg:absolute lg:top-[16svh] lg:right-12 lg:mt-0 lg:h-[54svh] lg:w-[calc((100%-22.5rem)/3+4.5rem)]",
          )}
        />

        {/* the caption rail: kept clear of the field so the mono caption reads at full contrast */}
        <div ref={rail} className="mt-4 flex flex-wrap items-end justify-between gap-x-8 gap-y-4 sm:mt-6 lg:mt-12">
          <ScrollCue className="hidden pb-3.5 sm:flex" />
          <div
            data-animate=""
            className="reveal flex w-full flex-col items-start gap-x-5 gap-y-3 sm:w-auto sm:flex-row-reverse sm:items-center"
            style={d(460)}
          >
            <HoldToSort />
            {/* the story's caption announces the figures; this one is for the eye */}
            <div aria-hidden="true" className="min-w-0 sm:max-w-[24rem]">
              <FieldCaption className="sm:text-right" />
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
