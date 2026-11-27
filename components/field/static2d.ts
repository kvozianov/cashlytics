import { cameraAt, createCamera, projectPoint, STAGE_DISTANCE, viewMatrix, type Projected } from '@/lib/field/camera'
import { flowAt, type FlowSample } from '@/lib/field/flow'
import { GUIDE_COUNT, STRIDE, type FieldLayout } from '@/lib/field/layouts'

import type { FieldController } from './controller'
import { cssColor } from './theme'

const camFg = createCamera()
const camBg = createCamera()
const viewFg = new Float32Array(16)
const viewBg = new Float32Array(16)
const pa: Projected = { x: 0, y: 0, depth: 0 }
const pb: Projected = { x: 0, y: 0, depth: 0 }
const flow: FlowSample = { vx: 0, vy: 0 }

interface Box {
  x: number
  y: number
  width: number
  height: number
}

/**
 * Draws one settled state once, with the same layout and camera as the WebGL field:
 * no drift, no flight. Used without WebGL, with reduced motion or with save-data on.
 */
export function paintState(ctx: CanvasRenderingContext2D, c: FieldController, layout: FieldLayout, state: number, dpr: number) {
  const { width, height } = c
  const dashes = c.dashes!
  const colors = c.colors
  ctx.setTransform(1, 0, 0, 1, 0, 0)
  ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height)
  if (!colors) return
  cameraAt(state, state, 0, 0, 0, camFg)
  viewMatrix(camFg, viewFg)
  cameraAt(0, 0, 0, 0, 0, camBg)
  viewMatrix(camBg, viewBg)
  const viewport: Box = { x: 0, y: 0, width, height }
  const stage: Box = c.stage
  const thick = Math.max(1, Math.round(1.6 * dpr))
  const hair = Math.max(1, Math.round(dpr))
  const ink = cssColor(colors.ink)
  const brand = cssColor(colors.brand)

  const draw = (t: Float32Array, o: number, layer: 0 | 1 | 2, seed: number) => {
    let x = t[o]
    let y = t[o + 1]
    let z = t[o + 2]
    let rot = t[o + 3]
    let lenScale = 1
    let alpha = t[o + 5]
    const dyn = t[o + 7]
    if (alpha <= 0.002) return
    if (dyn > 0) {
      const u = x
      const tan = 1 / STAGE_DISTANCE
      x = u * z * tan * (width / height)
      y = y * z * tan
      z = STAGE_DISTANCE - z
      flowAt(x * 0.36, y * 0.36, z * 0.36, 0, flow)
      x += flow.vx * 0.06 * dyn
      y += flow.vy * 0.06 * dyn
      rot = Math.atan2(flow.vy, flow.vx) + (seed - 0.5) * 0.35
      lenScale = Math.min(1, Math.max(0.55, Math.pow(width / height, 0.6)))
      alpha *= 1 - smooth(1.12, 1.3, Math.abs(u))
    }
    const box = dyn > 0 ? viewport : stage
    const view = layer === 1 ? viewBg : viewFg
    const fov = layer === 1 ? camBg.fov : camFg.fov
    const aspect = box.width / box.height
    const len = t[o + 4] * lenScale
    const dx = Math.cos(rot) * len * 0.5
    const dy = Math.sin(rot) * len * 0.5
    projectPoint(view, fov, aspect, x - dx, y - dy, z, pa)
    projectPoint(view, fov, aspect, x + dx, y + dy, z, pb)
    if (pa.depth < 0.08 || pb.depth < 0.08) return
    let ax = box.x + (pa.x * 0.5 + 0.5) * box.width
    let ay = box.y + (0.5 - pa.y * 0.5) * box.height
    let bx = box.x + (pb.x * 0.5 + 0.5) * box.width
    let by = box.y + (0.5 - pb.y * 0.5) * box.height
    const depth = (pa.depth + pb.depth) / 2

    let fade = 1
    if (dyn > 0) {
      const cx = (ax + bx) / 2
      const cy = (ay + by) / 2
      const [ox, oy, f] = exclude(c, cx, cy)
      ax += ox
      bx += ox
      ay += oy
      by += oy
      fade = f
    }

    const scale = Math.min(1.35, Math.max(0.3, STAGE_DISTANCE / depth))
    let w = layer === 2 ? hair : thick * (Math.abs(scale - 1) < 0.1 ? 1 : scale)
    const cover = Math.min(1, w)
    w = Math.max(1, w)
    const a = alpha * fade * cover * (1 - 0.8 * smooth(4, 14, depth))
    if (a <= 0.003) return
    ctx.globalAlpha = a
    ctx.fillStyle = t[o + 6] > 0.5 ? brand : ink
    // device pixels from here
    ax *= dpr
    ay *= dpr
    bx *= dpr
    by *= dpr
    if (Math.abs(ay - by) < 0.01 && Math.abs(scale - 1) < 0.1) {
      // horizontal: snap to the pixel grid so it stays crisp
      const top = Math.round((ay + by) / 2 - w / 2)
      const left = Math.round(Math.min(ax, bx))
      ctx.fillRect(left, top, Math.max(1, Math.round(Math.abs(bx - ax))), Math.round(w))
      return
    }
    const lx = bx - ax
    const ly = by - ay
    const l = Math.hypot(lx, ly) || 1
    const nx = (-ly / l) * (w / 2)
    const ny = (lx / l) * (w / 2)
    ctx.beginPath()
    ctx.moveTo(ax + nx, ay + ny)
    ctx.lineTo(bx + nx, by + ny)
    ctx.lineTo(bx - nx, by - ny)
    ctx.lineTo(ax - nx, ay - ny)
    ctx.closePath()
    ctx.fill()
  }

  // background first, so the figure sits on top
  for (let i = dashes.count - 1; i >= 0; i--) draw(layout.targets, i * STRIDE, i >= dashes.foreground ? 1 : 0, dashes.seeds[i * 4 + 2])
  for (let g = 0; g < GUIDE_COUNT; g++) draw(layout.guides, g * STRIDE, 2, 0)
  ctx.globalAlpha = 1
}

function smooth(a: number, b: number, x: number) {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)))
  return t * t * (3 - 2 * t)
}

const out: [number, number, number] = [0, 0, 1]

function exclude(c: FieldController, x: number, y: number): [number, number, number] {
  out[0] = 0
  out[1] = 0
  out[2] = 1
  for (let k = 0; k < c.exclusionCount; k++) {
    const x0 = c.exclusions[k * 4]
    const y0 = c.exclusions[k * 4 + 1]
    const x1 = c.exclusions[k * 4 + 2]
    const y1 = c.exclusions[k * 4 + 3]
    const rx = x - (x0 + x1) / 2
    const ry = y - (y0 + y1) / 2
    const qx = Math.abs(rx) - ((x1 - x0) / 2 + 20) + 24
    const qy = Math.abs(ry) - ((y1 - y0) / 2 + 20) + 24
    const ox = Math.max(qx, 0)
    const oy = Math.max(qy, 0)
    const sd = Math.hypot(ox, oy) + Math.min(Math.max(qx, qy), 0) - 24
    let nx: number
    let ny: number
    if (sd > 0) {
      const l = Math.hypot(Math.max(qx, 1e-3), Math.max(qy, 1e-3))
      nx = Math.max(qx, 1e-3) / l
      ny = Math.max(qy, 1e-3) / l
    } else {
      nx = qx > qy ? 1 : 0
      ny = qx > qy ? 0 : 1
    }
    const push = 26 * (1 - smooth(-40, 60, sd))
    out[0] += nx * Math.sign(rx || 1) * push
    out[1] += ny * Math.sign(ry || 1) * push
    out[2] *= smooth(-28, 8, sd)
  }
  return out
}
