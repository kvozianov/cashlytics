"use client"

import dynamic from "next/dynamic"
import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react"
import { cn } from "@/lib/utils"

export type LiveState = "sorted" | "setAside" | "mark"

const STEP: Record<LiveState, number> = { sorted: 2, setAside: 3, mark: 6 }

// narrowest plate (px) the figure's own labels fit without crowding or clipping;
// below it the caption alone carries the numbers
const LABELS_MIN: Record<LiveState, number> = { sorted: 440, setAside: 560, mark: Infinity }

const FieldFigure = dynamic(() => import("@/components/field").then((m) => m.FieldFigure), { ssr: false })

type Live = { state: LiveState; caption: string | null; setCaption: (c: string) => void }

const LiveContext = createContext<Live | null>(null)

/** Holds whether the live figure has drawn, and its caption once it has. */
export function LiveFigureRoot({ state, children }: { state: LiveState; children: ReactNode }) {
  const [caption, setCaption] = useState<string | null>(null)
  return <LiveContext.Provider value={{ state, caption, setCaption }}>{children}</LiveContext.Provider>
}

function useLive() {
  const live = useContext(LiveContext)
  if (!live) throw new Error("Live figure parts need a <LiveFigureRoot> above them.")
  return live
}

const FADE = "transition-opacity duration-300 ease-out motion-reduce:transition-none"

/** What the server drew. Steps aside once the live figure is on the plate. */
export function StaticLayer({ children }: { children: ReactNode }) {
  const { caption } = useLive()
  return <div className={cn("absolute inset-0", FADE, caption !== null && "opacity-0")}>{children}</div>
}

/** The real figure, drawn from the demo's data, over the static plate. */
export function LivePlate() {
  const { state, caption, setCaption } = useLive()
  const boxRef = useRef<HTMLDivElement>(null)
  const [width, setWidth] = useState(0)

  useEffect(() => {
    const el = boxRef.current
    if (!el) return
    const ro = new ResizeObserver(([entry]) => setWidth(entry.contentRect.width))
    ro.observe(el)

    // the surface sizes its canvas when it first draws, WebGL or 2D
    let done = false
    const drawn = () => Array.from(el.querySelectorAll("canvas")).some((c) => c.hasAttribute("width"))
    const reveal = async () => {
      if (done || !drawn()) return
      done = true
      mo.disconnect()
      const [{ captionFor }, { buildDataset, todayISO }] = await Promise.all([
        import("@/components/field"),
        import("@/lib/field/data"),
      ])
      // cached: the same dataset the figure was built from
      const text = captionFor(STEP[state], buildDataset(todayISO()).stats)
      setCaption(text.replace(/^Fig\.\s*\d+\s*[—-]\s*/, ""))
    }
    const mo = new MutationObserver(reveal)
    mo.observe(el, { subtree: true, childList: true, attributes: true, attributeFilter: ["width"] })
    return () => {
      ro.disconnect()
      mo.disconnect()
    }
  }, [state, setCaption])

  const labels = width >= LABELS_MIN[state]

  return (
    // with reduced motion the 2D canvases appear at once instead of fading in
    <div ref={boxRef} className={cn("absolute inset-0 motion-reduce:[&_canvas]:transition-none", FADE, caption === null && "opacity-0")}>
      <FieldFigure state={state} labels={labels} caption={false} className="h-full" plateClassName="h-full" />
    </div>
  )
}

/** One caption: the figure's own, with its real numbers, once it is live. */
export function LiveCaption({ fallback }: { fallback: ReactNode }) {
  const { caption } = useLive()
  return <>{caption ?? fallback}</>
}

export function LiveNote({ fallback, live }: { fallback: ReactNode; live: ReactNode }) {
  const { caption } = useLive()
  return <>{caption === null ? fallback : live}</>
}
