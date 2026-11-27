import { cn } from "@/lib/utils"
import { animAttrs, type AnimProps } from "./anim"

type RuleProps = AnimProps & {
  /** ink instead of the 12 % hairline */
  strong?: boolean
  /** draws itself left to right when it scrolls into view */
  draw?: boolean
  className?: string
}

/** A 1 px full-width hairline. Decorative; use <hr> yourself when it separates content. */
export function Rule({ strong = false, draw = false, className, ...anim }: RuleProps) {
  return (
    <div
      aria-hidden="true"
      {...(draw ? animAttrs(anim) : {})}
      className={cn("h-px w-full", strong ? "bg-border-strong" : "bg-border", draw && "rule-draw", className)}
    />
  )
}
