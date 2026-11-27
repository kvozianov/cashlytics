import { Skeleton } from '@/components/ui/skeleton'

/** Shown while the demo data loads from this browser. Same frame as the shell, so nothing jumps. */
export function ShellSkeleton() {
  return (
    <div className="min-h-dvh bg-background" aria-busy="true" aria-live="polite">
      <span className="sr-only">Loading the demo…</span>
      <div className="h-[4.5rem] border-b border-border lg:h-9" />
      <div className="flex">
        <div className="hidden h-[calc(100dvh-2.25rem)] w-60 shrink-0 border-r border-border lg:block">
          <div className="flex h-16 items-center px-6">
            <Skeleton className="h-5 w-28" />
          </div>
          <div className="space-y-6 px-6 pt-6">
            {[3, 3, 1].map((n, g) => (
              <div key={g} className="space-y-3">
                <Skeleton className="h-2.5 w-14" />
                {Array.from({ length: n }, (_, i) => (
                  <Skeleton key={i} className="ml-6 h-3.5 w-24" />
                ))}
              </div>
            ))}
          </div>
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex h-16 items-center gap-3 border-b border-border px-3 sm:px-6 lg:px-10">
            <Skeleton className="hidden h-4 w-28 sm:block" />
            <div className="flex-1" />
            <Skeleton className="h-9 w-40 rounded-full" />
            <Skeleton className="size-9 rounded-full" />
          </div>
          <div className="mx-auto max-w-[76rem] space-y-10 px-5 pt-10 sm:px-8 sm:pt-14 lg:px-10 lg:pt-16">
            <div className="space-y-4">
              <Skeleton className="h-2.5 w-28" />
              <Skeleton className="h-10 w-72 max-w-full" />
              <Skeleton className="h-5 w-[32rem] max-w-full" />
            </div>
            <div className="grid gap-6 sm:grid-cols-3">
              {Array.from({ length: 3 }, (_, i) => (
                <div key={i} className="space-y-4 border-t border-border pt-4">
                  <Skeleton className="h-2.5 w-16" />
                  <Skeleton className="h-10 w-36" />
                </div>
              ))}
            </div>
            <Skeleton className="h-64" />
          </div>
        </div>
      </div>
    </div>
  )
}
