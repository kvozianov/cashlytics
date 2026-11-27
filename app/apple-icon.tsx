import { ImageResponse } from "next/og"
import { MARK_DASHES } from "@/components/logo"

export const size = { width: 180, height: 180 }
export const contentType = "image/png"

export default function AppleIcon() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", background: "#0B0B0D" }}>
        <svg width="180" height="180" viewBox="-6 -6 44 44">
          {MARK_DASHES.map((d) => (
            <rect key={d.y} x={d.x} y={d.y} width={d.w} height={d.h} fill="#F5F5F3" />
          ))}
        </svg>
      </div>
    ),
    size,
  )
}
