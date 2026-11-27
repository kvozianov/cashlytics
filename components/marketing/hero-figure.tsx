import type { CSSProperties, ReactNode } from "react"
import { Fig } from "@/components/system"
import { cn } from "@/lib/utils"
import { LiveCaption, LiveFigureRoot, LiveNote, LivePlate, StaticLayer } from "./hero-figure-live"

export type HeroFigureState = "sorted" | "setAside" | "mark"

type HeroFigureProps = {
  state: HeroFigureState
  n: number | string
  /** Shown until the live figure replaces it with its own, numbered caption. */
  caption: ReactNode
  className?: string
}

const NOTE: Record<HeroFigureState, string> = {
  sorted: "Fictional data",
  setAside: "Fictional data · tax illustrative",
  mark: "Fictional data",
}

/**
 * The figure plate in a page hero: one settled state of the dash field, with
 * its Fig. caption. The server draws it as static dashes, so it needs no script
 * and never holds up the text beside it; the live field takes over once it has
 * drawn, on the same box.
 */
export function HeroFigure({ state, n, caption, className }: HeroFigureProps) {
  return (
    <LiveFigureRoot state={state}>
      <Fig
        n={n}
        caption={<LiveCaption fallback={caption} />}
        note={<LiveNote fallback={NOTE[state]} live="Fictional demo data · generated today" />}
        className={cn(
          "sm:max-lg:ml-auto sm:max-lg:w-[calc(75%-6px)]",
          // the live caption for these runs to two lines; hold the room so nothing below moves
          state !== "mark" && "[&_figcaption>span:first-child]:min-h-[2lh]",
          className,
        )}
      >
        <div className="relative aspect-[4/3] w-full">
          <StaticLayer>
            <div aria-hidden="true">
              <DashPlate dashes={PLATES[state]} />
              {state === "setAside" && <BlockLabels />}
            </div>
          </StaticLayer>
          <LivePlate />
        </div>
      </Fig>
    </LiveFigureRoot>
  )
}

/* ------------------------------------------------------------------ */

type Dash = {
  /** left edge, top edge and length, in % of the plate */
  x: number
  y: number
  w: number
  tone: "ink" | "brand" | "deep"
}

function DashPlate({ dashes }: { dashes: Dash[] }) {
  return (
    <>
      {dashes.map((d, i) => (
        <span
          key={i}
          className={cn(
            "absolute h-[2px]",
            d.tone === "brand" ? "bg-brand" : d.tone === "deep" ? "bg-faint/35" : "bg-foreground",
          )}
          style={{ left: `${d.x}%`, top: `${d.y}%`, width: `${d.w}%` } as CSSProperties}
        />
      ))}
    </>
  )
}

// mulberry32: the same plate on the server and in every browser
function prng(seed: number) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const round = (v: number) => Math.round(v * 100) / 100

/** A few far-off dashes in an empty corner of the plate, the noise the rest was sorted out of. */
function deepDashes(rand: () => number, count: number, box: { x0: number; x1: number; y0: number; y1: number }, blue = 0.18): Dash[] {
  return Array.from({ length: count }, () => ({
    x: round(box.x0 + rand() * (box.x1 - box.x0)),
    y: round(box.y0 + rand() * (box.y1 - box.y0)),
    w: round(1.2 + rand() * 3.4),
    tone: rand() < blue ? ("brand" as const) : ("deep" as const),
  }))
}

/* Category columns, tallest first: each column a stack of payments. */
function sortedPlate(): Dash[] {
  const rand = prng(2026)
  const heights = [0.94, 0.7, 0.56, 0.47, 0.38, 0.3, 0.24, 0.18, 0.13, 0.09]
  // rent-like columns leave tall steps; small payments pack solid
  const pitch = [5.6, 2.3, 1.55, 1.3, 1.15, 1.05, 1, 1, 0.95, 0.95]
  const left = 7
  const right = 93
  const baseline = 86
  const top = 14
  const step = (right - left) / heights.length
  const colW = step * 0.66
  const out: Dash[] = []
  heights.forEach((h, c) => {
    const x0 = left + c * step
    const height = h * (baseline - top)
    const across = pitch[c] < 1.2 ? 3 : pitch[c] < 2 ? 2 : 1
    const cell = colW / across
    for (let y = baseline - 1.4; y > baseline - height; y -= pitch[c] * (0.75 + rand() * 0.5)) {
      for (let m = 0; m < across; m++) {
        const len = (cell - (across > 1 ? 0.7 : 0)) * (0.6 + rand() * 0.4)
        out.push({ x: round(x0 + m * cell), y: round(y), w: round(len), tone: "ink" })
      }
    }
  })
  return [...deepDashes(rand, 26, { x0: 52, x1: 92, y0: 8, y1: 46 }), ...out, { x: left, y: baseline + 2.2, w: right - left, tone: "deep" }]
}

/* Three squares on one baseline: spent, tax to set aside, yours. Area is the amount. */
const BLOCKS = [
  { key: "spent", label: "Spent", share: 0.58 },
  { key: "tax", label: "Tax", share: 0.17 },
  { key: "yours", label: "Yours", share: 0.25 },
] as const

// plate is 4:3; the squares are measured in plate-height units and converted to % of width
const ASPECT = 4 / 3
const SPLIT = { baseline: 78, gap: 4.5, maxSide: 58 }

function blockGeometry() {
  const roots = BLOCKS.map((b) => Math.sqrt(b.share))
  const rootSum = roots.reduce((s, r) => s + r, 0)
  // as large as fits: no taller than maxSide, no wider than 86 % of the plate
  const k = Math.min(SPLIT.maxSide / Math.max(...roots), ((86 - SPLIT.gap * 2) * ASPECT) / rootSum)
  const sides = roots.map((r) => r * k) // in % of height
  const widths = sides.map((s) => s / ASPECT) // the same sides in % of width
  const total = widths.reduce((s, w) => s + w, 0) + SPLIT.gap * 2
  let x = (100 - total) / 2
  return BLOCKS.map((b, i) => {
    const g = { ...b, x, side: sides[i], width: widths[i] }
    x += widths[i] + SPLIT.gap
    return g
  })
}

function setAsidePlate(): Dash[] {
  const rand = prng(1127)
  const out: Dash[] = []
  const cellH = 2.6
  for (const b of blockGeometry()) {
    const rows = Math.floor(b.side / cellH)
    const ph = b.side / rows
    const cols = Math.max(1, Math.round(b.width / (ph * 2.6)))
    const pw = b.width / cols
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        out.push({
          x: round(b.x + c * pw + pw * 0.12),
          y: round(SPLIT.baseline - (r + 0.5) * ph),
          w: round(pw * 0.76),
          tone: b.key === "tax" ? "brand" : "ink",
        })
      }
    }
  }
  return [...deepDashes(rand, 18, { x0: 6, x1: 94, y0: 6, y1: 14 }, 0.1), ...out]
}

function BlockLabels() {
  return (
    <>
      {blockGeometry().map((b) => (
        <span
          key={b.key}
          className={cn("t-label absolute text-[10px] text-muted-foreground", b.key === "tax" && "text-brand")}
          style={{ left: `${b.x}%`, top: `${SPLIT.baseline + 3}%` }}
        >
          {b.label}
        </span>
      ))}
    </>
  )
}

/* The three-dash mark, made of rows of dashes. Same 32-unit geometry as the logo. */
const MARK = [
  { x: 2, y: 6, w: 12, h: 4 },
  { x: 2, y: 14, w: 20, h: 4 },
  { x: 2, y: 22, w: 28, h: 4 },
]

function markPlate(): Dash[] {
  const rand = prng(32)
  // the 28 × 20 unit mark, centred; one unit in % of height and of width
  const uh = 2.8
  const uw = uh / ASPECT
  const ox = 50 - 16 * uw
  const oy = 50 - 16 * uh
  const rows = 5
  const out: Dash[] = []
  for (const bar of MARK) {
    const ph = (bar.h * uh) / rows
    const w = bar.w * uw
    const cols = Math.max(1, Math.round(w / (ph * 2.2)))
    const pw = w / cols
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        out.push({
          x: round(ox + bar.x * uw + c * pw + pw * 0.08),
          y: round(oy + bar.y * uh + (r + 0.3) * ph),
          w: round(pw * 0.84),
          tone: "ink",
        })
      }
    }
  }
  return [
    ...deepDashes(rand, 12, { x0: 4, x1: 16, y0: 8, y1: 92 }),
    ...deepDashes(rand, 16, { x0: 80, x1: 95, y0: 8, y1: 92 }),
    ...out,
  ]
}

const PLATES: Record<HeroFigureState, Dash[]> = {
  sorted: sortedPlate(),
  setAside: setAsidePlate(),
  mark: markPlate(),
}
