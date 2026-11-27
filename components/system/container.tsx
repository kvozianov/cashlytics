import type { ElementType, ReactNode } from "react"
import { cn } from "@/lib/utils"

type BoxProps = {
  children?: ReactNode
  as?: ElementType
  className?: string
  id?: string
}

/** The page column: 1440 px wide at most, 20 / 32 / 48 px margins. */
export function Container({ children, as: Tag = "div", className, id }: BoxProps) {
  return (
    <Tag id={id} className={cn("mx-auto w-full max-w-[1440px] px-page", className)}>
      {children}
    </Tag>
  )
}

/**
 * 4 columns on phones, 8 from 640 px, 12 from 1024 px. Gutter 16 px on
 * phones, 24 px above. Place children with `Col` or plain col-span classes.
 */
export function Grid({ children, as: Tag = "div", className, id }: BoxProps) {
  return (
    <Tag id={id} className={cn("grid grid-cols-4 gap-x-4 sm:grid-cols-8 sm:gap-x-6 lg:grid-cols-12", className)}>
      {children}
    </Tag>
  )
}

type Twelve = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12
type Eight = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8

// Written out in full so Tailwind can see every class.
const lgSpan: Record<Twelve, string> = {
  1: "lg:col-span-1", 2: "lg:col-span-2", 3: "lg:col-span-3", 4: "lg:col-span-4",
  5: "lg:col-span-5", 6: "lg:col-span-6", 7: "lg:col-span-7", 8: "lg:col-span-8",
  9: "lg:col-span-9", 10: "lg:col-span-10", 11: "lg:col-span-11", 12: "lg:col-span-12",
}
const lgStart: Record<Twelve, string> = {
  1: "lg:col-start-1", 2: "lg:col-start-2", 3: "lg:col-start-3", 4: "lg:col-start-4",
  5: "lg:col-start-5", 6: "lg:col-start-6", 7: "lg:col-start-7", 8: "lg:col-start-8",
  9: "lg:col-start-9", 10: "lg:col-start-10", 11: "lg:col-start-11", 12: "lg:col-start-12",
}
const smSpan: Record<Eight, string> = {
  1: "sm:col-span-1", 2: "sm:col-span-2", 3: "sm:col-span-3", 4: "sm:col-span-4",
  5: "sm:col-span-5", 6: "sm:col-span-6", 7: "sm:col-span-7", 8: "sm:col-span-8",
}
const smStart: Record<Eight, string> = {
  1: "sm:col-start-1", 2: "sm:col-start-2", 3: "sm:col-start-3", 4: "sm:col-start-4",
  5: "sm:col-start-5", 6: "sm:col-start-6", 7: "sm:col-start-7", 8: "sm:col-start-8",
}

type ColProps = BoxProps & {
  /** columns of 12, from 1024 px */
  span?: Twelve
  start?: Twelve
  /** columns of 8, from 640 px */
  smSpan?: Eight
  smStart?: Eight
}

/** A grid cell. Full width on phones; `smSpan` / `span` set the 8- and 12-column widths. */
export function Col({ children, as: Tag = "div", className, id, span, start, smSpan: sm, smStart: smS }: ColProps) {
  return (
    <Tag
      id={id}
      className={cn(
        "col-span-full",
        sm && smSpan[sm],
        smS && smStart[smS],
        span && lgSpan[span],
        start && lgStart[start],
        className,
      )}
    >
      {children}
    </Tag>
  )
}
