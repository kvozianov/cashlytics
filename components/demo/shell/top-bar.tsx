'use client'

import { usePathname } from 'next/navigation'
import { Menu, Plus, Search } from 'lucide-react'

import { ThemeToggle } from '@/components/theme-toggle'
import { Button } from '@/components/ui/button'

import { pageTitle } from './nav'
import { PeriodSelect } from './period-select'

interface TopBarProps {
  onOpenMenu: () => void
  onQuickAdd: () => void
  onCommandPalette: () => void
}

/** Page title, period filter and global controls. One row at every width. */
export function TopBar({ onOpenMenu, onQuickAdd, onCommandPalette }: TopBarProps) {
  const pathname = usePathname()
  return (
    <div className="sticky top-0 z-30 h-16 shrink-0 border-b border-border bg-background/95 supports-[backdrop-filter]:bg-background/85 supports-[backdrop-filter]:backdrop-blur-md lg:top-9">
      {/* Same measure as <main>, so the title lines up with the page at any width. */}
      <div className="mx-auto flex h-full w-full max-w-[76rem] items-center gap-2 px-3 sm:gap-3 sm:px-8 lg:px-10">
        <Button variant="ghost" size="icon" className="size-11 lg:hidden" onClick={onOpenMenu} aria-label="Open navigation">
          <Menu className="size-5" strokeWidth={1.75} />
        </Button>
        <p className="hidden min-w-0 flex-1 truncate text-[17px] font-medium tracking-[-0.015em] sm:block" aria-hidden="true">
          {pageTitle(pathname)}
        </p>
        <PeriodSelect className="w-auto min-w-0 flex-1 justify-between sm:w-[10.5rem] sm:flex-none" />
        <button
          type="button"
          onClick={onCommandPalette}
          aria-label="Search or run a command"
          aria-keyshortcuts="Meta+K Control+K"
          className="flex size-11 shrink-0 items-center justify-center gap-2.5 rounded-full text-[13px] text-muted-foreground transition-colors duration-150 hover:text-foreground sm:h-9 sm:w-auto sm:border sm:border-border sm:pr-3 sm:pl-3.5 sm:hover:border-foreground/40"
        >
          <Search aria-hidden="true" className="size-4 sm:size-3.5" strokeWidth={1.75} />
          <span className="hidden md:inline">Search</span>
          <span aria-hidden="true" className="t-label hidden text-[10.5px] text-muted-foreground md:inline">
            ⌘K
          </span>
        </button>
        <Button onClick={onQuickAdd} className="size-11 shrink-0 gap-1.5 px-0 sm:h-9 sm:w-auto sm:px-4" aria-label="Quick add a transaction">
          <Plus aria-hidden="true" className="size-4" />
          <span className="hidden sm:inline">Add</span>
        </Button>
        <ThemeToggle className="hidden sm:inline-flex" />
      </div>
    </div>
  )
}
