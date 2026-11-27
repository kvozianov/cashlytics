'use client'

import Link from 'next/link'

import { Tag } from '@/components/system'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog'
import { useTour } from '@/components/demo/tour'
import { useDemo } from '@/lib/demo/store'
import { cn } from '@/lib/utils'

// Compact text links; the hit area reaches 44 px on touch screens without making the strip taller.
const link = cn(
  'relative rounded-full text-muted-foreground underline-offset-4 transition-colors duration-150 hover:text-foreground hover:underline',
  'before:absolute before:-inset-x-2 before:-inset-y-3 before:content-[""] lg:before:-inset-y-2',
)

/** Always-present notice that this is a demo with fictional, local-only data, with reset, tour and the explainer. */
export function DemoStrip({ className }: { className?: string }) {
  const { persona, actions } = useDemo()
  const tour = useTour()
  return (
    <div
      className={cn(
        'flex flex-wrap items-center justify-between gap-x-6 gap-y-1.5 border-b border-border bg-background px-4 py-2 text-[13px] sm:px-6 lg:h-9 lg:flex-nowrap lg:py-0',
        className,
      )}
    >
      <p className="flex min-w-0 items-center gap-2.5 text-muted-foreground">
        <Tag size="sm">Demo mode</Tag>
        <span className="min-w-0">Fictional data, stored only in this browser.</span>
      </p>
      <div className="flex shrink-0 items-center gap-5">
        <AlertDialog>
          <AlertDialogTrigger asChild>
            <button type="button" className={cn(link, 'text-foreground')}>
              Reset demo
            </button>
          </AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Reset the demo for {persona.name}?</AlertDialogTitle>
              <AlertDialogDescription>
                Your changes to this persona (added transactions, paid invoices, rules, budgets) are removed and the original fictional data comes back.
                Nothing leaves your browser either way.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancel</AlertDialogCancel>
              <AlertDialogAction onClick={() => actions.reset()}>Reset demo</AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
        <button type="button" onClick={tour.start} disabled={tour.active} className={cn(link, 'disabled:no-underline disabled:opacity-50')}>
          Tour
        </button>
        <Link href="/demo/about" className={link}>
          How it works
        </Link>
      </div>
    </div>
  )
}
