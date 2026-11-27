import type { AnchorHTMLAttributes, ReactNode } from "react"
import Link from "next/link"
import { cn } from "@/lib/utils"

type DashLinkProps = Omit<AnchorHTMLAttributes<HTMLAnchorElement>, "href"> & {
  href: string
  children: ReactNode
}

/**
 * Secondary text link. Its leading dash grows from 16 to 32 px on hover and
 * focus while the words make room; only transforms move.
 */
export function DashLink({ href, children, className, ...rest }: DashLinkProps) {
  const external = /^https?:\/\//.test(href)
  const cls = cn(
    "group inline-flex min-h-11 items-center font-medium tracking-[-0.01em] text-foreground transition-colors duration-200 hover:text-brand focus-visible:text-brand",
    className,
  )
  const inner = (
    <>
      <span
        aria-hidden="true"
        className="h-[2px] w-8 shrink-0 origin-left scale-x-50 bg-current transition-transform duration-250 ease-out group-hover:scale-x-100 group-focus-visible:scale-x-100"
      />
      <span className="ml-3 -translate-x-4 transition-transform duration-250 ease-out group-hover:translate-x-0 group-focus-visible:translate-x-0">
        {children}
        {external && <span className="sr-only"> (opens in a new tab)</span>}
      </span>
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
