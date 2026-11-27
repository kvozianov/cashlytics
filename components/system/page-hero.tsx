import type { CSSProperties, ReactNode } from "react"
import { cn } from "@/lib/utils"
import { Container } from "./container"
import { Eyebrow } from "./eyebrow"
import { Tag } from "./tag"

type PageHeroProps = {
  /** id for the h1; the section is labelled by it */
  id: string
  eyebrow: ReactNode
  index?: number | string
  /** mono note at the right end of the eyebrow row */
  note?: ReactNode
  /**
   * The headline. Pass an array to set it line by line: each line rises out
   * of its own mask. Wrap words in `<span className="text-faint">` for two tones.
   */
  title: ReactNode | ReactNode[]
  lead?: ReactNode
  /** honesty tags under the lead, e.g. ["Planned", "Illustrative"] */
  tags?: ReactNode[]
  /** right-hand slot, usually a <Fig> */
  figure?: ReactNode
  /** actions under the lead (ButtonLink, DashLink) */
  children?: ReactNode
  className?: string
}

const d = (ms: number) => ({ "--d": `${ms}ms` }) as CSSProperties

/**
 * The top of /services, /pricing and /about: eyebrow row, display headline,
 * lead and actions on the left, a figure on the right. Plays on first paint.
 */
export function PageHero({ id, eyebrow, index, note, title, lead, tags, figure, children, className }: PageHeroProps) {
  const lines = Array.isArray(title) ? title : null
  return (
    <section aria-labelledby={id} data-boot-reveal="" className={cn("pt-32 pb-16 sm:pt-40 sm:pb-24 lg:pt-44", className)}>
      <Container>
        <div className="flex items-baseline justify-between gap-6">
          <Eyebrow index={index}>{eyebrow}</Eyebrow>
          {note && (
            <p data-animate="" className="t-label reveal text-right text-muted-foreground" style={d(120)}>
              {note}
            </p>
          )}
        </div>

        {lines ? (
          <h1 id={id} data-animate="" className="t-display-1 mt-8 max-w-[14ch] sm:mt-12" style={d(60)}>
            {lines.map((line, i) => (
              <span key={i} className="rl-line">
                <span className="rl-inner" style={{ "--i": i } as CSSProperties}>
                  {line}
                </span>
                {i < lines.length - 1 && " "}
              </span>
            ))}
          </h1>
        ) : (
          <h1 id={id} data-animate="" className="t-display-1 reveal mt-8 max-w-[14ch] sm:mt-12" style={d(60)}>
            {title}
          </h1>
        )}

        <div className="mt-10 grid grid-cols-4 gap-x-4 gap-y-14 sm:mt-14 sm:grid-cols-8 sm:gap-x-6 lg:mt-16 lg:grid-cols-12">
          <div data-animate="" className="reveal col-span-full sm:col-span-6 lg:col-span-5" style={d(260)}>
            {lead && <p className="t-lead text-muted-foreground">{lead}</p>}
            {tags && tags.length > 0 && (
              <ul className="mt-6 flex flex-wrap gap-2">
                {tags.map((tag, i) => (
                  <li key={i}>
                    <Tag>{tag}</Tag>
                  </li>
                ))}
              </ul>
            )}
            {children && <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-3">{children}</div>}
          </div>
          {figure && (
            <div data-animate="" className="reveal col-span-full sm:col-span-8 lg:col-span-6 lg:col-start-7" style={d(380)}>
              {figure}
            </div>
          )}
        </div>
      </Container>
    </section>
  )
}
