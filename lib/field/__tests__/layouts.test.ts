import { describe, expect, it } from 'vitest'

import { generateState } from '@/lib/demo/generate'
import { healthScore } from '@/lib/demo/insights'
import { estimateTax } from '@/lib/demo/tax'

import { createCamera, cameraAt, projectPoint, viewMatrix, POSES } from '../camera'
import { staggerFor } from '../choreo'
import { buildDataset } from '../data'
import {
  allLayouts,
  DIAL,
  GUIDE_COUNT,
  LEDGER,
  layoutFor,
  selectDashes,
  SORTED,
  SPLIT,
  spread,
  STATE_NAMES,
  STRIDE,
  tickAngle,
  type FieldLayout,
} from '../layouts'

const DATE = '2026-11-27'
const data = buildDataset(DATE)
const dashes = selectDashes(data)
const ASPECTS = [0.85, 1, 1.6, 2.1]

const fgFigure = (l: FieldLayout, i: number) => l.targets[i * STRIDE + 7] === 0 && l.targets[i * STRIDE + 5] > 0.05

describe('dataset', () => {
  it('is deterministic for a date', () => {
    const a = buildDataset('2026-03-14')
    const b = buildDataset('2026-03-14')
    expect(b).toBe(a)
    const fresh = selectDashes(a)
    expect(Array.from(fresh.seeds.slice(0, 40))).toEqual(Array.from(selectDashes(a).seeds.slice(0, 40)))
  })

  it('has every row of the three personas, foreground first, in date order', () => {
    const counts = (['freelancer', 'starter', 'business'] as const).map((p) => generateState(p, DATE).transactions.length)
    expect(data.rows.length).toBe(counts[0] + counts[1] + counts[2])
    expect(data.foreground).toBe(counts[0])
    expect(data.rows.slice(0, data.foreground).every((r) => r.persona === 'freelancer')).toBe(true)
    for (let i = 1; i < data.foreground; i++) expect(data.rows[i].date >= data.rows[i - 1].date).toBe(true)
  })

  it('uses the engines’ own figures', () => {
    const state = generateState('freelancer', DATE)
    expect(data.stats.health.score).toBe(healthScore(state, DATE).score)
    expect(data.stats.split.tax).toBe(estimateTax(state, 2026, DATE).estimatedTax)
    const { income, spent, tax, yours } = data.stats.split
    expect(spent + tax + yours).toBeCloseTo(Math.max(income, spent + tax), 1)
    expect(data.stats.columns.length).toBeGreaterThanOrEqual(5)
    expect(data.stats.columns.length).toBeLessThanOrEqual(9)
    const columnSum = data.stats.columns.reduce((s, c) => s + c.total, 0)
    expect(columnSum).toBeCloseTo(data.stats.spent, 0)
    expect(data.recent).toHaveLength(8)
  })

  it('draws a stable share of background rows on lower tiers', () => {
    const lite = selectDashes(data, 0.4)
    expect(lite.foreground).toBe(data.foreground)
    expect(lite.count).toBeLessThan(dashes.count)
    expect(lite.count - lite.foreground).toBeGreaterThan((dashes.count - dashes.foreground) * 0.3)
    expect(Array.from(selectDashes(data, 0.4).rows)).toEqual(Array.from(lite.rows))
  })
})

describe('layouts', () => {
  it('give exactly one finite target per dash in every state, inside stage space', () => {
    for (const aspect of ASPECTS) {
      for (const l of allLayouts(dashes, aspect)) {
        expect(l.targets.length).toBe(dashes.count * STRIDE)
        expect(l.guides.length).toBe(GUIDE_COUNT * STRIDE)
        for (let i = 0; i < dashes.count; i++) {
          const o = i * STRIDE
          for (let k = 0; k < STRIDE; k++) expect(Number.isFinite(l.targets[o + k])).toBe(true)
          const [x, y, z, , len, alpha, blue, dyn] = l.targets.slice(o, o + STRIDE)
          expect(alpha).toBeGreaterThanOrEqual(0)
          expect(alpha).toBeLessThanOrEqual(1)
          expect(blue).toBeGreaterThanOrEqual(0)
          expect(blue).toBeLessThanOrEqual(1)
          expect(len).toBeGreaterThan(0)
          if (dyn > 0) {
            // field space: across the viewport, in front of the camera
            expect(Math.abs(x)).toBeLessThanOrEqual(1.3)
            expect(Math.abs(y)).toBeLessThanOrEqual(1.3)
            expect(z).toBeGreaterThan(1)
          } else if (alpha > 0.05 && l.state !== 'statement') {
            expect(Math.abs(x) + len / 2).toBeLessThanOrEqual(aspect + 1e-6)
            expect(Math.abs(y)).toBeLessThanOrEqual(1)
            expect(z).toBe(0)
          }
        }
        for (const v of l.guides) expect(Number.isFinite(v)).toBe(true)
      }
    }
  })

  it('keep the background personas out of every figure', () => {
    for (const l of allLayouts(dashes, 1.4)) {
      if (l.state === 'noise' || l.state === 'mark') continue
      for (let i = dashes.foreground; i < dashes.count; i++) {
        expect(l.targets[i * STRIDE + 7]).toBeGreaterThan(0)
        expect(l.targets[i * STRIDE + 2]).toBeGreaterThanOrEqual(7)
      }
    }
  })

  it('statement: every foreground row, in date order, newest nearest', () => {
    const l = layoutFor('statement', dashes, 1.5)
    let prevZ = -Infinity
    for (let i = 0; i < dashes.foreground; i++) {
      const o = i * STRIDE
      expect(l.targets[o + 3]).toBe(0)
      expect(l.targets[o + 1]).toBe(LEDGER.plane)
      expect(l.targets[o + 2]).toBeGreaterThan(prevZ)
      prevZ = l.targets[o + 2]
      // left-aligned
      expect(l.targets[o] - l.targets[o + 4] / 2).toBeCloseTo(l.targets[0] - l.targets[4] / 2, 6)
    }
  })

  it('sorted: column heights are in proportion to category totals', () => {
    for (const aspect of ASPECTS) {
      const l = layoutFor('sorted', dashes, aspect)
      const cols = l.anchors.columns!
      expect(cols.map((c) => c.key)).toEqual(data.stats.columns.map((c) => c.key))
      const ratio = (cols[0].top - SORTED.baseline) / cols[0].total
      for (const c of cols) expect((c.top - c.baseline) / c.total).toBeCloseTo(ratio, 6)
      // the dashes really reach those heights, and stay inside their column
      cols.forEach((c) => {
        let top = -Infinity
        for (let i = 0; i < dashes.foreground; i++) {
          if (!fgFigure(l, i)) continue
          const o = i * STRIDE
          const x = l.targets[o] - l.targets[o + 4] / 2
          if (x < c.x - 1e-6 || x > c.x + c.width) continue
          top = Math.max(top, l.targets[o + 1])
          expect(l.targets[o] + l.targets[o + 4] / 2).toBeLessThanOrEqual(c.x + c.width + 1e-6)
        }
        expect(top).toBeCloseTo(c.top, 6)
      })
      // tallest first, with the grouped tail last
      const named = cols.filter((c) => c.key !== 'other')
      for (let k = 1; k < named.length; k++) expect(named[k].total).toBeLessThanOrEqual(named[k - 1].total)
    }
  })

  it('sorted, compact: fewer columns, same proportions, nothing lost', () => {
    const l = layoutFor('sorted', dashes, 1.1, { compact: true })
    const cols = l.anchors.columns!
    expect(cols.length).toBe(5)
    expect(cols.reduce((s, c) => s + c.total, 0)).toBeCloseTo(data.stats.spent, 0)
    const ratio = (cols[0].top - SORTED.baseline) / cols[0].total
    for (const c of cols) expect((c.top - c.baseline) / c.total).toBeCloseTo(ratio, 6)
  })

  it('weak-point positions are spread apart inside their arc', () => {
    const a = spread([98, 90, 95], 69, 99, 7)
    expect(a[1]).toBeLessThan(a[2])
    expect(a[2]).toBeLessThan(a[0])
    expect(a[2] - a[1]).toBeGreaterThanOrEqual(7 - 1e-9)
    expect(a[0] - a[2]).toBeGreaterThanOrEqual(7 - 1e-9)
    for (const v of a) expect(v).toBeLessThanOrEqual(99)
    const out = spread([50, 50, 50, 50], 40, 60, 7)
    for (let k = 1; k < out.length; k++) expect(out[k] - out[k - 1]).toBeCloseTo(20 / 3, 6)
  })

  it('sorted: every spending row of the foreground is in a column', () => {
    const l = layoutFor('sorted', dashes, 1.2)
    let inFigure = 0
    let expenses = 0
    for (let i = 0; i < dashes.foreground; i++) {
      if (data.rows[dashes.rows[i]].isExpense) expenses++
      if (fgFigure(l, i)) inFigure++
    }
    expect(inFigure).toBe(expenses)
  })

  it('set aside: block areas are in proportion to spent, tax and what is left', () => {
    for (const aspect of ASPECTS) {
      const l = layoutFor('setAside', dashes, aspect)
      const blocks = l.anchors.blocks!
      expect(blocks.map((b) => b.key)).toEqual(['spent', 'tax', 'yours'])
      const k = (blocks[0].size * blocks[0].size) / blocks[0].amount
      // a block of 0 (or too small to see) keeps a minimum outline instead
      for (const b of blocks) if (b.amount > 0 && b.size > SPLIT.emptySide) expect((b.size * b.size) / b.amount).toBeCloseTo(k, 6)
      expect(blocks.map((b) => b.amount)).toEqual([data.stats.split.spent, data.stats.split.tax, data.stats.split.yours])
      // dashes per block in proportion to area (within the rounding of one grid row and column)
      const counts = blocks.map((b) => {
        let n = 0
        for (let i = 0; i < dashes.foreground; i++) {
          const o = i * STRIDE
          if (!fgFigure(l, i)) continue
          if (l.targets[o] >= b.x && l.targets[o] <= b.x + b.size && l.targets[o + 1] >= SPLIT.baseline && l.targets[o + 1] <= SPLIT.baseline + b.size) n++
        }
        return n
      })
      const share = counts[0] / (counts[0] + counts[1] + counts[2])
      const areaShare = blocks[0].amount / (blocks[0].amount + blocks[1].amount + blocks[2].amount)
      expect(Math.abs(share - areaShare)).toBeLessThan(0.06)
      // only the tax block is blue
      for (let i = 0; i < dashes.foreground; i++) {
        const o = i * STRIDE
        if (!fgFigure(l, i)) continue
        const inTax = l.targets[o] >= blocks[1].x && l.targets[o] <= blocks[1].x + blocks[1].size
        expect(l.targets[o + 6]).toBe(inTax ? 1 : 0)
      }
    }
  })

  it('set aside: a block of 0 is an empty outline with its label, on any day', () => {
    // early in the year nothing is left after spending and tax yet; in January there is no tax either
    for (const date of ['2026-05-16', '2026-01-17']) {
      const d = selectDashes(buildDataset(date))
      const split = d.data.stats.split
      expect(split.yours).toBe(0)
      for (const aspect of ASPECTS) {
        const l = layoutFor('setAside', d, aspect)
        const blocks = l.anchors.blocks!
        expect(blocks.map((b) => b.key)).toEqual(['spent', 'tax', 'yours'])
        for (const b of blocks) {
          expect(Number.isFinite(b.x) && Number.isFinite(b.size)).toBe(true)
          expect(b.size).toBeGreaterThanOrEqual(SPLIT.emptySide)
          expect(!!b.empty).toBe(b.amount === 0)
        }
        // nothing in the layout is NaN
        expect(l.targets.every(Number.isFinite)).toBe(true)
        expect(l.guides.every(Number.isFinite)).toBe(true)
        // no dash inside an empty outline; its four hairlines are drawn
        for (const [k, b] of blocks.entries()) {
          if (!b.empty) continue
          for (let i = 0; i < d.foreground; i++) {
            const o = i * STRIDE
            if (!fgFigure(l, i)) continue
            const inside = l.targets[o] > b.x && l.targets[o] < b.x + b.size && l.targets[o + 1] > SPLIT.baseline && l.targets[o + 1] < SPLIT.baseline + b.size
            expect(inside).toBe(false)
          }
          for (let g = k * 4; g < k * 4 + 4; g++) expect(l.guides[g * STRIDE + 5]).toBeGreaterThan(0)
        }
        // the squares stay apart, in order, with room for each label, and inside the stage
        for (let k = 1; k < blocks.length; k++) expect(blocks[k].x - blocks[k - 1].x).toBeGreaterThanOrEqual(SPLIT.slot - 1e-9)
        expect(blocks[0].x).toBeGreaterThanOrEqual(-aspect)
        expect(blocks[2].x + blocks[2].size).toBeLessThanOrEqual(aspect)
      }
    }
  })

  it('set aside: the three squares fit the stage through the year', () => {
    for (const date of ['2026-02-07', '2026-04-11', '2026-08-15', '2026-11-28', '2026-12-31']) {
      const d = selectDashes(buildDataset(date))
      for (const aspect of [0.75, ...ASPECTS]) {
        const blocks = layoutFor('setAside', d, aspect).anchors.blocks!
        expect(blocks[0].x).toBeGreaterThanOrEqual(-aspect)
        expect(blocks[2].x + blocks[2].size).toBeLessThanOrEqual(aspect)
        for (let k = 1; k < blocks.length; k++) expect(blocks[k].x - blocks[k - 1].x).toBeGreaterThanOrEqual(Math.min(SPLIT.slot, blocks[k - 1].size + SPLIT.gap) - 1e-9)
      }
    }
  })

  it('dial: filled ticks equal the health score, the rest are hairlines', () => {
    for (const [aspect, compact] of ASPECTS.flatMap((a) => [[a, false], [a, true]] as const)) {
      const l = layoutFor('dial', dashes, aspect, { compact })
      const dial = l.anchors.dial!
      expect(dial.score).toBe(data.stats.health.score)
      const filled = new Set<number>()
      const weakIds = new Set(data.weakRows.flat())
      for (let i = 0; i < dashes.foreground; i++) {
        if (!fgFigure(l, i) || weakIds.has(dashes.rows[i])) continue
        const o = i * STRIDE
        const a = Math.atan2(l.targets[o + 1] - dial.cy, l.targets[o] - dial.cx)
        // nearest tick by angle
        let best = 0
        let bestD = Infinity
        for (let p = 0; p < DIAL.ticks; p++) {
          const dd = Math.abs(Math.atan2(Math.sin(a - tickAngle(p)), Math.cos(a - tickAngle(p))))
          if (dd < bestD) {
            bestD = dd
            best = p
          }
        }
        filled.add(best)
        expect(Math.hypot(l.targets[o] - dial.cx, l.targets[o + 1] - dial.cy)).toBeLessThan(dial.radius + 0.12)
      }
      expect(filled.size).toBe(dial.score)
      expect(Math.max(...filled)).toBe(dial.score - 1)
      let hairlines = 0
      for (let g = 0; g < GUIDE_COUNT; g++) if (l.guides[g * STRIDE + 5] > 0) hairlines++
      expect(hairlines).toBe(DIAL.ticks - dial.score + data.stats.health.weakPoints.length)
      expect(dial.weak.map((w) => w.title)).toEqual(data.stats.health.weakPoints.map((w) => w.title))
      // weak points sit on the empty arc, outside the ring
      for (const w of dial.weak) expect(Math.hypot(w.x - dial.cx, w.y - dial.cy)).toBeGreaterThan(dial.radius)
    }
  })

  it('rows: the eight most recent rows, evenly spaced; the rest fade out', () => {
    const l = layoutFor('rows', dashes, 1.3)
    const rows = l.anchors.rows!
    expect(rows.map((r) => r.rowIndex)).toEqual(data.recent)
    for (let k = 1; k < rows.length; k++) expect(rows[k - 1].y - rows[k].y).toBeCloseTo(rows[0].y - rows[1].y, 6)
    let visible = 0
    for (let i = 0; i < dashes.foreground; i++) if (fgFigure(l, i)) visible++
    expect(visible).toBe(8)
  })

  it('mark: every dash lands inside one of the three bars', () => {
    const l = layoutFor('mark', dashes, 1.3)
    const m = l.anchors.mark!
    for (let i = 0; i < dashes.count; i++) {
      const o = i * STRIDE
      expect(l.targets[o + 7]).toBe(0)
      expect(l.targets[o]).toBeGreaterThanOrEqual(m.left)
      expect(l.targets[o]).toBeLessThanOrEqual(m.right)
      expect(l.targets[o + 1]).toBeLessThanOrEqual(m.top)
      expect(l.targets[o + 1]).toBeGreaterThanOrEqual(m.bottom)
    }
  })
})

describe('camera and stagger', () => {
  it('the frontal pose maps stage space onto the stage exactly', () => {
    const cam = cameraAt(2, 3, 0, 0, 0, createCamera())
    const view = viewMatrix(cam, new Float32Array(16))
    const p = projectPoint(view, cam.fov, 1.6, 1.6, -1, 0, { x: 0, y: 0, depth: 0 })
    expect(p.x).toBeCloseTo(1, 5)
    expect(p.y).toBeCloseTo(-1, 5)
  })

  it('the ledger recedes up the stage, nearest rows at the bottom', () => {
    const cam = cameraAt(1, 2, 0, 0, 0, createCamera())
    cam.eye.forEach((v, k) => expect(v).toBeCloseTo(POSES[1].eye[k], 6))
    const view = viewMatrix(cam, new Float32Array(16))
    const near = projectPoint(view, cam.fov, 1.2, 0, LEDGER.plane, LEDGER.near, { x: 0, y: 0, depth: 0 })
    const far = projectPoint(view, cam.fov, 1.2, 0, LEDGER.plane, LEDGER.near - 40 * LEDGER.gap, { x: 0, y: 0, depth: 0 })
    expect(near.y).toBeLessThan(-0.6)
    expect(near.y).toBeGreaterThan(-1)
    expect(far.y).toBeGreaterThan(near.y)
  })

  it('stagger delays stay in 0..1', () => {
    const layouts = allLayouts(dashes, 1.4)
    const out = new Float32Array(dashes.count)
    for (let s = 0; s < STATE_NAMES.length - 1; s++) {
      staggerFor(layouts[s], layouts[s + 1], dashes, out)
      for (const v of out) {
        expect(v).toBeGreaterThanOrEqual(0)
        expect(v).toBeLessThanOrEqual(1)
      }
    }
  })
})
