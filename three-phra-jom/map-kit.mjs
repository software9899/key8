// map-kit.mjs — satellite / paper / blueprint map explainer kit for HyperFrames (three.js r158, ES module).
// Render-safe like three-kit.mjs: every frame is a pure function of t (driven from the paused GSAP timeline), no rAF,
// no Math.random, no Date.now. All textures/JSON load once up front: `await M.ready()` BEFORE resolving the HyperFrames
// build-ready promise (see templates/map/README.md → "ready signal").
//
//   <script type="importmap">{ "imports": { "three": "https://cdn.jsdelivr.net/npm/three@0.158.0/build/three.module.js",
//                                           "three/addons/": "https://cdn.jsdelivr.net/npm/three@0.158.0/examples/jsm/" } }</script>
//   import { MapKit } from "./map-kit.mjs";
//   const M = MapKit("#gl", { ui: "#mapui", origin: [100.5, 13.75] });
//   M.layer("assets/map/tha-z8.jpg"); …; await M.ready();
//   MapKit.clock(tl, TOTAL, (t) => { M.cam(t, SHOTS); M.style(…); fill.set(ramp(t, 3, 4)); … }, M);
//
// World = Web-Mercator metres (EPSG:3857) minus `origin`, divided by `unit` (default 1000 → 1 scene unit = 1 mercator km).
// Three axes: x = east, y = up, z = south (north = −z). Camera views are Mapbox-like { lon, lat, zoom, pitch, bearing }
// (zoom in the 512-px tile convention, so zoom 5.5 ≈ Thailand on a 1080×1920 frame, 11 ≈ Bangkok, 16 ≈ a campus).
//
// Phase 2 hook (NOT implemented): Google Photorealistic 3D Tiles via `3d-tiles-renderer` (TilesRenderer +
// GoogleCloudAuthPlugin, root https://tile.googleapis.com/v1/3dtiles/root.json?key=GOOGLE_MAPS_API_KEY) would plug in as
// another ground "layer" in the same metre space — see M.tiles3d below and README "Phase 2". Tile streaming is async and
// view-dependent, so it needs a "wait until tiles settle" step per frame before capture; not solved yet.
import * as THREE from "three";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";
import { Line2 } from "three/addons/lines/Line2.js";
import { LineGeometry } from "three/addons/lines/LineGeometry.js";
import { LineMaterial } from "three/addons/lines/LineMaterial.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
export { THREE };

const R = 6378137, D2R = Math.PI / 180;
export const SAFE = { top: 250, bottom: 1520, right: 960, rightFromY: 900, left: 40 }; // tools/safe-area.mjs
export const merc = (lon, lat) => [R * lon * D2R, R * Math.log(Math.tan(Math.PI / 4 + Math.max(-85.05, Math.min(85.05, lat)) * D2R / 2))];
export const unmerc = (x, y) => [x / R / D2R, (2 * Math.atan(Math.exp(y / R)) - Math.PI / 2) / D2R];
export const clamp01 = (x) => (x < 0 ? 0 : x > 1 ? 1 : x);
export const ramp = (t, a, b) => { const x = clamp01((t - a) / Math.max(1e-4, b - a)); return x * x * (3 - 2 * x); };
// visible window: 0 → 1 over [a, a+fi], 1 → 0 over [b−fo, b]
export const win = (t, a, b, fi = 0.4, fo = 0.3) => Math.min(ramp(t, a, a + fi), 1 - ramp(t, b - fo, b));
const EASE = {
  inOut: (f) => (f < 0.5 ? 4 * f * f * f : 1 - Math.pow(-2 * f + 2, 3) / 2),
  out: (f) => 1 - Math.pow(1 - f, 3), in: (f) => f * f * f, none: (f) => f,
};
const bounce = (x) => { const n = 7.5625, d = 2.75; if (x < 1 / d) return n * x * x; if (x < 2 / d) return n * (x -= 1.5 / d) * x + 0.75; if (x < 2.5 / d) return n * (x -= 2.25 / d) * x + 0.9375; return n * (x -= 2.625 / d) * x + 0.984375; };
export const distKm = ([lo1, la1], [lo2, la2]) => { const a = Math.sin((la2 - la1) * D2R / 2) ** 2 + Math.cos(la1 * D2R) * Math.cos(la2 * D2R) * Math.sin((lo2 - lo1) * D2R / 2) ** 2; return 12742 * Math.asin(Math.sqrt(a)); };

// ---------- basemap styles (numbers interpolate, so beats can cross-fade between modes) ----------
export const STYLES = {
  satellite: { sat: 1.12, con: 1.08, bright: 1.0, tintMix: 0, tintA: "#000000", tintB: "#ffffff", img: 1, base: "#0b1d2e", grid: 0, gridColor: "#3d6aa8", paper: 0, vignette: 0.35 },
  // relief v2: lift the (dark) satellite land to a light grey "terrain" plate — v1 (con 1.35, bright 1.05) crushed it to black
  relief: { sat: 0.1, con: 1.0, bright: 2.1, tintMix: 0.7, tintA: "#26303b", tintB: "#e6ebef", img: 1, base: "#2a3440", grid: 0, gridColor: "#3d6aa8", paper: 0, vignette: 0.35 },
  // paper: brighten first so land lands mid-tone, then map luminance sea → muted grey-green, land → parchment
  paper: { sat: 0, con: 1.1, bright: 3.0, tintMix: 1, tintA: "#8f9884", tintB: "#f2e3c0", img: 1, base: "#9aa08b", grid: 0, gridColor: "#8a6a44", paper: 1, vignette: 0.3 },
  blueprint: { sat: 0, con: 1.25, bright: 0.6, tintMix: 0.9, tintA: "#050d1a", tintB: "#28487a", img: 0.45, base: "#07111f", grid: 0.6, gridColor: "#3f78c8", paper: 0, vignette: 0.6 },
};
const C = (c) => new THREE.Color(c);
function mixStyle(a, b, k) {
  const A = typeof a === "string" ? STYLES[a] : a, B = typeof b === "string" ? STYLES[b] : b, o = {};
  for (const key of Object.keys(A)) o[key] = typeof A[key] === "number" ? A[key] + (B[key] - A[key]) * k : C(A[key]).lerp(C(B[key]), k);
  return o;
}

const GROUND_VS = `varying vec2 vUv; varying vec3 vW; void main(){ vUv = uv; vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`;
// v2 (2026-10-21): paper grain + edge burn and the vignette are applied HERE (basemap only), so overlays (flags, fills, lines,
// labels) keep their true colours. Output is clamped to ≤ 1.0 and the bloom threshold is 1.0 → the ground never blooms;
// only HDR line cores / heads (colour × boost > 1) glow.
const GROUND_FS = `uniform sampler2D map; uniform vec3 eq; uniform float lsat, lbright, opacity, feather, sat, con, bright, tintMix, img, grid, gridStep, gridPx, paper, vig; uniform vec2 res; uniform vec3 tintA, tintB, base, gridColor;
varying vec2 vUv; varying vec3 vW;
float gl(vec2 p, float s){ vec2 g = abs(fract(p / s - 0.5) - 0.5) / fwidth(p / s); return 1.0 - min(min(g.x, g.y) / gridPx, 1.0); }
float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float vnoise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y); }
void main(){
  vec2 tuv = vUv; // eq.x = 1: the image is lon/lat (EPSG:4326) → re-map the mercator v onto latitude
  if (eq.x > 0.5) { float yS = log(tan(0.7853982 + eq.y * 0.5)), yN = log(tan(0.7853982 + eq.z * 0.5)); float lat = 2.0 * atan(exp(mix(yS, yN, vUv.y))) - 1.5707963; tuv.y = (lat - eq.y) / (eq.z - eq.y); }
  vec3 c = texture2D(map, tuv).rgb; float l0 = dot(c, vec3(0.2126, 0.7152, 0.0722)); c = mix(vec3(l0), c, lsat) * lbright; float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
  c = mix(vec3(l), c, sat); c = (c - 0.5) * con + 0.5; c = max(c * bright, 0.0);
  float l2 = clamp(dot(c, vec3(0.2126, 0.7152, 0.0722)), 0.0, 1.0); c = mix(c, mix(tintA, tintB, l2), tintMix);
  c = mix(base, c, img);
  if (grid > 0.0) { float s0 = exp2(floor(gridStep)), k = smoothstep(0.0, 1.0, fract(gridStep)); // gridStep = log2(spacing): two levels cross-faded, no 2× pop
    float g = mix(max(gl(vW.xz, s0) * 0.55, gl(vW.xz, s0 * 5.0)), max(gl(vW.xz, s0 * 2.0) * 0.55, gl(vW.xz, s0 * 10.0)), k); c = mix(c, gridColor, g * grid); }
  vec2 q = gl_FragCoord.xy / res - 0.5;
  if (paper > 0.0) { // screen-space paper fibre grain (multiply) + burnt edges
    float n = 0.55 * vnoise(gl_FragCoord.xy / 2.5) + 0.3 * vnoise(gl_FragCoord.xy / 9.0) + 0.15 * hash(gl_FragCoord.xy);
    c *= mix(vec3(1.0), vec3(0.80, 0.70, 0.56) + 0.24 * n, paper * 0.6);
    float e = smoothstep(0.5, 1.0, length(q / vec2(0.8, 0.65))); c = mix(c, c * vec3(0.55, 0.40, 0.25), paper * 0.55 * e); }
  c *= 1.0 - vig * 0.75 * smoothstep(0.55, 1.0, length(q / vec2(0.75, 0.6)));
  vec2 e = min(vUv, 1.0 - vUv); float a = feather > 0.0 ? smoothstep(0.0, feather, min(e.x, e.y)) : 1.0;
  gl_FragColor = vec4(min(c, vec3(1.0)), opacity * a);
}`;

export function MapKit(sel, { w = 1080, h = 1920, origin = [100.5, 13.75], unit = 1000, fov = 36, ui = null, q = 0.67, samples = 0, bloom = { strength: 0.35, radius: 0.3, threshold: 1.0 }, style = "satellite" } = {}) {
  const canvas = typeof sel === "string" ? document.querySelector(sel) : sel;
  const Rd = new THREE.WebGLRenderer({ canvas, antialias: false, preserveDrawingBuffer: true });
  const wi = Math.round(w * q), hi = Math.round(h * q); // internal resolution (the canvas is stretched to w×h): software GL in the render container is slow
  Rd.setPixelRatio(1); Rd.setSize(wi, hi, false); canvas.style.width = `${w}px`; canvas.style.height = `${h}px`;
  Rd.outputColorSpace = THREE.SRGBColorSpace; Rd.toneMapping = THREE.NoToneMapping;
  const scene = new THREE.Scene();
  const cam = new THREE.PerspectiveCamera(fov, w / h, 1, 1e6);
  scene.add(new THREE.HemisphereLight(0xdfe8ff, 0x1a2333, 1.4));
  const sun = new THREE.DirectionalLight(0xfff2dc, 2.4); sun.position.set(-0.6, 1, 0.4); scene.add(sun); scene.add(sun.target);
  const comp = new EffectComposer(Rd, new THREE.WebGLRenderTarget(wi, hi, { type: THREE.HalfFloatType, samples }));
  comp.setSize(wi, hi); comp.addPass(new RenderPass(scene, cam));
  const bloomPass = new UnrealBloomPass(new THREE.Vector2(wi, hi), bloom.strength, bloom.radius, bloom.threshold); comp.addPass(bloomPass); comp.addPass(new OutputPass());
  const [ox, oy] = merc(...origin);
  const W = (lon, lat, alt = 0) => { const [x, y] = merc(lon, lat); return new THREE.Vector3((x - ox) / unit, alt, -(y - oy) / unit); };
  const toLL = (x, z) => unmerc(x * unit + ox, -z * unit + oy);
  const mScale = (lat) => 1 / Math.cos(lat * D2R) / unit; // real metres → scene units at a latitude (mercator stretch)
  const pending = [];
  const uiRoot = ui ? (typeof ui === "string" ? document.querySelector(ui) : ui) : null;
  injectCSS();
  let seed = 11; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

  // ---------- ground layers ----------
  const layers = [];
  // Local style: layer(url, { bbox: [west, south, east, north] in degrees }) — the image is a plain lon/lat (EPSG:4326) picture such as
  // the eox-satellite service returns; the ground shader re-maps it onto Web-Mercator, so no sidecar JSON is needed.
  const layer = (url, { bbox = null, google = null, attribution = "Sentinel-2 cloudless – https://s2maps.eu by EOX IT Services GmbH (Contains modified Copernicus Sentinel data 2016)", meta = null, minZoom = null, feather = null, order = null, adjust = {} } = {}) => { // adjust: { sat, bright } per layer to match providers
    const L = { url, mesh: null, minZoom, opacity: 1 };
    pending.push(new THREE.TextureLoader().loadAsync(url).then((tex) => {
      let m = meta;
      if (bbox) { const [w0, s0, e0, n0] = bbox, [mx0, my0] = merc(w0, s0), [mx1, my1] = merc(e0, n0); m = { merc: { west: mx0, south: my0, east: mx1, north: my1 }, metresPerPx: (mx1 - mx0) / tex.image.width, eq: [s0 * D2R, n0 * D2R], attribution }; }
      if (google) { // google-sat-z<N> picture: a 640-css-px square (1280 px) centred on [lon, lat] at zoom N, already Web-Mercator
        const [clon, clat] = google.center, ext = 640 * 156543.03392 / 2 ** google.zoom, [cx, cy] = merc(clon, clat);
        m = { merc: { west: cx - ext / 2, south: cy - ext / 2, east: cx + ext / 2, north: cy + ext / 2 }, metresPerPx: ext / tex.image.width, attribution: "Map data © Google (Maxar, Airbus, CNES)" }; }
      if (!m) throw new Error(`layer ${url}: pass { bbox: [west, south, east, north] }`);
      tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = Rd.capabilities.getMaxAnisotropy(); tex.minFilter = THREE.LinearMipmapLinearFilter; tex.generateMipmaps = true;
      const { west, south, east, north } = m.merc, gw = (east - west) / unit, gh = (north - south) / unit;
      const nativeZoom = Math.log2((2 * Math.PI * R) / (512 * m.metresPerPx));
      // v2: a detail layer fades in only once it covers most of the frame (shorter side ≈ frame width at coverZoom),
      // so a small sharp z16 site mosaic no longer pops in as a visible square over the blurrier metro layer.
      const coverZoom = Math.log2((2 * Math.PI * R) / (512 * (Math.min(east - west, north - south) / w))); // mercator metres, same unit as mpp()
      L.meta = m; L.nativeZoom = nativeZoom; L.coverZoom = coverZoom; if (L.minZoom == null) L.minZoom = layers.length ? Math.max(nativeZoom - 5.5, coverZoom - 1.6) : -99;
      const mat = new THREE.ShaderMaterial({ vertexShader: GROUND_VS, fragmentShader: GROUND_FS, transparent: true, depthWrite: false,
        uniforms: { map: { value: tex }, lsat: { value: adjust.sat ?? 1 }, lbright: { value: adjust.bright ?? 1 }, opacity: { value: 1 }, eq: { value: new THREE.Vector3(m.eq ? 1 : 0, m.eq ? m.eq[0] : 0, m.eq ? m.eq[1] : 0) }, feather: { value: feather ?? (L.minZoom > -50 ? 0.09 : 0) }, sat: { value: 1 }, con: { value: 1 }, bright: { value: 1 },
          tintMix: { value: 0 }, tintA: { value: C(0) }, tintB: { value: C(0xffffff) }, img: { value: 1 }, base: { value: C(0) }, grid: { value: 0 }, gridStep: { value: 0.1 }, gridPx: { value: 1.2 }, gridColor: { value: C(0x3d6aa8) },
          paper: { value: 0 }, vig: { value: 0 }, res: { value: new THREE.Vector2(wi, hi) } } });
      mat.extensions = { derivatives: true };
      const mesh = new THREE.Mesh(new THREE.PlaneGeometry(gw, gh), mat); mesh.rotation.x = -Math.PI / 2;
      mesh.position.set((west + east) / 2 / unit - ox / unit, 0, -((south + north) / 2 - oy) / unit); mesh.renderOrder = order ?? Math.round(nativeZoom * 10) - 1000; mesh.frustumCulled = false;
      L.mesh = mesh; scene.add(mesh);
    }));
    layers.push(L); return L;
  };

  // ---------- camera: Mapbox-like views, fly-to (van Wijk & Nuij, as in mapbox flyTo), drift after arrival ----------
  const state = { x: 0, z: 0, zoom: 5, pitch: 0, bearing: 0 };
  const mpp = (zoom) => (2 * Math.PI * R) / (512 * 2 ** zoom); // mercator metres per CSS px
  const asState = (v) => { if (v.x != null) return v; const p = W(v.lon, v.lat); return { x: p.x, z: p.z, zoom: v.zoom ?? 5, pitch: v.pitch ?? 0, bearing: v.bearing ?? 0 }; };
  const view = (s) => {
    Object.assign(state, s);
    const halfH = (h / 2) * mpp(s.zoom) / unit, d = halfH / Math.tan(fov * D2R / 2), p = Math.min(80, s.pitch) * D2R, b = s.bearing * D2R;
    const f = new THREE.Vector3(Math.sin(b), 0, -Math.cos(b));
    cam.position.set(s.x - f.x * d * Math.sin(p), d * Math.cos(p), s.z - f.z * d * Math.sin(p));
    cam.up.copy(f); cam.lookAt(s.x, 0, s.z); cam.near = d * 0.02; cam.far = d * 80; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    state.d = d;
  };
  // drift = constant velocity after arrival (default zoom +0.05/s so a held shot never looks frozen); dt may be negative
  // (a target that is "already drifting" before the camera lands on it, see camState)
  const drifted = (v, dt) => { const dr = v.drift || {}; return { x: v.x + (dr.east || 0) * dt, z: v.z - (dr.north || 0) * dt, zoom: v.zoom + (dr.zoom ?? 0.05) * dt, pitch: v.pitch + (dr.pitch || 0) * dt, bearing: v.bearing + (dr.bearing || 0) * dt }; };
  const flyLerp = (a, b, f, fly) => {
    const o = { pitch: a.pitch + (b.pitch - a.pitch) * f, bearing: a.bearing + (((b.bearing - a.bearing + 540) % 360) - 180) * f };
    const w0 = (w * mpp(a.zoom)) / unit, w1 = (w * mpp(b.zoom)) / unit, dx = b.x - a.x, dz = b.z - a.z, u1 = Math.hypot(dx, dz), rho = fly === true ? 1.42 : fly || 1.42, r2 = rho * rho;
    if (fly === false || (u1 < 1e-9 && Math.abs(w1 - w0) < 1e-9)) return { ...o, x: a.x + dx * f, z: a.z + dz * f, zoom: a.zoom + (b.zoom - a.zoom) * f };
    if (u1 < 1e-6 * Math.min(w0, w1)) { const k = w1 < w0 ? -1 : 1, S = Math.abs(Math.log(w1 / w0)) / rho, ww = w0 * Math.exp(k * rho * f * S); return { ...o, x: a.x + dx * f, z: a.z + dz * f, zoom: a.zoom + Math.log2(w0 / ww) }; }
    const b0 = (w1 * w1 - w0 * w0 + r2 * r2 * u1 * u1) / (2 * w0 * r2 * u1), b1 = (w1 * w1 - w0 * w0 - r2 * r2 * u1 * u1) / (2 * w1 * r2 * u1);
    const r0 = -Math.asinh(b0), r1 = -Math.asinh(b1), S = (r1 - r0) / rho, s = f * S; // = log(√(b²+1) − b), numerically stable
    const u = (w0 / r2) * (Math.cosh(r0) * Math.tanh(rho * s + r0) - Math.sinh(r0)) / u1, ww = (w0 * Math.cosh(r0)) / Math.cosh(rho * s + r0);
    return { ...o, x: a.x + dx * u, z: a.z + dz * u, zoom: a.zoom + Math.log2(w0 / ww) };
  };
  // shots = [[tStart, { lon, lat, zoom, pitch, bearing, dur = 1.6 (0 = hard cut), fly = true, ease = "inOut", drift: { zoom, bearing, pitch, east, north } }], …]
  // v2 (2026-10-21, "some scenes stutter"): the v1 flight started from a frozen copy of the previous view and landed on a
  // frozen target, so speed fell to 0 at every landing and then jumped to the drift speed (measured: MAD 0.39 → 2.3 at
  // 11.5 s and 0.49 → 3.9 at 18.1 s in the demo). Now both ends keep moving while the camera flies: `from` = where the
  // previous shot would be at time t (still drifting, or still flying), `to` = the target already drifting (dt < 0 before
  // landing). With an ease that is flat at both ends, velocity is continuous at take-off and landing (C¹).
  const shotCache = new WeakMap();
  const camState = (t, shots, upto = null) => {
    let cache = shotCache.get(shots); if (!cache) { cache = shots.map(([t0, v]) => ({ t0, v: { ...asState(v), drift: v.drift ? { ...v.drift, east: (v.drift.eastKm || 0) * 1000 / unit, north: (v.drift.northKm || 0) * 1000 / unit } : null }, dur: v.dur ?? 1.6, fly: v.fly ?? true, ease: EASE[v.ease || "inOut"] })); shotCache.set(shots, cache); }
    let i = upto ?? cache.length - 1; while (i > 0 && t < cache[i].t0) i--;
    const S = cache[i], arrive = i === 0 ? S.t0 : S.t0 + S.dur;
    if (i === 0) return drifted(S.v, Math.max(0, t - arrive));
    if (t >= arrive) return drifted(S.v, t - arrive);
    return flyLerp(camState(t, shots, i - 1), drifted(S.v, t - arrive), S.ease(clamp01((t - S.t0) / Math.max(1e-4, S.dur))), S.fly);
  };
  const camAt = (t, shots) => { const s = camState(t, shots); view(s); return s; };

  // ---------- styles ----------
  let curStyle = mixStyle(style, style, 0);
  const setStyle = (a, b = a, k = 0) => { curStyle = mixStyle(a, b, clamp01(k)); };
  // (v1 laid an HTML vignette + multiply paper div over the canvas, which also tinted every overlay — the Thai flag's blue went
  //  near-black on paper. v2 does both inside GROUND_FS, basemap only.)

  // ---------- line helper (screen-space width, draw-on, optional glow halo + glowing head) ----------
  const glowTex = (() => { const cv = document.createElement("canvas"); cv.width = cv.height = 128; const x = cv.getContext("2d"); const g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0, "rgba(255,255,255,1)"); g.addColorStop(0.2, "rgba(255,255,255,0.7)"); g.addColorStop(1, "rgba(255,255,255,0)"); x.fillStyle = g; x.fillRect(0, 0, 128, 128); return new THREE.CanvasTexture(cv); })();
  const sprite = (color, px = 40, boost = 2.5) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: C(color).multiplyScalar(boost), transparent: true, blending: THREE.AdditiveBlending, depthTest: false, depthWrite: false, sizeAttenuation: false }));
    s.scale.set(px / h * 2 * Math.tan(fov * D2R / 2), px / h * 2 * Math.tan(fov * D2R / 2), 1); s.renderOrder = 60; s.frustumCulled = false; return s; };
  // v2 legibility (user 2026-10-21 "lines are sometimes hard to see"; the Chao Phraya trace read as a blurry tube):
  //   casing  dark stroke ≈ 2.2× the core width at 60 % under everything → reads on bright fields, clouds, paper
  //   halo    optional, faint additive (glow × width at glowOpacity 0.12) — keep it subtle
  //   core    crisp colour, HDR × boost so ONLY the core passes the 1.0 bloom threshold (ground is clamped ≤ 1)
  // Widths are screen pixels (Line2, worldUnits off) and capped (core ≤ maxPx, halo ≤ 3× core), so lines never balloon at close zoom.
  const polyline = (pts, { color = "#7ff6ff", width = 4, maxPx = 7, glow = 2.2, glowOpacity = 0.12, boost = 1.3, opacity = 1, order = 40, head = false, dash = false,
    casing = 2.2, casingColor = "#03070d", casingOpacity = 0.6 } = {}) => {
    width = Math.min(width, maxPx); glow = Math.min(glow, 3);
    const g = new THREE.Group(), flat = pts.flatMap((p) => [p.x, p.y, p.z]), n = pts.length, lines = [];
    const mk = (wd, op, add, col, ord = order) => { const geo = new LineGeometry(); geo.setPositions(flat); const m = new LineMaterial({ color: C(col).multiplyScalar(add ? boost : 1).getHex(), linewidth: wd, transparent: true, opacity: op, depthTest: false, depthWrite: false, dashed: dash, dashSize: 0.01, gapSize: 0.01 });
      if (add) { m.color = C(col).multiplyScalar(boost); m.blending = THREE.AdditiveBlending; } m.resolution.set(w, h);
      const l = new Line2(geo, m); l.frustumCulled = false; l.renderOrder = ord; l.userData.op = op; g.add(l); lines.push(l); return l; };
    if (casing) mk(width * casing, casingOpacity * opacity, false, casingColor, order - 1);
    if (glow) mk(width * glow, glowOpacity, true, color);
    const core = mk(width, opacity, false, color === "#ffffff" ? color : C(color).lerp(C("#ffffff"), 0.2).getStyle()); core.material.color.multiplyScalar(boost);
    const hd = head ? sprite(color, Math.min(typeof head === "number" ? head : 34, 40), 1.6) : null; if (hd) g.add(hd);
    // cumulative length for exact draw-on
    const cum = [0]; for (let i = 1; i < n; i++) cum.push(cum[i - 1] + pts[i].distanceTo(pts[i - 1])); const total = cum[n - 1] || 1;
    let lastK = -1;
    g.set = (p, alpha = 1) => {
      p = clamp01(p); g.visible = p > 0 && alpha > 0; if (!g.visible) return g;
      const L = p * total; let k = 1; while (k < n - 1 && cum[k] < L) k++; const f = clamp01((L - cum[k - 1]) / Math.max(1e-9, cum[k] - cum[k - 1]));
      const end = pts[k - 1].clone().lerp(pts[k], f);
      for (const l of lines) {
        const buf = l.geometry.attributes.instanceEnd.data, arr = buf.array, seg = k - 1;
        if (lastK >= 0 && lastK !== seg) { arr[lastK * 6 + 3] = pts[lastK + 1].x; arr[lastK * 6 + 4] = pts[lastK + 1].y; arr[lastK * 6 + 5] = pts[lastK + 1].z; }
        arr[seg * 6 + 3] = end.x; arr[seg * 6 + 4] = end.y; arr[seg * 6 + 5] = end.z; buf.needsUpdate = true;
        l.geometry.instanceCount = seg + 1; l.material.opacity = l.userData.op * alpha;
      }
      lastK = k - 1;
      if (hd) { hd.position.copy(end); hd.material.opacity = alpha * (p < 1 ? 1 : 0.6); }
      return g; };
    g.at = (p) => { const L = clamp01(p) * total; let k = 1; while (k < n - 1 && cum[k] < L) k++; return pts[k - 1].clone().lerp(pts[k], clamp01((L - cum[k - 1]) / Math.max(1e-9, cum[k] - cum[k - 1]))); };
    g.set(0); scene.add(g); return g;
  };

  // ---------- GeoJSON helpers ----------
  const polys = (geo) => { const fs = geo.type === "FeatureCollection" ? geo.features : geo.type === "Feature" ? [geo] : [{ geometry: geo, properties: {} }]; const out = [];
    for (const f of fs) { const g = f.geometry; if (!g) continue; if (g.type === "Polygon") out.push({ rings: g.coordinates, props: f.properties || {} }); else if (g.type === "MultiPolygon") g.coordinates.forEach((c) => out.push({ rings: c, props: f.properties || {} })); }
    return out; };
  const lines = (geo) => { const fs = geo.type === "FeatureCollection" ? geo.features : geo.type === "Feature" ? [geo] : [{ geometry: geo }]; const out = [];
    for (const f of fs) { const g = f.geometry; if (!g) continue; if (g.type === "LineString") out.push(g.coordinates); else if (g.type === "MultiLineString") out.push(...g.coordinates); else if (g.type === "Polygon") out.push(...g.coordinates); else if (g.type === "MultiPolygon") g.coordinates.forEach((p) => out.push(...p)); }
    return out; };
  const v2 = ([lon, lat]) => { const p = W(lon, lat); return new THREE.Vector2(p.x, -p.z); };
  const shapeOf = (rings) => { const s = new THREE.Shape(rings[0].map(v2)); for (const r of rings.slice(1)) s.holes.push(new THREE.Path(r.map(v2))); return s; };
  const flatMesh = (geom, mat, order) => { const m = new THREE.Mesh(geom, mat); m.rotation.x = -Math.PI / 2; m.renderOrder = order; m.frustumCulled = false; return m; };
  const centroid = (geo) => { let sx = 0, sy = 0, n = 0; for (const r of lines(geo)) for (const [x, y] of r) { sx += x; sy += y; n++; } return [sx / n, sy / n]; };

  // fill: translucent polygon + glowing outline that draws on. set(p): outline 0→0.7, fill fades 0.35→1
  const fill = (geo, { color = "#1e60ff", opacity = 0.42, outline = "#00f0ff", width = 4, glow = 2, dash = false } = {}) => {
    const g = new THREE.Group(); const mat = new THREE.MeshBasicMaterial({ color: C(color), transparent: true, opacity: 0, depthTest: false, depthWrite: false, side: THREE.DoubleSide });
    const shapes = polys(geo).map((p) => shapeOf(p.rings)); g.add(flatMesh(new THREE.ShapeGeometry(shapes, 1), mat, 30));
    const outs = polys(geo).map((p) => polyline(p.rings[0].map(([lo, la]) => W(lo, la)), { color: outline, width, glow, dash, order: 41 }));
    scene.add(g); g.visible = false;
    g.set = (p, alpha = 1) => { g.visible = p > 0 && alpha > 0; mat.opacity = opacity * ramp(p, 0.35, 1) * alpha; outs.forEach((o) => o.set(p / 0.7, alpha)); return g; };
    g.outlines = outs; return g;
  };
  // mask: dims everything outside the shape(s)
  const mask = (geo, { color = "#020814", opacity = 0.62 } = {}) => {
    const big = 40000, s = new THREE.Shape([new THREE.Vector2(-big, -big), new THREE.Vector2(big, -big), new THREE.Vector2(big, big), new THREE.Vector2(-big, big)]);
    for (const p of polys(geo)) s.holes.push(new THREE.Path(p.rings[0].map(v2)));
    const mat = new THREE.MeshBasicMaterial({ color: C(color), transparent: true, opacity: 0, depthTest: false, depthWrite: false, side: THREE.DoubleSide });
    const m = flatMesh(new THREE.ShapeGeometry(s, 1), mat, 20); scene.add(m); m.visible = false;
    m.set = (p) => { m.visible = p > 0; mat.opacity = opacity * clamp01(p); return m; }; return m;
  };
  // flagFill: an image/canvas clipped to the shape (UVs = the shape's bbox)
  const flagFill = (geo, img, { opacity = 0.85 } = {}) => {
    const tex = img && img.isTexture ? img : img instanceof HTMLCanvasElement ? new THREE.CanvasTexture(img) : new THREE.TextureLoader().load(img); tex.colorSpace = THREE.SRGBColorSpace;
    if (typeof img === "string") pending.push(new Promise((r) => { const chk = () => (tex.image && tex.image.complete ? r() : setTimeout(chk, 30)); chk(); }));
    const geom = new THREE.ShapeGeometry(polys(geo).map((p) => shapeOf(p.rings)), 1); geom.computeBoundingBox(); const bb = geom.boundingBox, uv = geom.attributes.uv, pos = geom.attributes.position;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, (pos.getX(i) - bb.min.x) / (bb.max.x - bb.min.x), (pos.getY(i) - bb.min.y) / (bb.max.y - bb.min.y));
    const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, opacity: 0, depthTest: false, depthWrite: false, side: THREE.DoubleSide });
    const m = flatMesh(geom, mat, 31); scene.add(m); m.visible = false; m.set = (p) => { m.visible = p > 0; mat.opacity = opacity * clamp01(p); return m; }; return m;
  };
  const flagCanvas = (stripes = [["#a51931", 1], ["#f4f5f8", 1], ["#2d2a4a", 2], ["#f4f5f8", 1], ["#a51931", 1]]) => { // default: Thailand
    const cv = document.createElement("canvas"); cv.width = 600; cv.height = 400; const x = cv.getContext("2d"); const tot = stripes.reduce((a, s) => a + s[1], 0); let y = 0;
    for (const [c, k] of stripes) { x.fillStyle = c; x.fillRect(0, y, 600, (400 * k) / tot + 1); y += (400 * k) / tot; } return cv; };
  // extrude: building footprints grow from the ground (staggered outward from the centre). set(p)
  const extrude = (geo, { heightProp = "height", height = 12, scale = 1, minHeight = 3, color = "#f5f2ea", roughness = 0.85, emissive = "#0a1426", center = null, spread = 0.6 } = {}) => {
    const ps = polys(geo); const cen = center ? W(...center) : W(...centroid(geo)); const geoms = [];
    let maxD = 1e-9; const items = ps.map((p) => { const c = W(...p.rings[0][0]); const d = Math.hypot(c.x - cen.x, c.z - cen.z); maxD = Math.max(maxD, d); return { p, d }; });
    for (const { p, d } of items) {
      const lat = p.rings[0][0][1], hm = Math.max(minHeight, Number(p.props[heightProp]) || height) * scale;
      let eg; try { eg = new THREE.ExtrudeGeometry(shapeOf(p.rings), { depth: hm * mScale(lat), bevelEnabled: false, curveSegments: 1 }); } catch { continue; }
      eg.deleteAttribute("uv"); const k = eg.attributes.position.count; eg.setAttribute("delay", new THREE.BufferAttribute(new Float32Array(k).fill((d / maxD) * spread + rnd() * 0.08), 1)); geoms.push(eg);
    }
    const merged = mergeGeometries(geoms, false); geoms.forEach((g) => g.dispose());
    const uP = { value: 0 };
    const mat = new THREE.MeshStandardMaterial({ color: C(color), roughness, metalness: 0, emissive: C(emissive), flatShading: true });
    mat.onBeforeCompile = (sh) => { sh.uniforms.uP = uP; sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nattribute float delay; uniform float uP;")
      .replace("#include <begin_vertex>", "#include <begin_vertex>\nfloat gk = clamp((uP * (1.0 + " + (spread + 0.1).toFixed(3) + ") - delay) * 3.0, 0.0, 1.0); transformed.z *= gk * gk * (3.0 - 2.0 * gk);"); };
    const m = new THREE.Mesh(merged, mat); m.rotation.x = -Math.PI / 2; m.position.y = 0.0005; m.renderOrder = 10; m.frustumCulled = false; scene.add(m); m.visible = false;
    m.set = (p) => { m.visible = p > 0; uP.value = clamp01(p); return m; }; m.count = items.length; return m;
  };
  // arc: great-circle arc between two [lon, lat] that draws on; lift = arc height as a fraction of its length
  const arc = (a, b, { color = "#ffd700", width = 5, lift = 0.22, head = 34, n = 96 } = {}) => {
    const vec = ([lo, la]) => new THREE.Vector3(Math.cos(la * D2R) * Math.cos(lo * D2R), Math.cos(la * D2R) * Math.sin(lo * D2R), Math.sin(la * D2R));
    const A = vec(a), B = vec(b), om = Math.acos(clamp01(A.dot(B))), len = W(...a).distanceTo(W(...b)), pts = [];
    for (let i = 0; i <= n; i++) { const f = i / n; const v = om < 1e-9 ? A.clone() : A.clone().multiplyScalar(Math.sin((1 - f) * om) / Math.sin(om)).add(B.clone().multiplyScalar(Math.sin(f * om) / Math.sin(om)));
      const lat = Math.asin(v.z) / D2R, lon = Math.atan2(v.y, v.x) / D2R; pts.push(W(lon, lat, Math.sin(Math.PI * f) * len * lift)); }
    const l = polyline(pts, { color, width, head, glow: 2 }); l.km = distKm(a, b); return l;
  };
  // trace: river / route LineString(s) that draws on with a glowing head (longest part first; pass { part } to pick one)
  const trace = (geo, { color = "#5ff3ff", width = 5, head = 34, part = null, reverse = false, glow = 2 } = {}) => {
    const ls = lines(geo).sort((x, y) => y.length - x.length); let c = part == null ? ls[0] : ls[part]; if (reverse) c = c.slice().reverse();
    return polyline(c.map(([lo, la]) => W(lo, la)), { color, width, head, glow });
  };
  const ring = (lon, lat, { color = "#00f0ff", radiusKm = 2 } = {}) => { const pts = []; for (let i = 0; i <= 64; i++) { const a = (i / 64) * Math.PI * 2; pts.push(W(lon + (radiusKm / (111.32 * Math.cos(lat * D2R))) * Math.cos(a), lat + (radiusKm / 110.574) * Math.sin(a))); } return polyline(pts, { color, width: 4, glow: 2 }); };

  // ---------- HTML overlays projected each frame (labels, chips, pins, hexagon callouts) ----------
  const html = [];
  const addHTML = (lon, lat, el, o = {}) => { if (!uiRoot) throw new Error("MapKit: pass { ui: '#mapui' } for HTML overlays"); const wrap = document.createElement("div"); wrap.className = "mk-item"; wrap.appendChild(el); uiRoot.appendChild(wrap);
    const it = { lon, lat, alt: o.alt || 0, wrap, el, p: 0, dx: o.dx || 0, dy: o.dy || 0, clamp: o.clamp !== false, anchor: o.anchor || "bottom", update: o.update || null, x: 0, y: 0,
      screen: o.screen || null, bottom: o.bottom ?? SAFE.bottom, centered: !!o.centered };
    it.pos = W(lon ?? 0, lat ?? 0, it.alt); html.push(it); wrap.style.visibility = "hidden"; it.set = (p, t = 0) => { it.p = clamp01(p); it.t = t; return it; }; return it; };
  const el = (cls, inner) => { const d = document.createElement("div"); d.className = cls; d.innerHTML = inner; return d; };
  const kw = (s) => String(s).replace(/\*([^*]+)\*/g, "<b>$1</b>"); // *word* → keyword colour
  const label = (lon, lat, text, o = {}) => addHTML(lon, lat, el(`mk-label ${o.cls || ""}`, kw(text)), { dy: -14, ...o,
    update: (it) => { it.el.style.opacity = it.p; it.el.style.transform = `translate(-50%, ${o.anchor === "center" ? "-50%" : "-100%"}) translateY(${(1 - it.p) * 18}px)`; } });
  const chip = (lon, lat, text, o = {}) => addHTML(lon, lat, el(`mk-chip ${o.cls || ""}`, kw(text)), { dy: 18, ...o,
    update: (it) => { const s = 0.6 + 0.4 * EASE.out(it.p); it.el.style.opacity = Math.min(1, it.p * 2); it.el.style.transform = `translate(-50%, 0) scale(${s})`; } });
  const pin = (lon, lat, o = {}) => { const color = o.color || "#ff3b30", icon = o.icon ?? "";
    const d = el("mk-pin", `<div class="mk-pulse" style="border-color:${color}"></div><svg class="mk-drop" viewBox="0 0 64 84" width="64" height="84"><path d="M32 82 C32 82 6 50 6 31 A26 26 0 1 1 58 31 C58 50 32 82 32 82Z" fill="${color}" stroke="#fff" stroke-width="4"/><circle cx="32" cy="31" r="15" fill="#fff"/><text x="32" y="38" text-anchor="middle" font-size="20" font-weight="700" fill="${o.iconColor || color}" font-family="Kanit, sans-serif">${icon}</text></svg>`);
    return addHTML(lon, lat, d, { ...o, clamp: false, update: (it) => { const q = clamp01(it.p / 0.45); const drop = q < 1 ? (1 - bounce(q)) * 260 : 0; const pin = it.el.children[1], pulse = it.el.children[0];
      pin.style.opacity = q > 0 ? 1 : 0; pin.style.transform = `translate(-50%, ${-100 - (drop / 84) * 100}%)`;
      const ph = it.p >= 0.45 ? ((it.t || 0) * 0.9) % 1 : -1; pulse.style.opacity = ph < 0 ? 0 : (1 - ph) * 0.9; pulse.style.transform = `translate(-50%, -50%) scale(${0.3 + ph * 1.7}, ${(0.3 + ph * 1.7) * 0.5})`; } }); };
  // hexagon photo callout on a leader line: anchor dot on the map → diagonal line → hexagon at (dx, dy) px from the anchor
  const hexPhoto = (lon, lat, img, o = {}) => { const dx = o.dx ?? 220, dy = o.dy ?? -300, size = o.size ?? 300, color = o.color || "#ffd84d";
    const d = el("mk-hexc", `<svg class="mk-lead" width="2" height="2"><line x1="0" y1="0" x2="${dx}" y2="${dy}" stroke="${color}" stroke-width="4" stroke-dasharray="1000" stroke-dashoffset="1000"/><circle cx="0" cy="0" r="9" fill="${color}" stroke="#000" stroke-opacity=".4" stroke-width="2"/></svg>
      <div class="mk-hex" style="left:${dx}px;top:${dy}px;width:${size}px;height:${size * 0.866}px;background:${color}"><div class="mk-hexi" style="background-image:url('${img}')"></div></div>${o.caption ? `<div class="mk-hexcap" style="left:${dx}px;top:${dy + size * 0.433 + 14}px">${kw(o.caption)}</div>` : ""}`);
    const im = new Image(); im.src = img; pending.push(im.decode().catch(() => {}));
    return addHTML(lon, lat, d, { ...o, dx: 0, dy: 0, clamp: false, update: (it) => { const ln = it.el.querySelector("line"), hx = it.el.querySelector(".mk-hex"), cap = it.el.querySelector(".mk-hexcap"), L = Math.hypot(dx, dy);
      ln.setAttribute("stroke-dasharray", L); ln.setAttribute("stroke-dashoffset", L * (1 - clamp01(it.p / 0.4))); it.el.querySelector("circle").style.opacity = it.p > 0 ? 1 : 0;
      const s = EASE.out(clamp01((it.p - 0.3) / 0.7)); hx.style.transform = `translate(-50%, -50%) scale(${s})`; hx.style.opacity = s > 0 ? 1 : 0; if (cap) cap.style.opacity = clamp01((it.p - 0.6) / 0.4); } }); };
  const counter = (node, from, to, p, { digits = 0, prefix = "", suffix = "" } = {}) => { const v = from + (to - from) * EASE.out(clamp01(p)); (typeof node === "string" ? document.querySelector(node) : node).textContent = prefix + v.toLocaleString("en-US", { minimumFractionDigits: digits, maximumFractionDigits: digits }) + suffix; };
  // ---------- inserts / callouts (v2, user 2026-10-21): photo cards, icon badges, icon + number chips ----------
  // Place on the map with { at: [lon, lat], dx, dy } (follows the camera) or fixed on screen with { x, y } (px, centre of the box).
  // Clamped into the safe area and kept ABOVE the subtitle band (bottom ≤ 1250 by default). Icons = Lucide SVGs copied to
  // <project>/assets/icons/ (new-project --template map does it; library/icons/), drawn with a CSS mask in any colour — no emoji.
  const ICON_DIR = "assets/icons/";
  const icoHTML = (name, color = "#fff", px = 44) => name ? `<i class="mk-ico" style="width:${px}px;height:${px}px;background:${color};-webkit-mask-image:url('${ICON_DIR}${name}.svg');mask-image:url('${ICON_DIR}${name}.svg')"></i>` : "";
  const place = (o) => ({ ...(o.at ? {} : { screen: [o.x ?? w / 2, o.y ?? 640] }), dx: o.dx || 0, dy: o.dy || 0, bottom: o.bottom ?? 1250, centered: true });
  const popIn = (it, rot = 0) => { const q = clamp01(it.p / 0.55), s = q <= 0 ? 0 : 1 + 2.2 * Math.pow(q - 1, 3) + 1.2 * Math.pow(q - 1, 2); // back-out
    it.el.style.opacity = Math.min(1, it.p * 3); it.el.style.transform = `translate(-50%, -50%) rotate(${rot * (0.6 + 0.4 * q)}deg) scale(${Math.max(0, s)})`; };
  // photo card: thin white border, soft shadow, optional tape strip, caption + small credit line
  const card = (img, o = {}) => { const wd = o.w ?? 380, ht = o.h ?? Math.round(wd * 0.72), rot = o.rot ?? -3;
    const d = el("mk-card", `${o.tape === false ? "" : '<i class="mk-tape"></i>'}<div class="mk-card-img" style="width:${wd}px;height:${ht}px;background-image:url('${img}');background-position:${o.focus || "center"}"></div>${o.caption ? `<div class="mk-card-cap">${kw(o.caption)}</div>` : ""}${o.credit ? `<div class="mk-card-cr">${o.credit}</div>` : ""}`);
    const im = new Image(); im.src = img; pending.push(im.decode().catch(() => {}));
    return addHTML(o.at?.[0], o.at?.[1], d, { ...place(o), update: (it) => popIn(it, rot) }); };
  // icon badge: round dark disc with a coloured Lucide icon (+ optional label pill under it)
  const badge = (icon, o = {}) => { const c = o.color || "#ffe14d", px = o.size ?? 104;
    const d = el("mk-badge", `<div class="mk-disc" style="width:${px}px;height:${px}px;border-color:${c}">${icoHTML(icon, c, Math.round(px * 0.52))}</div>${o.label ? `<div class="mk-badge-l">${kw(o.label)}</div>` : ""}`);
    return addHTML(o.at?.[0], o.at?.[1], d, { ...place(o), update: (it) => popIn(it, 0) }); };
  // infographic chip: icon + big number + small label, e.g. stat("trending-down", "> 10", { unit: "ซม./ปี", label: "แผ่นดินทรุด" })
  const stat = (icon, num, o = {}) => { const c = o.color || "#ffe14d";
    const d = el("mk-stat", `${icoHTML(icon, c, 52)}<div class="mk-stat-t"><div class="mk-stat-n" style="color:${c}">${num}${o.unit ? `<span>${o.unit}</span>` : ""}</div>${o.label ? `<div class="mk-stat-l">${kw(o.label)}</div>` : ""}</div>`);
    return addHTML(o.at?.[0], o.at?.[1], d, { ...place(o), update: (it) => popIn(it, 0) }); };
  // end credit (default on-screen attribution, user 2026-10-21): no bug / credit bar during the clip; ONE small low-key line in the
  // last `dur` seconds, bottom area (ends above y 1520). Full attributions go in video.json → publish.description.
  let endCredit = null;
  const credits = (o) => {
    const list = [...new Set(layers.filter((l) => l.meta).map((l) => l.meta.attribution))];
    if (!o) return list; // old use: list of layer attributions
    if (!uiRoot) throw new Error("MapKit: credits({ mode: 'end' }) needs { ui }");
    const d = document.createElement("div"); d.className = "mk-endcredit"; d.textContent = o.text || ("ภาพดาวเทียม: Sentinel-2 cloudless by EOX (CC BY 4.0)" + (o.extra ? " · " + o.extra : ""));
    d.style.top = `${o.y ?? 1425}px`; uiRoot.appendChild(d); // 26 px, 1 line → ends ≈ y 1490 (safe area 1520); subtitles end ≈ y 1400
    endCredit = { el: d, total: o.total, dur: o.dur ?? 2.2 }; return list; };

  const project = (v) => { const q = v.clone().project(cam); return { x: (q.x + 1) / 2 * w, y: (1 - q.y) / 2 * h, behind: q.z > 1 }; };
  const placeHTML = () => {
    for (const it of html) {
      if (it.p <= 0) { it.wrap.style.visibility = "hidden"; continue; }
      const s = it.screen ? { x: it.screen[0], y: it.screen[1], behind: false } : project(it.pos); let x = s.x + it.dx, y = s.y + it.dy;
      if (it.clamp) { // keep the whole (centred) box inside the phone safe area, not just its anchor
        const hw = (it.el.offsetWidth || 160) / 2 + 8, bh = it.el.offsetHeight || 60, top = it.centered ? bh / 2 : bh, bot = it.centered ? bh / 2 : bh;
        y = Math.max(SAFE.top + top, Math.min(it.bottom - bot, y));
        x = Math.max(SAFE.left + hw, Math.min((y + bh > SAFE.rightFromY ? SAFE.right : w - SAFE.left) - hw, x)); }
      it.wrap.style.visibility = s.behind ? "hidden" : "visible"; it.wrap.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`; if (it.update) it.update(it);
    }
  };

  // ---------- per-frame render ----------
  const render = () => {
    const st = curStyle;
    for (const L of layers) { if (!L.mesh) continue; const u = L.mesh.material.uniforms; const f = ramp(state.zoom, L.minZoom - 0.6, L.minZoom + 0.6) * L.opacity;
      L.mesh.visible = f > 0.001; u.opacity.value = f; for (const k of ["sat", "con", "bright", "tintMix", "img", "grid"]) u[k].value = st[k];
      u.tintA.value.copy(st.tintA); u.tintB.value.copy(st.tintB); u.base.value.copy(st.base); u.gridColor.value.copy(st.gridColor);
      u.gridStep.value = Math.log2(Math.max(0.05, (mpp(state.zoom) * 90) / unit)); u.paper.value = st.paper; u.vig.value = st.vignette; }
    Rd.setClearColor(st.base);
    if (endCredit) { const t = clock.t ?? 0, a = ramp(t, endCredit.total - endCredit.dur, endCredit.total - endCredit.dur + 0.4); endCredit.el.style.opacity = a * 0.85; }
    placeHTML(); comp.render();
  };

  // ---------- built-in borders (map-data.js: Thailand's 77 provinces + world countries) → GeoJSON for fill / mask / trace ----------
  const GD = window.MAP_DATA || { th: [], world: [] };
  const nk = (s) => String(s).toLowerCase().replace(/[^a-z0-9]/g, "");
  const feat = (name, recs) => ({ type: "Feature", properties: { name }, geometry: { type: "MultiPolygon", coordinates: recs.flatMap((r) => r.rings.map((ring) => [ring])) } });
  const geo = {
    province: (q) => { const r = GD.th.filter((p) => p.iso === q || nk(p.name) === nk(q)); if (!r.length) throw new Error(`geo.province: unknown "${q}" (see MK.geo.names("th"))`); return feat(r[0].name, r); },
    provinces: (qs) => ({ type: "FeatureCollection", features: qs.map((q) => geo.province(q)) }),
    country: (q) => { const r = GD.world.filter((c) => String(c.id) === String(q) || nk(c.name) === nk(q)); if (!r.length) { if (nk(q) === "thailand") return feat("Thailand", GD.th); throw new Error(`geo.country: unknown "${q}" (see MK.geo.names("world"))`); } return feat(r[0].name, r); },
    countries: (qs) => ({ type: "FeatureCollection", features: qs.map((q) => geo.country(q)) }),
    names: (k = "th") => (GD[k] || []).map((p) => p.name),
    center: (g) => centroid(g),
  };

  const clock = { t: 0 }; // set by MapKit.clock before every update (end credit timing)
  const tiles3d = null; // TODO phase 2: Google Photorealistic 3D Tiles (3d-tiles-renderer) — see README "Phase 2"
  return { geo, R: Rd, scene, cam, sun, bloom: bloomPass, W, toLL, mScale, merc, state, view, camAt, camState, layer, layers, credits, setStyle, STYLES,
    polyline, fill, mask, flagFill, flagCanvas, extrude, arc, trace, ring, label, chip, pin, hexPhoto, card, badge, stat, counter, project, distKm, render, tiles3d, _clock: clock,
    setBloom: (s) => { bloomPass.strength = s; }, ready: async () => { let n = 0; while (n < pending.length) { const k = pending.length; await Promise.all(pending.slice(n)); n = k; } } };
}

// deterministic clock (same contract as Three3D.clock): GSAP tweens t, the setter updates the scene and renders
MapKit.clock = (tl, total, update, M) => {
  const clock = { _t: -1, get t() { return this._t; }, set t(v) { this._t = v; if (M._clock) M._clock.t = v; update(v); M.render(); } };
  tl.to(clock, { t: total, duration: total, ease: "none" }, 0); clock.t = 0; return clock;
};

function injectCSS() {
  if (document.getElementById("mk-css")) return;
  const s = document.createElement("style"); s.id = "mk-css";
  const ol = "0 0 2px #000, 0 0 2px #000, 2px 2px 0 rgba(0,0,0,.85), -2px 2px 0 rgba(0,0,0,.85), 2px -2px 0 rgba(0,0,0,.85), -2px -2px 0 rgba(0,0,0,.85), 0 4px 14px rgba(0,0,0,.7)";
  s.textContent = `
  .mk-item { position: absolute; left: 0; top: 0; pointer-events: none; }
  /* v2: every label sits on a solid dark pill (legible on any satellite / paper background) */
  .mk-label { position: absolute; left: 0; top: 0; white-space: nowrap; font-family: Kanit, sans-serif; font-weight: 700; font-size: 48px; line-height: 1.3; color: #fff;
    padding: 2px 22px 6px; border-radius: 16px; background: rgba(4,8,14,.84); box-shadow: 0 4px 16px rgba(0,0,0,.45); text-shadow: 0 2px 4px rgba(0,0,0,.6); }
  .mk-label.sm { font-size: 34px; font-weight: 600; padding: 2px 16px 5px; border-radius: 12px; }
  .mk-label.big { font-size: 70px; font-weight: 800; padding: 4px 30px 10px; border-radius: 22px; }
  .mk-label.bare { background: none; box-shadow: none; padding: 0; text-shadow: ${ol}; }
  .mk-label b, .mk-chip b, .mk-hexcap b { color: #ffe14d; font-weight: inherit; }
  .mk-chip { position: absolute; left: 0; top: 0; white-space: nowrap; font-family: Kanit, sans-serif; font-weight: 600; font-size: 36px; line-height: 1.35; padding: 4px 24px 6px; border-radius: 999px;
    background: rgba(4,8,14,.9); color: #fff; border: 2px solid rgba(255,255,255,.22); box-shadow: 0 4px 16px rgba(0,0,0,.45); transform-origin: 50% 0; }
  .mk-pin { position: absolute; left: 0; top: 0; }
  .mk-pin > svg { position: absolute; left: 0; top: 0; overflow: visible; filter: drop-shadow(0 6px 6px rgba(0,0,0,.5)); }
  .mk-pulse { position: absolute; left: 0; top: 0; width: 120px; height: 120px; border-radius: 50%; border: 6px solid; }
  .mk-hexc { position: absolute; left: 0; top: 0; }
  .mk-lead { position: absolute; left: 0; top: 0; overflow: visible; }
  .mk-hex { position: absolute; clip-path: polygon(25% 0, 75% 0, 100% 50%, 75% 100%, 25% 100%, 0 50%); filter: drop-shadow(0 0 12px rgba(255,216,77,.6)); }
  .mk-hexi { position: absolute; inset: 7px; clip-path: polygon(25% 0, 75% 0, 100% 50%, 75% 100%, 25% 100%, 0 50%); background-size: cover; background-position: center; }
  .mk-ico { display: inline-block; flex: none; -webkit-mask-repeat: no-repeat; mask-repeat: no-repeat; -webkit-mask-size: contain; mask-size: contain; -webkit-mask-position: center; mask-position: center; }
  .mk-card { position: absolute; left: 0; top: 0; padding: 10px 10px 12px; background: #f7f4ee; border-radius: 4px; box-shadow: 0 10px 28px rgba(0,0,0,.55), 0 2px 6px rgba(0,0,0,.35); transform-origin: 50% 50%; }
  .mk-card-img { background-size: cover; background-color: #222; border-radius: 2px; }
  .mk-card-cap { margin-top: 8px; max-width: 100%; font-family: Kanit, sans-serif; font-weight: 700; font-size: 30px; line-height: 1.25; color: #14161a; text-align: center; white-space: nowrap; }
  .mk-card-cap b { color: #b3261e; }
  .mk-card-cr { margin-top: 2px; font-family: Kanit, sans-serif; font-weight: 400; font-size: 15px; line-height: 1.2; color: #5b5f66; text-align: center; white-space: nowrap; }
  .mk-tape { position: absolute; left: 50%; top: -14px; width: 120px; height: 30px; transform: translateX(-50%) rotate(2deg); background: rgba(250,240,200,.78); box-shadow: 0 1px 3px rgba(0,0,0,.25); }
  .mk-badge { position: absolute; left: 0; top: 0; display: flex; flex-direction: column; align-items: center; gap: 8px; }
  .mk-disc { display: flex; align-items: center; justify-content: center; border-radius: 50%; background: rgba(4,8,14,.9); border: 4px solid; box-shadow: 0 6px 18px rgba(0,0,0,.5); }
  .mk-badge-l { font-family: Kanit, sans-serif; font-weight: 700; font-size: 32px; line-height: 1.25; color: #fff; padding: 2px 16px 5px; border-radius: 12px; background: rgba(4,8,14,.88); white-space: nowrap; }
  .mk-badge-l b, .mk-stat-l b { color: #ffe14d; }
  .mk-stat { position: absolute; left: 0; top: 0; display: flex; align-items: center; gap: 16px; padding: 12px 26px 14px 20px; border-radius: 22px; background: rgba(4,8,14,.9); border: 2px solid rgba(255,255,255,.2); box-shadow: 0 6px 18px rgba(0,0,0,.5); white-space: nowrap; }
  .mk-stat-n { font-family: Kanit, sans-serif; font-weight: 800; font-size: 54px; line-height: 1.1; font-variant-numeric: tabular-nums; }
  .mk-stat-n span { font-size: 30px; font-weight: 700; margin-left: 8px; color: #fff; }
  .mk-stat-l { font-family: Kanit, sans-serif; font-weight: 600; font-size: 28px; line-height: 1.25; color: rgba(255,255,255,.9); }
  .mk-endcredit { position: absolute; left: 60px; width: 960px; text-align: center; font-family: Kanit, sans-serif; font-weight: 500; font-size: 26px; line-height: 1.3; color: rgba(255,255,255,.9);
    text-shadow: 0 1px 2px #000, 0 0 6px #000; opacity: 0; white-space: normal; }
  .mk-hexcap { position: absolute; transform: translateX(-50%); white-space: nowrap; font-family: Kanit, sans-serif; font-weight: 700; font-size: 34px; line-height: 1.3; color: #fff; padding: 2px 16px 5px; border-radius: 12px; background: rgba(4,8,14,.84); }`;
  document.head.appendChild(s);
}
// genhaha:915fb0ee0889
