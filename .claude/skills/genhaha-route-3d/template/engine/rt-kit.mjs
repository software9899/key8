// rt-kit.mjs — route-3d engine (docs/53-route-3d.md): a procedural 3D model city (three.js) where a coloured route draws itself,
// the camera follows it with a new angle every 3–5 s, pins bounce at every stop and flat cards (ETA, stops, landmarks, twist, CTA) explain the trip.
//   import { build } from "./rt-kit.mjs";   build(tl, window.RT_SCENE, Motion(tl))   — scene.js is DATA ONLY (window.RT_SCENE), looks/modes/presets in rt-themes.js
// Deterministic: everything is a pure function of the timeline time t (seeded rng, no Math.random / Date); GSAP tweens one clock object, its setter renders the frame.
// Grid units in scene.js: 1 = one city block (4 world units); streets run on integer x / z; negative z is "up the screen" for the default camera.
import * as THREE from "three";

const W = 1080, H = 1920, CELL = 4;
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const sm = (a, b, x) => { const t = clamp((x - a) / (b - a || 1e-6), 0, 1); return t * t * (3 - 2 * t); };
const lerp = (a, b, t) => a + (b - a) * t;
const EASE = { linear: (x) => x, sine: (x) => -(Math.cos(Math.PI * x) - 1) / 2, quad: (x) => (x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2), cubic: (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2) };
const io3 = EASE.cubic;
const mulberry = (a) => () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const esc = (s) => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const deg = THREE.MathUtils.degToRad;

export function build(tl, S, M) {
  const L = window.RT_LIB, IC = window.RT_ICONS || {};
  if (window.RT_VALIDATE) { const r = window.RT_VALIDATE(S); r.errors.forEach((e) => console.error("[route-3d] " + e.msg)); r.warnings.forEach((e) => console.warn("[route-3d] " + e.msg)); }
  const TH = { ...L.themes.day, ...(L.themes[S.theme] || {}), ...(S.colors || {}) };
  const UI = { ...L.ui, ...(S.ui || {}) };
  const rootEl = document.getElementById("root");
  const TOTAL = parseFloat(rootEl.dataset.duration);
  const SEED = S.seed ?? 7;
  const icon = (n, s = 34, sw = 2.2) => `<svg viewBox="0 0 24 24" width="${s}" height="${s}" fill="none" stroke="currentColor" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round">${IC[n] || IC["map-pin"]}</svg>`;

  // ---------------------------------------------------------------- CSS variables from the theme
  const css = { "--bg": TH.bg, "--card": TH.card, "--ink": TH.ink, "--sub": TH.sub, "--sub-bg": TH.subBg, "--sub-ink": TH.subInk, "--lbl": TH.lbl, "--halo": TH.halo, "--bad": TH.bad, "--good": TH.good, "--pin": TH.pin };
  for (const [k, v] of Object.entries(css)) document.documentElement.style.setProperty(k, v);
  document.body.style.background = TH.bg;

  // ---------------------------------------------------------------- shots (sections retimed by tools/tts.mjs) + time specs
  let shotsT = [...document.querySelectorAll("section[data-shot]")].map((s) => ({ id: s.dataset.shot, t0: parseFloat(s.dataset.start), t1: parseFloat(s.dataset.start) + parseFloat(s.dataset.duration) }));
  if (!shotsT.length) { let t = 0; shotsT = (S.shots || [{ id: "all", dur: TOTAL }]).map((s) => { const o = { id: s.id, t0: t, t1: t + (s.dur ?? 4) }; t = o.t1; return o; }); }
  shotsT.sort((a, b) => a.t0 - b.t0); shotsT.forEach((s, i) => { if (shotsT[i + 1]) s.t1 = shotsT[i + 1].t0; else s.t1 = Math.max(s.t1, TOTAL); });   // sections overlap by the crossfade → a shot ends where the next starts
  const T = (v, fb = null) => {
    if (v == null) return fb;
    if (typeof v === "number") return v;
    let s = String(v).trim(), off = 0;
    const m = s.match(/([+-]\d*\.?\d+)$/); if (m && m.index > 0) { off = parseFloat(m[1]); s = s.slice(0, m.index); }
    if (s === "end") return TOTAL + off;
    if (s === "start") return off;
    if (s[0] === "#") { let id = s.slice(1), e = false; if (id.endsWith(".end")) { e = true; id = id.slice(0, -4); } const r = shotsT.find((x) => x.id === id); if (!r) throw new Error(`time "${v}": no shot "${id}"`); return (e ? r.t1 : r.t0) + off; }
    if (s[0] === "@") { if (!M) throw new Error(`time "${v}" needs Motion`); s = s.slice(1); if (s.endsWith(".end")) return M.end(s.slice(0, -4)) + off; const i = s.indexOf(":"); return (i > 0 ? M.atW(s.slice(0, i), s.slice(i + 1)) : M.at(s)) + off; }
    if (!isNaN(+s)) return +s + off;
    throw new Error(`bad time "${v}"`);
  };

  // ---------------------------------------------------------------- route (grid units) → legs (world samples)
  const R = S.route || {};
  const P = L.presets[R.preset || (R.points ? "" : "commute")] || {};
  let pts = (R.points || P.points).map((p) => [p[0], p[1]]);
  if (R.mirror) pts = pts.map(([x, z]) => [-x, z]);
  const stopsIdx = (S.stops || []).map((s, i, a) => s.point ?? (P.stops && P.stops.length === a.length ? P.stops[i] : i === 0 ? 0 : i === a.length - 1 ? pts.length - 1 : Math.round((i * (pts.length - 1)) / (a.length - 1))));
  if (stopsIdx.length < 2) { stopsIdx.length = 0; stopsIdx.push(...(P.stops || [0, pts.length - 1])); }
  const STOPS = stopsIdx.map((p, i) => ({ ...(S.stops?.[i] || {}), point: p }));
  const legsIn = S.legs || [];
  const nLegs = STOPS.length - 1;
  // river: number (grid z of the centre) | false | "auto"
  let riverZg = S.river ?? R.river ?? P.river ?? "auto";
  if (typeof riverZg === "object" && riverZg) riverZg = riverZg.z ?? "auto";
  if (riverZg === "auto") {
    const zs = pts.map((p) => p[1]), z0 = Math.min(...zs), z1 = Math.max(...zs), ew = [];
    for (let i = 1; i < pts.length; i++) if (pts[i][1] === pts[i - 1][1]) ew.push(pts[i][1]);
    let best = null, bd = 1.5;
    for (let z = Math.floor(z0) + 0.5; z < z1; z += 1) { const d = Math.min(9, ...ew.map((e) => Math.abs(e - z))) - Math.abs(z - (z0 + z1) / 2) * 0.15; if (d > bd) { bd = d; best = z; } }
    riverZg = best ?? false;
  }
  const RIV = riverZg === false ? null : { zc: riverZg * CELL, amp: S.riverAmp ?? 2.2, f: 0.16, ph: 0.6 + (SEED % 5) * 0.7, hw: 1.75 };
  const riverZ = (x) => (RIV ? RIV.zc + RIV.amp * Math.sin(x * RIV.f + RIV.ph) : 1e9);
  const MODE = (k) => { const lg = legsIn[k] || {}; const name = lg.mode || S.mode || "car"; return { name, ...L.modes.car, ...(L.modes[name] || {}) }; };
  const legColor = (k) => { const lg = legsIn[k] || {}, md = MODE(k); return lg.color || S.accent || TH.modeColor?.[md.name] || md.color; };
  // boat legs snap their two stops onto the river
  for (let k = 0; k < nLegs; k++) if (MODE(k).name === "boat" && RIV) for (const si of [k, k + 1]) { const p = pts[STOPS[si].point]; p[1] = riverZ(p[0] * CELL) / CELL; }
  const wpt = (p) => new THREE.Vector2(p[0] * CELL, p[1] * CELL);
  function rounded(raw, r) {
    const out = [raw[0].clone()];
    for (let i = 1; i < raw.length - 1; i++) {
      const A = raw[i - 1], Wp = raw[i], B = raw[i + 1];
      const rr = Math.min(r, A.distanceTo(Wp) / 2.1, B.distanceTo(Wp) / 2.1);
      const c1 = Wp.clone().add(A.clone().sub(Wp).normalize().multiplyScalar(rr)), c2 = Wp.clone().add(B.clone().sub(Wp).normalize().multiplyScalar(rr));
      out.push(c1); for (let k = 1; k < 12; k++) { const t = k / 12; out.push(c1.clone().lerp(Wp, t).lerp(Wp.clone().lerp(c2, t), t)); } out.push(c2);
    }
    out.push(raw[raw.length - 1].clone());
    const res = [out[0].clone()], STEP = 0.06; let carry = 0;
    for (let i = 1; i < out.length; i++) { const a = out[i - 1], b = out[i], seg = a.distanceTo(b); let d = STEP - carry; while (d <= seg) { res.push(a.clone().lerp(b, d / seg)); d += STEP; } carry = seg - (d - STEP); }
    res.push(out[out.length - 1].clone());
    return res;
  }
  const LEGS = [];
  const PATH = [], CUM = [];
  for (let k = 0; k < nLegs; k++) {
    const md = MODE(k);
    let raw = pts.slice(STOPS[k].point, STOPS[k + 1].point + 1).map(wpt);
    if (md.name === "boat" && RIV) { const xa = raw[0].x, xb = raw[raw.length - 1].x, n = Math.max(2, Math.ceil(Math.abs(xb - xa) / 0.5)); raw = []; for (let i = 0; i <= n; i++) { const x = lerp(xa, xb, i / n); raw.push(new THREE.Vector2(x, riverZ(x))); } }
    const smp = rounded(raw, md.name === "boat" ? 0.3 : 1.6);
    const s0 = PATH.length ? CUM[CUM.length - 1] : 0;
    const cum = [0]; for (let i = 1; i < smp.length; i++) cum.push(cum[i - 1] + smp[i].distanceTo(smp[i - 1]));
    smp.forEach((p, i) => { if (PATH.length && i === 0) return; PATH.push(p); CUM.push(s0 + cum[i]); });
    if (!CUM.length) { PATH.push(smp[0]); CUM.push(0); }
    const lg = legsIn[k] || {};
    LEGS.push({ k, md, color: legColor(k), smp, cum, len: cum[cum.length - 1], s0, s1: s0 + cum[cum.length - 1], minutes: lg.minutes ?? null, km: lg.km ?? null, startSpec: lg.start, arriveSpec: lg.arrive });
  }
  const TOTLEN = CUM[CUM.length - 1];
  // leg timing: start → arrive (pin lands); defaults spread the legs over 12 %…62 % of the clip
  LEGS.forEach((g, k) => {
    const d0 = TOTAL * (0.12 + (0.5 * k) / nLegs), d1 = TOTAL * (0.12 + (0.5 * (k + 1)) / nLegs) - 0.6;
    g.t0 = T(g.startSpec, d0); g.tA = T(g.arriveSpec, Math.max(g.t0 + 2, d1)); g.t1 = g.tA - 0.15;
    if (g.t1 <= g.t0 + 0.3) g.t1 = g.t0 + 0.3;
  });
  const pathAt = (s) => {
    s = clamp(s, 0, TOTLEN); let lo = 0, hi = CUM.length - 1;
    while (hi - lo > 1) { const mid = (lo + hi) >> 1; if (CUM[mid] <= s) lo = mid; else hi = mid; }
    const f = (s - CUM[lo]) / (CUM[hi] - CUM[lo] || 1); return PATH[lo].clone().lerp(PATH[hi], f);
  };
  const STOPW = STOPS.map((st, i) => { const p = i === 0 ? PATH[0] : LEGS[i - 1].smp[LEGS[i - 1].smp.length - 1]; return { ...st, x: p.x, z: p.y, s: i === 0 ? 0 : LEGS[i - 1].s1 }; });
  const headS = (t) => { let s = 0, leg = 0; for (const g of LEGS) { if (t >= g.t0) { s = g.s0 + g.len * (g.md.ease in EASE ? EASE[g.md.ease] : EASE.quad)(clamp((t - g.t0) / (g.t1 - g.t0), 0, 1)); leg = g.k; } } return { s, leg }; };
  const arrivedStop = (t) => { let k = 0; LEGS.forEach((g) => { if (t >= g.tA - 0.3) k = g.k + 1; }); return k; };
  const headingAz = (s) => { const a = pathAt(s - 3), b = pathAt(s + 2); const dx = b.x - a.x, dz = b.y - a.y; return Math.atan2(-dx, -dz) * 180 / Math.PI; };
  const bbox = (s0, s1) => { let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (let i = 0; i < PATH.length; i += 8) { if (CUM[i] < s0 || CUM[i] > s1) continue; const p = PATH[i]; x0 = Math.min(x0, p.x); x1 = Math.max(x1, p.x); z0 = Math.min(z0, p.y); z1 = Math.max(z1, p.y); } if (x0 > x1) { const p = pathAt(s0); x0 = x1 = p.x; z0 = z1 = p.y; } return { cx: (x0 + x1) / 2, cz: (z0 + z1) / 2, w: x1 - x0, h: z1 - z0 }; };
  const fit = (bb) => Math.max(44, Math.max(bb.w * 3.0, bb.h * 1.75) + 16);
  const BB = bbox(0, TOTLEN);

  // ---------------------------------------------------------------- three.js scene
  const canvas = document.getElementById("gl");
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true });
  renderer.setSize(W, H, false); renderer.setPixelRatio(1);
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(TH.bg);
  scene.fog = new THREE.Fog(TH.bg, 90, 160);
  const camera = new THREE.PerspectiveCamera(30, W / H, 0.5, 600);
  scene.add(new THREE.HemisphereLight(TH.hemi[0], TH.hemi[1], TH.hemi[2]));
  const sun = new THREE.DirectionalLight(TH.sun[0], TH.sun[1]);
  sun.castShadow = TH.shadow > 0; sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -40, right: 40, top: 40, bottom: -40, near: 1, far: 220 });
  sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.02; sun.shadow.radius = 3; sun.shadow.intensity = TH.shadow;
  scene.add(sun, sun.target);
  const std = (color, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness: 1, ...extra });
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(1200, 1200), std(TH.ground));
  ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);

  // city extent (grid) around the route
  const gx = pts.map((p) => p[0]), gz = pts.map((p) => p[1]);
  const C = S.city || {};
  const dens = clamp(C.density ?? 0.55, 0, 1), parkP = clamp(C.parks ?? 0.06, 0, 0.5);
  let mx = C.margin ?? 7;
  let KX = [Math.floor(Math.min(...gx)) - mx, Math.ceil(Math.max(...gx)) + mx], KZ = [Math.floor(Math.min(...gz)) - mx - 1, Math.ceil(Math.max(...gz)) + mx];
  while ((KX[1] - KX[0]) * (KZ[1] - KZ[0]) > 1500 && mx > 3) { mx--; KX = [KX[0] + 1, KX[1] - 1]; KZ = [KZ[0] + 1, KZ[1] - 1]; }
  const rnd = mulberry(SEED * 7919 + 17);
  const ribbonAlong = (fx, hw, y, color, x0, x1) => {
    const pos = [], idx = [], n = 260;
    for (let i = 0; i <= n; i++) { const x = x0 + ((x1 - x0) * i) / n, z = fx(x), dz = (fx(x + 0.01) - fx(x - 0.01)) / 0.02, len = Math.hypot(1, dz), nx = -dz / len, nz = 1 / len; pos.push(x + nx * hw, y, z + nz * hw, x - nx * hw, y, z - nz * hw); if (i) { const a = (i - 1) * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
    const m = new THREE.Mesh(g, std(color, { roughness: 0.9, side: THREE.DoubleSide })); m.receiveShadow = true; scene.add(m); return m;
  };
  if (RIV) {
    const X0 = KX[0] * CELL - 60, X1 = KX[1] * CELL + 60;
    ribbonAlong(riverZ, RIV.hw + 0.55, 0.012, TH.bank, X0, X1);
    ribbonAlong(riverZ, RIV.hw, 0.02, TH.water, X0, X1);
    const bm = std(TH.bridge);
    for (let k = KX[0]; k <= KX[1]; k++) { const x = k * CELL, b = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.12, RIV.hw * 2 + 1.6), bm); b.position.set(x, 0.06, riverZ(x)); b.receiveShadow = b.castShadow = true; scene.add(b); }
  }
  // highway band under the route + greyed branches not taken
  const roadCol = new THREE.Color(TH.pad).lerp(new THREE.Color(TH.ink), 0.1);
  const forced = new Set((C.parksAt || []).map((p) => `${p[0]},${p[1]}`));
  const lots = [], trees = [];
  for (let i = KX[0]; i < KX[1]; i++) for (let j = KZ[0]; j < KZ[1]; j++) {
    const cx = i * CELL + CELL / 2, cz = j * CELL + CELL / 2;
    if (RIV && Math.abs(cz - riverZ(cx)) < RIV.hw + 2.3) continue;
    const park = forced.has(`${i},${j}`) || rnd() < parkP;
    const pad = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.04, 3.2), std(park ? TH.park : TH.pad)); pad.position.set(cx, 0.02, cz); pad.receiveShadow = true; scene.add(pad);
    if (park) { const nT = 5 + Math.floor(rnd() * 5); for (let t = 0; t < nT; t++) trees.push([cx + (rnd() - 0.5) * 2.2, cz + (rnd() - 0.5) * 2.2, 0.32 + rnd() * 0.22]); continue; }
    const r = rnd(), s = 3 - 0.36; let parts;
    if (r < 0.34 - 0.2 * dens) parts = [[0, 0, s, s]];
    else if (r < 0.66 - 0.15 * dens) parts = rnd() < 0.5 ? [[-s / 4 - 0.06, 0, s / 2 - 0.12, s], [s / 4 + 0.06, 0, s / 2 - 0.12, s]] : [[0, -s / 4 - 0.06, s, s / 2 - 0.12], [0, s / 4 + 0.06, s, s / 2 - 0.12]];
    else { const q = s / 2 - 0.12; parts = [[-s / 4 - 0.06, -s / 4 - 0.06, q, q], [s / 4 + 0.06, -s / 4 - 0.06, q, q], [-s / 4 - 0.06, s / 4 + 0.06, q, q], [s / 4 + 0.06, s / 4 + 0.06, q, q]]; }
    for (const [dx, dz, w, d] of parts) { const tall = rnd() < 0.03 + 0.08 * dens; const h = (tall ? 1.9 + rnd() * 1.4 : 0.42 + rnd()) * (0.75 + 0.5 * dens); lots.push([cx + dx, cz + dz, w, d, h, rnd()]); }
  }
  // facades: per-theme shader patch (night windows / blueprint edges), all procedural from world position → no textures, deterministic
  const bMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.92 });
  if (TH.windows || TH.edges) {
    bMat.onBeforeCompile = (sh) => {
      sh.uniforms.uWin = { value: new THREE.Color(TH.windows?.color || "#000") }; sh.uniforms.uWin2 = { value: new THREE.Color(TH.windows?.color2 || TH.windows?.color || "#000") };
      sh.uniforms.uWinP = { value: TH.windows?.p ?? 0 }; sh.uniforms.uWinI = { value: TH.windows?.power ?? 0 };
      sh.uniforms.uEdge = { value: new THREE.Color(TH.edges?.color || "#fff") }; sh.uniforms.uEdgeW = { value: TH.edges?.w ?? 0 };
      sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vWP; varying vec3 vLP; varying vec3 vLN; varying vec3 vSC;")
        .replace("#include <begin_vertex>", `#include <begin_vertex>
          mat4 rtIM = mat4(1.0);
          #ifdef USE_INSTANCING
          rtIM = instanceMatrix;
          #endif
          vWP = (modelMatrix * rtIM * vec4(transformed, 1.0)).xyz; vLP = position; vLN = normal; vSC = vec3(length(rtIM[0].xyz), length(rtIM[1].xyz), length(rtIM[2].xyz));`);
      sh.fragmentShader = sh.fragmentShader.replace("#include <common>", `#include <common>
          varying vec3 vWP; varying vec3 vLP; varying vec3 vLN; varying vec3 vSC;
          uniform vec3 uWin; uniform vec3 uWin2; uniform float uWinP; uniform float uWinI; uniform vec3 uEdge; uniform float uEdgeW;
          float rtH(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }`)
        .replace("#include <color_fragment>", `#include <color_fragment>
          if (uEdgeW > 0.0) {
            vec3 dd = vec3((0.5 - abs(vLP.x)) * vSC.x, (0.5 - abs(vLP.y - 0.5)) * vSC.y, (0.5 - abs(vLP.z)) * vSC.z);
            float ed = abs(vLN.y) > 0.5 ? min(dd.x, dd.z) : (abs(vLN.x) > 0.5 ? min(dd.y, dd.z) : min(dd.x, dd.y));
            diffuseColor.rgb = mix(diffuseColor.rgb, uEdge, 1.0 - smoothstep(uEdgeW * 0.6, uEdgeW, ed));
          }`)
        .replace("#include <emissivemap_fragment>", `#include <emissivemap_fragment>
          if (uWinP > 0.0 && abs(vLN.y) < 0.5) {
            float side = abs(vLN.x) > 0.5 ? 1.0 : 0.0;
            float u = mix(vWP.x, vWP.z, side), other = floor(mix(vWP.z, vWP.x, side) * 10.0 + 0.5);
            vec2 cell = floor(vec2(u / 0.34, vWP.y / 0.3));
            vec2 f = fract(vec2(u / 0.34, vWP.y / 0.3));
            float inW = step(0.22, f.x) * step(f.x, 0.78) * step(0.28, f.y) * step(f.y, 0.78);
            float hy = vLP.y * vSC.y;
            inW *= step(0.12, hy) * step(hy, vSC.y - 0.1);
            float h = rtH(cell + vec2(other * 0.37, other * 1.13));
            float lit = step(1.0 - uWinP, h);
            totalEmissiveRadiance += mix(uWin, uWin2, step(0.82, rtH(cell.yx + other))) * lit * inW * uWinI * (0.55 + 0.6 * rtH(cell * 1.7));
          }`);
    };
  }
  const boxGeo = new THREE.BoxGeometry(1, 1, 1); boxGeo.translate(0, 0.5, 0);
  const bInst = new THREE.InstancedMesh(boxGeo, bMat, Math.max(1, lots.length));
  const m4 = new THREE.Matrix4(), col = new THREE.Color();
  const pal = TH.bldg.map((c) => new THREE.Color(c));
  lots.forEach(([x, z, w, d, h, r], i) => { m4.makeScale(w, h, d); m4.setPosition(x, 0, z); bInst.setMatrixAt(i, m4); col.copy(pal[Math.floor(r * pal.length) % pal.length]); const g = 1 - (TH.bldgJitter || 0) * ((r * 7.31) % 1); bInst.setColorAt(i, col.multiplyScalar(g)); });
  bInst.castShadow = true; bInst.receiveShadow = true; scene.add(bInst);
  const tInst = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 2), std(0xffffff, { roughness: 0.85 }), Math.max(1, trees.length));
  trees.forEach(([x, z, r], i) => { m4.makeScale(r, r * 0.92, r); m4.setPosition(x, r * 0.9, z); tInst.setMatrixAt(i, m4); tInst.setColorAt(i, col.set(TH.trees[i % 2])); });
  tInst.castShadow = true; tInst.receiveShadow = true; scene.add(tInst);
  if (TH.grid) { const n = Math.round((Math.max(KX[1] - KX[0], KZ[1] - KZ[0]) + 30) * CELL); const g = new THREE.GridHelper(n, n / ((TH.grid.step || 1) * 2), TH.grid.color, TH.grid.color); g.material.transparent = true; g.material.opacity = 0.35; g.position.set(BB.cx, 0.05, BB.cz); scene.add(g); }
  // intro: buildings rise from the start outward (0 → ~1.5 s) so the first frames already move
  const INTRO = S.intro ?? "rise", startW = STOPW[0];
  const delay = lots.map(([x, z]) => 0.05 + Math.min(1, Math.hypot(x - startW.x, z - startW.z) / 60) * 0.85);
  let introDone = false;
  const applyIntro = (t) => {
    if (INTRO !== "rise") return;
    if (t > 1.6 && introDone) return;
    lots.forEach(([x, z, w, d, h], i) => { const u = clamp((t - delay[i]) / 0.55, 0, 1), k = u === 1 ? 1 : 1 + 2.2 * Math.pow(u - 1, 3) + 1.2 * Math.pow(u - 1, 2); m4.makeScale(w, Math.max(0.001, h * k), d); m4.setPosition(x, 0, z); bInst.setMatrixAt(i, m4); });
    bInst.instanceMatrix.needsUpdate = true; introDone = t > 1.6;
  };

  // ---------------------------------------------------------------- route meshes
  function ribbon(smp, hw, y, color, order, dash = null, extra = {}) {
    const N = smp.length, pos = [], idx = [], at = new Int32Array(N); let d = 0;
    for (let i = 0; i < N; i++) {
      const a = smp[Math.max(0, i - 1)], b = smp[Math.min(N - 1, i + 1)], t = b.clone().sub(a).normalize();
      pos.push(smp[i].x - t.y * hw, y, smp[i].y + t.x * hw, smp[i].x + t.y * hw, y, smp[i].y - t.x * hw);
      if (i) { d += smp[i].distanceTo(smp[i - 1]); if (!dash || (d % dash[0]) < dash[0] * dash[1]) { const k = (i - 1) * 2; idx.push(k, k + 2, k + 1, k + 1, k + 2, k + 3); } }
      at[i] = idx.length;
    }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx);
    const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color, polygonOffset: true, polygonOffsetFactor: -order, polygonOffsetUnits: -order * 4, ...extra }));
    m.renderOrder = order; scene.add(m); return { m, at };
  }
  function dots(smp, r, y, color, order, gap = 0.55) {
    const list = []; let d = 0, next = 0;
    for (let i = 0; i < smp.length; i++) { if (i) d += smp[i].distanceTo(smp[i - 1]); if (d >= next) { list.push([smp[i], i]); next += gap; } }
    const im = new THREE.InstancedMesh(new THREE.CircleGeometry(r, 20).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color, polygonOffset: true, polygonOffsetFactor: -order, polygonOffsetUnits: -order * 4 }), list.length);
    list.forEach(([p], i) => { m4.makeTranslation(p.x, y, p.y); im.setMatrixAt(i, m4); }); im.renderOrder = order; im.frustumCulled = false; scene.add(im);   // count changes per frame → a bounding sphere computed at count 0 would cull it forever
    return { m: im, idx: list.map((x) => x[1]) };
  }
  const isWide = R.wide ?? P.wide;
  if (isWide) ribbon(PATH, 1.0, 0.09, roadCol, 1);
  const BRANCH = (R.branches ?? P.branches ?? []).map((b, i) => { const smp = rounded(b.points.map(wpt), 1.4); const rb = ribbon(smp, 0.26, 0.15, new THREE.Color(TH.sub).getStyle(), 2, [0.7, 0.55], { transparent: true, opacity: 0 }); return { ...b, smp, rb, t: T(b.at, LEGS[0].t0 + 0.5) }; });
  LEGS.forEach((g) => {
    const hw = g.md.width, c = new THREE.Color(g.color), smp = g.smp;
    g.parts = [];
    if (TH.glow && g.md.line !== "dots") g.parts.push({ r: ribbon(smp, hw * 1.9, 0.155, g.color, 2, null, { transparent: true, opacity: TH.glow, blending: THREE.AdditiveBlending, depthWrite: false }) });
    if (g.md.line === "dots") { g.parts.push({ d: dots(smp, hw * 1.25, 0.16, TH.lineEdge, 2) }); g.parts.push({ d: dots(smp, hw * 0.85, 0.17, g.color, 3) }); }
    else if (g.md.line === "dash") { g.parts.push({ r: ribbon(smp, hw + 0.14, 0.16, TH.lineEdge, 2, [0.9, 0.62]) }); g.parts.push({ r: ribbon(smp, hw, 0.17, g.color, 3, [0.9, 0.62]) }); }
    else if (g.md.line === "rail") { g.parts.push({ r: ribbon(smp, hw * 1.55, 0.16, c.clone().lerp(new THREE.Color(TH.ink), 0.35).getStyle(), 2, [0.42, 0.34]) }); g.parts.push({ r: ribbon(smp, hw * 0.62, 0.17, g.color, 3) }); }
    else { g.parts.push({ r: ribbon(smp, hw + 0.16, 0.16, TH.lineEdge, 2) }); g.parts.push({ r: ribbon(smp, hw, 0.17, g.color, 3) }); }
  });
  const disc = (r, color, y, order, opacity = 1) => { const m = new THREE.Mesh(new THREE.CircleGeometry(r, 48), new THREE.MeshBasicMaterial({ color, transparent: true, opacity })); m.rotation.x = -Math.PI / 2; m.position.y = y; m.renderOrder = order; scene.add(m); return m; };
  const st0 = disc(0.62, LEGS[0].color, 0.19, 4), st1 = disc(0.36, TH.lineEdge, 0.2, 5);
  st0.position.x = st1.position.x = startW.x; st0.position.z = st1.position.z = startW.z;
  const headPulse = disc(1, LEGS[0].color, 0.185, 4), headOuter = disc(0.72, TH.lineEdge, 0.2, 6), headInner = disc(0.5, LEGS[0].color, 0.21, 7);
  // travel-mode markers (simple flat-shaded toys)
  const mk = (geo, color, y = 0) => { const m = new THREE.Mesh(geo, std(color, { roughness: 0.6 })); m.position.y = y; m.castShadow = true; return m; };
  const MARK = {};
  const markerFor = (g) => {
    const key = g.md.marker + g.color; if (MARK[key]) return MARK[key];
    const grp = new THREE.Group(), c = g.color, w = "#ffffff";
    if (g.md.marker === "walker") { grp.add(mk(new THREE.ConeGeometry(0.32, 0.8, 20), c, 0.62), mk(new THREE.SphereGeometry(0.24, 20, 14), c, 1.18)); }
    else if (g.md.marker === "bike") { const wh = new THREE.TorusGeometry(0.26, 0.06, 8, 20); const a = mk(wh, c, 0.5), b = mk(wh, c, 0.5); a.position.z = 0.42; b.position.z = -0.42; a.rotation.y = b.rotation.y = Math.PI / 2; grp.add(a, b, mk(new THREE.BoxGeometry(0.1, 0.1, 0.9), c, 0.72), mk(new THREE.SphereGeometry(0.2, 16, 12), c, 1.15)); }
    else if (g.md.marker === "train") { for (let i = 0; i < 3; i++) { const car = new THREE.Group(); car.add(mk(new THREE.BoxGeometry(0.78, 0.55, 1.45), c, 0.48), mk(new THREE.BoxGeometry(0.8, 0.12, 1.47), w, 0.62)); car.userData.off = i * 1.6; grp.add(car); } }
    else if (g.md.marker === "boat") { const hull = mk(new THREE.BoxGeometry(0.9, 0.32, 1.6), w, 0.22); grp.add(hull, mk(new THREE.BoxGeometry(0.6, 0.34, 0.7), c, 0.55), mk(new THREE.ConeGeometry(0.45, 0.5, 4).rotateX(-Math.PI / 2).rotateZ(Math.PI / 4), w, 0.22)); grp.children[2].position.z = -1.0; }
    else { grp.add(mk(new THREE.BoxGeometry(0.78, 0.36, 1.25), c, 0.4), mk(new THREE.BoxGeometry(0.62, 0.3, 0.66), w, 0.72)); }
    grp.visible = false; scene.add(grp); MARK[key] = grp; return grp;
  };
  LEGS.forEach((g) => { g.marker = markerFor(g); });
  // pins: one per stop after the start
  const pins = STOPW.slice(1).map((st) => {
    const pin = new THREE.Group(), pm = std(st.pinColor || TH.pin, { roughness: 0.45, emissive: st.pinColor || TH.pin, emissiveIntensity: TH.pinGlow || 0 });
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.85, 40, 28), pm); head.position.y = 2.25; head.castShadow = true;
    const tipG = new THREE.ConeGeometry(0.6, 1.7, 40); tipG.rotateX(Math.PI); const tip = new THREE.Mesh(tipG, pm); tip.position.y = 1.08; tip.castShadow = true;
    const dot = new THREE.Mesh(new THREE.SphereGeometry(0.34, 24, 16), std(0xffffff, { roughness: 0.5 })); dot.position.y = 2.3;
    pin.add(head, tip, dot); pin.position.set(st.x, 0, st.z); pin.visible = false; scene.add(pin);
    const sh = disc(0.9, 0x000000, 0.19, 4, 0); sh.position.set(st.x, 0.19, st.z);
    return { pin, sh };
  });

  // ---------------------------------------------------------------- DOM overlays
  const ui = document.getElementById("rtui");
  const el = (cls, html = "") => { const d = document.createElement("div"); d.className = cls; d.innerHTML = html; ui.appendChild(d); return d; };
  const fmtMin = (m) => { m = Math.max(0, Math.round(m)); return m >= 60 ? `${Math.floor(m / 60)} ${UI.hr}${m % 60 ? ` ${m % 60} ${UI.min}` : ""}` : `${m} ${UI.min}`; };
  const fmtKm = (k) => (k < 1 ? `${Math.max(10, Math.round((k * 1000) / 10) * 10)} ${UI.m}` : `${(Math.round(k * 10) / 10).toString()} ${UI.km}`);
  const legInfo = (g) => [g.minutes != null ? fmtMin(g.minutes) : null, g.km != null ? fmtKm(g.km) : null].filter(Boolean).join(" · ");
  // labels (decorative place names; positions are NOT real geography)
  const LBL = (S.labels || []).map((l) => { const at = l.at || [0, 0]; return { x: at[0] * CELL, z: at[1] * CELL, e: el("rt-lbl", esc(l.text)) }; });
  // ETA card
  const ETA = S.eta === false ? null : { ...(S.eta || {}) };
  let etaEl, etaIc, etaN, etaD, etaX;
  if (ETA) {
    etaEl = el("rt-eta", `<div class="ic"></div><div><b></b><span></span><em></em></div>`);
    [etaIc, etaN, etaD, etaX] = ["div.ic", "b", "span", "em"].map((q) => etaEl.querySelector(q));
    if (ETA.twist) etaX.textContent = ETA.twist.text || "";
    ETA.t0 = T(ETA.from, 0.25); ETA.t1 = T(ETA.until, TOTAL + 1); ETA.tw = ETA.twist ? T(ETA.twist.at, TOTAL + 1) : TOTAL + 1;
  }
  let etaLeg = -1;
  // stop cards (start card + one per arrival = the card per leg)
  const STOPC = STOPW.map((st, i) => {
    const g = i ? LEGS[i - 1] : null;
    const info = i ? legInfo(g) : st.sub || "";
    const e = el("rt-stop", `<div class="ti" style="background:${i ? (st.pinColor || TH.pin) : LEGS[0].color}">${icon(st.icon || (i ? "map-pin" : "house"), 30)}</div><div><b>${esc(st.name || "")}</b>${info ? `<span>${i ? `<i style="color:${g.color}">${icon(g.md.icon, 26)}</i>` : ""}${esc(i && st.sub ? st.sub + " · " + info : info)}</span>` : ""}</div>`);
    const t0 = i ? LEGS[i - 1].tA + 0.45 : T(st.show, 0.35);
    const next = LEGS[i];
    const t1 = T(st.hide, next ? next.t0 + (i ? 1.0 : 1.4) : TOTAL + 1);
    return { e, t0, t1, i, small: !!st.small };
  });
  // landmark callouts + centre cards
  const CARDS = (S.cards || []).map((c, ci) => {
    const t0 = T(c.at, 0);
    const sec = shotsT.find((s) => t0 >= s.t0 - 0.01 && t0 < s.t1) || shotsT[shotsT.length - 1];
    const t1 = T(c.until, c.type === "landmark" ? t0 + 3.2 : Math.max(t0 + 2.5, sec.t1));
    const o = { ...c, t0, t1 };
    const ti = (n, bg) => `<div class="ti" style="background:${bg || "var(--pin)"}">${icon(n || "map-pin", 30)}</div>`;
    if (c.type === "landmark") {
      let x, z; if (c.stop != null) { x = STOPW[c.stop].x; z = STOPW[c.stop].z; } else if (c.at3) { x = c.at3[0] * CELL; z = c.at3[1] * CELL; }
      else { const s = clamp(c.near ?? 0.5, 0, 1) * TOTLEN, p = pathAt(s), q = pathAt(s + 0.5), dx = q.x - p.x, dz = q.y - p.y, n = Math.hypot(dx, dz) || 1, side = (c.side ?? 1) * 2.0; x = p.x + (-dz / n) * side; z = p.y + (dx / n) * side; }
      o.x = x; o.z = z; o.ring = disc(1, c.color || TH.pin, 0.18, 4, 0); o.ring.position.set(x, 0.18, z);
      o.e = el("rt-lm", `<div class="box">${ti(c.icon, c.color)}<div><b>${esc(c.title)}</b>${c.sub ? `<span>${esc(c.sub)}</span>` : ""}</div></div><i class="stem"></i>`);
      return o;
    }
    o.slot = L.slots[c.slot || ({ hook: "top", note: "top" }[c.type] || "mid")] ?? L.slots.mid;
    if (c.type === "minimap") { o.e = el("rt-mini", `<span>${esc(c.title || UI.overview)}</span>`); return o; }
    let inner = "";
    if (c.type === "hook") inner = `${c.icon ? ti(c.icon, c.color || LEGS[0].color) : ""}<div><b class="big">${esc(c.title)}</b>${c.sub ? `<span>${esc(c.sub)}</span>` : ""}</div>`;
    else if (c.type === "note") inner = `${ti(c.icon || "flag", c.color)}<div><b>${esc(c.title)}</b></div>`;
    else if (c.type === "question") inner = `${ti(c.icon || "message-circle-question", c.color || LEGS[0].color)}<div><b class="big">${esc(c.title)}</b>${c.sub ? `<span>${esc(c.sub)}</span>` : ""}</div>`;
    else if (c.type === "stat") { o.num = typeof c.value === "number" ? c.value : parseFloat(String(c.value).replace(/,/g, "")); o.dec = String(c.value).includes(".") ? String(c.value).split(".")[1].length : 0; inner = `${ti(c.icon || "gauge", c.color || LEGS[0].color)}<div><span>${esc(c.label || "")}</span><b class="huge"><em class="num">${esc(c.value)}</em> <small>${esc(c.unit || "")}</small></b>${c.sub ? `<span>${esc(c.sub)}</span>` : ""}</div>`; }
    else if (c.type === "compare" || c.type === "list") {
      let rows = c.rows;
      if (rows === "legs" || (!rows && c.type === "list")) { rows = LEGS.map((g) => ({ icon: g.md.icon, label: `${STOPW[g.k].name || ""} → ${STOPW[g.k + 1].name || ""}`, value: legInfo(g), color: g.color })); const tm = LEGS.reduce((a, g) => a + (g.minutes || 0), 0); if (LEGS.length > 1 && tm) rows.push({ icon: "clock", label: c.totalLabel || "รวม", value: fmtMin(tm), bold: true }); }
      o.rows = rows || [];
      inner = `<div class="rows">${c.title ? `<b class="ttl">${esc(c.title)}</b>` : ""}${o.rows.map((r, i) => `<div class="row${r.bold ? " bold" : ""} tone-${r.tone || "n"}" data-i="${i}"><i class="ri" style="color:${r.color || (r.tone === "bad" ? "var(--bad)" : r.tone === "ok" ? "var(--good)" : "var(--ink)")}">${icon(r.icon || "circle-check", 34)}</i><span class="rl">${esc(r.label)}</span><span class="rv">${esc(r.value ?? "")}</span>${r.bar != null ? `<i class="bar"><i style="background:${r.color || (r.tone === "bad" ? "var(--bad)" : r.tone === "ok" ? "var(--good)" : LEGS[0].color)}"></i></i>` : ""}</div>`).join("")}</div>`;
      o.strike = c.strike ? { row: c.strike.row ?? 0, t: T(c.strike.at, t0 + 1.2) } : null;
    }
    o.e = el(`rt-card rt-${c.type}`, inner);
    return o;
  });
  const whipEl = el("rt-whip", "<i></i><i></i><i></i><i></i><i></i>");

  // ---------------------------------------------------------------- camera plan: shots → segments (sub-cuts keep a new picture every ≤ maxShot s)
  const REC = L.recipes[S.recipe || "commute"] || L.recipes.commute;
  const rc = mulberry(SEED * 131 + 7), SIGN = S.camera?.side ?? (rc() < 0.5 ? 1 : -1);
  const A0 = S.camera?.az ?? 28 * SIGN + (rc() - 0.5) * 8;
  const ZOOM = S.camera?.zoom ?? 1, MAXS = S.maxShot ?? 4.6;
  const SEG = [];
  const lastCam = REC.cams[REC.cams.length - 1];
  shotsT.forEach((sh, i) => {
    const sd = (S.shots || []).find((x) => x.id === sh.id) || {};
    const n = REC.cams.length;
    const cam = sd.cam || (i === shotsT.length - 1 && i > 0 ? lastCam : i < n - 1 ? REC.cams[i] : REC.cams[1 + ((i - 1) % (n - 2))]);
    const trans = i === 0 ? "cut" : sd.in || REC.trans[i % REC.trans.length];
    const cuts = [sh.t0];
    if (sd.split !== false && ["follow", "chase", "top", "low", "establish", "tilt", "orbit"].includes(cam)) LEGS.forEach((g) => { const c = g.tA + 0.9; if (c > sh.t0 + 1.4 && c < sh.t1 - 1.6) cuts.push(c); });
    cuts.push(sh.t1);
    const parts = [];
    for (let k = 0; k < cuts.length - 1; k++) {
      const a = cuts[k], b = cuts[k + 1], afterArr = k > 0;
      const nn = sd.split === false ? 1 : Math.max(1, Math.ceil((b - a) / MAXS));
      for (let j = 0; j < nn; j++) parts.push({ t0: a + ((b - a) * j) / nn, t1: a + ((b - a) * (j + 1)) / nn, cam: afterArr && j === 0 ? "pin" : cam, vary: parts.length });
    }
    parts.forEach((p, k) => SEG.push({ ...p, sd, trans: k === 0 ? trans : "cut", shot: sh.id }));
  });
  const tgtOf = (spec, t) => {
    if (Array.isArray(spec)) return { x: spec[0] * CELL, z: spec[1] * CELL };
    if (typeof spec === "string" && spec.startsWith("stop:")) { const s = STOPW[+spec.slice(5)] || STOPW[0]; return { x: s.x, z: s.z }; }
    if (spec === "start") return { x: STOPW[0].x, z: STOPW[0].z };
    if (spec === "end") { const s = STOPW[STOPW.length - 1]; return { x: s.x, z: s.z }; }
    if (spec === "route") return { x: BB.cx, z: BB.cz };
    const p = pathAt(headS(t).s); return { x: p.x, z: p.y };
  };
  function pose(seg, t) {
    const u = clamp((t - seg.t0) / (seg.t1 - seg.t0), 0, 1), sd = seg.sd || {}, hs = headS(t), g = LEGS[hs.leg];
    const D = (g.md.dist / ZOOM) / (sd.zoom || 1);
    const v = seg.vary % 3, vAz = v === 1 ? -34 * SIGN : v === 2 ? 30 * SIGN : 0, vD = v === 1 ? 0.8 : v === 2 ? 1.15 : 1, vP = v === 1 ? 7 : v === 2 ? -5 : 0;
    const a0 = (sd.az ?? A0) + vAz;
    let tg = tgtOf(sd.target, t), dist = D * vD, pol = 34 + vP, az = a0, ty = 0;
    const hp = pathAt(hs.s), lag = pathAt(hs.s - 0.9);
    switch (seg.cam) {
      case "establish": { const s0 = STOPW[0]; tg = sd.target ? tg : { x: lerp(s0.x, lag.x, 0.5), z: lerp(s0.z, lag.y, 0.5) - 3 }; dist = lerp(D * 1.5, D * 1.08, io3(u)) * vD; pol = lerp(22, 33, u) + vP; az = a0 + 10 - 10 * u; break; }
      case "follow": if (!sd.target) tg = { x: lag.x, z: lag.y - 3 }; pol = 33 + 3 * u + vP; az = a0 - 10 * u; break;
      case "chase": tg = sd.target ? tg : { x: hp.x, z: hp.y }; az = headingAz(hs.s) + 18 * SIGN + vAz * 0.5; dist = D * 0.78 * vD; pol = 42 + vP; break;
      case "top": tg = sd.target ? tg : { x: hp.x, z: hp.y }; pol = 4; dist = D * 1.2 * vD; az = (sd.az ?? 0) + 8 * u * SIGN + vAz * 0.3; break;
      case "tilt": pol = lerp(4, 36, io3(u)); dist = lerp(D * 1.5, D * 0.95, io3(u)) * vD; az = a0 - 6 * u; if (!sd.target) tg = { x: lag.x, z: lag.y - 2 }; break;
      case "orbit": pol = 38 + vP; dist = D * 0.72 * vD; az = a0 - 30 + (sd.spin ?? 70) * u * SIGN; break;
      case "low": tg = sd.target ? tg : { x: hp.x, z: hp.y }; ty = 0.6; pol = 70; dist = D * 0.36 * vD; az = a0 + 10 + 18 * u * SIGN; break;
      case "pin": { const k = arrivedStop(t), st = STOPW[sd.target != null ? 0 : k]; if (!sd.target) tg = { x: st.x, z: st.z }; ty = 1.4; pol = lerp(42, 35, u) + vP * 0.5; dist = lerp(D * 0.74, D * 0.62, u) * vD; az = a0 - 20 + (sd.spin ?? 36) * u * SIGN; break; }
      case "overview": { const bb = sd.target ? null : BB; if (bb) tg = { x: bb.cx, z: bb.cz - 2 }; dist = (fit(BB) / (sd.zoom || 1)) * (v === 1 ? 0.85 : 1); pol = lerp(24, 27, u) + vP * 0.5; az = a0 * 0.6 - 6 * u * SIGN + vAz * 0.4; break; }
      case "crane": { const k = arrivedStop(t), st = STOPW[k]; if (!sd.target) tg = { x: lerp(st.x, BB.cx, 0.45 * io3(u)), z: lerp(st.z, BB.cz, 0.45 * io3(u)) }; pol = lerp(70, 27, io3(u)); dist = lerp(D * 0.42, fit(BB) * 1.02, io3(u)); az = a0 + 20 - 22 * u * SIGN; break; }
    }
    if (sd.pol != null) pol = sd.pol; if (sd.dist != null) dist = sd.dist;
    return { x: tg.x, z: tg.z, y: ty, dist, pol, az };
  }
  const mixPose = (a, b, w) => { let d = ((b.az - a.az + 540) % 360) - 180; return { x: lerp(a.x, b.x, w), z: lerp(a.z, b.z, w), y: lerp(a.y, b.y, w), dist: lerp(a.dist, b.dist, w), pol: lerp(a.pol, b.pol, w), az: a.az + d * w }; };
  function camAt(t) {
    let i = SEG.findIndex((s) => t < s.t1); if (i < 0) i = SEG.length - 1;
    const sg = SEG[i]; let p = pose(sg, t), whip = 0;
    if (i > 0 && sg.trans !== "cut") {
      const dur = sg.trans === "whip" ? 0.42 : 0.8, w = sg.trans === "whip" ? io3(clamp((t - sg.t0) / dur, 0, 1)) : sm(sg.t0, sg.t0 + dur, t);
      if (w < 1) { p = mixPose(pose(SEG[i - 1], t), p, w); if (sg.trans === "whip") whip = Math.sin(Math.PI * w); }
    }
    return { p, whip };
  }

  // ---------------------------------------------------------------- per-frame render
  const v3 = new THREE.Vector3();
  const project = (x, y, z) => { v3.set(x, y, z).project(camera); return [((v3.x + 1) / 2) * W, ((1 - v3.y) / 2) * H, v3.z]; };
  const place = (e, x, y, a, dy = 0) => { e.style.opacity = a.toFixed(3); e.style.transform = `translate(${x.toFixed(1)}px,${(y + dy).toFixed(1)}px)`; };
  const win = (t, a, b, fi = 0.3, fo = 0.25) => sm(a, a + fi, t) * (1 - sm(b - fo, b, t));
  const mini = new THREE.OrthographicCamera(-1, 1, 1, -1, 1, 400);
  let lastShadowE = 0;
  function update(t) {
    applyIntro(t);
    const hs = headS(t), g = LEGS[hs.leg], hp = pathAt(hs.s), tan = pathAt(hs.s + 0.4).sub(pathAt(hs.s - 0.4));
    // lines
    LEGS.forEach((L2) => {
      const f = clamp((hs.s - L2.s0) / (L2.len || 1), 0, 1), k = Math.floor(f * (L2.smp.length - 1));
      for (const p of L2.parts) { if (p.r) p.r.m.geometry.setDrawRange(0, p.r.at[k] ?? 0); if (p.d) { let n = 0; while (n < p.d.idx.length && p.d.idx[n] <= k) n++; p.d.m.count = t >= L2.t0 ? n : 0; } }
      L2.marker.visible = false;
    });
    const moving = t >= g.t0 - 0.1 && t <= g.tA + 0.6, inLeg = t >= g.t0 && t < g.t1;
    [headOuter, headInner, headPulse].forEach((m) => { m.position.x = hp.x; m.position.z = hp.y; });
    headInner.material.color.set(g.color); headPulse.material.color.set(g.color);
    const ph = (t * 1.6) % 1; headPulse.scale.setScalar(0.8 + ph * 0.9); headPulse.material.opacity = 0.35 * (1 - ph);
    const mkV = moving && (S.markers ?? true) && hs.s > 0.2;
    if (mkV) {
      const m = g.marker, ang = Math.atan2(tan.x, tan.y); m.visible = true; m.position.set(hp.x, g.md.marker === "boat" ? -0.02 : 0.18, hp.y); m.rotation.y = ang;
      if (g.md.marker === "train") m.children.forEach((car) => { const q = pathAt(hs.s - car.userData.off), q2 = pathAt(hs.s - car.userData.off + 0.4).sub(pathAt(hs.s - car.userData.off - 0.4)); car.position.set(q.x - hp.x, 0, q.y - hp.y); car.rotation.y = Math.atan2(q2.x, q2.y) - ang; car.position.applyAxisAngle(new THREE.Vector3(0, 1, 0), -ang); });
      if (g.md.marker === "walker" || g.md.marker === "bike") m.position.y = 0.18 + (inLeg ? Math.abs(Math.sin(t * 9)) * 0.12 : 0);
    }
    // pins
    pins.forEach((p, i) => {
      const pt = t - (LEGS[i].tA - 0.28); let py = 9;
      if (pt > 0) { if (pt < 0.28) py = 9 * (1 - Math.pow(pt / 0.28, 2)); else if (pt < 0.5) py = 1.1 * Math.sin((Math.PI * (pt - 0.28)) / 0.22); else py = 0; }
      p.pin.visible = pt > 0; p.pin.position.y = py;
      const sq = pt > 0.28 && pt < 0.4 ? 1 - 0.18 * Math.sin((Math.PI * (pt - 0.28)) / 0.12) : 1; p.pin.scale.set(1 / Math.sqrt(sq), sq, 1 / Math.sqrt(sq));
      p.sh.material.opacity = pt > 0 ? 0.16 * (1 - clamp(py / 9, 0, 1) * 0.8) : 0; p.sh.scale.setScalar(1.2 - clamp(py / 9, 0, 1) * 0.5);
    });
    BRANCH.forEach((b) => { b.rb.m.material.opacity = 0.75 * sm(b.t, b.t + 0.6, t); });
    // camera
    const { p: cp, whip } = camAt(t);
    const pr = deg(clamp(cp.pol, 2, 85)), ar = deg(cp.az);
    camera.position.set(cp.x + cp.dist * Math.sin(pr) * Math.sin(ar), cp.y + cp.dist * Math.cos(pr), cp.z + cp.dist * Math.sin(pr) * Math.cos(ar));
    camera.lookAt(cp.x, cp.y, cp.z); camera.updateMatrixWorld();
    scene.fog.near = cp.dist * 1.35 + 10; scene.fog.far = cp.dist * 2.6 + 40;
    const lowSun = TH.sunLow ? 0.45 : 1;
    sun.position.set(cp.x - 18 / lowSun, 34 * lowSun, cp.z + 12); sun.target.position.set(cp.x, 0, cp.z - 4);
    const se = clamp(cp.dist * 0.8, 34, 130); if (Math.abs(se - lastShadowE) > 0.5) { Object.assign(sun.shadow.camera, { left: -se, right: se, top: se, bottom: -se }); sun.shadow.camera.updateProjectionMatrix(); lastShadowE = se; }
    LBL.forEach(() => {});
    CARDS.forEach((c) => { if (c.ring) { const a = win(t, c.t0, c.t1); const q = ((t - c.t0) * 1.2) % 1; c.ring.material.opacity = a * 0.4 * (1 - q); c.ring.scale.setScalar(0.6 + q * 1.6); } });
    renderer.setViewport(0, 0, W, H); renderer.setScissorTest(false);
    renderer.render(scene, camera);

    // ---- DOM
    let big = 0;
    CARDS.forEach((c) => {
      const a = win(t, c.t0, c.t1);
      if (c.type === "landmark") {
        const [sx, sy] = project(c.x, 0.2, c.z); const x = clamp(sx, 330, 750), y = clamp(sy - 40, 640, 1250);
        const off = Math.max(0, -sx, sx - W, 640 - sy, sy - 1300) / 160;   // anchor far off-frame → fade the callout rather than float it away from its place
        c.e.style.opacity = (a * clamp(1 - off, 0, 1)).toFixed(3); c.e.style.transform = `translate(${x.toFixed(1)}px,${(y + 18 * (1 - a)).toFixed(1)}px)`;
        return;
      }
      if (c.type === "minimap") return;
      if (a > 0.02 && c.type !== "note" && c.type !== "hook") big = Math.max(big, a);
      c.e.style.opacity = a.toFixed(3); c.e.style.transform = `translate(0px,${(c.slot + 26 * (1 - a)).toFixed(1)}px) translateY(-50%) scale(${(0.96 + 0.04 * a).toFixed(3)})`;
      if (c.num != null && !isNaN(c.num)) { const u = EASE.quad(clamp((t - c.t0 - 0.15) / 0.9, 0, 1)), v = c.num * u; c.e.querySelector(".num").textContent = c.dec ? v.toFixed(c.dec) : Math.round(v).toLocaleString("en-US"); }
      if (c.rows) c.e.querySelectorAll(".row").forEach((r, i) => {
        const ra = sm(c.t0 + 0.15 + i * 0.28, c.t0 + 0.45 + i * 0.28, t); r.style.opacity = ra.toFixed(3); r.style.transform = `translateX(${(-24 * (1 - ra)).toFixed(1)}px)`;
        const bar = r.querySelector(".bar > i"); if (bar) bar.style.transform = `scaleX(${(clamp(c.rows[i].bar, 0, 1) * EASE.quad(sm(c.t0 + 0.3 + i * 0.28, c.t0 + 1.1 + i * 0.28, t))).toFixed(3)})`;
        if (c.strike && c.strike.row === i) r.classList.toggle("struck", t >= c.strike.t);
      });
    });
    // minimap (picture-in-picture top view)
    CARDS.filter((c) => c.type === "minimap").forEach((c) => {
      const a = win(t, c.t0, c.t1, 0.35, 0.3); c.e.style.opacity = a.toFixed(3);
      if (a < 0.02) return;
      const x = 630, y = 280, w = 310, h = Math.round(360 * a);
      const asp = w / 360, hh = Math.max(BB.h / 2 + 6, (BB.w / 2 + 6) / asp);
      Object.assign(mini, { left: -hh * asp, right: hh * asp, top: hh, bottom: -hh }); mini.updateProjectionMatrix();
      mini.position.set(BB.cx, 200, BB.cz); mini.up.set(0, 0, -1); mini.lookAt(BB.cx, 0, BB.cz); mini.updateMatrixWorld();
      const fog = scene.fog; scene.fog = null; renderer.setScissorTest(true); renderer.setScissor(x, H - y - h, w, h); renderer.setViewport(x, H - y - 360, w, 360);
      renderer.render(scene, mini); scene.fog = fog; renderer.setScissorTest(false); renderer.setViewport(0, 0, W, H);
    });
    LBL.forEach((l) => { const [sx, sy] = project(l.x, 0.3, l.z); const inside = sx > 150 && sx < 930 && sy > 470 && sy < 1240; l.e.style.opacity = ((inside ? 1 : 0) * sm(0.6, 1.3, t) * (1 - big)).toFixed(3); l.e.style.transform = `translate(${sx.toFixed(1)}px,${sy.toFixed(1)}px) translate(-50%,-50%)`; });
    STOPC.forEach((s) => {
      const st = STOPW[s.i], a = win(t, s.t0, s.t1) * (1 - big);
      const [sx, sy] = s.i ? project(st.x, 3.6, st.z) : project(st.x, 0.9, st.z);
      const w = s.e.offsetWidth || 400, h = s.e.offsetHeight || 120;
      const x = clamp(sx - w / 2, 90, 950 - w), y = clamp(sy - h - 14, 470, 1280 - h);
      place(s.e, x, y, a, 16 * (1 - a));
    });
    if (ETA) {
      const a = win(t, ETA.t0, ETA.t1);
      etaEl.style.opacity = a.toFixed(3);
      if (etaLeg !== hs.leg) { etaIc.innerHTML = icon(g.md.icon, 36, 2.4); etaIc.style.background = g.color; etaLeg = hs.leg; }
      const f = clamp((hs.s - g.s0) / (g.len || 1), 0, 1), arrived = t >= g.t1 - 0.02;
      const multi = LEGS.length > 1 ? ` · ${STOPW[g.k + 1].name || ""}` : "";
      if (arrived) { etaN.textContent = UI.arrived; etaD.textContent = g.km != null && g.minutes != null ? `${fmtKm(g.km)} ${UI.in} ${fmtMin(g.minutes)}` : (STOPW[g.k + 1].name || ""); }
      else { etaN.textContent = g.minutes != null ? fmtMin(Math.max(1, Math.ceil(g.minutes * (1 - f) - 0.001))) : (g.md.label || ""); etaD.textContent = g.km != null ? `${UI.left} ${fmtKm(Math.max(0.01, g.km * (1 - f)))}${multi}` : (STOPW[g.k + 1].name || ""); }
      const tw = sm(ETA.tw, ETA.tw + 0.3, t); etaX.style.opacity = tw.toFixed(3); etaX.style.display = tw > 0 ? "block" : "none"; etaD.style.textDecoration = tw > 0.5 ? "line-through" : "none";
    }
    whipEl.style.opacity = (whip * 0.9).toFixed(3); whipEl.style.transform = `translateX(${(-300 + 600 * whip).toFixed(0)}px)`;
  }

  // deterministic clock: GSAP tweens t over the whole clip, the setter renders that frame
  const clock = { _t: -1, get t() { return this._t; }, set t(v) { this._t = v; update(v); } };
  tl.to(clock, { t: TOTAL, duration: TOTAL, ease: "none" }, 0);
  clock.t = 0;
  window.__rt = { update, SEG, LEGS: LEGS.map((g) => ({ k: g.k, mode: g.md.name, t0: g.t0, tA: g.tA, len: g.len })), STOPW, river: RIV, extent: { KX, KZ }, lots: lots.length };
  return { total: TOTAL, segments: SEG.length };
}
// genhaha:24ef824db524
