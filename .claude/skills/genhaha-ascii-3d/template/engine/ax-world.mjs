// ax-world.mjs — ascii-3d: builds ONE three.js scene per shot from plain data (set preset + objects + events) and moves it as a pure function of time.
//   buildShot(sh, ctx) → { scene, objs, update(lt, camPos), camAt(lt, f) }
//   ctx: { TS(v) → s from shot start, NUM(v, def) → (lt) → number, seed }
// Every builder is deterministic (seeded mulberry PRNG); no Math.random / Date.
import * as THREE from "three";

export const COLOR_HEX = { main: 0xd8d8d8, white: 0xffffff, amber: 0xffa030, red: 0xff2a2a, cyan: 0x3cd2ff, green: 0x34ff6a, magenta: 0xff3cd2 };
const D2R = Math.PI / 180;
const fract = (x) => x - Math.floor(x);
export const h1 = (n) => fract(Math.sin(n * 127.1 + 311.7) * 43758.5453);
export const h2 = (a, b) => fract(Math.sin(a * 12.9898 + b * 78.233) * 43758.5453);
export const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
export const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
export const easeOut = (k) => 1 - Math.pow(1 - clamp(k), 3);
const lerp = (a, b, k) => a + (b - a) * k;
export function mulberry(seed) { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const V = (a, b, c) => (Array.isArray(a) ? new THREE.Vector3(+a[0] || 0, +a[1] || 0, +a[2] || 0) : new THREE.Vector3(a || 0, b || 0, c || 0));
const hex = (c, def = "main") => COLOR_HEX[c] ?? COLOR_HEX[def];
const lam = (c) => new THREE.MeshLambertMaterial({ color: c });
const basic = (c, extra = {}) => new THREE.MeshBasicMaterial({ color: c, ...extra });
const BOX = new THREE.BoxGeometry(1, 1, 1);
const box = (m, sx, sy, sz, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(BOX, m); o.scale.set(sx, sy, sz); o.position.set(x, y, z); return o; };
const darker = (c, k) => new THREE.Color(c).multiplyScalar(k);

// ---------- sets ----------
const SET_DEF = {   // default fly camera per set + fog
  space: { fog: null, fly: { speed: 10, height: 0 } },
  city: { fog: [12, 190], fly: { speed: 20, height: 7 } },
  "server-room": { fog: [8, 90], fly: { speed: 6, height: 2.3 } },
  terrain: { fog: [24, 280], fly: { speed: 22, height: 8 } },
  tunnel: { fog: [10, 150], fly: { speed: 24, height: 0 } },
  grid: { fog: [30, 240], fly: { speed: 8, height: 4 } },
  void: { fog: null, fly: { speed: 6, height: 0 } },
};
export const FLY_SETS = new Set(["city", "server-room", "terrain", "tunnel"]);

function buildSet(scene, name, opt, R, NUM) {
  const upd = [];   // (lt, camPos) => void
  const col = hex(opt.color || "main");
  if (name === "space" || name === "void") {
    if (name === "space") {
      const stars = new THREE.Group(); scene.add(stars);
      const g = new THREE.BufferGeometry(), p = [];
      for (let i = 0; i < 1100; i++) { const u = R() * 2 - 1, a = R() * Math.PI * 2, r = 500; p.push(Math.sqrt(1 - u * u) * Math.cos(a) * r, u * r, Math.sqrt(1 - u * u) * Math.sin(a) * r); }
      g.setAttribute("position", new THREE.Float32BufferAttribute(p, 3));
      stars.add(new THREE.Points(g, new THREE.PointsMaterial({ color: 0xffffff, size: 1.6, sizeAttenuation: false, fog: false })));
      const N = 360, seed = []; for (let i = 0; i < N; i++) seed.push([(R() - 0.5) * 70, (R() - 0.5) * 120, R() * 240]);
      const wg = new THREE.BufferGeometry(); wg.setAttribute("position", new THREE.Float32BufferAttribute(new Float32Array(N * 6), 3));
      const warp = new THREE.LineSegments(wg, new THREE.LineBasicMaterial({ color: 0xffffff, fog: false })); stars.add(warp);
      const W = NUM(opt.warp, 0);
      upd.push((lt, cp) => {
        stars.position.copy(cp); const wl = 80 * W(lt); warp.visible = wl > 0.5;
        if (warp.visible) { const a = wg.attributes.position.array; for (let i = 0; i < N; i++) { const [x, y, z0] = seed[i], z = -((z0 + lt * 380) % 240) + 20; a.set([x, y, z, x, y, z + wl], i * 6); } wg.attributes.position.needsUpdate = true; }
      });
      if (opt.dust) { const dg = new THREE.BufferGeometry(), dp = []; for (let i = 0; i < 260; i++) dp.push((R() - 0.5) * 200, (R() - 0.5) * 160, -R() * 600 + 40); dg.setAttribute("position", new THREE.Float32BufferAttribute(dp, 3)); scene.add(new THREE.Points(dg, new THREE.PointsMaterial({ color: 0x707070, size: 1, sizeAttenuation: false }))); }
    }
  } else if (name === "city") {
    const L = opt.length || 460, pts = [];
    for (let z = 10; z > -L; z -= 7) for (let x = -46; x <= 46; x += 6.5) {
      if (Math.abs(x) < 6 || R() < 0.12) continue;
      const h = 3 + Math.pow(R(), 1.6) * (Math.abs(x) < 16 ? 24 : 40); pts.push([x + (R() - 0.5), h, z + (R() - 0.5) * 2, 4 + R() * 1.6, 4.5 + R() * 1.5]);
      if (R() < 0.35) pts.push([x, h + 1 + R() * 2, z, 1.6, 1.6, true]);
    }
    const im = new THREE.InstancedMesh(BOX, lam(0xffffff), pts.length), m4 = new THREE.Matrix4();
    pts.forEach(([x, h, z, w, d, cap], i) => { if (cap) m4.compose(V(x, h, z), new THREE.Quaternion(), V(1.6, 3, 1.6)); else m4.compose(V(x, h / 2, z), new THREE.Quaternion(), V(w, h, d)); im.setMatrixAt(i, m4); });
    scene.add(im);
    const grid = new THREE.GridHelper(1000, 200, 0x9dffc0, 0x4a8a65); grid.position.set(0, 0.01, -300); scene.add(grid);
    const cars = []; const carM = basic(0xffffff), tail = basic(COLOR_HEX.red);
    for (let i = 0; i < 30; i++) { const c = box(i % 2 ? tail : carM, 0.8, 0.5, 2.2); scene.add(c); cars.push({ c, lane: i % 2 ? -2.2 : 2.2, off: h1(i) * L, sp: (i % 2 ? 1 : -1) * (18 + h1(i + 9) * 14) }); }
    upd.push((lt) => cars.forEach((k) => k.c.position.set(k.lane, 0.3, -(((k.off + k.sp * lt) % L) + L) % L + 10)));
  } else if (name === "server-room") {
    const L = opt.length || 240, racks = [];
    for (let z = 0; z > -L; z -= 2.2) for (const s of [-1, 1]) racks.push([s * 3.4, z]);
    const im = new THREE.InstancedMesh(BOX, lam(0xbdbdbd), racks.length), m4 = new THREE.Matrix4(), q = new THREE.Quaternion();
    racks.forEach(([x, z], i) => { m4.compose(V(x, 2.1, z), q, V(1.6, 4.2, 2.0)); im.setMatrixAt(i, m4); }); scene.add(im);
    // dark slots on the rack fronts
    const sl = new THREE.InstancedMesh(BOX, lam(0x3a3a3a), racks.length * 5);
    racks.forEach(([x, z], i) => { for (let k = 0; k < 5; k++) { m4.compose(V(x - Math.sign(x) * 0.81, 0.7 + k * 0.72, z), q, V(0.04, 0.42, 1.7)); sl.setMatrixAt(i * 5 + k, m4); } }); scene.add(sl);
    const LED_C = [COLOR_HEX.green, COLOR_HEX.cyan, COLOR_HEX.amber, COLOR_HEX.green, COLOR_HEX.red];
    const NL = racks.length * 6, leds = new THREE.InstancedMesh(BOX, basic(0xffffff, { fog: false }), NL), lp = [];
    racks.forEach(([x, z], i) => { for (let k = 0; k < 6; k++) { lp.push([x - Math.sign(x) * 0.84, 0.55 + k * 0.62, z + (R() - 0.5) * 1.4, R() * 7, 2 + R() * 6]); leds.setColorAt(i * 6 + k, new THREE.Color(LED_C[Math.floor(R() * LED_C.length)])); } });
    scene.add(leds);
    upd.push((lt) => { for (let i = 0; i < NL; i++) { const [x, y, z, ph, rate] = lp[i], on = h2(i, Math.floor(lt * rate + ph)) > 0.45 ? 1 : 0.0001; m4.compose(V(x, y, z), q, V(0.06 * on, 0.12 * on, 0.18 * on)); leds.setMatrixAt(i, m4); } leds.instanceMatrix.needsUpdate = true; });
    for (const x of [-2, 2]) { scene.add(box(lam(0x8a8a8a), 0.5, 0.18, L, x, 4.9, -L / 2)); }
    const fl = new THREE.GridHelper(L, Math.round(L / 1.2), 0x6aa080, 0x355a45); fl.scale.x = 8 / L; fl.position.set(0, 0.01, -L / 2); scene.add(fl);
    scene.add(box(lam(0x5a5a5a), 12, 0.1, L, 0, 5.2, -L / 2));
  } else if (name === "terrain") {
    const S = 420, N = 84, g = new THREE.PlaneGeometry(S, S, N, N); g.rotateX(-Math.PI / 2);
    const pos = g.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), z = pos.getZ(i);
      let n = 0, a = 1, f = 0.012; for (let o = 0; o < 4; o++) { n += a * (Math.sin(x * f + o * 1.7) * Math.cos(z * f * 1.3 + o) + Math.sin((x + z) * f * 0.7 + o * 3.1) * 0.5); a *= 0.5; f *= 2.1; }
      const valley = smooth(10, 60, Math.abs(x)); pos.setY(i, Math.max(0, n * 18 + 6) * valley);
    }
    g.computeVertexNormals(); const mesh = new THREE.Mesh(g, lam(0x4a4a4a)); mesh.position.z = -S / 2 + 30; scene.add(mesh);
    const wire = new THREE.LineSegments(new THREE.WireframeGeometry(g), new THREE.LineBasicMaterial({ color: col })); wire.position.copy(mesh.position); wire.position.y += 0.05; scene.add(wire);
    if (opt.sun !== false) { const sun = new THREE.Mesh(new THREE.CircleGeometry(60, 48), basic(COLOR_HEX.amber, { fog: false })); sun.position.set(0, 40, -330); scene.add(sun);
      for (let k = 0; k < 6; k++) scene.add(box(basic(0x000000, { fog: false }), 130, 2 + k * 0.9, 1, 0, 32 - k * 9, -328)); }
  } else if (name === "tunnel") {
    const L = opt.length || 420, n = Math.floor(L / 6), ring = new THREE.TorusGeometry(6, 0.16, 6, 40), m4 = new THREE.Matrix4(), q = new THREE.Quaternion();
    const im = new THREE.InstancedMesh(ring, lam(0xdddddd), n); for (let i = 0; i < n; i++) { m4.compose(V(0, 0, -i * 6), q, V(1, 1, 1)); im.setMatrixAt(i, m4); } scene.add(im);
    for (let k = 0; k < 8; k++) { const a = (k / 8) * Math.PI * 2 + 0.2, r = 5.6; scene.add(box(k % 2 ? basic(col === COLOR_HEX.main ? COLOR_HEX.cyan : col) : lam(0x9a9a9a), 0.12, 0.12, L, Math.cos(a) * r, Math.sin(a) * r, -L / 2)); }
    const pk = []; const pm = basic(COLOR_HEX.amber, { fog: true });
    for (let i = 0; i < 46; i++) { const a = Math.floor(R() * 8) / 8 * Math.PI * 2 + 0.2, b = box(pm, 0.35, 0.35, 1.6); scene.add(b); pk.push({ b, a, off: R() * L, sp: 30 + R() * 30 }); }
    upd.push((lt) => pk.forEach((p) => p.b.position.set(Math.cos(p.a) * 5.3, Math.sin(p.a) * 5.3, -(((p.off - p.sp * lt) % L) + L) % L)));
  } else if (name === "grid") {
    const grid = new THREE.GridHelper(600, 120, col, darker(col, 0.45)); grid.position.y = -0.01; scene.add(grid);
  }
  return upd;
}

// ---------- objects ----------
function rock(R, i, s = 1) {
  const geo = new THREE.IcosahedronGeometry(1, 1), pos = geo.attributes.position, v = new THREE.Vector3();
  for (let k = 0; k < pos.count; k++) { v.fromBufferAttribute(pos, k); v.multiplyScalar(0.75 + 0.45 * h2(Math.round(v.x * 9) + i, Math.round(v.y * 9 + v.z * 5))); pos.setXYZ(k, v.x, v.y, v.z); }
  geo.computeVertexNormals(); const m = new THREE.Mesh(geo, lam(0xbababa)); m.scale.setScalar(s); return m;
}
function textCanvas(text, font, color) {
  const fam = font === "mono" ? '"JetBrains Mono", monospace' : '"IBM Plex Sans Thai", sans-serif';
  const c = document.createElement("canvas"), x = c.getContext("2d"), px = 160, lines = String(text).split("\n");
  x.font = `700 ${px}px ${fam}`; const w = Math.max(...lines.map((l) => x.measureText(l).width));
  c.width = Math.ceil(w + 60); c.height = Math.ceil(px * 1.35 * lines.length + 40);
  x.font = `700 ${px}px ${fam}`; x.fillStyle = "#fff"; x.textAlign = "center"; x.textBaseline = "middle"; x.strokeStyle = "#fff"; x.lineWidth = px * 0.05; x.lineJoin = "round";
  lines.forEach((l, i) => { const y = 20 + px * 1.35 * (i + 0.5); x.strokeText(l, c.width / 2, y); x.fillText(l, c.width / 2, y); });
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; return { tex, aspect: c.width / c.height };
}

const BUILD = {
  ship(o) {
    const g = new THREE.Group(), model = o.model || "hero", m = lam(o.color ? hex(o.color) : 0xe8e8e8), dark = lam(0x9a9a9a);
    if (model === "raider") {
      const b = new THREE.Mesh(new THREE.OctahedronGeometry(1.1, 0), lam(o.color ? hex(o.color) : 0x9a9a9a)); b.scale.set(1.3, 0.55, 1.8); g.add(b);
      for (const s of [-1, 1]) { const w = box(lam(0x9a9a9a), 0.12, 2.6, 1.8, s * 1.5, 0, -0.2); w.rotation.z = s * 0.35; g.add(w); }
      const e = new THREE.Mesh(new THREE.SphereGeometry(0.42, 8, 6), basic(COLOR_HEX.red)); e.position.z = -1.7; g.add(e);
      return { g, R: 2.2 };
    }
    if (model === "shuttle") {
      g.add(box(m, 1.6, 1.3, 5.2, 0, 0, 0)); const nose = new THREE.Mesh(new THREE.ConeGeometry(0.9, 1.8, 6), m); nose.rotation.x = Math.PI / 2; nose.position.z = 3.4; g.add(nose);
      const wg = new THREE.BufferGeometry(); wg.setAttribute("position", new THREE.Float32BufferAttribute([0, 0, 1.6, 4, 0, -2.4, -4, 0, -2.4], 3)); wg.computeVertexNormals();
      g.add(new THREE.Mesh(wg, new THREE.MeshLambertMaterial({ color: 0xb0b0b0, side: THREE.DoubleSide })));
      g.add(box(m, 0.15, 1.8, 1.6, 0, 1.3, -2.0));
      for (const x of [-0.5, 0.5]) { const e = new THREE.Mesh(new THREE.SphereGeometry(0.34, 8, 6), basic(COLOR_HEX.cyan)); e.position.set(x, 0, -2.7); g.add(e); }
      return { g, R: 3.2 };
    }
    const nose = new THREE.Mesh(new THREE.ConeGeometry(0.55, 3.0, 6), m); nose.rotation.x = Math.PI / 2; nose.position.z = 1.4; g.add(nose);
    g.add(box(m, 1.0, 0.6, 2.4, 0, 0, -0.9)); g.add(box(dark, 4.6, 0.12, 1.3, 0, 0, -1.0));
    for (const x of [-2.3, 2.3]) g.add(box(m, 0.18, 0.18, 1.8, x, 0, -0.6));
    g.add(box(m, 0.1, 1.0, 0.9, 0, 0.55, -1.6));
    const eng = basic(COLOR_HEX.cyan); for (const x of [-0.42, 0.42]) { const e = new THREE.Mesh(new THREE.SphereGeometry(0.24, 8, 6), eng); e.position.set(x, 0, -2.15); g.add(e); g.add(box(basic(0x2aa8d8, { transparent: true, opacity: 0.8 }), 0.08, 0.08, 4.5, x, 0, -4.5)); }
    return { g, R: 2.6 };
  },
  probe(o) {
    const g = new THREE.Group(), m = lam(o.color ? hex(o.color) : 0xeaeaea), d = lam(0xa0a0a0);
    const dish = new THREE.Mesh(new THREE.SphereGeometry(2.6, 28, 8, 0, Math.PI * 2, 0, 0.62), new THREE.MeshLambertMaterial({ color: 0xf2f2f2, side: THREE.DoubleSide }));
    dish.rotation.x = -Math.PI / 2; dish.position.z = 2.2; g.add(dish);
    const feed = new THREE.Mesh(new THREE.ConeGeometry(0.18, 1.4, 6), m); feed.rotation.x = Math.PI / 2; feed.position.z = 0.9; g.add(feed);
    const bus = new THREE.Mesh(new THREE.CylinderGeometry(1.0, 1.0, 0.7, 10), d); bus.rotation.x = Math.PI / 2; bus.position.z = -0.4; g.add(bus);
    g.add(box(m, 7.5, 0.08, 0.08, 4.5, 0, -0.5));                       // magnetometer boom
    g.add(box(m, 0.1, 0.1, 3.2, -1.6, -0.2, -1.4));
    const rtg = box(m, 3.4, 0.1, 0.1, -2.3, 0, -0.6); g.add(rtg);
    for (let k = 0; k < 3; k++) { const c = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.8, 8), d); c.rotation.z = Math.PI / 2; c.position.set(-1.6 - k * 0.9, 0, -0.6); g.add(c); }
    g.add(box(m, 0.08, 0.08, 2.4, 1.2, 0.5, -1.2)); g.add(box(d, 0.7, 0.5, 0.6, 1.2, 0.5, -2.5));
    return { g, R: 4.2 };
  },
  station(o, R) {
    const g = new THREE.Group(), hm = lam(0xc4c4c4), hd = lam(0x8a8a8a);
    g.add(box(hd, 40, 6, 92, 0, -3, 0)); g.add(box(hm, 40, 0.3, 92, 0, 0.1, 0));
    const N = 240, im = new THREE.InstancedMesh(BOX, hm, N), m4 = new THREE.Matrix4(), q = new THREE.Quaternion();
    for (let i = 0; i < N; i++) { const x = (R() - 0.5) * 38, z = (R() - 0.5) * 90, h = 0.3 + Math.pow(R(), 2) * 3; m4.compose(V(x, h / 2, z), q, V(0.6 + R() * 2.6, h, 0.6 + R() * 3)); im.setMatrixAt(i, m4); } g.add(im);
    for (let i = 0; i < 9; i++) { const x = (R() < 0.5 ? -1 : 1) * (4 + R() * 14), z = (R() - 0.5) * 80, h = 4 + R() * 9; g.add(box(hm, 1.6 + R() * 1.6, h, 1.6 + R() * 1.6, x, h / 2, z)); const cap = new THREE.Mesh(new THREE.SphereGeometry(0.6, 8, 6), basic(COLOR_HEX.red)); cap.position.set(x, h + 0.4, z); g.add(cap); }
    const core = new THREE.Mesh(new THREE.SphereGeometry(2.6, 18, 12), basic(COLOR_HEX.amber)); core.position.set(0, 0.5, -28); g.add(core);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(3.8, 0.5, 8, 32), hd); ring.rotation.x = Math.PI / 2; ring.position.copy(core.position); g.add(ring);
    return { g, R: 46, tick: (lt) => core.scale.setScalar(1 + 0.08 * Math.sin(lt * 9)) };
  },
  satellite(o) {
    const g = new THREE.Group(), m = lam(o.color ? hex(o.color) : 0xd8d8d8), pm = lam(0x3c8cff);
    g.add(box(m, 1.6, 1.6, 2.4));
    for (const s of [-1, 1]) { g.add(box(m, 1.2, 0.08, 0.08, s * 1.4, 0, 0)); const p = box(pm, 4.4, 0.08, 1.8, s * 4.2, 0, 0); g.add(p); for (let k = 1; k < 4; k++) g.add(box(lam(0x1c3c6c), 0.06, 0.1, 1.82, s * 4.2 + (k - 2) * 1.1, 0, 0)); }
    const dish = new THREE.Mesh(new THREE.SphereGeometry(0.9, 16, 6, 0, Math.PI * 2, 0, 0.7), new THREE.MeshLambertMaterial({ color: 0xffffff, side: THREE.DoubleSide })); dish.rotation.x = -Math.PI / 2; dish.position.z = 1.9; g.add(dish);
    return { g, R: 6.5 };
  },
  planet(o, R) {
    const r = +o.r || 8, g = new THREE.Group(), sg = new THREE.SphereGeometry(r, 72, 48);
    let mat;
    if (o.land) {
      const col = [], v = new THREE.Vector3(), s = h1(+o.seed || 3) * 10;
      for (let i = 0; i < sg.attributes.position.count; i++) { v.fromBufferAttribute(sg.attributes.position, i).normalize(); const n = Math.sin(v.x * 3.1 + 1.3 + s) * Math.cos(v.y * 2.7) + Math.sin(v.z * 3.7 + v.y * 1.9 + s) * 0.8 + Math.sin((v.x + v.z) * 6.3) * 0.25; const l = n > 0.35 ? 1 : 0.3; col.push(l, l, l); }
      sg.setAttribute("color", new THREE.Float32BufferAttribute(col, 3)); mat = new THREE.MeshLambertMaterial({ vertexColors: true, color: hex(o.color || "main") });
    } else mat = lam(hex(o.color || "main"));
    const ball = new THREE.Mesh(sg, mat); g.add(ball);
    if (o.wire) g.add(new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.IcosahedronGeometry(r * 1.05, 2)), new THREE.LineBasicMaterial({ color: 0x5a8a6a })));
    if (o.ring) { const ri = new THREE.Mesh(new THREE.TorusGeometry(r * 1.7, r * 0.05, 6, 120), lam(0xffffff)); ri.rotation.x = 1.25; ri.rotation.y = 0.3; g.add(ri); }
    return { g, R: o.ring ? r * 1.6 : r, spinDef: [0, 8, 0], spinObj: ball };
  },
  rocks(o, R) {
    const g = new THREE.Group(), n = Math.min(120, +o.count || 30), sp = +o.spread || 40, list = [];
    for (let i = 0; i < n; i++) { const m = rock(R, i, (0.6 + Math.pow(R(), 2) * 3.4) * (+o.size || 1)); m.position.set((R() - 0.5) * sp * 2, (R() - 0.5) * sp * 1.1, (R() - 0.5) * sp * 2); m.userData.s = [(R() - 0.5) * 1.4, (R() - 0.5) * 1.4]; g.add(m); list.push(m); }
    return { g, R: sp, tick: (lt, cp) => list.forEach((m) => { m.rotation.set(lt * m.userData.s[0], lt * m.userData.s[1], 0); m.visible = m.getWorldPosition(new THREE.Vector3()).distanceTo(cp) > m.scale.x * 1.6 + 3; }) };
  },
  asteroid(o, R) { const s = +o.size || 3, m = rock(R, 7, s); return { g: m, R: s, spinDef: [12, 20, 0] }; },
  cube(o) { const s = +o.size || 3, g = new THREE.Group(); g.add(box(lam(hex(o.color)), s, s, s)); if (o.wire) g.add(new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(s * 1.02, s * 1.02, s * 1.02)), new THREE.LineBasicMaterial({ color: 0xffffff }))); return { g, R: s * 0.87 }; },
  sphere(o) { const s = +o.size || 2; return { g: new THREE.Mesh(new THREE.SphereGeometry(s, 32, 20), lam(hex(o.color))), R: s }; },
  ring(o) { const s = +o.size || 4; return { g: new THREE.Mesh(new THREE.TorusGeometry(s, s * 0.18, 10, 48), lam(hex(o.color))), R: s * 1.2, spinDef: [20, 30, 0] }; },
  chip(o) {
    const g = new THREE.Group(); g.add(box(lam(0x707070), 6, 0.5, 6)); g.add(box(lam(hex(o.color || "main")), 3, 0.4, 3, 0, 0.4, 0));
    const pin = lam(0xd0d0d0); for (let k = 0; k < 8; k++) { const u = -2.45 + k * 0.7; g.add(box(pin, 0.26, 0.18, 0.9, u, -0.1, 3.3)); g.add(box(pin, 0.26, 0.18, 0.9, u, -0.1, -3.3)); g.add(box(pin, 0.9, 0.18, 0.26, 3.3, -0.1, u)); g.add(box(pin, 0.9, 0.18, 0.26, -3.3, -0.1, u)); }
    const tr = basic(COLOR_HEX.cyan); for (let k = 0; k < 6; k++) { const u = -1.25 + k * 0.5; g.add(box(tr, 0.08, 0.05, 1.2, u, 0.27, 2.15)); g.add(box(tr, 1.2, 0.05, 0.08, -2.15, 0.27, u)); }
    return { g, R: 4.6 };
  },
  server(o, R) {
    const g = new THREE.Group(); g.add(box(lam(0xb0b0b0), 2.2, 5, 1.6)); const leds = [];
    for (let k = 0; k < 8; k++) { g.add(box(lam(0x404040), 1.9, 0.38, 0.05, 0, -2 + k * 0.56, 0.81)); for (let j = 0; j < 3; j++) { const l = box(basic([COLOR_HEX.green, COLOR_HEX.cyan, COLOR_HEX.amber][(k + j) % 3]), 0.14, 0.14, 0.06, 0.55 + j * 0.25, -2 + k * 0.56, 0.84); g.add(l); leds.push([l, R() * 9, 2 + R() * 5]); } }
    return { g, R: 3, tick: (lt) => leds.forEach(([l, ph, r], i) => (l.visible = h2(i, Math.floor(lt * r + ph)) > 0.4)) };
  },
  bars(o, R, ctx) {
    const g = new THREE.Group(), vals = (o.values || [1]).map(Number), max = Math.max(...vals, 1e-9), Hm = +o.height || 8, w = +o.width || 1.8, gap = +o.gap || 1.0, n = vals.length;
    const cyc = ["cyan", "amber", "main", "red", "green", "magenta"], meshes = [];
    vals.forEach((v, i) => { const m = box(lam(hex((o.colors && o.colors[i]) || o.color || cyc[i % cyc.length])), w, 1, w, (i - (n - 1) / 2) * (w + gap), 0, 0); g.add(m); meshes.push([m, Math.max(0.02, (v / max) * Hm)]); });
    g.add(box(lam(0x6a6a6a), n * (w + gap) + 1, 0.2, w + 1.2, 0, -0.1, 0));
    const gr = o.grow === false ? null : { at: ctx.TS((o.grow && o.grow.at) ?? 0.2), dur: (o.grow && o.grow.dur) || 1.2 };
    let k = 1;
    return { g, R: Math.max(Hm * 0.7, (n * (w + gap)) / 2 + 1),
      tick: (lt) => { k = gr ? easeOut((lt - gr.at) / gr.dur) : 1; meshes.forEach(([m, h]) => { const hh = Math.max(0.02, h * k); m.scale.y = hh; m.position.y = hh / 2; }); },
      labels: () => (o.labels || []).map((t, i) => meshes[i] && { text: String(t), local: V(meshes[i][0].position.x, meshes[i][1] * k + 0.8, 0) }).filter(Boolean) };
  },
  helix(o) {
    const g = new THREE.Group(), turns = +o.turns || 3, L = +o.length || 12, N = Math.round(turns * 14), rad = 2.2, sg = new THREE.SphereGeometry(0.42, 10, 8), a1 = lam(COLOR_HEX.cyan), a2 = lam(COLOR_HEX.amber), rm = lam(0xdddddd);
    for (let k = 0; k <= N; k++) { const a = (k / N) * turns * Math.PI * 2, y = -L / 2 + (k / N) * L, p1 = V(Math.cos(a) * rad, y, Math.sin(a) * rad), p2 = V(-p1.x, y, -p1.z);
      const s1 = new THREE.Mesh(sg, a1); s1.position.copy(p1); g.add(s1); const s2 = new THREE.Mesh(sg, a2); s2.position.copy(p2); g.add(s2);
      if (k % 2 === 0) { const r = box(rm, rad * 2, 0.16, 0.16, 0, y, 0); r.rotation.y = -a; g.add(r); } }
    return { g, R: L / 2 + 1, spinDef: [0, 30, 0] };
  },
  atom(o) {
    const g = new THREE.Group(), nuc = new THREE.Group(); g.add(nuc); const sg = new THREE.SphereGeometry(0.7, 12, 10);
    [[0, 0, 0], [0.8, 0.3, 0], [-0.6, 0.5, 0.4], [0.2, -0.7, 0.5], [-0.3, -0.2, -0.8], [0.5, 0.6, -0.6], [-0.8, -0.5, -0.2]].forEach((p, i) => { const s = new THREE.Mesh(sg, lam(i % 2 ? COLOR_HEX.red : 0xdddddd)); s.position.set(...p); nuc.add(s); });
    const orb = []; for (let k = 0; k < 3; k++) { const pivot = new THREE.Group(); pivot.rotation.set(k * 1.05 + 0.3, k * 0.9, 0); g.add(pivot); pivot.add(new THREE.Mesh(new THREE.TorusGeometry(5, 0.06, 6, 80), lam(0xcfcfcf))); const e = new THREE.Mesh(new THREE.SphereGeometry(0.42, 10, 8), basic(COLOR_HEX.cyan)); pivot.add(e); orb.push([e, k]); }
    return { g, R: 5.6, tick: (lt) => orb.forEach(([e, k]) => { const a = lt * (2.2 + k * 0.6) + k * 2; e.position.set(Math.cos(a) * 5, Math.sin(a) * 5, 0); }) };
  },
  lock(o, R, ctx) {
    const g = new THREE.Group(); g.add(box(lam(hex(o.color || "amber")), 3, 2.4, 1.2, 0, -0.6, 0));
    const sh = new THREE.Mesh(new THREE.TorusGeometry(1.05, 0.26, 8, 20, Math.PI), lam(0xdcdcdc)); g.add(sh);
    g.add(box(basic(0x000000), 0.36, 0.8, 0.05, 0, -0.7, 0.62));
    const OPEN = ctx.NUM(o.open, 0);
    return { g, R: 3, tick: (lt) => { const k = OPEN(lt); sh.position.set(k * 0.5, 0.6 + k * 1.1, 0); sh.rotation.y = k * 0.6; } };
  },
  text3d(o) {
    const { tex, aspect } = textCanvas(o.text || "TEXT", o.font || (/[฀-๿]/.test(o.text || "") ? "thai" : "mono")), h = +o.size || 3, w = h * aspect, g = new THREE.Group(), geo = new THREE.PlaneGeometry(w, h), n = Math.max(1, Math.min(10, +o.depth || 5));
    for (let i = n - 1; i >= 0; i--) { const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: tex, transparent: true, alphaTest: 0.35, side: THREE.DoubleSide, color: darker(hex(o.color || "main"), i === 0 ? 1 : 0.42) })); m.position.z = -i * h * 0.05; g.add(m); }
    return { g, R: w / 2 };
  },
};

// ---------- shot ----------
export function buildShot(sh, ctx) {
  const { TS, NUM } = ctx, R = mulberry((ctx.seed || 1) * 7919 + (sh.i + 1) * 104729);
  const scene = new THREE.Scene(); scene.background = new THREE.Color(0x000000);
  const setName = sh.set || "space", setOpt = sh.setOpt || {}, SD = SET_DEF[setName] || SET_DEF.space;
  if (SD.fog && setOpt.fog !== false) scene.fog = new THREE.Fog(0x000000, SD.fog[0], (setOpt.fog && +setOpt.fog) || SD.fog[1]);
  const lights = { amb: new THREE.AmbientLight(0xffffff, 0.42), key: new THREE.DirectionalLight(0xffffff, 2.5), rim: new THREE.DirectionalLight(0xffffff, 0.85) };
  lights.key.position.set(1.2, 2.0, 1.1); lights.rim.position.set(-1, -0.3, -1); Object.values(lights).forEach((l) => scene.add(l));
  const setUpd = buildSet(scene, setName, setOpt, R, NUM);

  // events → extra objects / fx
  const objSpecs = (sh.objects || []).map((o, i) => ({ ...o, id: o.id || `${o.kind}${i}` }));
  const fx = { shakes: [], glitches: [], flashes: [] };
  (sh.events || []).forEach((e, k) => {
    const at = TS(e.at, 0);
    if (e.do === "explode") { objSpecs.push({ kind: "explosion", id: `_x${k}`, target: e.target, pos: e.pos, at: e.at ?? 0, size: e.size, dur: e.dur }); const t = objSpecs.find((o) => o.id === e.target); if (t) t._hideAt = at + 0.06; }
    else if (e.do === "fire") objSpecs.push({ kind: "laser", id: `_f${k}`, from: e.from, to: e.to, at: e.at ?? 0, n: e.n ?? 3, gap: e.gap, color: e.color, dur: e.dur });
    else if (e.do === "glitch") fx.glitches.push([at, at + (+e.dur || 0.15)]);
    else if (e.do === "flash") fx.flashes.push({ at, dur: +e.dur || 0.5, color: e.color || "white" });
    else if (e.do === "shake") fx.shakes.push({ at, amp: e.amp ?? 1, dur: +e.dur || 0.6 });
    else if (e.do === "show" || e.do === "hide") { const t = objSpecs.find((o) => o.id === e.target); if (t) t[e.do === "show" ? "_showAt" : "_hideAt"] = at; }
  });

  const objs = new Map(), list = [];
  const posOf = (ref, lt) => { if (Array.isArray(ref)) return V(ref); const o = objs.get(ref); return o ? o.P(lt) : V(0, 0, 0); };
  // position function: path keyframes (Catmull-Rom in time) | pos + move * t
  const mkP = (o) => {
    if (Array.isArray(o.path) && o.path.length) {
      const K = o.path.map(([a, p]) => [TS(a, 0), V(p)]).sort((a, b) => a[0] - b[0]);
      if (K.length === 1) return () => K[0][1].clone();
      return (lt) => {
        if (lt <= K[0][0]) { const d = K[1][1].clone().sub(K[0][1]).divideScalar(Math.max(1e-3, K[1][0] - K[0][0])); return K[0][1].clone().addScaledVector(d, lt - K[0][0]); }
        const n = K.length - 1;
        if (lt >= K[n][0]) { const d = K[n][1].clone().sub(K[n - 1][1]).divideScalar(Math.max(1e-3, K[n][0] - K[n - 1][0])); return K[n][1].clone().addScaledVector(d, lt - K[n][0]); }
        let i = 0; while (i < n - 1 && lt > K[i + 1][0]) i++;
        const u = (lt - K[i][0]) / Math.max(1e-6, K[i + 1][0] - K[i][0]), p0 = K[Math.max(0, i - 1)][1], p1 = K[i][1], p2 = K[i + 1][1], p3 = K[Math.min(n, i + 2)][1];
        const u2 = u * u, u3 = u2 * u, f = (a, b, c, d) => 0.5 * (2 * b + (-a + c) * u + (2 * a - 5 * b + 4 * c - d) * u2 + (-a + 3 * b - 3 * c + d) * u3);
        return V(f(p0.x, p1.x, p2.x, p3.x), f(p0.y, p1.y, p2.y, p3.y), f(p0.z, p1.z, p2.z, p3.z));
      };
    }
    const p = V(o.pos || [0, 0, 0]), mv = V(o.move || [0, 0, 0]);
    return (lt) => p.clone().addScaledVector(mv, lt);
  };

  const COLD = new THREE.Color(0xc0401a), MID = new THREE.Color(0xff9a30), HOT = new THREE.Color(0xffd070);
  for (const o of objSpecs) {
    const at = TS(o.at, -1e9), until = o.until != null ? TS(o.until, 1e9) : 1e9;
    const rec = { spec: o, id: o.id, kind: o.kind, R: 3, at, until };
    if (o.kind === "laser") {
      const n = Math.max(1, Math.min(12, +o.n || 1)), gap = +o.gap || 0.12, dur = +o.dur || 0.4, c = hex(o.color || "red"), bolts = [];
      for (let k = 0; k < n; k++) { const m = new THREE.Mesh(BOX, basic(c, { fog: false })); m.visible = false; scene.add(m); bolts.push(m); }
      rec.P = (lt) => posOf(o.from, lt); rec.isFx = true;
      rec.update = (lt) => bolts.forEach((m, k) => {
        const t0 = at + k * gap, u = (lt - t0) / dur; m.visible = u >= 0 && u <= 1; if (!m.visible) return;
        const from = posOf(o.from, t0), side = objs.get(o.from) ? (k % 2 ? 1 : -1) * Math.min(2.3, objs.get(o.from).R * 0.8) : 0;
        const fw = objs.get(o.from) ? objs.get(o.from).P(t0 + 0.05).sub(from) : V(0, 0, -1); if (fw.lengthSq() < 1e-6) fw.set(0, 0, -1); fw.normalize();
        const right = V(0, 1, 0).cross(fw).normalize(), p0 = from.clone().addScaledVector(right, side);
        const tgt = o.to != null ? posOf(o.to, t0 + dur) : p0.clone().addScaledVector(fw, 90), d = tgt.clone().sub(p0), len = d.length();
        m.position.copy(p0).addScaledVector(d, u); m.scale.set(0.24, 0.24, Math.min(5, len * 0.3)); m.lookAt(m.position.clone().add(d));
      });
    } else if (o.kind === "explosion") {
      const size = +o.size || 6, dur = +o.dur || 1.3, gg = new THREE.Group(); scene.add(gg);
      const coreM = basic(0xffd27a, { transparent: true, depthWrite: false, fog: false }), core = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 12), coreM); gg.add(core);
      const ringM = basic(0xffb866, { transparent: true, depthWrite: false, fog: false, side: THREE.DoubleSide }), ring = new THREE.Mesh(new THREE.TorusGeometry(1, 0.07, 6, 48), ringM); gg.add(ring);
      const debM = basic(0xff8a30, { transparent: true, fog: false }), deb = [], rr = mulberry(Math.round(at * 1000) + 17);
      for (let i = 0; i < 18; i++) { const d = V(rr() - 0.5, rr() - 0.5, rr() - 0.5).normalize(), m = new THREE.Mesh(BOX, debM); m.scale.setScalar(0.25 + rr() * 0.5); gg.add(m); deb.push({ m, d, sp: 0.6 + rr() }); }
      const light = new THREE.PointLight(0xffaa50, 0, size * 14, 1.2); gg.add(light);
      let P0 = null; const where = () => (P0 ||= (o.target ? posOf(o.target, at) : V(o.pos || [0, 0, 0])));
      rec.P = () => where().clone(); rec.isFx = true; rec.boom = { at, size, dur };
      rec.update = (lt, cp, camObj) => {
        const k = (lt - at) / dur; gg.visible = k >= 0 && k <= 1; if (!gg.visible) { light.intensity = 0; return; }
        gg.position.copy(where());
        core.scale.setScalar(size * (0.25 + 0.75 * easeOut(k * 2.2)) * (1 + 0.08 * Math.sin(lt * 40)));
        coreM.color.copy(k < 0.3 ? HOT.clone().lerp(MID, k / 0.3) : MID.clone().lerp(COLD, (k - 0.3) / 0.7)); coreM.opacity = 1 - smooth(0.45, 1, k);
        ring.scale.setScalar(size * (0.6 + 2.6 * easeOut(k))); ring.lookAt(cp); ringM.opacity = Math.pow(1 - k, 2);
        deb.forEach(({ m, d, sp }) => { m.position.copy(d).multiplyScalar(size * 2.8 * sp * easeOut(k)); m.rotation.set(lt * 7 * sp, lt * 5, 0); });
        debM.opacity = 1 - smooth(0.6, 1, k); light.intensity = 260 * Math.pow(1 - k, 2) * (size / 6);
      };
    } else if (o.kind === "beam") {
      const c = hex(o.color || "cyan"), lg = new THREE.BufferGeometry(); lg.setAttribute("position", new THREE.Float32BufferAttribute(new Float32Array(6), 3));
      const line = new THREE.Line(lg, new THREE.LineBasicMaterial({ color: darker(c, 0.55), fog: false })); scene.add(line);
      const np = Math.max(1, Math.min(24, +o.pulses || 6)), travel = +o.travel || 1.2, pm = basic(c, { fog: false }), pulses = [];
      for (let k = 0; k < np; k++) { const m = new THREE.Mesh(new THREE.SphereGeometry(1, 10, 8), pm); scene.add(m); pulses.push(m); }
      rec.P = (lt) => posOf(o.from, lt).lerp(posOf(o.to, lt), 0.5); rec.isFx = true;
      rec.update = (lt) => {
        const on = lt >= at && lt < until; line.visible = on; pulses.forEach((m) => (m.visible = false)); if (!on) return;
        const a = posOf(o.from, lt), b = posOf(o.to, lt), arr = lg.attributes.position.array; arr.set([a.x, a.y, a.z, b.x, b.y, b.z]); lg.attributes.position.needsUpdate = true;
        const len = a.distanceTo(b), s = +o.size || Math.max(0.25, len * 0.012);
        pulses.forEach((m, k) => { const u = (lt - at) / travel - k / np; if (u < 0) return; const f = fract(u); m.visible = true; m.position.copy(a).lerp(b, f); m.scale.setScalar(s); });
      };
    } else {
      const B = BUILD[o.kind] || BUILD.cube, built = B(o, R, ctx); const g = built.g;
      if (!(g instanceof THREE.Group)) { const gg = new THREE.Group(); gg.add(g); built.g = gg; }
      scene.add(built.g); Object.assign(rec, { g: built.g, tick: built.tick, labels: built.labels });
      const S = NUM(o.scale, 1); rec.R = built.R * (typeof o.scale === "number" ? o.scale : 1);
      rec.P = mkP(o);
      const moving = Array.isArray(o.path) || Array.isArray(o.move);
      const face = o.face ?? (moving && ["ship", "probe", "satellite", "text3d"].includes(o.kind) ? "path" : null);
      const bank = o.bank ?? (o.kind === "ship" ? 1 : 0), ROLL = NUM(o.roll, 0);
      const rot = (o.rot || [0, 0, 0]).map((v) => v * D2R), spin = (o.spin || built.spinDef || [0, 0, 0]).map((v) => v * D2R);
      const spinTarget = o.spin ? built.g : built.spinObj || built.g;
      rec.update = (lt, cp) => {
        const vis = lt >= Math.max(at, o._showAt ?? -1e9) && lt < Math.min(until, o._hideAt ?? 1e9); built.g.visible = vis; if (!vis) return;
        const p = rec.P(lt); built.g.position.copy(p); built.g.scale.setScalar(S(lt));
        if (face === "path" || face === "camera" || Array.isArray(face)) {
          const tgt = face === "camera" ? cp.clone() : Array.isArray(face) ? V(face) : rec.P(lt + 0.05);
          if (tgt.distanceToSquared(p) > 1e-8) built.g.lookAt(tgt);
          if (face === "path" && bank) { const p2 = rec.P(lt + 0.1), d1 = rec.P(lt + 0.05).sub(p), d2 = p2.sub(rec.P(lt + 0.05)); const turn = d1.x * d2.z - d1.z * d2.x; built.g.rotateZ(clamp(-turn * 0.9 * bank, -1.2, 1.2)); }
          built.g.rotateZ(ROLL(lt) * D2R); built.g.rotateX(rot[0]); built.g.rotateY(rot[1]); built.g.rotateZ(rot[2]);
        } else {
          built.g.rotation.set(rot[0], rot[1], rot[2] + ROLL(lt) * D2R);
          if (spinTarget === built.g) built.g.rotation.set(rot[0] + spin[0] * lt, rot[1] + spin[1] * lt, rot[2] + spin[2] * lt + ROLL(lt) * D2R);
          else spinTarget.rotation.set(spin[0] * lt, spin[1] * lt, spin[2] * lt);
        }
        if (built.tick) built.tick(lt, cp);
      };
    }
    objs.set(rec.id, rec); list.push(rec);
  }

  // ---------- camera ----------
  const cam = sh.cam || {}, cs = typeof cam === "string" ? { preset: cam } : cam;
  const free = !cs.preset && cs.from && typeof cs.from === "object";
  const firstObj = list.find((o) => !o.isFx);
  const preset = cs.preset || (free ? "free" : FLY_SETS.has(setName) && !firstObj ? "fly" : firstObj ? "orbit" : "drift");
  const tgtRef = cs.target ?? (firstObj && firstObj.id);
  const tgtR = (objs.get(tgtRef) || {}).R || 4;
  const DIST = NUM(cs.dist, Math.max(5, tgtR * 4.2)), HGT = cs.height, FOV = NUM(cs.fov, 55);
  const camEase = (k) => (cs.ease === "linear" ? k : k * k * (3 - 2 * k));
  const shotDur = sh.dur || 4;
  const tgtAt = (lt) => (Array.isArray(tgtRef) ? V(tgtRef) : objs.has(tgtRef) ? objs.get(tgtRef).P(lt) : V(cs.look || [0, 0, 0]));
  const dirAt = (lt) => { if (!objs.has(tgtRef)) return V(0, 0, -1); const d = objs.get(tgtRef).P(lt + 0.06).sub(objs.get(tgtRef).P(lt)); return d.lengthSq() < 1e-8 ? V(0, 0, -1) : d.normalize(); };
  function camBase(lt) {
    const fov = FOV(lt); let pos, look, up = V(0, 1, 0);
    if (preset === "free") {
      const k = camEase(clamp((lt - TS(cs.at, 0)) / (cs.dur ? +cs.dur : Math.max(0.1, shotDur - TS(cs.at, 0))))), A = cs.from, Bt = cs.to || cs.from;
      pos = V(A.pos || [0, 4, 20]).lerp(V(Bt.pos || A.pos || [0, 4, 20]), k); look = V(A.look || [0, 0, 0]).lerp(V(Bt.look || A.look || [0, 0, 0]), k);
      return { pos, look, up, fov: lerp(A.fov || fov, Bt.fov || A.fov || fov, k) };
    }
    if (preset === "still") return { pos: V(cs.pos || [0, 4, 24]), look: V(cs.look || [0, 0, 0]), up, fov };
    if (preset === "fly") {
      const sp = cs.speed ?? SD.fly.speed, hgt = HGT ?? SD.fly.height, z0 = cs.z ?? 0, x0 = cs.x ?? 0;
      pos = V(x0 + Math.sin(lt * 0.5) * 0.4, hgt + Math.sin(lt * 0.7) * 0.15, z0 - sp * lt); look = pos.clone().add(V(Math.sin(lt * 0.3) * 1.2, -(cs.tilt ?? Math.min(6, hgt * 0.35)), -30));
      return { pos, look, up, fov };
    }
    if (preset === "drift") { const d = DIST(lt); pos = V(Math.sin(lt * 0.12) * d * 0.15, d * 0.12 + Math.sin(lt * 0.2), d); return { pos, look: V(cs.look || [0, 0, 0]), up, fov }; }
    const T = tgtAt(lt), dir = dirAt(lt), d = DIST(lt), right = V(0, 1, 0).cross(dir).normalize(); if (right.lengthSq() < 1e-6) right.set(1, 0, 0);
    if (preset === "orbit") { const a = ((cs.angle ?? 25) + (cs.speed ?? 12) * lt) * D2R, hh = HGT ?? d * 0.28; return { pos: T.clone().add(V(Math.sin(a) * d, hh, Math.cos(a) * d)), look: T, up, fov }; }
    if (preset === "chase") { pos = T.clone().addScaledVector(dir, -d).add(V(0, HGT ?? d * 0.32, 0)).addScaledVector(right, cs.side ?? 0); return { pos, look: T.clone().addScaledVector(dir, d * 1.2).add(V(0, (HGT ?? d * 0.32) * 0.2, 0)), up, fov }; }
    if (preset === "front") { pos = T.clone().addScaledVector(dir, d).add(V(0, HGT ?? d * 0.15, 0)).addScaledVector(right, cs.side ?? d * 0.15); return { pos, look: T, up, fov }; }
    if (preset === "side") { pos = T.clone().addScaledVector(right, d).add(V(0, HGT ?? d * 0.12, 0)).addScaledVector(dir, cs.lead ?? d * 0.1); return { pos, look: T, up, fov }; }
    if (preset === "top") { pos = T.clone().add(V(0, d * 1.1, 0.01)); return { pos, look: T, up: dir.clone(), fov }; }
    if (preset === "flyby") { const mid = tgtAt(shotDur * (cs.mid ?? 0.55)), r0 = V(0, 1, 0).cross(dirAt(shotDur * 0.5)).normalize(); pos = mid.clone().addScaledVector(r0, d * 0.7).add(V(0, HGT ?? d * 0.15, 0)); return { pos, look: T, up, fov }; }
    if (preset === "dolly") { const k = camEase(clamp(lt / shotDur)), dd = lerp(d, cs.to != null && typeof cs.to === "number" ? cs.to : d * 0.45, k), a = (cs.angle ?? 20) * D2R, hh = HGT != null ? HGT : dd * 0.25; return { pos: T.clone().add(V(Math.sin(a) * dd, hh, Math.cos(a) * dd)), look: T, up, fov }; }
    if (preset === "rise") { const k = camEase(clamp(lt / shotDur)), a = (cs.angle ?? 15) * D2R; return { pos: T.clone().add(V(Math.sin(a) * d, lerp(-d * 0.15, d * 0.9, k), Math.cos(a) * d)), look: T, up, fov }; }
    return { pos: V(0, 4, 24), look: V(0, 0, 0), up, fov };
  }
  const booms = () => list.filter((o) => o.boom);
  function camAt(lt, f) {
    const c = camBase(lt);
    if (Array.isArray(cs.offset) && !["free", "still", "fly"].includes(preset)) c.look.add(V(cs.offset));   // shift the framing (e.g. [0, 4, 0] puts the target lower on screen)
    let shk = +cs.shake || 0;
    for (const o of booms()) { const dt = lt - o.boom.at; if (dt > 0 && dt < 1.2) shk += Math.min(1.6, (o.boom.size * 6) / Math.max(10, o.P(lt).distanceTo(c.pos))) * Math.exp(-dt * 4.5); }
    for (const s of fx.shakes) { const dt = lt - s.at; if (dt > 0 && dt < s.dur) shk += s.amp * (1 - dt / s.dur); }
    if (shk > 0) c.pos.add(V((h2(f, 1) - 0.5) * shk, (h2(f, 2) - 0.5) * shk, 0));
    c.shake = shk; return c;
  }
  function update(lt, cp) { setUpd.forEach((u) => u(lt, cp)); list.forEach((o) => o.update && o.update(lt, cp)); }
  // lights from booms reach everything; explosions also flash the whole scene a little
  return { scene, objs, list, fx, update, camAt, setName, setOpt };
}
// genhaha:7522acb5ce63
