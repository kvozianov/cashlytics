'use client'

import { ChevronDown } from 'lucide-react'
import { useId, useState, type ComponentProps, type ReactNode } from 'react'

import { cn } from '@/lib/utils'

export interface DetailItem {
  id: string
  label: string
  content: ReactNode
}

/**
 * Secondary panels behind a row of quiet pill toggles: nothing is open by default,
 * one opens at a time, and clicking the open one closes it again.
 */
export function DetailSwitcher({
  items,
  value,
  onChange,
  label = 'Details',
  className,
}: {
  items: DetailItem[]
  value: string | null
  onChange: (id: string | null) => void
  label?: string
  className?: string
}) {
  const uid = useId()
  const open = items.find((i) => i.id === value)
  return (
    <section aria-label={label} className={cn('space-y-8', className)}>
      <div className="flex flex-wrap items-center gap-2">
        <span className="t-label mr-2 text-muted-foreground">{label}</span>
        {items.map((item) => {
          const active = item.id === value
          return (
            <button
              key={item.id}
              id={`${uid}-${item.id}-btn`}
              type="button"
              aria-expanded={active}
              aria-controls={`${uid}-${item.id}`}
              onClick={() => onChange(active ? null : item.id)}
              className={cn(
                'inline-flex h-11 items-center gap-1.5 rounded-full border px-4 text-[14px] transition-[background-color,color,border-color,scale] duration-200 ease-out active:scale-[0.97] sm:h-9',
                active ? 'border-foreground bg-foreground text-background' : 'border-foreground/20 text-foreground hover:border-foreground',
              )}
            >
              {item.label}
              <ChevronDown aria-hidden="true" className={cn('size-3.5 transition-transform duration-200 ease-out', active ? 'rotate-180' : 'text-muted-foreground')} />
            </button>
          )
        })}
      </div>
      {open && (
        <div
          key={open.id}
          id={`${uid}-${open.id}`}
          role="region"
          aria-labelledby={`${uid}-${open.id}-btn`}
          className="animate-in fade-in-0 slide-in-from-top-1 duration-200 ease-out motion-reduce:animate-none"
        >
          {open.content}
        </div>
      )}
    </section>
  )
}

/** "Show details" / "Hide details" around content that is not needed at first glance. */
export function ShowDetails({
  children,
  label = 'Show details',
  openLabel = 'Hide details',
  defaultOpen = false,
  className,
}: {
  children: ReactNode
  label?: string
  openLabel?: string
  defaultOpen?: boolean
  className?: string
}) {
  const uid = useId()
  const [open, setOpen] = useState(defaultOpen)
  return (
    <div className={className}>
      <DashButton aria-expanded={open} aria-controls={uid} onClick={() => setOpen((o) => !o)}>
        {open ? openLabel : label}
      </DashButton>
      {open && (
        <div id={uid} className="animate-in fade-in-0 mt-4 duration-200 ease-out motion-reduce:animate-none">
          {children}
        </div>
      )}
    </div>
  )
}

/** A quiet text button led by a dash that grows on hover, like the site's secondary links. */
export function DashButton({ children, className, ...props }: ComponentProps<'button'>) {
  return (
    <button
      type="button"
      {...props}
      className={cn(
        'group/dash inline-flex min-h-11 items-center gap-2.5 text-[14px] text-muted-foreground transition-colors duration-200 ease-out hover:text-foreground sm:min-h-9',
        className,
      )}
    >
      <span
        aria-hidden="true"
        className="h-[2px] w-4 shrink-0 bg-current transition-[width,background-color] duration-200 ease-out group-hover/dash:w-6 group-hover/dash:bg-brand group-focus-visible/dash:w-6 group-focus-visible/dash:bg-brand"
      />
      {children}
    </button>
  )
}
