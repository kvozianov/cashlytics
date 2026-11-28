'use client'

import { createContext, useContext, useEffect, useMemo, useSyncExternalStore, type RefObject } from 'react'

import type { FieldStateName } from '@/lib/field/layouts'

import type { FieldController, FieldRect, FieldSnapshot, FieldTier, SetStateOptions } from './controller'

export const FieldContext = createContext<FieldController | null>(null)

export function useFieldController(): FieldController {
  const c = useContext(FieldContext)
  if (!c) throw new Error('Field components need a <FieldProvider> (or a <FieldFigure>) above them.')
  return c
}

const SERVER: FieldSnapshot = { ready: false, stats: null, tier: 'static', step: 0, layoutsVersion: 0, layouts: null, drawn: false }

export function useFieldSnapshot(): FieldSnapshot {
  const c = useFieldController()
  return useSyncExternalStore(c.subscribe, c.getSnapshot, () => SERVER)
}

export interface FieldApi {
  /**
   * 0…6 (noise … mark). Integers are settled figures, fractions are flights. The first call
   * (and any call before the first frame is drawn) lands at once; pass `{ immediate: true }`
   * to land at once later, or `{ immediate: false }` to always fly.
   */
  setState: (value: number, opts?: SetStateOptions) => void
  /** Shows a state at once, without flying through the states in between. */
  jump: (value: number) => void
  /** Height (CSS px) of the band under the top of the viewport the drifting field fades out of. */
  setTopFade: (px: number) => void
  /** The viewport rect the figure should occupy; `null` for the whole canvas. */
  setStage: (rect: FieldRect | DOMRect | null) => void
  /** Viewport rects the drifting field flows around. */
  setExclusions: (rects: readonly (FieldRect | DOMRect)[]) => void
  /** Hold to sort: while on, the noise sorts itself into columns in place. */
  hold: (on: boolean) => void
  /** Where hold-to-sort builds its columns (viewport rect); `null` = the whole canvas. */
  setHoldStage: (rect: FieldRect | DOMRect | null) => void
  /** Follow an element's box as the hold-to-sort stage. Pass null to stop. */
  trackHoldStage: (el: Element | null) => void
  /** Follow an element's box as the stage, every frame. Pass null to stop. */
  trackStage: (el: Element | null) => void
  /** Follow an element's box as an exclusion, every frame. Returns a stop function. */
  trackExclusion: (el: Element) => () => void
  ready: boolean
  /** A frame has been drawn (WebGL or 2D) since the data arrived. */
  drawn: boolean
  stats: FieldSnapshot['stats']
  tier: FieldTier
  /** The state shown or being flown to, rounded. */
  step: number
  /** Pause the field (false) when the page covers it entirely; it also pauses in hidden tabs. */
  setActive: (on: boolean) => void
  /** Frames per second over the last half second. */
  getFps: () => number
}

/** The field's control surface. Functions are stable; the rest re-renders only when it changes. */
export function useField(): FieldApi {
  const c = useFieldController()
  const snap = useFieldSnapshot()
  return useMemo(
    () => ({
      setState: c.setState,
      jump: c.jump,
      setTopFade: c.setTopFade,
      setStage: c.setStage,
      setExclusions: c.setExclusions,
      hold: c.hold,
      setHoldStage: c.setHoldStage,
      trackHoldStage: c.trackHoldStage,
      trackStage: c.trackStage,
      trackExclusion: c.trackExclusion,
      ready: snap.ready,
      drawn: snap.drawn,
      stats: snap.stats,
      tier: snap.tier,
      step: snap.step,
      setActive: (on: boolean) => c.setInView(on),
      getFps: () => c.fps,
    }),
    [c, snap],
  )
}

/** Uses an element as the stage while mounted. */
export function useFieldStage(ref: RefObject<Element | null>) {
  const c = useFieldController()
  useEffect(() => {
    c.trackStage(ref.current)
    return () => c.trackStage(null)
  }, [c, ref])
}

/** Uses an element as the hold-to-sort stage while mounted. */
export function useFieldHoldStage(ref: RefObject<Element | null>) {
  const c = useFieldController()
  useEffect(() => {
    c.trackHoldStage(ref.current)
    return () => c.trackHoldStage(null)
  }, [c, ref])
}

/** Keeps the drifting field out from under an element (a headline block) while mounted. */
export function useFieldExclusion(ref: RefObject<Element | null>) {
  const c = useFieldController()
  useEffect(() => {
    const el = ref.current
    return el ? c.trackExclusion(el) : undefined
  }, [c, ref])
}

export const STATE_INDEX: Record<FieldStateName, number> = {
  noise: 0,
  statement: 1,
  sorted: 2,
  setAside: 3,
  dial: 4,
  rows: 5,
  mark: 6,
}

export function toStateIndex(state: FieldStateName | number): number {
  return typeof state === 'number' ? Math.round(state) : STATE_INDEX[state]
}
