import type { ElementType, ReactNode } from "react"
import { cn } from "@/lib/utils"
import { animAttrs, type AnimProps } from "./anim"

type LedgerRowProps = AnimProps & {
  label: ReactNode
  value: ReactNode
  /** small line under the label */
  hint?: ReactNode
  /** mono note between label and value, e.g. "Monthly" or "Planned" */
  note?: ReactNode
  tone?: "default" | "positive" | "negative" | "muted" | "signal"
  /** a total line: ink rule above, heavier figure */
  total?: boolean
  as?: ElementType
  className?: string
  valueClassName?: string
}

const toneClass = {
  default: "text-foreground",
  positive: "text-success",
  negative: "text-foreground",
  muted: "text-muted-foreground",
  signal: "text-destructive",
}

/** A key/value row on a hairline: label left, tabular figure right. */
export function LedgerRow({
  label,
  value,
  hint,
  note,
  tone = "default",
  total = false,
  as: Tag = "div",
  className,
  valueClassName,
  ...anim
}: LedgerRowProps) {
  return (
    <Tag
      {...animAttrs(anim)}
      className={cn(
        "reveal flex items-baseline gap-4 py-3",
        total ? "-mt-px border-t border-border-strong font-medium" : "border-b border-border",
        className,
      )}
    >
      <span className="min-w-0 flex-1">
        <span className="block">{label}</span>
        {hint && <span className="mt-0.5 block text-[0.875em] text-muted-foreground">{hint}</span>}
      </span>
      {note && <span className="t-label shrink-0 text-muted-foreground">{note}</span>}
      <span className={cn("shrink-0 text-right tabular-nums", toneClass[tone], valueClassName)}>{value}</span>
    </Tag>
  )
}
