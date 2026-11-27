'use client'

import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { PERIODS } from '@/lib/demo/analytics'
import { useDemo } from '@/lib/demo/store'
import type { Period } from '@/lib/demo/types'
import { cn } from '@/lib/utils'

/** Global period filter stored in the demo state, as a hairline pill. */
export function PeriodSelect({ className }: { className?: string }) {
  const { state, actions } = useDemo()
  return (
    <Select value={state.period} onValueChange={(v) => actions.setPeriod(v as Period)}>
      <SelectTrigger
        aria-label="Period"
        className={cn('h-11 rounded-full border-border bg-transparent px-4 text-[13px] hover:border-foreground/40 sm:h-9', className)}
      >
        <SelectValue />
      </SelectTrigger>
      <SelectContent align="end">
        {PERIODS.map((p) => (
          <SelectItem key={p.id} value={p.id}>
            {p.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}
