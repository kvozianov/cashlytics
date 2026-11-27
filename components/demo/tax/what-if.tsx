'use client'

import { useMemo, useState } from 'react'
import { CartesianGrid, Line, LineChart, ReferenceLine, XAxis, YAxis } from 'recharts'

import { axisTick, ChartLegendKeys, chartColors, ChartTooltipCard, gridProps } from '@/components/demo/charts'
import { Odometer } from '@/components/system'
import { Button } from '@/components/ui/button'
import { ChartContainer, ChartTooltip, type ChartConfig } from '@/components/ui/chart'
import { money, moneyCompact, signedMoney, signedPct } from '@/lib/demo/format'
import { useDemo } from '@/lib/demo/store'
import { whatIf, type TaxEstimate } from '@/lib/demo/tax'
import type { TaxSettings } from '@/lib/demo/types'
import { cn } from '@/lib/utils'

import { Slider } from '@/components/ui/slider'
import { cumulativeSeries, type CumulativePoint } from './model'

const config = {
  tax: { label: 'Tax owed', color: chartColors.ink },
  covered: { label: 'Paid + reserve', color: chartColors.emphasis },
} satisfies ChartConfig

/** Sliders for the rest of the year, the new estimate, and tax owed vs covered month by month. */
export function WhatIf({ estimate, settings }: { estimate: TaxEstimate; settings: TaxSettings }) {
  const { state, today } = useDemo()
  const [incomePct, setIncomePct] = useState(0)
  const [extra, setExtra] = useState(0)

  const result = useMemo(() => whatIf(estimate, settings, { incomeDeltaPct: incomePct / 100, extraDeductible: extra }), [estimate, settings, incomePct, extra])
  const series = useMemo(() => cumulativeSeries(state, settings, estimate, result, today), [state, settings, estimate, result, today])
  const end = series[series.length - 1]
  const yearEndGap = (end.coveredProjected ?? end.coveredActual ?? 0) - (end.taxProjected ?? end.taxActual ?? 0)
  const currentLabel = series.find((p) => p.taxActual !== null && p.taxProjected !== null)?.label
  const changed = incomePct !== 0 || extra !== 0
  const savedByExtra = useMemo(
    () => Math.max(0, whatIf(estimate, settings, { incomeDeltaPct: incomePct / 100 }).projectedAnnualTax - result.projectedAnnualTax),
    [estimate, settings, incomePct, result],
  )

  return (
    <section aria-labelledby="whatif-title" className="@container">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <div className="space-y-1">
          <h2 id="whatif-title" className="text-lg font-medium tracking-[-0.01em]">
            What if…
          </h2>
          <p className="text-[14px] text-muted-foreground">Try a change for the rest of the year. Nothing here is saved.</p>
        </div>
        {changed && (
          <Button
            size="sm"
            variant="ghost"
            onClick={() => {
              setIncomePct(0)
              setExtra(0)
            }}
          >
            Reset
          </Button>
        )}
      </div>
      <div className="grid gap-10 border-t border-border-strong pt-6 @2xl:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)] @2xl:gap-12">
        <div className="space-y-6">
          <div className="space-y-3">
            <div className="flex items-baseline justify-between gap-3">
              <p className="text-sm font-medium">Income for the rest of the year</p>
              <span className="text-[15px] font-medium tabular-nums">{signedPct(incomePct / 100)}</span>
            </div>
            <Slider aria-label="Income for the rest of the year, change" aria-valuetext={`${incomePct > 0 ? "plus " : incomePct < 0 ? "minus " : ""}${Math.abs(incomePct)} percent`} min={-50} max={50} step={5} value={[incomePct]} onValueChange={([v]) => setIncomePct(v)} />
            <div className="t-label flex justify-between text-muted-foreground" aria-hidden="true">
              <span>−50%</span>
              <span>0</span>
              <span>+50%</span>
            </div>
          </div>
          <div className="space-y-3">
            <div className="flex items-baseline justify-between gap-3">
              <p className="text-sm font-medium">Extra deductible purchase</p>
              <span className="text-[15px] font-medium tabular-nums">{money(extra, { whole: true })}</span>
            </div>
            <Slider aria-label="Extra deductible purchase" aria-valuetext={money(extra, { whole: true })} min={0} max={10_000} step={250} value={[extra]} onValueChange={([v]) => setExtra(v)} />
            <div className="t-label flex justify-between text-muted-foreground" aria-hidden="true">
              <span>$0</span>
              <span>$10,000</span>
            </div>
          </div>

          <dl className="divide-y divide-border border-t border-border text-[14px] tabular-nums">
            <div className="flex items-baseline justify-between gap-3 py-2.5">
              <dt className="text-muted-foreground">Full-year tax, as things are</dt>
              <dd>{money(estimate.projectedAnnualTax, { whole: true })}</dd>
            </div>
            <div className="flex items-baseline justify-between gap-3 py-2.5">
              <dt className="font-medium">With your changes</dt>
              <dd className="text-xl font-medium tracking-[-0.02em]">
                <Odometer value={Math.round(result.projectedAnnualTax)} format="usd" rollOnMount={false} />
              </dd>
            </div>
            <div className="flex items-baseline justify-between gap-3 py-2.5">
              <dt className="text-muted-foreground">Difference</dt>
              <dd className={cn(result.delta > 0.5 ? 'text-destructive' : result.delta < -0.5 ? 'text-success' : 'text-muted-foreground')}>
                {Math.abs(result.delta) < 0.5 ? 'none' : signedMoney(result.delta, { whole: true })}
              </dd>
            </div>
          </dl>
          {extra > 0 && (
            <p className="text-[12.5px] text-pretty text-muted-foreground">
              Spending {money(extra, { whole: true })} saves about {money(savedByExtra, { whole: true })} of tax, so you are still{' '}
              {money(extra - savedByExtra, { whole: true })} poorer. Buy it only if the work needs it.
            </p>
          )}
        </div>

        <figure className="min-w-0">
          <figcaption className="mb-3">
            <ChartLegendKeys
              items={[
                { label: 'Tax owed so far', color: chartColors.ink, line: true },
                { label: 'Paid + in reserve', color: chartColors.emphasis, line: true },
                { label: 'Projected', color: 'var(--muted-foreground)', line: true, dashed: true },
              ]}
            />
          </figcaption>
          <ChartContainer config={config} className="aspect-auto h-56 w-full">
            <LineChart data={series} margin={{ top: 8, right: 12, bottom: 0, left: 4 }} accessibilityLayer>
              <CartesianGrid {...gridProps} />
              <XAxis dataKey="label" tickLine={false} axisLine={{ stroke: chartColors.axis }} tick={axisTick} tickMargin={8} interval="preserveStartEnd" />
              <YAxis tickLine={false} axisLine={false} tick={axisTick} width={48} tickFormatter={(v: number) => moneyCompact(v)} />
              {currentLabel && <ReferenceLine x={currentLabel} stroke="var(--muted-foreground)" strokeDasharray="2 3" label={{ value: 'TODAY', position: 'insideTopRight', ...axisTick }} />}
              <ChartTooltip cursor={{ stroke: 'var(--border-strong)', strokeWidth: 1 }} content={<SeriesTooltip />} />
              <Line dataKey="taxActual" stroke="var(--color-tax)" strokeWidth={1.75} dot={false} isAnimationActive={false} connectNulls={false} />
              <Line dataKey="taxProjected" stroke="var(--color-tax)" strokeWidth={1.75} strokeDasharray="4 4" dot={false} isAnimationActive={false} />
              <Line dataKey="coveredActual" stroke="var(--color-covered)" strokeWidth={1.75} dot={false} isAnimationActive={false} />
              <Line dataKey="coveredProjected" stroke="var(--color-covered)" strokeWidth={1.75} strokeDasharray="4 4" dot={false} isAnimationActive={false} />
            </LineChart>
          </ChartContainer>
          <p className={cn('mt-2 text-[12.5px]', yearEndGap < 0 ? 'text-destructive' : 'text-success')}>
            {yearEndGap < 0
              ? `At today's set-aside habit, the year ends ${money(-yearEndGap, { whole: true })} short.`
              : `At today's set-aside habit, the year ends covered with ${money(yearEndGap, { whole: true })} to spare.`}
          </p>
          <table className="sr-only">
            <caption>Tax owed and money covering it, by month</caption>
            <thead>
              <tr>
                <th scope="col">Month</th>
                <th scope="col">Tax owed</th>
                <th scope="col">Paid and in reserve</th>
              </tr>
            </thead>
            <tbody>
              {series.map((p) => (
                <tr key={p.month}>
                  <th scope="row">{p.label}</th>
                  <td>{money(p.taxActual ?? p.taxProjected ?? 0, { whole: true })}</td>
                  <td>{money(p.coveredActual ?? p.coveredProjected ?? 0, { whole: true })}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </figure>
      </div>
    </section>
  )
}

function SeriesTooltip({ active, payload }: { active?: boolean; payload?: { payload: CumulativePoint }[] }) {
  if (!active || !payload?.length) return null
  const p = payload[0].payload
  const tax = p.taxActual ?? p.taxProjected ?? 0
  const covered = p.coveredActual ?? p.coveredProjected ?? 0
  const projected = p.taxActual === null
  return (
    <ChartTooltipCard
      title={projected ? `${p.label} · projected` : p.label}
      rows={[
        { label: 'Tax owed', value: money(tax, { whole: true }), color: chartColors.ink, line: true },
        { label: 'Paid + reserve', value: money(covered, { whole: true }), color: chartColors.emphasis, line: true },
      ]}
      footer={
        <span className={cn('tabular-nums', covered < tax ? 'text-destructive' : 'text-success')}>
          {covered < tax ? `Short ${money(tax - covered, { whole: true })}` : `Covered, ${money(covered - tax, { whole: true })} to spare`}
        </span>
      }
    />
  )
}
