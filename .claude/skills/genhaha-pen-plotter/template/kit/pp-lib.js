// pp-lib.js — pen-plotter geometry: seeded PRNG, polylines, even-odd hatch fills, hand wobble, glyph outlines (opentype.js).
// Everything a plotter draws is a polyline [[x, y], …] in the 1080×1920 frame. Pure functions only (no DOM, no clock, no Math.random).
(function (K) {
  const W = 1080, H = 1920, TAU = Math.PI * 2, D2R = Math.PI / 180;
  const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const smooth = (k) => { k = clamp(k); return k * k * (3 - 2 * k); };
  const easeIO = (k) => { k = clamp(k); return k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2; };
  function rng(seed) { let s = (seed >>> 0) || 1; return () => { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; return ((s >>> 0) % 1000003) / 1000003; }; }
  const hash = (str) => { let h = 2166136261; for (const c of String(str)) { h ^= c.codePointAt(0); h = Math.imul(h, 16777619); } return h >>> 0; };

  // ---- pens (ink colours), papers, hatch fills, cameras: every name the data may use ----
  const PENS = { black: "#1c1d26", red: "#c23a2f", blue: "#21449c", green: "#1f7a4a", orange: "#d9731a", purple: "#5b3a8e", brown: "#7a4a24" };
  const PAPERS = {
    cream: { a: "#f5efe3", b: "#ebe2d1", fib: [120, 100, 70], vig: 0.22 },
    white: { a: "#fbfaf6", b: "#f1eee8", fib: [140, 130, 120], vig: 0.14 },
    grid: { a: "#f7f5ee", b: "#eeeae0", fib: [140, 130, 120], vig: 0.16, grid: 40 },
    dots: { a: "#f7f4ec", b: "#ede8dc", fib: [140, 130, 120], vig: 0.16, dots: 40 },
    kraft: { a: "#dcc39a", b: "#c9aa7b", fib: [90, 60, 30], vig: 0.26 },
  };
  // fill: name or { ang (deg), gap (px), cross: true }
  const FILLS = {
    none: null, hatch: [{ ang: 45, gap: 10 }], light: [{ ang: 45, gap: 17 }], dense: [{ ang: 45, gap: 6 }],
    cross: [{ ang: 45, gap: 12 }, { ang: -45, gap: 12 }], h: [{ ang: 0, gap: 9 }], v: [{ ang: 90, gap: 10 }], back: [{ ang: -45, gap: 10 }],
    solid: [{ ang: 45, gap: 4 }, { ang: -45, gap: 4 }],
  };
  const fillSpec = (f) => {
    if (f == null || f === false || f === "none") return null;
    if (typeof f === "string") return FILLS[f] || null;
    if (typeof f === "object") { const g = Math.max(3, +f.gap || 10), a = +f.ang || 0; return f.cross ? [{ ang: a, gap: g }, { ang: a + 90, gap: g }] : [{ ang: a, gap: g }]; }
    return null;
  };
  const CAMS = {
    drift: { from: { z: 1.0 }, to: { z: 1.035 } }, still: { from: {}, to: {} }, push: { from: { z: 1.0 }, to: { z: 1.09 } },
    "push-slow": { from: { z: 1.0 }, to: { z: 1.05 } }, pull: { from: { z: 1.1 }, to: { z: 1.0 } },
    "tilt-up": { from: { y: 1040, z: 1.08 }, to: { y: 880, z: 1.08 } }, "tilt-down": { from: { y: 880, z: 1.08 }, to: { y: 1040, z: 1.08 } },
  };

  // ---- basic curves (all return point lists) ----
  const circle = (cx, cy, r, a0 = 0, n = 0) => { n = n || Math.max(20, Math.min(160, Math.round(r * 0.6))); const p = []; for (let i = 0; i <= n; i++) { const a = a0 + (i / n) * TAU; p.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]); } return p; };
  const ellipse = (cx, cy, rx, ry, rot = 0, a0 = 0, n = 0) => { n = n || Math.max(24, Math.min(160, Math.round(Math.max(rx, ry) * 0.6))); const c = Math.cos(rot), s = Math.sin(rot), p = []; for (let i = 0; i <= n; i++) { const a = a0 + (i / n) * TAU, x = Math.cos(a) * rx, y = Math.sin(a) * ry; p.push([cx + x * c - y * s, cy + x * s + y * c]); } return p; };
  const arc = (cx, cy, r, a0, a1, n = 0) => { n = n || Math.max(8, Math.round(Math.abs(a1 - a0) * r * 0.1)); const p = []; for (let i = 0; i <= n; i++) { const a = a0 + ((a1 - a0) * i) / n; p.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]); } return p; };
  const rect = (x, y, w, h, r = 0) => {
    if (!r) return [[x, y], [x + w, y], [x + w, y + h], [x, y + h], [x, y]];
    r = Math.min(r, w / 2, h / 2); const p = [];
    [[x + w - r, y + r, -Math.PI / 2], [x + w - r, y + h - r, 0], [x + r, y + h - r, Math.PI / 2], [x + r, y + r, Math.PI]].forEach(([cx, cy, a]) => p.push(...arc(cx, cy, r, a, a + Math.PI / 2, 6)));
    p.push(p[0]); return p;
  };
  const qbez = (a, c, b, n = 16) => { const p = []; for (let i = 0; i <= n; i++) { const t = i / n, u = 1 - t; p.push([u * u * a[0] + 2 * u * t * c[0] + t * t * b[0], u * u * a[1] + 2 * u * t * c[1] + t * t * b[1]]); } return p; };
  const cbez = (a, c1, c2, b, n = 20) => { const p = []; for (let i = 0; i <= n; i++) { const t = i / n, u = 1 - t; p.push([u ** 3 * a[0] + 3 * u * u * t * c1[0] + 3 * u * t * t * c2[0] + t ** 3 * b[0], u ** 3 * a[1] + 3 * u * u * t * c1[1] + 3 * u * t * t * c2[1] + t ** 3 * b[1]]); } return p; };
  // Catmull-Rom through the points (closed → loop)
  function spline(pts, closed = false, n = 8) {
    const P = closed ? [pts[pts.length - 1], ...pts, pts[0], pts[1]] : [pts[0], ...pts, pts[pts.length - 1]], out = [];
    for (let i = 1; i < P.length - 2; i++) for (let k = 0; k < n; k++) {
      const t = k / n, t2 = t * t, t3 = t2 * t, [p0, p1, p2, p3] = [P[i - 1], P[i], P[i + 1], P[i + 2]];
      out.push([0, 1].map((j) => 0.5 * (2 * p1[j] + (-p0[j] + p2[j]) * t + (2 * p0[j] - 5 * p1[j] + 4 * p2[j] - p3[j]) * t2 + (-p0[j] + 3 * p1[j] - 3 * p2[j] + p3[j]) * t3)));
    }
    out.push(closed ? out[0] : pts[pts.length - 1]); return out;
  }
  const close = (p) => (p.length > 2 && (p[0][0] !== p[p.length - 1][0] || p[0][1] !== p[p.length - 1][1]) ? [...p, p[0]] : p);
  const polyLen = (p) => { let d = 0; for (let i = 1; i < p.length; i++) d += Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]); return d; };
  const bbox = (polys) => { let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity; for (const p of polys) for (const [x, y] of p) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; } return { x0, y0, x1, y1 }; };
  // dashes: resample every 2 px, keep the samples whose distance falls in the "on" part of each period
  const dashed = (p, on = 18, off = 12) => {
    const out = []; let cur = null, d = 0;
    const put = (x, y) => { const k = d % (on + off) < on; if (k) { if (!cur) { cur = []; out.push(cur); } cur.push([x, y]); } else cur = null; };
    put(p[0][0], p[0][1]);
    for (let i = 1; i < p.length; i++) { const [ax, ay] = p[i - 1], [bx, by] = p[i], sl = Math.hypot(bx - ax, by - ay), n = Math.max(1, Math.ceil(sl / 2)); for (let k = 1; k <= n; k++) { d += sl / n; put(ax + ((bx - ax) * k) / n, ay + ((by - ay) * k) / n); } }
    return out.filter((s) => s.length > 1);
  };

  // even-odd hatch of any set of closed contours: parallel lines at `ang` (deg) every `gap` px → segments in back-and-forth (boustrophedon) order
  function hatch(polys, ang, gap) {
    const a = -ang * D2R, c = Math.cos(a), s = Math.sin(a), rot = ([x, y]) => [x * c - y * s, x * s + y * c], back = ([x, y]) => [x * c + y * s, -x * s + y * c];
    const rp = polys.filter((p) => p.length > 2).map((p) => close(p).map(rot)); let y0 = Infinity, y1 = -Infinity;
    rp.forEach((p) => p.forEach(([, y]) => { y0 = Math.min(y0, y); y1 = Math.max(y1, y); }));
    const out = []; let flip = false;
    for (let y = y0 + gap / 2; y < y1; y += gap) {
      const xs = [];
      for (const p of rp) for (let i = 0; i < p.length - 1; i++) { const [ax, ay] = p[i], [bx, by] = p[i + 1]; if ((ay <= y) !== (by <= y)) xs.push(ax + ((y - ay) / (by - ay)) * (bx - ax)); }
      xs.sort((u, v) => u - v); const row = [];
      for (let i = 0; i + 1 < xs.length; i += 2) if (xs[i + 1] - xs[i] > 3) row.push([back([xs[i], y]), back([xs[i + 1], y])]);
      if (flip) row.reverse().forEach((sg) => sg.reverse()); flip = !flip; out.push(...row);
    }
    return out;
  }
  // resample every `step` px + smooth seeded wobble → a real pen on paper
  function wobble(pts, R, amp = 0.7, step = 7) {
    if (amp <= 0) return pts;
    const out = [], sd = R() * 100;
    for (let i = 0; i < pts.length - 1; i++) { const [ax, ay] = pts[i], [bx, by] = pts[i + 1], d = Math.hypot(bx - ax, by - ay), n = Math.max(1, Math.ceil(d / step)); for (let k = 0; k < n; k++) { const t = k / n; out.push([ax + (bx - ax) * t, ay + (by - ay) * t]); } }
    out.push(pts[pts.length - 1]);
    return out.map(([x, y], i) => [x + Math.sin(i * 0.37 + sd) * amp * 0.6 + Math.sin(i * 0.11 + sd * 2) * amp * 0.4, y + Math.cos(i * 0.29 + sd) * amp * 0.6 + Math.sin(i * 0.13 + sd * 3) * amp * 0.4]);
  }
  // greedy nearest-neighbour order (reversing open strokes when that is shorter) → short pen travel like a real plot optimiser
  function order(polys, from) {
    const left = polys.slice(), out = []; let q = from || [540, 960];
    while (left.length) {
      let bi = 0, bd = Infinity, rev = false;
      for (let i = 0; i < left.length; i++) { const p = left[i], a = p[0], b = p[p.length - 1], da = (a[0] - q[0]) ** 2 + (a[1] - q[1]) ** 2, db = (b[0] - q[0]) ** 2 + (b[1] - q[1]) ** 2; if (da < bd) { bd = da; bi = i; rev = false; } if (db < bd) { bd = db; bi = i; rev = true; } }
      const p = left.splice(bi, 1)[0], o = rev ? p.slice().reverse() : p; out.push(o); q = o[o.length - 1];
    }
    return out;
  }

  // ---- glyph outlines: opentype.js + the bold font embedded as base64 (pp-font.js) → synchronous, deterministic ----
  let FONT;
  function font() {
    if (FONT !== undefined) return FONT;
    FONT = null;
    try { const ot = (typeof opentype !== "undefined" && opentype) || (K.root && K.root.opentype), b64 = K.root ? K.root.PP_FONT_B64 : null; if (ot && b64) { const bin = atob(b64), u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); FONT = ot.parse(u.buffer); } } catch (e) { console.error("[pen-plotter] font", e); }
    return FONT;
  }
  const textWidth = (str, size) => { const F = font(); return F ? F.getAdvanceWidth(String(str), size) : String(str).length * size * 0.55; };
  // text block centred on (x, y) (y = middle of the line box), lines split at "\n", shrunk to maxW → { polys, size, box }
  function textPolys(str, o = {}) {
    const F = font(); if (!F) return { polys: [], size: 0, box: null };
    const lines = String(str).split("\n"); let size = o.size || 80;
    const maxW = o.maxW || 940, wid = Math.max(...lines.map((l) => textWidth(l, size)));
    if (wid > maxW) size *= maxW / wid;
    const lh = size * (o.lh || 1.3), align = o.align || "center", x = o.x ?? 540, y = o.y ?? 960, seg = Math.max(3, Math.min(10, Math.round(size / 14))), polys = [];
    lines.forEach((ln, li) => {
      const w = textWidth(ln, size), base = y - ((lines.length - 1) * lh) / 2 + li * lh + size * 0.36;
      const x0 = align === "left" ? x : align === "right" ? x - w : x - w / 2;
      const path = F.getPath(ln, x0, base, size); let cur = null, px = 0, py = 0;
      for (const c of path.commands) {
        if (c.type === "M") { if (cur && cur.length > 1) polys.push(cur); cur = [[c.x, c.y]]; px = c.x; py = c.y; }
        else if (c.type === "L") { cur.push([c.x, c.y]); px = c.x; py = c.y; }
        else if (c.type === "Q") { for (let i = 1; i <= seg; i++) { const t = i / seg, a = (1 - t) ** 2, b = 2 * (1 - t) * t, d = t * t; cur.push([a * px + b * c.x1 + d * c.x, a * py + b * c.y1 + d * c.y]); } px = c.x; py = c.y; }
        else if (c.type === "C") { for (let i = 1; i <= seg; i++) { const t = i / seg, a = (1 - t) ** 3, b = 3 * (1 - t) ** 2 * t, d = 3 * (1 - t) * t * t, e = t ** 3; cur.push([a * px + b * c.x1 + d * c.x2 + e * c.x, a * py + b * c.y1 + d * c.y2 + e * c.y]); } px = c.x; py = c.y; }
        else if (c.type === "Z") { if (cur && cur.length > 1) { cur.push(cur[0]); polys.push(cur); } cur = null; }
      }
      if (cur && cur.length > 1) polys.push(cur);
    });
    return { polys, size, box: polys.length ? bbox(polys) : null };
  }

  Object.assign(K, { W, H, TAU, D2R, clamp, lerp, smooth, easeIO, rng, hash, PENS, PAPERS, FILLS, fillSpec, CAMS,
    circle, ellipse, arc, rect, qbez, cbez, spline, close, polyLen, bbox, dashed, hatch, wobble, order, font, textWidth, textPolys });
})((typeof window !== "undefined" ? (window.PPK = window.PPK || {}) : {}));
if (typeof window !== "undefined") window.PPK.root = window;
// genhaha:8a088b49e74b
