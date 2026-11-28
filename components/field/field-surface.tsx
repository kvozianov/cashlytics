'use client'

import { useEffect, useRef } from 'react'

import { cn } from '@/lib/utils'

import { useFieldController, useFieldSnapshot } from './context'
import type { FieldController } from './controller'
import { paintState } from './static2d'

/**
 * The drawing surface: one WebGL canvas, or two 2D canvases that cross-fade between
 * settled states. Fills its parent.
 */
export function FieldSurface({ className }: { className?: string }) {
  const c = useFieldController()
  const { ready, tier, stats } = useFieldSnapshot()
  // a fresh canvas per renderer: a disposed WebGL context cannot be reused
  const glKey = `gl-${tier}-${stats?.date ?? ''}`
  const glRef = useRef<HTMLCanvasElement>(null)
  const aRef = useRef<HTMLCanvasElement>(null)
  const bRef = useRef<HTMLCanvasElement>(null)
  const boxRef = useRef<HTMLDivElement>(null)

  // canvas size in CSS px (the renderer also checks every frame)
  useEffect(() => {
    const el = boxRef.current
    if (!el) return
    const ro = new ResizeObserver(([entry]) => {
      const r = entry.contentRect
      c.setCanvasBox(r.width, r.height, c.canvasLeft, c.canvasTop)
    })
    ro.observe(el)
    return () => ro.disconnect()
  }, [c])

  useEffect(() => {
    if (!ready || tier === 'static') return
    let disposed = false
    let off: (() => void) | undefined
    let field: { dispose: () => void } | undefined
    import('./webgl').then(({ WebGLField }) => {
      const canvas = glRef.current
      if (disposed || !canvas) return
      try {
        const gl = new WebGLField(canvas, c, { maxDpr: tier === 'lite' ? 1.5 : 2, pointer: tier === 'full' }, () => c.setTier('static'))
        field = gl
        off = c.onFrame(gl.render)
      } catch {
        c.setTier('static')
      }
    })
    return () => {
      disposed = true
      off?.()
      field?.dispose()
    }
  }, [c, ready, tier, stats])

  useEffect(() => {
    if (!ready || tier !== 'static') return
    const canvases = [aRef.current, bRef.current]
    if (!canvases[0] || !canvases[1]) return
    return c.onFrame(staticPainter(c, canvases as [HTMLCanvasElement, HTMLCanvasElement]))
  }, [c, ready, tier])

  return (
    <div ref={boxRef} aria-hidden className={cn('pointer-events-none absolute inset-0', className)}>
      {tier === 'static' ? (
        <>
          <canvas key="a" ref={aRef} className="absolute inset-0 h-full w-full opacity-0 transition-opacity duration-500 ease-out" />
          <canvas key="b" ref={bRef} className="absolute inset-0 h-full w-full opacity-0 transition-opacity duration-500 ease-out" />
        </>
      ) : (
        <canvas key={glKey} ref={glRef} className="absolute inset-0 h-full w-full" />
      )}
    </div>
  )
}

/** Redraws only when what is shown changes: the state, the theme, the size or the stage. */
function staticPainter(c: FieldController, canvases: [HTMLCanvasElement, HTMLCanvasElement]) {
  let front = -1
  let key = ''
  let lastExclusions = ''
  let since = 0
  return (ctl: FieldController, dt: number) => {
    const layouts = ctl.layouts
    if (!layouts || !ctl.colors) return
    const state = ctl.fixed ?? ctl.getSnapshot().step
    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    const w = Math.round(ctl.width)
    const h = Math.round(ctl.height)
    const stage = `${Math.round(ctl.stage.x)},${Math.round(ctl.stage.y)},${Math.round(ctl.stage.width)},${Math.round(ctl.stage.height)}`
    const next = `${state}|${ctl.getSnapshot().layoutsVersion}|${ctl.colorsVersion}|${w}x${h}@${dpr}|${state === 0 ? '' : stage}|${ctl.topFade}`
    // text the field flows around moves with scroll: follow it (in every state, the quiet
    // layer behind a figure keeps clear of the copy too), but not on every frame
    let exclusions = ''
    for (let k = 0; k < ctl.exclusionCount * 4; k++) exclusions += `${Math.round(ctl.exclusions[k] / 6)},`
    since += dt
    const exclusionsMoved = state !== 6 && exclusions !== lastExclusions && since > 0.06
    if (next === key && !exclusionsMoved) return
    since = 0
    lastExclusions = exclusions
    const crossFade = front >= 0 && next.split('|')[0] !== key.split('|')[0]
    key = next
    const target = crossFade || front < 0 ? (front + 1) % 2 : front
    const canvas = canvases[target]
    canvas.width = Math.max(1, Math.round(w * dpr))
    canvas.height = Math.max(1, Math.round(h * dpr))
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    paintState(ctx, c, layouts[state], state, dpr)
    canvas.style.opacity = '1'
    if (target !== front && front >= 0) canvases[front].style.opacity = '0'
    front = target
  }
}
