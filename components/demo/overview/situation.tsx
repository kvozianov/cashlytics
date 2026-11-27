'use client'

import Link from 'next/link'
import { useMemo } from 'react'

import { Odometer, Tag } from '@/components/system'
import { ScoreTicks } from '@/components/demo/charts'
import { formatDate, pct } from '@/lib/demo/format'
import { useHealthScore, useKpis, usePersona, useToday, useWeakPoints } from '@/lib/demo/hooks'
import { useDemo } from '@/lib/demo/store'
import { cn } from '@/lib/utils'

import { PERIOD_WORDS, changeWords, greeting, weakPointClause } from './words'

/** Greeting, the one generated sentence, three plain figures and the health score. */
export function Situation() {
  const persona = usePersona()
  const today = useToday()
  const { state } = useDemo()
  const k = useKpis()
  const top = useWeakPoints()[0]
  const words = PERIOD_WORDS[state.period]
  const name = persona.kind === 'business' ? persona.name : persona.name.split(' ')[0]
  const hello = useMemo(() => greeting(), [])
  const isBusiness = persona.kind === 'business'
  const kept = k.income > 0 && k.net >= 0

  return (
    <section aria-labelledby="overview-greeting" className="space-y-14 lg:space-y-16">
      <div className="grid gap-10 lg:grid-cols-12 lg:gap-x-8">
        <div className="min-w-0 lg:col-span-9">
          <p className="t-label flex items-center gap-3 text-muted-foreground">
            <span aria-hidden="true" className="h-[2px] w-6 shrink-0 bg-foreground" />
            {formatDate(today, { weekday: true })}
          </p>
          <h1 id="overview-greeting" className="mt-6 text-[clamp(2.375rem,4.6vw,4rem)] leading-[0.98] font-medium tracking-[-0.04em] text-balance">
            {hello}, {name}.
          </h1>
          <p
            data-tour="overview-summary"
            className="mt-6 max-w-[34ch] text-[clamp(1.25rem,2.1vw,1.75rem)] leading-[1.3] tracking-[-0.015em] text-pretty text-foreground"
          >
            {k.income <= 0
              ? `Nothing has come in ${words.inPeriod} yet`
              : kept
                ? `${isBusiness ? persona.name : 'You'} kept ${pct(k.savingsRate)} of what came in ${words.inPeriod}`
                : `${isBusiness ? persona.name : 'You'} spent more than came in ${words.inPeriod}`}
            {top ? (
              <>
                {kept ? ', but ' : ', and '}
                <Link
                  href="/demo/insights"
                  className="text-brand underline decoration-brand/30 decoration-1 underline-offset-[0.2em] transition-[text-decoration-color] duration-200 hover:decoration-brand"
                >
                  {weakPointClause(top)}
                </Link>
                .
              </>
            ) : (
              '. Nothing urgent needs fixing.'
            )}
          </p>
        </div>
        <HealthCompact data-tour-avoid="" className="hidden lg:col-span-3 lg:flex" />
      </div>

      <dl data-tour-avoid="" className="grid gap-x-8 sm:grid-cols-3">
        <Figure label={isBusiness ? 'Took in' : 'Earned'} value={k.income} note={changeWords(k.income, k.previous.income, state.period)} />
        <Figure label="Spent" value={k.expenses} note={changeWords(k.expenses, k.previous.expenses, state.period)} />
        <Figure label={k.net >= 0 ? 'Kept' : 'Overspent'} value={Math.abs(k.net)} note={changeWords(k.net, k.previous.net, state.period)} loss={k.net < 0} />
      </dl>
    </section>
  )
}

function Figure({ label, value, note, loss }: { label: string; value: number; note: string; loss?: boolean }) {
  return (
    <div className="flex min-w-0 items-baseline justify-between gap-4 border-t border-border py-4 sm:block sm:pt-4 sm:pb-0">
      <dt className="t-label text-muted-foreground">{label}</dt>
      <dd className={cn('t-figure text-[2rem] sm:mt-5 sm:text-[clamp(2.25rem,4.2vw,3.75rem)]', loss && 'text-destructive')}>
        <Odometer value={Math.round(value)} format="usd" rollOnMount={false} />
      </dd>
      <dd className="mt-3 hidden text-sm text-muted-foreground sm:block">{note}</dd>
    </div>
  )
}

/** Score, grade and a link to Insights. Rendered once per breakpoint: in the hero on desktop, under the chart on phones. */
export function HealthCompact({ className, ...rest }: { className?: string; 'data-tour-avoid'?: string }) {
  const health = useHealthScore()
  const tone = health.score >= 70 ? 'success' : health.score >= 45 ? 'neutral' : 'destructive'
  return (
    <Link
      {...rest}
      href="/demo/insights"
      aria-label={`Financial health ${health.score} out of 100, grade ${health.grade}, ${health.label}. See what is behind it.`}
      className={cn('group flex flex-col gap-4 rounded-md lg:self-end', className)}
    >
      <span className="t-label text-muted-foreground">Financial health</span>
      <span className="flex max-w-[16rem] items-center gap-3">
        <span className="flex items-baseline gap-1.5">
          <span className="t-figure text-[2.75rem]">
            <Odometer value={health.score} rollOnMount={false} />
          </span>
          <span className="text-sm text-muted-foreground">/100</span>
        </span>
        <Tag size="sm" tone={tone} className="ml-auto">
          Grade {health.grade} · {health.label}
        </Tag>
      </span>
      <ScoreTicks value={health.score} scale={false} count={40} className="max-w-[16rem]" />
      <span className="flex min-h-6 items-center gap-3 text-sm font-medium transition-colors duration-200 group-hover:text-brand">
        <span aria-hidden="true" className="h-[2px] w-8 shrink-0 origin-left scale-x-50 bg-current transition-transform duration-250 ease-out group-hover:scale-x-100 group-focus-visible:scale-x-100 motion-reduce:transition-none" />
        <span className="-translate-x-4 transition-transform duration-250 ease-out group-hover:translate-x-0 group-focus-visible:translate-x-0 motion-reduce:transition-none">What is behind it</span>
      </span>
    </Link>
  )
}
