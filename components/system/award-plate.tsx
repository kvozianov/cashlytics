import Link from "next/link"
import { cn } from "@/lib/utils"

export const AWARD_LINE = "1st place · TeenMBA final 2026 · De Montfort University Kazakhstan"

/**
 * The award, first in the hero's reading order: an ink pill and the line in
 * ink. Wraps between its two phrases on narrow screens. Links to /about.
 */
export function AwardPlate({ className }: { className?: string }) {
  return (
    <Link
      href="/about"
      aria-label={`${AWARD_LINE}. About the project`}
      className={cn("group inline-block max-w-full rounded-[2px] text-[15px] leading-[1.6] text-foreground sm:text-base", className)}
    >
      <span className="t-label mr-2.5 inline-flex h-6 translate-y-[-1px] items-center rounded-full bg-foreground px-2.5 align-middle leading-none text-background transition-colors duration-200 group-hover:bg-brand group-hover:text-brand-foreground">
        1st place
      </span>
      <span className="decoration-current/40 underline-offset-[0.22em] group-hover:underline">
        <span className="whitespace-nowrap">TeenMBA final 2026 ·</span>{" "}
        <span className="whitespace-nowrap">De Montfort University Kazakhstan</span>
      </span>
    </Link>
  )
}
