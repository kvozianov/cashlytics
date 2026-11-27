'use client'

import { useSyncExternalStore } from 'react'
import { useTheme } from 'next-themes'

import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'
import { cn } from '@/lib/utils'

const options = [
  { value: 'light', label: 'Light' },
  { value: 'dark', label: 'Dark' },
  { value: 'system', label: 'System' },
] as const

const noop = () => () => {}

/** A disc, half ink: turns half a revolution between light and dark. */
function ContrastIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 16 16"
      aria-hidden="true"
      focusable="false"
      className={cn('size-4 transition-transform duration-250 ease-out dark:rotate-180', className)}
    >
      <circle cx="8" cy="8" r="6.25" fill="none" stroke="currentColor" strokeWidth="1.5" />
      <path d="M8 1.75a6.25 6.25 0 0 1 0 12.5Z" fill="currentColor" />
    </svg>
  )
}

/** Icon button with a Light / Dark / System menu. */
export function ThemeToggle({ className }: { className?: string }) {
  const { theme, setTheme } = useTheme()

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon" aria-label="Colour theme" className={cn('size-10', className)}>
          <ContrastIcon />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" sideOffset={8} className="w-36">
        <DropdownMenuLabel className="t-label text-[11px] text-muted-foreground">Theme</DropdownMenuLabel>
        <DropdownMenuRadioGroup value={theme ?? 'system'} onValueChange={setTheme}>
          {options.map(({ value, label }) => (
            <DropdownMenuRadioItem key={value} value={value}>
              {label}
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

/** The same choice as a pill segmented control, for menus and settings. */
export function ThemeSwitch({ className }: { className?: string }) {
  const { theme, setTheme } = useTheme()
  // The stored choice is only known in the browser; render no selection until then.
  const mounted = useSyncExternalStore(noop, () => true, () => false)
  return (
    <ToggleGroup
      type="single"
      aria-label="Colour theme"
      value={mounted ? (theme ?? 'system') : ''}
      onValueChange={(value) => value && setTheme(value)}
      className={className}
    >
      {options.map(({ value, label }) => (
        <ToggleGroupItem key={value} value={value} className="t-label h-9 px-4 text-[11px]">
          {label}
        </ToggleGroupItem>
      ))}
    </ToggleGroup>
  )
}
