'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useState, type KeyboardEvent } from 'react'
import { Bar, CartesianGrid, ComposedChart, Line, ReferenceArea, ReferenceLine, XAxis, YAxis } from 'recharts'

import { ChartLegendKeys, ChartSummary, axisTick, chartColors, gridProps } from '@/components/demo/charts'
import { SectionHeader } from '@/components/demo/ui'
import { ChartContainer, type ChartConfig } from '@/components/ui/chart'
import { useMonthlySeries } from '@/lib/demo/hooks'
import { formatMonth, money, moneyCompact, signedMoney } from '@/lib/demo/format'
import { cn } from '@/lib/utils'

// In is the main series, out the quiet comparison; the net line (brand) appears for the month you point at.
const config: ChartConfig = {
  income: { label: 'Money in', color: chartColors.ink },
  expenses: { label: 'Money out', color: chartColors.quiet },
  net: { label: 'Net', color: chartColors.emphasis },
}

interface ChartState {
  activeTooltipIndex?: number
}

/**
 * Twelve months of money in and out. Pointing at (or tabbing to) a month adds
 * the net line and that month's numbers; click or Enter opens its transactions.
 */
export function CashFlow({ className }: { className?: string }) {
  const router = useRouter()
  const series = useMonthlySeries(12)
  const last = series.length - 1
  const [active, setActive] = useState<number | null>(null)
  const point = active === null ? null : series[Math.min(active, last)]
  const negatives = series.filter((m) => m.net < 0).length
  const worst = series.reduce((a, b) => (b.net < a.net ? b : a), series[0])
  const totalIn = series.reduce((s, m) => s + m.income, 0)
  const totalOut = series.reduce((s, m) => s + m.expenses, 0)
  const open = (i: number) => router.push(`/demo/transactions?month=${series[i].month}`)

  const onKey = (e: KeyboardEvent<HTMLDivElement>) => {
    const i = active ?? last
    if (e.key === 'ArrowRight') setActive(Math.min(last, i + 1))
    else if (e.key === 'ArrowLeft') setActive(Math.max(0, i - 1))
    else if (e.key === 'Home') setActive(0)
    else if (e.key === 'End') setActive(last)
    else if (e.key === 'Enter' || e.key === ' ') open(i)
    else if (e.key === 'Escape') setActive(null)
    else return
    e.preventDefault()
  }

  return (
    <section aria-labelledby="cashflow-title" className={cn('min-w-0', className)}>
      <SectionHeader
        id="cashflow-title"
        title="Money in and out"
        actions={
          <ChartLegendKeys
            items={[
              { label: 'In', color: chartColors.ink },
              { label: 'Out', color: chartColors.quiet },
              ...(point ? [{ label: 'Net', color: chartColors.emphasis, line: true }] : []),
            ]}
          />
        }
      />
      <div
        role="group"
        tabIndex={0}
        aria-label="Cash-flow chart. Left and right arrows pick a month; Enter opens that month's transactions."
        onKeyDown={onKey}
        onFocus={() => setActive((a) => a ?? last)}
        onBlur={() => setActive(null)}
        className="mt-8 rounded-md focus-visible:outline-offset-4"
      >
        <ChartContainer config={config} className="aspect-auto h-60 w-full sm:h-72 [&_.recharts-surface]:cursor-pointer">
          <ComposedChart
            data={series}
            margin={{ top: 8, right: 0, bottom: 0, left: 0 }}
            barGap={3}
            barCategoryGap="28%"
            onMouseMove={(s: ChartState) => {
              if (typeof s?.activeTooltipIndex === 'number') setActive(s.activeTooltipIndex)
            }}
            onMouseLeave={() => setActive(null)}
            onClick={(s: ChartState) => {
              if (typeof s?.activeTooltipIndex === 'number') open(s.activeTooltipIndex)
            }}
          >
            <CartesianGrid {...gridProps} />
            {point && <ReferenceArea x1={point.label} x2={point.label} fill={chartColors.band} fillOpacity={1} ifOverflow="visible" />}
            <XAxis
              dataKey="label"
              tickLine={false}
              axisLine={{ stroke: chartColors.axis }}
              tick={axisTick}
              interval="preserveEnd"
              minTickGap={12}
              tickMargin={10}
              // The index here counts only the ticks drawn, so match the label instead.
              tickFormatter={(v: string) => (v === series[last]?.label ? `${v}*` : v)}
            />
            <YAxis tickLine={false} axisLine={false} tick={axisTick} width={44} tickMargin={4} tickFormatter={(v: number) => moneyCompact(v)} />
            <ReferenceLine y={0} stroke={chartColors.axis} />
            <Bar dataKey="income" fill="var(--color-income)" radius={0} maxBarSize={14} isAnimationActive={false} />
            <Bar dataKey="expenses" fill="var(--color-expenses)" radius={0} maxBarSize={14} isAnimationActive={false} />
            {/* Always in the chart so the scale does not jump; only visible once a month is picked. */}
            <Line
              dataKey="net"
              type="linear"
              stroke={point ? 'var(--color-net)' : 'transparent'}
              strokeWidth={1.5}
              dot={point ? { r: 2.5, fill: 'var(--brand)', stroke: 'var(--background)', strokeWidth: 2 } : false}
              activeDot={false}
              isAnimationActive={false}
            />
          </ComposedChart>
        </ChartContainer>
      </div>
      <p aria-live="polite" className="mt-4 min-h-6 text-sm text-pretty">
        {point ? (
          <>
            <span className="font-medium">{formatMonth(point.month, { long: true, year: false })}</span>
            {point.month === series[last].month && ' so far'}: in <span className="tabular-nums">{money(point.income, { whole: true })}</span>, out{' '}
            <span className="tabular-nums">{money(point.expenses, { whole: true })}</span>, net{' '}
            <span className={cn('tabular-nums', point.net < 0 && 'text-destructive')}>{signedMoney(point.net, { whole: true })}</span>.{' '}
            <Link href={`/demo/transactions?month=${point.month}`} className="font-medium underline underline-offset-4 transition-colors hover:text-brand">
              See its transactions
            </Link>
          </>
        ) : (
          <span className="text-muted-foreground">Point at a month to see its numbers; click it to open its transactions. * This month so far.</span>
        )}
      </p>
      <ChartSummary>
        Over the last 12 months {money(totalIn, { whole: true })} came in and {money(totalOut, { whole: true })} went out. Spending was higher than income in {negatives}{' '}
        {negatives === 1 ? 'month' : 'months'}; the weakest was {formatMonth(worst.month, { long: true })} ({signedMoney(worst.net, { whole: true })}).
      </ChartSummary>
    </section>
  )
}
