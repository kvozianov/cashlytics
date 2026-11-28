"use client"

import { useRef, type ReactNode } from "react"
import { FieldCaption, useField, useFieldExclusion } from "@/components/field"
import type { LandingFacts } from "@/components/landing/facts"
import { Figure } from "@/components/motion/figure"
import { DashLink, Eyebrow, Tag } from "@/components/system"
import { formatDate } from "@/lib/demo/format"
import { cn } from "@/lib/utils"
import styles from "./story.module.css"

type Live = { rows: number; score: number; date: string }

type Chapter = {
  name: string
  title: (live: Live) => ReactNode
  body: (live: Live) => ReactNode
  extra?: ReactNode
  link?: { href: string; label: string }
}

const chapters: Chapter[] = [
  {
    name: "The statement",
    title: (live) => (
      <>
        It starts as <Figure value={live.rows} duration={1400} /> lines of bank statement.
      </>
    ),
    body: () =>
      "Money sits in statements, spreadsheets and receipts, with no single picture of where things stand. Sorting it by hand is the first habit people drop.",
  },
  {
    name: "Manage",
    title: () => "Every transaction in one place, sorted for you.",
    body: () =>
      "A rule-based categoriser files each row and shows why. When it is unsure, the row waits in a review queue instead of being guessed. Correct it once and it becomes your rule.",
    extra: (
      <p className="mt-6 border-y border-border py-3 font-mono text-[12px] leading-relaxed tracking-[0.02em] text-foreground">
        SQ *BLUE BOTTLE 0423 <span className="text-muted-foreground">→</span> Eating out &amp; coffee{" "}
        <span className="text-muted-foreground">· matched “blue bottle”</span>
      </p>
    ),
    link: { href: "/demo/transactions", label: "Open transactions" },
  },
  {
    name: "Plan",
    title: () => "Budgets, goals and the tax you will owe, kept up to date.",
    body: () =>
      "Monthly budgets per category, savings goals with a pace, and a tax estimate that moves every time money comes in. Everything reads the same transactions, so nothing is typed twice.",
    extra: (
      <p className="t-small mt-6 flex items-center gap-3 text-muted-foreground">
        <Tag size="sm">Illustrative</Tag>
        Tax figures follow no country’s law.
      </p>
    ),
    link: { href: "/demo/tax", label: "Open the tax estimate" },
  },
  {
    name: "Learn",
    title: () => "Short lessons that use your own numbers.",
    body: (live) => (
      <>
        Two-minute lessons on emergency funds, tax set-asides, subscriptions and cash flow. Each ends with a sentence about
        your situation and links to the screen where you can act. The dial is Maya’s health score today,{" "}
        <span className="text-foreground tabular-nums">{live.score} of 100</span>, with the weak points the engine found
        pulled out of the ring.
      </>
    ),
    link: { href: "/demo/learn", label: "Open the lessons" },
  },
]

const notes = [
  (date: string) => `Fig. 1 · Maya Chen’s statement · fictional data, generated ${date}`,
  (date: string) => `Fig. 2 · Maya Chen · fictional data, generated ${date}`,
  () => "Fig. 3 · Maya Chen, this year so far · fictional data",
  (date: string) => `Fig. 4 · Maya Chen’s health score · fictional data, generated ${date}`,
]

/**
 * Four chapters beside one sticky stage. The field sorts the same rows into each
 * chapter's figure as its text reaches the reading position; the scroll reader in
 * `LandingField` drives it.
 */
export function Story({ facts }: { facts: LandingFacts }) {
  const { stats, step } = useField()
  const live: Live = {
    rows: stats?.rows.foreground ?? facts.rows,
    score: stats?.health.score ?? facts.score,
    date: stats?.date ?? facts.date,
  }
  const date = formatDate(live.date, { year: true })
  const current = Math.min(4, Math.max(1, step))

  return (
    <section data-landing="story" aria-label="How Cashlytics works" className="relative overflow-clip">
      <div className="mx-auto w-full max-w-[1440px] px-page">
        <div className="grid grid-cols-4 gap-x-4 sm:grid-cols-8 sm:gap-x-6 lg:grid-cols-12">
          {/* the stage: right seven columns on desktop, the top half of the screen on phones */}
          <div className="sticky top-0 z-0 col-span-full h-[48svh] lg:col-span-7 lg:col-start-6 lg:row-span-4 lg:row-start-1 lg:h-svh lg:self-start">
            {/* desktop: clear of the header with room for the dial's labels above the ring */}
            <div data-field-stage="story" className="absolute inset-x-0 top-[3.75rem] bottom-16 sm:top-[5.5rem] lg:top-[max(8.5rem,17svh)] lg:bottom-[13svh]" />
            <div className="absolute inset-x-0 bottom-2.5 lg:bottom-[7svh]">
              <FieldCaption />
            </div>
            {/* phones: a hairline under the stage and paper behind the text */}
            <div aria-hidden="true" className="absolute top-full -right-5 -left-5 h-[60svh] border-t border-border bg-background sm:-right-8 sm:-left-8 lg:hidden" />
          </div>

          {/* chapter index, beside the text */}
          <ol aria-hidden="true" className="t-label sticky top-0 hidden h-svh flex-col justify-center gap-3 self-start xl:col-start-1 xl:row-span-4 xl:row-start-1 xl:flex">
            {chapters.map((c, i) => (
              <li key={c.name} className={cn("flex items-center gap-2.5 transition-colors duration-300", current === i + 1 ? "text-foreground" : "text-muted-foreground")}>
                <span
                  className={cn(
                    "h-[2px] w-5 origin-left bg-foreground transition-transform duration-500 ease-out",
                    current === i + 1 ? "scale-x-100" : "scale-x-0",
                  )}
                />
                {String(i + 1).padStart(2, "0")}
              </li>
            ))}
          </ol>

          {chapters.map((c, i) => (
            <ChapterText key={c.name} index={i} chapter={c} live={live} note={notes[i](date)} />
          ))}
        </div>
      </div>
    </section>
  )
}

const rowStart = ["lg:row-start-1", "lg:row-start-2", "lg:row-start-3", "lg:row-start-4"]

function ChapterText({ index, chapter, live, note }: { index: number; chapter: Chapter; live: Live; note: string }) {
  const ref = useRef<HTMLDivElement>(null)
  useFieldExclusion(ref)

  return (
    <article
      aria-labelledby={`chapter-${index + 1}`}
      data-chapter=""
      data-first={index === 0 ? "" : undefined}
      className={cn(
        styles.chapter,
        "relative z-[1] col-span-full pb-[16svh] sm:col-span-7 lg:col-span-5 lg:col-start-1 xl:col-span-4 xl:col-start-2",
        index === 0 && "max-lg:pt-7",
        rowStart[index],
      )}
    >
      <div className={styles.stick}>
        {/* opacity and transform are scrubbed from scroll on desktop; a focused link always shows */}
        <div ref={ref} data-chapter-text="" className="max-w-[34rem] lg:focus-within:opacity-100! lg:focus-within:transform-none!">
          <Eyebrow index={index + 1}>{chapter.name}</Eyebrow>
          <h2 id={`chapter-${index + 1}`} className="mt-6 text-[clamp(2rem,3.4vw,3.375rem)] leading-[1.02] font-medium tracking-[-0.032em] text-balance sm:mt-8">
            {chapter.title(live)}
          </h2>
          <p className="t-body mt-5 text-muted-foreground sm:mt-6">{chapter.body(live)}</p>
          {chapter.extra}
          <p className="t-label mt-6 text-muted-foreground">{note}</p>
          {chapter.link && (
            <DashLink href={chapter.link.href} className="mt-3">
              {chapter.link.label}
            </DashLink>
          )}
        </div>
      </div>
      {/* desktop: the stretch of scroll the text and its figure hold for */}
      <div aria-hidden="true" className={styles.hold} />
    </article>
  )
}
