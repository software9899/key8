// Adapted from sloemo01/diorama (MIT) — the fit-distance solve of templates/camera.js (binary search on fit points with fill margins). See CREDITS.md.
// diorama-camera.mjs — pure camera math for diorama-3d (no three.js), shared by the page (diorama-stage.mjs) and node (diorama-lint.mjs).
// Ours: camera presets + moves from data, 9:16 portrait fit, and the camera guard: a camera may never sit inside a prop (the zombie POC parapet
// filled the frame) — it is slid toward its target until it is outside every prop box, or raised when that is not possible.
const D2R = Math.PI / 180;
export const smooth = (x) => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x));
const EASE = { smooth, linear: (x) => Math.max(0, Math.min(1, x)), in: (x) => Math.max(0, Math.min(1, x)) ** 3, out: (x) => 1 - (1 - Math.max(0, Math.min(1, x))) ** 3 };
const lerp = (a, b, f) => a + (b - a) * f;
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norm = (a) => { const l = Math.hypot(...a) || 1; return a.map((v) => v / l); };

export const orbitDir = (az, el) => [Math.cos(el * D2R) * Math.sin(az * D2R), Math.sin(el * D2R), Math.cos(el * D2R) * Math.cos(az * D2R)];
export const orbitPos = (tg, az, el, dist) => { const d = orbitDir(az, el); return [tg[0] + d[0] * dist, tg[1] + d[1] * dist, tg[2] + d[2] * dist]; };

// smallest distance at which every fit point lies inside fillX / fillY of the frame (portrait aspect 0.5625)
export function fitDistance(points, tg, az, el, fov, { aspect = 9 / 16, fillX = 0.9, fillY = 0.8 } = {}) {
  const dir = orbitDir(az, el), right = norm(cross([0, 1, 0], dir)), up = norm(cross(dir, right)), tanHalf = Math.tan((fov * D2R) / 2);
  const fits = (d) => points.every((q) => { const p = sub(q, tg), depth = d - dot(p, dir); if (depth < 0.4) return false;
    return Math.abs(dot(p, right) / (depth * tanHalf * aspect)) <= fillX && Math.abs(dot(p, up) / (depth * tanHalf)) <= fillY; });
  let lo = 2, hi = 400; for (let i = 0; i < 48; i++) { const m = (lo + hi) / 2; if (fits(m)) hi = m; else lo = m; } return hi;
}
export const slabFitPoints = (slab, extraTop = 3) => { const w = slab.w / 2, d = slab.d / 2, y = -(slab.depth || 0.7); const pts = [];
  for (const x of [-w, w]) for (const z of [-d, d]) { pts.push([x, 0, z]); pts.push([x, y, z]); } pts.push([0, extraTop, 0]); return pts; };

// world AABB of a catalog prop placed at [x, z] (or [x, y, z]) with yaw (degrees) and scale
export function propBox(p, catalog, pad = 0) {
  const c = catalog[p.kind]; if (!c) return null; const s = p.scale || 1, [w, h, d] = c.size.map((v) => v * s), yaw = (p.yaw || 0) * D2R;
  const hx = (Math.abs(Math.cos(yaw)) * w + Math.abs(Math.sin(yaw)) * d) / 2, hz = (Math.abs(Math.sin(yaw)) * w + Math.abs(Math.cos(yaw)) * d) / 2;
  const at = p.at || [0, 0], x = at[0], y = at.length === 3 ? at[1] : 0, z = at[at.length - 1];
  return { name: p.id || p.kind, kind: p.kind, solid: c.solid !== false, min: [x - hx - pad, y - pad, z - hz - pad], max: [x + hx + pad, y + h + pad, z + hz + pad] };
}
export const inBox = (q, b) => q[0] > b.min[0] && q[0] < b.max[0] && q[1] > b.min[1] && q[1] < b.max[1] && q[2] > b.min[2] && q[2] < b.max[2];
// first box crossed by the segment a→b (slab test); returns { name, f } with f = fraction along the segment, or null
export function segmentHit(a, b, boxes) {
  let best = null; const d = sub(b, a);
  for (const bx of boxes) { if (!bx.solid) continue; let t0 = 0, t1 = 1, ok = true;
    for (let i = 0; i < 3 && ok; i++) { if (Math.abs(d[i]) < 1e-9) { if (a[i] <= bx.min[i] || a[i] >= bx.max[i]) ok = false; continue; }
      let ta = (bx.min[i] - a[i]) / d[i], tb = (bx.max[i] - a[i]) / d[i]; if (ta > tb) [ta, tb] = [tb, ta]; t0 = Math.max(t0, ta); t1 = Math.min(t1, tb); if (t0 > t1) ok = false; }
    if (ok && (!best || t0 < best.f)) best = { name: bx.name, f: t0 }; }
  return best;
}
// guard: camera inside a solid prop box → slide it toward the target until outside (max 85 % of the way), else raise it.
export function guardCamera(pos, tg, boxes, margin = 0.25) {
  const padded = boxes.filter((b) => b.solid).map((b) => ({ ...b, min: b.min.map((v) => v - margin), max: b.max.map((v) => v + margin) }));
  const inside = (q) => padded.find((b) => inBox(q, b));
  const hit = inside(pos); if (!hit) return { pos, moved: null };
  for (let f = 0.02; f <= 0.85; f += 0.02) { const q = pos.map((v, i) => lerp(v, tg[i], f)); if (!inside(q)) return { pos: q, moved: hit.name, how: `slid ${Math.round(f * 100)}% toward the target` }; }
  for (let dy = 0.25; dy <= 12; dy += 0.25) { const q = [pos[0], pos[1] + dy, pos[2]]; if (!inside(q)) return { pos: q, moved: hit.name, how: `raised ${dy.toFixed(2)} m` }; }
  return { pos, moved: hit.name, how: "could not get out" };
}

// evaluate a shot camera at shot time u (0 … D). spec = string preset name or { preset, move, tg, follow, az, el, dist, fov, oy, to, amount, shake, t0, t1, ease }
// ctx: { presets, slab, follow(name, u) → [x, y, z] | null, centre: [x, y, z] }
export function shotCam(spec, u, D, ctx) {
  const S = typeof spec === "string" ? { preset: spec } : { ...(spec || {}) };
  const P = { ...(ctx.presets[S.preset || "hero"] || ctx.presets.hero) };
  let az = S.az ?? P.az, el = S.el ?? P.el, fov = S.fov ?? P.fov, oy = S.oy ?? P.oy ?? 0;
  const fol = S.follow ? ctx.follow(S.follow, S.move === "track" ? u : 0) : null;
  let tg = S.tg ? S.tg.slice() : fol ? [fol[0], fol[1] + 1.0, fol[2]] : (ctx.centre || [0, 0.6, 0]).slice();
  let dist = S.dist ?? P.dist;
  if (dist === "fit") dist = fitDistance(slabFitPoints(ctx.slab), tg, az, el, fov);
  const t0 = typeof S.t0 === "number" ? S.t0 : 0, t1 = typeof S.t1 === "number" ? S.t1 : D, k = (EASE[S.ease] || smooth)((u - t0) / Math.max(0.01, t1 - t0));
  const amt = S.amount;
  switch (S.move || "still") {
    case "push": dist *= 1 - (amt ?? 0.15) * k; break;
    case "pull": dist *= 1 - (amt ?? 0.15) * (1 - k); break;
    case "orbit": az += (amt ?? 18) * k; break;
    case "rise": el += (amt ?? 10) * k; break;
    case "drop": el -= (amt ?? 10) * k; break;
    case "pan": tg[0] += (amt ?? 1.5) * (k - 0.5); break;
    case "to": { const T = S.to || {}; if (T.az != null) az = lerp(az, T.az, k); if (T.el != null) el = lerp(el, T.el, k); if (T.fov != null) fov = lerp(fov, T.fov, k);
      if (T.dist != null) dist = lerp(dist, T.dist === "fit" ? fitDistance(slabFitPoints(ctx.slab), tg, az, el, fov) : T.dist, k);
      if (T.tg) tg = tg.map((v, i) => lerp(v, T.tg[i], k)); break; }
    default: break;
  }
  const shake = S.move === "shake" ? (amt ?? 0.04) : S.shake || 0;
  return { tg, az, el, dist, fov, oy, shake, pos: orbitPos(tg, az, el, dist) };
}
// genhaha:75737766697d
