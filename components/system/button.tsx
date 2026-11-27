import type { AnchorHTMLAttributes, ReactNode } from "react"
import Link from "next/link"
import { cn } from "@/lib/utils"
import { ArrowUpRight } from "./arrow"

export type PillVariant = "primary" | "secondary"
export type PillSize = "sm" | "md" | "lg"

const base =
  "group relative inline-flex shrink-0 items-center justify-center rounded-full font-medium tracking-[-0.01em] whitespace-nowrap select-none transition-[background-color,color,border-color,scale] duration-200 ease-out active:scale-[0.97] disabled:pointer-events-none disabled:opacity-50 aria-disabled:pointer-events-none aria-disabled:opacity-50"

const variants: Record<PillVariant, string> = {
  // Ink pill; turns stamp blue under the pointer.
  primary: "bg-primary text-primary-foreground hover:bg-brand hover:text-brand-foreground",
  secondary: "border border-foreground/25 text-foreground hover:border-foreground",
}

const sizes: Record<PillSize, string> = {
  sm: "h-9 gap-1.5 px-4 text-[14px]",
  md: "h-11 gap-2 px-5 text-[15px]",
  lg: "h-14 gap-2.5 px-7 text-[16px]",
}

/** Class recipe for pill buttons, for a <button> or any link. */
export function pillButton({
  variant = "primary",
  size = "md",
  className,
}: { variant?: PillVariant; size?: PillSize; className?: string } = {}) {
  return cn(base, variants[variant], sizes[size], className)
}

type ButtonLinkProps = Omit<AnchorHTMLAttributes<HTMLAnchorElement>, "href"> & {
  href: string
  children: ReactNode
  variant?: PillVariant
  size?: PillSize
  /** show ↗ after the label; on by default for primary */
  arrow?: boolean
}

/** A pill link. External URLs open in a new tab and say so to screen readers. */
export function ButtonLink({ href, children, variant = "primary", size = "md", arrow, className, ...rest }: ButtonLinkProps) {
  const showArrow = arrow ?? variant === "primary"
  const external = /^https?:\/\//.test(href)
  const cls = pillButton({ variant, size, className })
  const inner = (
    <>
      {children}
      {showArrow && <ArrowUpRight />}
      {external && <span className="sr-only">(opens in a new tab)</span>}
    </>
  )
  if (external) {
    return (
      <a href={href} target="_blank" rel="noreferrer" className={cls} {...rest}>
        {inner}
      </a>
    )
  }
  return (
    <Link href={href} className={cls} {...rest}>
      {inner}
    </Link>
  )
}
