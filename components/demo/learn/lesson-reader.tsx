'use client'

import Link from 'next/link'
import { ArrowLeft, Check } from 'lucide-react'
import { useEffect } from 'react'

import { Tag } from '@/components/system'
import { QueryLink } from '@/components/demo/shell/navigate'
import { Button } from '@/components/ui/button'
import { useDemoActions, useLessons, usePersona } from '@/lib/demo/hooks'

import { QUESTIONS } from './content'
import { SelfCheck } from './self-check'
import { LessonWidget } from './widgets'

/** One lesson: body, the reader's own numbers, a small interactive piece, a question, and what to do next. */
export function LessonReader({ id }: { id: string }) {
  const lessons = useLessons()
  const actions = useDemoActions()
  const persona = usePersona()
  const index = lessons.findIndex((l) => l.lesson.id === id)
  const { lesson, personal, completed } = lessons[index]
  const next = lessons[(index + 1) % lessons.length]
  const question = QUESTIONS[lesson.id]

  useEffect(() => {
    window.scrollTo({ top: 0 })
  }, [id])

  return (
    <article aria-labelledby="lesson-title" className="space-y-14 lg:space-y-16">
      <div>
        <QueryLink
          href="/demo/learn"
          className="-ml-1 inline-flex min-h-11 items-center gap-2 rounded-full px-1 text-sm text-muted-foreground transition-colors duration-150 hover:text-foreground"
        >
          <ArrowLeft aria-hidden="true" className="size-3.5" strokeWidth={1.75} />
          All lessons
        </QueryLink>
        <div className="mt-6 max-w-3xl">
          <p className="t-label flex flex-wrap items-center gap-3 text-muted-foreground">
            <span aria-hidden="true" className="h-[2px] w-6 shrink-0 bg-foreground" />
            <span>
              Lesson {String(index + 1).padStart(2, '0')} of {lessons.length} · {lesson.minutes} min read
            </span>
            {completed && (
              <Tag size="sm" tone="success">
                Done
              </Tag>
            )}
          </p>
          <h1 id="lesson-title" className="mt-5 text-[clamp(2.125rem,4.4vw,3.75rem)] leading-[1.0] font-medium tracking-[-0.04em] text-balance">
            {lesson.title}
          </h1>
          <p className="mt-5 max-w-[56ch] text-[clamp(1.0625rem,1.4vw,1.25rem)] leading-[1.45] text-pretty text-muted-foreground">{lesson.summary}</p>
        </div>
      </div>

      <div className="grid gap-12 lg:grid-cols-12 lg:gap-x-8">
        <div className="min-w-0 space-y-12 lg:col-span-7">
          <div className="space-y-5 text-[17px] leading-[1.65] text-pretty">
            {lesson.body.map((p, i) => (
              <p key={i}>{p}</p>
            ))}
          </div>

          <div className="border-l-2 border-brand pl-5">
            <p className="t-label text-muted-foreground">Remember</p>
            <p className="mt-2 text-[clamp(1.25rem,1.9vw,1.5rem)] leading-[1.3] font-medium tracking-[-0.015em] text-pretty">{lesson.takeaway}</p>
          </div>

          <div className="lg:hidden">
            <InYourNumbers personal={personal} name={persona.kind === 'business' ? persona.name : persona.name.split(' ')[0]} />
          </div>

          <LessonWidget key={`${persona.id}-${lesson.id}`} id={lesson.id} />

          {question && <SelfCheck key={`q-${persona.id}-${lesson.id}`} question={question} />}

          <div className="flex flex-wrap items-center gap-3 border-t border-border pt-6">
            {completed ? (
              <span className="inline-flex min-h-11 items-center gap-2 text-sm text-success">
                <Check aria-hidden="true" className="size-4" />
                Marked as done
              </span>
            ) : (
              <Button size="lg" onClick={() => actions.completeLesson(lesson.id)}>
                Mark as done
              </Button>
            )}
            <Button asChild variant="outline" size="lg">
              <Link href={lesson.tryIt.href}>{lesson.tryIt.label}</Link>
            </Button>
            <QueryLink
              href={`/demo/learn?lesson=${next.lesson.id}`}
              className="group inline-flex min-h-11 w-full items-center text-sm font-medium transition-colors duration-200 hover:text-brand sm:ml-auto sm:w-auto"
            >
              <span aria-hidden="true" className="h-[2px] w-8 shrink-0 origin-left scale-x-50 bg-current transition-transform duration-250 ease-out group-hover:scale-x-100 motion-reduce:transition-none" />
              <span className="ml-3 -translate-x-4 transition-transform duration-250 ease-out group-hover:translate-x-0 motion-reduce:transition-none">Next: {next.lesson.title}</span>
            </QueryLink>
          </div>
        </div>

        <aside className="hidden lg:col-span-4 lg:col-start-9 lg:block">
          <div className="sticky top-[calc(var(--demo-topbar-h)+2rem)]">
            <InYourNumbers personal={personal} name={persona.kind === 'business' ? persona.name : persona.name.split(' ')[0]} />
          </div>
        </aside>
      </div>
    </article>
  )
}

function InYourNumbers({ personal, name }: { personal: string; name: string }) {
  return (
    <div className="rounded-md border border-border bg-card p-5 sm:p-6">
      <p className="t-label flex items-center justify-between gap-3 text-muted-foreground">
        <span>In your numbers</span>
        <span className="text-foreground">{name}</span>
      </p>
      <p className="mt-4 text-[15px] leading-relaxed text-pretty">{personal}</p>
    </div>
  )
}
