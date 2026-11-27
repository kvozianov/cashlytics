import type { CSSProperties, ElementType, ReactNode } from "react"
import { cn } from "@/lib/utils"
import { Eyebrow } from "./eyebrow"
import { Rule } from "./rule"

type SectionHeadingProps = {
  /** id for the heading, to label the section with aria-labelledby */
  id?: string
  /** section number in the eyebrow */
  index?: number | string
  /** eyebrow label, e.g. "Manage" */
  eyebrow: ReactNode
  /** mono note at the right end of the eyebrow row */
  note?: ReactNode
  /** the working words, in ink */
  title: ReactNode
  /** the rest of the headline, in --faint (large type only) */
  titleFaint?: ReactNode
  lead?: ReactNode
  /** heading level, h2 by default */
  as?: ElementType
  /** full-width hairline above the eyebrow row (default) */
  rule?: boolean
  className?: string
  children?: ReactNode
}

/**
 * Opens a section: hairline, eyebrow row, display-2 headline, optional lead.
 * Left-aligned on the 12-column grid. Plays once when it scrolls into view.
 */
export function SectionHeading({
  id,
  index,
  eyebrow,
  note,
  title,
  titleFaint,
  lead,
  as: Heading = "h2",
  rule = true,
  className,
  children,
}: SectionHeadingProps) {
  return (
    <div data-animate="" className={cn("grid grid-cols-4 gap-x-4 sm:grid-cols-8 sm:gap-x-6 lg:grid-cols-12", className)}>
      {rule && <Rule draw className="col-span-full" />}
      <div className="col-span-full flex items-baseline justify-between gap-6 pt-5">
        <Eyebrow index={index}>
          {eyebrow}
        </Eyebrow>
        {note && (
          <p className="t-label reveal text-right text-muted-foreground" style={{ "--d": "120ms" } as CSSProperties}>
            {note}
          </p>
        )}
      </div>
      <Heading
        id={id}
        className="t-display-2 reveal col-span-full mt-10 sm:mt-14 lg:col-span-10 lg:mt-20"
        style={{ "--d": "80ms" } as CSSProperties}
      >
        {title}
        {titleFaint && (
          <>
            {" "}
            <span className="text-faint">{titleFaint}</span>
          </>
        )}
      </Heading>
      {lead && (
        <p
          className="t-lead reveal col-span-full mt-6 text-muted-foreground sm:col-span-6 lg:col-span-5 lg:mt-8"
          style={{ "--d": "180ms" } as CSSProperties}
        >
          {lead}
        </p>
      )}
      {children}
    </div>
  )
}
