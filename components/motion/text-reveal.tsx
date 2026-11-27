import { Fragment, type CSSProperties, type ElementType } from "react"
import { cn } from "@/lib/utils"

type TextRevealProps = {
  text: string
  as?: ElementType
  id?: string
  className?: string
  /** ms before the first word moves */
  delay?: number
  /** ms between words */
  stagger?: number
}

/**
 * Text whose words rise out of their own masks, one after another, when it
 * scrolls into view. Pure CSS on the shared reveal state; the full sentence
 * is in the markup, so it reads the same without JavaScript or motion.
 * For hand-broken headlines use RevealLines.
 */
export function TextReveal({ text, as: Tag = "p", id, className, delay = 0, stagger = 28 }: TextRevealProps) {
  const words = text.split(/\s+/).filter(Boolean)
  return (
    <Tag
      id={id}
      data-animate=""
      className={cn(className)}
      style={{ "--d": `${delay}ms`, "--stagger": `${stagger}ms` } as CSSProperties}
    >
      {words.map((word, i) => (
        <Fragment key={i}>
          <span className="tr-word">
            <span className="tr-inner" style={{ "--i": i } as CSSProperties}>
              {word}
            </span>
          </span>
          {i < words.length - 1 && " "}
        </Fragment>
      ))}
    </Tag>
  )
}
