'use client'

import { Tag } from '@/components/system'
import { QueryLink } from '@/components/demo/shell/navigate'
import { DashNote, PageHeader, SectionHeader } from '@/components/demo/ui'
import { Button } from '@/components/ui/button'
import { useLessons, useWeakPoints } from '@/lib/demo/hooks'
import { cn } from '@/lib/utils'

/** Progress, the lesson picked for this persona, and the full list. */
export function LessonIndex() {
  const lessons = useLessons()
  const weak = useWeakPoints()
  const done = lessons.filter((l) => l.completed).length
  const fromWeak = weak.map((w) => lessons.find((l) => l.lesson.id === w.lessonId)).find((l) => l && !l.completed)
  const recommended = fromWeak ?? lessons.find((l) => !l.completed) ?? lessons[0]
  const because = weak.find((w) => w.lessonId === recommended.lesson.id)
  const recIndex = lessons.indexOf(recommended)

  return (
    <div className="space-y-16 lg:space-y-20">
      <PageHeader
        eyebrow="07 — Learn"
        title="Two-minute lessons, worked out with your own numbers"
        actions={
          <div className="w-full sm:w-64">
            <p className="flex items-baseline justify-between gap-4">
              <span className="t-label text-muted-foreground">Progress</span>
              <span className="text-sm tabular-nums">
                {done} of {lessons.length} done
              </span>
            </p>
            <ol aria-label={`${done} of ${lessons.length} lessons done`} className="mt-3 flex gap-1.5">
              {lessons.map((l) => (
                <li
                  key={l.lesson.id}
                  title={l.lesson.title}
                  className={cn('h-[3px] flex-1 transition-colors duration-200', l.completed ? 'bg-foreground' : 'bg-border')}
                />
              ))}
            </ol>
          </div>
        }
      />

      <section aria-labelledby="rec-title" className="grid gap-8 border-t border-border pt-6 lg:grid-cols-12 lg:gap-x-8">
        <div className="min-w-0 lg:col-span-8">
          <p className="t-label text-muted-foreground">
            Recommended for you · lesson {String(recIndex + 1).padStart(2, '0')}
          </p>
          <h2 id="rec-title" className="mt-5 text-[clamp(1.875rem,3.6vw,3rem)] leading-[1.04] font-medium tracking-[-0.035em] text-balance">
            {recommended.lesson.title}
          </h2>
          <p className="mt-4 max-w-[56ch] text-base text-pretty text-muted-foreground">{recommended.lesson.summary}</p>
          {because && (
            <DashNote tone="brand" className="mt-5">
              Because: {because.title.toLowerCase()}
            </DashNote>
          )}
          <div className="mt-7 flex flex-wrap items-center gap-x-5 gap-y-3">
            <Button asChild size="lg">
              <QueryLink href={`/demo/learn?lesson=${recommended.lesson.id}`}>{recommended.completed ? 'Read it again' : 'Start the lesson'}</QueryLink>
            </Button>
            <span className="t-label text-muted-foreground">{recommended.lesson.minutes} min read</span>
          </div>
        </div>
      </section>

      <section aria-labelledby="all-title">
        <SectionHeader id="all-title" title="All lessons" note={`${lessons.length} lessons`} />
        <ol className="mt-6 grid gap-x-10 border-t border-border md:grid-cols-2 md:border-t-0">
          {lessons.map((l, i) => (
            <li key={l.lesson.id} className={cn('border-b border-border', i < 2 && 'md:border-t')}>
              <QueryLink
                href={`/demo/learn?lesson=${l.lesson.id}`}
                className="group grid min-h-14 grid-cols-[2.25rem_minmax(0,1fr)_auto] items-center gap-x-3 py-3.5 transition-colors duration-150 focus-visible:outline-offset-[-2px]"
              >
                <span className="t-label text-muted-foreground">{String(i + 1).padStart(2, '0')}</span>
                <span className="min-w-0 text-[15px] font-medium tracking-[-0.01em] text-pretty transition-colors duration-150 group-hover:text-brand">{l.lesson.title}</span>
                <span>
                  {l.completed ? (
                    <Tag size="sm" tone="success">
                      Done
                    </Tag>
                  ) : (
                    <span className="t-label text-muted-foreground">{l.lesson.minutes} min</span>
                  )}
                </span>
              </QueryLink>
            </li>
          ))}
        </ol>
      </section>
    </div>
  )
}
