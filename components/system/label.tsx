import type { ElementType, ReactNode } from "react"
import { cn } from "@/lib/utils"

type LabelProps = {
  children: ReactNode
  as?: ElementType
  tone?: "muted" | "default" | "brand"
  className?: string
}

const toneClass = {
  muted: "text-muted-foreground",
  default: "text-foreground",
  brand: "text-brand",
}

/** Mono uppercase label, 11 px. For captions, keys and metadata, never for sentences. */
export function Label({ children, as: Tag = "span", tone = "muted", className }: LabelProps) {
  return <Tag className={cn("t-label", toneClass[tone], className)}>{children}</Tag>
}
