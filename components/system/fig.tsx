import type { ReactNode } from "react"
import { cn } from "@/lib/utils"

type FigProps = {
  children: ReactNode
  /** figure number */
  n: number | string
  /** what the figure shows, e.g. "Sorted by category · 893 rows" */
  caption: ReactNode
  /** right-hand note in the caption line, e.g. "Seed 2026-11-27" */
  note?: ReactNode
  /** draw the 4 px hairline frame around the content (default) */
  frame?: boolean
  className?: string
  frameClassName?: string
}

/** A figure plate with a technical caption: `FIG. 2 — SORTED BY CATEGORY`. */
export function Fig({ children, n, caption, note, frame = true, className, frameClassName }: FigProps) {
  return (
    <figure className={cn("min-w-0", className)}>
      <div className={cn(frame && "overflow-hidden rounded-md border border-border bg-card", frameClassName)}>{children}</div>
      <figcaption className="t-label mt-3 flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1 text-muted-foreground">
        <span>
          <span className="text-foreground">Fig. {n}</span> — {caption}
        </span>
        {note && <span>{note}</span>}
      </figcaption>
    </figure>
  )
}
