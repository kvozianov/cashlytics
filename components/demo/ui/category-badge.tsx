import { categoryColor, getCategory } from '@/lib/demo/categories'
import type { CategoryId } from '@/lib/demo/types'
import { cn } from '@/lib/utils'

import { CategoryIcon } from './category-icon'

export interface CategoryBadgeProps {
  categoryId: CategoryId | string
  /** `sm` for dense tables. */
  size?: 'sm' | 'md'
  /** Hide the text label (it stays available to screen readers); the category icon shows instead. */
  iconOnly?: boolean
  className?: string
}

/** A short dash in the category colour and the category name; colour is never the only signal. */
export function CategoryBadge({ categoryId, size = 'md', iconOnly = false, className }: CategoryBadgeProps) {
  const category = getCategory(categoryId)
  return (
    <span
      className={cn('inline-flex max-w-full items-center gap-2 text-muted-foreground', size === 'sm' ? 'text-xs' : 'text-[13px]', className)}
      title={iconOnly ? category.label : undefined}
    >
      <span aria-hidden="true" className="h-[3px] w-3 shrink-0" style={{ backgroundColor: categoryColor(category.id) }} />
      {iconOnly && <CategoryIcon categoryId={category.id} className="size-3.5 shrink-0" />}
      <span className={cn('truncate', iconOnly && 'sr-only')}>{category.label}</span>
    </span>
  )
}
