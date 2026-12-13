// Adapted from sloemo01/diorama (MIT) — ideas from templates/stage.js (keyed scalar curve keysAt, "place keeps the contact shadow glued"),
// templates/lighting.js (sun + soft PCF shadow sized to the slab, hemisphere + cool fill) and the look contract (clipped slab edge, contact
// shadows under every figure and prop). See CREDITS.md.
// diorama-stage.mjs — ours for 9:16 video: the slab with an edge cut (strata sides, optional pool hole), world clip planes on the slab edge,
// set building from data (diorama-data.mjs SETS + PROPS), moods (light rig per shot), and applying a camera pose with the camera guard.
import * as THREE from "three";
import { buildProp } from "./diorama-props.mjs";
import { propBox, guardCamera, segmentHit } from "./diorama-camera.mjs";

const D2R = Math.PI / 180;
export const smooth = (x) => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x));
// keyed scalar: [[t, value, ease?], …] (ease "smooth" | "in" | "out" | "linear" applies to the segment that ENDS at that key)
export function keysAt(t, keys) {
  if (t <= keys[0][0]) return keys[0][1];
  for (let i = 1; i < keys.length; i++) { const [t1, v1, e = "smooth"] = keys[i]; if (t <= t1) { const [t0, v0] = keys[i - 1], u = Math.max(0, Math.min(1, (t - t0) / Math.max(1e-4, t1 - t0)));
    const k = e === "out" ? 1 - (1 - u) ** 3 : e === "in" ? u ** 3 : e === "linear" ? u : smooth(u); return v0 + (v1 - v0) * k; } }
  return keys[keys.length - 1][1];
}

const canvasTex = (w, h, draw) => { const c = document.createElement("canvas"); c.width = w; c.height = h; draw(c.getContext("2d")); const t = new THREE.CanvasTexture(c);
  t.magFilter = t.minFilter = THREE.NearestFilter; t.generateMipmaps = false; t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };
const shade = (hex, f) => { const c = new THREE.Color(hex); c.multiplyScalar(f); return "#" + c.getHexString(); };

// slab: { w, d, depth, top, side, tile?, road?, hole?: { x, z, w, d, depth, wall } } → group (top face y = 0)
export function buildSlab(T, S) {
  const g = new THREE.Group(), W = S.w, Dd = S.d, H = S.depth || 0.7;
  const topTex = S.tile ? canvasTex(16, 16, (x) => { x.fillStyle = S.top; x.fillRect(0, 0, 16, 16); x.fillStyle = shade(S.top, 0.94); x.fillRect(0, 15, 16, 1); x.fillRect(15, 0, 1, 16); }) : null;
  if (topTex) topTex.repeat.set(1, 1);
  // sides: two flat bands only (four strata + lighting made the zombie POC slab sides stipple under the dither)
  const sideTex = canvasTex(8, 32, (x) => { x.fillStyle = S.side; x.fillRect(0, 0, 8, 10); x.fillStyle = shade(S.side, 0.8); x.fillRect(0, 10, 8, 22); });
  const topMat = new THREE.MeshStandardMaterial({ color: topTex ? "#ffffff" : S.top, map: topTex, roughness: 0.9, flatShading: true });
  const sideMat = new THREE.MeshStandardMaterial({ color: "#ffffff", map: sideTex, roughness: 1, flatShading: true });
  const piece = (x0, x1, z0, z1, top = 0, bottom = -H) => { const w = x1 - x0, d = z1 - z0, h = top - bottom; if (w <= 0.001 || d <= 0.001) return;
    const geo = new THREE.BoxGeometry(w, h, d); const uv = geo.attributes.uv;           // top UVs in metres (1 tile = 1 m), sides: strata stretched over the depth
    for (let f = 0; f < 6; f++) for (let k = 0; k < 4; k++) { const i = f * 4 + k; if (f === 2 || f === 3) uv.setXY(i, uv.getX(i) * w, uv.getY(i) * d); else uv.setXY(i, uv.getX(i) * (f < 2 ? d : w) / 2, uv.getY(i)); }
    const m = new THREE.Mesh(geo, [sideMat, sideMat, topMat, sideMat, sideMat, sideMat]); m.position.set((x0 + x1) / 2, (top + bottom) / 2, (z0 + z1) / 2); m.receiveShadow = true; m.castShadow = true; g.add(m); };
  const hx = W / 2, hz = Dd / 2;
  if (S.hole) { const o = S.hole, a = o.x - o.w / 2, b = o.x + o.w / 2, c = o.z - o.d / 2, e = o.z + o.d / 2;
    piece(-hx, hx, -hz, c); piece(-hx, hx, e, hz); piece(-hx, a, c, e); piece(b, hx, c, e); piece(a, b, c, e, -o.depth, -H - 0.001);
    const wall = new THREE.MeshStandardMaterial({ color: o.wall || "#67bfc4", roughness: 0.6, flatShading: true, side: THREE.DoubleSide });
    const lip = new THREE.MeshStandardMaterial({ color: "#fffdf8", roughness: 0.6, flatShading: true });
    for (const [px, pz, w, d] of [[o.x, c + 0.01, o.w, 0.02], [o.x, e - 0.01, o.w, 0.02], [a + 0.01, o.z, 0.02, o.d], [b - 0.01, o.z, 0.02, o.d]]) {
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, o.depth, d), wall); m.position.set(px, -o.depth / 2, pz); m.receiveShadow = true; g.add(m);
      const l = new THREE.Mesh(new THREE.BoxGeometry(w + (d < 0.1 && w > 0.1 ? 0.24 : 0.24), 0.06, d + 0.24), lip); l.position.set(px, 0.03, pz); l.receiveShadow = true; l.castShadow = true; g.add(l); }
  } else piece(-hx, hx, -hz, hz);
  if (S.road) {   // street: sidewalk strip, curb, lane marks, crossing
    const walk = new THREE.MeshStandardMaterial({ color: "#9e978c", roughness: 1, flatShading: true });
    const sw = new THREE.Mesh(new THREE.BoxGeometry(W, 0.14, 1.5), walk); sw.position.set(0, 0.07, -1.65); sw.receiveShadow = true; g.add(sw);
    const sw2 = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.14, 3.4), walk); sw2.position.set(4.9, 0.07, -4.1); sw2.receiveShadow = true; g.add(sw2);
    const behind = new THREE.Mesh(new THREE.BoxGeometry(W, 0.14, hz - 2.4), walk); behind.position.set(0, 0.07, -(hz + 2.4) / 2); behind.receiveShadow = true; g.add(behind);
    for (let i = 0; i < 6; i++) { const m = T.box(1.0, 0.012, 0.14, "#d9d1c3"); m.position.set(-5 + i * 2, 0.008, 2.6); g.add(m); }
    for (let i = 0; i < 6; i++) { const m = T.box(0.42, 0.012, 2.4, "#f2ece0"); m.position.set(-3.0 + i * 0.75, 0.009, 4.6); g.add(m); }
  }
  return g;
}

// world clip planes on the slab edges (look contract: the slab is a window; anything crossing the edge is cut)
export const slabClip = (S) => [new THREE.Plane(new THREE.Vector3(-1, 0, 0), S.w / 2), new THREE.Plane(new THREE.Vector3(1, 0, 0), S.w / 2),
  new THREE.Plane(new THREE.Vector3(0, 0, -1), S.d / 2), new THREE.Plane(new THREE.Vector3(0, 0, 1), S.d / 2)];

let shadowTexCache = null;
const contactShadow = (w, d, opacity = 0.5) => { if (!shadowTexCache) shadowTexCache = (() => { const c = document.createElement("canvas"); c.width = c.height = 64; const x = c.getContext("2d");
  const gr = x.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, "rgba(0,0,0,1)"); gr.addColorStop(0.55, "rgba(0,0,0,0.45)"); gr.addColorStop(1, "rgba(0,0,0,0)"); x.fillStyle = gr; x.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); })();
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshBasicMaterial({ map: shadowTexCache, transparent: true, opacity, depthWrite: false })); m.rotation.x = -Math.PI / 2; m.position.y = 0.014; m.renderOrder = 1; return m; };

// a placed prop list → { group, items: [{ id, kind, g, anim, tip, box }], boxes }
export function placeProps(T, list, catalog, { hole = null, waterY = 0 } = {}) {
  const group = new THREE.Group(), items = [], boxes = [];
  list.forEach((p, i) => {
    const at = p.at || [0, 0], x = at[0], y = at.length === 3 ? at[1] : 0, z = at[at.length - 1];
    const inHole = hole && Math.abs(x - hole.x) < hole.w / 2 && Math.abs(z - hole.z) < hole.d / 2;
    const b = buildProp(T, p.kind, { color: p.color, waterY: inHole ? waterY : 0, spin: p.spin, seed: i * 1.7, scale: p.scale });
    b.g.position.set(x, y, z); b.g.rotation.y = (p.yaw || 0) * D2R; if (p.scale && p.kind !== "pool-water") b.g.scale.setScalar(p.scale);
    const c = catalog[p.kind];
    if (c && c.solid !== false && !c.hold && !inHole && y === 0) { const [w, , d] = c.size; const s = contactShadow(w * 1.15 * (p.scale || 1), d * 1.15 * (p.scale || 1), 0.42); s.position.set(x, 0.014, z); s.rotation.z = -(p.yaw || 0) * D2R; group.add(s); }
    group.add(b.g);
    const box = propBox(p, catalog); if (box) { box.name = p.id || `${p.kind}#${i}`; boxes.push(box); }
    items.push({ id: p.id || `${p.kind}#${i}`, kind: p.kind, g: b.g, anim: b.anim, tip: b.tip, box, inHole });
  });
  return { group, items, boxes };
}

export function applyMood(T, post, m, extra = {}) {
  post.set({ top: m.top, mid: m.mid, bot: m.bot, inkC: m.ink, glow: extra.glow || [0.5, 0.8, 0.1, 0], glowC: extra.glowC || "#ff5a3c" });
  T.hemi.color.setHex(m.hemi[0]); T.hemi.groundColor.setHex(m.hemi[1]); T.hemi.intensity = m.hemi[2];
  T.key.color.setHex(m.key[0]); T.key.intensity = m.key[1]; T.key.position.set(...m.key[2]);
  T.fill.color.setHex(m.fill[0]); T.fill.intensity = m.fill[1]; T.rim.color.setHex(m.rim[0]); T.rim.intensity = m.rim[1]; T.amb.intensity = m.amb;
}

// camera pose { pos, tg, fov, oy, shake } → T.cam, with the guard (boxes = visible solid prop boxes). Returns the guard result (moved: prop name | null).
export function applyCamera(T, c, boxes, t) {
  const g = guardCamera(c.pos, c.tg, boxes);
  const cam = T.cam; cam.position.set(...g.pos); cam.lookAt(...c.tg);
  if (c.shake) { cam.position.x += Math.sin(t * 41) * c.shake; cam.position.y += Math.cos(t * 37) * c.shake * 0.7; }
  const dist = Math.hypot(g.pos[0] - c.tg[0], g.pos[1] - c.tg[1], g.pos[2] - c.tg[2]);
  cam.fov = c.fov; cam.near = dist > 20 ? dist * 0.2 : 0.08; cam.far = dist * 4 + 60;
  cam.setViewOffset(1080, 1920, 0, (c.oy || 0) * 1920, 1080, 1920); cam.updateProjectionMatrix();
  const block = segmentHit(g.pos, c.tg, boxes);
  return { ...g, block: block && block.f < 0.5 ? block.name : null };
}
// genhaha:75737766697d
