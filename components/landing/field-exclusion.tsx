"use client"

import { useRef, type ElementType, type ReactNode } from "react"
import { useFieldExclusion } from "@/components/field"

type FieldExclusionProps = {
  children: ReactNode
  as?: ElementType
  className?: string
}

/** A block of text the drifting field flows around, so nothing drifts under the words. */
export function FieldExclusion({ children, as: Tag = "div", className }: FieldExclusionProps) {
  const ref = useRef<HTMLElement>(null)
  useFieldExclusion(ref)
  return (
    <Tag ref={ref} className={className}>
      {children}
    </Tag>
  )
}
