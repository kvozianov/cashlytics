import type { ReactNode } from 'react'

import { cn } from '@/lib/utils'

export interface PageHeaderProps {
  title: string
  /** One or two sentences under the title. */
  description?: ReactNode
  /** Small mono label above the title, e.g. `02 — Manage`; a leading number is set apart from the word. */
  eyebrow?: string
  /** Buttons on the right (wrap below on small screens). */
  actions?: ReactNode
  className?: string
}

function splitEyebrow(eyebrow: string): { index?: string; label: string } {
  const match = /^(\d+)\s*[—–-]\s*(.+)$/.exec(eyebrow.trim())
  return match ? { index: match[1], label: match[2] } : { label: eyebrow }
}

/** Page title block used at the top of every demo page: `── 02  MANAGE`, the title, one sentence. */
export function PageHeader({ title, description, eyebrow, actions, className }: PageHeaderProps) {
  const eb = eyebrow ? splitEyebrow(eyebrow) : null
  return (
    <header className={cn('flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between', className)}>
      <div className="min-w-0 max-w-3xl">
        {eb && (
          <p className="t-label flex items-center gap-3 text-muted-foreground">
            <span aria-hidden="true" className="h-[2px] w-6 shrink-0 bg-foreground" />
            {eb.index && <span className="text-foreground">{eb.index}</span>}
            <span>{eb.label}</span>
          </p>
        )}
        <h1 className={cn('text-[clamp(2rem,3.4vw,3rem)] leading-[1.02] font-medium tracking-[-0.035em] text-balance', eb && 'mt-5')}>{title}</h1>
        {description && <div className="mt-4 max-w-[62ch] text-[15px] leading-relaxed text-pretty text-muted-foreground sm:text-base">{description}</div>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </header>
  )
}
