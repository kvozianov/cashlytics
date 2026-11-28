'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { ArrowLeft, ChevronsLeft, ChevronsRight, Info } from 'lucide-react'

import { Logo } from '@/components/logo'
import { ThemeSwitch } from '@/components/theme-toggle'
import { TourInvite } from '@/components/demo/tour'
import { cn } from '@/lib/utils'

import { HealthBadge } from './health-badge'
import { PersonaSwitcher } from './persona-switcher'
import { SidebarNav } from './sidebar-nav'

function FooterLink({ href, icon: Icon, label, collapsed, onNavigate }: { href: string; icon: typeof Info; label: string; collapsed: boolean; onNavigate?: () => void }) {
  return (
    <Link
      href={href}
      onClick={onNavigate}
      title={collapsed ? label : undefined}
      className={cn(
        'flex h-11 items-center gap-3 rounded-md px-3 text-sm text-muted-foreground transition-colors duration-150 hover:text-foreground lg:h-9 lg:text-[13px]',
        collapsed && 'justify-center px-0',
      )}
    >
      <Icon aria-hidden="true" className="size-3.5 shrink-0" strokeWidth={1.75} />
      <span className={cn(collapsed && 'sr-only')}>{label}</span>
    </Link>
  )
}

/** Sidebar contents, shared by the desktop rail and the phone sheet (which passes `onNavigate`). */
export function SidebarContent({ collapsed = false, onNavigate }: { collapsed?: boolean; onNavigate?: () => void }) {
  // Overview and Insights show the score themselves; one figure, one place.
  const pathname = usePathname()
  const showsScore = pathname === '/demo' || pathname.startsWith('/demo/insights')
  const inSheet = !!onNavigate
  return (
    <div className="flex h-full flex-col overflow-y-auto">
      <div className={cn('flex h-16 shrink-0 items-center px-6', collapsed && 'justify-center px-0')}>
        <Logo href="/demo" markOnly={collapsed} markClassName="h-6 w-6" />
      </div>
      <div className="flex-1 px-3 pt-6 pb-6">
        <SidebarNav collapsed={collapsed} onNavigate={onNavigate} />
        {!collapsed && !inSheet && <TourInvite layout="stack" className="mt-8" />}
      </div>
      <div className="space-y-1 border-t border-border px-3 pt-3 pb-4">
        {!showsScore && <HealthBadge collapsed={collapsed} />}
        <PersonaSwitcher collapsed={collapsed} />
        <div className="pt-1">
          <FooterLink href="/demo/about" icon={Info} label="How this demo works" collapsed={collapsed} onNavigate={onNavigate} />
          <FooterLink href="/" icon={ArrowLeft} label="Back to site" collapsed={collapsed} />
        </div>
        {inSheet && (
          <div className="px-3 pt-3">
            <ThemeSwitch />
          </div>
        )}
      </div>
    </div>
  )
}

/** Desktop sidebar (hidden below `lg`), collapsible to a narrow rail. Sits under the demo strip. */
export function Sidebar({ collapsed, onToggle }: { collapsed: boolean; onToggle: () => void }) {
  return (
    <aside
      className={cn(
        'sticky top-9 hidden h-[calc(100dvh-2.25rem)] shrink-0 border-r border-border bg-background transition-[width] duration-200 ease-out motion-reduce:transition-none lg:block',
        collapsed ? 'w-16' : 'w-60',
      )}
    >
      <SidebarContent collapsed={collapsed} />
      <button
        type="button"
        onClick={onToggle}
        aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        aria-expanded={!collapsed}
        className="absolute top-[calc(4rem-0.75rem)] -right-3 z-10 flex size-6 items-center justify-center rounded-full border border-border bg-background text-muted-foreground transition-colors duration-150 hover:border-foreground/40 hover:text-foreground"
      >
        {collapsed ? <ChevronsRight className="size-3.5" /> : <ChevronsLeft className="size-3.5" />}
      </button>
    </aside>
  )
}
