'use client'

import { useEffect, useRef, useState, type ReactNode } from 'react'

import type { FieldStats } from '@/lib/field/data'
import type { FieldStateName } from '@/lib/field/layouts'
import { cn } from '@/lib/utils'

import { FieldContext, STATE_INDEX, useFieldSnapshot } from './context'
import { FieldController, type FieldTier } from './controller'
import { captionText, FieldCaption, type FieldCaptionText } from './field-caption'
import { FieldLabels } from './field-labels'
import { FieldSurface } from './field-surface'
import { FieldTooltip } from './field-tooltip'
import { detectTier, loadData } from './support'

/** What a plate knows once it has drawn: its tier, the figures and its caption. */
export interface FieldFigureInfo {
  state: FieldStateName
  tier: FieldTier
  stats: FieldStats
  caption: FieldCaptionText
}

export interface FieldFigureProps {
  state: FieldStateName
  date?: string
  /** Show the HTML labels over the figure. Default true. */
  labels?: boolean
  /**
   * The `FIG. n — …` caption under the plate. Default true. Pass a function to render your own
   * caption from the plate's figures (it gets `null` until the data is there).
   */
  caption?: boolean | ((info: FieldFigureInfo | null) => ReactNode)
  /**
   * Called once the first frame has actually been drawn on the plate (WebGL or 2D), with the
   * plate's tier, figures and caption. Called again only if the data changes (a new `date`).
   */
  onReady?: (info: FieldFigureInfo) => void
  tier?: FieldTier
  className?: string
  /** Classes for the plate box; give it a size or an aspect ratio. Default `aspect-[4/3]`. */
  plateClassName?: string
}

/**
 * A small, self-contained plate showing one state: its own canvas, gentle idle motion,
 * a pointer tilt. It loads when it first scrolls near the viewport and pauses off-screen.
 */
export function FieldFigure({ state, date, labels = true, caption = true, onReady, tier, className, plateClassName }: FieldFigureProps) {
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
        {typeof caption === 'function' ? (
          <FigureInfo state={state}>{caption}</FigureInfo>
        ) : (
          caption && (
            <figcaption>
              <FieldCaption />
            </figcaption>
          )
        )}
      </figure>
      <FieldTooltip />
      {onReady && <ReadySignal state={state} onReady={onReady} />}
    </FieldContext.Provider>
  )
}

function useFigureInfo(state: FieldStateName): FieldFigureInfo | null {
  const { ready, drawn, stats, tier } = useFieldSnapshot()
  if (!ready || !drawn || !stats) return null
  return { state, tier, stats, caption: captionText(STATE_INDEX[state], stats) }
}

function FigureInfo({ state, children }: { state: FieldStateName; children: (info: FieldFigureInfo | null) => ReactNode }) {
  return <>{children(useFigureInfo(state))}</>
}

function ReadySignal({ state, onReady }: { state: FieldStateName; onReady: (info: FieldFigureInfo) => void }) {
  const info = useFigureInfo(state)
  const callback = useRef(onReady)
  const sent = useRef<FieldStats | null>(null)
  useEffect(() => {
    callback.current = onReady
  }, [onReady])
  useEffect(() => {
    if (!info || sent.current === info.stats) return
    sent.current = info.stats
    callback.current(info)
  }, [info])
  return null
}
