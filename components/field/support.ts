import type { FieldController, FieldTier } from './controller'

let webgl: boolean | null = null

export function hasWebGL(): boolean {
  if (webgl !== null) return webgl
  try {
    const c = document.createElement('canvas')
    const ctx = c.getContext('webgl2') || c.getContext('webgl')
    webgl = !!ctx
    ;(ctx as WebGLRenderingContext | null)?.getExtension('WEBGL_lose_context')?.loseContext()
  } catch {
    webgl = false
  }
  return webgl
}

export function prefersReducedMotion(): boolean {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

function saveData(): boolean {
  const connection = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection
  return connection?.saveData === true
}

/** Static (2D, no motion) without WebGL, with reduced motion or save-data; lite on phones and coarse pointers. */
export function detectTier(): FieldTier {
  if (typeof window === 'undefined') return 'static'
  if (prefersReducedMotion() || saveData() || !hasWebGL()) return 'static'
  const coarse = window.matchMedia('(pointer: coarse)').matches || Math.min(window.innerWidth, window.screen?.width ?? Infinity) < 768
  return coarse ? 'lite' : 'full'
}

/** Builds the dataset after first paint, off the critical path. Returns a cancel function. */
export function loadData(controller: FieldController, date: string | undefined): () => void {
  let cancelled = false
  const run = () => {
    import('@/lib/field/data').then(({ buildDataset, todayISO }) => {
      if (!cancelled) controller.setData(buildDataset(date ?? todayISO()))
    })
  }
  const w = window as Window & { requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => number; cancelIdleCallback?: (id: number) => void }
  if (w.requestIdleCallback) {
    const id = w.requestIdleCallback(run, { timeout: 1200 })
    return () => {
      cancelled = true
      w.cancelIdleCallback?.(id)
    }
  }
  const id = window.setTimeout(run, 120)
  return () => {
    cancelled = true
    window.clearTimeout(id)
  }
}
