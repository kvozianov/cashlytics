import type { ElementType, ReactNode } from "react"
import { cn } from "@/lib/utils"
import { animAttrs, type AnimProps } from "./anim"

type EyebrowProps = AnimProps & {
  children: ReactNode
  /** section number, shown as 01, 02… */
  index?: number | string
  as?: ElementType
  className?: string
}

/** `── 02  Manage`: a dash, an optional number and a mono label. The dash draws itself. */
export function Eyebrow({ children, index, as: Tag = "p", className, ...anim }: EyebrowProps) {
  const number = typeof index === "number" ? String(index).padStart(2, "0") : index
  return (
    <Tag {...animAttrs(anim)} className={cn("t-label flex items-center gap-3 text-muted-foreground", className)}>
      <span aria-hidden="true" className="rule-draw h-[2px] w-7 shrink-0 bg-foreground" />
      {number !== undefined && <span className="reveal text-foreground">{number}</span>}
      <span className="reveal">{children}</span>
    </Tag>
  )
}
