'use client'

import { Attention, CashFlow, HealthCompact, MoreDetails, Situation } from '@/components/demo/overview'

export default function OverviewPage() {
  return (
    <div className="space-y-16 lg:space-y-20">
      <Situation />
      <CashFlow />
      <HealthCompact className="border-t border-border pt-4 lg:hidden" />
      <Attention />
      <MoreDetails />
    </div>
  )
}
