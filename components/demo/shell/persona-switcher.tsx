'use client'

import { Check, ChevronsUpDown } from 'lucide-react'

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { PERSONA_IDS, PERSONAS } from '@/lib/demo/personas'
import { useDemo } from '@/lib/demo/store'
import type { Persona } from '@/lib/demo/types'
import { cn } from '@/lib/utils'

function Initials({ persona, className }: { persona: Persona; className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={cn('t-label flex size-8 shrink-0 items-center justify-center rounded-full border border-border text-[10px] text-foreground', className)}
    >
      {persona.initials}
    </span>
  )
}

/** Shows who the demo is about and switches between the three fictional personas. A quiet row in the sidebar. */
export function PersonaSwitcher({ collapsed = false, className }: { collapsed?: boolean; className?: string }) {
  const { persona, actions } = useDemo()
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        aria-label={`Persona: ${persona.name}. Switch persona`}
        title={collapsed ? `${persona.name}, ${persona.role}` : undefined}
        className={cn(
          'flex min-h-14 w-full items-center gap-3 rounded-md px-3 py-2 text-left transition-colors duration-150 hover:bg-muted data-[state=open]:bg-muted',
          collapsed && 'justify-center px-0',
          className,
        )}
      >
        <Initials persona={persona} />
        {!collapsed && (
          <>
            <span className="min-w-0 flex-1 leading-tight">
              <span className="block truncate text-[13px] font-medium">{persona.name}</span>
              <span className="mt-0.5 block text-xs text-pretty text-muted-foreground">{persona.role}</span>
            </span>
            <ChevronsUpDown aria-hidden="true" className="size-3.5 shrink-0 text-muted-foreground" />
          </>
        )}
      </DropdownMenuTrigger>
      <DropdownMenuContent side="top" align="start" sideOffset={6} className="w-[min(20rem,calc(100vw-2rem))]">
        <DropdownMenuLabel className="t-label text-[11px] font-normal text-muted-foreground">Fictional personas</DropdownMenuLabel>
        <DropdownMenuSeparator />
        {PERSONA_IDS.map((id) => {
          const p = PERSONAS[id]
          const current = id === persona.id
          return (
            <DropdownMenuItem key={id} onSelect={() => actions.switchPersona(id)} className="items-start gap-3 py-2.5">
              <Initials persona={p} className={cn('mt-0.5', current && 'border-foreground')} />
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-medium">{p.name}</span>
                <span className="block text-xs text-muted-foreground">{p.role}</span>
                <span className="mt-1 block text-xs text-pretty text-muted-foreground">{p.blurb}</span>
              </span>
              {current && <Check aria-label="Current persona" className="mt-1 size-4 text-brand" />}
            </DropdownMenuItem>
          )
        })}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
