import { cameraAt, createCamera, projectPoint, viewMatrix, type Camera, type Projected } from '@/lib/field/camera'
import type { FieldDataset, FieldStats } from '@/lib/field/data'
import { allLayouts, selectDashes, STATE_COUNT, STRIDE, type FieldDashes, type FieldLayout } from '@/lib/field/layouts'

import { readColors, watchTheme, type FieldColors } from './theme'

export type FieldTier = 'full' | 'lite' | 'static'

/** A rectangle in CSS pixels, relative to the viewport (like `getBoundingClientRect`). */
export interface FieldRect {
  x: number
  y: number
  width: number
  height: number
}

export interface FieldSnapshot {
  ready: boolean
  stats: FieldStats | null
  tier: FieldTier
  /** The state the field is showing or heading to, rounded; drives captions. */
  step: number
  /** Bumped whenever layouts are rebuilt (new aspect, new data). */
  layoutsVersion: number
  layouts: FieldLayout[] | null
  /** A frame has been drawn (WebGL or 2D) since the data arrived. */
  drawn: boolean
}

export interface SetStateOptions {
  /**
   * Show the state at once, without the flight through the states in between (a reload or a
   * deep link far down the page). Default: true for the first call and for any call before the
   * first frame is drawn, false after.
   */
  immediate?: boolean
}

/** Default height (CSS px) of the band under the site header that the drifting field fades out of. */
export const DEFAULT_TOP_FADE = 76

export interface FieldPair {
  from: number
  to: number
  t: number
}

export interface HoverInfo {
  rowIndex: number
  x: number
  y: number
}

const MAX_EXCLUSIONS = 4
const TRAIL = 6

const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v))
const damp = (current: number, target: number, lambda: number, dt: number) => current + (target - current) * (1 - Math.exp(-lambda * dt))

export interface ControllerOptions {
  /** Drives a single canvas that is not the full viewport (a figure plate). */
  local?: boolean
  /** Gentle camera sway, for figure plates. */
  idle?: boolean
  /** Show one state only: the field sorts itself into it once, on first view. */
  fixed?: number
  /** Band at the top of the canvas (CSS px) the drifting field fades out of. Default 76, or 0 for `local`. */
  topFade?: number
}

/**
 * Everything the field needs between frames: what the host asked for (state, stage,
 * exclusions, hold), what the pointer and scroll are doing, the camera, and the data.
 * It never touches React; components subscribe to it.
 */
export class FieldController {
  readonly local: boolean
  readonly idle: boolean
  readonly fixed: number | null
  private intro = 0

  // host input
  private target = 0
  private holdOn = false
  private stageRect: FieldRect | null = null
  private stageEl: Element | null = null
  private holdStageRect: FieldRect | null = null
  private holdStageEl: Element | null = null
  private exclusionRects: FieldRect[] = []
  private exclusionEls = new Set<Element>()
  private stateCalls = 0
  /** CSS px at the top of the canvas the drifting field stays out of (the site header). */
  topFade = DEFAULT_TOP_FADE

  // animated values
  value = 0
  holdValue = 0
  tiltX = 0
  tiltY = 0
  scroll = 0
  time = 0
  fps = 0
  readonly pair: FieldPair = { from: 0, to: 1, t: 0 }

  // canvas-local CSS px
  width = 1
  height = 1
  canvasLeft = 0
  canvasTop = 0
  readonly stage = { x: 0, y: 0, width: 1, height: 1 }
  /** x0, y0, x1, y1 per rect, canvas-local CSS px. */
  readonly exclusions = new Float32Array(MAX_EXCLUSIONS * 4)
  exclusionCount = 0
  /** x, y, strength per trail point, canvas-local CSS px. */
  readonly trail = new Float32Array(TRAIL * 3)
  pointerInside = false
  private pointerX = -1e4
  private pointerY = -1e4
  private pointerMoved = false
  private lastTrail = 0
  private coarse = false

  // camera
  readonly camFg: Camera = createCamera()
  readonly camBg: Camera = createCamera()
  readonly viewFg = new Float32Array(16)
  readonly viewBg = new Float32Array(16)

  // data
  data: FieldDataset | null = null
  dashes: FieldDashes | null = null
  layouts: FieldLayout[] | null = null
  private layoutKey = NaN
  private layoutCache = new Map<number, FieldLayout[]>()
  colors: FieldColors | null = null
  colorsVersion = 0

  hover: HoverInfo | null = null
  private hoverListeners = new Set<(h: HoverInfo | null) => void>()

  private snapshot: FieldSnapshot = { ready: false, stats: null, tier: 'full', step: 0, layoutsVersion: 0, layouts: null, drawn: false }
  private listeners = new Set<() => void>()
  private frameListeners = new Set<(c: FieldController, dt: number) => void>()
  private raf = 0
  private last = 0
  private fpsFrames = 0
  private fpsTime = 0
  private visible = true
  private inView = true
  private lastScrollY = 0
  private cleanup: (() => void)[] = []
  private backgroundShare = 1

  constructor(opts: ControllerOptions = {}) {
    this.local = !!opts.local
    this.idle = !!opts.idle
    this.fixed = opts.fixed ?? null
    this.topFade = Math.max(0, opts.topFade ?? (this.local ? 0 : DEFAULT_TOP_FADE))
    if (this.fixed !== null) this.publish({ step: this.fixed })
  }

  // ---------------------------------------------------------------------------
  // Host API

  /**
   * 0…6; integers are settled figures, fractions are flights between them. The first call, and
   * any call before the first frame is drawn, lands at once (see `SetStateOptions`).
   */
  setState = (value: number, opts?: SetStateOptions) => {
    this.target = clamp(Number.isFinite(value) ? value : 0, 0, STATE_COUNT - 1)
    const immediate = opts?.immediate ?? (this.stateCalls === 0 || !this.snapshot.drawn)
    this.stateCalls++
    if (immediate || this.snapshot.tier === 'static') {
      this.value = this.target
      // publish now, so captions and labels agree with the figure on the very first frame
      if (this.fixed === null && this.holdValue === 0 && Math.round(this.target) !== this.snapshot.step) this.publish({ step: Math.round(this.target) })
    }
  }

  /** Shows a state at once, without flying through the states in between. */
  jump = (value: number) => this.setState(value, { immediate: true })

  /** Band at the top of the canvas (CSS px) the drifting field fades out of; 0 turns it off. */
  setTopFade = (px: number) => {
    this.topFade = Math.max(0, Number.isFinite(px) ? px : 0)
  }

  /** Renderers call this after drawing a frame. */
  markDrawn() {
    if (!this.snapshot.drawn && this.snapshot.ready) this.publish({ drawn: true })
  }

  getState = () => this.target

  /** Where the figure should sit, in viewport CSS px. `null` = the whole canvas. */
  setStage = (rect: FieldRect | DOMRect | null) => {
    this.stageRect = rect ? { x: rect.x, y: rect.y, width: rect.width, height: rect.height } : null
  }

  /** Track an element's box as the stage every frame (sticky stages, resizes). */
  trackStage = (el: Element | null) => {
    this.stageEl = el
  }

  /** Where "hold to sort" builds its columns, in viewport CSS px. `null` = the whole canvas. */
  setHoldStage = (rect: FieldRect | DOMRect | null) => {
    this.holdStageRect = rect ? { x: rect.x, y: rect.y, width: rect.width, height: rect.height } : null
  }

  /** Track an element's box as the hold-to-sort stage. */
  trackHoldStage = (el: Element | null) => {
    this.holdStageEl = el
  }

  /** Viewport rects the drifting field flows around (a headline block, say). */
  setExclusions = (rects: readonly (FieldRect | DOMRect)[]) => {
    this.exclusionRects = rects.slice(0, MAX_EXCLUSIONS).map((r) => ({ x: r.x, y: r.y, width: r.width, height: r.height }))
  }

  /** Track an element's box as an exclusion every frame. Returns an untrack function. */
  trackExclusion = (el: Element) => {
    this.exclusionEls.add(el)
    return () => {
      this.exclusionEls.delete(el)
    }
  }

  /** Hold to sort: while on, the noise sorts itself into columns in place. */
  hold = (on: boolean) => {
    this.holdOn = on
  }

  getSnapshot = () => this.snapshot

  subscribe = (fn: () => void) => {
    this.listeners.add(fn)
    return () => {
      this.listeners.delete(fn)
    }
  }

  /** Called once per animation frame while anything is listening and the field is visible. */
  onFrame = (fn: (c: FieldController, dt: number) => void) => {
    this.frameListeners.add(fn)
    this.ensureLoop()
    return () => {
      this.frameListeners.delete(fn)
    }
  }

  onHover = (fn: (h: HoverInfo | null) => void) => {
    this.hoverListeners.add(fn)
    return () => {
      this.hoverListeners.delete(fn)
    }
  }

  /** 0..1: how much a state is on screen right now (labels fade with this). */
  presence(state: number): number {
    if (this.fixed !== null) return state === this.fixed ? smoothstep(0.82, 1, this.intro) : 0
    if (this.holdValue > 0 && this.value < 0.5) {
      const h = this.holdValue
      if (state === 2) return smoothstep(0.8, 1, h)
      if (state === 0) return 1 - smoothstep(0, 0.3, h)
      return 0
    }
    return 1 - smoothstep(0.03, 0.22, Math.abs(this.value - state))
  }

  // ---------------------------------------------------------------------------
  // Setup (called by the provider / figure)

  setTier(tier: FieldTier) {
    if (tier === this.snapshot.tier && this.dashes) return
    this.backgroundShare = tier === 'lite' ? 0.4 : 1
    this.coarse = tier === 'lite'
    if (tier === 'static') this.value = this.target
    this.publish({ tier })
    if (this.data) this.setData(this.data)
  }

  setData(data: FieldDataset) {
    this.data = data
    this.dashes = selectDashes(data, this.backgroundShare)
    this.layoutKey = NaN
    this.layoutCache.clear()
    this.layouts = null
    this.ensureLayouts()
    this.publish({ ready: true, stats: data.stats, drawn: false })
  }

  setInView(inView: boolean) {
    this.inView = inView
    this.ensureLoop()
  }

  /** Window listeners: pointer, scroll, visibility, theme. Returns a teardown. */
  attach(canvas?: HTMLElement | null): () => void {
    const onMove = (e: PointerEvent) => {
      if (e.pointerType === 'touch') return
      if (canvas && this.local) {
        const r = canvas.getBoundingClientRect()
        this.canvasLeft = r.left
        this.canvasTop = r.top
      }
      this.pointerX = e.clientX - this.canvasLeft
      this.pointerY = e.clientY - this.canvasTop
      this.pointerInside = this.pointerX >= 0 && this.pointerY >= 0 && this.pointerX <= this.width && this.pointerY <= this.height
      this.pointerMoved = true
    }
    const onLeave = () => {
      this.pointerInside = false
      this.pointerMoved = true
    }
    const onVisibility = () => {
      this.visible = document.visibilityState === 'visible'
      this.ensureLoop()
    }
    const onTheme = () => {
      this.colors = readColors()
      this.colorsVersion++
    }
    window.addEventListener('pointermove', onMove, { passive: true })
    document.documentElement.addEventListener('pointerleave', onLeave)
    document.addEventListener('visibilitychange', onVisibility)
    const unwatch = watchTheme(onTheme)
    onTheme()
    this.lastScrollY = window.scrollY
    this.cleanup.push(() => {
      window.removeEventListener('pointermove', onMove)
      document.documentElement.removeEventListener('pointerleave', onLeave)
      document.removeEventListener('visibilitychange', onVisibility)
      unwatch()
    })
    this.ensureLoop()
    return () => this.dispose()
  }

  dispose() {
    cancelAnimationFrame(this.raf)
    this.raf = 0
    this.cleanup.forEach((fn) => fn())
    this.cleanup = []
  }

  /** Canvas size in CSS px, and its offset in the viewport. */
  setCanvasBox(width: number, height: number, left = 0, top = 0) {
    this.width = Math.max(1, width)
    this.height = Math.max(1, height)
    this.canvasLeft = left
    this.canvasTop = top
  }

  // ---------------------------------------------------------------------------
  // Frame

  private ensureLoop() {
    const run = this.visible && this.inView && this.frameListeners.size > 0
    if (run && !this.raf) {
      this.last = performance.now()
      this.raf = requestAnimationFrame(this.tick)
    } else if (!run && this.raf) {
      cancelAnimationFrame(this.raf)
      this.raf = 0
    }
  }

  private tick = (now: number) => {
    this.raf = requestAnimationFrame(this.tick)
    const dt = Math.min(0.05, Math.max(0, (now - this.last) / 1000))
    this.last = now
    this.fpsFrames++
    this.fpsTime += dt
    if (this.fpsTime >= 0.5) {
      this.fps = this.fpsFrames / this.fpsTime
      this.fpsFrames = 0
      this.fpsTime = 0
    }
    this.step(dt)
    for (const fn of this.frameListeners) fn(this, dt)
  }

  private step(dt: number) {
    const staticTier = this.snapshot.tier === 'static'
    this.time += dt

    // state, smoothed against scroll jitter
    if (staticTier) this.value = this.target
    else {
      this.value = damp(this.value, this.target, 9, dt)
      if (Math.abs(this.value - this.target) < 1e-4) this.value = this.target
    }
    const holdable = this.value < 0.5
    const holdTarget = this.holdOn && holdable ? 1 : 0
    if (staticTier) this.holdValue = holdTarget
    else if (this.holdValue < holdTarget) this.holdValue = Math.min(holdTarget, this.holdValue + dt / 1.25)
    else this.holdValue = Math.max(holdTarget, this.holdValue - dt / 0.95)

    if (this.fixed !== null) {
      // a plate sorts itself once, straight from the noise into its figure
      this.intro = staticTier ? 1 : Math.min(1, this.intro + dt / 2.2)
      this.pair.from = 0
      this.pair.to = this.fixed === 0 ? 1 : this.fixed
      this.pair.t = this.fixed === 0 ? 0 : this.intro
    } else if (this.holdValue > 0 && holdable) {
      this.pair.from = 0
      this.pair.to = 2
      this.pair.t = this.holdValue
    } else {
      const from = Math.min(STATE_COUNT - 2, Math.floor(this.value))
      this.pair.from = from
      this.pair.to = from + 1
      this.pair.t = clamp(this.value - from, 0, 1)
    }

    // stage and exclusions
    this.readStage()
    this.readExclusions()
    this.ensureLayouts()

    // pointer: tilt and a wake that relaxes
    const motion = !staticTier && !this.coarse
    let tx = 0
    let ty = 0
    if (motion && this.pointerInside) {
      tx = (this.pointerX / this.width - 0.5) * 2 * 3.2
      ty = (this.pointerY / this.height - 0.5) * 2 * 2.2
    }
    if (this.idle && !staticTier) {
      tx += Math.sin(this.time * 0.21) * 1.6
      ty += Math.sin(this.time * 0.17 + 1.3) * 0.9
    }
    this.tiltX = damp(this.tiltX, tx, 2.6, dt)
    this.tiltY = damp(this.tiltY, ty, 2.6, dt)
    this.updateTrail(dt, motion)

    // scroll velocity, for the streaks
    if (!this.local) {
      const y = window.scrollY
      const v = dt > 0 ? (y - this.lastScrollY) / dt : 0
      this.lastScrollY = y
      this.scroll = damp(this.scroll, motion || this.snapshot.tier === 'lite' ? clamp(v / 2600, -1, 1) : 0, 7, dt)
    }

    // cameras
    cameraAt(this.pair.from, this.pair.to, this.pair.t, this.tiltX, this.tiltY, this.camFg)
    viewMatrix(this.camFg, this.viewFg)
    cameraAt(0, 1, 0, this.tiltX * 0.5, this.tiltY * 0.5, this.camBg)
    viewMatrix(this.camBg, this.viewBg)

    if (this.pointerMoved || this.hover) this.updateHover()
    this.pointerMoved = false

    const step = this.fixed !== null ? this.fixed : this.holdValue > 0.5 && holdable ? 2 : Math.round(this.target)
    if (step !== this.snapshot.step) this.publish({ step })
  }

  private readStage() {
    // hold to sort happens where the visitor is, not on the story's stage
    const holding = this.fixed === null && this.pair.from === 0 && this.pair.to === 2
    const el = holding ? this.holdStageEl : this.stageEl
    const r = holding ? this.holdStageRect : this.stageRect
    let x = 0
    let y = 0
    let w = 0
    let h = 0
    if (el) {
      const b = el.getBoundingClientRect()
      x = b.x
      y = b.y
      w = b.width
      h = b.height
    } else if (r) {
      x = r.x
      y = r.y
      w = r.width
      h = r.height
    }
    if (this.local || w < 2 || h < 2) {
      this.stage.x = 0
      this.stage.y = 0
      this.stage.width = this.width
      this.stage.height = this.height
    } else {
      this.stage.x = x - this.canvasLeft
      this.stage.y = y - this.canvasTop
      this.stage.width = w
      this.stage.height = h
    }
  }

  private addExclusion(x: number, y: number, w: number, h: number) {
    const n = this.exclusionCount
    if (n >= MAX_EXCLUSIONS || w <= 0 || h <= 0) return
    const o = n * 4
    this.exclusions[o] = x - this.canvasLeft
    this.exclusions[o + 1] = y - this.canvasTop
    this.exclusions[o + 2] = x + w - this.canvasLeft
    this.exclusions[o + 3] = y + h - this.canvasTop
    this.exclusionCount = n + 1
  }

  private readExclusions() {
    this.exclusionCount = 0
    for (const r of this.exclusionRects) this.addExclusion(r.x, r.y, r.width, r.height)
    for (const el of this.exclusionEls) {
      const b = el.getBoundingClientRect()
      if (b.bottom > 0 && b.top < this.height + this.canvasTop) this.addExclusion(b.x, b.y, b.width, b.height)
    }
    for (let k = this.exclusionCount * 4; k < this.exclusions.length; k++) this.exclusions[k] = 0
  }

  private updateTrail(dt: number, motion: boolean) {
    const decay = Math.exp(-dt / 0.6)
    for (let k = 1; k < TRAIL; k++) this.trail[k * 3 + 2] *= decay
    const head = motion && this.pointerInside
    this.trail[0] = this.pointerX
    this.trail[1] = this.pointerY
    this.trail[2] = damp(this.trail[2], head ? 0.75 : 0, 5, dt)
    if (!head) return
    const lx = this.trail[3]
    const ly = this.trail[4]
    this.lastTrail += dt
    if (Math.hypot(this.pointerX - lx, this.pointerY - ly) > 36 || this.lastTrail > 0.12) {
      this.lastTrail = 0
      if (Math.hypot(this.pointerX - lx, this.pointerY - ly) < 4) return
      for (let k = TRAIL - 1; k > 1; k--) {
        this.trail[k * 3] = this.trail[(k - 1) * 3]
        this.trail[k * 3 + 1] = this.trail[(k - 1) * 3 + 1]
        this.trail[k * 3 + 2] = this.trail[(k - 1) * 3 + 2]
      }
      this.trail[3] = this.pointerX
      this.trail[4] = this.pointerY
      this.trail[5] = 1
    }
  }

  private ensureLayouts() {
    if (!this.dashes) return
    const aspect = this.stage.width / this.stage.height
    const compact = this.stage.width < 760
    // rebuild in ~4 % steps of aspect, never per pixel of a resize
    const step = Math.round(Math.log(clamp(aspect, 0.4, 3.5)) * 24)
    const key = step * 2 + (compact ? 1 : 0)
    if (key === this.layoutKey && this.layouts) return
    this.layoutKey = key
    // the story stage and the hold stage take turns; keep both sets around
    let layouts = this.layoutCache.get(key)
    if (!layouts) {
      layouts = allLayouts(this.dashes, Math.exp(step / 24), { compact })
      this.layoutCache.set(key, layouts)
      if (this.layoutCache.size > 3) this.layoutCache.delete(this.layoutCache.keys().next().value!)
    }
    this.layouts = layouts
    this.publish({ layoutsVersion: this.snapshot.layoutsVersion + 1, layouts: this.layouts })
  }

  /** Stage-space x, y → canvas CSS px for a settled frontal figure. */
  stageToCanvas(x: number, y: number, out: { x: number; y: number }) {
    const a = this.layouts?.[0]?.aspect ?? this.stage.width / this.stage.height
    out.x = this.stage.x + ((x / a + 1) / 2) * this.stage.width
    out.y = this.stage.y + ((1 - y) / 2) * this.stage.height
    return out
  }

  private projected: Projected = { x: 0, y: 0, depth: 0 }

  /** Nearest foreground dash to the pointer in a settled figure, for the row tooltip. */
  private updateHover() {
    let bestRow = -1
    let bestX = 0
    let bestY = 0
    const k = this.fixed ?? Math.round(this.value)
    const settled = this.fixed !== null ? this.intro >= 1 && k >= 1 && k <= 5 : Math.abs(this.value - k) < 0.02 && this.holdValue === 0 && k >= 1 && k <= 5
    if (settled && this.pointerInside && this.layouts && this.dashes && !this.coarse && this.snapshot.tier !== 'static') {
      const l = this.layouts[k]
      const aspect = this.stage.width / this.stage.height
      let best = 12 * 12
      for (let i = 0; i < this.dashes.foreground; i++) {
        const o = i * STRIDE
        if (l.targets[o + 7] !== 0 || l.targets[o + 5] < 0.05) continue
        const p = projectPoint(this.viewFg, this.camFg.fov, aspect, l.targets[o], l.targets[o + 1], l.targets[o + 2], this.projected)
        if (p.depth <= 0) continue
        const sx = this.stage.x + (p.x * 0.5 + 0.5) * this.stage.width
        const sy = this.stage.y + (0.5 - p.y * 0.5) * this.stage.height
        // distance to the dash as a segment, not just its centre
        const half = (l.targets[o + 4] / 2 / (aspect * 2)) * this.stage.width * (3 / p.depth)
        const c = Math.cos(l.targets[o + 3])
        const s = -Math.sin(l.targets[o + 3])
        const dx = this.pointerX - sx
        const dy = this.pointerY - sy
        const along = clamp(dx * c + dy * s, -half, half)
        const ex = dx - along * c
        const ey = dy - along * s
        const d2 = ex * ex + ey * ey
        if (d2 < best) {
          best = d2
          bestRow = this.dashes.rows[i]
          bestX = sx + this.canvasLeft
          bestY = sy + this.canvasTop
        }
      }
    }
    if (bestRow >= 0 && this.hover?.rowIndex === bestRow) {
      this.hover.x = bestX
      this.hover.y = bestY
      return
    }
    const next = bestRow >= 0 ? { rowIndex: bestRow, x: bestX, y: bestY } : null
    if (!next && !this.hover) return
    this.hover = next
    for (const fn of this.hoverListeners) fn(next)
  }

  private publish(patch: Partial<FieldSnapshot>) {
    this.snapshot = { ...this.snapshot, ...patch }
    for (const fn of this.listeners) fn()
  }
}

function smoothstep(a: number, b: number, x: number) {
  const t = clamp((x - a) / (b - a), 0, 1)
  return t * t * (3 - 2 * t)
}
