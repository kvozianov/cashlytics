import type { ElementType, ReactNode } from 'react'

import { cn } from '@/lib/utils'

export interface DashNoteProps {
  children: ReactNode
  /** `brand` for the one note on a screen that points at the next step. */
  tone?: 'muted' | 'default' | 'brand' | 'warning'
  as?: ElementType
  className?: string
}

const toneClass = { muted: 'text-muted-foreground', default: 'text-foreground', brand: 'text-brand', warning: 'text-warning' }

/** A small mono line with a leading dash: `— Illustrative, not tax advice`. Replaces margin notes. */
export function DashNote({ children, tone = 'muted', as: Tag = 'p', className }: DashNoteProps) {
  return (
    <Tag className={cn('t-label flex items-center gap-2.5', toneClass[tone], className)}>
      <span aria-hidden="true" className="h-[2px] w-4 shrink-0 bg-current" />
      <span className="min-w-0">{children}</span>
    </Tag>
  )
}
