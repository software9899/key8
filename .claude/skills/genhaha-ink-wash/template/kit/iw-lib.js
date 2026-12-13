// iw-lib.js — ink-wash look tables + helpers: PALETTES (paper, ink tint, seal red), SCAPES (ready-made landscapes = lists of parts),
// CAMERAS (still / push / pull / pan / scroll / drift) with layer parallax, TRANSITIONS, REVEALS, SEALS, fonts, Thai line wrapping,
// dry-brush text textures (baked once and cached), the vermilion seal (白文: marks knocked out of an irregular red square).
(function () {
  "use strict";
  const { W, H, mk, rng, clamp, lerp, sst, rgba, jitter, fillPoly, brush, noise1, grain } = window.IWINK;

  // ink = tint laid "source-atop" over the baked ink (tintA 0 keeps the neutral warm-black ink); text = colour of type; seal = the one red
  const PALETTES = {
    sumi:      { label: "classic black ink on rice paper", paper: "#f2ecde", tint: null, tintA: 0, text: "#1e1a16", seal: [176, 46, 34], vignette: "120,96,60", vigA: 0.16, accent: false },
    vermilion: { label: "black ink + vermilion accent (sun, plum, lotus, a figure's bundle) + a larger seal", paper: "#f4ebdb", tint: null, tintA: 0, text: "#1e1a16", seal: [190, 44, 30], vignette: "130,96,60", vigA: 0.15, accent: true, sealScale: 1.3 },
    indigo:    { label: "indigo wash on cool paper", paper: "#eef0ea", tint: [26, 42, 78], tintA: 0.78, text: "#1b2945", seal: [168, 50, 42], vignette: "70,86,110", vigA: 0.16, accent: false },
    tea:       { label: "warm sepia ink on tea-stained paper", paper: "#eadcc0", tint: [74, 46, 24], tintA: 0.7, text: "#3a2614", seal: [156, 58, 36], vignette: "110,78,40", vigA: 0.26, accent: false },
  };
  // ready-made landscapes. x, y = fraction of a 1080×1920 frame (y = the piece's base); z 0 far · 1 mid · 2 near. mist: [y, half-height, alpha]
  const SCAPES = {
    peaks: { parts: [["range", 0.5, 0.42, 1.1, 0], ["peak", 0.22, 0.6, 0.85, 0], ["peak", 0.78, 0.56, 0.95, 0, { flip: true }], ["peak", 0.05, 0.74, 0.75, 1], ["peak", 0.98, 0.76, 0.7, 1, { flip: true }], ["water", 0.5, 0.79, 1, 1], ["rock", 0.15, 0.99, 1.3, 2], ["reeds", 0.25, 1.0, 1.1, 2]], mist: [[0.6, 0.05, 0.85], [0.47, 0.04, 0.6], [0.76, 0.035, 0.6]] },
    river: { parts: [["range", 0.5, 0.45, 1.2, 0], ["peak", 0.12, 0.66, 0.8, 0], ["peak", 0.9, 0.62, 0.85, 0, { flip: true }], ["water", 0.5, 0.74, 1.1, 1], ["water", 0.5, 0.84, 1.1, 1], ["rock", 0.82, 0.97, 1.0, 2], ["reeds", 0.86, 0.98, 1.0, 2], ["grass", 0.12, 1.0, 1.0, 2]], mist: [[0.66, 0.05, 0.85], [0.52, 0.04, 0.55]] },
    bamboo: { parts: [["range", 0.5, 0.4, 1.1, 0], ["bamboo", 0.18, 0.72, 0.62, 0, { n: 4 }], ["bamboo", 0.75, 0.7, 0.6, 0, { n: 3 }], ["bamboo", 0.44, 0.84, 0.8, 1, { n: 2 }], ["bamboo", 0.06, 1.02, 1.15, 2, { n: 2 }], ["bamboo", 0.96, 1.03, 1.05, 2, { n: 2, flip: true }], ["grass", 0.5, 0.99, 1.0, 2]], mist: [[0.63, 0.06, 0.8], [0.47, 0.05, 0.55]] },
    lake: { parts: [["moon", 0.7, 0.26, 0.9, 0], ["range", 0.5, 0.56, 1.1, 0], ["water", 0.5, 0.66, 1.1, 1], ["water", 0.5, 0.78, 1, 1], ["lotus", 0.2, 1.0, 1.1, 2], ["reeds", 0.9, 1.0, 1.0, 2]], mist: [[0.58, 0.04, 0.7]] },
    village: { parts: [["range", 0.5, 0.44, 1.1, 0], ["peak", 0.8, 0.6, 0.85, 0, { flip: true }], ["village", 0.42, 0.72, 0.8, 1], ["path", 0.55, 1.0, 0.8, 2], ["pine", 0.1, 1.0, 1.0, 2]], mist: [[0.62, 0.05, 0.75], [0.5, 0.04, 0.5]] },
    cliff: { parts: [["peak", 0.75, 0.58, 0.9, 0, { flip: true }], ["range", 0.5, 0.48, 1, 0], ["waterfall", 0.62, 0.86, 0.8, 1], ["cliff", 0.02, 1.0, 1.2, 2], ["pine", 0.2, 0.62, 0.7, 2, { flip: true }]], mist: [[0.82, 0.05, 0.8], [0.55, 0.04, 0.5]] },
    paper: { parts: [], mist: [] },
  };
  const CAMERAS = ["still", "push", "pull", "pan", "scroll", "drift"];
  const TRANSITIONS = ["bloom", "wipe", "mist", "cut"];
  const REVEALS = ["paint", "bloom", "none"];
  const SEALS = ["bird", "mountain", "bamboo", "moon", "wave"];
  const PARALLAX = [0.5, 1, 1.3, 1]; // far · mid · near · items (steps/compare cards stay with the mid plane)

  // camera for a shot of length dur at local time lt: viewport top-left (x0, y0) in world px at scale s (world px per screen px = 1/s)
  // stops > 1 (a timeline): the scroll holds on each stage, then glides to the next one
  function camera(kind, lt, dur, world, focus, stops) {
    const u = clamp(lt / Math.max(0.5, dur), 0, 1), fx = focus[0] * world.w, fy = focus[1] * world.h;
    let e = u * u * (3 - 2 * u);
    if (stops > 1) { const pos = clamp((lt - 0.2) / Math.max(0.5, dur - 0.6), 0, 1) * (stops - 1), i = Math.min(stops - 2, Math.floor(pos)), f = pos - i; e = (i + sst(0.3, 1, f)) / (stops - 1); }
    let s = 1, cx = fx, cy = fy;
    if (kind === "push") s = lerp(1.0, 1.13, e);
    else if (kind === "pull") s = lerp(1.15, 1.0, e);
    else if (kind === "drift") { s = 1.08; cx = fx + lerp(-50, 50, u); }
    else if (kind === "still") s = 1 + 0.015 * u;
    else if (kind === "pan") { s = 1; cx = lerp(world.w - W / 2, W / 2, e); cy = world.h / 2; }
    else if (kind === "scroll") { s = 1; cx = world.w / 2; cy = lerp(world.h - H / 2, H / 2, e); }
    return clampCam({ s, x0: cx - W / 2 / s, y0: cy - H / 2 / s }, world);
  }
  function clampCam(c, world) { const vw = W / c.s, vh = H / c.s; c.x0 = clamp(c.x0, 0, Math.max(0, world.w - vw)); c.y0 = clamp(c.y0, 0, Math.max(0, world.h - vh)); return c; }
  // the same camera seen from depth z: displacement from the shot's first framing scaled by PARALLAX[z]
  function layerCam(c, c0, z, world) {
    const p = PARALLAX[z]; if (p === 1) return c;
    const cx = c.x0 + W / 2 / c.s, cy = c.y0 + H / 2 / c.s, bx = c0.x0 + W / 2 / c0.s, by = c0.y0 + H / 2 / c0.s, s = Math.max(1, c0.s + (c.s - c0.s) * p);
    return clampCam({ s, x0: bx + (cx - bx) * p - W / 2 / s, y0: by + (cy - by) * p - H / 2 / s }, world);
  }

  // ---- type
  const FONT_BRUSH = (px) => `${Math.round(px)}px "Sriracha", "Noto Serif Thai", serif`;
  const FONT_SERIF = (px, wt = 500) => `${wt} ${Math.round(px)}px "Noto Serif Thai", serif`;
  const TH = /[฀-๿]/;
  const SEG = (() => { try { return new Intl.Segmenter("th", { granularity: "word" }); } catch (e) { return null; } })();
  function words(s) { s = String(s); if (!SEG) return s.split(/(\s+)/); return [...SEG.segment(s)].map((x) => x.segment); }
  // wrap to ≤ maxLines inside maxW, shrinking the font from size to min; returns { size, lines } or null
  function wrapFit(ctx, s, font, maxW, size, min, maxLines) {
    for (let px = size; px >= min; px -= 2) {
      ctx.font = font(px); const lines = []; let cur = "";
      for (const w of words(s)) { const t = cur + w; if (ctx.measureText(t.trim()).width > maxW && cur.trim()) { lines.push(cur.trim()); cur = w.trimStart(); } else cur = t; }
      if (cur.trim()) lines.push(cur.trim());
      if (lines.length <= maxLines && lines.every((l) => ctx.measureText(l).width <= maxW)) return { size: px, lines };
    }
    return null;
  }
  // dry-brush text: drawn once, then paper tooth knocked out of it and a faint wet halo under it. Cached by key.
  const TEXT = new Map();
  function inkText(str, font, color, dryness = 0.28) {
    const key = str + "|" + font + "|" + color + "|" + dryness;
    if (TEXT.has(key)) return TEXT.get(key);
    const m = mk(8, 8).getContext("2d"); m.font = font; const tm = m.measureText(str);
    const asc = Math.ceil(tm.actualBoundingBoxAscent || 60) + 12, desc = Math.ceil(tm.actualBoundingBoxDescent || 20) + 12, w = Math.ceil(tm.width) + 40;
    const c = mk(w, asc + desc), g = c.getContext("2d");
    g.font = font; g.textBaseline = "alphabetic"; g.fillStyle = color;
    g.globalAlpha = 0.18; g.filter = "blur(2px)"; g.fillText(str, 20, asc); g.filter = "none"; g.globalAlpha = 1; g.fillText(str, 20, asc);
    g.globalCompositeOperation = "destination-out"; g.globalAlpha = dryness; g.drawImage(grain(), -((str.length * 37) % 400), -((str.length * 53) % 600));
    g.globalCompositeOperation = "source-over"; g.globalAlpha = 1;
    const out = { c, w, h: asc + desc, asc, pad: 20, width: tm.width };
    TEXT.set(key, out); return out;
  }

  // ---- the seal: an irregular red square with an abstract mark knocked out (never letters), paste speckles round the edge
  const SEAL_CACHE = new Map();
  function seal(kind, col, size = 120) {
    const key = kind + "|" + col.join(",") + "|" + size; if (SEAL_CACHE.has(key)) return SEAL_CACHE.get(key);
    const S = size, c = mk(S + 24, S + 24), g = c.getContext("2d"), r = rng(909 + SEALS.indexOf(kind));
    g.fillStyle = rgba(col, 0.94); fillPoly(g, jitter([[12, 13], [S + 11, 12], [S + 12, S + 11], [13, S + 12]], 1.8 * S / 120, 31, 5));
    g.globalCompositeOperation = "destination-out";
    const L = { dry: g, wet: null, count: 0, limit: null }, sc = S / 120;
    const st = (pts, w, sd) => brush(L, pts.map(([x, y]) => [12 + x * S, 12 + y * S]), { a: 1, dry: 0.25, n: 5, load: 0, col: [0, 0, 0], w: w * sc, seed: sd, tin: 0.05, tout: 0.1, tipEnd: 0.8, blunt: true, ref: 300 });
    const M = {
      bird: [[[0.16, 0.5], [0.34, 0.26], [0.52, 0.42], [0.72, 0.16], [0.86, 0.3]], [[0.5, 0.42], [0.5, 0.62]], [[0.16, 0.72], [0.36, 0.78], [0.56, 0.72], [0.84, 0.78]], [[0.28, 0.88], [0.5, 0.9], [0.72, 0.88]]],
      mountain: [[[0.12, 0.7], [0.32, 0.3], [0.48, 0.56], [0.64, 0.2], [0.88, 0.7]], [[0.2, 0.84], [0.8, 0.84]], [[0.5, 0.56], [0.5, 0.74]]],
      bamboo: [[[0.34, 0.12], [0.34, 0.88]], [[0.62, 0.16], [0.62, 0.86]], [[0.2, 0.38], [0.48, 0.38]], [[0.48, 0.62], [0.8, 0.62]], [[0.62, 0.3], [0.84, 0.18]]],
      moon: [[[0.7, 0.18], [0.36, 0.22], [0.24, 0.5], [0.36, 0.78], [0.7, 0.82]], [[0.56, 0.5], [0.84, 0.5]], [[0.2, 0.92], [0.8, 0.92]]],
      wave: [[[0.12, 0.3], [0.3, 0.2], [0.5, 0.3], [0.7, 0.2], [0.88, 0.3]], [[0.12, 0.55], [0.3, 0.45], [0.5, 0.55], [0.7, 0.45], [0.88, 0.55]], [[0.12, 0.8], [0.3, 0.7], [0.5, 0.8], [0.7, 0.7], [0.88, 0.8]]],
    };
    (M[kind] || M.bird).forEach((pts, i) => st(pts, i === 0 ? 8 : 7, i + 1));
    for (let i = 0; i < 80; i++) { g.beginPath(); g.arc(12 + r() * S, 12 + r() * S, (0.6 + r() * 1.5) * sc, 0, 7); g.fill(); }
    g.globalCompositeOperation = "source-over"; g.fillStyle = rgba(col, 0.7);
    for (let i = 0; i < 16; i++) { const e = r() < 0.5, x = e ? (r() < 0.5 ? 7 : S + 17) + r() * 3 : 12 + r() * S, y = e ? 12 + r() * S : (r() < 0.5 ? 7 : S + 17) + r() * 3; g.beginPath(); g.arc(x, y, (0.5 + r() * 1.3) * sc, 0, 7); g.fill(); }
    SEAL_CACHE.set(key, c); return c;
  }
  // noisy round path (ink bloom / reveal masks)
  function bloomPath(g, cx, cy, R, seed) {
    g.beginPath();
    for (let i = 0; i <= 90; i++) { const a = (i / 90) * Math.PI * 2, rr = R * (1 + 0.2 * (noise1(seed, i * 0.09) - 0.5) * 2 + 0.03 * (noise1(seed + 9, i * 0.5) - 0.5) * 2); const x = cx + Math.cos(a) * rr, y = cy + Math.sin(a) * rr; if (i) g.lineTo(x, y); else g.moveTo(x, y); }
    g.closePath();
  }
  // ragged vertical edge path covering x < edge (brush-stroke wipe)
  function wipePath(g, edge, seed) {
    g.beginPath(); g.moveTo(-10, -10);
    for (let i = 0; i <= 48; i++) { const y = (i / 48) * (H + 20) - 10, x = edge + 60 * (noise1(seed, i * 0.35) - 0.5) + 14 * (noise1(seed + 4, i * 1.7) - 0.5); g.lineTo(x, y); }
    g.lineTo(-10, H + 10); g.closePath();
  }
  const THAI_DIGITS = "๐๑๒๓๔๕๖๗๘๙";
  const thaiNum = (n) => String(n).replace(/[0-9]/g, (d) => THAI_DIGITS[+d]);

  window.IWLIB = { PALETTES, SCAPES, CAMERAS, TRANSITIONS, REVEALS, SEALS, PARALLAX, camera, layerCam, clampCam, FONT_BRUSH, FONT_SERIF, TH, words, wrapFit, inkText, seal, bloomPath, wipePath, thaiNum };
})();
// genhaha:a2da8ea518bc
