'use client'

import Link from 'next/link'
import { useState } from 'react'

import { DashNote, SectionHeader } from '@/components/demo/ui'
import { Button } from '@/components/ui/button'
import { getLesson } from '@/lib/demo/lessons'
import { usePersona, useWeakPoints } from '@/lib/demo/hooks'
import type { WeakPoint } from '@/lib/demo/insights'
import { cn } from '@/lib/utils'

import { useDismissed } from './use-dismissed'

function Row({ wp, rank, onDismiss }: { wp: WeakPoint; rank: number; onDismiss: () => void }) {
  const lesson = getLesson(wp.lessonId)
  const first = rank === 1
  return (
    <li className="py-8" data-tour={first ? 'weak-point' : undefined}>
      <article aria-labelledby={`wp-${wp.id}`} className="grid grid-cols-[2.25rem_minmax(0,1fr)] gap-x-3 gap-y-5 sm:grid-cols-[3rem_minmax(0,1fr)_auto] sm:gap-x-6">
        <span aria-hidden="true" className={cn('t-label pt-2', wp.severity === 'high' ? 'text-destructive' : 'text-muted-foreground')}>
          {String(rank).padStart(2, '0')}
        </span>
        <div className="min-w-0 space-y-4">
          <h3 id={`wp-${wp.id}`} className="text-[clamp(1.25rem,2vw,1.625rem)] leading-[1.2] font-medium tracking-[-0.02em] text-balance">
            {wp.title}
          </h3>
          <p className={cn('t-figure text-[1.75rem] sm:hidden', wp.severity === 'high' && 'text-destructive')}>{wp.metric}</p>
          {first && <DashNote tone="default">Fix this one first</DashNote>}
          <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
            <Button asChild variant={first ? 'default' : 'outline'} className="h-11 px-5 sm:h-9 sm:px-4">
              {wp.action.href.startsWith('/demo/insights#') ? (
                // Same-page tab: a plain anchor so the hash change opens the tab.
                <a href={wp.action.href.slice('/demo/insights'.length)}>{wp.action.label}</a>
              ) : (
                <Link href={wp.action.href}>{wp.action.label}</Link>
              )}
            </Button>
            {lesson && (
              <Link
                href={`/demo/learn?lesson=${lesson.id}`}
                className="group inline-flex min-h-11 items-center text-sm font-medium transition-colors duration-200 hover:text-brand"
              >
                <span aria-hidden="true" className="h-[2px] w-8 shrink-0 origin-left scale-x-50 bg-current transition-transform duration-250 ease-out group-hover:scale-x-100 motion-reduce:transition-none" />
                <span className="ml-3 -translate-x-4 transition-transform duration-250 ease-out group-hover:translate-x-0 motion-reduce:transition-none">Learn why</span>
              </Link>
            )}
          </div>
          <details className="group text-sm">
            <summary className="inline-flex min-h-11 cursor-pointer items-center gap-1.5 text-muted-foreground transition-colors marker:content-none hover:text-foreground sm:min-h-0">
              <span className="underline decoration-border underline-offset-4">The numbers behind it</span>
            </summary>
            <p className="mt-2 max-w-2xl leading-relaxed text-pretty text-muted-foreground">{wp.detail}</p>
            <button type="button" onClick={onDismiss} className="mt-3 min-h-11 text-muted-foreground underline underline-offset-4 hover:text-foreground sm:min-h-0">
              Dismiss this one
            </button>
          </details>
        </div>
        <p className={cn('t-figure hidden text-right text-[2rem] sm:block', wp.severity === 'high' && 'text-destructive')}>{wp.metric}</p>
      </article>
    </li>
  )
}

/** The three weak spots that matter most; the rest are one click away. */
export function WeakPoints() {
  const persona = usePersona()
  const all = useWeakPoints()
  const { ids, dismiss, restoreAll } = useDismissed(persona.id)
  const [showAll, setShowAll] = useState(false)
  const visible = all.filter((w) => !ids.includes(w.id))
  const shown = showAll ? visible : visible.slice(0, 3)
  const hidden = all.length - visible.length

  return (
    <section aria-labelledby="weak-title">
      <SectionHeader id="weak-title" title={visible.length ? 'What to fix' : 'Nothing to fix'} note={visible.length ? 'Most important first' : undefined} />
      {shown.length ? (
        <ol className="divide-y divide-border border-b border-border">
          {shown.map((w, i) => (
            <Row key={w.id} wp={w} rank={i + 1} onDismiss={() => dismiss(w.id)} />
          ))}
        </ol>
      ) : (
        <p className="mt-4 max-w-lg text-muted-foreground">
          {all.length
            ? 'You dismissed every weak point for this persona.'
            : 'None of the rules fired: tax is covered, clients pay on time, the buffer is healthy and costs are in line.'}
        </p>
      )}
      <div className="mt-4 flex flex-wrap gap-x-6 gap-y-2 text-sm [&>button]:min-h-11 sm:[&>button]:min-h-0">
        {visible.length > 3 && (
          <button type="button" onClick={() => setShowAll((v) => !v)} className="font-medium underline underline-offset-4">
            {showAll ? 'Show only the top 3' : `Show ${visible.length - 3} more`}
          </button>
        )}
        {hidden > 0 && (
          <button type="button" onClick={restoreAll} className="text-muted-foreground underline underline-offset-4 hover:text-foreground">
            Bring back {hidden} dismissed
          </button>
        )}
      </div>
    </section>
  )
}
