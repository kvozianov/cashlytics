"use client"

import { useId, useState, type KeyboardEvent } from "react"
import { useField } from "@/components/field"
import { cn } from "@/lib/utils"

const isHoldKey = (e: KeyboardEvent) => e.key === " " || e.key === "Enter"

/**
 * Press and hold (pointer, touch, Space or Enter) and the noise sorts itself into
 * columns where it is; let go and it scatters again.
 */
export function HoldToSort({ className }: { className?: string }) {
  const { hold } = useField()
  const [held, setHeld] = useState(false)
  const hint = useId()

  const press = (on: boolean) => {
    setHeld(on)
    hold(on)
  }

  return (
    <>
      <button
        type="button"
        aria-pressed={held}
        aria-describedby={hint}
        onPointerDown={(e) => {
          if (e.button !== 0) return
          e.currentTarget.setPointerCapture(e.pointerId)
          press(true)
        }}
        onPointerUp={() => press(false)}
        onPointerCancel={() => press(false)}
        onLostPointerCapture={() => held && press(false)}
        onKeyDown={(e) => {
          if (!isHoldKey(e)) return
          e.preventDefault()
          if (!e.repeat) press(true)
        }}
        onKeyUp={(e) => {
          if (!isHoldKey(e)) return
          e.preventDefault()
          press(false)
        }}
        onBlur={() => held && press(false)}
        onContextMenu={(e) => e.preventDefault()}
        className={cn(
          "t-label group inline-flex h-11 shrink-0 touch-none items-center gap-3 rounded-full border px-5 select-none [-webkit-touch-callout:none] [-webkit-user-select:none]",
          "transition-[background-color,color,border-color,scale] duration-200 ease-out active:scale-[0.97]",
          held
            ? "border-foreground bg-foreground text-background"
            : "border-foreground/30 bg-background/70 text-foreground hover:border-foreground",
          className,
        )}
      >
        <span
          aria-hidden="true"
          className={cn(
            "h-[2px] w-6 origin-left bg-current transition-transform duration-300 ease-out",
            held ? "scale-x-100" : "scale-x-[0.6]",
          )}
        />
        Hold to sort
      </button>
      <span id={hint} className="sr-only">
        Press and hold to sort the dashes into columns; let go to scatter them.
      </span>
    </>
  )
}
