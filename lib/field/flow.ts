// A cheap divergence-free flow: the curl of a stream function made of four sine waves in
// different directions, drifting slowly in time. Each wave moves the field across its own
// crests, so together they turn in every direction. The vertex shader carries the same
// formula (FLOW_GLSL); keep the two in step.

export interface FlowSample {
  vx: number
  vy: number
}

// wave vector (kx, ky), amplitude, speed, depth phase
const WAVES = [
  [1.222, 0.445, 1, 0.31, 0.5],
  [0.278, 1.576, 0.9, -0.23, 0.8],
  [-1.455, 1.221, 0.75, 0.19, -0.6],
  [-2.443, -0.889, 0.45, -0.27, 0.9],
] as const

export function flowAt(x: number, y: number, z: number, t: number, out: FlowSample): FlowSample {
  let vx = 0
  let vy = 0
  for (const [kx, ky, amp, speed, kz] of WAVES) {
    const c = amp * Math.cos(kx * x + ky * y + kz * z + speed * t)
    // ψ = Σ amp·sin(k·p + …);  v = (∂ψ/∂y, −∂ψ/∂x)
    vx += c * ky
    vy -= c * kx
  }
  out.vx = vx
  out.vy = vy
  return out
}

export const FLOW_GLSL = /* glsl */ `
vec2 flowAt(vec3 p, float t) {
  float c1 = 1.0 * cos(1.222 * p.x + 0.445 * p.y + 0.5 * p.z + 0.31 * t);
  float c2 = 0.9 * cos(0.278 * p.x + 1.576 * p.y + 0.8 * p.z - 0.23 * t);
  float c3 = 0.75 * cos(-1.455 * p.x + 1.221 * p.y - 0.6 * p.z + 0.19 * t);
  float c4 = 0.45 * cos(-2.443 * p.x - 0.889 * p.y + 0.9 * p.z - 0.27 * t);
  return vec2(
    c1 * 0.445 + c2 * 1.576 + c3 * 1.221 - c4 * 0.889,
    -(c1 * 1.222 + c2 * 0.278 - c3 * 1.455 - c4 * 2.443)
  );
}
`
