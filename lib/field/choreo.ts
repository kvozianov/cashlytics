import { STRIDE, type FieldDashes, type FieldLayout } from './layouts'

/** Share of a flight spent waiting for one's turn; the rest is travel. */
export const STAGGER = 0.58

/**
 * Per-dash start delay (0..1, scaled by STAGGER in the shader) for a flight from one layout to
 * another. Order carries meaning: the statement files in from the newest row back, columns
 * build left to right and bottom up, the dial fills clockwise, the table fills top down.
 * Dashes on their way to (or from) the quiet layer go on a loose, early schedule.
 */
export function staggerFor(from: FieldLayout, to: FieldLayout, d: FieldDashes, out: Float32Array): Float32Array {
  const lead = isFigure(to) ? to : isFigure(from) ? from : null
  const forward = lead === to
  const { minX, maxX } = extent(lead)
  for (let i = 0; i < d.count; i++) {
    const seed = d.seeds[i * 4 + 1]
    const o = i * STRIDE
    const t = lead?.targets
    const inFigure = !!t && t[o + 7] === 0 && t[o + 5] > 0.05
    if (!lead || !inFigure) {
      out[i] = seed * (forward ? 0.35 : 0.6)
      continue
    }
    const x = t[o]
    const y = t[o + 1]
    let order: number
    switch (lead.state) {
      case 'statement':
        order = i < d.foreground ? 1 - i / Math.max(1, d.foreground - 1) : seed
        break
      case 'sorted':
        order = 0.7 * norm(x, minX, maxX) + 0.3 * ((y + 1) / 2)
        break
      case 'dial': {
        const cx = lead.anchors.dial?.cx ?? 0
        const cy = lead.anchors.dial?.cy ?? 0
        const a = Math.atan2(x - cx, y - cy) // clockwise from twelve o'clock
        order = (a < 0 ? a + Math.PI * 2 : a) / (Math.PI * 2)
        break
      }
      case 'rows':
        order = (1 - y) / 2
        break
      case 'mark':
        order = 0.6 * norm(x, minX, maxX) + 0.4 * ((1 - y) / 2)
        break
      default:
        order = norm(x, minX, maxX)
    }
    out[i] = Math.min(1, Math.max(0, 0.72 * order + 0.28 * seed))
  }
  return out
}

function isFigure(l: FieldLayout): boolean {
  return l.state !== 'noise'
}

function norm(v: number, min: number, max: number): number {
  return max > min ? (v - min) / (max - min) : 0.5
}

function extent(l: FieldLayout | null): { minX: number; maxX: number } {
  let minX = Infinity
  let maxX = -Infinity
  if (!l) return { minX: 0, maxX: 1 }
  for (let o = 0; o < l.targets.length; o += STRIDE) {
    if (l.targets[o + 7] !== 0 || l.targets[o + 5] <= 0.05) continue
    minX = Math.min(minX, l.targets[o])
    maxX = Math.max(maxX, l.targets[o])
  }
  return Number.isFinite(minX) ? { minX, maxX } : { minX: 0, maxX: 1 }
}
