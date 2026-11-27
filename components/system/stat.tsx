import type { ElementType, ReactNode } from "react"
import { cn } from "@/lib/utils"

type StatProps = {
  label: ReactNode
  value: ReactNode
  note?: ReactNode
  size?: "md" | "lg" | "xl"
  /** hairline above the label (default) */
  rule?: boolean
  /** colour of the figure */
  tone?: "default" | "brand"
  as?: ElementType
  className?: string
}

const sizeClass = {
  md: "text-[2.5rem]",
  lg: "text-[clamp(3rem,5vw,4.5rem)]",
  xl: "text-[clamp(3.5rem,8vw,7rem)] tracking-[-0.045em]",
}

/** A figure with its label: mono label, big sans tabular figure, optional note. */
export function Stat({ label, value, note, size = "lg", rule = true, tone = "default", as: Tag = "div", className }: StatProps) {
  return (
    <Tag className={cn(rule && "border-t border-border pt-4", className)}>
      <p className="t-label text-muted-foreground">{label}</p>
      <p className={cn("t-figure mt-5", sizeClass[size], tone === "brand" && "text-brand")}>{value}</p>
      {note && <p className="t-small mt-3 max-w-[32ch] text-muted-foreground">{note}</p>}
    </Tag>
  )
}
