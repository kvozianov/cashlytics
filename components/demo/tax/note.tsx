import { Tag } from '@/components/system'
import { cn } from '@/lib/utils'

/** The standing disclaimer for every tax figure in the demo. */
export function TaxNote({ className }: { className?: string }) {
  return (
    <p className={cn('flex items-center gap-3 text-[13px] text-muted-foreground', className)}>
      <Tag size="sm">Illustrative</Tag>
      <span className="min-w-0 truncate">
        An estimate, not tax advice.<span className="max-sm:hidden"> Rates are editable.</span>
      </span>
    </p>
  )
}
