'use client'

import { useEffect, useState, type ReactNode } from 'react'

import { FieldContext } from './context'
import { DEFAULT_TOP_FADE, FieldController, type FieldTier } from './controller'
import { detectTier, loadData } from './support'

export interface FieldProviderProps {
  /** Seed date `YYYY-MM-DD`; defaults to the visitor's today, like the demo. */
  date?: string
  /** Force a tier (the lab uses this); otherwise it is detected. */
  tier?: FieldTier
  /**
   * Height in CSS px of the band at the top of the viewport (the site header) that the drifting
   * field dissolves before it reaches. Default 76; 0 turns it off.
   */
  topFade?: number
  children: ReactNode
}

/** Owns the field for a page: data, state, stage, hold. Nothing here blocks first paint. */
export function FieldProvider({ date, tier, topFade = DEFAULT_TOP_FADE, children }: FieldProviderProps) {
  const [controller] = useState(() => new FieldController({ topFade }))

  useEffect(() => controller.setTopFade(topFade), [controller, topFade])

  useEffect(() => controller.attach(), [controller])

  useEffect(() => {
    if (tier) {
      controller.setTier(tier)
      return
    }
    const apply = () => controller.setTier(detectTier())
    apply()
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)')
    mq.addEventListener('change', apply)
    return () => mq.removeEventListener('change', apply)
  }, [controller, tier])

  useEffect(() => loadData(controller, date), [controller, date])

  return <FieldContext.Provider value={controller}>{children}</FieldContext.Provider>
}
