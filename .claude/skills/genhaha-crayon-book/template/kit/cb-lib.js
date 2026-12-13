// cb-lib.js — crayon-book material engine (Canvas 2D, deterministic, no WebGL / blur / blend modes).
//   Paper: page-anchored tooth (value noise, 3 octaves + horizontal fibre) baked ONCE per palette, embossed, mottled, warm vignette, book-spine shade.
//   Wax: every group of crayon marks is drawn into a small scratch layer, then masked by a pre-baked TOOTH mask (destination-in):
//        HEAVY mask for outlines/lettering (almost solid, a few holes), LIGHT mask for colouring (wax only on the paper peaks).
//   ribbon(): a crayon line (hand wobble, ±15 % width, tapered ends, denser core, thin streaks, boil re-jitter, reveal along its length).
//   hatch():  colouring = back-and-forth zig-zag scribble rows with a visible gap, per-row pressure, overshoot past the outline, optional cross pass.
// Exposes window.CB (also used in node by cb-sync.mjs: nothing here touches the DOM until a canvas is asked for).
(function (K) {
  "use strict";
  const W = 1080, H = 1920, TAU = Math.PI * 2;
  const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
  const lerp = (a, b, t) => a + (b - a) * t;
  const eo = (t) => 1 - Math.pow(1 - clamp(t), 3);
  const eio = (t) => { t = clamp(t); return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };
  const back = (t) => { t = clamp(t); const c1 = 1.9, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); };
  function ih(a, b = 0) { let h = Math.imul(a | 0, 0x27d4eb2d) ^ Math.imul((b | 0) + 0x165667b1, 0x85ebca6b); h ^= h >>> 15; h = Math.imul(h, 0x2c1b3c6d); h ^= h >>> 12; h = Math.imul(h, 0x297a2d39); h ^= h >>> 15; return (h >>> 0) / 4294967296; }
  function rng(seed) { let s = (seed | 0) ^ 0x9e3779b9; return () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  function n1(x, seed) { const i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f); return lerp(ih(i, seed), ih(i + 1, seed), u) * 2 - 1; }
  const mk = (w = W, h = H) => { const c = document.createElement("canvas"); c.width = w; c.height = h; return c; };
  const ctx = (c) => c.getContext("2d");

  // ---------------------------------------------------------------- palettes: a box of ~12 crayons, outlines never black
  // slots every part may use: red orange yellow green leaf sky blue purple pink brown tan peach gray white (+ line, cap, paper, wash)
  const PALETTES = {
    classic: { name: "กล่องสีเทียนคลาสสิก", paper: [245, 240, 228], line: [46, 42, 104], cap: [46, 42, 104], wash: [92, 132, 204], accent: "red",
      c: { red: [214, 50, 44], orange: [240, 126, 40], yellow: [250, 200, 30], green: [62, 160, 70], leaf: [30, 116, 64], sky: [96, 170, 226], blue: [44, 84, 190], purple: [128, 72, 170], pink: [242, 118, 150], brown: [128, 76, 40], tan: [214, 164, 96], peach: [248, 196, 156], gray: [140, 138, 140], white: [252, 250, 244] } },
    pastel: { name: "พาสเทล", paper: [248, 243, 236], line: [96, 80, 128], cap: [86, 70, 118], wash: [170, 196, 236], accent: "pink",
      c: { red: [236, 120, 120], orange: [246, 170, 110], yellow: [248, 220, 120], green: [140, 200, 140], leaf: [96, 168, 120], sky: [150, 200, 238], blue: [120, 146, 220], purple: [184, 150, 216], pink: [246, 164, 190], brown: [176, 128, 96], tan: [228, 196, 150], peach: [250, 210, 184], gray: [176, 172, 180], white: [253, 251, 247] } },
    bedtime: { name: "ฟ้ากลางคืนก่อนนอน", paper: [238, 234, 226], line: [30, 34, 92], cap: [30, 34, 92], wash: [40, 56, 128], accent: "yellow", night: true,
      c: { red: [196, 70, 92], orange: [230, 150, 70], yellow: [252, 214, 90], green: [70, 132, 110], leaf: [36, 92, 86], sky: [112, 150, 214], blue: [52, 70, 160], purple: [110, 82, 168], pink: [222, 140, 176], brown: [112, 78, 70], tan: [196, 160, 120], peach: [236, 196, 170], gray: [130, 134, 156], white: [252, 252, 246] } },
    autumn: { name: "ฤดูใบไม้ร่วง", paper: [246, 236, 216], line: [88, 46, 28], cap: [88, 46, 28], wash: [222, 150, 80], accent: "orange",
      c: { red: [188, 52, 36], orange: [226, 112, 34], yellow: [232, 178, 40], green: [120, 140, 50], leaf: [86, 108, 40], sky: [120, 168, 190], blue: [60, 96, 140], purple: [128, 64, 96], pink: [228, 128, 112], brown: [118, 66, 32], tan: [208, 154, 84], peach: [244, 192, 140], gray: [150, 136, 120], white: [252, 246, 234] } },
  };
  const SLOTS = Object.keys(PALETTES.classic.c);
  const colOf = (pal, c) => (Array.isArray(c) ? c : c === "line" ? pal.line : c === "cap" ? pal.cap : c === "paper" ? pal.paper : c === "wash" ? pal.wash : c === "accent" ? pal.c[pal.accent] : pal.c[c] || pal.line);
  const rgba = (c, a) => `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${clamp(a, 0, 1).toFixed(3)})`;

  // ---------------------------------------------------------------- paper tooth (computed once), paper per palette, wax masks
  function vgrid(cx, cy, seed) {
    const gw = Math.ceil(W / cx) + 2, g = new Float32Array(gw * (Math.ceil(H / cy) + 2)), r = rng(seed);
    for (let i = 0; i < g.length; i++) g[i] = r();
    const out = new Float32Array(W * H), xs = new Int32Array(W), xt = new Float32Array(W);
    for (let x = 0; x < W; x++) { const f = x / cx, i = Math.floor(f), t = f - i; xs[x] = i; xt[x] = t * t * (3 - 2 * t); }
    for (let y = 0; y < H; y++) {
      const f = y / cy, j = Math.floor(f), t0 = f - j, ty = t0 * t0 * (3 - 2 * t0), r0 = j * gw, r1 = r0 + gw, o = y * W;
      for (let x = 0; x < W; x++) { const i = xs[x], tx = xt[x], a = g[r0 + i], b = g[r0 + i + 1], c = g[r1 + i], d = g[r1 + i + 1], top = a + (b - a) * tx; out[o + x] = top + (c + (d - c) * tx - top) * ty; }
    }
    return out;
  }
  let TOOTH = null, MOT = null;
  const PAPER = {}, MASK = {};
  function tooth() {
    if (TOOTH) return TOOTH;
    const o1 = vgrid(1.7, 1.7, 11), o2 = vgrid(3.6, 3.3, 12), o3 = vgrid(8, 7, 13), fb = vgrid(34, 1.9, 14);
    const T = new Float32Array(W * H); let sum = 0, sq = 0;
    for (let i = 0; i < T.length; i++) { const v = 0.42 * o1[i] + 0.3 * o2[i] + 0.16 * o3[i] + 0.12 * fb[i]; T[i] = v; sum += v; sq += v * v; }
    const m = sum / T.length, sd = Math.sqrt(Math.max(1e-9, sq / T.length - m * m));
    for (let i = 0; i < T.length; i++) T[i] = 1 / (1 + Math.exp((-1.8 * (T[i] - m)) / sd));
    const a = vgrid(190, 190, 15), b = vgrid(60, 60, 16); MOT = new Float32Array(W * H);
    for (let i = 0; i < MOT.length; i++) MOT[i] = (a[i] - 0.5) * 1.5 + (b[i] - 0.5) * 0.7;
    TOOTH = T; return T;
  }
  function paper(pal) {
    const key = pal.paper.join(",");
    if (PAPER[key]) return PAPER[key];
    const T = tooth(), c = mk(), g = ctx(c), id = g.createImageData(W, H), d = id.data, base = pal.paper;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const i = y * W + x, e = x > 0 && y > 0 && x < W - 1 && y < H - 1 ? T[i + W + 1] - T[i - W - 1] : 0;
      const dx = (x - W * 0.52) / (W * 0.62), dy = (y - H * 0.46) / (H * 0.6), vg = Math.max(0, dx * dx + dy * dy - 0.32) * 0.09;
      const spine = x < 70 ? (1 - x / 70) * (1 - x / 70) * 0.13 : 0;            // book gutter shade on the left edge
      const l = (1 + 0.022 * MOT[i]) * (1 + 0.055 * e) - vg - spine, p = i * 4;
      d[p] = base[0] * l; d[p + 1] = base[1] * (l - vg * 0.2); d[p + 2] = base[2] * (l - vg * 0.55); d[p + 3] = 255;
    }
    g.putImageData(id, 0, 0);
    return (PAPER[key] = c);
  }
  // alpha masks from the tooth: heavy = outlines/letters, light = colouring, wash = watercolour granulation
  function mask(kind) {
    if (MASK[kind]) return MASK[kind];
    const T = tooth(), c = mk(), g = ctx(c), id = g.createImageData(W, H), d = id.data;
    const [lo, hi, top] = kind === "heavy" ? [0.07, 0.3, 255] : kind === "light" ? [0.3, 0.62, 240] : [0, 1, 255];
    for (let i = 0; i < T.length; i++) {
      let a;
      if (kind === "wash") a = clamp(0.62 + 0.25 * MOT[i] + 0.22 * (T[i] - 0.5), 0.25, 0.95);
      else { const v = clamp((T[i] - lo) / (hi - lo)); a = v * v * (3 - 2 * v); }
      d[i * 4 + 3] = a * top;
    }
    g.putImageData(id, 0, 0);
    return (MASK[kind] = c);
  }

  // ---------------------------------------------------------------- geometry helpers (local coords, y down)
  const ell = (cx, cy, rx, ry, n = 30, rot = 0) => { const o = [], c = Math.cos(rot), s = Math.sin(rot); for (let i = 0; i < n; i++) { const a = (TAU * i) / n, x = Math.cos(a) * rx, y = Math.sin(a) * ry; o.push([cx + x * c - y * s, cy + x * s + y * c]); } return o; };
  const arcPts = (cx, cy, rx, ry, a0, a1, n = 24) => { const o = []; for (let i = 0; i <= n; i++) { const a = a0 + ((a1 - a0) * i) / n; o.push([cx + Math.cos(a) * rx, cy + Math.sin(a) * ry]); } return o; };
  const rect = (x, y, w, h) => [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];
  const rrect = (x, y, w, h, r, n = 5) => { r = Math.min(r, w / 2, h / 2); const o = []; [[x + w - r, y + r, -Math.PI / 2], [x + w - r, y + h - r, 0], [x + r, y + h - r, Math.PI / 2], [x + r, y + r, Math.PI]].forEach(([cx, cy, a0]) => { for (let i = 0; i <= n; i++) { const a = a0 + ((Math.PI / 2) * i) / n; o.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]); } }); return o; };
  const star = (cx, cy, R, r, n = 5, rot = -Math.PI / 2) => { const o = []; for (let i = 0; i < n * 2; i++) { const a = rot + (Math.PI * i) / n, q = i % 2 ? r : R; o.push([cx + Math.cos(a) * q, cy + Math.sin(a) * q]); } return o; };
  const blob = (cx, cy, rx, ry, bumps = 7, k = 0.13, seed = 1, n = 48) => { const o = []; for (let i = 0; i < n; i++) { const a = (TAU * i) / n, m = 1 + k * Math.abs(Math.sin((a * bumps) / 2 + seed)) - k * 0.5 + 0.03 * Math.sin(a * 3 + seed * 2); o.push([cx + Math.cos(a) * rx * m, cy + Math.sin(a) * ry * m]); } return o; };
  function chaikin(pts, it = 2) { let p = pts; for (let k = 0; k < it; k++) { const o = [p[0]]; for (let i = 0; i + 1 < p.length; i++) { const a = p[i], b = p[i + 1]; o.push([a[0] * 0.75 + b[0] * 0.25, a[1] * 0.75 + b[1] * 0.25], [a[0] * 0.25 + b[0] * 0.75, a[1] * 0.25 + b[1] * 0.75]); } o.push(p[p.length - 1]); p = o; } return p; }
  function tube(pth, w) { // a limb / stem as a closed outline with round ends
    const R = chaikin(pth, 3), n = R.length, hw = w / 2, Lf = [], Rt = [];
    for (let i = 0; i < n; i++) { const a = R[Math.max(0, i - 1)], b = R[Math.min(n - 1, i + 1)]; let tx = b[0] - a[0], ty = b[1] - a[1]; const l = Math.hypot(tx, ty) || 1; tx /= l; ty /= l; Lf.push([R[i][0] - ty * hw, R[i][1] + tx * hw]); Rt.push([R[i][0] + ty * hw, R[i][1] - tx * hw]); }
    const ang = (i, j) => Math.atan2(R[j][1] - R[i][1], R[j][0] - R[i][0]), te = ang(n - 2, n - 1), ts = ang(0, 1), out = Lf.slice();
    for (let k = 1; k < 7; k++) { const a = te + Math.PI / 2 - (Math.PI * k) / 7; out.push([R[n - 1][0] + Math.cos(a) * hw, R[n - 1][1] + Math.sin(a) * hw]); }
    out.push(...Rt.reverse());
    for (let k = 1; k < 7; k++) { const a = ts - Math.PI / 2 - (Math.PI * k) / 7; out.push([R[0][0] + Math.cos(a) * hw, R[0][1] + Math.sin(a) * hw]); }
    return out;
  }
  const bboxOf = (pts, b = [1e9, 1e9, -1e9, -1e9]) => { for (const [x, y] of pts) { if (x < b[0]) b[0] = x; if (y < b[1]) b[1] = y; if (x > b[2]) b[2] = x; if (y > b[3]) b[3] = y; } return b; };

  // ---------------------------------------------------------------- crayon marks
  function resample(pts, step) {
    const P = [pts[0].slice()], S = [0]; let acc = 0;
    for (let i = 1; i < pts.length; i++) {
      const [x0, y0] = pts[i - 1], [x1, y1] = pts[i], L = Math.hypot(x1 - x0, y1 - y0); if (!L) continue;
      const n = Math.max(1, Math.ceil(L / step));
      for (let k = 1; k <= n; k++) { const t = k / n; P.push([x0 + (x1 - x0) * t, y0 + (y1 - y0) * t]); acc += L / n; S.push(acc); }
    }
    return { P, S, L: acc };
  }
  function pathOf(g, pts, close = true) { g.beginPath(); g.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) g.lineTo(pts[i][0], pts[i][1]); if (close) g.closePath(); }
  // o: col (rgb), w, p, seed, boil, amp, rev, closed
  function ribbon(g, pts, o) {
    if (!pts || pts.length < 2) return;
    let src = pts;
    if (o.closed) { const n = pts.length, ext = Math.max(2, Math.ceil(n * 0.12)); src = pts.concat(pts.slice(0, ext)); }
    const R = resample(src, 4), n = R.P.length; if (n < 2) return;
    const Lr = R.L * (o.rev == null ? 1 : o.rev); if (Lr < 1) return;
    const amp = o.amp == null ? 1 : o.amp, bs = amp > 0 ? o.boil | 0 : 0, sd = o.seed | 0;
    const ox = (ih(sd, bs * 7 + 1) - 0.5) * 1.8 * amp, oy = (ih(sd, bs * 7 + 2) - 0.5) * 1.8 * amp, ph = bs * 3.1;
    const Lp = [], Rp = [], C = [];
    const tA = Math.min(22, R.L * 0.22) + 2, tB = Math.min(28, R.L * 0.26) + 2;
    for (let i = 0; i < n; i++) {
      const s = R.S[i]; if (s > Lr) break;
      const a = R.P[Math.max(0, i - 1)], b = R.P[Math.min(n - 1, i + 1)];
      let tx = b[0] - a[0], ty = b[1] - a[1]; const tl = Math.hypot(tx, ty) || 1; tx /= tl; ty /= tl;
      const nx = -ty, ny = tx;
      const wob = (1.3 * n1(s / 110 + ph * 0.07, sd + 3) + 0.5 * n1(s / 28 + ph, sd + 5)) * (0.5 + 0.5 * Math.min(1.6, amp + 0.3));
      const tap = Math.min(1, (s + 2) / tA, (R.L - s + 2) / tB);
      const wd = (o.w * (1 + 0.15 * n1(s / 46, sd + 7)) * (0.34 + 0.66 * Math.sqrt(Math.max(0, tap)))) / 2;
      const x = R.P[i][0] + nx * wob + ox, y = R.P[i][1] + ny * wob + oy;
      Lp.push([x + nx * wd, y + ny * wd]); Rp.push([x - nx * wd, y - ny * wd]); C.push([x, y, nx, ny, wd]);
    }
    if (C.length < 2) return;
    const p = o.p == null ? 0.95 : o.p, col = o.col;
    g.fillStyle = rgba(col, 0.78 * p); pathOf(g, Lp.concat(Rp.reverse())); g.fill();
    g.fillStyle = rgba(col, 0.5 * p); g.beginPath();
    C.forEach(([x, y, nx, ny, wd], i) => { const k = wd * 0.42; i ? g.lineTo(x + nx * k, y + ny * k) : g.moveTo(x + nx * k, y + ny * k); });
    for (let i = C.length - 1; i >= 0; i--) { const [x, y, nx, ny, wd] = C[i], k = wd * 0.42; g.lineTo(x - nx * k, y - ny * k); }
    g.closePath(); g.fill();
    g.lineWidth = Math.max(0.9, o.w * 0.1); g.lineCap = "round"; g.lineJoin = "round";
    for (let k = 0; k < (o.w > 4 ? 2 : 1); k++) {
      const off = (ih(sd, 40 + k) - 0.5) * 1.3; g.strokeStyle = rgba(col, 0.42 * p); g.beginPath();
      C.forEach(([x, y, nx, ny, wd], i) => { const xx = x + nx * wd * off, yy = y + ny * wd * off; i ? g.lineTo(xx, yy) : g.moveTo(xx, yy); });
      g.stroke();
    }
  }
  // o: col (rgb), p, gap, ang, seed, boil, amp, rev, over, lw, cross
  function hatch(g, poly, o) {
    if (!poly || poly.length < 3) return;
    const amp = o.amp == null ? 1 : o.amp, bs = amp > 0 ? o.boil | 0 : 0, sd = o.seed | 0, rev = o.rev == null ? 1 : o.rev;
    const passes = [{ ang: o.ang || 0, p: o.p, gap: o.gap || 8, k: 0 }];
    if (o.cross) passes.push({ ang: (o.ang || 0) + 1.1, p: o.p * 0.45, gap: (o.gap || 8) * 1.6, k: 1 });
    g.lineCap = "round"; g.lineJoin = "round";
    for (const ps of passes) {
      const ca = Math.cos(ps.ang), sa = Math.sin(ps.ang);
      const q = poly.map(([x, y]) => [x * ca + y * sa, -x * sa + y * ca]);
      let y0 = Infinity, y1 = -Infinity; for (const [, y] of q) { if (y < y0) y0 = y; if (y > y1) y1 = y; }
      const gap = ps.gap, shift = (ih(sd + ps.k * 17, bs * 3 + 1) - 0.5) * gap * 0.7 * Math.min(1, amp);
      const rows = [];
      for (let y = y0 + gap * 0.5 + shift, ri = 0; y < y1; y += gap, ri++) {
        const xs = [];
        for (let i = 0, j = q.length - 1; i < q.length; j = i++) { const a = q[j], b = q[i]; if ((a[1] <= y && b[1] > y) || (b[1] <= y && a[1] > y)) xs.push(a[0] + ((y - a[1]) * (b[0] - a[0])) / (b[1] - a[1])); }
        xs.sort((a, b) => a - b);
        for (let k = 0; k + 1 < xs.length; k += 2) {
          const ov = o.over == null ? 5 : o.over, rs = sd * 31 + ri * 7 + k + ps.k * 1000, rb = amp > 0 ? bs : 0;
          rows.push([xs[k] - ov * (0.25 + ih(rs, rb * 5 + 1)), xs[k + 1] + ov * (0.25 + ih(rs, rb * 5 + 2)), y + (ih(rs, rb * 5 + 3) - 0.5) * gap * 0.25 * Math.min(1, amp + 0.3), ri, ih(rs, 9)]);
        }
      }
      const nr = rows.length; if (!nr) continue;
      const show = rev * nr; g.lineWidth = gap * (o.lw || 0.8);
      const backT = ([u, v]) => [u * ca - v * sa, u * sa + v * ca];
      let prev = null;
      for (let i = 0; i < nr && i < show; i++) {
        const [xa, xb, y, ri, pr] = rows[i], fwd = ri % 2 === 0, frac = Math.min(1, show - i);
        const s0 = fwd ? xa : xb, s1 = fwd ? xb : xa, e = s0 + (s1 - s0) * frac;
        g.strokeStyle = rgba(o.col, ps.p * (0.8 + 0.34 * pr));
        g.beginPath();
        const A = backT([s0, y]);
        if (prev && Math.abs(prev[1] - y) < gap * 1.6 && Math.abs(prev[0] - s0) < gap * 6) { const P0 = backT(prev); g.moveTo(P0[0], P0[1]); g.lineTo(A[0], A[1]); }
        else g.moveTo(A[0], A[1]);
        const B = backT([e, y]), M = backT([(s0 + e) / 2, y + (pr - 0.5) * gap * 0.3]);
        g.quadraticCurveTo(M[0], M[1], B[0], B[1]); g.stroke();
        prev = [e, y];
      }
    }
  }

  // ---------------------------------------------------------------- Thai text helpers (canvas)
  const FONT_HEAD = "Sriracha", FONT_CAP = "Mali";
  let SEG = null;
  function words(s) {
    s = String(s || "");
    try { SEG = SEG || new Intl.Segmenter("th", { granularity: "word" }); return [...SEG.segment(s)].map((x) => x.segment); } catch { return s.split(/(\s+)/); }
  }
  // wrap into at most maxLines lines that fit maxW (shrinks the font down to minSize first); "|" forces a break
  function wrapFit(g, text, font, size, maxW, maxLines = 2, minSize = 0.6 * size) {
    const parts = String(text || "").split("|");
    for (let sz = size; sz >= minSize; sz -= 2) {
      g.font = font(sz);
      const lines = [];
      for (const part of parts) {
        let cur = "";
        // break at the spaces of the script first (Thai phrases); only a phrase wider than the line is cut into words
        const toks = []; for (const t of part.split(/(\s+)/)) { if (!t) continue; if (/\S/.test(t) && g.measureText(t).width > maxW) toks.push(...words(t)); else toks.push(t); }
        for (const w of toks) {
          const t = cur + w;
          if (g.measureText(t.trim()).width <= maxW || !cur.trim()) cur = t; else { lines.push(cur.trim()); cur = w.trimStart(); }
        }
        if (cur.trim()) lines.push(cur.trim());
      }
      if (lines.length <= maxLines && lines.every((l) => g.measureText(l).width <= maxW)) return { lines, size: sz };
      if (sz - 2 < minSize) return { lines: lines.slice(0, maxLines), size: sz };
    }
    return { lines: parts, size: minSize };
  }

  Object.assign(K, { W, H, TAU, clamp, lerp, eo, eio, back, ih, rng, n1, mk, ctx, PALETTES, SLOTS, colOf, rgba, tooth, paper, mask,
    ell, arcPts, rect, rrect, star, blob, chaikin, tube, bboxOf, ribbon, hatch, pathOf, words, wrapFit, FONT_HEAD, FONT_CAP });
})(typeof window !== "undefined" ? (window.CB = window.CB || {}) : (globalThis.CB = globalThis.CB || {}));
// genhaha:9c69e6c2aece
