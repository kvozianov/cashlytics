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

type Marks = {
  /** Scroll positions where each chapter's text sits in its reading position. */
  chapters: number[]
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
 * mark), moves the field's stage from the story to the demo frame to the footer, fades
 * chapter text before it slides under the phone stage, and pauses the field while an
 * opaque stretch of the page covers it.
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
    let marks: Marks | null = null
    let raf = 0
    let stageEl: Element | null | undefined
    let active = true
    let last = NaN

    const measure = () => {
      const y = window.scrollY
      const vh = window.innerHeight
      const story = q("[data-landing='story']")
      const storyStage = q("[data-field-stage='story']")
      const sticky = storyStage?.parentElement
      const frame = q("[data-field-stage='frame']")
      const anchor = q("[data-field-anchor='mark']")
      const reading = q("[data-landing='reading']")
      const texts = Array.from(document.querySelectorAll<HTMLElement>("[data-chapter-text]"))
      if (!story || !sticky || !frame || !anchor || texts.length < 4) {
        marks = null
        return
      }
      const box = (el: Element) => {
        const r = el.getBoundingClientRect()
        return { top: r.top + y, bottom: r.bottom + y, height: r.height }
      }
      const narrow = window.innerWidth < 1024
      const stickyH = sticky.getBoundingClientRect().height
      // the reading position: text centred in the viewport, or starting just under the phone stage
      const chapters = texts.map((el) => {
        const b = box(el)
        return narrow ? b.top - (stickyH + (vh - stickyH) * 0.12) : b.top + b.height / 2 - vh / 2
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
        chapters,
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

    const stateAt = (y: number, m: Marks) => {
      const c = m.chapters
      if (y < c[0]) return smooth(c[0] * 0.3, c[0] * 0.94, y)
      for (let i = 0; i < 3; i++) {
        if (y < c[i + 1]) return 1 + i + smooth(0.38, 0.88, (y - c[i]) / (c[i + 1] - c[i]))
      }
      if (y < m.frameEnter) return 4 + RELAX * smooth(m.leaveStart, m.leaveEnd, y)
      if (y < m.frameSettled) return 4 + RELAX + (1 - RELAX) * smooth(m.frameEnter, m.frameSettled, y)
      if (y < m.footStart) return 5
      return 5 + smooth(m.footStart, m.footEnd, y)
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

      // phones: chapter text is masked off line by line as it slides under the sticky stage
      const narrow = window.innerWidth < 1024
      const sticky = q("[data-field-stage='story']")?.parentElement
      const stageBottom = sticky?.getBoundingClientRect().bottom ?? 0
      document.querySelectorAll<HTMLElement>("[data-chapter-text]").forEach((t) => {
        const cut = narrow ? stageBottom - t.getBoundingClientRect().top : -1
        const mask = cut > -8 ? `linear-gradient(to bottom, transparent ${Math.round(cut + 8)}px, #000 ${Math.round(cut + 56)}px)` : ""
        if (t.style.maskImage !== mask) {
          t.style.maskImage = mask
          t.style.setProperty("-webkit-mask-image", mask)
        }
      })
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
      trackStage(null)
      setActiveRef.current(true)
    }
  }, [setState, setStage, trackStage, tier])

  return null
}
