// wc-lib.js — woodcut kit, shared tables and drawing helpers (pure functions: no DOM, no clock, no Math.random).
// Idea: every shot is one woodblock print. The block colour is the uncut wood, light exists only where the knife removed it ("cut" colour),
// and ONE accent plate is printed on carved light to mark the single thing that matters. Everything below returns SVG path strings.
// Style grammar after the LemoLab style prompts (MIT) bundled in sarpstar/cinecode; all code written from scratch for this kit.
(function (K) {
  const W = 1080, H = 1920;
  K.W = W; K.H = H;
  K.BLOCK = { x0: 70, x1: 1010, y0: 150, y1: 1290, cx: 540, cy: 765 };   // the printed block; the paper margin below it carries the subtitle

  // ---- palettes: one field (`palette`) re-prints the whole clip ----
  K.PALETTES = {
    ink: { block: "#15110e", cut: "#eee4cc", margin: "#eee4cc", accent: "#c4561f", sub: "#15110e", hi: "#b4481a", fiber: "#7a6a4a", note: "black block on cream paper, copper plate" },
    vermilion: { block: "#b5301b", cut: "#f1e6cf", margin: "#f1e6cf", accent: "#f2b632", sub: "#2b0f0a", hi: "#b5301b", fiber: "#8a5a3a", note: "red-orange block on cream paper, saffron plate" },
    prussian: { block: "#14305a", cut: "#e9e3d0", margin: "#e9e3d0", accent: "#e0a03a", sub: "#0f2547", hi: "#9a5a10", fiber: "#5a6a80", note: "Prussian blue block on cream paper, ochre plate" },
    night: { block: "#070d18", cut: "#d7e0e4", margin: "#151d2b", accent: "#f2b84b", sub: "#e8e2cf", hi: "#f2b84b", fiber: "#34445c", note: "near-black blue block, moonlight cuts, dark blue margin, lamp-gold plate" },
  };

  // ---- cameras (over the block; the paper margin never moves). s = scale, x / y = shift [from, to]; par = parallax strength; shake = damped jolt on the cut ----
  K.CAMS = {
    still: { note: "no movement" },
    drift: { s: [1, 1.06], x: [0, -14], note: "slow push with a little sideways drift (default)" },
    push: { s: [1, 1.16], y: [0, -24], note: "push in toward the centre" },
    pull: { s: [1.18, 1], y: [-24, 0], note: "pull back to reveal" },
    pan: { s: [1.14, 1.14], par: -1, note: "parallax pan, near things move more than far things (content slides left)" },
    "pan-back": { s: [1.14, 1.14], par: 1, note: "parallax pan the other way (content slides right)" },
    rise: { s: [1.12, 1.12], y: [70, -70], note: "tilt up the picture" },
    shake: { s: [1, 1.05], shake: 1, note: "hard cut with a damped jolt, then a slow push (for a scare)" },
  };

  // ---- small numeric helpers ----
  K.r1 = (n) => Math.round(n * 10) / 10;
  const r1 = K.r1;
  K.mulberry = (a) => () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  K.hash = (str) => { let h = 2166136261; for (const c of String(str)) { h ^= c.codePointAt(0); h = Math.imul(h, 16777619); } return h >>> 0; };
  K.esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  const pt = (p) => `${r1(p[0])} ${r1(p[1])}`;
  K.pt = pt;

  // ---- path builders (absolute M L C Q Z only, always "x y" pairs, so transform() can map every number pair) ----
  K.poly = (pts, close = true) => "M" + pts.map(pt).join("L") + (close ? "Z" : "");
  K.circ = (x, y, r) => { const k = 0.5523 * r; return `M${pt([x + r, y])}C${pt([x + r, y + k])} ${pt([x + k, y + r])} ${pt([x, y + r])}C${pt([x - k, y + r])} ${pt([x - r, y + k])} ${pt([x - r, y])}C${pt([x - r, y - k])} ${pt([x - k, y - r])} ${pt([x, y - r])}C${pt([x + k, y - r])} ${pt([x + r, y - k])} ${pt([x + r, y])}Z`; };
  K.ell = (x, y, rx, ry) => { const kx = 0.5523 * rx, ky = 0.5523 * ry; return `M${pt([x + rx, y])}C${pt([x + rx, y + ky])} ${pt([x + kx, y + ry])} ${pt([x, y + ry])}C${pt([x - kx, y + ry])} ${pt([x - rx, y + ky])} ${pt([x - rx, y])}C${pt([x - rx, y - ky])} ${pt([x - kx, y - ry])} ${pt([x, y - ry])}C${pt([x + kx, y - ry])} ${pt([x + rx, y - ky])} ${pt([x + rx, y])}Z`; };
  K.rect = (x, y, w, h) => `M${pt([x, y])}L${pt([x + w, y])}L${pt([x + w, y + h])}L${pt([x, y + h])}Z`;
  // smooth curve through points (Catmull-Rom as cubic Béziers)
  K.smooth = (pts, closed = false) => {
    const n = pts.length; if (n < 3) return K.poly(pts, closed);
    const g = (i) => (closed ? pts[(i + n) % n] : pts[Math.max(0, Math.min(n - 1, i))]);
    let d = "M" + pt(pts[0]); const last = closed ? n : n - 1;
    for (let i = 0; i < last; i++) { const p0 = g(i - 1), p1 = g(i), p2 = g(i + 1), p3 = g(i + 2); d += `C${pt([p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6])} ${pt([p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6])} ${pt(p2)}`; }
    return d + (closed ? "Z" : "");
  };
  K.arcPts = (cx, cy, r, a0, a1, n = 10) => { const p = []; for (let i = 0; i <= n; i++) { const a = a0 + ((a1 - a0) * i) / n; p.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]); } return p; };

  // one knife cut: blunt entry, tapered exit, chipped edge, slight bow (local coordinates). w = width at the entry. r = seeded random.
  K.blade = (x1, y1, x2, y2, w, r) => {
    const dx = x2 - x1, dy = y2 - y1, L = Math.hypot(dx, dy) || 1, nx = -dy / L, ny = dx / L, bow = (r() - 0.5) * L * 0.05, j = () => (r() - 0.5) * w * 0.24;
    const P = (t, k) => [x1 + dx * t + nx * ((w * k) / 2 + bow * Math.sin(Math.PI * t)) + j(), y1 + dy * t + ny * ((w * k) / 2 + bow * Math.sin(Math.PI * t)) + j()];
    return "M" + [P(0, -1), P(0, 1), P(0.3, 0.95), P(0.62, 0.62), P(1, 0), P(0.62, -0.62), P(0.3, -0.95)].map(pt).join("L") + "Z";
  };
  // ragged block edge (ink never makes a clean rectangle)
  K.ragged = (x0, y0, x1, y1, r, amp = 7, step = 26) => {
    const pts = [], run = (ax, ay, bx, by) => { const n = Math.max(2, Math.round(Math.hypot(bx - ax, by - ay) / step)); for (let i = 0; i < n; i++) { const t = i / n; pts.push([ax + (bx - ax) * t + (r() - 0.5) * amp * 2, ay + (by - ay) * t + (r() - 0.5) * amp * 2]); } };
    run(x0, y0, x1, y0); run(x1, y0, x1, y1); run(x1, y1, x0, y1); run(x0, y1, x0, y0);
    return "M" + pts.map(pt).join("L") + "Z";
  };
  // map every "x y" pair of a path string through X / Y
  K.xform = (d, X, Y) => d.replace(/(-?\d*\.?\d+)[ ,]+(-?\d*\.?\d+)/g, (m, a, b) => `${r1(X(+a))} ${r1(Y(+b))}`);

  // text width estimate (Thai marks above / below take no width); used for fitting and by the validator
  K.textW = (s, size) => { let w = 0; for (const ch of String(s)) { const c = ch.codePointAt(0); w += c === 0xe31 || (c >= 0xe34 && c <= 0xe3a) || (c >= 0xe47 && c <= 0xe4e) ? 0 : c < 0x80 ? (/[A-Z0-9]/.test(ch) ? 0.66 : ch === " " ? 0.3 : 0.56) * size : 0.6 * size; } return w; };

  // ---- the drawing context a piece receives. T = { x, y, s, f } (position of the piece origin, scale, f = -1 mirrors). Every part is baked into frame coordinates
  //      so the engine can animate each one around a point (svgOrigin) without any parent transform. ----
  K.makeCtx = (T, pal, R, out) => {
    const s = T.s, f = T.f, X = (x) => T.x + x * s * f, Y = (y) => T.y + y * s, D = (d) => K.xform(d, X, Y);
    const c = {
      pal, R, s, f, BLOCK: pal.block, CUT: pal.cut, ACC: pal.accent, D, X, Y,
      poly: K.poly, circ: K.circ, ell: K.ell, rect: K.rect, smooth: K.smooth, arcPts: K.arcPts,
      // add one part. o: t (s after the piece starts), d (grow time), m: "rise" | "pop" | "grow" | "fade", ox / oy (local origin of the grow)
      put(svg, o = {}) { out.push({ svg, t: o.t || 0, d: o.d ?? 0.35, mode: o.m || "rise", ox: X(o.ox ?? 0), oy: Y(o.oy ?? 0) }); },
      fill(d, col, o) { c.put(`<path d="${D(d)}" fill="${col}"/>`, o); },
      line(d, w, col, o) { c.put(`<path d="${D(d)}" fill="none" stroke="${col}" stroke-width="${r1(Math.max(1.5, w * s))}" stroke-linecap="round" stroke-linejoin="round"/>`, o); },
      sil(d, o) { c.put(`<path d="${D(d)}" fill="${pal.block}" stroke="${pal.cut}" stroke-width="${r1(Math.max(2.4, 3.2 * s))}" stroke-linejoin="round"/>`, o); },
      cutf(d, o) { c.fill(d, pal.cut, o); },
      accf(d, o) { c.fill(d, pal.accent, o); },
      // a line with a light halo (a branch, a rope) so it reads on the block
      ol(d, w, o) { c.put(`<path d="${D(d)}" fill="none" stroke="${pal.cut}" stroke-width="${r1(Math.max(2, (w + 5) * s))}" stroke-linecap="round" stroke-linejoin="round"/><path d="${D(d)}" fill="none" stroke="${pal.block}" stroke-width="${r1(Math.max(1.2, w * s))}" stroke-linecap="round" stroke-linejoin="round"/>`, o); },
      // one knife cut (cut colour unless col is given); grows out from its start point
      b(x1, y1, x2, y2, w, o, col) { c.put(`<path d="${D(K.blade(x1, y1, x2, y2, w, R))}" fill="${col || pal.cut}"/>`, { m: "grow", ox: x1, oy: y1, d: 0.2, ...(o || {}) }); },
      // n knife cuts scattered inside a box (texture): len = [min, max], ang in degrees (0 = horizontal)
      rake(x, y, w, h, n, ang, len, wd, o, col) { for (let i = 0; i < n; i++) { const px = x + R() * w, py = y + R() * h, L = len[0] + R() * (len[1] - len[0]), a = ((ang + (R() - 0.5) * 10) * Math.PI) / 180; c.b(px, py, px + Math.cos(a) * L, py + Math.sin(a) * L, wd * (0.7 + R() * 0.6), { ...(o || {}), t: ((o && o.t) || 0) + i * 0.012 }, col); } },
      // radial knife cuts from (x, y)
      burst(x, y, n, r0, len, wd, o, col, a0 = 0, a1 = Math.PI * 2) { for (let i = 0; i < n; i++) { const a = a0 + (i / n) * (a1 - a0) + (R() - 0.5) * 0.06, q = r0 + R() * 14, L = len * (0.45 + R() * 0.75); c.b(x + Math.cos(a) * q, y + Math.sin(a) * q, x + Math.cos(a) * (q + L), y + Math.sin(a) * (q + L), wd * (0.5 + R() * 0.7), { ...(o || {}), t: ((o && o.t) || 0) + R() * 0.5 }, col); } },
    };
    return c;
  };
})((typeof window !== "undefined" ? (window.WCK = window.WCK || {}) : {}));
// genhaha:60dfda321e59
