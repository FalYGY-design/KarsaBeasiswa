import * as THREE from "three";

/**
 * ScholarshipTransmissionEngine
 *  pass 1 — raymarched Signed-Distance-Field 3D graduation cap (mortarboard,
 *           fitted skullcap, swinging gold tassel, and expanding mint orbit
 *           rings with milestone beads) rendered into an adaptive render target.
 *  pass 2 — the scene is redrawn as a grid of monospace glyphs sampled from a
 *           runtime glyph atlas. A circular "decoder lens" around the pointer
 *           reveals the true 3D render with chromatic aberration; a click sends
 *           a scrambling shockwave through the grid and flutters the tassel.
 */

export const GLYPH_SETS = {
  ascii: " .:-=+*oxX#%@",
  binary: " .·:01",
  blocks: " ·░▒▓█",
} as const;

export type GlyphSet = keyof typeof GLYPH_SETS;

const VERT = /* glsl */ `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = vec4(position.xy, 0.0, 1.0);
}
`;

const SCENE_FRAG = /* glsl */ `
precision highp float;
uniform vec2 uRes;
uniform float uTime;
uniform float uBloom;
uniform float uYaw;
uniform float uPitch;
uniform float uPulse;
uniform int uSteps;
varying vec2 vUv;

#define PI 3.14159265

vec2 rotv(vec2 v, float a) {
  float c = cos(a), s = sin(a);
  return vec2(c * v.x - s * v.y, s * v.x + c * v.y);
}

float hash21(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

float sdEllipsoid(vec3 p, vec3 r) {
  float k0 = length(p / r);
  float k1 = length(p / (r * r));
  return k0 * (k0 - 1.0) / max(k1, 1e-5);
}

float sdRoundBox(vec3 p, vec3 b, float r) {
  vec3 q = abs(p) - b;
  return length(max(q, 0.0)) + min(max(q.x, max(q.y, q.z)), 0.0) - r;
}

float sdCapsule(vec3 p, vec3 a, vec3 b, float r) {
  vec3 pa = p - a, ba = b - a;
  float h = clamp(dot(pa, ba) / max(dot(ba, ba), 1e-5), 0.0, 1.0);
  return length(pa - ba * h) - r;
}

float sdCappedCylinder(vec3 p, float h, float r) {
  vec2 d = abs(vec2(length(p.xz), p.y)) - vec2(r, h);
  return min(max(d.x, d.y), 0.0) + length(max(d, 0.0));
}

float sdTorus(vec3 p, vec2 t) {
  vec2 q = vec2(length(p.xz) - t.x, p.y);
  return length(q) - t.y;
}

float smin(float a, float b, float k) {
  float h = clamp(0.5 + 0.5 * (b - a) / k, 0.0, 1.0);
  return mix(b, a, h) - k * h * (1.0 - h);
}

// .x distance, .y material (1 cap fabric, 2 gold tassel, 3 mint ring/trim, 4 milestone node), .z/.w shade cues
vec4 map(vec3 p) {
  float b = uBloom;

  // Lift object gently into the upper-middle framing sweet spot
  vec3 wp = p - vec3(0.0, 0.14, 0.0);

  // Subtle floating breath + celebratory pulse lift
  float floatY = sin(uTime * 1.15) * 0.032 + uPulse * 0.055 * sin(uTime * 13.0);
  vec3 cp = wp - vec3(0.0, floatY, 0.0);

  // Jaunty academic tilt that levels proudly as scroll bloom opens
  float tiltZ = mix(-0.19, -0.07, b) + sin(uTime * 0.75) * 0.02;
  float tiltX = mix(0.22, 0.09, b);
  cp.xy = rotv(cp.xy, tiltZ);
  cp.yz = rotv(cp.yz, tiltX);

  // 1) Mortarboard square board (rotated 45 deg for iconic diamond silhouette)
  vec3 bp = cp - vec3(0.0, 0.25, 0.0);
  bp.xz = rotv(bp.xz, 0.78539816);
  float board = sdRoundBox(bp, vec3(0.70, 0.028, 0.70), 0.022);

  // Subtle raised seam border inset on top surface of mortarboard
  float edgeDist = max(abs(bp.x), abs(bp.z));
  float seamCue = smoothstep(0.58, 0.65, edgeDist) * smoothstep(0.72, 0.66, edgeDist);

  // 2) Fitted tapered hollow skullcap beneath the board
  vec3 sp = cp - vec3(0.0, 0.02, 0.0);
  float ang = atan(sp.z, sp.x);
  float browCurve = -0.028 * cos(ang * 2.0);
  float cylR = mix(0.44, 0.37, clamp((sp.y + 0.18) / 0.38, 0.0, 1.0));
  vec2 dCyl = vec2(length(sp.xz) - cylR, abs(sp.y - browCurve * 0.5) - 0.195);
  float skullOuter = length(max(dCyl, 0.0)) + min(max(dCyl.x, dCyl.y), 0.0) - 0.026;
  float cavity = sdCappedCylinder(sp - vec3(0.0, -0.07, 0.0), 0.20, 0.355);
  float skull = max(skullOuter, -cavity);

  float capDist = smin(board, skull, 0.035);
  float isBoard = step(board, skull + 0.02);
  vec4 res = vec4(capDist, 1.0, isBoard, seamCue);

  // Subtle mint-blue trim ribbon hugging the lower rim of the skullcap
  vec3 bandP = sp - vec3(0.0, -0.155 + browCurve * 0.45, 0.0);
  float band = sdTorus(bandP, vec2(0.448, 0.015));
  if (band < res.x) {
    res = vec4(band, 3.0, 0.4, 0.0);
  }

  // 3) Center button, draped cord, and swinging golden tassel (Material 2)
  float btn = sdEllipsoid(cp - vec3(0.0, 0.308, 0.0), vec3(0.072, 0.034, 0.072));

  // Cord resting cleanly ON TOP of the mortarboard to the right-front edge, then curving over the rim
  vec3 p0 = vec3(0.0, 0.312, 0.0);
  vec3 pEdge = vec3(0.510, 0.310, 0.510);
  vec3 pDrop = vec3(0.538, 0.270, 0.538);
  float cordTop = sdCapsule(cp, p0, pEdge, 0.017);
  float cordBend = sdCapsule(cp, pEdge, pDrop, 0.016);

  // Organic tassel swing driven by time and amplified by click pulse
  float swayX = sin(uTime * 1.9) * 0.058 + uPulse * 0.22 * sin(uTime * 16.0);
  float swayZ = cos(uTime * 1.35) * 0.032 + uPulse * 0.10 * cos(uTime * 14.0);
  vec3 pKnot = pDrop + vec3(0.038 + swayX * 0.55, -0.32, 0.038 + swayZ * 0.55);
  vec3 pTip = pKnot + vec3(swayX * 0.90, -0.25, swayZ * 0.80);

  float cordHang = sdCapsule(cp, pDrop, pKnot, 0.0145);
  float knot = sdEllipsoid(cp - pKnot, vec3(0.044, 0.050, 0.044));

  // Flared tassel fringe with subtle woven vertical flutes
  vec3 tVec = pTip - pKnot;
  float tLen = length(tVec);
  vec3 tAxis = tVec / max(tLen, 1e-4);
  float hAlong = clamp(dot(cp - pKnot, tAxis) / max(tLen, 1e-4), 0.0, 1.0);
  vec3 radVec = (cp - pKnot) - tAxis * dot(cp - pKnot, tAxis);
  float groove = 0.0055 * sin(atan(radVec.z, radVec.x) * 10.0);
  float bellR = mix(0.030, 0.082, smoothstep(0.0, 0.82, hAlong)) * (1.0 - 0.12 * smoothstep(0.85, 1.0, hAlong));
  float tasselBell = sdCapsule(cp, pKnot, pTip, bellR + groove) * 0.78;

  float cordAll = smin(cordTop, smin(cordBend, cordHang, 0.025), 0.02);
  float gold = min(min(btn, cordAll), smin(knot, tasselBell, 0.025));
  if (gold < res.x) {
    res = vec4(gold, 2.0, hAlong, 0.0);
  }

  // 4) Expanding mint achievement orbit rings + 3 milestone pearls (Material 3 & 4)
  float r1 = mix(0.88, 1.20, b);
  vec3 op1 = wp - vec3(0.0, 0.04, 0.0);
  op1.xz = rotv(op1.xz, uTime * 0.22);
  op1.yz = rotv(op1.yz, mix(0.56, 0.34, b));
  op1.xy = rotv(op1.xy, -0.22);
  float ring1 = sdTorus(op1, vec2(r1, 0.015));

  // Three orbiting milestone nodes on primary ring (Cari -> Simpan -> Checklist)
  float orbAngle = atan(op1.z, op1.x) - uTime * 0.48;
  float sector = 2.0 * PI / 3.0;
  float orbId = floor(orbAngle / sector + 0.5);
  float localA = orbAngle - orbId * sector;
  float rad = length(op1.xz);
  vec3 beadPos = vec3(rad * cos(localA) - r1, op1.y, rad * sin(localA));
  float beadR = mix(0.042, 0.058, b) + uPulse * 0.018;
  float beads = length(beadPos) - beadR;

  // Secondary counter-tilted finer orbital track
  float r2 = mix(0.74, 1.04, b);
  vec3 op2 = wp - vec3(0.0, 0.08, 0.0);
  op2.xz = rotv(op2.xz, -uTime * 0.16 + 0.9);
  op2.yz = rotv(op2.yz, mix(-0.46, -0.28, b));
  op2.xy = rotv(op2.xy, 0.34);
  float ring2 = sdTorus(op2, vec2(r2, 0.0095));

  float rings = min(ring1, ring2);
  if (rings < res.x) {
    res = vec4(rings, 3.0, 1.0, 0.0);
  }
  if (beads < res.x) {
    res = vec4(beads, 4.0, 1.0, 0.0);
  }

  return res;
}

vec3 calcNormal(vec3 p) {
  const vec2 k = vec2(1.0, -1.0);
  const float h = 0.0016;
  return normalize(
    k.xyy * map(p + k.xyy * h).x +
    k.yyx * map(p + k.yyx * h).x +
    k.yxy * map(p + k.yxy * h).x +
    k.xxx * map(p + k.xxx * h).x
  );
}

float calcAO(vec3 p, vec3 n) {
  float occ = 0.0, sca = 1.0;
  for (int i = 0; i < 4; i++) {
    float h = 0.025 + 0.095 * float(i);
    occ += (h - map(p + h * n).x) * sca;
    sca *= 0.74;
  }
  return clamp(1.0 - 2.1 * occ, 0.0, 1.0);
}

void main() {
  vec2 frag = vUv * uRes;
  vec2 uv = (frag - 0.5 * uRes) / max(uRes.y, 1.0);

  // Orbit camera — frame cap cleanly above bottom typography on both desktop and portrait mobile
  float aspect = uRes.x / max(uRes.y, 1.0);
  float narrowBoost = mix(1.78, 1.0, smoothstep(0.50, 1.15, aspect));
  float k = smoothstep(0.28, 1.06, uPitch);
  float dist = mix(4.0, 5.05, k) * narrowBoost;
  vec3 target = vec3(0.0, mix(-0.08, -0.24, k), 0.0);
  vec3 ro = target + dist * vec3(cos(uPitch) * sin(uYaw), sin(uPitch), cos(uPitch) * cos(uYaw));
  vec3 ww = normalize(target - ro);
  vec3 uu = normalize(cross(ww, vec3(0.0, 1.0, 0.0)));
  vec3 vv = cross(uu, ww);
  vec3 rd = normalize(uv.x * uu + uv.y * vv + 1.9 * ww);

  // Deep KarsaBeasiswa navy studio backdrop with soft royal-blue radial glow
  float vig = clamp(1.0 - length(uv) * 0.95, 0.0, 1.0);
  vec3 col = vec3(0.005, 0.011, 0.032) + 0.032 * vec3(0.20, 0.42, 0.92) * vig * vig;

  float t = 0.5;
  vec4 hit = vec4(-1.0);
  for (int i = 0; i < 110; i++) {
    if (i >= uSteps) break;
    vec4 h = map(ro + rd * t);
    if (h.x < 0.0014 * t) {
      hit = vec4(t, h.yzw);
      break;
    }
    t += h.x * 0.78;
    if (t > 12.5) break;
  }

  if (hit.x > 0.0) {
    vec3 p = ro + rd * hit.x;
    vec3 n = calcNormal(p);
    float ao = calcAO(p, n);

    vec3 l1 = normalize(vec3(0.55, 0.92, 0.52));
    vec3 l2 = normalize(vec3(-0.75, 0.35, -0.58));
    vec3 l3 = normalize(vec3(0.15, -0.55, 0.75));
    float dif1 = clamp(dot(n, l1), 0.0, 1.0);
    float dif2 = clamp(dot(n, l2), 0.0, 1.0);
    float dif3 = clamp(dot(n, l3), 0.0, 1.0);
    float rim = pow(1.0 - clamp(dot(n, -rd), 0.0, 1.0), 2.6);
    float spec = pow(clamp(dot(reflect(rd, n), l1), 0.0, 1.0), 26.0);

    vec3 alb;
    vec3 emi = vec3(0.0);
    float specAmt = 0.32;

    if (hit.y < 1.5) {
      // Royal KarsaBeasiswa academic navy-blue cloth with subtle stitched border & sheen
      vec3 baseBlue = mix(vec3(0.14, 0.25, 0.56), vec3(0.22, 0.40, 0.84), hit.z * 0.65);
      alb = mix(baseBlue, vec3(0.36, 0.58, 0.96), hit.w * 0.55);
      specAmt = 0.38;
    } else if (hit.y < 2.5) {
      // Academic gold button, cord, and swinging tassel
      alb = mix(vec3(0.92, 0.66, 0.16), vec3(0.99, 0.82, 0.34), hit.z * 0.55);
      emi = vec3(0.16, 0.10, 0.02);
      specAmt = 0.65;
    } else if (hit.y < 3.5) {
      // Luminous KarsaBeasiswa mint orbit rings & crown ribbon
      alb = vec3(0.34, 0.84, 0.75);
      emi = vec3(0.12, 0.32, 0.28) * hit.z;
      specAmt = 0.55;
    } else {
      // Radiant milestone pearls
      alb = vec3(0.84, 0.97, 0.95);
      emi = vec3(0.32, 0.56, 0.54);
      specAmt = 0.8;
    }

    vec3 lin = vec3(0.0);
    lin += 1.48 * dif1 * vec3(0.96, 0.98, 1.0);
    lin += 0.42 * dif2 * vec3(0.45, 0.72, 1.0);
    lin += 0.26 * dif3 * vec3(0.52, 0.85, 0.78);
    lin += 0.22 * vec3(0.35, 0.52, 0.86);

    col = alb * lin * (0.42 + 0.58 * ao) + emi;
    col += spec * specAmt * vec3(0.94, 0.98, 1.0);
    col += rim * vec3(0.52, 0.85, 0.78) * 0.46;
  }

  col = pow(max(col, vec3(0.0)), vec3(0.4545));
  col += (hash21(frag + fract(uTime)) - 0.5) * 0.012;
  gl_FragColor = vec4(col, 1.0);
}
`;

const ASCII_FRAG = /* glsl */ `
precision highp float;
uniform sampler2D uScene;
uniform sampler2D uAtlas;
uniform vec2 uRes;
uniform float uGlyphs;
uniform float uCell;
uniform vec2 uPointer;
uniform float uGlowR;
uniform vec2 uLensC;
uniform float uLensR;
uniform float uRing;
uniform float uRingAmp;
uniform float uTime;
uniform float uFlicker;
uniform vec3 uInk;
uniform vec3 uAccent;
uniform vec3 uBg;
varying vec2 vUv;

float hash21(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

void main() {
  vec2 frag = gl_FragCoord.xy;
  vec2 cs = vec2(uCell * 0.62, uCell);
  vec2 cell = floor(frag / cs);
  vec2 center = (cell + 0.5) * cs;
  vec2 local = fract(frag / cs);

  vec3 sc = texture2D(uScene, center / uRes).rgb;
  float lum = dot(sc, vec3(0.299, 0.587, 0.114));
  lum = smoothstep(0.14, 0.94, lum);

  float dp = length(center - uPointer);
  float glow = uGlowR > 0.0 ? smoothstep(uGlowR * 2.2, uGlowR * 0.6, dp) : 0.0;
  float ring = exp(-pow((dp - uRing) / max(uCell * 4.0, 1.0), 2.0)) * uRingAmp;

  float tick = floor(uTime * 14.0);
  float h = hash21(cell + tick * 0.37);
  float scramble = step(1.0 - clamp(ring * 0.95 + uFlicker * lum * 0.075, 0.0, 1.0), h);

  float idx = floor(clamp(lum + glow * 0.10, 0.0, 1.0) * (uGlyphs - 1.0) + 0.5);
  float rnd = 1.0 + floor(hash21(cell * 1.7 + tick) * (uGlyphs - 1.0));
  idx = mix(idx, rnd, scramble);

  vec2 auv = vec2((idx + local.x) / uGlyphs, local.y);
  float g = texture2D(uAtlas, auv).r;
  float heat = clamp(glow * 0.78 + ring * 1.2 + scramble * 0.58, 0.0, 1.0);
  vec3 tint = mix(uInk, uAccent, heat);
  tint = mix(tint, sc * 1.28, 0.24);
  vec3 col = uBg + tint * g * (0.28 + lum * 0.96 + glow * 0.26);

  // Decoder lens: the true 3D render, with chromatic aberration near the rim
  vec2 lv = frag - uLensC;
  float ld = length(lv);
  if (uLensR > 0.5) {
    float inside = 1.0 - smoothstep(uLensR - 1.5, uLensR + 1.5, ld);
    vec2 dir = lv / max(ld, 1e-3);
    float edge = smoothstep(uLensR * 0.55, uLensR, ld);
    vec2 uv = frag / uRes;
    vec2 off = dir * edge * 6.0 / uRes;
    vec3 real = vec3(
      texture2D(uScene, uv - off).r,
      texture2D(uScene, uv).g,
      texture2D(uScene, uv + off).b
    );
    col = mix(col, real, inside);
    float rim = smoothstep(1.8, 0.0, abs(ld - uLensR));
    col += uAccent * rim * 0.75;
  }

  // Subtle scanlines + radial vignette
  col *= 0.95 + 0.05 * sin(frag.y * 1.6);
  vec2 q = frag / uRes - 0.5;
  col *= 1.0 - dot(q, q) * 0.65;
  gl_FragColor = vec4(col, 1.0);
}
`;

export type EngineStats = {
  fps: number;
  scale: number;
  cell: number;
};

export class ScholarshipTransmissionEngine {
  private renderer: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  private quad: THREE.Mesh;
  private sceneRT: THREE.WebGLRenderTarget;
  private sceneMat: THREE.ShaderMaterial;
  private asciiMat: THREE.ShaderMaterial;
  private atlas: THREE.CanvasTexture | null = null;
  private raf = 0;
  private running = false;
  private start = performance.now();
  private last = performance.now();
  private frameTimes: number[] = [];
  private dpr = 1;
  private w = 1;
  private h = 1;
  private scale = 0.6;
  private maxScale = 0.75;
  private staticMode = false;
  private dirty = true;
  private font: string;

  state = {
    bloom: 0.3,
    yaw: 0.58,
    pitch: 0.3,
    cell: 16,
    lensR: 0,
    decode: 0,
  };

  private pointer = { x: -9999, y: -9999, sx: -9999, sy: -9999, r: 0 };
  private ring = { r: 0, amp: 0 };
  private pulse = 0;
  private autoYaw = 0;
  stats: EngineStats = { fps: 60, scale: 0.6, cell: 16 };

  constructor(private canvas: HTMLCanvasElement, opts: { font: string }) {
    this.font = opts.font;
    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: false,
      alpha: false,
      powerPreference: "high-performance",
    });
    this.renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
    this.sceneRT = new THREE.WebGLRenderTarget(2, 2, {
      minFilter: THREE.LinearFilter,
      magFilter: THREE.LinearFilter,
      depthBuffer: false,
    });
    this.sceneMat = new THREE.ShaderMaterial({
      vertexShader: VERT,
      fragmentShader: SCENE_FRAG,
      uniforms: {
        uRes: { value: new THREE.Vector2(2, 2) },
        uTime: { value: 0 },
        uBloom: { value: 0.3 },
        uYaw: { value: 0.58 },
        uPitch: { value: 0.3 },
        uPulse: { value: 0 },
        uSteps: { value: 96 },
      },
      depthTest: false,
      depthWrite: false,
    });
    this.asciiMat = new THREE.ShaderMaterial({
      vertexShader: VERT,
      fragmentShader: ASCII_FRAG,
      uniforms: {
        uScene: { value: this.sceneRT.texture },
        uAtlas: { value: null },
        uRes: { value: new THREE.Vector2(2, 2) },
        uGlyphs: { value: 1 },
        uCell: { value: 16 },
        uPointer: { value: new THREE.Vector2(-9999, -9999) },
        uGlowR: { value: 0 },
        uLensC: { value: new THREE.Vector2() },
        uLensR: { value: 0 },
        uRing: { value: 0 },
        uRingAmp: { value: 0 },
        uTime: { value: 0 },
        uFlicker: { value: 1 },
        uInk: { value: new THREE.Vector3(0.91, 0.93, 0.99) },
        uAccent: { value: new THREE.Vector3(0.52, 0.85, 0.78) },
        uBg: { value: new THREE.Vector3(0.043, 0.075, 0.149) },
      },
      depthTest: false,
      depthWrite: false,
    });
    this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.asciiMat);
    this.scene.add(this.quad);
    this.setGlyphs("ascii");
  }

  /** Build the glyph atlas: one row of cells, white glyphs on black. */
  setGlyphs(set: GlyphSet) {
    const chars = [...GLYPH_SETS[set]];
    const cw = 40;
    const ch = 64;
    const c = document.createElement("canvas");
    c.width = cw * chars.length;
    c.height = ch;
    const g = c.getContext("2d");
    if (!g) return;
    g.fillStyle = "#000";
    g.fillRect(0, 0, c.width, c.height);
    g.fillStyle = "#fff";
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.font = `500 50px ${this.font}`;
    chars.forEach((chr, i) => g.fillText(chr, i * cw + cw / 2, ch / 2 + 2));
    this.atlas?.dispose();
    this.atlas = new THREE.CanvasTexture(c);
    this.atlas.minFilter = THREE.LinearFilter;
    this.atlas.magFilter = THREE.LinearFilter;
    this.atlas.generateMipmaps = false;
    this.asciiMat.uniforms.uAtlas.value = this.atlas;
    this.asciiMat.uniforms.uGlyphs.value = chars.length;
    this.dirty = true;
  }

  resize(w: number, h: number) {
    this.w = Math.max(1, w);
    this.h = Math.max(1, h);
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.maxScale = w < 700 ? 0.55 : 0.75;
    this.scale = Math.min(this.scale, this.maxScale);
    this.renderer.setPixelRatio(this.dpr);
    this.renderer.setSize(this.w, this.h, false);
    this.asciiMat.uniforms.uRes.value.set(this.w * this.dpr, this.h * this.dpr);
    this.sizeSceneTarget();
    this.dirty = true;
  }

  private sizeSceneTarget() {
    const sw = Math.max(2, Math.round(this.w * this.scale));
    const sh = Math.max(2, Math.round(this.h * this.scale));
    this.sceneRT.setSize(sw, sh);
    this.sceneMat.uniforms.uRes.value.set(sw, sh);
  }

  setStatic(v: boolean) {
    this.staticMode = v;
    this.asciiMat.uniforms.uFlicker.value = v ? 0 : 1;
    this.dirty = true;
  }

  setState(s: Partial<ScholarshipTransmissionEngine["state"]>) {
    Object.assign(this.state, s);
    this.dirty = true;
  }

  setPointer(x: number, y: number, active: boolean) {
    this.pointer.x = x;
    this.pointer.y = y;
    if (this.pointer.sx < -999) {
      this.pointer.sx = x;
      this.pointer.sy = y;
    }
    this.state.lensR = active ? (this.w < 700 ? 88 : 128) : 0;
    this.dirty = true;
  }

  /** Drag-to-turn: yaw offset in radians. */
  nudgeYaw(dx: number) {
    this.state.yaw += dx;
    this.dirty = true;
  }

  pulseAt(x: number, y: number) {
    this.pointer.x = x;
    this.pointer.y = y;
    this.ring.r = 0;
    this.ring.amp = 1;
    this.pulse = 1;
    this.dirty = true;
  }

  private frame(now: number) {
    const dt = Math.min(0.05, (now - this.last) / 1000);
    this.last = now;
    const t = (now - this.start) / 1000;

    // Adaptive resolution over 40-frame window
    this.frameTimes.push(dt);
    if (this.frameTimes.length > 40) {
      const avg =
        this.frameTimes.reduce((a, b) => a + b, 0) / this.frameTimes.length;
      this.frameTimes.length = 0;
      this.stats.fps = Math.round(1 / Math.max(avg, 1e-3));
      if (!this.staticMode) {
        if (avg > 0.026 && this.scale > 0.48) {
          this.scale = Math.max(0.48, this.scale - 0.06);
          this.sizeSceneTarget();
        } else if (avg < 0.015 && this.scale < this.maxScale) {
          this.scale = Math.min(this.maxScale, this.scale + 0.04);
          this.sizeSceneTarget();
        }
      }
      this.stats.scale = this.scale;
    }

    const ease = this.staticMode ? 1 : 1 - Math.pow(0.001, dt);
    const p = this.pointer;
    p.sx += (p.x - p.sx) * ease;
    p.sy += (p.y - p.sy) * ease;
    p.r +=
      (this.state.lensR - p.r) *
      (this.staticMode ? 1 : 1 - Math.pow(0.02, dt));
    if (!this.staticMode) this.autoYaw += dt * 0.14;
    this.ring.r += dt * Math.max(this.w, this.h) * 0.55;
    this.ring.amp *= Math.pow(0.3, dt);
    this.pulse *= Math.pow(0.14, dt);

    const s = this.sceneMat.uniforms;
    s.uTime.value = this.staticMode ? 0 : t;
    s.uBloom.value = this.state.bloom;
    s.uYaw.value = this.state.yaw + this.autoYaw;
    s.uPitch.value = this.state.pitch;
    s.uPulse.value = this.pulse;
    s.uSteps.value = this.scale < 0.45 ? 70 : 96;

    const d = this.dpr;
    const decode = this.state.decode;
    const diag = Math.hypot(this.w, this.h);
    const cx = p.sx < -999 ? this.w / 2 : p.sx;
    const cy = p.sy < -999 ? this.h / 2 : p.sy;
    const lensX = cx + (this.w / 2 - cx) * decode;
    const lensY = cy + (this.h / 2 - cy) * decode;
    const lensR = p.r + (diag * 0.6 - p.r) * decode;

    const a = this.asciiMat.uniforms;
    a.uTime.value = this.staticMode ? 0 : t;
    a.uCell.value = this.state.cell * d;
    a.uPointer.value.set(p.sx * d, (this.h - p.sy) * d);
    a.uGlowR.value = p.r * d;
    a.uLensC.value.set(lensX * d, (this.h - lensY) * d);
    a.uLensR.value = lensR * d;
    a.uRing.value = this.ring.r * d;
    a.uRingAmp.value = this.ring.amp;
    this.stats.cell = this.state.cell;

    this.quad.material = this.sceneMat;
    this.renderer.setRenderTarget(this.sceneRT);
    this.renderer.render(this.scene, this.camera);
    this.quad.material = this.asciiMat;
    this.renderer.setRenderTarget(null);
    this.renderer.render(this.scene, this.camera);
    this.dirty = false;
  }

  private loop = (now: number) => {
    if (!this.running) return;
    const settling =
      Math.abs(this.pointer.r - this.state.lensR) > 0.5 ||
      this.ring.amp > 0.01;
    if (!this.staticMode || this.dirty || settling) this.frame(now);
    else this.last = now;
    this.raf = requestAnimationFrame(this.loop);
  };

  play() {
    if (this.running) return;
    this.running = true;
    this.last = performance.now();
    this.raf = requestAnimationFrame(this.loop);
  }

  pause() {
    this.running = false;
    cancelAnimationFrame(this.raf);
  }

  dispose() {
    this.pause();
    this.sceneRT.dispose();
    this.sceneMat.dispose();
    this.asciiMat.dispose();
    this.atlas?.dispose();
    this.quad.geometry.dispose();
    this.renderer.dispose();
  }
}
