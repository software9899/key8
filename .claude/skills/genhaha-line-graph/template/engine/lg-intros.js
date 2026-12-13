// lg-intros.js — the first-shot recipes of line-graph (scene.intro.mode). They fill the empty chart box (y 800–1180) while the
// first line is spoken, so the opening seconds are never just axes. The kit fades the whole intro group in at intro.at and out at intro.out.
//
// EXTENSION POINT — add a recipe:
//   LGI.<name> = (ctx) => ({ draw(t) { … }, num(t) { return value | null } })   (num is optional: return a number to drive the big counter)
//   ctx = { g (SVG <g> to draw into), S (scene, autos resolved), I (scene.intro), th (theme colours), L (layout), C (LGC core),
//           mk(tag, parent, attrs), set(el, attr, value) (cached setAttribute), icon(name, x, y, size, colour) → <g>,
//           times: { at, on, out, first } (seconds), rnd (seeded PRNG), E (eases), clamp, lerp }
//   then add the name to LGC.INTROS (lg-core.js) and to schema.json enums.intro + recipes. Everything must be a pure function of t.
(function () {
  const LGI = {};
  // ----- people: a grid of N little figures, `on` of them light up (POC: 4 of 100 Thais online in 2000) -----
  LGI.people = (x) => {
    const { g, I, th, L, F, mk, set, icon, times, E, clamp } = x;
    const n = I.n || 100, cols = I.cols || (n <= 12 ? n : n <= 50 ? 10 : 20), rows = Math.ceil(n / cols);
    const pitch = Math.min(96 * (L.wide ? 1.15 : 1), L.introW / cols, (L.introY1 - L.introY0) * 0.87 / (rows * 1.12)), size = pitch * 0.82, h = rows * pitch * 1.12, top = (L.introY0 + L.introY1) / 2 - h / 2 + 20;
    const x0 = L.introX + (L.introW - cols * pitch) / 2 + pitch / 2;
    const lab = I.label ? mk("text", g, { x: L.introX, y: top - 26, "font-family": "Kanit", "font-weight": 500, "font-size": F(34), fill: th.mute }) : null; if (lab) lab.textContent = I.label;
    const lit = order(n, Math.round(I.on || 0), x.S.scatter, x.rnd);
    const each = Math.min(0.25, 1.2 / Math.max(1, lit.length)), cells = [];
    for (let k = 0; k < n; k++) { const c = k % cols, r = Math.floor(k / cols), cx = x0 + c * pitch, cy = top + r * pitch * 1.12 + pitch / 2; cells.push({ g: icon(I.icon || "figure", cx, cy, size, th.axis), cx, cy, k }); }
    const litAt = {}; lit.forEach((k, j) => (litAt[k] = times.on + j * each));
    return { draw(t) {
      if (lab) set(lab, "opacity", clamp((t - times.at - 0.3) / 0.4));
      for (const c of cells) {
        const p = clamp((t - times.at - c.k * 0.012) / 0.35), on = litAt[c.k] != null && t >= litAt[c.k], q = on ? clamp((t - litAt[c.k]) / 0.4) : 1;
        const s = (0.6 + 0.4 * E.back(p)) * (on ? 1.5 - 0.5 * E.out(q) : 1);
        set(c.g, "transform", `translate(${c.cx.toFixed(1)},${c.cy.toFixed(1)}) scale(${(s * size / 24).toFixed(3)}) translate(-12,-12)`);
        set(c.g, "color", on ? th.line : th.axis); set(c.g, "opacity", p <= 0 ? 0 : on ? 1 : 0.35 + 0.0 * p);
      }
    } };
  };
  // ----- waffle: 100 squares (or n), `on` fill up in a sweep; a fractional `on` (3.7) fills part of the last square -----
  LGI.waffle = (x) => {
    const { g, I, th, L, F, mk, set, times, E, clamp } = x;
    const n = I.n || 100, cols = I.cols || (n <= 50 ? 10 : 20), rows = Math.ceil(n / cols), pitch = Math.min(84 * (L.wide ? 1.15 : 1), L.introW / cols, (L.introY1 - L.introY0) * 0.84 / rows), sq = pitch * 0.84;
    const top = (L.introY0 + L.introY1) / 2 - (rows * pitch) / 2 + 20, x0 = L.introX + (L.introW - cols * pitch) / 2;
    const lab = I.label ? mk("text", g, { x: L.introX, y: top - 26, "font-family": "Kanit", "font-weight": 500, "font-size": F(34), fill: th.mute }) : null; if (lab) lab.textContent = I.label;
    const on = Math.max(0, Math.min(n, I.on || 0)), full = Math.floor(on), frac = on - full, span = I.span || Math.min(1.4, 0.2 + on * 0.04);
    const lit = order(n, Math.ceil(on), x.S.scatter, x.rnd), rank = {}; lit.forEach((k, j) => (rank[k] = j));
    const cells = [];
    for (let k = 0; k < n; k++) { const c = k % cols, r = Math.floor(k / cols), X = x0 + c * pitch, Y = top + r * pitch; cells.push({ k, bg: mk("rect", g, { x: X.toFixed(1), y: Y.toFixed(1), width: sq.toFixed(1), height: sq.toFixed(1), rx: 3, fill: th.grid, opacity: 0 }), fg: mk("rect", g, { x: X.toFixed(1), y: Y.toFixed(1), width: 0, height: sq.toFixed(1), rx: 3, fill: th.line }) }); }
    return { draw(t) {
      if (lab) set(lab, "opacity", clamp((t - times.at - 0.3) / 0.4));
      for (const c of cells) {
        set(c.bg, "opacity", clamp((t - times.at - c.k * 0.008) / 0.3));
        const j = rank[c.k]; if (j == null) continue;
        const w = (j === lit.length - 1 && frac > 0 ? frac : 1) * sq, p = E.out(clamp((t - times.on - (j / Math.max(1, lit.length)) * span) / 0.25));
        set(c.fg, "width", (w * p).toFixed(1));
      }
    } };
  };
  // ----- pictogram: a row (or two) of big icons that pop one by one; `hl` of them in the line colour; `part` dims the last one -----
  LGI.pictogram = (x) => {
    const { g, I, th, L, F, mk, set, icon, times, E, clamp } = x;
    const k = L.wide ? 1.25 : 1;
    const n = Math.max(1, Math.min(12, I.n || 6)), per = n <= 6 ? n : Math.ceil(n / 2), rows = Math.ceil(n / per), size = Math.min(150 * k, L.introW * 0.905 / per, rows > 1 ? 130 * k : 170 * k), pitch = size * 1.12;
    const top = (L.introY0 + L.introY1) / 2 - (rows * pitch) / 2 + 30, hl = I.hl == null ? n : I.hl, each = I.each || 0.22;
    const lab = I.label ? mk("text", g, { x: L.introX, y: top - 30, "font-family": "Kanit", "font-weight": 500, "font-size": F(34), fill: th.mute }) : null; if (lab) lab.textContent = I.label;
    const cells = [];
    for (let k = 0; k < n; k++) { const r = Math.floor(k / per), inRow = Math.min(per, n - r * per), c = k % per, cx = L.cx - ((inRow - 1) * pitch) / 2 + c * pitch, cy = top + r * pitch + pitch / 2; cells.push({ k, cx, cy, g: icon(I.icon || "person", cx, cy, size, k < hl ? th.line : th.axis) }); }
    return { draw(t) {
      if (lab) set(lab, "opacity", clamp((t - times.at - 0.2) / 0.4));
      for (const c of cells) {
        const p = clamp((t - times.on - c.k * each) / 0.35), s = p <= 0 ? 0.001 : 0.4 + 0.6 * E.back(p);
        set(c.g, "transform", `translate(${c.cx.toFixed(1)},${c.cy.toFixed(1)}) scale(${(s * size / 24).toFixed(3)}) translate(-12,-12)`);
        set(c.g, "opacity", p <= 0 ? 0 : c.k === n - 1 && I.part ? 0.25 + 0.75 * I.part : 1);
      }
    } };
  };
  // ----- bars: 2–5 horizontal bars that grow (e.g. Thailand vs world in the first year) -----
  LGI.bars = (x) => {
    const { g, I, S, th, L, C, F, mk, set, times, E, clamp } = x;
    const kk = Math.min(L.fs, 1.1), items = I.items || [], vmax = Math.max(...items.map((i) => Math.abs(i.value))) || 1, bh = Math.round(58 * kk), gap = Math.round(34 * kk), h = items.length * (bh + gap) - gap, top = (L.introY0 + L.introY1) / 2 - h / 2 + 20, bx = L.introX + F(230), bw = L.introW - F(370);
    const lab = I.label ? mk("text", g, { x: L.introX, y: top - 34, "font-family": "Kanit", "font-weight": 500, "font-size": F(34), fill: th.mute }) : null; if (lab) lab.textContent = I.label;
    const rows = items.map((it, j) => {
      const y = top + j * (bh + gap), hi = it.hl != null ? it.hl : j === 0;
      const tl = mk("text", g, { x: L.introX, y: y + bh / 2 + F(11), "font-family": "Kanit", "font-weight": 500, "font-size": F(32), fill: hi ? th.fg : th.mute }); tl.textContent = it.label || "";
      const r = mk("rect", g, { x: bx, y, height: bh, width: 0, rx: 4, fill: hi ? th.line : th.bar });
      const v = mk("text", g, { x: bx, y: y + bh / 2 + F(12), "font-family": "Kanit", "font-weight": 600, "font-size": F(36), fill: hi ? th.fg : th.mute });
      return { r, v, w: (Math.abs(it.value) / vmax) * bw, it, j };
    });
    return { draw(t) {
      if (lab) set(lab, "opacity", clamp((t - times.at) / 0.4));
      for (const o of rows) { const p = E.out(clamp((t - times.on - o.j * 0.35) / 0.7)); set(o.r, "width", (o.w * p).toFixed(1)); set(o.v, "x", (bx + o.w * p + 16).toFixed(1)); set(o.v, "opacity", p > 0.05 ? 1 : 0); o.v.textContent = o.it.text || C.fmtStr(S, o.it.value * p); }
    } };
  };
  // ----- ticker (fully faded cells wait at the centre, so no invisible text sits outside the frame): a tape of x labels (years) rewinds from the last x to the first milestone; the big number follows the tape -----
  LGI.ticker = (x) => {
    const { g, S, th, L, C, F, mk, set, times, E, clamp, lerp } = x;
    const X = C.xs(S), N = X.length, sp = x.I.spacing || F(170), cx = L.cx, fe = F(170), fd = L.introW / 2 - Math.round(50 * L.fs) - fe, fh = F(110), cy = (L.introY0 + L.introY1) / 2 + 10, to = x.target;
    mk("line", g, { x1: cx, x2: cx, y1: cy - fh, y2: cy + F(90), stroke: th.line, "stroke-width": 3 });
    mk("path", g, { d: `M${cx - 12},${cy - fh - 6} L${cx + 12},${cy - fh - 6} L${cx},${cy - fh + 10} Z`, fill: th.line });
    const cells = X.map((_, i) => ({ i, y: mk("text", g, { y: cy, "text-anchor": "middle", "font-family": "Kanit", "font-weight": 600, "font-size": F(46), fill: th.fg }), v: mk("text", g, { y: cy + F(56), "text-anchor": "middle", "font-family": "Kanit", "font-weight": 400, "font-size": F(28), fill: th.mute }) }));
    cells.forEach((c) => { c.y.textContent = C.xLabel(S, c.i); c.v.textContent = C.fmtStr(S, S.y[c.i]); });
    const center = (t) => lerp(N - 1, to, E.inout(clamp((t - times.at - 0.3) / Math.max(0.5, times.on - times.at - 0.3))));
    return {
      draw(t) { const c = center(t); for (const o of cells) { const dx = (o.i - c) * sp, a = clamp(1 - (Math.abs(dx) - fd) / fe), xx = a > 0 ? cx + dx : cx; set(o.y, "x", xx.toFixed(1)); set(o.v, "x", xx.toFixed(1)); set(o.y, "opacity", a.toFixed(3)); set(o.v, "opacity", a.toFixed(3)); set(o.y, "fill", Math.abs(xx - cx) < sp / 2 ? th.line : th.fg); } },
      idx(t) { return t > times.on ? null : center(t); },
      num(t) { if (t > times.on) return null; const c = center(t), i = Math.floor(c), f = c - i; return lerp(S.y[i], S.y[Math.min(N - 1, i + 1)], f); },
    };
  };
  LGI.none = () => ({ draw() {} });
  // which cells light up: the first k, or a seeded scatter (scene.scatter / seed)
  function order(n, k, scatter, rnd) { const a = [...Array(n).keys()]; if (!scatter) return a.slice(0, k); for (let i = n - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a.slice(0, k).sort((p, q) => p - q); }
  window.LGI = LGI;
})();
// genhaha:8a12695c43f7
