// diorama-props.mjs — the prop library of diorama-3d (ours; built from three-kit v2 primitives). Shop/lamp/barrel/helicopter come from the
// zombie POC set (a zombie test scene). Names + sizes are catalogued in diorama-data.mjs.
//   const { g, anim, tip } = buildProp(T, "umbrella", { color, waterY, lit, spin }); anim?.(t, env)  — env: { lamps, u }
// Everything is deterministic: textures are drawn from a seeded generator, animation is a pure function of t.
import * as THREE from "three";

const cv = (w, h, draw) => { const c = document.createElement("canvas"); c.width = w; c.height = h; draw(c.getContext("2d"), w, h); return c; };
const stripes = (cols, n = 8, w = 64, h = 8, vertical = false) => cv(w, h, (x) => { for (let i = 0; i < n; i++) { x.fillStyle = cols[i % cols.length]; if (vertical) x.fillRect(0, (i * h) / n, w, h / n + 1); else x.fillRect((i * w) / n, 0, w / n + 1, h); } });
const nearest = (c) => { const t = new THREE.CanvasTexture(c); t.magFilter = t.minFilter = THREE.NearestFilter; t.generateMipmaps = false; t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };
const own = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.75, metalness: 0, flatShading: true, ...o });

export function buildProp(T, kind, o = {}) {
  const g = new THREE.Group(); let anim = null, tip = null;
  const add = (m, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, p = g) => { m.position.set(x, y, z); m.rotation.set(rx, ry, rz); p.add(m); return m; };
  const B = (w, h, d, c, opt) => T.box(w, h, d, c, opt), C = (a, b, h, c, seg = 12, opt = {}) => T.cyl(a, b, h, c, opt, seg), S = (r, c, seg = 12, opt = {}) => T.sphere(r, c, opt, seg);
  const M = (geo, mat) => T.mesh(geo, mat);
  const col = o.color;
  switch (kind) {
    case "pool-water": {
      const [w, d] = [6.4 * (o.scale || 1), 4.0 * (o.scale || 1)], wy = o.waterY ?? -0.22;
      const tex = nearest(cv(64, 64, (x) => { x.fillStyle = "#4cb4c4"; x.fillRect(0, 0, 64, 64); x.fillStyle = "#7fd2d8";
        for (let i = 0; i < 6; i++) for (let k = 0; k < 64; k += 2) { const y = (i * 11 + Math.round(3 * Math.sin((k + i * 7) * 0.2))) % 64; x.fillRect(k, y, 2, 1); } }));
      tex.repeat.set(w / 2.2, d / 2.2);
      const water = M(new THREE.PlaneGeometry(w, d), own(col || "#ffffff", { map: tex, emissive: "#0e4a68", emissiveIntensity: 0.25, roughness: 0.25 }));
      water.rotation.x = -Math.PI / 2; water.position.y = wy; water.receiveShadow = true; water.castShadow = false; g.add(water);
      const lane = nearest(stripes(["#d93a2c", "#fffdf8"], 16, 64, 4));
      for (const z of [-d / 6, d / 6]) { const r = M(new THREE.CylinderGeometry(0.035, 0.035, w - 0.2, 6), own("#ffffff", { map: lane })); r.rotation.z = Math.PI / 2; r.position.set(0, wy + 0.03, z); r.castShadow = false; g.add(r); }
      anim = (t) => { tex.offset.set(t * 0.05, Math.sin(t * 0.7) * 0.03); };
      g.userData.water = water; break; }
    case "diving-board": {
      add(B(0.6, 0.5, 0.7, "#9ba7ab"), 0, 0.25, 0);
      const board = new THREE.Group(); add(board, 0, 0.52, 0);
      add(B(2.6, 0.08, 0.55, col || "#3a8ef0", { unit: 0.6 }), 1.0, 0.04, 0, 0, 0, 0, board); add(B(2.62, 0.02, 0.57, "#fffdf8"), 1.0, 0.0, 0, 0, 0, 0, board);
      tip = [2.2, 0.6, 0]; g.userData.board = board;
      anim = (t, env) => { const f = env.flex || 0; board.rotation.z = -f * 0.18; }; break; }
    case "pool-ladder": {
      for (const z of [-0.22, 0.22]) { const r = M(new THREE.TorusGeometry(0.28, 0.03, 6, 12, Math.PI), own("#c7d3d8", { metalness: 0.4, roughness: 0.3 })); r.position.set(-0.28, 0.75, z); r.rotation.set(0, 0, 0); g.add(r);
        add(C(0.03, 0.03, 1.55, "#c7d3d8", 6), -0.56, 0.0, z); add(C(0.03, 0.03, 0.75, "#c7d3d8", 6), 0.0, 0.38, z); }
      for (let i = 0; i < 3; i++) add(B(0.08, 0.03, 0.44, "#c7d3d8"), -0.56, -0.15 - i * 0.3, 0); break; }
    case "lifeguard-chair": {
      const wood = col || "#fffdf8";
      for (const [x, z] of [[-0.42, -0.42], [0.42, -0.42], [-0.42, 0.42], [0.42, 0.42]]) add(B(0.08, 1.75, 0.08, wood), x * 0.8, 0.85, z * 0.8, z * 0.12, 0, -x * 0.12);
      for (const y of [0.45, 0.95]) add(B(0.8, 0.05, 0.06, wood), 0, y, 0.38);
      add(B(0.8, 0.08, 0.7, "#d93a2c"), 0, 1.72, 0); add(B(0.8, 0.7, 0.07, "#d93a2c"), 0, 2.1, -0.33); add(B(0.85, 0.06, 0.06, wood), 0, 2.46, -0.33); break; }
    case "deck-chair": {
      const c = col || "#3fc0a8";
      add(B(0.62, 0.08, 1.1, "#fffdf8"), 0, 0.3, 0.25); add(B(0.62, 0.08, 0.75, "#fffdf8"), 0, 0.55, -0.55, -0.7, 0, 0);
      add(B(0.56, 0.05, 1.05, c), 0, 0.36, 0.25); add(B(0.56, 0.05, 0.7, c), 0, 0.6, -0.52, -0.7, 0, 0);
      for (const [x, z] of [[-0.28, 0.75], [0.28, 0.75], [-0.28, -0.25], [0.28, -0.25]]) add(B(0.05, 0.3, 0.05, "#c9a66b"), x, 0.15, z); break; }
    case "umbrella": {
      add(C(0.035, 0.035, 2.3, "#fffdf8", 6), 0, 1.15, 0, 0.08, 0, 0);
      const tex = nearest(stripes([col || "#ff5b4a", "#fffdf8"], 8, 64, 8));
      const can = M(new THREE.ConeGeometry(1.15, 0.5, 8, 1, true), own("#ffffff", { map: tex, side: THREE.DoubleSide })); can.position.set(0, 2.3, 0.1); can.rotation.x = 0.08; g.add(can);
      add(S(0.06, "#fffdf8", 6), 0, 2.58, 0.12); break; }
    case "palm": {
      const tr = "#b07a46"; let x = 0, y = 0;
      for (let i = 0; i < 7; i++) { const s = add(C(0.13 - i * 0.008, 0.15 - i * 0.008, 0.5, i % 2 ? tr : "#8a5a32", 7), x, y + 0.25, 0, 0, 0, -0.06 * i); x += 0.04 * i; y += 0.48; }
      const leaf = col || "#4f9e5f";
      for (let i = 0; i < 7; i++) { const a = (i / 7) * Math.PI * 2, f = new THREE.Group(); add(f, x, y, 0, 0, a, 0);
        add(B(1.5, 0.04, 0.32, i % 2 ? leaf : "#2f6a40"), 0.7, -0.22, 0, 0, 0, -0.42, f); }
      for (let i = 0; i < 3; i++) add(S(0.1, "#5e3c22", 6), x + Math.cos(i * 2.1) * 0.15, y - 0.12, Math.sin(i * 2.1) * 0.15);
      anim = (t) => { g.rotation.z = Math.sin(t * 0.9 + (o.seed || 0)) * 0.012; }; break; }
    case "float-ring": {
      const tex = nearest(stripes([col || "#ff5b4a", "#fffdf8"], 8, 64, 8));
      const r = M(new THREE.TorusGeometry(0.34, 0.11, 8, 16), own("#ffffff", { map: tex })); r.rotation.x = -Math.PI / 2; r.position.y = (o.waterY ?? -0.22) + 0.06; g.add(r);
      anim = (t) => { r.position.y = (o.waterY ?? -0.22) + 0.06 + Math.sin(t * 2.1) * 0.025; r.rotation.z = t * 0.15; }; break; }
    case "duck": {
      const d = new THREE.Group(); add(d, 0, (o.waterY ?? 0) + 0.12, 0);
      const y = col || "#ffcf3a";
      add(S(0.26, y, 10), 0, 0.05, 0, 0, 0, 0, d).scale.set(1, 0.75, 1.3); add(S(0.16, y, 10), 0, 0.33, 0.2, 0, 0, 0, d); add(B(0.14, 0.05, 0.12, "#f59a2c"), 0, 0.3, 0.38, 0, 0, 0, d);
      for (const s of [-1, 1]) add(B(0.035, 0.05, 0.02, "#16130f"), s * 0.08, 0.37, 0.33, 0, 0, 0, d); add(B(0.1, 0.1, 0.12, y), 0, 0.15, -0.32, 0.6, 0, 0, d);
      anim = (t) => { d.position.y = (o.waterY ?? 0) + 0.12 + Math.sin(t * 2.4 + 1) * 0.03; d.rotation.z = Math.sin(t * 1.7) * 0.08; }; break; }
    case "towel": add(B(0.8, 0.03, 1.6, "#ffffff", { map: nearest(stripes([col || "#3a8ef0", "#fffdf8", "#ffcf3a", "#fffdf8"], 8, 8, 64, true)) }), 0, 0.015, 0); break;
    case "cooler": add(B(0.7, 0.42, 0.45, col || "#3a8ef0"), 0, 0.21, 0); add(B(0.72, 0.08, 0.47, "#fffdf8"), 0, 0.46, 0); add(B(0.3, 0.04, 0.06, "#fffdf8"), 0, 0.52, 0); break;
    case "fence": { const c = col || "#fffdf8"; for (let i = 0; i < 11; i++) add(B(0.1, 0.8, 0.05, c), -1.95 + i * 0.39, 0.4, 0); for (const y of [0.25, 0.6]) add(B(4, 0.07, 0.04, c), 0, y, -0.05); break; }
    case "plant": add(C(0.22, 0.17, 0.4, "#c86a4a", 8), 0, 0.2, 0); for (let i = 0; i < 5; i++) add(S(0.2, i % 2 ? (col || "#4f9e5f") : "#2f6a40", 7), Math.sin(i * 2.4) * 0.14, 0.55 + (i % 3) * 0.13, Math.cos(i * 2.4) * 0.14); break;
    case "bush": for (let i = 0; i < 4; i++) add(S(0.42 - i * 0.04, i % 2 ? (col || "#4f9e5f") : "#2f6a40", 8), Math.sin(i * 2.2) * 0.3, 0.38 + (i === 3 ? 0.2 : 0), Math.cos(i * 2.2) * 0.25); break;
    case "tree": add(C(0.14, 0.2, 1.6, "#8a5a32", 7), 0, 0.8, 0); for (let i = 0; i < 4; i++) add(S(0.75 - i * 0.08, i % 2 ? (col || "#4f9e5f") : "#2f6a40", 9), Math.sin(i * 2.2) * 0.4, 2.2 + (i === 3 ? 0.6 : 0) + (i % 2) * 0.15, Math.cos(i * 2.2) * 0.35);
      anim = (t) => { g.rotation.z = Math.sin(t * 0.8 + (o.seed || 0)) * 0.01; }; break;
    case "banner": { for (const x of [-3, 3]) add(C(0.04, 0.05, 2.6, "#827c74", 6), x, 1.3, 0);
      const cols = ["#ff5b4a", "#ffcf3a", "#3a8ef0", "#3fc0a8", "#ff8fb8"];
      for (let i = 0; i < 15; i++) { const x = -2.8 + i * 0.4, y = 2.45 - 0.35 * Math.sin((i / 14) * Math.PI); const f = M(new THREE.ConeGeometry(0.13, 0.32, 3), own(cols[i % cols.length], { side: THREE.DoubleSide })); f.position.set(x, y - 0.16, 0); f.rotation.set(Math.PI, 0, 0); f.scale.z = 0.2; f.castShadow = false; g.add(f); }
      anim = (t) => { g.children.forEach((c, i) => { if (i > 1) c.rotation.x = Math.PI + Math.sin(t * 3 + i) * 0.15; }); }; break; }
    case "podium": [[0, 0.9, "#ffcf3a"], [-0.8, 0.6, "#c7d3d8"], [0.8, 0.4, "#c9a66b"]].forEach(([x, h, c]) => { add(B(0.78, h, 0.8, "#fffdf8"), x, h / 2, 0); add(B(0.8, 0.06, 0.82, c), x, h, 0); }); break;
    case "judge-table": { add(B(2.0, 0.08, 0.7, "#fffdf8"), 0, 0.75, 0); add(B(2.0, 0.6, 0.04, col || "#3a8ef0"), 0, 0.42, 0.34); for (const x of [-0.9, 0.9]) add(B(0.06, 0.75, 0.6, "#827c74"), x, 0.375, 0);
      ["#ff5b4a", "#ffcf3a", "#3fc0a8"].forEach((c, i) => { add(B(0.3, 0.26, 0.02, "#fffdf8"), -0.6 + i * 0.6, 0.93, 0.1, -0.2, 0, 0); add(B(0.16, 0.14, 0.025, c), -0.6 + i * 0.6, 0.93, 0.11, -0.2, 0, 0); }); break; }
    case "shop": { const sw = 7.2, sd = 3.4, h1 = 2.9, h2 = 5.4;
      const noise = (base, dots, n, seed) => { let s = seed; const r = () => (s = (s * 16807) % 2147483647) / 2147483647; return cv(32, 32, (x) => { x.fillStyle = base; x.fillRect(0, 0, 32, 32); for (let i = 0; i < n; i++) { x.fillStyle = dots[Math.floor(r() * dots.length)]; x.fillRect(Math.floor(r() * 32), Math.floor(r() * 32), 2, 1); } }); };
      add(B(sw, h1, sd, "#ffffff", { map: noise("#c86a4a", ["#b25c40", "#d0785a"], 60, 9), unit: 1.6 }), 0, h1 / 2, 0);
      add(B(sw + 0.1, h2 - h1, sd + 0.1, "#ffffff", { map: noise("#d9d1c3", ["#cfc7b9", "#e0d9cc"], 50, 4), unit: 1.8 }), 0, h1 + (h2 - h1) / 2, 0);
      add(B(sw + 0.3, 0.16, sd + 0.3, "#9e978c"), 0, h1, 0); add(B(sw, 0.04, sd, "#827c74"), 0, h2 + 0.02, 0);
      for (const [x, z, w, d] of [[0, sd / 2, sw + 0.1, 0.14], [0, -sd / 2, sw + 0.1, 0.14], [-sw / 2, 0, 0.14, sd], [sw / 2, 0, 0.14, sd]]) add(B(w, 0.3, d, "#bdb5a8"), x, h2 + 0.15, z);
      const fz = sd / 2 + 0.01, glow = own("#24395a", { emissive: "#ffe6b0", emissiveIntensity: 0 }), up = own("#24395a", { emissive: "#ff9e3c", emissiveIntensity: 0 });
      for (const wx of [-sw / 2 + 1.3, sw / 2 - 1.3]) { add(M(new THREE.BoxGeometry(1.3, 1.15, 0.06), glow), wx, 1.55, fz); add(B(1.5, 0.12, 0.14, "#5e3c22"), wx, 0.92, fz + 0.04); }
      add(B(1.15, 2.15, 0.08, "#5e3c22"), 0, 1.08, fz);
      for (const wx of [-sw / 2 + 1.2, 0, sw / 2 - 1.2]) { add(M(new THREE.BoxGeometry(0.95, 0.95, 0.06), up), wx, h1 + 1.3, fz + 0.04); add(B(1.1, 0.1, 0.16, "#9e978c"), wx, h1 + 0.78, fz + 0.06); }
      const awn = add(B(sw - 0.4, 0.06, 1.0, "#ffffff", { map: nearest(stripes(["#d9482b", "#f2ece0"], 14, 112, 8)) }), 0, h1 - 0.2, fz + 0.48, 0.32);
      add(B(2.6, 0.5, 0.08, col || "#ffd23f"), 0, h1 + 0.35, fz + 0.1); add(B(2.0, 0.16, 0.02, "#d9482b"), 0, h1 + 0.35, fz + 0.15);
      anim = (t, env) => { glow.emissiveIntensity = 1.2 * (env.lamps || 0); up.emissiveIntensity = 1.6 * (env.lamps || 0); }; break; }
    case "lamp": { add(C(0.07, 0.09, 4.2, "#3c3936", 8), 0, 2.1, 0); add(B(0.9, 0.08, 0.1, "#3c3936"), 0.4, 4.2, 0);
      const bm = own("#ffe6b0", { emissive: "#ffe6b0", emissiveIntensity: 0.2 }); add(M(new THREE.BoxGeometry(0.3, 0.12, 0.2), bm), 0.75, 4.12, 0);
      const L = new THREE.PointLight(0xffd59a, 0, 9, 1.6); L.position.set(0.75, 3.9, 0); g.add(L);
      anim = (t, env) => { const k = env.lamps || 0; bm.emissiveIntensity = 0.2 + 2.3 * k; L.intensity = 30 * k; }; break; }
    case "car": { const c = col || "#ff5b4a";
      add(B(3.0, 0.7, 1.45, c), 0, 0.55, 0); add(B(1.7, 0.6, 1.3, c), -0.2, 1.15, 0); add(B(1.6, 0.5, 1.32, "#335070", { metal: 0.3, rough: 0.2 }), -0.2, 1.17, 0);
      for (const [x, z] of [[-1, -0.72], [1, -0.72], [-1, 0.72], [1, 0.72]]) add(C(0.3, 0.3, 0.22, "#161514", 10), x, 0.3, z, Math.PI / 2);
      for (const z of [-0.5, 0.5]) add(B(0.06, 0.14, 0.3, "#ffe6b0", { emissive: "#ffe6b0", emissiveIntensity: 0.6 }), 1.51, 0.65, z); break; }
    case "barrel-fire": { add(C(0.32, 0.3, 0.85, col || "#8e2a22", 10), 0, 0.43, 0); const fl = [];
      for (let i = 0; i < 5; i++) { const f = M(new THREE.ConeGeometry(0.16, 0.5, 5), own("#ff9e3c", { emissive: "#ff9e3c", emissiveIntensity: 2.5 })); f.castShadow = false; f.position.set(Math.sin(i * 2.4) * 0.14, 1.05, Math.cos(i * 2.4) * 0.14); g.add(f); fl.push(f); }
      const L = new THREE.PointLight(0xff8a3c, 0, 7, 1.5); L.position.set(0, 1.5, 0); g.add(L);
      anim = (t, env) => { fl.forEach((f, i) => { const s = 0.75 + 0.35 * Math.abs(Math.sin(t * 9 + i * 1.7)); f.scale.set(1, s, 1); f.position.y = 1.0 + 0.15 * s; }); L.intensity = (6 + 20 * (env.lamps || 0)) * (0.85 + 0.15 * Math.sin(t * 13) * Math.sin(t * 7.3)); }; break; }
    case "cone": add(C(0.02, 0.18, 0.45, col || "#f08a2c", 8), 0, 0.23, 0); add(C(0.08, 0.13, 0.08, "#fffdf8", 8), 0, 0.2, 0); add(B(0.36, 0.03, 0.36, col || "#f08a2c"), 0, 0.015, 0); break;
    case "dumpster": add(B(1.5, 0.9, 0.9, col || "#2a7f78"), 0, 0.5, 0); add(B(1.6, 0.08, 1.0, "#24395a"), 0, 1.0, 0, 0.1); break;
    case "bench": add(B(1.6, 0.06, 0.45, col || "#b07a46"), 0, 0.45, 0); add(B(1.6, 0.35, 0.05, col || "#b07a46"), 0, 0.72, -0.22, -0.15); for (const x of [-0.7, 0.7]) add(B(0.06, 0.45, 0.45, "#3c3936"), x, 0.22, 0); break;
    case "crate": add(B(0.6, 0.6, 0.6, col || "#b07a46"), 0, 0.3, 0); for (const y of [0.12, 0.48]) add(B(0.62, 0.06, 0.62, "#8a5a32"), 0, y, 0); break;
    case "stall": { const c = col || "#ff2fa0";
      add(B(2.2, 0.9, 1.0, "#5e3c22"), 0, 0.45, 0.1); add(B(2.3, 0.06, 1.1, "#c88a5a"), 0, 0.92, 0.1);
      for (const [x, z] of [[-1.1, -0.55], [1.1, -0.55], [-1.1, 0.65], [1.1, 0.65]]) add(B(0.07, 2.3, 0.07, "#3a2418"), x, 1.15, z);
      add(B(2.5, 0.06, 1.6, "#ffffff", { map: nearest(stripes([c, "#ece8ff"], 10, 80, 8)) }), 0, 2.32, 0.25, 0.22);
      ["#fff04a", "#ff9a3c", "#9dff5a", "#2fd2ff", "#ff6ad5"].forEach((k, i) => add(B(0.28, 0.16, 0.24, k), -0.8 + i * 0.4, 1.03, 0.25 + (i % 2) * 0.12));
      const bm = own("#ffe6b0", { emissive: "#ffe6b0", emissiveIntensity: 0.3 }); add(M(new THREE.SphereGeometry(0.09, 6, 5), bm), 0, 2.05, 0.2);
      const L = new THREE.PointLight(0xffc8e0, 0, 5, 1.6); L.position.set(0, 1.9, 0.6); g.add(L);
      anim = (t, env) => { const k = env.lamps || 0; bm.emissiveIntensity = 0.3 + 2.5 * k; L.intensity = 9 * k; }; break; }
    case "lanterns": { for (const x of [-3, 3]) add(C(0.04, 0.05, 3.0, "#3a2418", 6), x, 1.5, 0);
      const cols = ["#ff2fa0", "#fff04a", "#2fd2ff", "#ff9a3c", "#9dff5a"], lm = cols.map((k) => own(k, { emissive: k, emissiveIntensity: 0.5 }));
      for (let i = 0; i < 11; i++) { const x = -2.75 + i * 0.55, y = 2.85 - 0.5 * Math.sin((i / 10) * Math.PI); add(M(new THREE.SphereGeometry(0.13, 7, 6), lm[i % lm.length]), x, y - 0.16, 0).castShadow = false; }
      anim = (t, env) => { lm.forEach((m, i) => { m.emissiveIntensity = 0.4 + 2.2 * (env.lamps || 0) * (0.85 + 0.15 * Math.sin(t * 3 + i)); }); }; break; }
    case "table": add(B(1.0, 0.06, 0.7, col || "#ece8ff"), 0, 0.72, 0); for (const [x, z] of [[-0.42, -0.28], [0.42, -0.28], [-0.42, 0.28], [0.42, 0.28]]) add(B(0.05, 0.72, 0.05, "#827c74"), x, 0.36, z); break;
    case "stool": add(C(0.17, 0.15, 0.05, col || "#ff4a4a", 8), 0, 0.44, 0); add(C(0.12, 0.16, 0.42, col || "#ff4a4a", 8, { opacity: 1 }), 0, 0.21, 0); break;
    case "cart": { const c = col || "#2fd2ff";
      add(B(1.6, 0.9, 0.9, c), 0, 0.75, 0); add(B(1.7, 0.06, 1.0, "#ece8ff"), 0, 1.22, 0); for (const z of [-0.45, 0.45]) add(C(0.28, 0.28, 0.08, "#16130f", 10), -0.4, 0.28, z, Math.PI / 2);
      add(C(0.03, 0.03, 1.2, "#ece8ff", 6), 0.5, 1.8, 0); const can = M(new THREE.ConeGeometry(0.9, 0.35, 8, 1, true), own("#ffffff", { map: nearest(stripes(["#fff04a", "#ff2fa0"], 8)), side: THREE.DoubleSide })); can.position.set(0.5, 2.35, 0); g.add(can);
      add(C(0.22, 0.22, 0.2, "#9ba7ab", 10), -0.4, 1.35, 0);
      const puffs = []; for (let i = 0; i < 4; i++) { const p = M(new THREE.SphereGeometry(0.12, 6, 5), new THREE.MeshBasicMaterial({ color: 0xece8ff, transparent: true, opacity: 0.7, depthWrite: false })); p.castShadow = false; g.add(p); puffs.push(p); }
      anim = (t) => { puffs.forEach((p, i) => { const a = (t * 0.5 + i / 4) % 1; p.position.set(-0.4 + Math.sin(i * 2.3) * 0.08 * a, 1.5 + a * 1.1, Math.cos(i * 1.7) * 0.08 * a); p.scale.setScalar(0.6 + a * 1.4); p.material.opacity = 0.7 * (1 - a); }); }; break; }
    case "heli": { const hb = S(1, col || "#f2ece0", 14); hb.scale.set(0.95, 0.75, 1.5); add(hb);
      add(B(1.92, 0.22, 2.2, "#d9482b"), 0, -0.12, 0.1); const gl = S(1, "#335070", 12, { metal: 0.3, rough: 0.2 }); gl.scale.set(0.75, 0.55, 0.8); add(gl, 0, 0.12, 0.9);
      add(C(0.12, 0.22, 2.6, "#f2ece0", 8), 0, 0.25, -2.4, Math.PI / 2); add(B(0.08, 0.7, 0.45, "#d9482b"), 0, 0.55, -3.6);
      const tail = new THREE.Group(); add(tail, 0.12, 0.55, -3.6); add(B(0.03, 0.9, 0.08, "#282624"), 0, 0, 0, 0, 0, 0, tail);
      for (const s of [-1, 1]) { add(B(0.07, 0.07, 2.4, "#3c3936"), s * 0.7, -0.95, 0.1); for (const dz of [-0.6, 0.7]) add(B(0.05, 0.4, 0.05, "#3c3936"), s * 0.6, -0.75, dz); }
      add(C(0.08, 0.08, 0.6, "#3c3936", 6), 0, 0.98, 0);
      const rotor = new THREE.Group(); add(rotor, 0, 1.3, 0); for (let i = 0; i < 2; i++) { const bl = B(5.2, 0.04, 0.22, "#282624"); bl.rotation.y = i * Math.PI / 2; rotor.add(bl); }
      // rotor blur: a disc with dark streak sectors (unlit, readable after the palette snap) replaces the blades while spinning
      const blurTex = new THREE.CanvasTexture(cv(128, 128, (x) => { x.translate(64, 64); for (let i = 0; i < 4; i++) { x.rotate(Math.PI / 2); const gr = x.createLinearGradient(0, 0, 64, 0);
        x.fillStyle = "rgba(40,38,36,0.55)"; x.beginPath(); x.moveTo(0, 0); x.arc(0, 0, 63, -0.05, 0.38); x.closePath(); x.fill(); x.fillStyle = "rgba(40,38,36,0.18)"; x.beginPath(); x.moveTo(0, 0); x.arc(0, 0, 63, 0.38, 1.3); x.closePath(); x.fill(); }
        x.strokeStyle = "rgba(242,236,224,0.7)"; x.lineWidth = 2; x.beginPath(); x.arc(0, 0, 61, 0, Math.PI * 2); x.stroke(); }));
      const blur = M(new THREE.CircleGeometry(2.6, 32), new THREE.MeshBasicMaterial({ map: blurTex, transparent: true, depthWrite: false, side: THREE.DoubleSide })); blur.rotation.x = -Math.PI / 2; blur.position.y = 1.32; blur.castShadow = false; g.add(blur);
      anim = (t) => { const sp = o.spin ?? 1; rotor.rotation.y = t * 29 * sp; tail.rotation.x = t * 41 * sp; rotor.visible = sp < 0.5; blur.visible = sp >= 0.5; blur.rotation.z = -t * 3; }; break; }
    case "ball": { const tex = nearest(stripes(["#ff5b4a", "#fffdf8", "#3a8ef0", "#fffdf8", "#ffcf3a", "#fffdf8"], 6, 48, 8)); add(M(new THREE.SphereGeometry(0.2, 12, 10), own("#ffffff", { map: tex })), 0, 0.2, 0); break; }
    case "trophy": { const gold = own(col || "#ffcf3a", { metalness: 0.5, roughness: 0.35, emissive: "#f59a2c", emissiveIntensity: 0.25 });
      add(M(new THREE.CylinderGeometry(0.1, 0.12, 0.06, 10), own("#5a3a20")), 0, 0.03, 0); add(M(new THREE.CylinderGeometry(0.025, 0.04, 0.14, 8), gold), 0, 0.13, 0);
      add(M(new THREE.CylinderGeometry(0.15, 0.06, 0.2, 12), gold), 0, 0.3, 0); for (const s of [-1, 1]) add(M(new THREE.TorusGeometry(0.06, 0.015, 5, 10), gold), s * 0.16, 0.32, 0, 0, 0, 0); break; }
    case "flare": add(B(0.05, 0.3, 0.05, "#d9482b"), 0, 0, 0); g.userData.tip = add(M(new THREE.SphereGeometry(0.09, 8, 6), own("#ff5a3c", { emissive: "#ff5a3c", emissiveIntensity: 6 })), 0, 0.18, 0); break;
    case "hammer": add(B(0.04, 0.34, 0.04, "#8a5a32"), 0, -0.12, 0); add(B(0.16, 0.06, 0.06, "#69645e"), 0, 0.04, 0); break;
    case "scorecard": add(B(0.35, 0.3, 0.02, "#fffdf8"), 0, 0.15, 0); add(B(0.2, 0.18, 0.025, col || "#ff5b4a"), 0, 0.15, 0.003); add(B(0.03, 0.2, 0.03, "#8a5a32"), 0, -0.08, 0); break;
    case "drink": add(M(new THREE.SphereGeometry(0.1, 8, 6), own(col || "#8a5a32")), 0, 0.08, 0); add(C(0.008, 0.008, 0.18, "#ff8fb8", 4), 0.03, 0.2, 0, 0, 0, 0.3); break;
    default: throw new Error(`unknown prop "${kind}"`);
  }
  g.traverse((m) => { if (m.isMesh && m.castShadow === undefined) m.castShadow = true; });
  return { g, anim, tip };
}
// genhaha:75737766697d
