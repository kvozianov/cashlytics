'use client'

import { useEffect, useRef, useState } from 'react'

import type { FieldStateName } from '@/lib/field/layouts'
import { cn } from '@/lib/utils'

import { FieldContext, STATE_INDEX } from './context'
import { FieldController, type FieldTier } from './controller'
import { FieldCaption } from './field-caption'
import { FieldLabels } from './field-labels'
import { FieldSurface } from './field-surface'
import { FieldTooltip } from './field-tooltip'
import { detectTier, loadData } from './support'

export interface FieldFigureProps {
  state: FieldStateName
  date?: string
  /** Show the HTML labels over the figure. Default true. */
  labels?: boolean
  /** Show the `FIG. n — …` caption under the plate. Default true. */
  caption?: boolean
  tier?: FieldTier
  className?: string
  /** Classes for the plate box; give it a size or an aspect ratio. Default `aspect-[4/3]`. */
  plateClassName?: string
}

/**
 * A small, self-contained plate showing one state: its own canvas, gentle idle motion,
 * a pointer tilt. It loads when it first scrolls near the viewport and pauses off-screen.
 */
export function FieldFigure({ state, date, labels = true, caption = true, tier, className, plateClassName }: FieldFigureProps) {
  const index = STATE_INDEX[state]
  const [controller] = useState(() => new FieldController({ local: true, idle: true, fixed: index }))
  const plateRef = useRef<HTMLDivElement>(null)
  const [near, setNear] = useState(false)

  useEffect(() => controller.attach(plateRef.current), [controller])

  useEffect(() => {
    controller.setTier(tier ?? detectTier())
  }, [controller, tier])

  useEffect(() => {
    const el = plateRef.current
    if (!el) return
    const io = new IntersectionObserver(
      ([entry]) => {
        controller.setInView(entry.isIntersecting)
        if (entry.isIntersecting) setNear(true)
      },
      { rootMargin: '160px 0px' },
    )
    io.observe(el)
    return () => io.disconnect()
  }, [controller])

  useEffect(() => (near ? loadData(controller, date) : undefined), [controller, date, near])

  return (
    <FieldContext.Provider value={controller}>
      <figure className={cn('space-y-3', className)}>
        <div ref={plateRef} className={cn('relative w-full overflow-hidden', plateClassName ?? 'aspect-[4/3]')}>
          <FieldSurface />
          {labels && index >= 2 && index <= 5 && <FieldLabels state={index} />}
        </div>
        {caption && (
          <figcaption>
            <FieldCaption />
          </figcaption>
        )}
      </figure>
      <FieldTooltip />
    </FieldContext.Provider>
  )
}
