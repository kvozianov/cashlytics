import type { ElementType, ReactNode } from 'react'

import { cn } from '@/lib/utils'

export interface SectionHeaderProps {
  title: ReactNode
  /** Short mono note on the right, e.g. `Last 12 months`. */
  note?: ReactNode
  /** Controls on the right (a legend, a link, a small button). */
  actions?: ReactNode
  /** id for the heading, to label the section with `aria-labelledby`. */
  id?: string
  as?: ElementType
  className?: string
}

/** Opens a section on a page: a hairline, the section title, a mono note or controls on the right. */
export function SectionHeader({ title, note, actions, id, as: Heading = 'h2', className }: SectionHeaderProps) {
  return (
    <div className={cn('flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2 border-t border-border pt-4', className)}>
      <Heading id={id} className="min-w-0 text-xl leading-tight font-medium tracking-[-0.02em] sm:text-[1.375rem]">
        {title}
      </Heading>
      {(note || actions) && (
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
          {note && <p className="t-label text-muted-foreground">{note}</p>}
          {actions}
        </div>
      )}
    </div>
  )
}
