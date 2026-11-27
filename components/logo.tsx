import Link from "next/link"
import { cn } from "@/lib/utils"

type LogoProps = {
  className?: string
  /** Where the logo links to. Pass `null` to render it without a link. */
  href?: string | null
  /** Show only the mark (the name stays available to screen readers). */
  markOnly?: boolean
  markClassName?: string
}

/**
 * Geometry of the mark on a 32-unit square: three dashes, square ends,
 * left-aligned, each longer than the one above. Units are even so the mark
 * lands on whole pixels at 16 px. Shared with the icons and the share image.
 */
export const MARK_DASHES = [
  { x: 2, y: 6, w: 12, h: 4 },
  { x: 2, y: 14, w: 20, h: 4 },
  { x: 2, y: 22, w: 28, h: 4 },
] as const

/** The three-dash mark. Follows the text colour. */
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 32 32"
      fill="currentColor"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      focusable="false"
      shapeRendering="crispEdges"
      className={cn("h-8 w-8 shrink-0 text-foreground", className)}
    >
      {MARK_DASHES.map((d) => (
        <rect key={d.y} x={d.x} y={d.y} width={d.w} height={d.h} />
      ))}
    </svg>
  )
}

export function Logo({ className, href = "/", markOnly = false, markClassName }: LogoProps) {
  const content = (
    <>
      <LogoMark className={cn("h-7 w-7", markClassName)} />
      {markOnly ? (
        <span className="sr-only">Cashlytics</span>
      ) : (
        <span className="text-[1.3125rem] leading-none font-semibold tracking-[-0.035em] text-foreground">
          Cashlytics
        </span>
      )}
    </>
  )

  if (href === null) {
    return <span className={cn("inline-flex items-center gap-1.5", className)}>{content}</span>
  }

  return (
    <Link href={href} className={cn("inline-flex items-center gap-1.5 rounded-[2px]", className)}>
      {content}
    </Link>
  )
}
