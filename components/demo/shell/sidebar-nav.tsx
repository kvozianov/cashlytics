'use client'

import { usePathname } from 'next/navigation'

import { needsReview } from '@/lib/demo/categorize'
import { useReceivables } from '@/lib/demo/hooks'
import { useDemo } from '@/lib/demo/store'
import { cn } from '@/lib/utils'

import { DEMO_NAV, isActive, type NavItem } from './nav'
import { QueryLink } from './navigate'

const PILLARS: NavItem['pillar'][] = ['Manage', 'Plan', 'Learn']

/** The demo sections under the three pillars, with small counters for things that need attention. */
export function SidebarNav({ collapsed = false, onNavigate }: { collapsed?: boolean; onNavigate?: () => void }) {
  const pathname = usePathname()
  const { state } = useDemo()
  const receivables = useReceivables()
  const reviewCount = state.transactions.filter(needsReview).length
  // Quiet hooks into the review queue and overdue invoices: a plain number, red when something is late.
  const counters: Record<string, { value: number; label: string; urgent?: boolean } | undefined> = {
    '/demo/transactions': reviewCount ? { value: reviewCount, label: `${reviewCount} to review` } : undefined,
    '/demo/invoices': receivables.overdueCount ? { value: receivables.overdueCount, label: `${receivables.overdueCount} overdue`, urgent: true } : undefined,
  }

  return (
    <nav aria-label="Demo sections" className="space-y-6">
      {PILLARS.map((pillar) => {
        const items = DEMO_NAV.filter((n) => n.pillar === pillar)
        const headingId = `demo-nav-${pillar.toLowerCase()}`
        return (
          <div key={pillar}>
            <p id={headingId} className={cn('t-label px-3 pb-2 text-muted-foreground', collapsed && 'sr-only')}>
              {pillar}
            </p>
            <ul aria-labelledby={headingId}>
              {items.map((item) => {
                const active = isActive(pathname, item.href)
                const counter = counters[item.href]
                return (
                  <li key={item.href}>
                    <QueryLink
                      href={item.href}
                      onClick={onNavigate}
                      aria-current={active ? 'page' : undefined}
                      title={collapsed ? item.label : undefined}
                      className={cn(
                        'group relative flex h-11 items-center gap-3 rounded-md px-3 text-[15px] transition-colors duration-150 lg:h-9 lg:text-sm',
                        active ? 'font-medium text-foreground' : 'text-muted-foreground hover:text-foreground',
                        collapsed && 'justify-center px-0',
                      )}
                    >
                      {collapsed ? (
                        <>
                          <item.icon aria-hidden="true" className="size-4 shrink-0" strokeWidth={1.75} />
                          {active && <span aria-hidden="true" className="absolute bottom-1 left-1/2 h-[2px] w-3 -translate-x-1/2 bg-brand" />}
                        </>
                      ) : (
                        <span
                          aria-hidden="true"
                          className={cn(
                            'h-[2px] w-3 shrink-0 origin-left transition-[transform,background-color] duration-200 ease-out motion-reduce:transition-none',
                            active ? 'scale-x-100 bg-brand' : 'scale-x-0 bg-foreground group-hover:scale-x-50',
                          )}
                        />
                      )}
                      <span className={cn('flex-1 truncate', collapsed && 'sr-only')}>{item.label}</span>
                      {counter && (
                        <span className={cn('t-label', counter.urgent ? 'text-destructive' : 'text-muted-foreground', collapsed && 'sr-only')}>
                          {counter.value}
                          <span className="sr-only"> {counter.label}</span>
                        </span>
                      )}
                    </QueryLink>
                  </li>
                )
              })}
            </ul>
          </div>
        )
      })}
    </nav>
  )
}
