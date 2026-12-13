// sk-kit.js — "Sketchbook" engine (templates/sketchbook, docs/37-sketchbook.md).
// A sepia-ink sketchbook: every shot is a page that is DRAWN stroke by stroke (stroke-dashoffset) on aged paper — wobbly hand-drawn lines, a "boiling" line filter,
// paper grain / stains / vignette / torn page edge, and ink-blot / page-turn / scribble transitions. Everything is a PURE FUNCTION of t:
// one GSAP tween drives a clock whose setter calls draw(t) (onUpdate is not called by seek()). Works at any size: 1920×1080 (landscape) or 1080×1920 (portrait) —
// the size is read from #root data-width / data-height. LANDSCAPE: the page is the art (world = canvas, items in 1920x1080 pixels). PORTRAIT (height > width): the SAME scene data
// is drawn as a feathered vertical vignette (SCENE.window, default x 50 y 130 w 980 h 1120) on the page; the world stays 1920x1080 and the camera crops it, text goes below.
// Per-aspect tweaks live in the data: item.tall / item.wide = option overrides ({ x, y, s, hide:true … }), item.only = "tall"|"wide", shot.tallCam / shot.wideCam = camera keys.
//
//   const tl = gsap.timeline({ paused: true }), M = Motion(tl);
//   Sketch(tl, M, SCENE);          // SCENE = { accent, page, shots: [{ shot, trans, cam, items: [{ type, x, y, … }] }] }
//   M.subtitles({ avTop: null });
//
// Item = { type, x, y, s, rot, t0, t1, draw, in, out, move, fixed, …type options }.  Types live in sk-art.js (scenery / props / people) and sk-fx.js (rain, glow, marks …).
// Add your own:  SK.def("name", (o, H, g) => (lt, P, abs) => {}, { draw: 1.2 })   H = helpers (ink, el, grad, T, mulberry, PAL, W, H …), g = the item's <g> (draw at local 0,0).
//   const ink = H.ink(g, o);  ink.line / rect / ell / poly / curve / path / wash / hatch   → strokes are drawn on in order by P (0→1) automatically.
(function () {
  const NS = "http://www.w3.org/2000/svg";
  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), lerp = (a, b, f) => a + (b - a) * f;
  const E = {
    lin: (x) => x, out: (x) => 1 - Math.pow(1 - x, 3), in: (x) => x * x * x, sine: (x) => 0.5 - 0.5 * Math.cos(Math.PI * x),
    inOut: (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2),
    back: (x, c = 1.7) => 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2),
  };
  const mulberry = (seed) => { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
  const el = (tag, attrs, parent) => { const e = document.createElementNS(NS, tag); if (attrs) for (const k in attrs) e.setAttribute(k, attrs[k]); if (parent) parent.appendChild(e); return e; };
  const set = (e, attrs) => { for (const k in attrs) e.setAttribute(k, attrs[k]); return e; };
  const PAL = { ink: "#3a2716", ink2: "#6a4e30", paper: "#ecdcb6", paperLo: "#d8c08e", tan: "#d2b480", brown: "#a98456", dark: "#2a1d12", accent: "#a63d24", water: "#b7bea5", glow: "#ffd98a", sky: "#f1dfb8" };

  const ITEMS = {}; let uidN = 0, curInks = null;
  const SK = (window.SK = { def: (name, fn, flags = {}) => { ITEMS[name] = { fn, flags }; }, E, clamp, lerp, mulberry, el, set, PAL, ITEMS, uid: () => uidN++ });

  // ---------- gradients ----------
  let defs, gid = 0; const gradCache = new Map();
  /** gradient → "url(#id)"; stops [[offset, color, opacity?], …]; attrs in objectBoundingBox units */
  const grad = (key, type, attrs, stops) => {
    if (gradCache.has(key)) return gradCache.get(key);
    const id = "skg" + gid++, g = el(type === "radial" ? "radialGradient" : "linearGradient", { id, ...attrs }, defs);
    stops.forEach(([o, c, a]) => el("stop", { offset: o, "stop-color": c, "stop-opacity": a ?? 1 }, g));
    const u = `url(#${id})`; gradCache.set(key, u); return u;
  };
  let mctx; const mw = (text, size, weight = 600) => { mctx = mctx || document.createElement("canvas").getContext("2d"); mctx.font = `${weight} ${size}px Mali, sans-serif`; return mctx.measureText(text).width; };
  const f1 = (v) => (Math.round(v * 10) / 10).toString();
  const pl = (pts, closed) => "M" + pts.map((p) => f1(p[0]) + " " + f1(p[1])).join("L") + (closed ? "Z" : "");
  const wave = (x0, x1, y, amp, seed, step = 30, f = 1) => { const r = mulberry(seed), a = r() * 6, b = r() * 6, c = r() * 6, pts = []; for (let x = x0; x <= x1 + step; x += step) pts.push([x, y + amp * (0.6 * Math.sin(x * 0.006 * f + a) + 0.3 * Math.sin(x * 0.017 * f + b) + 0.1 * Math.sin(x * 0.043 * f + c))]); return pts; };

  // ---------- ink: hand-drawn strokes that draw on ----------
  /** H.ink(g, o) → collector. Items draw with it; the engine calls .draw(P) (P = 0→1 draw-on progress) before the item's own update. */
  function makeInk(g, o) {
    const r = mulberry(o.seed ?? uidN++ * 7919 + 11), strokes = [], washes = [];
    let lastP = -1;
    const rough = (pts, closed, amp, step) => {
      const out = [], n = pts.length, segs = closed ? n : n - 1;
      for (let i = 0; i < segs; i++) {
        const a = pts[i], b = pts[(i + 1) % n], dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 1, k = Math.max(1, Math.round(L / step)), nx = -dy / L, ny = dx / L;
        for (let j = 0; j < k; j++) { const f = j / k, jj = (j === 0 ? 0.5 : 1) * (r() - 0.5) * 2 * amp; out.push([a[0] + dx * f + nx * jj, a[1] + dy * f + ny * jj]); }
      }
      if (!closed) { const l = pts[n - 1]; out.push([l[0] + (r() - 0.5) * amp, l[1] + (r() - 0.5) * amp]); }
      return out;
    };
    const A = (opt) => opt.amp ?? o.amp ?? 1.3, STEP = (opt) => opt.step ?? 26;
    const strokeEl = (d, opt, w, op) => el("path", { d, fill: "none", stroke: opt.c || PAL.ink, "stroke-width": w, "stroke-linecap": "round", "stroke-linejoin": "round", pathLength: 1, "stroke-dasharray": "1 1", "stroke-dashoffset": 1, opacity: 0 }, opt.parent || g);
    const add = (d, opt, d2) => {
      const w = opt.w ?? 3, els = [strokeEl(d, opt, w, 1)];
      if (opt.dbl !== false && d2) els.push(strokeEl(d2, opt, w * 0.55, 0.5));
      const rec = { els, op: opt.op ?? 1, set(dd) { els[0].setAttribute("d", dd); } };
      strokes.push(rec); return rec;
    };
    const washEl = (d, color, op, parent, dx = 2.5, dy = 2) => { const e = el("path", { d, fill: color, opacity: 0, transform: `translate(${dx} ${dy})` }, parent || g); const rec = { e, op }; washes.push(rec); return rec; };
    const ink = {
      r, rough, strokes, washes,
      wash(d, color = PAL.tan, op = 0.55, opt = {}) { return washEl(d, color, op, opt.parent, opt.dx, opt.dy); },
      path(d, opt = {}) { return add(d, opt, null); },
      poly(pts, closed, opt = {}) {
        if (opt.fill) washEl(pl(pts, closed), opt.fill, opt.fop ?? 0.6, opt.parent);
        return add(pl(rough(pts, closed, A(opt), STEP(opt)), closed), opt, opt.dbl === false ? null : pl(rough(pts, closed, A(opt) * 1.6, STEP(opt)), closed));
      },
      line(x1, y1, x2, y2, opt = {}) { return ink.poly([[x1, y1], [x2, y2]], false, { ...opt, dbl: opt.dbl ?? false }); },
      rect(x, y, w, h, opt = {}) { return ink.poly([[x, y], [x + w, y], [x + w, y + h], [x, y + h]], true, opt); },
      /** wobbly ellipse that overshoots its start a little, like a pen loop */
      ell(cx, cy, rx, ry, opt = {}) {
        const circ = Math.PI * (rx + ry), n = Math.max(12, Math.round(circ / 16)), a0 = opt.a0 ?? r() * 6.28, pts = [], full = opt.arc ?? 1.04;
        for (let i = 0; i <= n; i++) { const a = a0 + (i / n) * Math.PI * 2 * full, k = 1 + (i / n) * 0.025 + (r() - 0.5) * 0.03; pts.push([cx + Math.cos(a) * rx * k, cy + Math.sin(a) * ry * k]); }
        if (opt.fill) washEl(pl(pts.slice(0, n), true), opt.fill, opt.fop ?? 0.6, opt.parent);
        return add(pl(pts, false), opt, opt.dbl === false ? null : pl(pts.map((p) => [p[0] + (r() - 0.5) * 3, p[1] + (r() - 0.5) * 3]), false));
      },
      /** smooth open curve through points (Catmull-ish via quadratic midpoints) */
      curve(pts, opt = {}) {
        const q = (P) => { let d = "M" + f1(P[0][0]) + " " + f1(P[0][1]); for (let i = 1; i < P.length - 1; i++) { const m = [(P[i][0] + P[i + 1][0]) / 2, (P[i][1] + P[i + 1][1]) / 2]; d += `Q${f1(P[i][0])} ${f1(P[i][1])} ${f1(m[0])} ${f1(m[1])}`; } const l = P[P.length - 1]; return d + `L${f1(l[0])} ${f1(l[1])}`; };
        const jit = (P, a) => P.map((p) => [p[0] + (r() - 0.5) * a, p[1] + (r() - 0.5) * a]);
        const dd = q(jit(pts, A(opt) * 2));
        if (opt.fill) washEl(q(pts) + "Z", opt.fill, opt.fop ?? 0.6, opt.parent);
        return add(dd, opt, opt.dbl === false ? null : q(jit(pts, A(opt) * 3.4)));
      },
      /** parallel slanted ticks inside a rect, as one stroke */
      hatch(x, y, w, h, opt = {}) {
        const gap = opt.gap ?? 14, dir = opt.dir ?? 1; let d = "";
        for (let c = gap; c < w + h; c += gap) {
          const x0 = Math.min(c, w), y0 = c - x0, y1 = Math.min(c, h), x1 = c - y1;   // diagonal x+y=c clipped to the rect
          const ax = dir > 0 ? x + x0 : x + w - x0, bx = dir > 0 ? x + x1 : x + w - x1;
          d += `M${f1(ax + (r() - 0.5) * 2)} ${f1(y + y0)}L${f1(bx + (r() - 0.5) * 2)} ${f1(y + y1)}`;
        }
        return add(d, { w: 1.6, ...opt }, null);
      },
      draw(P) {
        if (Math.abs(P - lastP) < 1e-4) return; lastP = P;
        const n = strokes.length, wd = clamp(2.6 / Math.max(1, n), 0.22, 1);
        strokes.forEach((s, i) => {
          const loc = clamp((P - (i / n) * (1 - wd)) / wd);
          s.els.forEach((e, k) => { e.setAttribute("stroke-dashoffset", (1 - loc).toFixed(4)); e.setAttribute("opacity", loc > 0.001 ? (k ? s.op * 0.5 : s.op) : 0); });
        });
        const wf = clamp((P - 0.3) / 0.7);
        washes.forEach((w) => w.e.setAttribute("opacity", (wf * w.op).toFixed(3)));
      },
    };
    (curInks || (curInks = [])).push(ink);
    return ink;
  }
  const H0 = { el, set, grad, mw, wave, pl, mulberry, E, clamp, lerp, PAL, f1, ink: makeInk };

  // ---------- build: items → <g> with an update(t) closure ----------
  function build(list, parent, Hs) {
    const nodes = [];
    for (const o of list || []) {
      if (!o) continue;
      const def = ITEMS[o.type]; if (!def) throw new Error(`sketchbook: unknown item type "${o.type}" — have: ${Object.keys(ITEMS).join(", ")}`);
      let wrap = parent;
      if (o.clip) { const cid = "skclip" + uidN++, cpe = el("clipPath", { id: cid }, defs); el("rect", { x: o.clip[0], y: o.clip[1], width: o.clip[2], height: o.clip[3] }, cpe); wrap = el("g", { "clip-path": `url(#${cid})` }, parent); }   // clip: [x, y, w, h] in world pixels
      const T = Hs.T, g = el("g", { display: "none" }, wrap), f = def.flags;
      curInks = [];
      const t0 = T(o.t0, 0), t1 = T(o.t1, Infinity), inK = o.in ?? f.in ?? "draw", dur = o.draw ?? f.draw ?? (inK === "draw" ? 1.2 : 0.4), outDur = o.outDur ?? 0.3;
      const upd = def.fn(o, Hs, g);
      const inks = curInks; curInks = null;
      const mv = o.move ? { to: o.move.to, t0: T(o.move.t0, t0), t1: T(o.move.t1, t0 + 1), ease: E[o.move.ease || "inOut"] } : null;
      nodes.push({ o, g, inks, t0, t1, dur, outDur, inK, out: o.out ?? "fade", mv, upd: typeof upd === "function" ? upd : null, shown: false });
    }
    return {
      update(lt) {
        for (const n of nodes) {
          const { o } = n, vis = lt >= n.t0 && lt < n.t1 + (n.out === "none" ? 0 : n.outDur);
          if (vis !== n.shown) { n.g.setAttribute("display", vis ? "inline" : "none"); n.shown = vis; }
          if (!vis) continue;
          const a = n.dur <= 0.011 ? 1 : clamp((lt - n.t0) / n.dur), q = lt > n.t1 ? clamp((lt - n.t1) / n.outDur) : 0;
          const P = n.inK === "draw" ? 1 - Math.pow(1 - a, 1.5) : 1;
          let x = o.x || 0, y = o.y || 0, s = o.s ?? 1, op = 1;
          if (n.mv) { const k = n.mv.ease(clamp((lt - n.mv.t0) / Math.max(0.001, n.mv.t1 - n.mv.t0))); const to = n.mv.to; x = lerp(x, Array.isArray(to) ? to[0] : to, k); if (Array.isArray(to)) y = lerp(y, to[1], k); }   // move.to = x or [x, y]
          if (n.inK === "fade") op = a; else if (n.inK === "pop") { s *= lerp(0.5, 1, E.back(a)); op = clamp(a * 3); }
          if (q > 0) op *= 1 - q;
          const sx = o.flip ? -s : s;
          n.g.setAttribute("transform", `translate(${x.toFixed(2)} ${y.toFixed(2)})${o.rot ? ` rotate(${o.rot})` : ""}${sx !== 1 || s !== 1 ? ` scale(${sx.toFixed(4)} ${s.toFixed(4)})` : ""}`);
          n.g.setAttribute("opacity", op.toFixed(3));
          for (const k of n.inks) k.draw(P);
          if (n.upd) n.upd(lt - n.t0, P, lt, { x, y, s });
        }
      },
    };
  }

  // ---------- Sketch(): page, shots, camera, transitions, clock ----------
  window.Sketch = function (tl, M, SCENE) {   // SCENE may be replaced by the validated copy below
    const root = document.querySelector("#root"), stage = document.querySelector("#stage");
    if (window.SketchValidate) SCENE = window.SketchValidate(SCENE, M, SK);   // named errors + did-you-mean; bad items are dropped, the page still opens
    const W = +root.dataset.width, HH = +root.dataset.height;          // the canvas
    const portrait = HH > W;
    const WW = portrait ? (SCENE.world?.[0] ?? 1920) : W, WH = portrait ? (SCENE.world?.[1] ?? 1080) : HH;   // the world the art is drawn in
    const win = portrait ? Object.assign({ x: 50, y: 130, w: 980, h: 1120 }, SCENE.window || {}) : { x: 0, y: 0, w: W, h: HH };
    const VC = [win.x + win.w / 2, win.y + win.h / 2];                  // where the camera centre lands on the canvas
    const svg = el("svg", { id: "sk", width: W, height: HH, viewBox: `0 0 ${W} ${HH}`, "data-layout-allow-overflow": "" }, stage);
    defs = el("defs", null, svg); gradCache.clear(); uidN = 0;
    const accent = SCENE.accent || PAL.accent; PAL.accent = accent;
    document.body.classList.remove(portrait ? "wide" : "tall"); document.body.classList.add(portrait ? "tall" : "wide");

    // filters: line boil (re-seeded a few times per second), paper grain, page shadow
    const boil = el("filter", { id: "sk-boil", filterUnits: "userSpaceOnUse", x: 0, y: 0, width: W, height: HH }, defs);
    const turb = el("feTurbulence", { type: "fractalNoise", baseFrequency: SCENE.boilFreq ?? 0.02, numOctaves: 2, seed: 1, result: "n" }, boil);
    el("feDisplacementMap", { in: "SourceGraphic", in2: "n", scale: SCENE.boilAmp ?? 4.5, xChannelSelector: "R", yChannelSelector: "G" }, boil);
    const gr = el("filter", { id: "sk-grain", x: 0, y: 0, width: "100%", height: "100%" }, defs);
    el("feTurbulence", { type: "fractalNoise", baseFrequency: 0.75, numOctaves: 3, seed: 9, result: "n" }, gr);
    el("feColorMatrix", { type: "matrix", values: "0 0 0 0 0.30  0 0 0 0 0.20  0 0 0 0 0.10  0 0 0 1.1 -0.38" }, gr);
    const sh = el("filter", { id: "sk-shadow", x: "-5%", y: "-5%", width: "110%", height: "115%" }, defs);
    el("feDropShadow", { dx: 0, dy: 8, stdDeviation: 12, "flood-color": "#000", "flood-opacity": 0.55 }, sh);

    // page: torn edge path
    const full = SCENE.page === "full", m = full ? -4 : SCENE.margin ?? 30, pr = mulberry(42), pts = [];
    const edge = (x0, y0, x1, y1, amp) => { const L = Math.hypot(x1 - x0, y1 - y0), k = Math.round(L / 22); for (let i = 0; i < k; i++) { const f = i / k, j = (pr() - 0.5) * 2 * amp * (pr() < 0.12 ? 1.8 : 0.6); const nx = (y1 - y0) / L, ny = -(x1 - x0) / L; pts.push([x0 + (x1 - x0) * f + nx * j, y0 + (y1 - y0) * f + ny * j]); } };
    edge(m, m, W - m, m, 7); edge(W - m, m, W - m, HH - m, 6); edge(W - m, HH - m, m, HH - m, 8); edge(m, HH - m, m, m, 6);
    const pagePath = pl(pts, true);
    el("rect", { width: W, height: HH, fill: grad("bk", "radial", { cx: 0.5, cy: 0.5, r: 0.75 }, [[0, "#3a2a1a"], [1, "#1c130b"]]) }, svg);
    if (!full) el("path", { d: pagePath, fill: PAL.paper, filter: "url(#sk-shadow)" }, svg);
    const cp = el("clipPath", { id: "sk-clip" }, defs); el("path", { d: pagePath }, cp);
    const page = el("g", { "clip-path": "url(#sk-clip)" }, svg);
    el("rect", { width: W, height: HH, fill: grad("paper", "radial", { cx: 0.5, cy: 0.45, r: 0.8 }, [[0, "#f1e3be"], [0.7, PAL.paper], [1, PAL.paperLo]]) }, page);
    for (let i = 0; i < (SCENE.stains ?? 6); i++) {   // coffee-ish stains + foxing
      const rx = 60 + pr() * 170, ry = rx * (0.5 + pr() * 0.5), cx = pr() * W, cy = pr() * HH;
      el("ellipse", { cx, cy, rx, ry, fill: grad("st" + i, "radial", { cx: 0.5, cy: 0.5, r: 0.5 }, [[0, "#b08a4c", 0.0], [0.5, "#b08a4c", 0.05], [0.85, "#8a6530", 0.1], [1, "#8a6530", 0]]) }, page);
    }
    el("path", { d: `M${W * 0.5} 0 L${W * 0.5 + 6} ${HH}`, stroke: "#9b7a45", "stroke-width": 2, opacity: 0.16, fill: "none" }, page);   // fold crease
    let view = page;   // portrait: the picture lives in a feathered, slightly ragged window (mask) — the page and the text stay outside it
    if (portrait) {
      const vm = el("mask", { id: "sk-vmask", maskUnits: "userSpaceOnUse", x: 0, y: 0, width: W, height: HH }, defs);
      const vf = el("filter", { id: "sk-vblur", x: "-8%", y: "-8%", width: "116%", height: "116%" }, defs); el("feGaussianBlur", { stdDeviation: SCENE.windowSoft ?? 9 }, vf);
      const vr = mulberry(77), vp = [], ins = 16, sx = win.x + ins, sy = win.y + ins, sw = win.w - ins * 2, sh = win.h - ins * 2, jit = () => (vr() - 0.5) * 14;
      for (let i = 0; i < 40; i++) vp.push([sx + (sw * i) / 40 + jit(), sy + jit()]);
      for (let i = 0; i < 44; i++) vp.push([sx + sw + jit(), sy + (sh * i) / 44 + jit()]);
      for (let i = 0; i < 40; i++) vp.push([sx + sw - (sw * i) / 40 + jit(), sy + sh + jit()]);
      for (let i = 0; i < 44; i++) vp.push([sx + jit(), sy + sh - (sh * i) / 44 + jit()]);
      el("path", { d: pl(vp, true), fill: "#fff", filter: "url(#sk-vblur)" }, vm);
      view = el("g", { mask: "url(#sk-vmask)" }, page);
      // a small hand-drawn flourish under the picture (static, quiet)
      el("path", { d: `M${W / 2 - 150} ${win.y + win.h + 26}q40 -10 80 0t80 0t80 0t70 -2`, fill: "none", stroke: PAL.ink2, "stroke-width": 2.4, "stroke-linecap": "round", opacity: 0.4 }, page);
    }
    const world = el("g", { filter: SCENE.boil === false ? "" : "url(#sk-boil)", "data-layout-allow-overflow": "" }, view);
    const hudAll = el("g", { transform: `translate(${VC[0] - WW / 2} ${VC[1] - WH / 2})` }, view);
    const ovl = el("g", {}, view);

    const shots = SCENE.shots.map((spec, si) => {
      const nx = SCENE.shots[si + 1], start = M.S(spec.shot), dur = nx ? M.S(nx.shot) - start : M.D(spec.shot);   // pages cut at the next shot's start (tts.mjs overlaps the sections by 0.6 s for crossfades — not wanted here)
      const T = (v, d) => {
        if (v == null) return d;
        if (typeof v === "number") return v;
        let m = /^end([+-]\d*\.?\d+)?$/.exec(v); if (m) return dur + (m[1] ? parseFloat(m[1]) : 0);
        m = /^@([A-Za-z0-9_]+)(?::([^+\-.]+))?(\.end)?([+-]\d*\.?\d+)?$/.exec(v);
        if (!m) { const msg = `bad time "${v}" (use seconds, "@key", "@key.end", "@key:word", "@key+0.3", "end-0.5")`; if (window.SkErr) { window.SkErr(`sketchbook: ${msg}`); return d; } throw new Error(`sketchbook: ${msg}`); }
        const base = m[2] ? M.atW(m[1], m[2]) : m[3] ? M.end(m[1]) : M.at(m[1]);
        return base + (m[4] ? parseFloat(m[4]) : 0) - start;
      };
      const Hs = Object.assign(Object.create(H0), { T, W: WW, H: WH, portrait, accent, build: (l, p) => build(l, p, Hs) });
      const g = el("g", { display: "none" }, world), cam = el("g", {}, g), hud = el("g", {}, hudAll); hud.setAttribute("display", "none");
      const mine = (spec.items || []).filter((i) => i && i.only !== (portrait ? "wide" : "tall")).map((i) => { const ov = portrait ? i.tall : i.wide; return ov ? { ...i, ...ov } : i; }).filter((i) => !i.hide);
      const B1 = build(mine.filter((i) => !i.fixed), cam, Hs), B2 = build(mine.filter((i) => i.fixed), hud, Hs);
      const camSpec = (portrait ? spec.tallCam : spec.wideCam) || spec.cam;
      const keys = (camSpec || [{ t: 0, at: [WW / 2, WH / 2], z: 1 }]).map((k) => ({ t: T(k.t, 0), at: k.at || [WW / 2, WH / 2], z: k.z ?? 1, e: E[k.ease || "inOut"] }));
      const events = (spec.events || []).map((e) => ({ ...e, t: T(e.t, 0) }));
      const fl = el("rect", { x: -200, y: -200, width: WW + 400, height: WH + 400, fill: "#fff3d0", opacity: 0, "pointer-events": "none" }, hud);
      return { spec, start, dur, end: start + dur, g, hud, cam, B1, B2, keys, events, fl, trans: spec.trans || "cut", at: spec.transAt || [0.5, 0.5], tdur: spec.transDur ?? 0.5 };
    });

    // ---------- transitions: blot (ink floods the page), turn (paper sheet sweeps), wash (fade through paper), scribble (zig-zag pencil) ----------
    const hyp = Math.hypot(W, HH);
    const blot = el("path", { fill: "#2c1d10", display: "none" }, ovl), drops = [0, 1, 2, 3].map(() => el("circle", { fill: "#2c1d10", display: "none" }, ovl));
    const br = mulberry(5), bpts = Array.from({ length: 56 }, (_, i) => { const a = (i / 56) * 6.2832; return [a, 0.78 + 0.2 * Math.sin(3 * a + 1) + 0.12 * Math.sin(7 * a + 2) + 0.07 * Math.sin(13 * a) + (br() - 0.5) * 0.05]; });
    const turnG = el("g", { display: "none" }, ovl);
    const tShade = el("rect", { y: 0, height: HH, fill: grad("tsh", "linear", { x1: 0, y1: 0, x2: 1, y2: 0 }, [[0, "#1a0f05", 0], [1, "#1a0f05", 0.5]]) }, turnG);
    const tPanel = el("rect", { y: 0, height: HH, fill: PAL.paper }, turnG);
    const tCurl = el("rect", { y: 0, height: HH, width: 90, fill: grad("tcu", "linear", { x1: 0, y1: 0, x2: 1, y2: 0 }, [[0, "#fff6dc", 0], [0.55, "#fff6dc", 0.7], [1, "#8a6a3a", 0.6]]) }, turnG);
    const washR = el("rect", { width: W, height: HH, fill: PAL.paper, opacity: 0, display: "none" }, ovl);
    const sr = mulberry(8), rows = 9, zz = [];
    for (let i = 0; i < rows; i++) { const y = ((i + 0.5) / rows) * HH, a = i % 2 ? [W + 80, -80] : [-80, W + 80]; zz.push([a[0], y + (sr() - 0.5) * 26], [a[1], y + (sr() - 0.5) * 26]); }
    const scrib = el("path", { d: pl(zz), fill: "none", stroke: "#5b4128", "stroke-width": HH / rows * 1.2, "stroke-linecap": "round", "stroke-linejoin": "round", pathLength: 1, "stroke-dasharray": "1 1", display: "none" }, ovl);
    const scrib2 = el("path", { d: pl(zz.map((p, i) => [p[0], p[1] + (i % 2 ? 30 : -30)])), fill: "none", stroke: "#2c1d10", "stroke-width": 16, "stroke-linecap": "round", "stroke-linejoin": "round", pathLength: 1, "stroke-dasharray": "1 1", display: "none" }, ovl);
    const hideOvl = () => { scrib2.setAttribute("display", "none"); blot.setAttribute("display", "none"); drops.forEach((d) => d.setAttribute("display", "none")); turnG.setAttribute("display", "none"); washR.setAttribute("display", "none"); scrib.setAttribute("display", "none"); };
    function cover(kind, k, side, at) {
      hideOvl(); if (k <= 0.001) return;
      if (kind === "blot") {
        const cx = at[0] * W, cy = at[1] * HH, R = hyp * 1.25 * k * (k > 0.98 ? 1.3 : 1);
        blot.setAttribute("display", "inline"); blot.setAttribute("d", pl(bpts.map(([a, rr]) => [cx + Math.cos(a) * R * rr, cy + Math.sin(a) * R * rr]), true));
        drops.forEach((d, i) => { if (k < 0.7) { const a = i * 1.7 + 0.4, rr = R * (0.95 + i * 0.12); set(d, { display: "inline", cx: cx + Math.cos(a) * rr, cy: cy + Math.sin(a) * rr, r: 6 + 10 * k * (i + 1) * 0.6 }); } });
      } else if (kind === "turn") {
        const e = side === "out" ? W * (1 - k) : W * k;
        turnG.setAttribute("display", "inline");
        if (side === "out") { set(tPanel, { x: e, width: W - e + 4 }); set(tCurl, { x: e, width: 90 }); set(tShade, { x: e - 120, width: 120 }); }
        else { set(tPanel, { x: -4, width: e + 4 }); set(tCurl, { x: e - 90, width: 90 }); set(tShade, { x: e, width: 120 }); }
        if (side === "in") tShade.setAttribute("transform", `translate(${2 * 0} 0)`);
        if (side === "out") tCurl.setAttribute("transform", `translate(0 0)`);
        tCurl.setAttribute("opacity", side === "out" ? 1 : 1);
        // mirror the shading so it falls on the page under the sheet's edge
        tShade.setAttribute("fill", grad(side === "out" ? "tsh" : "tsh2", "linear", { x1: 0, y1: 0, x2: 1, y2: 0 }, side === "out" ? [[0, "#1a0f05", 0], [1, "#1a0f05", 0.5]] : [[0, "#1a0f05", 0.5], [1, "#1a0f05", 0]]));
        tCurl.setAttribute("fill", grad(side === "out" ? "tcu" : "tcu2", "linear", { x1: 0, y1: 0, x2: 1, y2: 0 }, side === "out" ? [[0, "#fff6dc", 0], [0.55, "#fff6dc", 0.7], [1, "#8a6a3a", 0.6]] : [[0, "#8a6a3a", 0.6], [0.45, "#fff6dc", 0.7], [1, "#fff6dc", 0]]));
      } else if (kind === "wash") { washR.setAttribute("display", "inline"); washR.setAttribute("opacity", E.sine(k).toFixed(3)); }
      else if (kind === "scribble") { scrib.setAttribute("display", "inline"); scrib.setAttribute("stroke-dashoffset", (side === "out" ? 1 - k : -(1 - k)).toFixed(4)); scrib2.setAttribute("display", "inline"); const k2 = clamp(side === "out" ? k * 1.15 : k * 1.15 - 0.15); scrib2.setAttribute("stroke-dashoffset", (side === "out" ? 1 - k2 : -(1 - k2)).toFixed(4)); }
    }

    let last = null, boilSeed = 0;
    const FPSB = SCENE.boilFps ?? 6;
    function draw(t) {
      const s = shots.find((x) => t >= x.start - 1e-6 && t < x.end - 1e-6) || (t >= M.TOTAL - 0.05 ? shots[shots.length - 1] : null);
      if (last && last !== s) { last.g.setAttribute("display", "none"); last.hud.setAttribute("display", "none"); }
      last = s; if (!s) return;
      s.g.setAttribute("display", "inline"); s.hud.setAttribute("display", "inline");
      const lt = t - s.start;
      const bs = 1 + (Math.floor(t * FPSB) % 7); if (bs !== boilSeed) { boilSeed = bs; turb.setAttribute("seed", bs); }
      const K = s.keys; let a = K[0], b = K[0], f = 0;
      for (let i = 0; i < K.length; i++) { if (lt >= K[i].t) { a = K[i]; b = K[i + 1] || K[i]; } }
      if (b !== a) f = b.e(clamp((lt - a.t) / Math.max(0.001, b.t - a.t)));
      let cx = lerp(a.at[0], b.at[0], f), cy = lerp(a.at[1], b.at[1], f), z = lerp(a.z, b.z, f), sx = 0, sy = 0, fa = 0;
      if (s.spec.drift) { cx += Math.sin(lt * 0.7) * s.spec.drift; cy += Math.cos(lt * 0.5) * s.spec.drift * 0.6; }
      for (const e of s.events) {
        const d = lt - e.t; if (d < 0) continue;
        if (e.type === "shake") { const du = e.dur ?? 0.45, k = clamp(1 - d / du); if (k > 0) { sx += Math.sin(d * 95) * (e.amp ?? 10) * k; sy += Math.cos(d * 80) * (e.amp ?? 10) * 0.6 * k; } }
        if (e.type === "flash") { const du = e.dur ?? 0.3, k = clamp(1 - d / du); if (k > 0) fa = Math.max(fa, (e.amp ?? 0.6) * k); }
      }
      s.cam.setAttribute("transform", `translate(${(VC[0] + sx).toFixed(2)} ${(VC[1] + sy).toFixed(2)}) scale(${z.toFixed(4)}) translate(${(-cx).toFixed(2)} ${(-cy).toFixed(2)})`);
      s.fl.setAttribute("opacity", fa.toFixed(3));
      s.B1.update(lt); s.B2.update(lt);
      // transition overlay: this shot's own "in" at its start, the NEXT shot's "out" in this shot's last tdur
      const i = shots.indexOf(s), nx = shots[i + 1];
      let shown = false;
      if (s.trans !== "cut" && lt < s.tdur) { cover(s.trans, E.inOut(1 - lt / s.tdur), "in", s.at); shown = true; }
      else if (nx && nx.trans !== "cut" && lt > s.dur - nx.tdur) { cover(nx.trans, E.inOut((lt - (s.dur - nx.tdur)) / nx.tdur), "out", nx.at); shown = true; }
      if (!shown) hideOvl();
    }
    const clock = { _t: 0, get t() { return this._t; }, set t(v) { this._t = v; draw(v); } };
    tl.fromTo(clock, { t: 0 }, { t: M.TOTAL, duration: M.TOTAL, ease: "none", immediateRender: false }, 0);
    // vignette + grain on top of everything inside the page
    el("rect", { width: W, height: HH, fill: grad("vig", "radial", { cx: 0.5, cy: 0.5, r: 0.78 }, [[0.55, "#5a3b17", 0], [1, "#5a3b17", SCENE.vignette ?? 0.42]]), "pointer-events": "none", style: "mix-blend-mode:multiply" }, page);
    el("rect", { width: W, height: HH, filter: "url(#sk-grain)", opacity: SCENE.grain === false ? 0 : (SCENE.grain ?? 0.4), style: "mix-blend-mode:multiply", "pointer-events": "none" }, page);
    if (!full) { el("path", { d: pagePath, fill: "none", stroke: "#b9985a", "stroke-width": 2, opacity: 0.7 }, svg); }
    if (document.fonts && document.fonts.load) document.fonts.load("600 40px Mali").then(() => document.fonts.ready.then(() => draw(clock._t)));
    draw(0);
    window.__SB_ASPECT = portrait ? "9:16" : "16:9";
    const V = window.__SB_VALIDATION;
    if (V && V.errors.length) throw new Error(`SCENE has ${V.errors.length} error(s): ${V.errors.slice(0, 3).join(" | ")}`);
    window.__SB_READY = true;
    return { draw, shots, W, H: HH, portrait, win };
  };
})();
// genhaha:0569d641f1cf
