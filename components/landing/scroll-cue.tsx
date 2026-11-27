"use client"

import { motion, useReducedMotion } from "motion/react"
import { cn } from "@/lib/utils"

/** A dash that reaches out and draws back: there is more below. */
export function ScrollCue({ className }: { className?: string }) {
  const reduced = useReducedMotion()
  return (
    <p aria-hidden="true" className={cn("t-label flex items-center gap-3 text-muted-foreground", className)}>
      <span className="relative h-[2px] w-10 overflow-hidden">
        <motion.span
          className="absolute inset-0 origin-left bg-foreground"
          initial={{ scaleX: 0.3 }}
          animate={reduced ? { scaleX: 0.6 } : { scaleX: [0.3, 1, 1, 0.3], originX: [0, 0, 1, 1] }}
          transition={reduced ? { duration: 0 } : { duration: 2.6, times: [0, 0.4, 0.6, 1], ease: [0.65, 0, 0.35, 1], repeat: Infinity, repeatDelay: 0.6 }}
        />
      </span>
      Scroll
    </p>
  )
}
