// Adapted from sloemo01/diorama (MIT) — templates/post.js + palette.js + references/palette-and-the-post-pass.md. See CREDITS.md.
// diorama-post.mjs — the pixel + ink post pass for diorama-3d clips (three-kit v2 renderer, HyperFrames timeline).
// Kept from the source structure: coverage gather, gamma, grade (sat 1.07 / contrast 1.028), luma-neighbour ink contour suppressed on the
// outer rim, edge-gated 8x8 Bayer dither, weighted nearest-palette snap (1, 1.12, 0.93) with a lighter tie-break, 64-entry palette uniform.
// Ours: palettes are data (diorama-palettes.mjs, swappable per shot), the empty "paper" is a sky gradient + optional glow, a filmic tone
// curve before the snap, alpha-step silhouette ink, a calmer dither on flat walls (the zombie POC stippled big walls), and a "toon" mode
// (no snap, no dither, ink only) for the optional stroked-toon look. Every frame is a pure function of the uniforms (no time input).
//
//   const post = DioramaPost(T.R, 540, 960, { palette: hexList64 });
//   post.set({ top, mid, bot, glow: [x, y, r, k], glowC, dither, ink, palette, snap }); post.render(scene, cam);
import * as THREE from "three";

const rgb = (hex) => { const n = parseInt(hex.slice(1), 16); return new THREE.Vector3(((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255); };

const VERT = /* glsl */ `
out vec2 vUv;
void main() { vUv = position.xy * 0.5 + 0.5; gl_Position = vec4(position.xy, 0.0, 1.0); }`;

const FRAG = /* glsl */ `
precision highp float;
in vec2 vUv;
out vec4 fragColor;
uniform sampler2D tScene;
uniform vec2 uResolution;
uniform vec3 uPalette[64];
uniform float uDither, uWall, uPaperDither, uSnap, uInk, uTie;
uniform vec3 uTop, uMid, uBot, uGlowC, uInkC;
uniform vec4 uGlow;

float bayer2(vec2 a) { a = floor(a); return fract(a.x * 0.5 + a.y * a.y * 0.75); }
float bayer4(vec2 a) { return bayer2(0.5 * a) * 0.25 + bayer2(a); }
float bayer8(vec2 a) { return bayer4(0.5 * a) * 0.25 + bayer4(a); }
float luma(vec3 c) { return dot(c, vec3(0.299, 0.587, 0.114)); }
vec3 tone(vec3 x) { x = max(x, vec3(0.0)); return clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0); }
vec3 disp(vec3 lin) { return pow(tone(lin), vec3(1.0 / 2.2)); }

void main() {
  vec2 px = 1.0 / uResolution;
  vec4 centre = texture(tScene, vUv);
  float weights = 0.0, cov = 0.0; vec3 acc = vec3(0.0);
  for (int i = 0; i < 12; i++) {
    float ang = float(i) * 2.399963 + 0.4, rad = 1.0 + float(i % 3) * 1.15;
    vec4 s = texture(tScene, vUv + vec2(cos(ang), sin(ang)) * rad * px); float w = 1.0 - rad / 5.4;
    cov += s.a * w; acc += s.rgb * s.a * w; weights += w;
  }
  cov /= weights;
  vec3 gathered = acc / max(cov * weights, 0.00001);
  cov = max(cov, centre.a);
  vec3 c = disp(mix(gathered, centre.rgb, smoothstep(0.62, 0.92, centre.a)));

  float y = vUv.y;
  vec3 paper = y > 0.5 ? mix(uMid, uTop, smoothstep(0.5, 1.0, y)) : mix(uBot, uMid, smoothstep(0.0, 0.5, y));
  vec2 gd = (vUv - uGlow.xy) * vec2(uResolution.x / uResolution.y, 1.0);
  paper = mix(paper, uGlowC, clamp(uGlow.w * exp(-dot(gd, gd) / max(1e-5, uGlow.z * uGlow.z)), 0.0, 1.0));
  float paperK = 1.0 - smoothstep(0.26, 0.72, cov);
  c = mix(c, paper, paperK);

  float l = luma(c); c = mix(vec3(l), c, 1.07); c = clamp((c - 0.5) * 1.028 + 0.5, 0.0, 1.0);

  float l0 = luma(disp(centre.rgb));
  float l1 = luma(disp(texture(tScene, vUv + vec2(px.x, 0.0)).rgb));
  float l2 = luma(disp(texture(tScene, vUv - vec2(px.x, 0.0)).rgb));
  float l3 = luma(disp(texture(tScene, vUv + vec2(0.0, px.y)).rgb));
  float l4 = luma(disp(texture(tScene, vUv - vec2(0.0, px.y)).rgb));
  float edge = max(max(abs(l0 - l1), abs(l0 - l2)), max(abs(l0 - l3), abs(l0 - l4)));
  float ink = smoothstep(0.11, 0.32, edge) * smoothstep(0.20, 0.55, cov) * (1.0 - smoothstep(0.86, 0.985, cov));
  float a1 = texture(tScene, vUv + vec2(px.x, 0.0)).a, a2 = texture(tScene, vUv - vec2(px.x, 0.0)).a;
  float a3 = texture(tScene, vUv + vec2(0.0, px.y)).a, a4 = texture(tScene, vUv - vec2(0.0, px.y)).a;
  float sil = step(0.5, centre.a) * (1.0 - step(0.5, min(min(a1, a2), min(a3, a4))));
  c = mix(c, uInkC, max(ink, sil) * uInk);

  // dither: tiny on flat surfaces (uWall), stronger where tones move (edge gate), sky gets uPaperDither
  float d = bayer8(gl_FragCoord.xy) - 0.5;
  float gate = smoothstep(0.004, 0.055, edge);
  c += d * mix(uWall + 0.017 * gate, uPaperDither, paperK) * uDither;

  if (uSnap < 0.5) { fragColor = vec4(c, 1.0); return; }
  vec3 best = uPalette[0], second = uPalette[0]; float bestD = 1e9, secD = 1e9;
  for (int i = 0; i < 64; i++) {
    vec3 p = uPalette[i]; vec3 diff = (c - p) * vec3(1.0, 1.12, 0.93); float dd = dot(diff, diff);
    if (dd < bestD) { secD = bestD; second = best; bestD = dd; best = p; } else if (dd < secD) { secD = dd; second = p; }
  }
  if (secD - bestD < uTie && luma(second) > luma(best)) best = second;
  fragColor = vec4(best, 1.0);
}`;

export function DioramaPost(renderer, w, h, { palette } = {}) {
  const rt = new THREE.WebGLRenderTarget(w, h, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthBuffer: true, stencilBuffer: false,
    samples: 0, type: THREE.HalfFloatType, format: THREE.RGBAFormat, colorSpace: THREE.LinearSRGBColorSpace });
  rt.texture.generateMipmaps = false;
  const pal = (list) => { if (!list || list.length !== 64) throw new Error(`diorama palette must have 64 entries, has ${list && list.length}`); return list.map(rgb); };
  const U = {
    tScene: { value: rt.texture }, uResolution: { value: new THREE.Vector2(w, h) },
    uPalette: { value: pal(palette || Array.from({ length: 64 }, (_, i) => "#" + Math.round((i / 63) * 255).toString(16).padStart(2, "0").repeat(3))) },
    uDither: { value: 1 }, uWall: { value: 0.0006 }, uPaperDither: { value: 0.03 }, uSnap: { value: 1 }, uInk: { value: 0.7 }, uTie: { value: 0.0008 },
    uTop: { value: rgb("#141226") }, uMid: { value: rgb("#55497a") }, uBot: { value: rgb("#e89a6a") },
    uGlow: { value: new THREE.Vector4(0.5, 0.8, 0.1, 0) }, uGlowC: { value: rgb("#ff5a3c") }, uInkC: { value: rgb("#16130f") },
  };
  const material = new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, uniforms: U, vertexShader: VERT, fragmentShader: FRAG, depthTest: false, depthWrite: false, toneMapped: false });
  const scene = new THREE.Scene(), camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), material); quad.frustumCulled = false; scene.add(quad);
  let palKey = null;
  return {
    U, rt,
    set({ top, mid, bot, glow, glowC, dither, wall, paperDither, ink, inkC, palette: p, snap } = {}) {
      const v = (k, x) => x && U[k].value.copy(x.isVector3 ? x : rgb(x));
      v("uTop", top); v("uMid", mid); v("uBot", bot); v("uGlowC", glowC); v("uInkC", inkC);
      if (glow) U.uGlow.value.set(...glow);
      if (dither != null) U.uDither.value = dither;
      if (wall != null) U.uWall.value = wall;
      if (paperDither != null) U.uPaperDither.value = paperDither;
      if (ink != null) U.uInk.value = ink;
      if (snap != null) U.uSnap.value = snap ? 1 : 0;
      if (p) { const k = p.join(""); if (k !== palKey) { palKey = k; U.uPalette.value = pal(p); } }
    },
    render(sc, cam) {
      const r = renderer;
      r.setRenderTarget(rt); r.setClearColor(0x000000, 0); r.clear(true, true, true); r.render(sc, cam);
      r.setRenderTarget(null); r.setClearColor(0x000000, 1); r.clear(true, true, true); r.render(scene, camera);
    },
  };
}
// genhaha:75737766697d
