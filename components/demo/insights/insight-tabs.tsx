'use client'

import { useEffect, useRef, useState } from 'react'

import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { usePersona } from '@/lib/demo/hooks'

import { Anomalies } from './anomalies'
import { ForecastSimulator } from './forecast'
import { IncomeStability } from './income-stability'
import { SubscriptionsAudit } from './subscriptions'

const ALL = [
  { id: 'subscriptions', label: 'Subscriptions' },
  { id: 'jumps', label: 'Spending jumps' },
  { id: 'stability', label: 'Income stability' },
  { id: 'forecast', label: 'Forecast' },
] as const

type TabId = (typeof ALL)[number]['id']

// A tab the persona does not have falls back to the first one when rendered.
function fromHash(): TabId | undefined {
  const h = typeof window === 'undefined' ? '' : window.location.hash.slice(1)
  return ALL.find((t) => t.id === h)?.id
}

/** The deeper analyses, one at a time. `#subscriptions`, `#jumps`, `#stability` and `#forecast` open a tab directly. */
export function InsightTabs() {
  const persona = usePersona()
  const tabs = ALL.filter((t) => t.id !== 'stability' || persona.id !== 'starter')
  const ref = useRef<HTMLElement>(null)
  const [tab, setTab] = useState<TabId>(() => fromHash() ?? 'subscriptions')
  const current = tabs.some((t) => t.id === tab) ? tab : 'subscriptions'

  // The page renders after the demo data loads, so the browser's own jump to the hash has already missed.
  useEffect(() => {
    if (fromHash()) ref.current?.scrollIntoView({ block: 'start' })
    const onHash = () => {
      const next = fromHash()
      if (next) {
        setTab(next)
        ref.current?.scrollIntoView({ block: 'start', behavior: 'smooth' })
      }
    }
    window.addEventListener('hashchange', onHash)
    return () => window.removeEventListener('hashchange', onHash)
  }, [])

  const change = (value: string) => {
    setTab(value as TabId)
    window.history.replaceState(window.history.state, '', `#${value}`)
  }

  return (
    <section ref={ref} id="more-insights" aria-labelledby="more-insights-title" className="scroll-mt-32">
      {tabs.map((t) => (
        <span key={t.id} id={t.id} aria-hidden="true" className="block scroll-mt-32" />
      ))}
      <Tabs value={current} onValueChange={change}>
        <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-4 border-t border-border pt-4">
          <h2 id="more-insights-title" className="text-xl leading-tight font-medium tracking-[-0.02em] sm:text-[1.375rem]">Look closer</h2>
          <div className="-mx-5 max-w-[calc(100%+2.5rem)] overflow-x-auto px-5 [scrollbar-width:none] sm:mx-0 sm:max-w-full sm:px-0">
            <TabsList aria-label="Analyses" className="h-11 sm:h-10">
              {tabs.map((t) => (
                <TabsTrigger key={t.id} value={t.id} className="px-4">
                  {t.label}
                </TabsTrigger>
              ))}
            </TabsList>
          </div>
        </div>
        <TabsContent value="subscriptions" className="pt-10">
          <SubscriptionsAudit />
        </TabsContent>
        <TabsContent value="jumps" className="pt-10">
          <Anomalies />
        </TabsContent>
        {persona.id !== 'starter' && (
          <TabsContent value="stability" className="pt-10">
            <IncomeStability />
          </TabsContent>
        )}
        <TabsContent value="forecast" className="pt-10">
          <ForecastSimulator />
        </TabsContent>
      </Tabs>
    </section>
  )
}
