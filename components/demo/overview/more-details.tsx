'use client'

import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion'

import { Accounts } from './accounts'
import { Recent } from './recent'
import { Spending } from './spending'
import { Upcoming } from './upcoming'

/** Everything secondary, closed until asked for. */
export function MoreDetails() {
  return (
    <Accordion type="single" collapsible>
      <AccordionItem value="details" className="border-y border-border">
        <AccordionTrigger className="items-center py-5 hover:no-underline">
          <span className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
            <span className="text-[17px] font-medium tracking-[-0.01em]">More details</span>
            <span className="text-sm font-normal text-muted-foreground">Categories, the next 30 days, latest transactions, accounts</span>
          </span>
        </AccordionTrigger>
        <AccordionContent className="pb-12">
          <div className="grid gap-x-16 gap-y-14 pt-6 lg:grid-cols-2">
            <Spending />
            <Upcoming />
            <Recent />
            <Accounts />
          </div>
        </AccordionContent>
      </AccordionItem>
    </Accordion>
  )
}
