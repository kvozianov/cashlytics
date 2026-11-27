import type { CSSProperties } from "react"
import { Tag } from "@/components/system"

export type RoadmapStep = { step: number; title: string; detail: string }

const DASHES = 5

/**
 * The roadmap as a line of dashes: the stage the project is at is one solid
 * rule, every planned step after it a broken one. Each stop draws in turn.
 */
export function RoadmapTimeline({ steps }: { steps: RoadmapStep[] }) {
  const stops = [
    { key: "now", label: "Now", title: "Clickable prototype", detail: "This site and an in-browser demo on fictional data.", now: true },
    ...steps.map((s) => ({ key: String(s.step), label: `Step ${s.step}`, title: s.title, detail: s.detail, now: false })),
  ]

  return (
    <ol className="grid grid-cols-1 gap-y-12 sm:grid-cols-2 sm:gap-x-6 lg:grid-cols-6">
      {stops.map((stop, i) => (
        <li key={stop.key} data-animate="" style={{ "--d": `${i * 140}ms` } as CSSProperties}>
          <div aria-hidden="true" className="flex h-[2px] gap-1.5">
            {stop.now ? (
              <span className="rule-draw h-full flex-1 bg-foreground" />
            ) : (
              Array.from({ length: DASHES }, (_, k) => (
                <span
                  key={k}
                  className="rule-draw h-full flex-1 bg-faint"
                  style={{ "--d": `${i * 140 + k * 50}ms` } as CSSProperties}
                />
              ))
            )}
          </div>
          <p className="reveal mt-5 flex min-h-5 items-center justify-between gap-3">
            <span className="t-label text-muted-foreground">{stop.label}</span>
            {stop.now ? (
              <span className="t-label text-brand">You are here</span>
            ) : (
              <Tag size="sm" className="text-muted-foreground">
                Planned
              </Tag>
            )}
          </p>
          <h3 className="reveal mt-4 text-[1.375rem] leading-[1.15] font-medium tracking-[-0.02em]">
            {stop.title}
          </h3>
          <p className="reveal t-small mt-2 max-w-[30ch] text-muted-foreground">
            {stop.now ? stop.detail : `${stop.detail} Not started.`}
          </p>
        </li>
      ))}
    </ol>
  )
}
