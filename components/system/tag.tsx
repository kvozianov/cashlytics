import type { ReactNode } from "react"
import { cn } from "@/lib/utils"

export type TagTone = "neutral" | "brand" | "success" | "warning" | "destructive"

type TagProps = {
  children: ReactNode
  tone?: TagTone
  /** solid ink instead of an outline (the award pill) */
  solid?: boolean
  size?: "sm" | "md"
  className?: string
}

const toneClass: Record<TagTone, string> = {
  neutral: "text-foreground",
  brand: "text-brand",
  success: "text-success",
  warning: "text-warning",
  destructive: "text-destructive",
}

const sizeClass = {
  sm: "h-5 px-2 text-[10px]",
  md: "h-6 px-2.5",
}

/**
 * Mono outline pill: honesty tags (PLANNED, FICTIONAL DATA, ILLUSTRATIVE,
 * CONCEPT PROTOTYPE) and statuses.
 */
export function Tag({ children, tone = "neutral", solid = false, size = "md", className }: TagProps) {
  return (
    <span
      className={cn(
        "t-label inline-flex shrink-0 items-center rounded-full border leading-none whitespace-nowrap select-none",
        sizeClass[size],
        solid ? "border-foreground bg-foreground text-background" : ["border-current/35", toneClass[tone]],
        className,
      )}
    >
      {children}
    </span>
  )
}
