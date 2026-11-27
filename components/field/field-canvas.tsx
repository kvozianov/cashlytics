'use client'

import { cn } from '@/lib/utils'

import { useFieldSnapshot } from './context'
import { FieldSurface } from './field-surface'
import { FieldTooltip } from './field-tooltip'

/**
 * The page's field: one fixed, full-viewport canvas behind the content. It ignores the
 * pointer, so content stays fully interactive. It sits at z-index 0 above the page
 * background; put the page's content in a positioned layer above it (`relative z-10`).
 */
export function FieldCanvas({ className }: { className?: string }) {
  const { ready, tier } = useFieldSnapshot()
  return (
    <>
      <div
        aria-hidden
        data-field-tier={tier}
        className={cn('pointer-events-none fixed inset-0 z-0 transition-opacity duration-700 ease-out', ready ? 'opacity-100' : 'opacity-0', className)}
      >
        <FieldSurface />
      </div>
      <FieldTooltip />
    </>
  )
}
