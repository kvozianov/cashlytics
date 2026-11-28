import type { FieldColumn, FieldDataset, FieldRow } from './data'

// Every state is a pure function of the dataset and the stage's aspect ratio. It returns one
// target per dash (and a few hairline guides) in one of two coordinate spaces:
//
//   dyn = 0  stage space: the picture plane is z = 0, y ∈ [−1, 1] spans the stage height and
//            x ∈ [−aspect, aspect] its width. Figures live here.
//   dyn > 0  field space: (u, v, depth) across the whole viewport, as seen from the field camera.
//            Those dashes drift with the flow; dyn scales how much.
//
// Label anchors are in stage space too, so HTML can be laid over a settled figure.

export const STATE_NAMES = ['noise', 'statement', 'sorted', 'setAside', 'dial', 'rows', 'mark'] as const
export type FieldStateName = (typeof STATE_NAMES)[number]
export const STATE_COUNT = STATE_NAMES.length

/** Floats per target: x, y, z, rotation, length, alpha, blue (0 ink … 1 brand), dyn. */
export const STRIDE = 8
export const GUIDE_COUNT = 128

export function stateIndex(name: FieldStateName): number {
  return STATE_NAMES.indexOf(name)
}

// ---------------------------------------------------------------------------
// Dashes

export interface FieldDashes {
  data: FieldDataset
  /** Row index (into `data.rows`) for each dash. Foreground dashes come first. */
  rows: Int32Array
  /** Dashes `0 … foreground − 1` are the freelancer's rows. */
  foreground: number
  count: number
  /** Four stable pseudo-random numbers in [0, 1) per dash. */
  seeds: Float32Array
}

function hashString(s: string): number {
  let h = 2166136261
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  return h >>> 0
}

function mulberry(seed: number) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/**
 * The dashes to draw: every foreground row, and a stable share of the background rows
 * (lower tiers draw fewer).
 */
export function selectDashes(data: FieldDataset, backgroundShare = 1): FieldDashes {
  const picked: number[] = []
  const seedList: number[] = []
  data.rows.forEach((row, i) => {
    const rand = mulberry(hashString(`${row.persona}:${row.id}`))
    const keep = rand()
    if (i >= data.foreground && keep >= backgroundShare) return
    picked.push(i)
    seedList.push(rand(), rand(), rand(), rand())
  })
  return {
    data,
    rows: Int32Array.from(picked),
    foreground: data.foreground,
    count: picked.length,
    seeds: Float32Array.from(seedList),
  }
}

// ---------------------------------------------------------------------------
// Anchors

export interface ColumnAnchor {
  key: string
  label: string
  total: number
  count: number
  /** Left edge and width of the column. */
  x: number
  width: number
  top: number
  baseline: number
}

export interface BlockAnchor {
  key: 'spent' | 'tax' | 'yours'
  label: string
  amount: number
  /** Bottom-left corner and side of the square (a small empty outline when the amount is 0). */
  x: number
  y: number
  size: number
  /** The amount is 0: the square is a hairline outline with no dashes in it. */
  empty?: boolean
}

export interface WeakAnchor {
  id: string
  title: string
  metric: string
  /** End of the pulled-out cluster, where the label attaches. */
  x: number
  y: number
  angle: number
  side: 'left' | 'right'
}

export interface DialAnchor {
  cx: number
  cy: number
  radius: number
  inner: number
  score: number
  weak: WeakAnchor[]
}

export interface RowAnchor {
  rowIndex: number
  date: string
  merchant: string
  category: string
  amount: number
  isIncome: boolean
  y: number
  /** Table edges and where the row's dash ends. */
  x0: number
  x1: number
  dashEnd: number
}

export interface MarkAnchor {
  left: number
  right: number
  top: number
  bottom: number
}

export interface FieldAnchors {
  columns?: ColumnAnchor[]
  blocks?: BlockAnchor[]
  dial?: DialAnchor
  rows?: RowAnchor[]
  mark?: MarkAnchor
}

export interface LayoutOptions {
  /** A small stage (under ~760 px): fewer, wider columns so their names fit; the dial makes room for a list. */
  compact?: boolean
}

export interface FieldLayout {
  state: FieldStateName
  aspect: number
  compact: boolean
  /** `count × STRIDE` floats. */
  targets: Float32Array
  /** `GUIDE_COUNT × STRIDE` floats; unused guides have alpha 0. */
  guides: Float32Array
  anchors: FieldAnchors
}

// ---------------------------------------------------------------------------
// Helpers

const LOG_MIN = Math.log10(2)
const LOG_MAX = Math.log10(6000)

/** 0..1 from the log of an amount: the length of a dash. */
export function logNorm(amount: number): number {
  const v = (Math.log10(Math.max(0.01, Math.abs(amount))) - LOG_MIN) / (LOG_MAX - LOG_MIN)
  return Math.min(1, Math.max(0, v))
}

function put(out: Float32Array, i: number, x: number, y: number, z: number, rot: number, len: number, alpha: number, blue: number, dyn: number) {
  const o = i * STRIDE
  out[o] = x
  out[o + 1] = y
  out[o + 2] = z
  out[o + 3] = rot
  out[o + 4] = len
  out[o + 5] = alpha
  out[o + 6] = blue
  out[o + 7] = dyn
}

function rowOf(d: FieldDashes, i: number): FieldRow {
  return d.data.rows[d.rows[i]]
}

/** Where a dash sits in the noise volume, in field space. */
function noiseHome(d: FieldDashes, i: number): [number, number, number] {
  const s = i * 4
  const u = (d.seeds[s] * 2 - 1) * 1.25
  const v = (d.seeds[s + 1] * 2 - 1) * 1.25
  const depth = 2.4 + 9.6 * Math.pow(d.seeds[s + 2], 0.7)
  return [u, v, depth]
}

/** Drift of the quiet layer; the renderers recognise it by a `dyn` below 1. */
export const DEEP_DYN = 0.45
/** The quiet layer's dashes: alpha and length range (shorter and fainter than the noise). */
export const DEEP = { alpha: 0.3, minLength: 0.035, lengthRange: 0.06 }

/** The quiet background layer: further back, fainter, shorter, slower. */
function putDeep(d: FieldDashes, out: Float32Array, i: number) {
  const [u, v] = noiseHome(d, i)
  const s = i * 4
  const row = rowOf(d, i)
  put(out, i, u, v, 7 + 7 * d.seeds[s + 2], d.seeds[s + 3] * Math.PI, DEEP.minLength + DEEP.lengthRange * logNorm(row.amount), DEEP.alpha, row.isIncome ? 1 : 0, DEEP_DYN)
}

function smoothstep(a: number, b: number, x: number): number {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)))
  return t * t * (3 - 2 * t)
}

function putGuide(out: Float32Array, g: number, x: number, y: number, z: number, rot: number, len: number, alpha: number) {
  if (g >= GUIDE_COUNT) return
  put(out, g, x, y, z, rot, len, alpha, 0, 0)
}

/** Usable half-width of the stage for figures. */
function halfWidth(aspect: number, margin = 0.88): number {
  return aspect * margin
}

function emptyLayout(state: FieldStateName, d: FieldDashes, aspect: number, opts: LayoutOptions = {}): FieldLayout {
  return { state, aspect, compact: !!opts.compact, targets: new Float32Array(d.count * STRIDE), guides: new Float32Array(GUIDE_COUNT * STRIDE), anchors: {} }
}

// ---------------------------------------------------------------------------
// States

export function noiseLayout(d: FieldDashes, aspect: number): FieldLayout {
  const L = emptyLayout('noise', d, aspect)
  for (let i = 0; i < d.count; i++) {
    const [u, v, depth] = noiseHome(d, i)
    const row = rowOf(d, i)
    put(L.targets, i, u, v, depth, d.seeds[i * 4 + 3] * Math.PI, 0.04 + 0.11 * logNorm(row.amount), 1, row.isIncome ? 1 : 0, 1)
  }
  return L
}

/** Statement geometry, shared with tests. */
export const LEDGER = { plane: -0.5, near: 0.62, gap: 0.05, left: -0.8, maxLength: 1.4, minLength: 0.08 }

/**
 * Where the statement's rows merge into a tone. `gap`: device px of clear space between two
 * rows below which they start to widen into bands; `alpha`: strength of the merged tone,
 * relative to the rows' own alpha.
 */
export const LEDGER_TONE = { gap: 1.5, alpha: 0.42 } as const

export interface LedgerTone {
  /** Drawn thickness of the row, device px. */
  width: number
  /** Factor on the row's alpha. */
  alpha: number
}

/**
 * How to draw a ledger row whose neighbours are `spacing` device px away when its line is
 * `thickness` device px thick. Rows with a clear gap stay crisp lines. Closer than that, each
 * row widens towards the full spacing while its alpha drops by the same ratio (the same ink,
 * spread evenly), until neighbours abut as flat bands of one quiet tone. Lines packed tighter
 * than a pixel or two would beat against the pixel grid (and against any downscaled view of
 * it) and draw rings; abutting bands have no gaps left to beat. The vertex shader carries the
 * same formula; keep the two in step.
 */
export function ledgerTone(spacing: number, thickness: number, out: LedgerTone = { width: 0, alpha: 0 }): LedgerTone {
  const t = Math.max(thickness, 1e-3)
  const s = Math.max(spacing, 1e-3)
  const merge = 1 - smoothstep(t, t + LEDGER_TONE.gap, s)
  out.width = t + (s - t) * merge
  out.alpha = Math.min(1, t / out.width) * (1 + (LEDGER_TONE.alpha - 1) * merge)
  return out
}

export function statementLayout(d: FieldDashes, aspect: number): FieldLayout {
  const L = emptyLayout('statement', d, aspect)
  const n = d.foreground
  const left = LEDGER.left
  const maxLength = Math.min(LEDGER.maxLength, 1.2 * aspect)
  for (let i = 0; i < d.count; i++) {
    if (i >= n) {
      putDeep(d, L.targets, i)
      continue
    }
    const row = rowOf(d, i)
    const k = n - 1 - i // 0 = newest, nearest the viewer
    const len = LEDGER.minLength + (maxLength - LEDGER.minLength) * logNorm(row.amount)
    // older rows recede into a quieter tone; the renderers also merge rows packed closer than
    // a pixel or two into flat bands (ledgerTone), so the far end never beats into moiré
    const alpha = 1 - 0.6 * smoothstep(60, 560, k)
    put(L.targets, i, left + len / 2, LEDGER.plane, LEDGER.near - k * LEDGER.gap, 0, len, alpha, row.isIncome ? 1 : 0, 0)
  }
  // ruled lines under the nearest rows
  const ruled = Math.min(n, 72)
  for (let g = 0; g < ruled; g++) {
    putGuide(L.guides, g, left + maxLength / 2 + 0.02, LEDGER.plane, LEDGER.near - (g + 0.5) * LEDGER.gap, 0, maxLength + 0.08, 0.26 * (1 - g / ruled))
  }
  return L
}

/** Sorted geometry: baseline and the tallest column's height. */
export const SORTED = { baseline: -0.6, height: 1.42, minRowGap: 0.011 }

/**
 * Category columns, tallest first, "Other" last. A column's height is its total spending,
 * in proportion to the tallest. Inside a column each dash is one payment stacked on the ones
 * before it, and the space it takes is proportional to its amount, so a column is the sum
 * of its rows: big payments leave tall steps (rent), small ones pack solid (coffee).
 * Where rows would pack tighter than a line, they sit two or three abreast.
 */
export function sortedLayout(d: FieldDashes, aspect: number, opts: LayoutOptions = {}): FieldLayout {
  const L = emptyLayout('sorted', d, aspect, opts)
  const columns = opts.compact ? regroup(d.data.stats.columns, 5) : d.data.stats.columns
  const max = Math.max(...columns.map((c) => c.total), 1)
  const width = Math.min(halfWidth(aspect, opts.compact ? 0.97 : 0.88) * 2, 2.7)
  const pitch = width / Math.max(1, columns.length)
  const colWidth = pitch * 0.64
  const byCategory = new Map<string, number>()
  columns.forEach((c, ci) => c.categoryIds.forEach((id) => byCategory.set(id, ci)))
  const members: number[][] = columns.map(() => [])

  for (let i = 0; i < d.count; i++) {
    const row = rowOf(d, i)
    const ci = i < d.foreground && row.isExpense ? byCategory.get(row.categoryId) : undefined
    if (ci === undefined) putDeep(d, L.targets, i)
    else members[ci].push(i)
  }

  const anchors: ColumnAnchor[] = []
  columns.forEach((col, ci) => {
    const x0 = -width / 2 + pitch * ci + (pitch - colWidth) / 2
    const h = (col.total / max) * SORTED.height
    const list = members[ci] // already in date order: oldest at the bottom
    const sum = list.reduce((s, i) => s + Math.abs(rowOf(d, i).amount), 0) || 1
    const across = Math.min(3, Math.max(1, Math.ceil((list.length * SORTED.minRowGap) / Math.max(h, 1e-3))))
    const cell = colWidth / across
    let acc = 0
    for (let r = 0; r < list.length; r += across) {
      let rowAmount = 0
      for (let m = 0; m < across && r + m < list.length; m++) rowAmount += Math.abs(rowOf(d, list[r + m]).amount)
      const y = SORTED.baseline + ((acc + rowAmount) / sum) * h
      acc += rowAmount
      for (let m = 0; m < across && r + m < list.length; m++) {
        const i = list[r + m]
        const row = rowOf(d, i)
        const len = (cell - (across > 1 ? 0.012 : 0)) * (0.62 + 0.38 * logNorm(row.amount))
        put(L.targets, i, x0 + m * cell + len / 2, y, 0, 0, len, 1, 0, 0)
      }
    }
    anchors.push({ key: col.key, label: col.label, total: col.total, count: col.count, x: x0, width: colWidth, top: SORTED.baseline + h, baseline: SORTED.baseline })
    // a hairline spine gives each stack the silhouette of a bar
    putGuide(L.guides, 1 + ci, x0 - 0.012, SORTED.baseline + h / 2 - 0.009, 0, Math.PI / 2, h + 0.018, 0.3)
  })
  putGuide(L.guides, 0, 0, SORTED.baseline - 0.018, 0, 0, width, 0.55)
  L.anchors.columns = anchors
  return L
}

/**
 * Set-aside geometry. `emptySide`: the outline of a block of 0; `slot`: the least distance from
 * one block's left edge to the next, so a small block's label and amount have room.
 */
export const SPLIT = { baseline: -0.5, maxSide: 1.3, gap: 0.12, emptySide: 0.1, slot: 0.42 }

/**
 * Three squares on one baseline, spent · tax to set aside · yours. A square's area is its
 * amount (side ∝ √amount), filled with dashes at one density, so each block also holds a
 * share of the rows in proportion to its amount. A block whose amount is 0 (on most days of the
 * year "yours" is) keeps a small empty outline, so the figure still shows all three parts.
 */
export function setAsideLayout(d: FieldDashes, aspect: number): FieldLayout {
  const L = emptyLayout('setAside', d, aspect)
  const split = d.data.stats.split
  const parts: { key: BlockAnchor['key']; label: string; amount: number }[] = [
    { key: 'spent', label: 'Spent', amount: split.spent },
    { key: 'tax', label: 'Tax to set aside', amount: split.tax },
    { key: 'yours', label: 'Yours', amount: split.yours },
  ]
  const roots = parts.map((p) => (p.amount > 0 ? Math.sqrt(p.amount) : 0))
  const empty = roots.map((r) => r === 0)
  const width = halfWidth(aspect) * 2
  // an empty block takes a slot (or, last, just its outline) out of the width the squares share
  const reserved = empty.reduce((s, e, b) => s + (e ? (b < empty.length - 1 ? SPLIT.slot - SPLIT.gap : SPLIT.emptySide) : 0), 0)
  const rootSum = roots.reduce((s, r) => s + r, 0) || 1
  let k = Math.min((width - SPLIT.gap * 2 - reserved) / rootSum, SPLIT.maxSide / Math.max(...roots, 1e-6))
  let sides: number[] = []
  let drawn: number[] = []
  let pitch: number[] = []
  let total = 0
  for (let pass = 0; pass < 4; pass++) {
    sides = roots.map((r) => r * k)
    // the outline drawn: the true square, never smaller than the empty block's (the dashes of a
    // tiny amount fill only its true square, in the outline's corner)
    drawn = sides.map((side) => Math.max(side, SPLIT.emptySide))
    pitch = drawn.map((side, b) => (b < drawn.length - 1 ? Math.max(side + SPLIT.gap, SPLIT.slot) : side))
    total = pitch.reduce((s, x) => s + x, 0)
    if (total <= width + 1e-9) break
    // a small block's slot pushed the row past the stage: shrink the squares that scale
    const scaling = sides.reduce((s, side, b) => s + (side === drawn[b] && (b === drawn.length - 1 || side + SPLIT.gap >= SPLIT.slot) ? side : 0), 0)
    if (scaling <= 0) break
    k *= Math.max(0.2, (width - (total - scaling)) / scaling)
  }
  const area = sides.reduce((s, x) => s + x * x, 0) || 1

  // pools: spending rows fill "spent", income rows go to the tax block first
  const fg = d.foreground
  const expenses: number[] = []
  const income: number[] = []
  const rest: number[] = []
  for (let i = 0; i < fg; i++) {
    const row = rowOf(d, i)
    if (row.isExpense) expenses.push(i)
    else if (row.isIncome) income.push(i)
    else rest.push(i)
  }
  const pools: number[][] = [expenses, [...income, ...rest], []]
  const used = new Set<number>()
  const take = (preferred: number[]): number | undefined => {
    while (preferred.length) {
      const i = preferred.shift()!
      if (!used.has(i)) return i
    }
    return undefined
  }
  let scan = 0
  const leftovers = (): number | undefined => {
    while (scan < fg && used.has(scan)) scan++
    return scan < fg ? scan : undefined
  }

  // one cell = one dash, about four times wider than tall
  const cellH = Math.sqrt(area / Math.max(1, fg) / 4)
  const anchors: BlockAnchor[] = []
  let x = -total / 2
  sides.forEach((side, b) => {
    const rows = Math.max(1, Math.floor(side / cellH))
    const cols = Math.max(1, Math.floor(side / (cellH * 4)))
    const ph = side / rows
    const pw = side / cols
    const blue = parts[b].key === 'tax' ? 1 : 0
    for (let r = 0; r < rows && side > 0; r++) {
      for (let c = 0; c < cols; c++) {
        const i = take(pools[b]) ?? leftovers()
        if (i === undefined) break
        used.add(i)
        const len = pw * 0.76
        put(L.targets, i, x + c * pw + pw * 0.12 + len / 2, SPLIT.baseline + (r + 0.5) * ph, 0, 0, len, 1, blue, 0)
      }
    }
    const outline = drawn[b]
    anchors.push({ key: parts[b].key, label: parts[b].label, amount: parts[b].amount, x, y: SPLIT.baseline, size: outline, ...(empty[b] ? { empty: true } : {}) })
    const g = b * 4
    putGuide(L.guides, g, x + outline / 2, SPLIT.baseline, 0, 0, outline, 0.4)
    putGuide(L.guides, g + 1, x + outline / 2, SPLIT.baseline + outline, 0, 0, outline, 0.4)
    putGuide(L.guides, g + 2, x, SPLIT.baseline + outline / 2, 0, Math.PI / 2, outline, 0.4)
    putGuide(L.guides, g + 3, x + outline, SPLIT.baseline + outline / 2, 0, Math.PI / 2, outline, 0.4)
    x += pitch[b]
  })
  for (let i = 0; i < d.count; i++) if (i >= fg || !used.has(i)) putDeep(d, L.targets, i)
  L.anchors.blocks = anchors
  return L
}

/** Moves positions apart to at least `gap` (less if they do not fit), inside [lo, hi], keeping their order. */
export function spread(values: number[], lo: number, hi: number, gap: number): number[] {
  const order = values.map((v, i) => i).sort((a, b) => values[a] - values[b])
  const g = Math.min(gap, values.length > 1 ? (hi - lo) / (values.length - 1) : gap)
  const v = order.map((i) => Math.min(hi, Math.max(lo, values[i])))
  for (let pass = 0; pass < 40; pass++) {
    let moved = false
    for (let k = 1; k < v.length; k++) {
      const d = v[k] - v[k - 1]
      if (d < g - 1e-9) {
        const push = (g - d) / 2
        v[k - 1] -= push
        v[k] += push
        moved = true
      }
    }
    for (let k = 0; k < v.length; k++) v[k] = Math.min(hi - (v.length - 1 - k) * g, Math.max(lo + k * g, v[k]))
    if (!moved) break
  }
  const out = new Array<number>(values.length)
  order.forEach((i, k) => (out[i] = v[k]))
  return out
}

export const DIAL = { ticks: 100, lanes: 3, maxRadial: 5, radialPitch: 0.034, lanePitch: 0.011 }

/** Angle of tick `p` (0-based), clockwise from twelve o'clock. */
export function tickAngle(p: number): number {
  return Math.PI / 2 - ((p + 0.5) / DIAL.ticks) * Math.PI * 2
}

/**
 * The health score as a dial: 100 tick positions, ticks 1…score built from radial dashes,
 * the rest hairlines. The empty arc is split by how many points each health component
 * loses; a weak point's rows are pulled out of the ring in the middle of its component's
 * share of the empty arc.
 */
export function dialLayout(d: FieldDashes, aspect: number, opts: LayoutOptions = {}): FieldLayout {
  const L = emptyLayout('dial', d, aspect, opts)
  const health = d.data.stats.health
  const score = Math.max(0, Math.min(DIAL.ticks, Math.round(health.score)))
  // on a small stage the dial moves right, leaving room for the weak points' labels on the left
  const radius = opts.compact ? Math.min(0.5, halfWidth(aspect) * 0.46) : Math.min(0.6, halfWidth(aspect) * 0.62)
  const cx = opts.compact ? Math.max(0, halfWidth(aspect) - radius - 0.1) : 0
  // tick geometry scales with the ring so ticks never merge
  const scale = radius / 0.6
  const radialPitch = DIAL.radialPitch * scale
  const lanePitch = DIAL.lanePitch * scale
  const cy = 0.02

  const weakSet = new Set<number>()
  const weakLists = d.data.weakRows.map((list) => {
    const dashes: number[] = []
    for (const rowIndex of list) {
      for (let i = 0; i < d.foreground; i++) if (d.rows[i] === rowIndex) dashes.push(i)
    }
    dashes.forEach((i) => weakSet.add(i))
    return dashes
  })

  const pool: number[] = []
  for (let i = 0; i < d.foreground; i++) if (!weakSet.has(i)) pool.push(i)
  const perTick = score > 0 ? Math.min(DIAL.lanes * DIAL.maxRadial, Math.floor(pool.length / score)) : 0
  const radial = Math.max(1, Math.floor(perTick / DIAL.lanes))
  const lanes = perTick >= DIAL.lanes ? DIAL.lanes : Math.max(1, perTick)
  const span = radial * radialPitch
  const inner = radius - span / 2
  const dashLen = radialPitch * 0.72

  let next = 0
  for (let p = 0; p < score; p++) {
    const a = tickAngle(p)
    const ca = Math.cos(a)
    const sa = Math.sin(a)
    for (let lane = 0; lane < lanes; lane++) {
      const off = (lane - (lanes - 1) / 2) * lanePitch
      for (let r = 0; r < radial; r++) {
        const i = pool[next++]
        if (i === undefined) break
        const rr = inner + (r + 0.5) * radialPitch
        put(L.targets, i, cx + ca * rr - sa * off, cy + sa * rr + ca * off, 0, a, dashLen, 1, 0, 0)
      }
    }
  }
  for (; next < pool.length; next++) putDeep(d, L.targets, pool[next])
  for (let i = d.foreground; i < d.count; i++) putDeep(d, L.targets, i)

  let g = 0
  for (let p = score; p < DIAL.ticks; p++) {
    const a = tickAngle(p)
    putGuide(L.guides, g++, cx + Math.cos(a) * radius, cy + Math.sin(a) * radius, 0, a, span, 0.5)
  }

  // where each weak point sits on the empty arc
  const empty = DIAL.ticks - score
  const lost = health.components.map((c) => ({ id: c.id, lost: Math.max(0, c.weight * (100 - c.score)) }))
  const lostSum = lost.reduce((s, c) => s + c.lost, 0) || 1
  const centres = new Map<string, number>()
  let cursor = score
  for (const c of lost) {
    const share = (c.lost / lostSum) * empty
    centres.set(c.id, cursor + share / 2)
    cursor += share
  }
  const weak: WeakAnchor[] = []
  const ticks = spread(
    health.weakPoints.map((w, wi) => (w.componentId && centres.has(w.componentId) ? centres.get(w.componentId)! : score + ((wi + 0.5) / health.weakPoints.length) * empty)),
    score + 1,
    DIAL.ticks - 1,
    7,
  )
  health.weakPoints.forEach((w, wi) => {
    const tick = ticks[wi]
    const a = Math.PI / 2 - (tick / DIAL.ticks) * Math.PI * 2
    const ca = Math.cos(a)
    const sa = Math.sin(a)
    const list = weakLists[wi] ?? []
    const start = radius + span / 2 + 0.07
    list.forEach((i, k) => {
      const row = rowOf(d, i)
      const lane = (k % 2) - 0.5
      const rr = start + Math.floor(k / 2) * radialPitch + radialPitch / 2
      put(L.targets, i, cx + ca * rr - sa * lane * lanePitch * 1.3, cy + sa * rr + ca * lane * lanePitch * 1.3, 0, a, dashLen, 1, row.isIncome ? 1 : 0, 0)
    })
    const end = start + Math.ceil(Math.max(1, list.length) / 2) * radialPitch + 0.03
    putGuide(L.guides, g++, cx + (ca * (radius + span / 2 + start)) / 2, cy + (sa * (radius + span / 2 + start)) / 2, 0, a, start - radius - span / 2, 0.45)
    weak.push({ id: w.id, title: w.title, metric: w.metric, x: cx + ca * end, y: cy + sa * end, angle: a, side: ca < 0 || opts.compact ? 'left' : 'right' })
  })
  L.anchors.dial = { cx, cy, radius, inner, score, weak }
  return L
}

export const TABLE = { top: 0.62, pitch: 0.175, rows: 8 }

/** The most recent rows as a flat table; everything else falls out of frame and fades. */
export function rowsLayout(d: FieldDashes, aspect: number): FieldLayout {
  const L = emptyLayout('rows', d, aspect)
  const width = Math.min(halfWidth(aspect) * 2, 2.3)
  const x0 = -width / 2
  const x1 = width / 2
  const recent = d.data.recent.slice(0, TABLE.rows)
  const slot = new Map<number, number>()
  recent.forEach((rowIndex, k) => slot.set(rowIndex, k))
  const anchors: RowAnchor[] = []
  for (let i = 0; i < d.count; i++) {
    const s = i * 4
    const k = i < d.foreground ? slot.get(d.rows[i]) : undefined
    if (i >= d.foreground) {
      putDeep(d, L.targets, i)
    } else if (k !== undefined) {
      const row = rowOf(d, i)
      const len = 0.05 + 0.2 * logNorm(row.amount)
      const y = TABLE.top - (k + 0.5) * TABLE.pitch
      put(L.targets, i, x0 + len / 2, y, 0, 0, len, 1, row.isIncome ? 1 : 0, 0)
      anchors[k] = { rowIndex: d.rows[i], date: row.date, merchant: row.merchant, category: row.categoryLabel, amount: row.amount, isIncome: row.isIncome, y, x0, x1, dashEnd: x0 + len }
    } else {
      // fall out of the bottom of the stage, fading as they go
      const x = (d.seeds[s] * 2 - 1) * aspect
      put(L.targets, i, x, -1.35 - d.seeds[s + 1] * 0.9, -0.4 * d.seeds[s + 2], d.seeds[s + 3] * 0.6 - 0.3, 0.06, 0, 0, 0)
    }
  }
  for (let r = 0; r <= TABLE.rows; r++) putGuide(L.guides, r, 0, TABLE.top - r * TABLE.pitch, 0, 0, width, r === 0 ? 0.6 : 0.3)
  L.anchors.rows = anchors.filter(Boolean)
  return L
}

/** The logo's bars on its 32-unit grid: left-aligned, each longer than the one above. */
export const MARK_BARS = [
  { x: 2, y: 6, w: 12, h: 4 },
  { x: 2, y: 14, w: 20, h: 4 },
  { x: 2, y: 22, w: 28, h: 4 },
] as const

/** Every dash, foreground and background, gathers into the three-bar mark. */
export function markLayout(d: FieldDashes, aspect: number): FieldLayout {
  const L = emptyLayout('mark', d, aspect)
  const unit = Math.min(0.062, (halfWidth(aspect) * 2) / 30)
  const top = 6
  const bottom = 26
  const left = 2
  const right = 30
  const ox = -((left + right) / 2) * unit
  const oy = ((top + bottom) / 2) * unit
  const total = MARK_BARS.reduce((s, b) => s + b.w * b.h, 0)
  // rows per bar so the cells add up to about one per dash, cells ~4:1
  const h0 = MARK_BARS[0].h
  const rows = Math.max(1, Math.round(Math.sqrt((d.count * 4 * h0 * h0) / total)))
  const cells: [number, number, number][] = []
  for (const bar of MARK_BARS) {
    const h = bar.h * unit
    const w = bar.w * unit
    const ph = h / rows
    const cols = Math.max(1, Math.round(w / (ph * 4)))
    const pw = w / cols
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) cells.push([ox + bar.x * unit + c * pw + pw / 2, oy - bar.y * unit - (r + 0.5) * ph, pw * 0.8])
    }
  }
  for (let i = 0; i < d.count; i++) {
    // dashes beyond the last cell double up on earlier ones, so nothing floats outside the mark
    const cell = cells[i < cells.length ? i : Math.floor(d.seeds[i * 4] * cells.length)]
    put(L.targets, i, cell[0], cell[1], 0, 0, cell[2], 1, 0, 0)
  }
  L.anchors.mark = { left: ox + left * unit, right: ox + right * unit, top: oy - top * unit, bottom: oy - bottom * unit }
  return L
}

/** Keeps the largest `max − 1` named columns and folds the rest into "Other". */
export function regroup(columns: readonly FieldColumn[], max: number): FieldColumn[] {
  if (columns.length <= max) return [...columns]
  const named = columns.filter((c) => c.key !== 'other')
  const head = named.slice(0, max - 1)
  const tail = columns.filter((c) => !head.includes(c))
  return [
    ...head,
    {
      key: 'other',
      label: 'Other',
      total: Math.round(tail.reduce((s, c) => s + c.total, 0) * 100) / 100,
      count: tail.reduce((s, c) => s + c.count, 0),
      categoryIds: tail.flatMap((c) => c.categoryIds),
    },
  ]
}

const BUILDERS: Record<FieldStateName, (d: FieldDashes, aspect: number, opts?: LayoutOptions) => FieldLayout> = {
  noise: noiseLayout,
  statement: statementLayout,
  sorted: sortedLayout,
  setAside: setAsideLayout,
  dial: dialLayout,
  rows: rowsLayout,
  mark: markLayout,
}

export function layoutFor(state: FieldStateName, d: FieldDashes, aspect: number, opts: LayoutOptions = {}): FieldLayout {
  const l = BUILDERS[state](d, aspect, opts)
  l.compact = !!opts.compact
  return l
}

export function allLayouts(d: FieldDashes, aspect: number, opts: LayoutOptions = {}): FieldLayout[] {
  return STATE_NAMES.map((s) => layoutFor(s, d, aspect, opts))
}
