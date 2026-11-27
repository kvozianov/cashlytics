"use client"

import { Fragment, useEffect, useState } from "react"
import { cn } from "@/lib/utils"

export type IndexItem = { id: string; n: string; title: string; group?: string }

/**
 * The sticky contents column. The module being read is marked with a dash;
 * the dash hands over to the next one as you scroll.
 */
export function ServicesIndex({ items }: { items: IndexItem[] }) {
  const [active, setActive] = useState<string | null>(null)

  useEffect(() => {
    const visible = new Map<string, boolean>()
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) visible.set(e.target.id, e.isIntersecting)
        // the first module (in page order) crossing the reading line wins
        const current = items.find((item) => visible.get(item.id))
        if (current) setActive(current.id)
      },
      { rootMargin: "-38% 0px -58% 0px" },
    )
    for (const item of items) {
      const el = document.getElementById(item.id)
      if (el) io.observe(el)
    }
    return () => io.disconnect()
  }, [items])

  return (
    <nav aria-label="Services on this page">
      <p className="t-label flex items-baseline justify-between border-t border-b border-t-border border-b-border-strong pt-5 pb-3 text-muted-foreground">
        <span>Index</span>
        <span>{String(items.length).padStart(2, "0")}</span>
      </p>
      <ol>
        {items.map((item, i) => {
          const on = item.id === active
          const groupStart = item.group && item.group !== items[i - 1]?.group
          return (
            <Fragment key={item.id}>
              {groupStart && (
                <li aria-hidden="true" className="t-label pt-6 pb-1 text-muted-foreground first:pt-4">
                  {item.group}
                </li>
              )}
              <li>
                <a
                  href={`#${item.id}`}
                  aria-current={on ? "location" : undefined}
                  className={cn(
                    "group flex min-h-11 items-center gap-3 border-b border-border transition-colors duration-200",
                    on ? "text-foreground" : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  <span className="relative flex w-14 shrink-0 items-center">
                    <span
                      aria-hidden="true"
                      className={cn(
                        "absolute left-0 h-[2px] w-6 origin-left bg-brand transition-transform duration-300 ease-out",
                        on ? "scale-x-100" : "scale-x-0",
                      )}
                    />
                    <span
                      className={cn(
                        "t-label transition-transform duration-300 ease-out",
                        on ? "translate-x-8" : "translate-x-0",
                      )}
                    >
                      {item.n}
                    </span>
                  </span>
                  <span className="text-[15px] leading-snug tracking-[-0.01em]">{item.title}</span>
                </a>
              </li>
            </Fragment>
          )
        })}
      </ol>
    </nav>
  )
}
