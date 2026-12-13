// sp-lib.js — silkscreen-poster shared helpers: frame + poster layout constants, easing, seeded random, colour maths,
// the four spot-ink sets (5 opaque inks + 1 transparent overprint ink each), Thai-aware text fitting, and the baked textures
// (workbench, paper sheet with fibres, ink mottle + pinholes tile, coarse halftone tiles).
// Loaded first; sp-art.js (parts), sp-validate.js (checks) and sp-kit.js (scene types + player) extend the same window.SP object.
(function (K) {
  "use strict";
  const W = 1080, H = 1920, TAU = Math.PI * 2;
  // World = screen at rest (camera identity). The sheet lies on a workbench; text lives only in y 250–1520 (x ≤ 960 below y 900).
  const SHEET = { x: 40, y: 58, w: 1000, h: 1804 };
  const PRINT = { x: 66, y: 104, w: 948, h: 1700 };             // image area (inside the trim marks)
  const ZONE = { kicker: 286, titleTop: 318, titleBottom: 566, stageTop: 590, stageBottom: 1182, band: 1196, bandBottom: 1382, cap: 1398, capBottom: 1496 };
  const STAGE = { x: 540, y: 886, w: 880, h: 592 };

  const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), lerp = (a, b, t) => a + (b - a) * t;
  const eo = (x) => 1 - Math.pow(1 - clamp(x), 3);
  const eio = (x) => { x = clamp(x); return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };
  const back = (x) => { x = clamp(x); const c = 1.6; return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2); };
  const rng = (s) => () => { s |= 0; s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const hash = (n) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
  const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const toHex = (c) => "#" + c.map((v) => Math.round(clamp(v, 0, 255)).toString(16).padStart(2, "0")).join("");
  const mix = (a, b, t) => { const A = hex(a), B = hex(b); return toHex(A.map((v, i) => v + (B[i] - v) * t)); };
  const multiply = (a, b) => { const A = hex(a), B = hex(b); return toHex(A.map((v, i) => (v * B[i]) / 255)); };
  const lum = (c) => { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }; const [r, g, b] = hex(c).map(f); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
  const contrast = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
  const cache = {};
  const lite = (c) => cache["l" + c] || (cache["l" + c] = mix(c, "#ffffff", 0.2));
  const dark = (c) => cache["d" + c] || (cache["d" + c] = mix(c, "#000000", 0.28));
  const ghost = (c) => cache["g" + c] || (cache["g" + c] = mix(c, "#000000", 0.55));

  // ---- spot-ink sets (names are our own). paper = unprinted stock; light/mid/deep/accent opaque; over = transparent overprint ink (multiply) ----
  const PALETTES = {
    dusk:     { note: "warm dusk: apricot, vermilion, navy, sun yellow + teal overprint", paper: "#F2E9D4", light: "#F3C28E", mid: "#D2563C", deep: "#1E2A44", accent: "#F7CF45", over: "#3E9AAE" },
    harbour:  { note: "harbour noon: mist blue, sea blue, ink navy, signal red + amber overprint", paper: "#EEF0E7", light: "#B9D6DC", mid: "#2F6E8E", deep: "#152A39", accent: "#E8553D", over: "#E9A93A" },
    jungle:   { note: "jungle: lime, leaf green, forest black, tangerine + pink overprint", paper: "#F3EBD3", light: "#CFD98E", mid: "#2E7D4F", deep: "#1B2A21", accent: "#F26B3A", over: "#EE97B2" },
    midnight: { note: "night run: lavender, indigo, ink, gold + rose overprint (dark posters)", paper: "#ECE4CF", light: "#9EA3D6", mid: "#3A3D78", deep: "#14152B", accent: "#FFCB47", over: "#E2577F" },
  };
  const ROLES = ["paper", "light", "mid", "deep", "accent", "over"];
  // registration slip per ink (px at rest); `misreg` scales it (0–3)
  const REG = { paper: [0.4, 0.5], light: [1.1, 0.8], mid: [-1.0, 1.3], deep: [-0.8, -1.0], accent: [1.4, -0.7], over: [1.8, 1.5] };

  // ---- text: Kanit (ExtraBold display, SemiBold labels/subtitles) ----
  const TH = /[฀-๿]/;
  const FONT_D = (s) => `800 ${s}px "Kanit SP", "Kanit", sans-serif`;
  const FONT_L = (s) => `600 ${s}px "Kanit SP", "Kanit", sans-serif`;
  let SEG = null; try { SEG = new Intl.Segmenter("th", { granularity: "word" }); } catch (e) { SEG = null; }
  const words = (s) => { s = String(s); if (SEG) return [...SEG.segment(s)].map((x) => x.segment); return s.split(/(\s+)/); };
  function fitText(ctx, s, font, maxW, size, min) { for (; size > min; size -= 2) { ctx.font = font(size); if (ctx.measureText(s).width <= maxW) break; } return size; }
  // wrap into ≤ maxLines lines at word boundaries; spaces are preferred break points; null when it cannot fit at `min`
  function wrapFit(ctx, s, font, maxW, size, min, maxLines) {
    s = String(s);
    for (; size >= min; size -= 4) {
      ctx.font = font(size);
      const lines = []; let cur = "";
      const toks = s.includes(" ") && maxLines > 1 ? s.split(/(\s+)/) : words(s);
      let ok = true;
      for (const w of toks) {
        const tryS = cur + w;
        if (ctx.measureText(tryS.trim()).width <= maxW || !cur.trim()) cur = tryS;
        else { lines.push(cur.trim()); cur = w.trimStart(); }
        if (ctx.measureText(cur.trim()).width > maxW) { ok = false; break; }
      }
      if (cur.trim()) lines.push(cur.trim());
      if (ok && lines.length <= maxLines) return { size, lines };
    }
    return null;
  }

  // ---- baked textures (once per page) ----
  let TEX = null;
  function textures(seed = 7) {
    if (TEX) return TEX;
    const r = rng(seed), mk = (w, h) => { const c = document.createElement("canvas"); c.width = w; c.height = h; return c; };
    // workbench: planks with grain, seams and muted stains (no confetti)
    const table = mk(1200, 2100), t = table.getContext("2d"), bases = ["#6a5640", "#5f4d3a", "#705b44", "#64513c", "#6c5842"];
    for (let x = 0, i = 0; x < 1200; x += 170, i++) {
      t.fillStyle = bases[i % 5]; t.fillRect(x, 0, 170, 2100);
      for (let k = 0; k < 70; k++) { t.strokeStyle = r() < 0.5 ? "rgba(30,20,10,0.10)" : "rgba(255,230,190,0.05)"; t.lineWidth = 0.6 + r() * 1.6; const gx = x + 6 + r() * 158, gy = r() * 2100, gl = 200 + r() * 700; t.beginPath(); t.moveTo(gx, gy); t.bezierCurveTo(gx + (r() - 0.5) * 6, gy + gl * 0.3, gx + (r() - 0.5) * 6, gy + gl * 0.7, gx + (r() - 0.5) * 4, gy + gl); t.stroke(); }
      t.fillStyle = "rgba(20,12,6,0.55)"; t.fillRect(x, 0, 3, 2100);
    }
    for (let k = 0; k < 10; k++) { t.fillStyle = r() < 0.5 ? "rgba(40,28,20,0.09)" : "rgba(120,100,70,0.07)"; t.beginPath(); t.ellipse(r() * 1200, r() * 2100, 30 + r() * 90, 14 + r() * 40, r() * 3, 0, TAU); t.fill(); }
    // paper sheet (exact sheet size): fibres + soft clouding; drop shadow baked once
    const S = mk(SHEET.w + 60, SHEET.h + 60), s = S.getContext("2d");
    s.save(); s.shadowColor = "rgba(0,0,0,0.42)"; s.shadowBlur = 20; s.shadowOffsetX = 7; s.shadowOffsetY = 12; s.fillStyle = "#000"; s.fillRect(20, 20, SHEET.w, SHEET.h); s.restore();
    s.translate(20, 20); s.fillStyle = "#fff"; s.fillRect(0, 0, SHEET.w, SHEET.h);
    const fib = mk(SHEET.w, SHEET.h), f = fib.getContext("2d");
    for (let k = 0; k < 60; k++) { f.save(); f.translate(r() * SHEET.w, r() * SHEET.h); const rad = 60 + r() * 200; f.scale(rad, rad); const g = f.createRadialGradient(0, 0, 0, 0, 0, 1); const c = r() < 0.5 ? "120,100,60" : "255,255,255"; g.addColorStop(0, `rgba(${c},0.06)`); g.addColorStop(1, `rgba(${c},0)`); f.fillStyle = g; f.fillRect(-1, -1, 2, 2); f.restore(); }
    for (let k = 0; k < 5200; k++) { f.strokeStyle = r() < 0.55 ? "rgba(110,90,55,0.11)" : "rgba(255,255,255,0.22)"; f.lineWidth = 0.6; const x = r() * SHEET.w, y = r() * SHEET.h, a = r() * TAU, l = 4 + r() * 14; f.beginPath(); f.moveTo(x, y); f.quadraticCurveTo(x + Math.cos(a + 0.8) * l * 0.5, y + Math.sin(a + 0.8) * l * 0.5, x + Math.cos(a) * l, y + Math.sin(a) * l); f.stroke(); }
    // ink tile: mottle (multiply-ish darks) + pinholes in paper colour + fine grain — applied only where ink is (source-atop)
    const tile = mk(512, 512), k2 = tile.getContext("2d"), rr = rng(seed + 14);
    const wrap = (fn) => { for (const dx of [-512, 0, 512]) for (const dy of [-512, 0, 512]) { k2.save(); k2.translate(dx, dy); fn(); k2.restore(); } };
    for (let k = 0; k < 34; k++) { const x = rr() * 512, y = rr() * 512, rad = 30 + rr() * 90, dk = rr() < 0.6; wrap(() => { const g = k2.createRadialGradient(x, y, 0, x, y, rad); g.addColorStop(0, dk ? "rgba(10,5,20,0.06)" : "rgba(255,248,230,0.05)"); g.addColorStop(1, "rgba(0,0,0,0)"); k2.fillStyle = g; k2.fillRect(x - rad, y - rad, rad * 2, rad * 2); }); }
    for (let k = 0; k < 110; k++) { const x = rr() * 512, y = rr() * 512, rad = 0.6 + rr() * 1.1; k2.fillStyle = "rgba(242,234,214,0.85)"; wrap(() => { k2.beginPath(); k2.arc(x, y, rad, 0, TAU); k2.fill(); }); }
    for (let k = 0; k < 2200; k++) { k2.fillStyle = rr() < 0.5 ? "rgba(0,0,0,0.06)" : "rgba(255,255,255,0.06)"; k2.fillRect(rr() * 512, rr() * 512, 1, 1); }
    TEX = { table, sheet: S, fibre: fib, tile };
    return TEX;
  }
  // coarse halftone tile in one ink (cached per colour + cell): used as a graphic texture, never as all-over grain (that would read as risograph)
  const HT = {};
  function halftone(ctx, color, cell = 22, dot = 0.36) {
    const key = color + cell + dot; if (HT[key]) return HT[key];
    const c = document.createElement("canvas"); c.width = cell * 2; c.height = cell * 2; const g = c.getContext("2d"); g.fillStyle = color;
    [[0.5, 0.5], [1.5, 1.5]].forEach(([x, y]) => { g.beginPath(); g.arc(x * cell, y * cell, cell * dot, 0, TAU); g.fill(); });
    return (HT[key] = ctx.createPattern(c, "repeat"));
  }

  Object.assign(K, { W, H, TAU, SHEET, PRINT, ZONE, STAGE, clamp, lerp, eo, eio, back, rng, hash, hex, mix, multiply, lum, contrast, lite, dark, ghost,
    PALETTES, ROLES, REG, TH, FONT_D, FONT_L, words, fitText, wrapFit, textures, halftone,
    CAMERAS: ["lock", "slam", "slide", "drop", "track", "zoom"], TRANSITIONS: ["wipe", "slide", "lift", "cut"],
    BACKGROUNDS: ["bands", "sun", "burst", "halftone", "stripes", "plain"], TONES: ["day", "night"], BORDERS: ["none", "rule", "double", "perf"] });
})(window.SP = window.SP || {});
// genhaha:5a664efb1cf8
