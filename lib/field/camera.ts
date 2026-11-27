// Camera poses per state and the small amount of projection maths the renderer,
// the 2D fallback and hover picking share. Column-major matrices, like WebGL.

export type Vec3 = [number, number, number]

export interface Pose {
  eye: Vec3
  target: Vec3
  /** Vertical field of view, degrees. */
  fov: number
}

/** Frontal view that frames stage space exactly: y ∈ [−1, 1] at z = 0. */
export const STAGE_DISTANCE = 3
export const STAGE_FOV = (2 * Math.atan(1 / STAGE_DISTANCE) * 180) / Math.PI

const FRONT: Pose = { eye: [0, 0, STAGE_DISTANCE], target: [0, 0, 0], fov: STAGE_FOV }

/** One pose per state, in state order (noise … mark). */
export const POSES: readonly Pose[] = [
  FRONT,
  // the ledger lies on a floor plane; the camera stands over its left edge and looks down
  // the list, so the margin runs straight up the stage and older rows recede
  { eye: [-0.8, 0.62, 2.35], target: [0.1, -0.15, -0.6], fov: 42 },
  FRONT,
  FRONT,
  FRONT,
  FRONT,
  FRONT,
]

/** Extra camera travel at mid-flight, so hand-offs arc instead of sliding. Degrees / stage units. */
export interface Bump {
  yaw: number
  pitch: number
  dolly: number
  /** Where in the flight the bump peaks, 0..1. */
  peak: number
}

const NO_BUMP: Bump = { yaw: 0, pitch: 0, dolly: 0, peak: 0.5 }
const HOLD_BUMP: Bump = { yaw: -6, pitch: 4, dolly: 0.35, peak: 0.5 }

// one per flight between neighbours, indexed by the lower state
const BUMPS: readonly Bump[] = [
  NO_BUMP,
  { yaw: -9, pitch: 0, dolly: 0.45, peak: 0.45 },
  { yaw: 10, pitch: 5, dolly: 0.3, peak: 0.5 },
  // the dial arrives as a tilted disc and turns face-on as it settles
  { yaw: -14, pitch: 42, dolly: 0.35, peak: 0.55 },
  { yaw: 6, pitch: -12, dolly: 0.2, peak: 0.45 },
  { yaw: 0, pitch: 0, dolly: 0.7, peak: 0.5 },
]

export function transitionBump(from: number, to: number): Bump {
  const a = Math.min(from, to)
  const b = Math.max(from, to)
  if (a === 0 && b === 2) return HOLD_BUMP
  if (b - a !== 1) return NO_BUMP
  return BUMPS[a] ?? NO_BUMP
}

export interface Camera {
  eye: Vec3
  target: Vec3
  fov: number
}

export function createCamera(): Camera {
  return { eye: [0, 0, STAGE_DISTANCE], target: [0, 0, 0], fov: STAGE_FOV }
}

const smooth = (t: number) => t * t * t * (t * (t * 6 - 15) + 10)
const DEG = Math.PI / 180

/** Bump envelope: 0 at both ends, 1 at `peak`. */
function envelope(t: number, peak: number): number {
  if (t <= 0 || t >= 1) return 0
  const x = t < peak ? (t / peak) * 0.5 : 0.5 + ((t - peak) / (1 - peak)) * 0.5
  return Math.sin(Math.PI * x)
}

/**
 * The camera between two states at progress `t`, plus a pointer tilt in degrees.
 * Writes into `out`; allocates nothing.
 */
export function cameraAt(from: number, to: number, t: number, tiltX: number, tiltY: number, out: Camera): Camera {
  const a = POSES[from]
  const b = POSES[to]
  const e = smooth(Math.min(1, Math.max(0, t)))
  for (let i = 0; i < 3; i++) {
    out.eye[i] = a.eye[i] + (b.eye[i] - a.eye[i]) * e
    out.target[i] = a.target[i] + (b.target[i] - a.target[i]) * e
  }
  out.fov = a.fov + (b.fov - a.fov) * e
  const bump = transitionBump(from, to)
  const k = envelope(t, bump.peak)
  orbit(out, (bump.yaw * k + tiltX) * DEG, (bump.pitch * k + tiltY) * DEG, 1 + (bump.dolly * k) / STAGE_DISTANCE)
  return out
}

/** Rotates the eye around the target: yaw about world Y, pitch about the camera's right axis. */
function orbit(cam: Camera, yaw: number, pitch: number, scale: number) {
  let x = cam.eye[0] - cam.target[0]
  let y = cam.eye[1] - cam.target[1]
  let z = cam.eye[2] - cam.target[2]
  const dist = Math.hypot(x, y, z) || 1
  const r = dist * scale
  const az = Math.atan2(x, z) + yaw
  const el = Math.max(-1.45, Math.min(1.45, Math.asin(Math.max(-1, Math.min(1, y / dist))) + pitch))
  x = Math.sin(az) * Math.cos(el) * r
  z = Math.cos(az) * Math.cos(el) * r
  y = Math.sin(el) * r
  cam.eye[0] = cam.target[0] + x
  cam.eye[1] = cam.target[1] + y
  cam.eye[2] = cam.target[2] + z
}

/** World → view matrix (column-major), like `lookAt` with +Y up. */
export function viewMatrix(cam: Camera, out: Float32Array): Float32Array {
  const [ex, ey, ez] = cam.eye
  let fx = ex - cam.target[0]
  let fy = ey - cam.target[1]
  let fz = ez - cam.target[2]
  let len = Math.hypot(fx, fy, fz) || 1
  fx /= len
  fy /= len
  fz /= len
  // right = up × forward
  let rx = fz
  let ry = 0
  let rz = -fx
  len = Math.hypot(rx, ry, rz) || 1
  rx /= len
  ry /= len
  rz /= len
  const ux = fy * rz - fz * ry
  const uy = fz * rx - fx * rz
  const uz = fx * ry - fy * rx
  out[0] = rx
  out[1] = ux
  out[2] = fx
  out[3] = 0
  out[4] = ry
  out[5] = uy
  out[6] = fy
  out[7] = 0
  out[8] = rz
  out[9] = uz
  out[10] = fz
  out[11] = 0
  out[12] = -(rx * ex + ry * ey + rz * ez)
  out[13] = -(ux * ex + uy * ey + uz * ez)
  out[14] = -(fx * ex + fy * ey + fz * ez)
  out[15] = 1
  return out
}

export interface Projected {
  /** Normalised device coordinates, −1..1, +y up. */
  x: number
  y: number
  /** Distance in front of the camera; ≤ 0 means behind it. */
  depth: number
}

export function projectPoint(view: Float32Array, fov: number, aspect: number, x: number, y: number, z: number, out: Projected): Projected {
  const vx = view[0] * x + view[4] * y + view[8] * z + view[12]
  const vy = view[1] * x + view[5] * y + view[9] * z + view[13]
  const vz = view[2] * x + view[6] * y + view[10] * z + view[14]
  const f = 1 / Math.tan((fov * DEG) / 2)
  const depth = -vz
  out.depth = depth
  out.x = depth > 1e-4 ? (vx * f) / aspect / depth : 0
  out.y = depth > 1e-4 ? (vy * f) / depth : 0
  return out
}

/** Frustum coordinates (u, v across the view at distance d) of the field camera → world. */
export function frustumToWorld(u: number, v: number, d: number, aspect: number, out: Vec3): Vec3 {
  const tan = 1 / STAGE_DISTANCE
  out[0] = u * d * tan * aspect
  out[1] = v * d * tan
  out[2] = STAGE_DISTANCE - d
  return out
}
