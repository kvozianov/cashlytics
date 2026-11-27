import { cn } from "@/lib/utils"

/**
 * The ↗ of external and "go" links, drawn so it sits on the same stroke as
 * the type. Nudges up and right when a parent `group` is hovered.
 */
export function ArrowUpRight({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 12 12"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.5}
      strokeLinecap="square"
      aria-hidden="true"
      focusable="false"
      className={cn(
        "size-[0.7em] shrink-0 transition-transform duration-200 ease-out group-hover:translate-x-[1.5px] group-hover:-translate-y-[1.5px] group-focus-visible:translate-x-[1.5px] group-focus-visible:-translate-y-[1.5px]",
        className,
      )}
    >
      <path d="M2.5 9.5 9.5 2.5M4 2.5h5.5V8" />
    </svg>
  )
}
