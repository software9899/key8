// st-lib.js - sticker-explainer shared data + layout maths. Loaded by the page (st-kit.js) AND by Node (st-validate / `lint`), so both see the same geometry.
//   STK.SHEETS     4 sticker-sheet backgrounds with their palettes (desk, kitchen, craft, fabric)
//   STK.TINTS      sticker colours      STK.MOTIONS  6 enter presets      STK.EXITS  4 exit presets      STK.SHAPES  4 sticker shapes
//   STK.LAYOUTS    8 step layouts (cover hero versus checklist timer warning tip number) + recap, with their fields
//   STK.expand(shot, info, scene)  one shot (data) -> { els: [positioned elements], boxes: [text boxes] }  (no drawing here)
(function (K) {
  const W = 1080, H = 1920, TAU = Math.PI * 2;
  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
  const lerp = (a, b, t) => a + (b - a) * t;
  const eio = (x) => { x = clamp(x); return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };
  const eout = (x) => 1 - Math.pow(1 - clamp(x), 3);
  const back = (x, c1 = 2.0) => { x = clamp(x); const c3 = c1 + 1; return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2); };
  const hash = (i) => { const s = Math.sin(i * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
  const rng = (seed) => { let a = (seed | 0) || 1; return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };

  // ---- sheets: a sticker sheet = the surface the stickers are pressed onto. One field in scene data: sheet: "desk" ----
  const SHEETS = {
    desk:    { ink: "#26364a", a: "#ff5a5f", b: "#2f7de1", tag: "#26364a", tagText: "#ffffff", hi: "#c4351f", capFill: "#1d2a3b", capStroke: "#e8eef4", ui: "#26364a", stitch: false, note: "pale desk mat with a faint grid" },
    kitchen: { ink: "#3a2d27", a: "#e4572e", b: "#1f8a7d", tag: "#3a2d27", tagText: "#fff7ec", hi: "#c23c12", capFill: "#33241f", capStroke: "#f6efe4", ui: "#3a2d27", stitch: false, note: "cream kitchen tiles with grout lines" },
    craft:   { ink: "#3b2a1e", a: "#d7263d", b: "#2e6f95", tag: "#3b2a1e", tagText: "#fff6e6", hi: "#a3141f", capFill: "#2f2015", capStroke: "#e9d3ad", ui: "#3b2a1e", stitch: true, note: "kraft paper with fibres and a stitched border" },
    fabric:  { ink: "#1b2a40", a: "#ffb703", b: "#fb6f92", tag: "#101c2e", tagText: "#ffffff", hi: "#ffd75e", capFill: "#ffffff", capStroke: "#12233a", ui: "#ffffff", stitch: true, note: "blue woven cloth with a gold seam" },
  };
  const TINTS = { sky: "#d6ecff", sun: "#fff0b8", mint: "#d3f4e6", rose: "#ffdde0", sand: "#f4e6cf", lilac: "#e6e0ff", white: "#ffffff" };
  const TONES = { warn: { bg: "#ffd23f", fg: "#26231a" }, stop: { bg: "#ef5350", fg: "#ffffff" }, ok: { bg: "#3fae6a", fg: "#ffffff" } };
  const SHAPES = ["card", "circle", "tag", "ticket"];
  const MOTIONS = { peel: "a corner peels off the sheet, the sticker floats over its spot, then is pressed down", slap: "drops in big and is slapped down with an impact ring", wobble: "falls from above and wobbles to rest", curl: "the sticker curls on diagonally like it is being rolled out", pop: "bounces up from nothing", slide: "slides in from the side and settles" };
  const EXITS = { curl: "rolls up / peels away off the sheet", drop: "falls off the bottom", slide: "slides away to the left", shrink: "shrinks to nothing" };
  const PROGRESS = ["bar", "dots", "count", "none"];
  const ENTER_DUR = { peel: 0.9, slap: 0.55, wobble: 0.95, curl: 0.7, pop: 0.55, slide: 0.65 };
  const EXIT_T = 0.42;                                   // seconds the previous step takes to leave while the next one starts
  const SAFE = { top: 250, bottom: 1520, right: 960, rightFromY: 900, capTop: 1340 };
  const STR = {
    th: { step: (n, N) => `ขั้นที่ ${n} จาก ${N}`, steps: (N) => `${N} ขั้นตอน`, done: "เสร็จแล้ว" },
    en: { step: (n, N) => `Step ${n} of ${N}`, steps: (N) => `${N} steps`, done: "Done" },
  };

  // ---- text metrics (estimates; the page measures for real, the validator needs the same answer without a canvas) ----
  const MARK = /[\u0E31\u0E34-\u0E3A\u0E47-\u0E4E]/;
  function estW(t, size) { let w = 0; for (const ch of String(t == null ? "" : t)) { if (MARK.test(ch)) continue; w += ch === " " ? 0.27 : ch.codePointAt(0) >= 0x0e00 ? 0.55 : /[A-Z0-9]/.test(ch) ? 0.64 : 0.54; } return w * size; }
  const SEG = typeof Intl !== "undefined" && Intl.Segmenter ? new Intl.Segmenter("th", { granularity: "word" }) : null;
  function pieces(tok) {   // Thai has no spaces: break between words (Intl.Segmenter), never before the repeat mark or an ellipsis mark
    const a = SEG ? [...SEG.segment(tok)].map((s) => s.segment) : [...tok], out = [];
    for (const p of a) { if (out.length && /^[\u0E46\u0E2F]/.test(p)) out[out.length - 1] += p; else out.push(p); }
    return out;
  }
  function wrap(text, size, maxW) {
    const out = []; let cur = "";
    for (const tok of String(text).split(/\s+/).filter(Boolean)) {
      const t = cur ? cur + " " + tok : tok;
      if (estW(t, size) <= maxW) { cur = t; continue; }
      if (cur) out.push(cur);
      if (estW(tok, size) <= maxW) { cur = tok; continue; }
      cur = ""; for (const p of pieces(tok)) { if (cur && estW(cur + p, size) > maxW) { out.push(cur); cur = p; } else cur += p; }
    }
    if (cur) out.push(cur); return out;
  }
  const fitSize = (text, base, maxW) => { const w = estW(text, base); return w > maxW ? Math.max(14, Math.floor((base * maxW) / w)) : base; };

  // ---- layouts: fields each accepts (the validator checks these) ----
  const COMMON = ["layout", "title", "sub", "icon", "shape", "tint", "motion", "exit", "hand", "n", "at", "deco", "note", "dx", "dy", "subs"];
  const LAYOUTS = {
    cover:     { desc: "title sticker with a big icon, N-steps pill and loose deco stickers (first shot)", req: ["title"], extra: ["pill"], step: false },
    hero:      { desc: "one big sticker + label under it: the default step", req: ["icon", "title"], extra: [], step: true },
    versus:    { desc: "before / after (or wrong / right): two stickers with an arrow between, a label under each", req: ["a", "b"], extra: ["a", "b", "mid"], step: true },
    checklist: { desc: "stacked rows (2-4): icon + label each, ticked one by one", req: ["items"], extra: ["items"], step: true },
    timer:     { desc: "big ring with a number counting up to `seconds`, icon sticker, label", req: ["seconds"], extra: ["seconds", "unit", "ring"], step: true },
    warning:   { desc: "hazard-stripe tag with an icon: warn / stop / ok tone", req: ["icon", "title"], extra: ["tone"], step: true },
    tip:       { desc: "sticky note with tape: heading + a short sentence + a small icon", req: ["text"], extra: ["text"], step: true },
    number:    { desc: "huge number badge with a unit and a label", req: ["value"], extra: ["value", "unit"], step: true },
    recap:     { desc: "the finished sticker sheet: every step's icon in a grid (last shot)", req: [], extra: ["done"], step: false },
  };
  const LAYOUT_MOTION = { cover: "peel", hero: "peel", versus: "slide", checklist: "pop", timer: "slap", warning: "wobble", tip: "curl", number: "pop", recap: "pop" };
  const ROW_ICON_FALLBACK = "check";

  // ---- one shot -> elements. el.k: sticker | tag | badge | note | timer | burst | sheet | pill | text ; el.d = delay after the shot's anchor (s) ----
  function expand(sh, info, S) {
    const L = sh.layout || "hero", els = [], boxes = [], dx = sh.dx || 0, dy = sh.dy || 0, lang = (S && S.lang) || "th", T = STR[lang] || STR.th;
    const motion = sh.motion || LAYOUT_MOTION[L] || "peel", tint = sh.tint || "sky", shape = sh.shape || "card", n = sh.n === false ? null : sh.n != null ? sh.n : info.n;
    const add = (e) => { els.push(Object.assign({ motion, rot: 0, d: 0 }, e)); return e; };
    const box = (what, cx, cy, w, h, text, el) => boxes.push({ what, x0: cx - w / 2, x1: cx + w / 2, y0: cy - h / 2, y1: cy + h / 2, text: String(text || ""), el });
    // label tag: title (+ sub) in a dark pill; width follows the text, never wider than maxW
    function tag(x, y, maxW, title, subText, o = {}) {
      const tb = o.size || 68, sb = o.subSize || 38, tw0 = estW(title, tb), sw0 = subText ? estW(subText, sb) : 0, inner = maxW - 80;
      const ts = fitSize(title, tb, inner), ss = subText ? fitSize(subText, sb, inner) : 0, tw = estW(title, ts), sw = subText ? estW(subText, ss) : 0;
      const w = Math.max(o.minW || 320, Math.min(maxW, Math.max(tw, sw) + 90)), h = subText ? ts * 1.25 + ss * 1.45 + 36 : ts * 1.3 + 40;
      const e = add({ k: "tag", x, y, w, h, title, ts, sub: subText || "", ss, tone: o.tone || null, rot: o.rot ?? 0, d: o.d ?? 0.2, motion: "pop", shrunk: ts / tb });
      const ty = subText ? y - h / 2 + 18 + ts * 0.62 : y;
      box("title", x, ty, tw, ts * 1.2, title, e); if (subText) box("sub", x, y + h / 2 - 18 - ss * 0.62, sw, ss * 1.2, subText, e);
      return e;
    }
    const badge = (x, y, r = 96, d = 0.3) => { if (n != null && !(L === "cover" || L === "recap")) { const e = add({ k: "badge", x: x + dx, y: y + dy, r, n: String(n), d, motion: "pop" }); box("badge", x + dx, y + dy, r * 1.1, r * 1.1, String(n), e); } };
    const deco = (list, spots) => (list || []).slice(0, 3).forEach((ic, i) => add({ k: "sticker", x: spots[i][0], y: spots[i][1], w: 170, h: 170, shape: "circle", tint: ["sun", "mint", "rose"][i % 3], icon: ic, is: 0.4, rot: spots[i][2], d: 0.55 + i * 0.14, motion: "pop", deco: true }));
    const cardIs = (w, h, k = 0.8) => (Math.min(w, h) / 360) * k;

    if (L === "cover") {
      const maxW = 740, ts = fitSize(sh.title, 120, maxW * 1.6), lines = wrap(sh.title, ts, maxW), size = lines.length > 1 ? Math.min(ts, 112) : Math.min(ts, 132), ln = wrap(sh.title, size, maxW), lh = size * 1.18;
      const body = ln.length * lh + (sh.sub ? 84 : 0), ch = Math.max(480, body + 250), cy = 790 + dy, top = cy - body / 2 + 20;
      add({ k: "sticker", x: 540 + dx, y: cy, w: 860, h: ch, shape: "card", tint: sh.tint || "sun", icon: null, rot: -1.5, d: 0, card: true });
      ln.forEach((t, i) => { const e = add({ k: "text", x: 540 + dx, y: top + i * lh + lh / 2, size, text: t, color: "ink", weight: 800, d: 0.15 + i * 0.12, motion: "pop" }); box("title", 540 + dx, top + i * lh + lh / 2, estW(t, size), size * 1.15, t, e); });
      if (sh.sub) { const ss = fitSize(sh.sub, 54, maxW), y = top + ln.length * lh + 40; const e = add({ k: "text", x: 540 + dx, y, size: ss, text: sh.sub, color: "a", weight: 700, d: 0.5, motion: "pop" }); box("sub", 540 + dx, y, estW(sh.sub, ss), ss * 1.2, sh.sub, e); }
      add({ k: "sticker", x: 790 + dx, y: cy - ch / 2 - 20, w: 300, h: 300, shape: "circle", tint: "white", icon: sh.icon || "star", is: 0.7, rot: 8, d: 0.35, motion: "pop" });
      const pill = sh.pill === false ? null : sh.pill || T.steps(info.N);
      if (pill) { const pw = estW(pill, 52) + 90; add({ k: "pill", x: 300 + dx, y: cy + ch / 2 + 20, w: pw, h: 96, text: pill, size: 52, rot: -4, d: 0.7, motion: "pop" }); box("pill", 300 + dx, cy + ch / 2 + 20, estW(pill, 52), 62, pill, null); }
      deco(sh.deco, [[860, cy + ch / 2 - 40, 10], [180, cy - ch / 2 + 40, -9], [900, cy + 40, 7]]);
    } else if (L === "hero") {
      const cw = 760, chh = 640, cy = 740 + dy;
      add({ k: "sticker", x: 540 + dx, y: cy, w: cw, h: chh, shape, tint, icon: sh.icon, is: cardIs(cw, chh, 0.86), iy: -10, rot: -1.6, d: 0, hand: !!sh.hand, main: true });
      badge(200, 455);
      tag(540 + dx, 1165 + dy, 780, sh.title, sh.sub, { rot: 0.8 });
      deco(sh.deco, [[850, 440, 8], [215, 985, -8], [870, 990, 6]]);
    } else if (L === "versus") {
      tag(590 + dx, 420 + dy, 640, sh.title, null, { size: 60 });
      badge(155, 420, 76);
      const cw = 400, chh = 470, cy = 800 + dy, A = sh.a || {}, B = sh.b || {};
      add({ k: "sticker", x: 290 + dx, y: cy, w: cw, h: chh, shape, tint: A.tint || "sky", icon: A.icon, is: cardIs(cw, chh, 0.78), rot: -2, d: 0, hand: !!sh.hand, main: true });
      add({ k: "sticker", x: 750 + dx, y: cy, w: cw, h: chh, shape, tint: B.tint || "mint", icon: B.icon, is: cardIs(cw, chh, 0.78), rot: 2, d: 0.5, motion: sh.motion || "slide", from: "right" });
      add({ k: "sticker", x: 520 + dx, y: cy, w: 150, h: 150, shape: "circle", tint: "white", icon: sh.mid || "arrow", is: 0.34, rot: 0, d: 0.95, motion: "pop" });
      tag(290 + dx, 1110 + dy, 400, A.label || "", null, { size: 46, d: 0.25, minW: 260 }); tag(750 + dx, 1110 + dy, 400, B.label || "", null, { size: 46, d: 0.75, minW: 260 });
    } else if (L === "checklist") {
      tag(590 + dx, 420 + dy, 640, sh.title, null, { size: 60 });
      badge(155, 420, 76);
      const items = (sh.items || []).slice(0, 4), N = items.length, hr = N <= 2 ? 330 : N === 3 ? 260 : 180, top = 520 + dy;
      items.forEach((it, i) => {
        const y = top + i * (hr + 24) + hr / 2, lx = 140 + hr + 30, lw = 830 - lx, ls = fitSize(it.label || "", N === 4 ? 50 : 56, lw * 1.7), ln = wrap(it.label || "", ls, lw), lh = ls * 1.2;
        const x = 540 + dx + (i % 2 ? 14 : -14), d = i * 0.55;
        add({ k: "sticker", x, y, w: 800, h: hr, shape: "card", tint: it.tint || ["sky", "sun", "mint", "rose"][i % 4], icon: null, rot: i % 2 ? 0.6 : -0.6, d, motion: i % 2 ? "slide" : "pop", from: "left", card: true });
        add({ k: "sticker", x: 140 + hr / 2 + 14 + dx, y, w: hr - 36, h: hr - 36, shape: "circle", tint: "white", icon: it.icon || ROW_ICON_FALLBACK, is: (hr - 36) / 360 * 0.8, rot: 0, d: d + 0.12, motion: "pop" });
        ln.slice(0, 2).forEach((t, j, arr) => { const ty = y + (j - (arr.length - 1) / 2) * lh, e = add({ k: "text", x: lx + dx, y: ty, size: ls, text: t, align: "left", color: "ink", weight: 700, d: d + 0.2, motion: "pop" }); box("label", lx + estW(t, ls) / 2 + dx, ty, estW(t, ls), ls * 1.15, t, e); });
        add({ k: "tick", x: 888 + dx, y, r: 40, d: d + 0.55, motion: "pop", at: it.at });
      });
    } else if (L === "timer") {
      const cy = 800 + dy, sec = Math.max(1, +sh.seconds || 20), unit = sh.unit != null ? sh.unit : lang === "en" ? "seconds" : "วินาที", numS = 250;
      add({ k: "timer", x: 540 + dx, y: cy, r: 300, seconds: sec, unit, tint: sh.tint || "white", numSize: numS, unitSize: 60, d: 0, motion: sh.motion || "slap", ring: sh.ring || "ring", main: true });
      box("number", 540 + dx, cy - 30, estW(String(sec), numS) * 0.95, numS * 0.9, String(sec), null);
      if (unit) box("unit", 540 + dx, cy + 140, estW(unit, 60), 70, unit, null);
      badge(205, 495);
      add({ k: "sticker", x: 830 + dx, y: 478, w: 250, h: 250, shape: "circle", tint: sh.tint2 || "sun", icon: sh.icon || "stopwatch", is: 0.55, rot: 8, d: 0.4, motion: "pop" });
      tag(540 + dx, 1205 + dy, 780, sh.title || "", sh.sub, { rot: 0.6, d: 0.35 });
    } else if (L === "warning") {
      const cy = 760 + dy, tone = sh.tone || "warn", TN = TONES[tone] || TONES.warn;
      add({ k: "sticker", x: 540 + dx, y: cy, w: 760, h: 640, shape: "card", tint: sh.tint || "white", icon: sh.icon, is: cardIs(760, 520, 0.9), iy: 40, rot: 1.4, d: 0, hazard: TN, main: true });
      badge(200, 455);
      add({ k: "sticker", x: 850 + dx, y: 440, w: 190, h: 190, shape: "circle", tint: tone === "ok" ? "mint" : tone === "stop" ? "rose" : "sun", icon: tone === "ok" ? "check" : tone === "stop" ? "cross" : "warn", is: 0.46, rot: 10, d: 0.5, motion: "wobble" });
      tag(540 + dx, 1165 + dy, 780, sh.title, sh.sub, { rot: -0.6, tone });
    } else if (L === "tip") {
      const cy = 760 + dy, head = sh.title || (lang === "en" ? "Tip" : "เคล็ดลับ"), ts = 54, lw = 590, ln = wrap(sh.text || "", ts, lw).slice(0, 4), lh = ts * 1.3;
      add({ k: "note", x: 540 + dx, y: cy, w: 720, h: 600, rot: 0, d: 0, main: true, tint: sh.tint || "sun" });
      badge(200, 440);
      const hx = 215 + dx, hy = cy - 320 + 120;
      const he = add({ k: "text", x: hx, y: hy, size: 56, text: head, align: "left", color: "a", weight: 800, d: 0.25, motion: "pop" }); box("heading", hx + estW(head, 56) / 2, hy, estW(head, 56), 66, head, he);
      add({ k: "sticker", x: 745 + dx, y: cy - 320 + 118, w: 190, h: 190, shape: "circle", tint: "white", icon: sh.icon || "lightbulb", is: 0.46, rot: 6, d: 0.35, motion: "pop" });
      ln.forEach((t, i) => { const y = cy - 20 + i * lh, e = add({ k: "text", x: 215 + dx, y, size: ts, text: t, align: "left", color: "ink", weight: 600, d: 0.5 + i * 0.12, motion: "pop" }); box("text", 215 + estW(t, ts) / 2 + dx, y, estW(t, ts), ts * 1.15, t, e); });
    } else if (L === "number") {
      const cy = 790 + dy, v = String(sh.value), numS = v.length <= 2 ? 330 : v.length === 3 ? 270 : 210, unit = sh.unit || "";
      add({ k: "burst", x: 540 + dx, y: cy, r: 335, d: 0, motion: sh.motion || "pop", main: true, tint: "a" });
      const e = add({ k: "text", x: 540 + dx, y: cy - (unit ? 40 : 0), size: numS, text: v, color: "white", weight: 800, outline: true, d: 0.2, motion: "pop" }); box("number", 540 + dx, cy - (unit ? 40 : 0), estW(v, numS), numS * 0.95, v, e);
      if (unit) { const us = fitSize(unit, 78, 520); const ue = add({ k: "text", x: 540 + dx, y: cy + numS * 0.5 + 10, size: us, text: unit, color: "white", weight: 800, d: 0.4, motion: "pop" }); box("unit", 540 + dx, cy + numS * 0.5 + 10, estW(unit, us), us * 1.15, unit, ue); }
      badge(190, 470);
      if (sh.icon) add({ k: "sticker", x: 850 + dx, y: 470, w: 230, h: 230, shape: "circle", tint: "sun", icon: sh.icon, is: 0.5, rot: 9, d: 0.5, motion: "pop" });
      tag(540 + dx, 1205 + dy, 780, sh.title || "", sh.sub, { rot: 0.6 });
    } else if (L === "recap") {
      const steps = (info.steps || []).slice(0, 8), N = steps.length, cols = 2, rows = Math.max(1, Math.ceil(N / cols)), sz = rows <= 3 ? 190 : 155, gapY = rows <= 3 ? 225 : 175;
      const gridH = (rows - 1) * gapY + sz, h = gridH + 330, top = 810 + dy - h / 2;
      add({ k: "sheet", x: 540 + dx, y: 810 + dy, w: 880, h, d: 0, motion: "pop" });
      const title = sh.title || (lang === "en" ? "All done" : "ครบทุกขั้นตอน"), ts = fitSize(title, 64, 720);
      const te = add({ k: "text", x: 540 + dx, y: top + 110, size: ts, text: title, color: "ink", weight: 800, d: 0.2, motion: "pop" }); box("title", 540 + dx, top + 110, estW(title, ts), ts * 1.2, title, te);
      steps.forEach((st, i) => { const r = Math.floor(i / cols), c = i % cols, cnt = Math.min(cols, N - r * cols), x = 540 + dx + (cnt === 1 ? 0 : (c ? 1 : -1) * 215), y = top + 210 + sz / 2 + r * gapY;
        add({ k: "sticker", x, y, w: sz, h: sz, shape: i % 2 ? "circle" : "card", tint: st.tint || ["sky", "sun", "mint", "rose", "lilac", "sand"][i % 6], icon: st.icon || "check", is: sz / 360 * 0.74, rot: (i % 3 - 1) * 3, d: 0.35 + i * 0.16, motion: "pop" });
        add({ k: "badge", x: x - sz / 2 + 6, y: y - sz / 2 + 6, r: 42, n: String(st.n), d: 0.5 + i * 0.16, motion: "pop", small: true }); });
      const done = sh.done || T.done, dw = estW(done, 46) + 100, py = top + h - 24;
      add({ k: "pill", x: 540 + dx, y: py, w: dw, h: 92, text: done, size: 46, rot: -1.5, d: 0.35 + N * 0.16 + 0.1, motion: "pop" }); box("done", 540 + dx, py, estW(done, 46), 60, done, null);
    }
    return { els, boxes, layout: L };
  }

  // the shared "progress" widget (top of every step) - placement only, drawn by the kit
  const PROG = { y: 300, barY: 340, barW: 620 };

  Object.assign(K, { W, H, TAU, clamp, lerp, eio, eout, back, hash, rng, SHEETS, TINTS, TONES, SHAPES, MOTIONS, EXITS, PROGRESS, ENTER_DUR, EXIT_T, SAFE, STR, LAYOUTS, COMMON, LAYOUT_MOTION, estW, wrap, fitSize, expand, PROG });
})((typeof window !== "undefined" ? (window.STK = window.STK || {}) : {}));
// genhaha:51a2907c7c1c
