import type { ReactNode } from 'react'

import { cn } from '@/lib/utils'

export interface SectionCardProps {
  title?: ReactNode
  description?: ReactNode
  /** Controls in the card header, right-aligned. */
  actions?: ReactNode
  footer?: ReactNode
  /** Drop the body padding, e.g. for tables that run edge to edge. */
  flush?: boolean
  id?: string
  className?: string
  children: ReactNode
}

/** A 4 px hairline panel with an optional header and footer. For things that are one object (a form, a document); open sections use SectionHeader. */
export function SectionCard({ title, description, actions, footer, flush = false, id, className, children }: SectionCardProps) {
  return (
    <section id={id} className={cn('flex min-w-0 flex-col rounded-md border border-border bg-card text-card-foreground', className)}>
      {(title || actions) && (
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-border px-5 py-4 sm:px-6">
          <div className="min-w-0 space-y-1">
            {title && <h2 className="text-base leading-snug font-medium tracking-[-0.01em]">{title}</h2>}
            {description && <p className="text-[13px] text-pretty text-muted-foreground">{description}</p>}
          </div>
          {actions && <div className="flex shrink-0 items-center gap-2">{actions}</div>}
        </div>
      )}
      <div className={cn('flex-1', !flush && 'p-5 sm:p-6')}>{children}</div>
      {footer && <div className="border-t border-border px-5 py-3 text-[13px] text-muted-foreground sm:px-6">{footer}</div>}
    </section>
  )
}
