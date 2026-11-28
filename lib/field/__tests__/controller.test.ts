import { describe, expect, it } from 'vitest'

import { captionFor, captionText } from '@/components/field/field-caption'
import { DEFAULT_TOP_FADE, FieldController } from '@/components/field/controller'

import { buildDataset } from '../data'
import { LEDGER_TONE, ledgerTone } from '../layouts'

const data = buildDataset('2026-11-27')

describe('ledger tone', () => {
  it('leaves rows with a clear gap as they are', () => {
    for (const t of [1, 2, 3]) {
      const r = ledgerTone(t + LEDGER_TONE.gap + 0.01, t)
      expect(r.width).toBeCloseTo(t, 6)
      expect(r.alpha).toBeCloseTo(1, 6)
    }
  })

  it('merges packed rows into abutting bands of one tone', () => {
    for (const t of [1, 2, 3]) {
      for (const s of [0.05, 0.4, t * 0.9, t]) {
        const r = ledgerTone(s, t)
        expect(r.width).toBeCloseTo(s, 6)
        expect(r.alpha).toBeCloseTo(LEDGER_TONE.alpha, 6)
      }
    }
  })

  it('changes smoothly, never widens past the spacing and never darkens a row', () => {
    for (const t of [0.8, 2, 3]) {
      let last = ledgerTone(0.01, t)
      for (let s = 0.02; s < 12; s += 0.01) {
        const r = ledgerTone(s, t)
        expect(r.width).toBeLessThanOrEqual(Math.max(s, t) + 1e-9)
        expect(r.alpha).toBeLessThanOrEqual(1 + 1e-9)
        expect(Math.abs(r.width - last.width)).toBeLessThan(0.05)
        expect(Math.abs(r.alpha - last.alpha)).toBeLessThan(0.05)
        last = r
      }
    }
  })

  it('handles degenerate input', () => {
    for (const [s, t] of [
      [0, 0],
      [0, 2],
      [3, 0],
    ]) {
      const r = ledgerTone(s, t)
      expect(Number.isFinite(r.width) && Number.isFinite(r.alpha)).toBe(true)
    }
  })
})

describe('controller: jump without flight', () => {
  const ready = () => {
    const c = new FieldController()
    c.setTier('full')
    c.setData(data)
    return c
  }

  it('lands the first call at once, then flies', () => {
    const c = ready()
    c.markDrawn()
    c.setState(4)
    expect(c.value).toBe(4)
    expect(c.getSnapshot().step).toBe(4)
    c.setState(2)
    expect(c.value).toBe(4)
    expect(c.getState()).toBe(2)
  })

  it('lands every call before the first frame is drawn', () => {
    const c = ready()
    c.setState(0)
    c.setState(3)
    expect(c.value).toBe(3)
    c.markDrawn()
    c.setState(5)
    expect(c.value).toBe(3)
  })

  it('jump and { immediate } land at once; { immediate: false } always flies', () => {
    const c = ready()
    c.setState(1, { immediate: false })
    expect(c.value).toBe(0)
    c.markDrawn()
    c.jump(5)
    expect(c.value).toBe(5)
    expect(c.getSnapshot().step).toBe(5)
    c.setState(2, { immediate: true })
    expect(c.value).toBe(2)
  })

  it('clamps and ignores bad input', () => {
    const c = ready()
    c.jump(42)
    expect(c.value).toBe(6)
    c.jump(Number.NaN)
    expect(c.value).toBe(0)
  })

  it('marks drawn only once data is there, and again after new data', () => {
    const c = new FieldController()
    c.markDrawn()
    expect(c.getSnapshot().drawn).toBe(false)
    c.setTier('full')
    c.setData(data)
    c.markDrawn()
    expect(c.getSnapshot().drawn).toBe(true)
    c.setData(buildDataset('2026-03-14'))
    expect(c.getSnapshot().drawn).toBe(false)
  })
})

describe('controller: top fade', () => {
  it('defaults to the header band on the page and to nothing on a plate', () => {
    expect(new FieldController().topFade).toBe(DEFAULT_TOP_FADE)
    expect(DEFAULT_TOP_FADE).toBe(76)
    expect(new FieldController({ local: true }).topFade).toBe(0)
    expect(new FieldController({ topFade: 120 }).topFade).toBe(120)
  })

  it('takes a new height, never below 0', () => {
    const c = new FieldController()
    c.setTopFade(90)
    expect(c.topFade).toBe(90)
    c.setTopFade(-5)
    expect(c.topFade).toBe(0)
    c.setTopFade(Number.NaN)
    expect(c.topFade).toBe(0)
  })
})

describe('caption', () => {
  it('has a full and a compact form for every state, with the same lead', () => {
    for (let k = 0; k <= 6; k++) {
      const t = captionText(k, data.stats)
      expect(t.full).toBe(`Fig. ${k} — ${t.body}`)
      expect(t.compact).toBe(`Fig. ${k} — ${t.compactBody}`)
      expect(t.compact.length).toBeLessThanOrEqual(t.full.length)
      expect(captionFor(k, data.stats)).toBe(t.full)
      expect(captionFor(k, data.stats, { compact: true })).toBe(t.compact)
    }
  })

  it('rounds and clamps the step', () => {
    expect(captionText(2.4, data.stats).step).toBe(2)
    expect(captionText(9, data.stats).step).toBe(6)
    expect(captionText(-1, data.stats).step).toBe(0)
  })
})
