import { Tag, type TagTone } from '@/components/system'
import type { InvoiceStatus } from '@/lib/demo/types'
import { cn } from '@/lib/utils'

import { STATUS_LABEL } from './format'

export const STATUS_TONE: Record<InvoiceStatus, TagTone> = {
  draft: 'neutral',
  sent: 'brand',
  overdue: 'destructive',
  paid: 'success',
}

const FILL: Record<InvoiceStatus, string> = {
  draft: 'border-foreground bg-foreground text-background',
  sent: 'border-brand bg-brand text-brand-foreground',
  overdue: 'border-destructive bg-destructive text-destructive-foreground',
  paid: 'border-success bg-success text-success-foreground',
}

/**
 * Invoice status as a mono outline pill with a tone; the word always carries the meaning.
 * `filled` fills it with its tone, for the moment a status has just changed.
 */
export function StatusChip({ status, filled = false, size = 'md', className }: { status: InvoiceStatus; filled?: boolean; size?: 'sm' | 'md'; className?: string }) {
  return (
    <Tag tone={STATUS_TONE[status]} size={size} className={cn('transition-[background-color,color,border-color] duration-200 ease-out', filled && FILL[status], className)}>
      {STATUS_LABEL[status]}
    </Tag>
  )
}
