export type RGB = [number, number, number]

export interface FieldColors {
  ink: RGB
  brand: RGB
  background: RGB
  dark: boolean
}

/** The quiet layer's alpha on dark: light dashes on a dark ground read brighter than ink on paper. */
export const DEEP_ON_DARK = 0.7

let probe: CanvasRenderingContext2D | null = null

/** Any CSS colour the browser understands (hex, rgb(), oklch()…) → 0..1 sRGB triple. */
function parseColor(value: string, fallback: RGB): RGB {
  const v = value.trim()
  if (!v) return fallback
  if (!probe) {
    const c = document.createElement('canvas')
    c.width = c.height = 1
    probe = c.getContext('2d', { willReadFrequently: true })
  }
  if (!probe) return fallback
  probe.clearRect(0, 0, 1, 1)
  probe.fillStyle = '#000'
  probe.fillStyle = v
  probe.fillRect(0, 0, 1, 1)
  const [r, g, b] = probe.getImageData(0, 0, 1, 1).data
  return [r / 255, g / 255, b / 255]
}

const LIGHT = { ink: [11 / 255, 11 / 255, 13 / 255] as RGB, brand: [29 / 255, 43 / 255, 1] as RGB, background: [251 / 255, 251 / 255, 250 / 255] as RGB }
const DARK = { ink: [245 / 255, 245 / 255, 243 / 255] as RGB, brand: [140 / 255, 150 / 255, 1] as RGB, background: [10 / 255, 10 / 255, 11 / 255] as RGB }

export function readColors(): FieldColors {
  const root = document.documentElement
  const dark = root.classList.contains('dark')
  const base = dark ? DARK : LIGHT
  const style = getComputedStyle(root)
  return {
    dark,
    ink: parseColor(style.getPropertyValue('--foreground'), base.ink),
    brand: parseColor(style.getPropertyValue('--brand'), base.brand),
    background: parseColor(style.getPropertyValue('--background'), base.background),
  }
}

export function cssColor([r, g, b]: RGB, alpha = 1): string {
  return `rgba(${Math.round(r * 255)}, ${Math.round(g * 255)}, ${Math.round(b * 255)}, ${alpha})`
}

/** Calls `onChange` when the theme class or inline theme styles on <html> change. */
export function watchTheme(onChange: () => void): () => void {
  let frame = 0
  const schedule = () => {
    onChange()
    // and once more after any transition styles have settled
    cancelAnimationFrame(frame)
    frame = requestAnimationFrame(onChange)
  }
  const mo = new MutationObserver(schedule)
  mo.observe(document.documentElement, { attributes: true, attributeFilter: ['class', 'style', 'data-theme'] })
  const mq = window.matchMedia('(prefers-color-scheme: dark)')
  mq.addEventListener('change', schedule)
  return () => {
    cancelAnimationFrame(frame)
    mo.disconnect()
    mq.removeEventListener('change', schedule)
  }
}
