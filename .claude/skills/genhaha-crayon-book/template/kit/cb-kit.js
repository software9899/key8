// cb-kit.js — crayon-book player: reads CB_SCENE (data only) and paints ONE 1080×1920 canvas as a PURE FUNCTION of time.
//   CBK.boot(tl, SCENE)  validate (cb-validate.js) → red error card, or expand + build. Used by index.html (local) and a future MCP page.
// One shot = one PAGE of a picture book: toothy paper (+ a watercolour wash at night) → ground (meadow, room, sea …) → the cast (parts from cb-art.js)
// → hand-lettered heading / labels → printed words (the caption patch, screen-fixed). Everything drawn steps at 12 fps (lines boil, colouring
// scribbles in, poses swap); the camera and page turns run at 30 fps. The cut into a page is a transition (turn / flip / slide / cut); the cast arrives
// with the page's motion (scribble / bounce / wobble / sticker / zoom). Text stays inside y 250–1520 and x ≤ 952.
// Performance: paper + wax masks are baked once; each page is rendered once per 12 fps step and cached; HyperFrames seeks are batched with queueMicrotask.
(function (K) {
  "use strict";
  const { W, H, TAU, clamp, lerp, eo, eio, back, ih, mk, ctx, PALETTES, colOf, rgba, paper, mask, ribbon, hatch, pathOf, wrapFit, FONT_HEAD, FONT_CAP, pen, PARTS, GROUNDS, BORDERS, ell, star } = K;
  const STEP = 12, TURN = 0.55, CAP = { x0: 96, x1: 952, y0: 1300, y1: 1472 }, SAFE_R = 952;
  const fontH = (s) => `${s}px "${FONT_HEAD}", "${FONT_CAP}", sans-serif`;
  const fontC = (s) => `600 ${s}px "${FONT_CAP}", sans-serif`;
  const MOTION_DRAWS = { scribble: 1, zoom: 1, wobble: 1 };

  // ---------------------------------------------------------------- small canvas pool (bbox-sized scratch layers)
  const POOL = new Map();
  function scratch(w, h, tag) {
    w = Math.max(32, Math.ceil(w / 32) * 32); h = Math.max(32, Math.ceil(h / 32) * 32);
    const key = `${tag}:${w}x${h}`;
    let c = POOL.get(key);
    if (!c) { c = mk(w, h); POOL.set(key, c); if (POOL.size > 48) POOL.delete(POOL.keys().next().value); }
    return c;
  }

  // ---------------------------------------------------------------- part instances
  const partCache = new Map();
  function partOps(name, o) {
    const key = `${name}|${o.c || ""}|${o.c2 || ""}|${o.pose || ""}`;
    if (partCache.has(key)) return partCache.get(key);
    const P = pen(); PARTS[name].draw(P, o);
    let b = [1e9, 1e9, -1e9, -1e9];
    for (const op of P.ops) { const pts = op.pts || op.poly; if (pts) for (const [x, y] of pts) { if (x < b[0]) b[0] = x; if (y < b[1]) b[1] = y; if (x > b[2]) b[2] = x; if (y > b[3]) b[3] = y; } }
    const r = { ops: P.ops, bb: b, nOrd: P.ops.reduce((m, op) => Math.max(m, op.ord || 0), 0) + 1 };
    partCache.set(key, r); return r;
  }
  const scheduleOps = (ops, at, nOrd, speed = 1) => ops.map((op) => {
    const k = Math.min(0.9, 0.95 / Math.max(1, nOrd)) * speed, o = { ...op };
    if (op.k === "F") { o.t0 = at + 0.22 * speed + k * op.ord; o.dur = 0.36 * speed; }
    else { o.t0 = at + k * op.ord; o.dur = 0.26 * speed; }
    return o;
  });

  // ---------------------------------------------------------------- build one page (geometry once per shot)
  function buildShot(sh, S, i) {
    const t = sh.type, palId = sh.palette || (t === "bedtime" && S.palette !== "bedtime" ? "bedtime" : S.palette), pal = PALETTES[palId] || PALETTES.classic;
    const motion = sh.motion || S.motion, groundName = sh.ground || { title: "hills", story: "meadow", bigpic: "meadow", bedtime: "night", finale: "plain", compare: "none", count: "none", steps: "none" }[t];
    const night = groundName === "night" || (pal.night && t === "bedtime");
    const B = { sh, pal, motion, night, groups: [], insts: [], texts: [], extra: [], amp: sh.boil ?? (t === "bedtime" ? 0.45 : motion === "wobble" ? 2.3 : 1), draws: !!MOTION_DRAWS[motion] };
    const hasHead = !!sh.title && !["title", "finale"].includes(t);
    const R = t === "title" ? { x0: 0, y0: 250, x1: W, y1: 1270 } : t === "bigpic" ? { x0: 0, y0: hasHead ? 440 : 250, x1: W, y1: 1290 } : t === "finale" ? { x0: 40, y0: 1010, x1: 1040, y1: 1270 } : { x0: 0, y0: hasHead ? 450 : 260, x1: W, y1: 1270 };
    B.R = R;
    // ground + border (one group)
    const G = pen();
    let gy = R.y0 + (R.y1 - R.y0) * 0.75;
    if (groundName && groundName !== "none" && GROUNDS[groundName]) gy = GROUNDS[groundName](G, R, { night }) ?? gy;
    const border = sh.border || (t === "finale" && !S.border ? "scallop" : t === "title" && !S.border ? "stars" : S.border) || "none";
    if (BORDERS[border]) BORDERS[border](G, { x0: 40, y0: 40, x1: W - 40, y1: H - 40 });
    B.gy = gy;
    const gops = G.ops.map((op, k) => ({ ...op }));
    if (B.draws) { const n = gops.length || 1; gops.forEach((op, k) => { op.t0 = (op.k === "F" ? 0.12 : 0) + (0.5 * k) / n; op.dur = op.k === "F" ? 0.42 : 0.3; }); }
    B.ground = gops;
    if (night) B.wash = { y1: Math.min(gy + 40, R.y1), sweep: t === "bedtime" };

    // headings
    const head = (str, x, y, size, col, maxW, lines = 2, t0 = 0.08) => { if (!str) return; B.texts.push({ k: "T", str, x, y, size, col, maxW, lines, font: "head", t0, dur: 0.55 }); };
    const headCol = night ? "white" : "accent";
    if (t === "title") { head(sh.title, 540, 470, 124, headCol, 880, 2); if (sh.sub) head(sh.sub, 540, 660, 60, night ? "yellow" : "line", 860, 1, 0.45); }
    else if (t === "finale") { head(sh.title || "จบ", 540, 690, 150, headCol, 840, 2); if (sh.sub) head(sh.sub, 540, 900, 64, night ? "yellow" : "line", 820, 1, 0.5); }
    else if (hasHead) head(sh.title, 540, 352, 84, night ? "white" : "line", 860, 1);

    // cast placement
    const addInst = (it, idx, n, RR, gyy, opt = {}) => {
      const o = typeof it === "string" ? { part: it } : { ...it }; if (!PARTS[o.part]) return null;
      const P = PARTS[o.part], act = o.act || (t === "bedtime" && ["animals", "people"].includes(P.g) ? "sleep" : "still");
      const pose = o.pose || (act === "sleep" ? "sleep" : act === "wave" ? "wave" : undefined);
      const po = partOps(o.part, { c: o.c, c2: o.c2, pose });
      const hh = po.bb[3] - po.bb[1] || P.h, ww = po.bb[2] - po.bb[0] || 200;
      let s = o.s ?? opt.s ?? (P.sky ? 1 : 1.35);
      const maxH = opt.maxH ?? (P.sky ? (gyy - RR.y0) * 0.42 : (gyy - RR.y0) * 0.85), maxW = opt.maxW ?? (RR.x1 - RR.x0) * 0.6;
      if (o.s == null) s = Math.min(s, maxH / hh, maxW / ww);
      const slots = n <= 1 ? [0.5] : n === 2 ? [0.32, 0.68] : n === 3 ? [0.2, 0.52, 0.8] : Array.from({ length: n }, (_, k) => 0.14 + (0.72 * k) / (n - 1));
      const fx = o.x ?? (P.sky ? [0.8, 0.22, 0.5][idx % 3] : slots[idx]);
      const x = RR.x0 + (RR.x1 - RR.x0) * fx;
      let y;
      if (o.y != null) y = RR.y0 + (RR.y1 - RR.y0) * o.y;
      else if (P.sky) y = t === "title" ? gyy - 70 : RR.y0 + (gyy - RR.y0) * 0.12 + hh * s;
      else y = gyy + (n > 2 ? (idx % 2) * 18 : 6);
      const inst = { part: o.part, P, po, s, f: o.flip ? -1 : 1, x, y, x1: o.to != null ? RR.x0 + (RR.x1 - RR.x0) * o.to : null, act, pose, at: o.at ?? opt.at ?? 0.3 + idx * 0.32, hh, ww, opt };
      if (act === "wave" && ["kid", "kid2"].includes(o.part)) inst.alt = partOps(o.part, { c: o.c, c2: o.c2, pose: "wave2" });
      inst.ops = B.draws ? scheduleOps(po.ops, inst.at, po.nOrd, motion === "wobble" ? 0.75 : 1) : po.ops;
      if (inst.alt) inst.altOps = B.draws ? scheduleOps(inst.alt.ops, inst.at, inst.alt.nOrd) : inst.alt.ops;
      B.insts.push(inst); return inst;
    };
    const cast = (sh.cast || []);
    if (["title", "story", "bigpic", "bedtime", "finale"].includes(t)) {
      const ground = cast.filter((c) => !PARTS[typeof c === "string" ? c : c.part]?.sky), sky = cast.filter((c) => PARTS[typeof c === "string" ? c : c.part]?.sky);
      let gi = 0, si = 0;
      cast.forEach((c, k) => { const isSky = PARTS[typeof c === "string" ? c : c.part]?.sky; addInst(c, isSky ? si++ : gi++, isSky ? sky.length : ground.length, R, gy, { at: 0.3 + k * 0.3 }); });
    }
    if (t === "compare") {
      const panels = [{ side: sh.left, R: { x0: 92, y0: hasHead ? 470 : 330, x1: 502, y1: 1150 }, tint: "sky" }, { side: sh.right, R: { x0: 540, y0: hasHead ? 470 : 330, x1: 950, y1: 1150 }, tint: "pink" }];
      panels.forEach((pn, k) => {
        const side = pn.side || {}, Rp = pn.R, at = 0.25 + k * Math.min(1.1, (sh.dur || 4) * 0.28);
        const Pp = pen();
        Pp.fill([[Rp.x0, Rp.y0], [Rp.x1, Rp.y0], [Rp.x1, Rp.y1], [Rp.x0, Rp.y1]], side.tint || pn.tint, { p: 0.4, gap: 10, ang: 0.9, over: 0 });
        let gyp = Rp.y1 - 70;
        if (side.ground && GROUNDS[side.ground]) gyp = GROUNDS[side.ground](Pp, Rp, { clip: true, night }) ?? gyp;
        Pp.line([[Rp.x0, Rp.y0], [Rp.x1, Rp.y0], [Rp.x1, Rp.y1], [Rp.x0, Rp.y1]], 10, "line", { closed: true });
        const ops = B.draws ? Pp.ops.map((op, j) => ({ ...op, t0: at + (op.k === "F" ? 0.1 : 0) + 0.04 * j, dur: 0.35 })) : Pp.ops.map((op) => ({ ...op, t0: at, dur: 0.05 }));
        B.groundExtra = (B.groundExtra || []).concat(ops.map((op) => ({ ...op, panelAt: at })));
        const list = side.cast || (side.part ? [{ part: side.part, c: side.c, c2: side.c2 }] : []);
        list.forEach((c, j) => addInst(c, j, list.length, Rp, gyp, { at: at + 0.25 + j * 0.2, maxH: (gyp - Rp.y0) * 0.75, maxW: (Rp.x1 - Rp.x0) * 0.8 }));
        if (side.label) B.texts.push({ k: "T", str: side.label, x: (Rp.x0 + Rp.x1) / 2, y: 1222, size: 66, col: k ? "accent" : "line", maxW: 380, lines: 1, font: "head", t0: at + 0.3, dur: 0.4 });
      });
    }
    if (t === "count") {
      const n = sh.n || 1, cols = n <= 3 ? n : n === 4 ? 2 : n <= 6 ? 3 : n <= 8 ? 4 : 5, rows = Math.ceil(n / cols);
      const RR = { x0: 110, y0: hasHead ? 470 : 330, x1: 950, y1: 1230 }, cw = (RR.x1 - RR.x0) / cols, ch = (RR.y1 - RR.y0) / rows;
      const from = sh.from ?? 0.4, span = Math.max(0.28, Math.min(0.75, ((sh.dur || 4) - from - 0.7) / n));
      for (let k = 0; k < n; k++) {
        const r = Math.floor(k / cols), cIn = k % cols, rowN = Math.min(cols, n - r * cols), off = (cols - rowN) * cw / 2;
        const cx = RR.x0 + off + cw * (cIn + 0.5), cy = RR.y0 + ch * r, at = from + k * span;
        const P = PARTS[sh.part], po = partOps(sh.part, { c: sh.c, c2: sh.c2 }), hh = po.bb[3] - po.bb[1], ww = po.bb[2] - po.bb[0];
        const s = Math.min(1.3, (ch * 0.58) / hh, (cw * 0.8) / ww);
        const inst = addInst({ part: sh.part, c: sh.c, c2: sh.c2, s, x: (cx - RR.x0) / (RR.x1 - RR.x0), y: (cy + ch * 0.66 - RR.y0) / (RR.y1 - RR.y0) }, k, n, RR, RR.y1, { at });
        if (inst) inst.bobble = true;
        const ny = cy + ch * 0.84, nsz = Math.min(76, ch * 0.24);
        B.texts.push({ k: "T", str: String(k + 1), x: cx, y: ny, size: nsz, col: "accent", maxW: cw * 0.9, lines: 1, font: "head", t0: at + 0.1, dur: 0.25, ring: nsz * 0.62 });
      }
    }
    if (t === "steps") {
      const st = sh.steps || [], n = st.length || 1, y0 = hasHead ? 480 : 340, y1 = 1240, rh = (y1 - y0) / n, span = Math.max(0.5, ((sh.dur || 4) - 1.0) / n);
      st.forEach((s0, k) => {
        const cy = y0 + rh * (k + 0.5), at = 0.3 + k * span;
        B.texts.push({ k: "T", str: String(k + 1), x: 150, y: cy + 4, size: Math.min(74, rh * 0.42), col: "accent", maxW: 120, lines: 1, font: "head", t0: at, dur: 0.25, ring: Math.min(48, rh * 0.28) });
        if (k < n - 1) B.extra.push({ arrow: [150, cy + Math.min(48, rh * 0.28) + 14, 150, cy + rh - Math.min(48, rh * 0.28) - 14], t0: at + 0.3 });
        if (s0.part && PARTS[s0.part]) {
          const po = partOps(s0.part, { c: s0.c, c2: s0.c2 }), hh = po.bb[3] - po.bb[1], ww = po.bb[2] - po.bb[0], s = Math.min(1.4, (rh * 0.75) / hh, 240 / ww);
          addInst({ part: s0.part, c: s0.c, c2: s0.c2, s, x: 320 / W, y: (cy + rh * 0.36) / H }, k, n, { x0: 0, y0: 0, x1: W, y1: H }, H, { at: at + 0.1 });
        }
        B.texts.push({ k: "T", str: s0.label, x: 470, y: cy + 6, size: Math.min(70, rh * 0.34), col: "line", maxW: 470, lines: 2, font: "head", align: "left", t0: at + 0.25, dur: 0.45 });
      });
    }
    if (t === "finale" || t === "title") B.extra.push({ sparkles: true });
    // focus (zoom target): the chosen cast member, else the first ground one, else the picture centre
    const fi = Number.isInteger(sh.focus) ? sh.focus : 0, fin = B.insts[fi] || B.insts.find((n) => !n.P.sky);
    B.focus = fin ? [fin.x, fin.y - fin.hh * fin.s * 0.5] : [540, (R.y0 + R.y1) / 2];
    if (night) { const r = (k) => ih(i * 97 + k, 7); B.twinkles = Array.from({ length: 16 }, (_, k) => [60 + r(k) * 960, R.y0 + 30 + r(k + 50) * Math.max(80, (gy - R.y0) * 0.55), 8 + r(k + 90) * 10]); }
    return B;
  }

  // ---------------------------------------------------------------- render helpers
  function knockPaper(pg, pal, poly) { pg.save(); pathOf(pg, poly); pg.clip(); pg.drawImage(paper(pal), 0, 0); pg.restore(); }
  // ops → masked crayon on the page. xf: [a, b, c, d, e, f] affine (page coords); ws: line-width scale
  function group(pg, ops, o) {
    const pal = o.pal, xf = o.xf, ws = o.ws || 1, tr = xf ? (p) => [xf[0] * p[0] + xf[2] * p[1] + xf[4], xf[1] * p[0] + xf[3] * p[1] + xf[5]] : (p) => p;
    const live = [];
    let bx0 = 1e9, by0 = 1e9, bx1 = -1e9, by1 = -1e9;
    for (const op of ops) {
      const rev = op.t0 == null ? 1 : clamp((o.td - op.t0) / (op.dur || 0.3));
      if (rev <= 0) continue;
      const src = op.pts || op.poly;
      const pts = src ? src.map(tr) : null;
      if (pts) for (const [x, y] of pts) { if (x < bx0) bx0 = x; if (y < by0) by0 = y; if (x > bx1) bx1 = x; if (y > by1) by1 = y; }
      if (op.k === "T") { const m = op.size * 0.9 + 20, wd = (op.maxW || 600) / (op.align === "left" ? 1 : 2); bx0 = Math.min(bx0, op.align === "left" ? op.x - 30 : op.x - wd - 30); bx1 = Math.max(bx1, op.x + wd + (op.align === "left" ? op.maxW / 2 : 0) + 30); by0 = Math.min(by0, op.y - m * (op.lines || 1)); by1 = Math.max(by1, op.y + m * (op.lines || 1)); }
      live.push({ op, rev, pts });
    }
    if (!live.length) return;
    const pad = 30; bx0 = Math.max(0, Math.floor(bx0 - pad)); by0 = Math.max(0, Math.floor(by0 - pad)); bx1 = Math.min(W, Math.ceil(bx1 + pad)); by1 = Math.min(H, Math.ceil(by1 + pad));
    const bw = bx1 - bx0, bh = by1 - by0; if (bw <= 0 || bh <= 0) return;
    const F = scratch(bw, bh, "F"), L = scratch(bw, bh, "L"), fg = ctx(F), lg = ctx(L);
    fg.setTransform(1, 0, 0, 1, 0, 0); lg.setTransform(1, 0, 0, 1, 0, 0); fg.clearRect(0, 0, F.width, F.height); lg.clearRect(0, 0, L.width, L.height);
    fg.translate(-bx0, -by0); lg.translate(-bx0, -by0);
    const amp = o.amp ?? 1;
    for (const { op, rev, pts } of live) {
      if (op.k === "K") {
        for (const g of [fg, lg]) { g.save(); g.globalCompositeOperation = "destination-out"; g.fillStyle = "#000"; pathOf(g, pts); g.fill(); g.restore(); }
        knockPaper(pg, pal, pts);
      } else if (op.k === "F") hatch(fg, pts, { col: colOf(pal, op.col), p: op.p ?? 0.85, gap: (op.gap || 7) * Math.max(0.65, Math.sqrt(ws)), ang: op.ang, cross: op.cross, over: op.over, lw: op.lw, seed: op.seed + (o.seed || 0), boil: o.boil, amp, rev });
      else if (op.k === "L") ribbon(lg, pts, { col: colOf(pal, op.col), w: op.w * clamp(0.5 + 0.5 * ws, 0.55, 1.4), p: op.p ?? 0.95, closed: op.closed, seed: op.seed + (o.seed || 0), boil: o.boil, amp, rev });
      else if (op.k === "T") textOp(lg, pal, op, rev, o.boil, amp);
    }
    for (const [g, m] of [[fg, "light"], [lg, "heavy"]]) { g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = "destination-in"; g.drawImage(mask(m), bx0, by0, bw, bh, 0, 0, bw, bh); g.globalCompositeOperation = "source-over"; }
    pg.drawImage(F, 0, 0, bw, bh, bx0, by0, bw, bh); pg.drawImage(L, 0, 0, bw, bh, bx0, by0, bw, bh);
  }
  // hand-lettered text: Sriracha in crayon colour, drawn twice with a small jitter (double crayon stroke), written left → right
  const wrapCache = new Map();
  function textOp(g, pal, op, rev, boil, amp) {
    const key = `${op.str}|${op.size}|${op.maxW}|${op.lines}`;
    let wf = wrapCache.get(key);
    if (!wf) { g.save(); wf = wrapFit(g, op.str, fontH, op.size, op.maxW || 860, op.lines || 2, op.size * 0.55); g.restore(); wrapCache.set(key, wf); }
    const col = colOf(pal, op.col), lh = wf.size * 1.18, n = wf.lines.length, y0 = op.y - ((n - 1) * lh) / 2;
    g.save(); g.font = fontH(wf.size); g.textBaseline = "middle"; g.textAlign = op.align === "left" ? "left" : "center";
    const widths = wf.lines.map((l) => g.measureText(l).width), maxw = Math.max(...widths);
    if (op.ring) { ribbon(g, ell(op.x, op.y, op.ring * 1.12, op.ring, 22), { col: colOf(pal, "line"), w: 7, p: 0.9, closed: true, seed: op.seed + 3, boil, amp, rev: clamp(rev * 1.6) }); }
    const left = op.align === "left" ? op.x : op.x - maxw / 2;
    g.beginPath(); g.rect(left - 20, y0 - lh, (maxw + 40) * clamp(rev) + 1, lh * (n + 1)); g.clip();
    const jx = (ih(op.seed, boil * 3 + 1) - 0.5) * 2.2 * Math.min(1.5, amp), jy = (ih(op.seed, boil * 3 + 2) - 0.5) * 2.2 * Math.min(1.5, amp);
    wf.lines.forEach((l, k) => {
      const y = y0 + k * lh;
      g.fillStyle = rgba(col, 0.95); g.fillText(l, op.x + jx, y + jy);
      g.fillStyle = rgba(col, 0.55); g.fillText(l, op.x + jx + 1.6, y + jy - 1.2);
    });
    g.restore();
  }

  // ---------------------------------------------------------------- one page at a drawn time td (12 fps step)
  function renderPage(pg, B, td, step) {
    const pal = B.pal;
    pg.setTransform(1, 0, 0, 1, 0, 0); pg.globalAlpha = 1; pg.globalCompositeOperation = "source-over";
    pg.drawImage(paper(pal), 0, 0);
    if (B.wash) { // watercolour night: granulated wash in the sky, resisted by the wax drawn later; sweeps down on bedtime pages
      const yb = B.wash.sweep && B.draws ? lerp(0, B.wash.y1, eio(td / 0.9)) : B.wash.y1;
      if (yb > 2) { const c = scratch(W, yb, "WASH"), g = ctx(c); g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = "source-over"; g.clearRect(0, 0, c.width, c.height); g.fillStyle = rgba(pal.wash, 1); g.fillRect(0, 0, W, yb); g.globalCompositeOperation = "destination-in"; g.drawImage(mask("wash"), 0, 0, W, yb, 0, 0, W, yb); g.globalCompositeOperation = "source-over"; pg.drawImage(c, 0, 0, W, yb, 0, 0, W, yb); }
    }
    const gb = step >> 1;
    group(pg, B.ground.concat(B.groundExtra || []), { pal, td, boil: gb % 4, amp: Math.min(1.2, 0.6 * B.amp), seed: 0 });
    if (B.twinkles) group(pg, B.twinkles.map(([x, y, r]) => { const k = 0.6 + 0.4 * ih(Math.round(x), step >> 1); return { k: "L", pts: star(x, y, r * k * 1.4, r * k * 0.5, 4), col: ih(Math.round(y), 3) > 0.5 ? "white" : "yellow", w: 5, closed: true, seed: Math.round(x) }; }), { pal, td, boil: step, amp: 0.6 });
    // the cast
    const sticker = B.motion === "sticker";
    const batch = [];
    const flush = () => { if (batch.length) { group(pg, batch.splice(0), { pal, td, boil: step, amp: B.amp }); } };
    for (const n of B.insts) {
      const st = instState(B, n, td, step); if (!st) continue;
      const ops = n.alt && st.alt ? n.altOps : n.ops, xf = st.xf;
      if (sticker) {
        flush();
        const sil = n.ops.filter((op) => op.k === "K").map((op) => op.poly.map((p) => [xf[0] * p[0] + xf[2] * p[1] + xf[4], xf[1] * p[0] + xf[3] * p[1] + xf[5]]));
        pg.save(); pg.lineJoin = "round";
        pg.fillStyle = "rgba(40,30,20,0.16)"; pg.strokeStyle = "rgba(40,30,20,0.16)"; pg.lineWidth = 30; pg.translate(7, 10); sil.forEach((p) => { pathOf(pg, p); pg.fill(); pg.stroke(); }); pg.translate(-7, -10);
        pg.fillStyle = "rgb(253,252,248)"; pg.strokeStyle = "rgb(253,252,248)"; pg.lineWidth = 30; sil.forEach((p) => { pathOf(pg, p); pg.fill(); pg.stroke(); });
        pg.restore();
        group(pg, ops, { pal, td: 99, boil: step, amp: B.amp, xf, ws: n.s });
      } else {
        // same-scale parts share one masked layer (order kept: front parts knock out what is behind)
        for (const op of ops) batch.push(Object.assign(Object.create(op), xfOp(op, xf, n.s)));
      }
      if (n.act === "sleep" && td > n.at + 0.6) { // little crayon "z z" above a sleeper
        const hx = xf[4] + n.ww * n.s * 0.25 * n.f, hy = xf[5] - n.hh * n.s * 0.95;
        for (let z = 0; z < 2; z++) { const ph = ((td * 0.5 + z * 0.5) % 1); batch.push({ k: "T", str: "z", x: hx + z * 34 + ph * 30, y: hy - z * 46 - ph * 60, size: 44 + z * 14, col: B.night ? "white" : "line", maxW: 80, lines: 1, seed: 900 + z }); }
      }
    }
    flush();
    for (const e of B.extra) {
      if (e.arrow && td >= e.t0) { const [x0, y0, x1, y1] = e.arrow; group(pg, [{ k: "L", pts: [[x0, y0], [x0 + 6, (y0 + y1) / 2], [x1, y1]], col: "line", w: 6, seed: 11 }, { k: "L", pts: [[x1 - 14, y1 - 16], [x1, y1], [x1 + 14, y1 - 16]], col: "line", w: 6, seed: 12 }], { pal, td: 99, boil: gb, amp: 0.7 }); }
      if (e.sparkles && td > 0.8) { const pts = []; for (let k = 0; k < 6; k++) { const x = k % 2 ? 900 + ih(k, 3) * 60 : 80 + ih(k, 3) * 60, y = 290 + ih(k, 4) * 160 + (k >> 1) * 150, r = 12 + 8 * ih(k, step >> 1); pts.push({ k: "L", pts: star(x, y, r, r * 0.35, 4), col: k % 2 ? "yellow" : "accent", w: 5, closed: true, seed: 50 + k }); } group(pg, pts, { pal, td: 99, boil: step, amp: 0.8 }); }
    }
    group(pg, B.texts, { pal, td, boil: gb, amp: Math.min(1.5, 0.6 * B.amp) });
  }
  const xfOp = (op, xf, s) => {
    const tr = (p) => [xf[0] * p[0] + xf[2] * p[1] + xf[4], xf[1] * p[0] + xf[3] * p[1] + xf[5]], o = {};
    if (op.pts) o.pts = op.pts.map(tr); if (op.poly) o.poly = op.poly.map(tr);
    if (op.k === "L") o.w = op.w * clamp(0.5 + 0.5 * s, 0.55, 1.4);
    if (op.k === "F") o.gap = (op.gap || 7) * Math.max(0.65, Math.sqrt(s));
    if (op.k === "T") { const p = tr([op.x, op.y]); o.x = p[0]; o.y = p[1]; o.size = op.size * s; }
    return o;
  };
  // where a cast member is at drawn time td: entry (bounce / sticker), act (bounce wiggle walk wave sleep float) → affine
  function instState(B, n, td, step) {
    const lt = td - n.at; let sc = 1, dx = 0, dy = 0, rot = 0, sy = 1, alt = false;
    if (!B.draws) {
      if (lt < 0) return null;
      if (B.motion === "bounce") sc = back(lt / 0.42);
      if (B.motion === "sticker") { const e = eo(lt / 0.45); dx = (1 - e) * (n.x < 540 ? -760 : 760); rot = (1 - e) * (n.x < 540 ? -0.25 : 0.25); }
    } else if (lt < -0.05) return null;
    const a = Math.max(0, td - n.at - 0.4);
    if (n.act === "bounce") dy = -Math.abs(Math.sin(Math.PI * a * 1.6)) * 30;
    else if (n.act === "wiggle") rot += Math.sin(a * TAU * 0.9) * 0.07;
    else if (n.act === "float") dy = Math.sin(a * TAU * 0.35) * 14;
    else if (n.act === "sleep") sy = 1 + 0.025 * Math.sin(a * TAU * 0.45);
    else if (n.act === "wave") { alt = Math.floor(step / 3) % 2 === 1; if (!n.alt) rot += Math.sin(a * TAU * 0.9) * 0.06; }
    else if (n.act === "walk" && n.x1 != null) { const dur = Math.max(1, (B.sh.dur || 4) - n.at - 0.6); dx += (n.x1 - n.x) * eio(a / dur); dy = -Math.abs(Math.sin(Math.PI * a * 2.4)) * 12; }
    if (n.bobble && lt >= 0 && lt < 0.4 && B.draws) sc = 0.8 + 0.2 * back(lt / 0.4);
    const s = n.s * sc, c = Math.cos(rot), si = Math.sin(rot), f = n.f;
    // local p → page: rotate about the feet, scale (flip x), then translate
    return { xf: [s * f * c, s * f * si, -s * sy * si, s * sy * c, n.x + dx, n.y + dy], alt };
  }

  // ---------------------------------------------------------------- page turns (spine on the left), flip (hinge on top), slide
  function stripsH(out, img, th, p) { // page rotating about x = 0 by angle th: drawn as vertical strips with a slight perspective
    const N = 28, cw = Math.cos(th), sw = Math.sin(th);
    for (let k = 0; k < N; k++) {
      const u0 = k / N, u1 = (k + 1) / N, x0 = u0 * W * cw, x1 = u1 * W * cw; if (x1 - x0 < 0.5) continue;
      const g = 1 + 0.1 * ((u0 + u1) / 2) * sw, hh = H * g;
      out.drawImage(img, u0 * W, 0, W / N + 1, H, x0, (H - hh) / 2, x1 - x0 + 1, hh);
    }
    const shade = out.createLinearGradient(0, 0, Math.max(1, W * cw), 0); shade.addColorStop(0, `rgba(30,20,10,${0.05 * sw})`); shade.addColorStop(1, `rgba(30,20,10,${0.32 * sw})`);
    out.fillStyle = shade; out.fillRect(0, 0, W * cw, H);
  }
  function stripsV(out, img, th) {
    const N = 32, cw = Math.cos(th), sw = Math.sin(th);
    for (let k = 0; k < N; k++) {
      const v0 = k / N, v1 = (k + 1) / N, y0 = v0 * H * cw, y1 = v1 * H * cw; if (y1 - y0 < 0.5) continue;
      const g = 1 + 0.1 * ((v0 + v1) / 2) * sw, ww = W * g;
      out.drawImage(img, 0, v0 * H, W, H / N + 1, (W - ww) / 2, y0, ww, y1 - y0 + 1);
    }
    out.fillStyle = `rgba(30,20,10,${0.28 * sw})`; out.fillRect(0, 0, W, H * cw);
  }
  function transition(out, kind, A, Bc, p) {
    out.setTransform(1, 0, 0, 1, 0, 0);
    const e = eio(p);
    if (kind === "slide") {
      out.drawImage(A, -W * e, 0); out.drawImage(Bc, W * (1 - e), 0);
      const x = W * (1 - e), gr = out.createLinearGradient(x - 40, 0, x, 0); gr.addColorStop(0, "rgba(30,20,10,0)"); gr.addColorStop(1, "rgba(30,20,10,0.22)"); out.fillStyle = gr; out.fillRect(x - 40, 0, 40, H);
      return;
    }
    out.drawImage(Bc, 0, 0);
    const th = e * Math.PI / 2;
    if (kind === "flip") {
      const y = H * Math.cos(th), gr = out.createLinearGradient(0, y, 0, y + 90); gr.addColorStop(0, `rgba(30,20,10,${0.28 * (1 - e)})`); gr.addColorStop(1, "rgba(30,20,10,0)"); out.fillStyle = gr; out.fillRect(0, y, W, 90);
      stripsV(out, A, th); return;
    }
    const x = W * Math.cos(th), gr = out.createLinearGradient(x, 0, x + 120, 0); gr.addColorStop(0, `rgba(30,20,10,${0.3 * (1 - e)})`); gr.addColorStop(1, "rgba(30,20,10,0)"); out.fillStyle = gr; out.fillRect(x, 0, 120, H);
    stripsH(out, A, th, p);
  }

  // ---------------------------------------------------------------- captions: the book's printed words on a ragged patch of blank paper (screen-fixed)
  function captionFor(S, T, sh) {
    const C = window.CAPTIONS || [];
    for (const c of C) if (c.shot === sh.id && T >= c.start && T < c.end) return c;
    return null;
  }
  const capCache = new Map();
  function drawCaption(out, S, B, c, T) {
    const line = S.lines[c.key] || {}, raw = line.cap != null ? (Array.isArray(line.cap) ? line.cap.join(" ") : String(line.cap)) : String(c.text || "");
    const key = raw + "|" + B.pal.paper.join(",");
    let L = capCache.get(key);
    if (!L) {
      const plain = raw.replace(/[\[\]]/g, ""), hi = [...raw.matchAll(/\[([^\]]+)\]/g)].map((m) => m[1]);
      out.save(); const wf = wrapFit(out, plain, fontC, 54, CAP.x1 - CAP.x0 - 60, 2, 40); out.font = fontC(wf.size);
      const ws = wf.lines.map((l) => out.measureText(l).width); out.restore();
      const w = Math.min(CAP.x1 - CAP.x0, Math.max(...ws) + 70), h = wf.lines.length * wf.size * 1.32 + 44, cx = (CAP.x0 + CAP.x1) / 2, cy = Math.min(CAP.y1 - h / 2, 1388);
      const poly = []; for (let k = 0; k < 40; k++) { const t = k / 40, r = 1 + (ih(k, raw.length) - 0.5) * 0.03; let x, y; if (t < 0.25) { x = cx - w / 2 + w * (t / 0.25); y = cy - h / 2; } else if (t < 0.5) { x = cx + w / 2; y = cy - h / 2 + h * ((t - 0.25) / 0.25); } else if (t < 0.75) { x = cx + w / 2 - w * ((t - 0.5) / 0.25); y = cy + h / 2; } else { x = cx - w / 2; y = cy + h / 2 - h * ((t - 0.75) / 0.25); } poly.push([cx + (x - cx) * r + (ih(k, 9) - 0.5) * 9, cy + (y - cy) * r + (ih(k, 8) - 0.5) * 9]); }
      L = { wf, ws, w, h, cx, cy, poly, hi }; capCache.set(key, L);
    }
    const k = clamp((T - c.start) / 0.35);
    out.save(); out.setTransform(1, 0, 0, 1, 0, 0);
    out.fillStyle = "rgba(40,30,20,0.12)"; out.translate(5, 7); pathOf(out, L.poly); out.fill(); out.translate(-5, -7);
    pathOf(out, L.poly); out.save(); out.clip(); out.drawImage(paper(B.pal), 0, 0); out.restore();
    ribbon(out, L.poly, { col: B.pal.line, w: 4, p: 0.45, closed: true, seed: 77, boil: Math.floor(T * STEP) >> 1, amp: 0.6 });
    out.font = fontC(L.wf.size); out.textBaseline = "middle"; out.textAlign = "left";
    const lh = L.wf.size * 1.32, y0 = L.cy - ((L.wf.lines.length - 1) * lh) / 2;
    out.beginPath(); out.rect(L.cx - L.w / 2, L.cy - L.h / 2, L.w * k, L.h); out.clip();
    L.wf.lines.forEach((ln, i) => {
      let x = L.cx - L.ws[i] / 2; const y = y0 + i * lh;
      // highlighted words ([word] in captions.js) in the accent crayon
      const segs = []; let rest = ln;
      while (rest) { let hit = null, at = 1e9; for (const h of L.hi) { const j = rest.indexOf(h); if (j >= 0 && j < at) { at = j; hit = h; } } if (!hit) { segs.push([rest, false]); break; } if (at) segs.push([rest.slice(0, at), false]); segs.push([hit, true]); rest = rest.slice(at + hit.length); }
      for (const [s, h] of segs) { out.fillStyle = rgba(h ? (B.pal.accent === "yellow" ? B.pal.c.red : colOf(B.pal, "accent")) : B.pal.cap, 1); out.fillText(s, x, y); x += out.measureText(s).width; }
    });
    out.restore();
  }

  // ---------------------------------------------------------------- build the player
  function build(tl, S) {
    const stage = document.getElementById("stage");
    const cv = mk(); cv.id = "cb-canvas"; stage.appendChild(cv);
    const out = ctx(cv), VA = mk(), VB = mk();
    const secs = {};
    document.querySelectorAll("section[data-shot]").forEach((s) => { const t0 = parseFloat(s.dataset.start); secs[s.dataset.shot] = [t0, t0 + parseFloat(s.dataset.duration)]; });
    let T0 = 0;
    const SH = S.shots.map((sh, i) => { const r = secs[sh.id], o = { ...sh, i, t0: r ? r[0] : T0, t1: r ? r[1] : T0 + 4 }; T0 = o.t1; return o; });
    SH.forEach((sh, i) => { if (SH[i + 1]) sh.t1 = SH[i + 1].t0; sh.dur = Math.max(0.5, sh.t1 - sh.t0); });
    const TOTAL = parseFloat(document.getElementById("root").dataset.duration) || T0;
    if (SH.length) { const last = SH[SH.length - 1]; last.t1 = Math.max(last.t1, TOTAL); last.dur = last.t1 - last.t0; }
    SH.forEach((sh, i) => { sh.trans = i === 0 ? "cut" : sh.transition || S.transition; });
    const BUILT = new Map(), built = (i) => { if (!BUILT.has(i)) BUILT.set(i, buildShot(SH[i], S, i)); return BUILT.get(i); };
    const pages = new Map();
    function page(i, step) {
      const key = i + ":" + step;
      if (pages.has(key)) { const v = pages.get(key); pages.delete(key); pages.set(key, v); return v; }
      let c;
      if (pages.size >= 5) { const k0 = pages.keys().next().value; c = pages.get(k0); pages.delete(k0); } else c = mk();
      renderPage(ctx(c), built(i), step / STEP, step);
      pages.set(key, c); return c;
    }
    function cam(i, lt) {
      const B = built(i), sh = SH[i], d = sh.dur;
      let s = 1 + 0.025 * eio(lt / d), f = [540, 900];
      if (sh.type === "bigpic") s = 1 + 0.06 * eio(lt / d);
      if (B.motion === "zoom") { s = 1 + 0.17 * eio(clamp((lt - 0.6) / Math.max(0.8, d - 1.0))); f = B.focus; }
      return [s, f];
    }
    function view(g, i, lt) {
      const step = Math.max(0, Math.floor(lt * STEP + 1e-6)), pg = page(i, step), [s, f] = cam(i, lt);
      g.setTransform(s, 0, 0, s, f[0] - s * f[0], f[1] - s * f[1]); g.drawImage(pg, 0, 0); g.setTransform(1, 0, 0, 1, 0, 0);
    }
    function frame(g, T) {
      let i = 0; while (i + 1 < SH.length && T >= SH[i + 1].t0) i++;
      const sh = SH[i], lt = Math.max(0, T - sh.t0);
      if (sh.trans !== "cut" && i > 0 && lt < TURN) {
        const pv = SH[i - 1];
        view(ctx(VA), i - 1, pv.dur); view(ctx(VB), i, lt);
        transition(g, sh.trans, VA, VB, lt / TURN);
      } else view(g, i, lt);
      const c = captionFor(S, T, sh);
      if (c && S.caption.show !== false && sh.subs !== false && (sh.trans === "cut" || i === 0 || lt >= TURN * 0.85)) drawCaption(g, S, built(i), c, Math.max(T, c.start));
    }
    // HyperFrames seeks the timeline ~1,300 times per snapshot: redraw ONCE per batch of seeks (microtask after the synchronous seek loop)
    const clock = { _t: 0, _q: false, get t() { return this._t; }, set t(v) { this._t = v; if (!this._q) { this._q = true; queueMicrotask(() => { this._q = false; frame(out, this._t); }); } } };
    tl.fromTo(clock, { t: 0 }, { t: TOTAL, duration: TOTAL, ease: "none", immediateRender: false }, 0);
    frame(out, 0);
    if (document.fonts && document.fonts.load) Promise.all([`40px "${FONT_HEAD}"`, `600 40px "${FONT_CAP}"`].map((f) => document.fonts.load(f, "ทดสอบ กขค 123"))).then(() => { pages.clear(); wrapCache.clear(); capCache.clear(); frame(out, clock._t); }).catch(() => {});
    window.CB_DEBUG = { SH, TOTAL, frame: (T) => frame(out, T), built };
    return { SH, TOTAL };
  }

  // validate → red card, or build. `jsError`: a syntax error caught while the SCENE script ran (MCP page).
  function boot(tl, SCENE, jsError) {
    const total = +document.querySelector("#root").dataset.duration;
    const esc = (x) => String(x).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
    try {
      if (!SCENE || typeof SCENE !== "object") throw Object.assign(new Error("no SCENE"), { problems: ['scene.js must be exactly one statement: window.CB_SCENE = { palette: "classic", shots: { s1: { type: "title", title: "…", cast: ["bear"] } } };' + (jsError ? " JavaScript error: " + jsError : "")] });
      const caps = window.CAPTIONS || [], shotIds = [...document.querySelectorAll("section[data-shot]")].map((s) => s.dataset.shot);
      const all = window.CBV.validate(SCENE, caps, shotIds), errs = all.filter((p) => p.level === "error");
      all.filter((p) => p.level === "warn").forEach((p) => console.warn(`[crayon-book] ${p.path}: ${p.msg} (${p.fix || ""})`));
      if (errs.length) throw Object.assign(new Error("invalid SCENE"), { problems: errs });
      return build(tl, window.CBV.expand(SCENE, shotIds, caps));
    } catch (e) {
      const list = e.problems || ["engine error: " + (e && e.message ? e.message : e)];
      const shown = list.slice(0, 4).map((p) => (typeof p === "string" ? `<p>${esc(p.slice(0, 520))}</p>` : `<p>${esc(p.path)}: ${esc(p.msg)}<i>fix: ${esc(String(p.fix || "").slice(0, 400))}</i></p>`)).join("");
      const d = document.createElement("div"); d.id = "cberr";
      d.innerHTML = `<b>SCENE data error (${list.length})</b>${shown}${list.length > 4 ? `<p>… and ${list.length - 4} more</p>` : ""}`;
      (document.querySelector("#chrome") || document.querySelector("#root")).appendChild(d);
      tl.to({}, { duration: total }, 0);
      console.error("crayon-book: " + list.map((p) => (typeof p === "string" ? p : `${p.path}: ${p.msg} (fix: ${p.fix})`)).join("\n"));
      return null;
    }
  }
  window.CBK = { build, boot, buildShot };
})(window.CB);
// genhaha:9c69e6c2aece
