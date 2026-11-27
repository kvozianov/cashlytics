import { ImageResponse } from "next/og"
import { MARK_DASHES } from "@/components/logo"

export const alt =
  "Cashlytics — Manage · Plan · Learn. A concept prototype with a live demo. 1st place, TeenMBA final 2026, De Montfort University Kazakhstan."
export const size = { width: 1200, height: 630 }
export const contentType = "image/png"

const INK = "#0B0B0D"
const PAPER = "#FBFBFA"
const MUTED = "#5E5E64"
const RULE = "rgba(11,11,13,0.12)"

export default function OpengraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "56px 64px",
          background: PAPER,
          color: INK,
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            paddingBottom: 20,
            borderBottom: `1px solid ${RULE}`,
            fontSize: 18,
            letterSpacing: 2,
            color: MUTED,
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
            <div style={{ display: "flex", width: 32, height: 3, background: INK }} />
            CONCEPT PROTOTYPE
          </div>
          <div style={{ display: "flex" }}>LIVE DEMO · FICTIONAL DATA</div>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: 56 }}>
          <svg width="260" height="260" viewBox="2 2 28 28">
            {MARK_DASHES.map((d) => (
              <rect key={d.y} x={d.x} y={d.y} width={d.w} height={d.h} fill={INK} />
            ))}
          </svg>
          <div style={{ display: "flex", flexDirection: "column" }}>
            <div style={{ display: "flex", fontSize: 132, lineHeight: 1, letterSpacing: -7 }}>Cashlytics</div>
            <div style={{ display: "flex", marginTop: 18, fontSize: 40, letterSpacing: -1, color: MUTED }}>
              Manage · Plan · Learn
            </div>
          </div>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: 16, fontSize: 24 }}>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              height: 40,
              padding: "0 18px",
              borderRadius: 999,
              background: INK,
              color: PAPER,
              fontSize: 17,
              letterSpacing: 2,
            }}
          >
            1ST PLACE
          </div>
          <div style={{ display: "flex" }}>TeenMBA final 2026 · De Montfort University Kazakhstan</div>
        </div>
      </div>
    ),
    size,
  )
}
