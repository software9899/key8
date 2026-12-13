// three-kit.mjs — v2 of the PixelWorld 3D kit (ES module): pixel-art textures, tile sets, bloom, sky, glow sprites, ACES tone mapping.
// Same render-safe rule as v1: every frame is a pure function of t (Three3D.clock), no requestAnimationFrame, no Math.random.
//
//   <script type="importmap">{ "imports": { "three": "https://cdn.jsdelivr.net/npm/three@0.158.0/build/three.module.js",
//                                           "three/addons/": "https://cdn.jsdelivr.net/npm/three@0.158.0/examples/jsm/" } }</script>
//   <script type="module"> import { Three3D, THREE } from "./three-kit.mjs"; const T = Three3D("#gl", { bloom: { strength: 1.1 } }); … </script>
//   window.__timelines["main"] must be set in a classic <script> before the module (HyperFrames lint), the module fills the timeline.
//
// New in v2:
//   T.tex(name | canvas | rows, { size, seed, repeat:[u,v], palette })   pixel texture (NearestFilter, sRGB) from pixel-tiles.mjs or your own canvas
//   T.imgTex(url, { repeat })                                            a generated tile — also NearestFilter
//   T.texMat(name, opts) / T.box(w,h,d, { map: "bricks", repeat }) …     materials accept { map } (tile name, canvas or texture)
//   T.sky({ top, mid, bottom, stars })                                   big inverted sphere with a pixel gradient + stars (no flat backgrounds)
//   T.glow(color, size, opacity)                                         additive radial sprite (light halos, suns, LEDs) — bloom makes it sing
//   T.dust(n, spread, color)                                             floating motes; T.drift(points, t) moves them deterministically
//   bloom: { strength, radius, threshold } → UnrealBloomPass; pixelate: 2–4 → low-res render scaled with image-rendering: pixelated
import * as THREE from "three";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";
import { PAL, tileCanvas } from "./pixel-tiles.mjs";
export { THREE, PAL };

const HEX = Object.fromEntries(Object.entries(PAL).map(([k, v]) => [k, parseInt(v.slice(1), 16)]));
const col = (c) => (typeof c === "number" ? c : HEX[c] ?? (typeof c === "string" && c[0] === "#" ? parseInt(c.slice(1), 16) : 0xffffff));
const ease = (x) => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x));
const lerp = (a, b, f) => a + (b - a) * f;

export function Three3D(sel, { w = 1080, h = 1920, fov = 46, bg = "bg", pixelate = 1, shadows = true, fog = null, bloom = null, exposure = 1.0 } = {}) {
  const canvas = typeof sel === "string" ? document.querySelector(sel) : sel;
  const rw = Math.round(w / pixelate), rh = Math.round(h / pixelate);
  const R = new THREE.WebGLRenderer({ canvas, antialias: pixelate === 1 && !bloom, preserveDrawingBuffer: true });
  R.setPixelRatio(1); R.setSize(rw, rh, false); canvas.style.width = `${w}px`; canvas.style.height = `${h}px`; if (pixelate > 1) canvas.style.imageRendering = "pixelated";
  R.setClearColor(col(bg)); R.toneMapping = THREE.ACESFilmicToneMapping; R.toneMappingExposure = exposure; R.outputColorSpace = THREE.SRGBColorSpace;
  R.shadowMap.enabled = shadows; R.shadowMap.type = THREE.PCFSoftShadowMap;
  const scene = new THREE.Scene(); if (fog) scene.fog = new THREE.FogExp2(col(fog.color || bg), fog.density ?? 0.02);
  const cam = new THREE.PerspectiveCamera(fov, w / h, 0.05, 800); cam.position.set(0, 3, 10); cam.lookAt(0, 0, 0);
  // 3-point light rig: warm key with shadows, cool fill, teal rim
  const hemi = new THREE.HemisphereLight(0xdfe8ff, col("dark"), 0.9); scene.add(hemi);
  const key = new THREE.DirectionalLight(0xfff0d8, 2.2); key.position.set(6, 10, 7); key.castShadow = shadows; key.shadow.mapSize.set(2048, 2048); key.shadow.bias = -0.0005;
  Object.assign(key.shadow.camera, { left: -16, right: 16, top: 16, bottom: -16, near: 0.5, far: 60 }); scene.add(key);
  const fill = new THREE.DirectionalLight(0x8fb4ff, 0.6); fill.position.set(-8, 4, 6); scene.add(fill);
  const rim = new THREE.DirectionalLight(col("teal"), 1.2); rim.position.set(-3, 6, -10); scene.add(rim);
  const amb = new THREE.AmbientLight(0xffffff, 0.25); scene.add(amb);
  let comp = null, bloomPass = null;
  if (bloom) { comp = new EffectComposer(R); comp.setSize(rw, rh); comp.addPass(new RenderPass(scene, cam));
    bloomPass = new UnrealBloomPass(new THREE.Vector2(rw, rh), bloom.strength ?? 1.0, bloom.radius ?? 0.5, bloom.threshold ?? 0.8); comp.addPass(bloomPass); comp.addPass(new OutputPass()); }
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647; const reseed = (s) => { seed = s || 7; };

  // ---------- textures ----------
  const texCache = new Map();
  const asTex = (cv, repeat) => { const t = new THREE.CanvasTexture(cv); t.magFilter = THREE.NearestFilter; t.minFilter = THREE.NearestFilter; t.generateMipmaps = false;
    t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; if (repeat) t.repeat.set(...repeat); return t; };
  const tex = (src, { size = 32, seed: s = 1, repeat = null, palette } = {}) => {
    if (src && src.isTexture) return src;
    const k = typeof src === "string" ? `${src}|${size}|${s}|${repeat}|${palette ? JSON.stringify(palette) : ""}` : null; if (k && texCache.has(k)) return texCache.get(k);
    let cv;
    if (typeof src === "string") cv = tileCanvas(src, { size, seed: s, palette: palette ? { ...PAL, ...palette } : PAL });
    else if (Array.isArray(src)) { const rows = src, keys = arguments[1]?.keys || {}; cv = document.createElement("canvas"); cv.width = rows[0].length; cv.height = rows.length; const x = cv.getContext("2d");
      rows.forEach((row, j) => [...row].forEach((ch, i) => { if (ch === ".") return; x.fillStyle = PAL[keys[ch]] || keys[ch] || "#fff"; x.fillRect(i, j, 1, 1); })); }
    else cv = src;   // a canvas you drew
    const t = asTex(cv, repeat); if (k) texCache.set(k, t); return t; };
  const imgTex = (url, { repeat = null } = {}) => { const t = new THREE.TextureLoader().load(url); t.magFilter = THREE.NearestFilter; t.minFilter = THREE.NearestFilter; t.generateMipmaps = false;
    t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; if (repeat) t.repeat.set(...repeat); return t; };

  // ---------- materials & primitives ----------
  const mats = new Map();
  const mat = (c = "white", { map = null, repeat = null, emissive = null, emissiveIntensity = 1, emissiveMap = false, flat = true, metal = 0.1, rough = 0.8, wire = false, opacity = 1, side = THREE.FrontSide, basic = false } = {}) => {
    const key = [c, typeof map === "string" ? map : map ? map.uuid || "cv" : "", repeat, emissive, emissiveIntensity, emissiveMap, flat, metal, rough, wire, opacity, side, basic].join("|");
    if (mats.has(key)) return mats.get(key);
    const m = map ? (typeof map === "string" || map.nodeName === "CANVAS" || Array.isArray(map) ? tex(map, { repeat }) : map) : null;
    const M = basic ? new THREE.MeshBasicMaterial({ color: col(c), map: m, wireframe: wire, transparent: opacity < 1, opacity, side, fog: true })
      : new THREE.MeshStandardMaterial({ color: col(c), map: m, flatShading: flat, metalness: metal, roughness: rough, wireframe: wire, transparent: opacity < 1, opacity, side,
          emissive: emissive ? col(emissive) : 0x000000, emissiveIntensity, emissiveMap: emissiveMap && m ? m : null });
    mats.set(key, M); return M; };
  const mesh = (geo, m) => { const o = new THREE.Mesh(geo, m); o.castShadow = true; o.receiveShadow = true; return o; };
  // box UVs: repeat scales with the face size so texels stay square (texel = `unit` world units)
  const boxUV = (geo, w, h, d, unit) => { if (!unit) return geo; const uv = geo.attributes.uv; const dims = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
    for (let f = 0; f < 6; f++) { const [a, b] = dims[f]; for (let k = 0; k < 4; k++) { const i = f * 4 + k; uv.setXY(i, uv.getX(i) * a / unit, uv.getY(i) * b / unit); } } uv.needsUpdate = true; return geo; };
  const box = (w, h, d, c = "white", o = {}) => mesh(boxUV(new THREE.BoxGeometry(w, h, d), w, h, d, o.unit), mat(c, o));
  const sphere = (r, c = "white", o = {}, seg = 24) => mesh(new THREE.SphereGeometry(r, seg, seg), mat(c, o));
  const cyl = (rt, rb, h, c = "white", o = {}, seg = 20) => mesh(new THREE.CylinderGeometry(rt, rb, h, seg), mat(c, o));
  const torus = (r, tube, c = "white", o = {}, seg = 48) => mesh(new THREE.TorusGeometry(r, tube, 16, seg), mat(c, o));
  const ringFlat = (r0, r1, c = "white", o = {}, seg = 96) => { const m = mesh(new THREE.RingGeometry(r0, r1, seg, 1), mat(c, { side: THREE.DoubleSide, ...o })); m.rotation.x = -Math.PI / 2; return m; };
  const plane = (w, h, c = "white", o = {}) => { const g = new THREE.PlaneGeometry(w, h); if (o.unit) { const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * w / o.unit, uv.getY(i) * h / o.unit); }
    const p = mesh(g, mat(c, o)); p.rotation.x = -Math.PI / 2; return p; };
  const group = () => new THREE.Group();
  const line = (pts, c = "white") => new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts.map((p) => new THREE.Vector3(...p))), new THREE.LineBasicMaterial({ color: col(c) }));
  const instanced = (items, cDefault = "cream", o = {}, geo = null) => {
    const g = geo || new THREE.BoxGeometry(1, 1, 1), im = new THREE.InstancedMesh(g, mat("white", o), items.length); im.castShadow = im.receiveShadow = true; im.frustumCulled = false;
    const M = new THREE.Matrix4(), cc = new THREE.Color(), q = new THREE.Quaternion();
    items.forEach((it, i) => { q.setFromEuler(new THREE.Euler(it.rx || 0, it.ry || 0, it.rz || 0)); M.compose(new THREE.Vector3(it.x, it.y, it.z), q, new THREE.Vector3(it.sx ?? 1, it.sy ?? 1, it.sz ?? 1)); im.setMatrixAt(i, M); im.setColorAt(i, cc.setHex(col(it.c || cDefault))); });
    im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true; return im; };
  const voxels = (rows, keys, size = 0.2, depth = 1, o = {}) => { const items = []; const hh = rows.length, ww = rows[0].length;
    rows.forEach((row, j) => [...row].forEach((ch, i) => { if (ch === ".") return; items.push({ x: (i - ww / 2 + 0.5) * size, y: (hh - 1 - j + 0.5) * size, z: 0, sx: size, sy: size, sz: size * depth, c: keys[ch] || "white" }); }));
    return instanced(items, "white", o); };

  // ---------- atmosphere ----------
  const radial = (stops) => { const cv = document.createElement("canvas"); cv.width = cv.height = 128; const x = cv.getContext("2d"); const g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
    stops.forEach(([o, c]) => g.addColorStop(o, c)); x.fillStyle = g; x.fillRect(0, 0, 128, 128); const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t; };
  const glowTex = radial([[0, "rgba(255,255,255,1)"], [0.25, "rgba(255,255,255,0.55)"], [1, "rgba(255,255,255,0)"]]);
  // keep glows small and faint (opacity 0.1–0.4): bloom already spreads light; big sprites wash the whole frame
  const glow = (c = "amber", size = 2, opacity = 0.35) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: col(c), transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); s.scale.set(size, size, 1); return s; };
  // sky: inverted sphere with a banded pixel gradient (Bayer seams) + star pixels; rotate it slowly for parallax
  // stars default 0: star pixels on a 300-unit sphere become huge glowing blocks under bloom — use T.starfield() for stars
  const sky = ({ top = "bg", mid = "bg2", bottom = "dark", stars = 0, radius = 300, seed: s = 5 } = {}) => {
    const cv = document.createElement("canvas"); cv.width = 128; cv.height = 64; const x = cv.getContext("2d"); const C = [PAL[top] || top, PAL[mid] || mid, PAL[bottom] || bottom];
    const B = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
    // smooth vertical gradient (a dithered one turns into vertical bars when stretched over a 300-unit sphere)
    const gr = x.createLinearGradient(0, 0, 0, 64); gr.addColorStop(0, C[0]); gr.addColorStop(0.55, C[1]); gr.addColorStop(1, C[2]); x.fillStyle = gr; x.fillRect(0, 0, 128, 64); void B;
    let q = s; const r = () => (q = (q * 16807) % 2147483647) / 2147483647;
    for (let k = 0; k < stars; k++) { const sx = Math.floor(r() * 128), sy = Math.floor(r() * 40); x.fillStyle = r() > 0.85 ? "#ffffff" : r() > 0.5 ? PAL.star : PAL.dim; x.fillRect(sx, sy, 1, 1); }
    const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.magFilter = t.minFilter = THREE.LinearFilter;
    const m = new THREE.Mesh(new THREE.SphereGeometry(radius, 32, 16), new THREE.MeshBasicMaterial({ map: t, side: THREE.BackSide, fog: false, depthWrite: false })); m.renderOrder = -1; return m; };
  const starfield = (n = 2500, radius = 120, s = 9) => { let q = s; const r = () => (q = (q * 16807) % 2147483647) / 2147483647; const arr = new Float32Array(n * 3), cc = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { const u = r() * 2 - 1, th = r() * Math.PI * 2, rr = radius * (0.6 + r() * 0.4); arr.set([Math.sqrt(1 - u * u) * Math.cos(th) * rr, u * rr, Math.sqrt(1 - u * u) * Math.sin(th) * rr], i * 3);
      const b = 0.5 + r() * 0.5, warm = r() > 0.8; cc.set(warm ? [b, b * 0.8, b * 0.6] : [b * 0.85, b * 0.9, b], i * 3); }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(arr, 3)); g.setAttribute("color", new THREE.BufferAttribute(cc, 3));
    return new THREE.Points(g, new THREE.PointsMaterial({ size: 1.6, sizeAttenuation: false, vertexColors: true, fog: false, depthWrite: false })); };
  const dust = (n = 400, spread = [8, 5, 8], c = "cream", size = 0.04, s = 3) => { let q = s; const r = () => (q = (q * 16807) % 2147483647) / 2147483647; const arr = new Float32Array(n * 3), base = new Float32Array(n * 3);
    for (let i = 0; i < n * 3; i++) base[i] = arr[i] = (r() - 0.5) * 2 * spread[i % 3]; const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(arr, 3));
    const p = new THREE.Points(g, new THREE.PointsMaterial({ color: col(c), size, transparent: true, opacity: 0.8, depthWrite: false })); p.userData = { base, spread }; return p; };
  const drift = (p, t, speed = 0.15) => { const a = p.geometry.attributes.position, b = p.userData.base, sp = p.userData.spread;
    for (let i = 0; i < a.count; i++) { a.setX(i, b[i * 3] + Math.sin(t * speed * 3 + i) * 0.2); a.setY(i, ((b[i * 3 + 1] + t * speed + sp[1]) % (2 * sp[1])) - sp[1]); a.setZ(i, b[i * 3 + 2] + Math.cos(t * speed * 2 + i * 1.3) * 0.2); } a.needsUpdate = true; };

  // ---------- PixelWorld mascot (voxels) ----------
  const BODY = [".....a.....", ".....o.....", "...wwwww...", "..wwwwwww..", ".wwnnnnnww.", ".wnnnnnnnw.", ".wnnnnnnnw.", ".wwnnnnnww.", "..wwwwwww..", "...ttttt...", "..tttottt..", ".tttttttttt", "t..ttttt..t", "...tt.tt...", "..kk...kk.."];
  const KEYS = { a: "amber", o: "orange", w: "white", n: "dark", t: "teal", k: "black" };
  const mascot = (size = 0.09) => { const g = group(); const body = voxels(BODY.map((r) => r.replace(/a/g, ".").replace(/^(\.{5})o/, "$1.")), KEYS, size, 1, { rough: 0.55 }); g.add(body);
    const eyeMat = mat("cream", { emissive: "cream", emissiveIntensity: 0.6 }); const eyes = [[5, 3], [6, 3], [5, 7], [6, 7]].map(([j, i]) => { const e = new THREE.Mesh(new THREE.BoxGeometry(size, size, size * 0.5), eyeMat); e.position.set((i - 5) * size, (14 - j + 0.5) * size, size * 0.55); g.add(e); return e; });
    const lamp = new THREE.Mesh(new THREE.BoxGeometry(size, size, size), mat("amber", { emissive: "amber", emissiveIntensity: 3 })); lamp.position.set(0, 14.5 * size, 0); g.add(lamp);
    const stem = new THREE.Mesh(new THREE.BoxGeometry(size, size, size), mat("orange")); stem.position.set(0, 13.5 * size, 0); g.add(stem);
    const halo = glow("amber", size * 6, 0); halo.position.copy(lamp.position); g.add(halo);
    g.set = ({ talk = false, t = 0, eyes: mode = "open", bob = true } = {}) => { const on = talk && Math.floor(t * 8) % 2; lamp.material = mat(on ? "amber" : "deep", { emissive: on ? "amber" : "deep", emissiveIntensity: on ? 4 : 0.4 }); halo.material.opacity = on ? 0.9 : 0;
      const blink = mode === "blink" || mode === "closed" || (mode === "open" && (t % 3.1) < 0.12); eyes.forEach((e, k) => { e.scale.y = blink ? 0.25 : mode === "wide" ? 1.6 : 1; e.position.x = (([3, 3, 7, 7][k] - 5) + (mode === "look" ? 0.6 : 0)) * size; });
      body.position.y = bob ? Math.sin(t * 2.4) * size * 0.5 : 0; };
    return g; };

  // ---------- camera ----------
  const camAt = (t, keys) => { let i = keys.length - 1; while (i > 0 && t < keys[i][0]) i--; const a = keys[i], b = keys[Math.min(keys.length - 1, i + 1)];
    const f = b === a ? 1 : ease((t - a[0]) / Math.max(0.001, b[0] - a[0]));
    cam.position.set(...a[1].pos.map((v, k) => lerp(v, b[1].pos[k], f))); cam.lookAt(...(a[1].look || [0, 0, 0]).map((v, k) => lerp(v, (b[1].look || [0, 0, 0])[k], f)));
    if (a[1].fov != null) { cam.fov = lerp(a[1].fov, b[1].fov ?? a[1].fov, f); cam.updateProjectionMatrix(); } };
  const orbit = (t, { r = 10, y = 3, speed = 0.1, phase = 0, look = [0, 0, 0] } = {}) => { cam.position.set(Math.sin(t * speed + phase) * r, y, Math.cos(t * speed + phase) * r); cam.lookAt(...look); };
  const shake = (amp, t, freq = 30) => { cam.position.x += Math.sin(t * freq) * amp; cam.position.y += Math.cos(t * freq * 1.3) * amp * 0.6; };
  const setBg = (c) => { R.setClearColor(col(c)); if (scene.fog) scene.fog.color.setHex(col(c)); };
  const setBloom = (strength) => { if (bloomPass) bloomPass.strength = strength; };

  // ---------- Matter.js pre-bake (optional global window.Matter) ----------
  const bake2D = (setup, seconds, fps = 60, { gravity = 1, onStep = null } = {}) => {
    const M = window.Matter; if (!M) throw new Error("matter.min.js not loaded");
    const engine = M.Engine.create(); engine.gravity.y = gravity; const world = engine.world;
    const bodies = setup(M, world) || M.Composite.allBodies(world).filter((b) => !b.isStatic);
    const N = Math.ceil(seconds * fps), frames = new Array(N);
    for (let f = 0; f < N; f++) { if (onStep) onStep(f, M, bodies); M.Engine.update(engine, 1000 / fps); frames[f] = bodies.map((b) => [b.position.x, -b.position.y, -b.angle]); }
    return { at: (t) => frames[Math.max(0, Math.min(N - 1, Math.floor(t * fps)))], bodies, frames, fps }; };

  const render = () => (comp ? comp.render() : R.render(scene, cam));
  return { R, scene, cam, hemi, key, fill, rim, amb, C: HEX, col, rnd, reseed, ease, lerp, tex, imgTex, mat, mesh, box, sphere, cyl, torus, ringFlat, plane, group, line,
    instanced, voxels, glow, sky, starfield, dust, drift, mascot, camAt, orbit, shake, setBg, setBloom, bake2D, render };
}
Three3D.clock = (tl, total, update, T) => {
  const clock = { _t: -1, get t() { return this._t; }, set t(v) { this._t = v; update(v); if (T) T.render(); } };
  tl.to(clock, { t: total, duration: total, ease: "none" }, 0); clock.t = 0; return clock;
};
// genhaha:75737766697d
