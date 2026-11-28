"use client"

import { useEffect, useRef, useSyncExternalStore, type ReactNode } from "react"
import { FieldCanvas, FieldProvider, useField, type FieldTier } from "@/components/field"

const noSubscribe = () => () => {}
// `?rm=1` shows the page as it looks without WebGL or with reduced motion.
const forcedTier = (): FieldTier | undefined => (new URLSearchParams(window.location.search).get("rm") === "1" ? "static" : undefined)

/** The page's one field: a fixed canvas behind everything, driven by scroll. */
export function LandingField({ children }: { children: ReactNode }) {
  const tier = useSyncExternalStore(noSubscribe, forcedTier, () => undefined)
  return (
    <FieldProvider tier={tier}>
      <FieldCanvas />
      <Choreography />
      {children}
    </FieldProvider>
  )
}

// How far the dial loosens toward noise while the kinetic band passes.
const RELAX = 0.42

const clamp01 = (x: number) => Math.min(1, Math.max(0, x))
function smooth(a: number, b: number, x: number) {
  const t = clamp01((x - a) / (b - a || 1))
  return t * t * (3 - 2 * t)
}

type Chapter = {
  text: HTMLElement
  /** Scroll position where the text reaches its reading position (desktop: pins). */
  arrive: number
  /** Desktop: where the pinned text lets go. Phones: = arrive. */
  release: number
  /** Phones: the text's top in the document, for the mask at the stage's edge. */
  top: number
}

type Marks = {
  narrow: boolean
  chapters: Chapter[]
  /** Phones: the sticky stage's height, and how far before its text a figure starts to fly. */
  stickyH: number
  flight: number
  /** The story's sticky stage starts to leave, and has left. */
  leaveStart: number
  leaveEnd: number
  frameEnter: number
  frameSettled: number
  /** The demo frame's body has scrolled out above the viewport. */
  frameGone: number
  /** Where the stage moves from the story to the frame (nothing of either is on screen). */
  toFrame: number
  footStart: number
  footEnd: number
  readingTop: number
  readingBottom: number
  /** The mark's stage: the lower part of the footer's anchor that is in view at the very bottom, at the left margin. */
  mark: { left: number; width: number; height: number }
}

/**
 * One scroll reader for the whole page. It maps the scroll position to the field's
 * state (noise → statement → sorted → set aside → dial, then the demo rows and the
 * mark), moves the field's stage from the story to the demo frame to the footer, hands
 * the chapter text over between pinned scenes (desktop) or masks it line by line as it
 * slides under the sticky stage (phones), and pauses the field while an opaque stretch
 * of the page covers it.
 */
function Choreography() {
  const { setState, setStage, trackStage, setActive, tier } = useField()
  // setActive is rebuilt whenever the field re-renders; keep the scroll reader alive across that
  const setActiveRef = useRef(setActive)
  useEffect(() => {
    setActiveRef.current = setActive
  }, [setActive])

  useEffect(() => {
    const q = <T extends Element = HTMLElement>(s: string) => document.querySelector<T>(s)
    const still = window.matchMedia("(prefers-reduced-motion: reduce)")
    let marks: Marks | null = null
    let raf = 0
    let stageEl: Element | null | undefined
    let active = true
    let last = NaN
    const shown = new Map<HTMLElement, { opacity: string; transform: string; mask: string }>()

    const measure = () => {
      const y = window.scrollY
      const vh = window.innerHeight
      const story = q("[data-landing='story']")
      const storyStage = q("[data-field-stage='story']")
      const sticky = storyStage?.parentElement
      const frame = q("[data-field-stage='frame']")
      const anchor = q("[data-field-anchor='mark']")
      const reading = q("[data-landing='reading']")
      const articles = Array.from(document.querySelectorAll<HTMLElement>("[data-chapter]"))
      if (!story || !sticky || !frame || !anchor || articles.length < 4) {
        marks = null
        return
      }
      const box = (el: Element) => {
        const r = el.getBoundingClientRect()
        return { top: r.top + y, bottom: r.bottom + y, height: r.height }
      }
      const narrow = window.innerWidth < 1024
      const stickyH = sticky.getBoundingClientRect().height
      const px = (v: string) => parseFloat(v) || 0
      const chapters = articles.map((article): Chapter => {
        const text = article.querySelector<HTMLElement>("[data-chapter-text]") ?? article
        const a = box(article)
        if (narrow) {
          // the text's top sits just under the sticky stage
          const top = a.top + px(getComputedStyle(article).paddingTop)
          return { text, arrive: top - stickyH - 28, release: top - stickyH - 28, top }
        }
        // the text sits centred in a screen-high sticky box: it pins when the box reaches
        // the top, and lets go when the box meets the end of the article
        const stick = text.parentElement ?? text
        return {
          text,
          arrive: a.top,
          release: a.bottom - stick.offsetHeight,
          top: a.top,
        }
      })
      const s = box(story)
      const f = box(frame)
      const a = box(anchor)
      const r = reading ? box(reading) : { top: Infinity, bottom: -Infinity }
      const leaveEnd = s.bottom
      const frameEnter = Math.max(leaveEnd, f.top - vh)
      const maxScroll = document.documentElement.scrollHeight - vh
      const footEnd = Math.min(maxScroll, a.top + a.height / 2 - vh / 2)
      const vw = window.innerWidth
      const pad = vw >= 1024 ? 48 : vw >= 640 ? 32 : 20
      const column = Math.min(vw, 1440) - pad * 2
      const markH = Math.max(120, Math.min(a.height, a.bottom - maxScroll - 88))
      marks = {
        narrow,
        chapters,
        stickyH,
        // phones: a figure flies while its text rises through the lower part of the screen,
        // after the text before it has gone under the stage
        flight: (vh - stickyH) * 0.36,
        leaveStart: s.bottom - stickyH,
        leaveEnd,
        frameEnter,
        frameSettled: Math.max(frameEnter + vh * 0.2, f.top + f.height / 2 - vh / 2),
        frameGone: f.bottom,
        toFrame: (leaveEnd + frameEnter) / 2,
        footStart: Math.min(footEnd - vh * 0.4, a.top - vh * 1.5),
        footEnd,
        readingTop: r.top,
        readingBottom: r.bottom,
        mark: { left: (vw - Math.min(vw, 1440)) / 2 + pad, width: Math.min(column, markH * 1.15), height: markH },
      }
    }

    // where a figure flies, as a share of the stretch between two chapters
    const flightOf = (m: Marks, i: number) => {
      const c = m.chapters
      if (m.narrow) return [c[i + 1].arrive - m.flight, c[i + 1].arrive]
      const w = c[i + 1].arrive - c[i].release
      return [c[i].release + w * 0.08, c[i + 1].arrive - w * 0.06]
    }

    const stateAt = (y: number, m: Marks) => {
      const c = m.chapters
      const vh = window.innerHeight
      // noise → statement as the story comes up under the hero
      if (y < c[0].arrive) return smooth(c[0].arrive - vh * 0.7, c[0].arrive - vh * 0.04, y)
      for (let i = 0; i < 3; i++) {
        if (y < c[i + 1].arrive) {
          const [a, b] = flightOf(m, i)
          return 1 + i + smooth(a, b, y)
        }
      }
      if (y < m.frameEnter) return 4 + RELAX * smooth(m.leaveStart, m.leaveEnd, y)
      if (y < m.frameSettled) return 4 + RELAX + (1 - RELAX) * smooth(m.frameEnter, m.frameSettled, y)
      if (y < m.footStart) return 5
      return 5 + smooth(m.footStart, m.footEnd, y)
    }

    const write = (el: HTMLElement, opacity: string, transform: string, mask: string) => {
      const was = shown.get(el)
      if (was && was.opacity === opacity && was.transform === transform && was.mask === mask) return
      shown.set(el, { opacity, transform, mask })
      el.style.opacity = opacity
      el.style.transform = transform
      el.style.maskImage = mask
      el.style.setProperty("-webkit-mask-image", mask)
    }

    // desktop: the old text fades as it starts to leave, before it reaches the header; the
    // next one fades and settles in over the last stretch before it pins
    const handOff = (y: number, m: Marks) => {
      const c = m.chapters
      const vh = window.innerHeight
      const move = !still.matches
      c.forEach((ch, i) => {
        const from = i > 0 ? c[i - 1].release : ch.arrive - vh * 0.6
        const e = clamp01((y - from) / (ch.arrive - from || 1))
        let opacity = smooth(0.36, 0.9, e)
        let dy = move ? (1 - e) * (1 - e) * 36 : 0
        if (i < c.length - 1 && y > ch.release) {
          const l = clamp01((y - ch.release) / (c[i + 1].arrive - ch.release || 1))
          opacity = 1 - smooth(0, 0.26, l)
          dy = move ? -l * 32 : 0
        }
        const o = opacity > 0.995 ? "" : opacity.toFixed(3)
        write(ch.text, o, Math.abs(dy) < 0.25 ? "" : `translate3d(0, ${dy.toFixed(1)}px, 0)`, "")
      })
    }

    // phones: chapter text is masked off line by line as it slides under the sticky stage
    const maskUnderStage = (y: number, m: Marks) => {
      for (const ch of m.chapters) {
        const cut = m.stickyH - (ch.top - y)
        const mask = cut > -8 ? `linear-gradient(to bottom, transparent ${Math.round(cut + 8)}px, #000 ${Math.round(cut + 56)}px)` : ""
        write(ch.text, "", "", mask)
      }
    }

    const update = () => {
      raf = 0
      const m = marks
      if (!m) return
      const y = window.scrollY
      const vh = window.innerHeight

      // which element the figure sits on
      const next = y < m.toFrame ? "story" : y < m.frameGone ? "frame" : "mark"
      const el = next === "mark" ? null : q(`[data-field-stage='${next}']`)
      if (el !== stageEl) {
        stageEl = el
        trackStage(el)
      }
      if (next === "mark") {
        const a = q("[data-field-anchor='mark']")?.getBoundingClientRect()
        // shifted so the mark's left edge, not its box, sits on the page margin
        if (a) setStage({ x: m.mark.left - m.mark.height * 0.14, y: a.bottom - m.mark.height, width: m.mark.width, height: m.mark.height })
      }

      let s = stateAt(y, m)
      // without motion the figures change in whole steps, and never show the wrong one on a stage
      if (tier === "static") s = next === "story" ? Math.min(4, Math.round(s)) : next === "frame" ? 5 : 6
      if (s !== last) {
        last = s
        setState(s)
      }

      // an opaque stretch of the page covers the field: stop drawing it
      const covered = y >= m.readingTop && y + vh <= m.readingBottom
      if (covered === active) {
        active = !covered
        setActiveRef.current(active)
      }

      if (m.narrow) maskUnderStage(y, m)
      else handOff(y, m)
    }

    const schedule = () => {
      if (!raf) raf = requestAnimationFrame(update)
    }
    const remeasure = () => {
      measure()
      schedule()
    }

    remeasure()
    const ro = new ResizeObserver(remeasure)
    ro.observe(document.body)
    document.fonts?.ready.then(remeasure)
    window.addEventListener("scroll", schedule, { passive: true })
    window.addEventListener("resize", remeasure)
    return () => {
      cancelAnimationFrame(raf)
      ro.disconnect()
      window.removeEventListener("scroll", schedule)
      window.removeEventListener("resize", remeasure)
      shown.forEach((_, el) => write(el, "", "", ""))
      trackStage(null)
      setActiveRef.current(true)
    }
  }, [setState, setStage, trackStage, tier])

  return null
}
