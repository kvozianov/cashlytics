'use client'

import { useEffect, useRef, type CSSProperties } from 'react'

import { money, moneyCompact, signedMoney } from '@/lib/demo/format'
import type { FieldStats } from '@/lib/field/data'
import type { FieldLayout, FieldStateName } from '@/lib/field/layouts'
import { cn } from '@/lib/utils'

import { toStateIndex, useFieldController, useFieldSnapshot } from './context'

const LABEL = 'font-mono text-[11px] leading-[1.35] font-normal tracking-[0.04em] uppercase'
const FIGURE = 'font-sans font-medium tabular-nums tracking-[-0.02em]'
const BRAND: CSSProperties = { color: 'var(--brand, #1D2BFF)' }

/** Stage space → a position in the stage box, using the stage's live aspect ratio. */
function at(x: number, y: number, aspect: number): CSSProperties {
  return { left: `calc((${x} / var(--field-aspect, ${aspect}) + 1) * 50%)`, top: `${((1 - y) / 2) * 100}%` }
}

function widthOf(w: number, aspect: number): string {
  return `calc(${w} / var(--field-aspect, ${aspect}) * 50%)`
}

function shortLabel(label: string): string {
  if (label === 'Tax payments') return 'Tax paid'
  return label.split('&')[0].trim()
}

/**
 * HTML labels laid over a settled figure: column names and totals, block amounts, the score
 * and weak points, the table rows. Each set fades with its state and follows the pointer
 * tilt. Pass `state` to render one set; leave it out to render every set.
 */
export function FieldLabels({ state, className }: { state?: FieldStateName | number; className?: string }) {
  const c = useFieldController()
  const { ready, stats, layouts } = useFieldSnapshot()
  const rootRef = useRef<HTMLDivElement>(null)
  const tiltRef = useRef<HTMLDivElement>(null)
  const only = state === undefined ? null : toStateIndex(state)

  useEffect(() => {
    const box = { x: NaN, y: NaN, w: NaN, h: NaN }
    const tilt = { x: NaN, y: NaN, h: NaN }
    const opacities = new Map<Element, number>()
    return c.onFrame(() => {
      const root = rootRef.current
      const inner = tiltRef.current
      if (!root || !inner) return
      const s = c.stage
      if (s.x !== box.x || s.y !== box.y || s.width !== box.w || s.height !== box.h) {
        box.x = s.x
        box.y = s.y
        box.w = s.width
        box.h = s.height
        // labels are placed in stage units over the stage's real aspect, like the dashes
        root.style.setProperty('--field-aspect', String(s.width / s.height))
        if (!c.local) {
          root.style.transform = `translate3d(${s.x}px, ${s.y}px, 0)`
          root.style.width = `${s.width}px`
          root.style.height = `${s.height}px`
        }
      }
      // follow the camera's pointer tilt, so labels stay on their dashes
      if (Math.abs(c.tiltX - tilt.x) > 0.01 || Math.abs(c.tiltY - tilt.y) > 0.01 || s.height !== tilt.h) {
        tilt.x = c.tiltX
        tilt.y = c.tiltY
        tilt.h = s.height
        inner.style.transform = `perspective(${Math.round(s.height * 1.5)}px) rotateX(${(-c.tiltY).toFixed(2)}deg) rotateY(${(-c.tiltX).toFixed(2)}deg)`
      }
      for (const el of inner.children) {
        const k = Number((el as HTMLElement).dataset.fieldState)
        const p = c.presence(k)
        const o = p < 0.01 ? 0 : p > 0.99 ? 1 : Math.round(p * 1000) / 1000
        if (opacities.get(el) === o) continue
        opacities.set(el, o)
        const style = (el as HTMLElement).style
        style.opacity = String(o)
        style.visibility = o === 0 ? 'hidden' : 'visible'
      }
    })
  }, [c])

  if (!ready || !stats || !layouts) return null
  const show = (k: number) => only === null || only === k

  return (
    <div
      ref={rootRef}
      className={cn('pointer-events-none @container', c.local ? 'absolute inset-0' : 'fixed top-0 left-0 z-0', className)}
    >
      <div ref={tiltRef} className="absolute inset-0 will-change-transform">
        {show(2) && <SortedLabels layout={layouts[2]} />}
        {show(3) && <SplitLabels layout={layouts[3]} stats={stats} />}
        {show(4) && <DialLabels layout={layouts[4]} stats={stats} />}
        {show(5) && <RowLabels layout={layouts[5]} />}
      </div>
    </div>
  )
}

function Group({ state, children }: { state: number; children: React.ReactNode }) {
  return (
    <div data-field-state={state} className="absolute inset-0" style={{ opacity: 0, visibility: 'hidden' }}>
      {children}
    </div>
  )
}

function SortedLabels({ layout }: { layout: FieldLayout }) {
  const cols = layout.anchors.columns ?? []
  const a = layout.aspect
  const pitch = cols.length > 1 ? cols[1].x - cols[0].x : 0.3
  return (
    <Group state={2}>
      {cols.map((col) => (
        <div
          key={col.key}
          className="absolute pt-2.5 pr-1"
          style={{ ...at(col.x, col.baseline, a), width: widthOf(pitch, a) }}
        >
          <p className={cn(LABEL, 'text-muted-foreground @max-[34rem]:text-[10px] @max-[34rem]:tracking-normal')}>
            <span className="hidden @[46rem]:inline">{col.label}</span>
            <span className="@[46rem]:hidden">{shortLabel(col.label)}</span>
          </p>
          <p className={cn(FIGURE, 'mt-0.5 text-[13px] text-foreground @[46rem]:text-[15px]')}>
            <span className="hidden @[34rem]:inline">{money(col.total, { whole: true })}</span>
            <span className="@[34rem]:hidden">{moneyCompact(col.total)}</span>
          </p>
        </div>
      ))}
    </Group>
  )
}

function SplitLabels({ layout, stats }: { layout: FieldLayout; stats: FieldStats }) {
  const blocks = layout.anchors.blocks ?? []
  const a = layout.aspect
  return (
    <Group state={3}>
      {blocks.map((b) => (
        <div key={b.key} className="absolute pt-3 pr-3" style={{ ...at(b.x, b.y, a), width: widthOf(b.size, a), minWidth: '5.5rem' }}>
          <p className={cn(LABEL, 'text-muted-foreground')}>{b.key === 'tax' ? 'Tax to set aside' : b.label}</p>
          <p className={cn(FIGURE, 'mt-1 text-[17px] whitespace-nowrap @[40rem]:text-[22px]')} style={b.key === 'tax' ? BRAND : undefined}>
            {money(b.amount, { whole: true })}
          </p>
          {b.key === 'tax' && <p className={cn(LABEL, 'mt-1.5 inline-block rounded-full border border-current px-1.5 text-[9.5px] text-muted-foreground')}>Illustrative</p>}
        </div>
      ))}
      <p className={cn(LABEL, 'absolute text-muted-foreground')} style={{ ...at(blocks[0]?.x ?? 0, (blocks[0]?.y ?? 0) + Math.max(...blocks.map((b) => b.size), 0), a), transform: 'translateY(-100%)', paddingBottom: 10 }}>
        {stats.split.year} so far · {money(stats.split.income, { whole: true })} in
      </p>
    </Group>
  )
}

function DialLabels({ layout, stats }: { layout: FieldLayout; stats: FieldStats }) {
  const dial = layout.anchors.dial
  if (!dial) return null
  const a = layout.aspect
  return (
    <Group state={4}>
      <div className="absolute -translate-x-1/2 -translate-y-1/2 text-center" style={at(dial.cx, dial.cy, a)}>
        <p className={cn(FIGURE, 'text-[clamp(2.25rem,14cqw,6.5rem)] leading-[0.9] tracking-[-0.045em] @max-[34rem]:text-[2.25rem]')}>{dial.score}</p>
        <p className={cn(LABEL, 'mt-2 text-muted-foreground @max-[34rem]:mt-1 @max-[34rem]:text-[10px]')}>
          of 100<span className="hidden @[34rem]:inline"> · </span>
          <br className="@[34rem]:hidden" />
          {stats.health.label}
        </p>
      </div>
      {dial.weak.map((w, i) => (
        <div
          key={w.id}
          className={cn('absolute -translate-y-1/2', w.side === 'left' ? '-translate-x-full pr-2 text-right' : 'pl-2')}
          style={at(w.x, w.y, a)}
        >
          {layout.compact ? (
            <p className={LABEL}>{i + 1}</p>
          ) : (
            <div className="max-w-[15rem]">
              <p className="font-sans text-[13px] leading-tight font-medium text-pretty @[44rem]:text-[14px]">{w.title}</p>
              <p className={cn(LABEL, 'mt-0.5 text-muted-foreground')}>{w.metric}</p>
            </div>
          )}
        </div>
      ))}
      {layout.compact && (
        // small stages: the weak points as a numbered list in the free corner
        <ol className="absolute bottom-0 left-0 max-w-[46%] space-y-2">
          {dial.weak.map((w, i) => (
            <li key={w.id} className="flex gap-2">
              <span className={cn(LABEL, 'text-muted-foreground')}>{i + 1}</span>
              <span>
                <span className="block font-sans text-[12.5px] leading-tight font-medium @[40rem]:text-[14px]">{w.title}</span>
                <span className={cn(LABEL, 'block text-muted-foreground')}>{w.metric}</span>
              </span>
            </li>
          ))}
        </ol>
      )}
    </Group>
  )
}

function RowLabels({ layout }: { layout: FieldLayout }) {
  const rows = layout.anchors.rows ?? []
  const a = layout.aspect
  if (!rows.length) return null
  const { x0, x1 } = rows[0]
  const text = x0 + Math.min(0.32, (x1 - x0) * 0.16)
  const mid = x0 + (x1 - x0) * 0.58
  return (
    <Group state={5}>
      {rows.map((r) => (
        <div key={r.rowIndex} className="absolute -translate-y-1/2" style={{ ...at(text, r.y, a), width: widthOf(x1 - text, a) }}>
          <div className="flex items-baseline gap-3">
            <p className="min-w-0 flex-1 truncate font-sans text-[14px] leading-tight @[40rem]:text-[16px]">{r.merchant}</p>
            <p
              className={cn(LABEL, 'hidden min-w-0 truncate text-muted-foreground @[34rem]:block')}
              style={{ width: `${((x1 - mid) / (x1 - text)) * 100 - 22}%` }}
            >
              {r.category}
            </p>
            <p className={cn(FIGURE, 'shrink-0 text-right text-[14px] @[40rem]:text-[16px]')} style={r.isIncome ? BRAND : undefined}>
              {signedMoney(r.amount)}
            </p>
          </div>
        </div>
      ))}
    </Group>
  )
}
