import {
  BufferGeometry,
  CustomBlending,
  DoubleSide,
  Float32BufferAttribute,
  InstancedBufferGeometry,
  InstancedInterleavedBuffer,
  InterleavedBufferAttribute,
  InstancedBufferAttribute,
  Matrix4,
  Mesh,
  OneFactor,
  OneMinusSrcAlphaFactor,
  OrthographicCamera,
  Scene,
  ShaderMaterial,
  Vector2,
  Vector3,
  Vector4,
  WebGLRenderer,
} from 'three'

import { STAGE_DISTANCE } from '@/lib/field/camera'
import { STAGGER, staggerFor } from '@/lib/field/choreo'
import { FLOW_GLSL } from '@/lib/field/flow'
import { GUIDE_COUNT, LEDGER, LEDGER_TONE, STRIDE } from '@/lib/field/layouts'

import type { FieldController } from './controller'
import { DEEP_ON_DARK } from './theme'

const VERTEX = /* glsl */ `
attribute vec4 aFromA;
attribute vec4 aFromB;
attribute vec4 aToA;
attribute vec4 aToB;
attribute vec4 aMeta; // seed, layer (0 figure, 1 background, 2 guide), delay, seed2

uniform float uTime;
uniform float uT;
uniform float uFieldAspect;
uniform float uDpr;
uniform float uThick;
uniform float uHair;
uniform float uFade;
uniform float uScroll;
uniform float uPointerAmt;
uniform mat4 uViewFg;
uniform mat4 uViewBg;
uniform float uFocalFg;
uniform float uFocalBg;
uniform vec2 uViewport;
uniform vec4 uStage;
uniform vec3 uPointer[6];
uniform vec4 uExcl[4];
uniform vec3 uInk;
uniform vec3 uBrand;
uniform vec2 uLedger; // 1 where the from / to state is the statement
uniform float uTopFade; // CSS px at the top of the viewport the drifting field stays out of
uniform float uDeep; // alpha of the quiet layer (lower on dark backgrounds)

varying vec2 vLocal;
varying vec2 vHalf;
varying float vAlpha;
varying vec3 vColor;

const float PI = 3.14159265;
const float STAGGER = ${STAGGER.toFixed(3)};
const float CAM_Z = ${STAGE_DISTANCE.toFixed(1)};
const float LEDGER_GAP = ${LEDGER.gap.toFixed(4)};
const float TONE_GAP = ${LEDGER_TONE.gap.toFixed(3)};
const float TONE_ALPHA = ${LEDGER_TONE.alpha.toFixed(3)};

${FLOW_GLSL}

float easeInOut(float t) {
  return t < 0.5 ? 4.0 * t * t * t : 1.0 - pow(-2.0 * t + 2.0, 3.0) * 0.5;
}

// Lines have no head or tail: turn the short way round, modulo half a turn.
float mixLine(float a, float b, float t) {
  float d = mod(b - a + PI * 0.5, PI) - PI * 0.5;
  return a + d * t;
}

// A target's world position, angle, length and an extra alpha factor.
void resolve(vec4 A, vec4 B, float seed, out vec3 P, out float rot, out float len, out float fade) {
  float dyn = B.w;
  len = B.x;
  fade = 1.0;
  if (dyn > 0.0) {
    vec3 f = A.xyz;
    // the quiet layer (dyn < 1) behind figures: fainter, and it barely streaks
    bool deep = dyn < 0.99;
    // a slow drift across the view, wrapped, faded where it wraps
    f.x = mod(f.x + uTime * 0.011 * dyn * (0.45 + seed) + 1.3, 2.6) - 1.3;
    fade = 1.0 - smoothstep(1.12, 1.3, abs(f.x));
    float tanH = 1.0 / CAM_Z;
    P = vec3(f.x * f.z * tanH * uFieldAspect, f.y * f.z * tanH, CAM_Z - f.z);
    // lengths are in units of the view's height: shorten them on tall, narrow screens
    len *= clamp(pow(uFieldAspect, 0.6), 0.55, 1.0);
    vec2 v = flowAt(P * 0.36, uTime * (0.12 + 0.18 * dyn));
    P.xy += v * 0.06 * dyn;
    // iron filings: lie along the local flow
    rot = atan(v.y, v.x) + (seed - 0.5) * 0.35;
    // scrolling streaks them vertically
    float k = abs(uScroll) * dyn * (deep ? dyn : 1.0);
    if (deep) fade *= uDeep;
    rot = mixLine(rot, PI * 0.5, clamp(k * 1.4, 0.0, 0.92));
    len *= 1.0 + 2.6 * k;
    P.y += uScroll * 0.22 * dyn;
  } else {
    P = A.xyz;
    rot = A.w;
  }
}

vec2 toPixels(vec3 W, mat4 V, float focal, vec4 rect, out float depth) {
  vec4 v = V * vec4(W, 1.0);
  depth = -v.z;
  float aspect = rect.z / rect.w;
  vec2 ndc = vec2(v.x * focal / aspect, v.y * focal) / max(depth, 1e-3);
  return vec2(rect.x + (ndc.x * 0.5 + 0.5) * rect.z, rect.y + (0.5 - ndc.y * 0.5) * rect.w);
}

float sdRect(vec2 p, vec4 r) {
  vec2 centre = (r.xy + r.zw) * 0.5;
  vec2 halfSize = (r.zw - r.xy) * 0.5 + 20.0;
  vec2 q = abs(p - centre) - halfSize + 24.0;
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - 24.0;
}

// device px between neighbouring ledger rows at P (stage space, frontal figure camera)
float ledgerSpacing(vec3 P) {
  float d0; float d1;
  vec2 a = toPixels(P, uViewFg, uFocalFg, uStage, d0);
  vec2 b = toPixels(P - vec3(0.0, 0.0, LEDGER_GAP), uViewFg, uFocalFg, uStage, d1);
  return length(b - a) * uDpr;
}

void main() {
  float seed = aMeta.x;
  float layer = aMeta.y;
  float delay = aMeta.z;
  float seed2 = aMeta.w;
  bool guide = layer > 1.5;
  bool bg = layer > 0.5 && !guide;

  vec3 P0; float r0; float l0; float f0;
  vec3 P1; float r1; float l1; float f1;
  resolve(aFromA, aFromB, seed, P0, r0, l0, f0);
  resolve(aToA, aToB, seed, P1, r1, l1, f1);
  // the statement's rows: how far apart they land on screen (see ledgerTone)
  float rowGap = 1e4;
  if (!bg && !guide) {
    if (uLedger.x > 0.5 && aFromB.w == 0.0) rowGap = ledgerSpacing(P0);
    else if (uLedger.y > 0.5 && aToB.w == 0.0) rowGap = ledgerSpacing(P1);
  }
  float onLedger = 0.0;

  vec3 P;
  float rot;
  float len;
  float alpha;
  float blue;
  float space;
  float arc = 0.0;
  if (guide) {
    // guides cross-fade in place: out in the first half, in during the second
    bool second = uT >= 0.5;
    P = second ? P1 : P0;
    rot = second ? r1 : r0;
    len = second ? l1 : l0;
    alpha = second ? aToB.y * smoothstep(0.55, 1.0, uT) : aFromB.y * (1.0 - smoothstep(0.0, 0.45, uT));
    // ruled lines sit between rows: they go before the rows start to merge
    float ledger = second ? uLedger.y : uLedger.x;
    if (ledger > 0.5) alpha *= smoothstep(uThick + TONE_GAP, 2.0 * (uThick + TONE_GAP), ledgerSpacing(P));
    blue = 0.0;
    space = 1.0;
  } else {
    float tl = clamp((uT - delay * STAGGER) / (1.0 - STAGGER), 0.0, 1.0);
    float e = easeInOut(tl);
    arc = sin(PI * tl);
    P = mix(P0, P1, e);
    // a detour through the flow mid-flight, so the move reads as a flock, not a tween
    vec2 fv = flowAt(P * 1.1 + vec3(seed * 5.0, seed2 * 5.0, 0.0), uTime * 0.15 + seed * 7.0);
    P += vec3(fv * 0.2, (seed2 - 0.5) * 0.9) * arc;
    rot = mixLine(r0, r1, smoothstep(0.12, 0.88, tl)) + arc * (seed2 - 0.5) * 1.6;
    len = mix(l0, l1, e) * (1.0 - 0.25 * arc);
    alpha = mix(aFromB.y * f0, aToB.y * f1, e);
    blue = mix(aFromB.z, aToB.z, e);
    space = mix(aFromB.w > 0.0 ? 0.0 : 1.0, aToB.w > 0.0 ? 0.0 : 1.0, e);
    if (rowGap < 1e4) onLedger = uLedger.x > 0.5 ? 1.0 - e : e;
  }

  vec4 rect = mix(vec4(0.0, 0.0, uViewport), uStage, space);
  mat4 V = bg ? uViewBg : uViewFg;
  float focal = bg ? uFocalBg : uFocalFg;
  vec3 dir = vec3(cos(rot), sin(rot), 0.0) * (len * 0.5);
  float dA; float dB; float dC;
  vec2 a = toPixels(P - dir, V, focal, rect, dA);
  vec2 b = toPixels(P + dir, V, focal, rect, dB);
  toPixels(P, V, focal, rect, dC);
  vec2 c = (a + b) * 0.5;
  vec2 span = (b - a) * 0.5;

  // pointer wake: the drifting field parts, figures barely notice
  vec2 push = vec2(0.0);
  for (int k = 0; k < 6; k++) {
    vec3 pp = uPointer[k];
    vec2 dd = c - pp.xy;
    float r2 = dot(dd, dd);
    push += dd / sqrt(r2 + 1.0) * pp.z * exp(-r2 / (120.0 * 120.0)) * 44.0;
  }
  c += push * uPointerAmt * mix(1.0, 0.1, space);

  // the drifting field bends around exclusion rects and dissolves before it reaches the text;
  // the fade looks at the whole dash, so a long streak never reaches in from outside
  float exW = 1.0 - space;
  float exFade = 1.0;
  if (exW > 0.0) {
    for (int k = 0; k < 4; k++) {
      vec4 r = uExcl[k];
      if (r.z <= r.x) continue;
      vec2 centre = (r.xy + r.zw) * 0.5;
      vec2 halfSize = (r.zw - r.xy) * 0.5 + 20.0;
      vec2 rel = c - centre;
      vec2 q = abs(rel) - halfSize + 24.0;
      float sd = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - 24.0;
      vec2 n = sd > 0.0 ? normalize(max(q, 1e-3)) : (q.x > q.y ? vec2(1.0, 0.0) : vec2(0.0, 1.0));
      n *= sign(rel + 1e-4);
      c += n * 26.0 * (1.0 - smoothstep(-40.0, 60.0, sd)) * exW;
      // (and where it came from: dashes pushed out of the text stay dissolved, so none pile up
      // along its edge)
      float near = min(sd, min(sdRect(c, r), min(sdRect(c + span, r), sdRect(c - span, r))));
      exFade *= mix(1.0, smoothstep(-28.0, 8.0, near), exW);
    }
    // and stays out of the site header
    if (uTopFade > 0.0) exFade *= mix(1.0, smoothstep(uTopFade * 0.75, uTopFade + 28.0, c.y - abs(span.y)), exW);
  }

  // thickness: constant on the picture plane, thinner with distance, never below a pixel
  float scale = clamp(CAM_Z / max(dC, 0.05), 0.3, 1.35);
  float wDev = guide ? uHair : uThick * mix(1.0, scale, smoothstep(0.04, 0.2, abs(scale - 1.0)));
  if (onLedger > 0.0) {
    // rows closer than a clear gap widen into abutting bands of one quiet tone (ledgerTone)
    float merge = onLedger * (1.0 - smoothstep(wDev, wDev + TONE_GAP, rowGap));
    float wTone = mix(wDev, rowGap, merge);
    alpha *= min(1.0, wDev / max(wTone, 1e-3)) * mix(1.0, TONE_ALPHA, merge);
    wDev = wTone;
  }
  float cover = clamp(wDev, 0.0, 1.0);
  wDev = max(wDev, 1.0);
  float lenDev = max(length(span) * 2.0 * uDpr, 0.5);
  vec2 axis = length(span) > 1e-4 ? normalize(span) : vec2(1.0, 0.0);
  vec2 perp = vec2(-axis.y, axis.x);

  float depthFade = 1.0 - 0.8 * smoothstep(4.0, 14.0, dC);
  float visible = (dA > 0.08 && dB > 0.08) ? 1.0 : 0.0;
  vAlpha = alpha * depthFade * exFade * cover * uFade * visible;
  vColor = mix(uInk, uBrand, blue);

  vec2 hl = vec2(lenDev * 0.5, wDev * 0.5);
  vHalf = hl;
  vLocal = vec2((hl.x + 1.0) * position.x, (hl.y + 1.0) * position.y);
  vec2 px = c * uDpr + axis * vLocal.x + perp * vLocal.y;
  vec2 ndc = px / (uViewport * uDpr) * 2.0 - 1.0;
  gl_Position = vAlpha > 0.002 ? vec4(ndc.x, -ndc.y, 0.0, 1.0) : vec4(2.0, 2.0, 2.0, 1.0);
}
`

const FRAGMENT = /* glsl */ `
varying vec2 vLocal;
varying vec2 vHalf;
varying float vAlpha;
varying vec3 vColor;

void main() {
  // analytic coverage of a box: crisp square ends, no shimmer on thin lines
  float ax = clamp(vHalf.x + 0.5 - abs(vLocal.x), 0.0, 1.0);
  float ay = clamp(vHalf.y + 0.5 - abs(vLocal.y), 0.0, 1.0);
  float a = ax * ay * vAlpha;
  if (a < 0.002) discard;
  gl_FragColor = vec4(vColor * a, a);
}
`

const LEDGER_STATE = 1

export interface WebGLFieldOptions {
  maxDpr: number
  pointer: boolean
}

/** One instanced draw call for every dash and guide. Created only on the client, after first paint. */
export class WebGLField {
  private renderer: WebGLRenderer
  private scene = new Scene()
  private camera = new OrthographicCamera()
  private material: ShaderMaterial
  private geometry: InstancedBufferGeometry
  private fromBuf: InstancedInterleavedBuffer
  private toBuf: InstancedInterleavedBuffer
  private meta: InstancedBufferAttribute
  private delays: Float32Array
  private count = 0
  private uploaded = { from: -1, to: -1, version: -1 }
  private size = { w: 0, h: 0, dpr: 0 }
  private colorsVersion = -1
  private fadeIn = 0
  private lost = false
  private onContextLost: (e: Event) => void

  constructor(
    private canvas: HTMLCanvasElement,
    private controller: FieldController,
    private opts: WebGLFieldOptions,
    onLost: () => void,
  ) {
    this.renderer = new WebGLRenderer({ canvas, alpha: true, antialias: false, premultipliedAlpha: true, powerPreference: 'high-performance' })
    this.renderer.setClearColor(0x000000, 0)
    this.onContextLost = (e: Event) => {
      e.preventDefault()
      this.lost = true
      onLost()
    }
    canvas.addEventListener('webglcontextlost', this.onContextLost)

    const dashes = controller.dashes!
    this.count = dashes.count
    const total = dashes.count + GUIDE_COUNT
    const quad = new BufferGeometry()
    quad.setAttribute('position', new Float32BufferAttribute([-1, -1, 0, 1, -1, 0, -1, 1, 0, 1, 1, 0], 3))
    quad.setIndex([0, 1, 2, 2, 1, 3])

    this.geometry = new InstancedBufferGeometry()
    this.geometry.index = quad.index
    this.geometry.setAttribute('position', quad.getAttribute('position'))
    this.fromBuf = new InstancedInterleavedBuffer(new Float32Array(total * STRIDE), STRIDE, 1)
    this.toBuf = new InstancedInterleavedBuffer(new Float32Array(total * STRIDE), STRIDE, 1)
    this.geometry.setAttribute('aFromA', new InterleavedBufferAttribute(this.fromBuf, 4, 0))
    this.geometry.setAttribute('aFromB', new InterleavedBufferAttribute(this.fromBuf, 4, 4))
    this.geometry.setAttribute('aToA', new InterleavedBufferAttribute(this.toBuf, 4, 0))
    this.geometry.setAttribute('aToB', new InterleavedBufferAttribute(this.toBuf, 4, 4))
    const meta = new Float32Array(total * 4)
    for (let i = 0; i < total; i++) {
      const isGuide = i >= dashes.count
      meta[i * 4] = isGuide ? 0 : dashes.seeds[i * 4 + 2]
      meta[i * 4 + 1] = isGuide ? 2 : i >= dashes.foreground ? 1 : 0
      meta[i * 4 + 2] = 0
      meta[i * 4 + 3] = isGuide ? 0 : dashes.seeds[i * 4 + 3]
    }
    this.meta = new InstancedBufferAttribute(meta, 4)
    this.geometry.setAttribute('aMeta', this.meta)
    this.geometry.instanceCount = total
    this.delays = new Float32Array(dashes.count)

    this.material = new ShaderMaterial({
      vertexShader: VERTEX,
      fragmentShader: FRAGMENT,
      transparent: true,
      depthTest: false,
      depthWrite: false,
      // the quad is built in screen space with y flipped, so its winding flips too
      side: DoubleSide,
      blending: CustomBlending,
      blendSrc: OneFactor,
      blendDst: OneMinusSrcAlphaFactor,
      uniforms: {
        uTime: { value: 0 },
        uT: { value: 0 },
        uFieldAspect: { value: 1 },
        uDpr: { value: 1 },
        uThick: { value: 2 },
        uHair: { value: 1 },
        uFade: { value: 0 },
        uScroll: { value: 0 },
        uPointerAmt: { value: opts.pointer ? 1 : 0 },
        uViewFg: { value: new Matrix4() },
        uViewBg: { value: new Matrix4() },
        uFocalFg: { value: 1 },
        uFocalBg: { value: 1 },
        uViewport: { value: new Vector2(1, 1) },
        uStage: { value: new Vector4() },
        uPointer: { value: Array.from({ length: 6 }, () => new Vector3()) },
        uExcl: { value: Array.from({ length: 4 }, () => new Vector4()) },
        uInk: { value: new Vector3() },
        uBrand: { value: new Vector3() },
        uLedger: { value: new Vector2() },
        uTopFade: { value: 0 },
        uDeep: { value: 1 },
      },
    })
    const mesh = new Mesh(this.geometry, this.material)
    mesh.frustumCulled = false
    this.scene.add(mesh)
  }

  render = (c: FieldController, dt: number) => {
    if (this.lost || !c.layouts || !c.dashes || c.dashes.count !== this.count) return
    const u = this.material.uniforms

    // size
    const w = this.canvas.clientWidth
    const h = this.canvas.clientHeight
    const dpr = Math.min(window.devicePixelRatio || 1, this.opts.maxDpr)
    if (w !== this.size.w || h !== this.size.h || dpr !== this.size.dpr) {
      this.size = { w, h, dpr }
      this.renderer.setPixelRatio(dpr)
      this.renderer.setSize(w, h, false)
      c.setCanvasBox(w, h, c.canvasLeft, c.canvasTop)
    }
    if (w < 2 || h < 2) return

    // targets for the current pair of states
    const { from, to, t } = c.pair
    if (from !== this.uploaded.from || to !== this.uploaded.to || c.getSnapshot().layoutsVersion !== this.uploaded.version) {
      this.upload(c, from, to)
    }

    if (c.colorsVersion !== this.colorsVersion && c.colors) {
      this.colorsVersion = c.colorsVersion
      u.uInk.value.set(...c.colors.ink)
      u.uBrand.value.set(...c.colors.brand)
      u.uDeep.value = c.colors.dark ? DEEP_ON_DARK : 1
    }
    ;(u.uLedger.value as Vector2).set(from === LEDGER_STATE ? 1 : 0, to === LEDGER_STATE ? 1 : 0)
    u.uTopFade.value = c.topFade

    this.fadeIn = Math.min(1, this.fadeIn + dt / 0.9)
    u.uFade.value = this.fadeIn * this.fadeIn * (3 - 2 * this.fadeIn)
    u.uTime.value = c.time
    u.uT.value = t
    u.uFieldAspect.value = w / h
    u.uDpr.value = dpr
    u.uThick.value = Math.max(1, Math.round(1.6 * dpr))
    u.uHair.value = Math.max(1, Math.round(dpr))
    u.uScroll.value = c.scroll
    ;(u.uViewport.value as Vector2).set(w, h)
    ;(u.uStage.value as Vector4).set(c.stage.x, c.stage.y, c.stage.width, c.stage.height)
    ;(u.uViewFg.value as Matrix4).fromArray(c.viewFg)
    ;(u.uViewBg.value as Matrix4).fromArray(c.viewBg)
    u.uFocalFg.value = 1 / Math.tan((c.camFg.fov * Math.PI) / 360)
    u.uFocalBg.value = 1 / Math.tan((c.camBg.fov * Math.PI) / 360)
    const pointer = u.uPointer.value as Vector3[]
    for (let k = 0; k < 6; k++) pointer[k].set(c.trail[k * 3], c.trail[k * 3 + 1], c.trail[k * 3 + 2])
    const excl = u.uExcl.value as Vector4[]
    for (let k = 0; k < 4; k++) excl[k].set(c.exclusions[k * 4], c.exclusions[k * 4 + 1], c.exclusions[k * 4 + 2], c.exclusions[k * 4 + 3])

    this.renderer.render(this.scene, this.camera)
    c.markDrawn()
  }

  private upload(c: FieldController, from: number, to: number) {
    const layouts = c.layouts!
    const dashes = c.dashes!
    const a = layouts[from]
    const b = layouts[to]
    this.fromBuf.array.set(a.targets, 0)
    this.fromBuf.array.set(a.guides, dashes.count * STRIDE)
    this.toBuf.array.set(b.targets, 0)
    this.toBuf.array.set(b.guides, dashes.count * STRIDE)
    this.fromBuf.needsUpdate = true
    this.toBuf.needsUpdate = true
    staggerFor(a, b, dashes, this.delays)
    const meta = this.meta.array as Float32Array
    for (let i = 0; i < dashes.count; i++) meta[i * 4 + 2] = this.delays[i]
    this.meta.needsUpdate = true
    this.uploaded = { from, to, version: c.getSnapshot().layoutsVersion }
  }

  dispose() {
    this.geometry.dispose()
    this.lost = true
    this.canvas.removeEventListener('webglcontextlost', this.onContextLost)
    this.material.dispose()
    this.renderer.dispose()
    // free the GPU context now rather than whenever the canvas is collected
    this.renderer.forceContextLoss()
  }
}
