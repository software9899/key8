// sw-kit.js — Swiss-motion player: lays out any scene from DATA on a 6-column grid and paints ONE 1080x1920 canvas as a PURE FUNCTION of time.
//   SW.boot(tl, SCENE, jsError)   validate (sw-validate.js) → red error card, or build. Used by index.html (local skill) and page.html (MCP).
//   SWK.layoutShot(shot)          data → { els, issues }: every text line and piece with its box (also used by the validator, in Node, without a canvas)
// Scene types (8): number · compare · statement · timeline · list · quote · bars · diagram.   Motions (6): snap · slide · scale · cascade · wipe · cut.
// HyperFrames seeks the timeline ~1,300 times per capture: the canvas is redrawn ONCE per batch of seeks (a queueMicrotask after the synchronous seek loop).
(function (K) {
  const { W, H, clamp, lerp, ez, GRID, cell, PALETTES, MOTIONS, EXIT, fit, fitOne, measure, FAM, lsOf, SHAPES } = K;
  const num = (v, d) => (typeof v === "number" && isFinite(v) ? v : d);
  const AREA = { x: GRID.x0, w: GRID.right - GRID.x0 };   // 888 px wide
  const px = (n) => Math.round(n * 10) / 10;

  // ================= layout: data → elements =================
  // An element is { role, kind: "text" | "shape", box, g (stagger group), sub, atSpec, … }. Text elements carry lines / size; shape elements carry shape + p.
  function Lay(sh) {
    const L = { els: [], issues: [], g: -1, sub: 0 };
    L.next = () => { L.g++; L.sub = 0; };
    L.next();
    const common = (role, o) => ({ role, g: L.g, sub: L.sub++, atSpec: o.at });
    // text: top = y of the first line box (the baseline sits ~0.86 em below it) · or baseline = y of the first baseline
    L.text = (role, str, o = {}) => {
      str = String(str ?? ""); if (!str) return null;
      const f = fit(str, { size: o.size || 48, weight: o.weight || 700, fam: o.fam || "text", maxW: o.maxW || AREA.w, maxLines: o.maxLines || 1, min: o.min, lh: o.lh, maxH: o.maxH });
      const x = o.x ?? AREA.x, align = o.align || "left", base0 = o.baseline != null ? o.baseline : (o.top ?? 400) + f.size * 0.86, w = Math.max(f.w, 1);
      const bx = align === "center" ? x - w / 2 : align === "right" ? x - w : x;
      const e = { ...common(role, o), kind: "text", lines: f.lines, size: f.size, lh: f.lh, weight: f.weight, fam: f.fam, col: o.col || "ink", align, x, base0, tw: w,
        box: { x: bx, y: base0 - f.size * 0.8, w, h: f.size * (0.8 + (o.desc ?? 0.22)) + (f.lines.length - 1) * f.lh } };
      if (!f.ok) L.issues.push({ role, msg: f.lines.length > (o.maxLines || 1) ? `"${str.slice(0, 24)}…" needs ${f.lines.length} lines at the smallest size (max ${o.maxLines || 1})` : `"${str.slice(0, 24)}…" is wider than ${Math.round(o.maxW || AREA.w)} px at the smallest size`, fix: "shorten the text" });
      else if (f.shrunk < (o.warnShrink || 0.6)) L.issues.push({ role, level: "warn", msg: `"${str.slice(0, 24)}…" was shrunk to ${Math.round(f.shrunk * 100)}% to fit`, fix: "shorten the text for a bigger, cleaner line" });
      L.els.push(e); return e;
    };
    // piece: a shape from sw-art.js drawn in a box
    L.shape = (role, shape, box, p = {}, o = {}) => {
      const e = { ...common(role, o), kind: "shape", shape, p, box }; L.els.push(e); return e;
    };
    L.rule = (role, y, o = {}) => L.shape(role, "rule", { x: o.x ?? AREA.x, y: y - 2, w: o.w ?? AREA.w, h: 4 }, { th: o.th || 3, col: o.col || "ink" }, o);
    L.frame = (sh0) => { if (sh0.kicker) L.text("kicker", sh0.kicker, { size: 38, weight: 600, col: "mute", top: 284, maxLines: 1 }); };
    return L;
  }
  const bottomOf = (e) => (e ? e.box.y + e.box.h : 0);

  const TYPES = {
    // --- giant number: kicker, value (+unit), rule, label, note, optional piece below
    number: { keys: ["kicker", "value", "unit", "label", "note", "piece"], required: ["value"], roles: ["top", "kicker", "value", "unit", "rule", "label", "note", "piece"], build(sh, L) {
      L.frame(sh); const hasPiece = !!sh.piece, value = String(sh.value), unit = sh.unit ? String(sh.unit) : "";
      let s = fitOne(value, 800, "disp", AREA.w, hasPiece ? 330 : 400, 80);
      const wU = (z) => (unit ? measure(unit, z * 0.42, 700, "disp") + z * 0.07 : 0);
      while (s > 80 && measure(value, s, 800, "disp") + wU(s) > AREA.w) s = Math.floor(s * 0.95);
      const top = hasPiece ? 376 : 470; L.next();
      const v = L.text("value", value, { size: s, weight: 800, fam: "disp", col: "accent", top, maxW: AREA.w, min: 60, desc: 0 });
      if (unit && v) { L.sub = 1; L.text("unit", unit, { size: s * 0.42, weight: 700, fam: "disp", col: "accent", baseline: v.base0, x: AREA.x + measure(value, s, 800, "disp") + s * 0.07, maxW: AREA.w, desc: 0 }); }
      const ry = (v ? v.base0 : top + s) + 38; L.next(); L.rule("rule", ry);
      L.next(); const lab = sh.label ? L.text("label", sh.label, { size: 58, weight: 700, top: ry + 28, maxLines: 2, min: 40 }) : null;
      L.next(); const note = sh.note ? L.text("note", sh.note, { size: 40, weight: 500, col: "mute", top: (lab ? bottomOf(lab) : ry + 18) + 14, maxLines: 3, min: 30 }) : null;
      if (hasPiece) {
        const y0 = Math.max(bottomOf(note) || 0, bottomOf(lab) || 0, ry + 20) + 40, p = { ...sh.piece }, hh = Math.min(GRID.bottom - y0, 520);
        const box = p.box ? boxOf(p.box, p.rect) : { x: AREA.x, y: y0, w: AREA.w, h: hh };
        if (!p.box && hh < 180) L.issues.push({ role: "piece", msg: `only ${Math.round(hh)} px left under the text for the piece`, fix: "shorten label / note, or drop the piece" });
        L.next(); addPiece(L, "piece", p, box);
      }
    } },
    // --- two sides: two numbers with proportional bars
    compare: { keys: ["kicker", "a", "b", "winner", "ratio", "max"], required: ["a", "b"], roles: ["top", "kicker", "a", "b", "ratio"], build(sh, L) {
      L.frame(sh); const sides = [sh.a || {}, sh.b || {}], parse = (v) => Number(String(v ?? "").replace(/[^0-9.\-]/g, "")) || 0, vals = sides.map((x) => parse(x.value)), mx = num(sh.max, Math.max(...vals, 1e-9));
      const win = sh.winner === "a" ? 0 : sh.winner === "b" ? 1 : sh.winner === "none" ? -1 : vals[0] >= vals[1] ? 0 : 1;
      sides.forEach((sd, i) => {
        const y = 372 + i * 480, col = i === win ? "accent" : "ink"; L.next();
        L.text(i ? "b" : "a", sd.label || "", { size: 44, weight: 700, col: "mute", top: y, maxLines: 1, min: 30 });
        const unit = sd.unit ? String(sd.unit) : "", val = String(sd.value ?? "");
        let s = fitOne(val, 800, "disp", AREA.w, 230, 70); while (s > 70 && measure(val, s, 800, "disp") + (unit ? measure(unit, s * 0.4, 700, "disp") + s * 0.07 : 0) > AREA.w) s = Math.floor(s * 0.95);
        L.sub = 1; const v = L.text(i ? "b" : "a", val, { size: s, weight: 800, fam: "disp", col, top: y + 52, min: 60 });
        if (unit && v) { L.sub = 2; L.text(i ? "b" : "a", unit, { size: s * 0.4, weight: 700, fam: "disp", col, baseline: v.base0, x: AREA.x + measure(val, s, 800, "disp") + s * 0.07 }); }
        L.sub = 3; L.shape(i ? "b" : "a", "bar", { x: AREA.x, y: y + 296, w: AREA.w, h: 40 }, { value: clamp(vals[i] / mx), track: true, col });
        if (sd.note) { L.sub = 4; L.text(i ? "b" : "a", sd.note, { size: 36, weight: 500, col: "mute", top: y + 352, maxLines: 1, min: 28 }); }
      });
      if (sh.ratio != null) { L.next(); L.shape("ratio", "numblock", { x: GRID.right - 220, y: 372 + 405, w: 220, h: 78 }, { text: String(sh.ratio), col: "accent", size: 52 }); }
    } },
    // --- typographic statement: big lines cut in one after another; chosen lines in the accent colour or on an accent block
    statement: { keys: ["kicker", "lines", "hi", "mark", "cut", "size"], required: ["lines"], roles: ["top", "kicker", "line1", "line2", "line3", "line4", "line5", "cut"], build(sh, L) {
      L.frame(sh); const lines = (Array.isArray(sh.lines) ? sh.lines : [sh.lines]).map(String), n = lines.length, hi = [].concat(sh.hi ?? []).map(Number), block = sh.mark === "block";
      let s = num(sh.size, 0) || 230; const THA = (t) => K.THAI.test(t);
      lines.forEach((t) => { s = Math.min(s, fitOne(t, 800, "disp", AREA.w - (block ? 40 : 0), THA(t) ? 190 : 250, 60)); });
      const lh = s * (sh.cut != null && sh.cut !== false ? 1.2 : 1.1), total = n * lh, y0 = Math.max(386, GRID.y0 + (GRID.bottom - GRID.y0 - total) / 2 - 20);
      lines.forEach((t, i) => {
        L.next(); const top = y0 + i * lh, isHi = hi.includes(i), role = "line" + (i + 1);
        if (isHi && block) { const w = measure(t, s, 800, "disp") + 36; L.shape(role, "block", { x: AREA.x - 18, y: top + s * 0.06, w, h: lh * 0.96 }, { col: "accent" }); L.sub = 1; L.text(role, t, { size: s, weight: 800, fam: "disp", col: "on", top, min: 50, maxW: AREA.w - 40 }); }
        else L.text(role, t, { size: s, weight: 800, fam: "disp", col: isHi ? "accent" : "ink", top, min: 50 });
      });
      if (sh.cut != null && sh.cut !== false) { const i = clamp(Math.round(num(sh.cut, 1)), 1, n - 1) - 1; L.next(); L.shape("cut", "rule", { x: AREA.x, y: y0 + (i + 1) * lh - s * 0.1 - 4, w: AREA.w, h: 8 }, { th: 8, col: "accent" }); }
    } },
    // --- vertical timeline: a spine with square nodes, a short time label on the left, label + sub on the right
    timeline: { keys: ["kicker", "marks"], required: ["marks"], roles: ["top", "kicker", "spine", "m1", "m2", "m3", "m4", "m5", "m6"], build(sh, L) {
      L.frame(sh); const m = (sh.marks || []).slice(0, 6), n = m.length, rowH = clamp(Math.floor(940 / Math.max(1, n)), 130, 260), y0 = 396, big = rowH >= 230;
      L.next(); if (n > 1) L.shape("spine", "rule", { x: 262 - 2, y: y0 + 40, w: 4, h: (n - 1) * rowH }, { dir: "v", th: 4, col: "ink" });
      m.forEach((mk, i) => {
        L.next(); const y = y0 + i * rowH, hi = !!mk.hi || i === n - 1;
        L.shape("m" + (i + 1), "block", { x: 262 - 15, y: y + 25, w: 30, h: 30 }, { col: hi ? "accent" : "ink" });
        L.sub = 1; L.text("m" + (i + 1), mk.t ?? "", { size: 64, weight: 800, fam: "disp", col: hi ? "accent" : "ink", top: y, maxW: 170, min: 30 });
        L.sub = 2; const lab = L.text("m" + (i + 1), mk.label ?? "", { size: big ? 56 : 48, weight: 700, x: 330, maxW: GRID.right - 330, top: y + 2, maxLines: 2, min: 34 });
        if (mk.sub) { L.sub = 3; const t = L.text("m" + (i + 1), mk.sub, { size: big ? 38 : 34, weight: 500, col: "mute", x: 330, maxW: GRID.right - 330, top: bottomOf(lab) + 8, maxLines: 2, min: 26 }); if (t && bottomOf(t) > y + rowH - 6 && i < n - 1) L.issues.push({ role: "m" + (i + 1), msg: `mark ${i + 1} is taller than its row (${rowH} px)`, fix: "shorten label / sub or use fewer marks" }); }
        else if (lab && bottomOf(lab) > y + rowH - 6 && i < n - 1) L.issues.push({ role: "m" + (i + 1), msg: `mark ${i + 1} is taller than its row`, fix: "shorten the label" });
      });
    } },
    // --- numbered list with rules
    list: { keys: ["kicker", "items"], required: ["items"], roles: ["top", "kicker", "i1", "i2", "i3", "i4", "i5", "end"], build(sh, L) {
      L.frame(sh); const it = (sh.items || []).slice(0, 5), n = it.length, rowH = clamp(Math.floor(940 / Math.max(1, n)), 150, 300), y0 = 376, small = n >= 5, big = rowH >= 260, pad = Math.round(rowH * 0.11);
      it.forEach((o, i) => {
        L.next(); const y = y0 + i * rowH; L.rule("i" + (i + 1), y, { th: 3 });
        L.sub = 1; L.text("i" + (i + 1), String(i + 1).padStart(2, "0"), { size: big ? 120 : 92, weight: 800, fam: "disp", col: "accent", top: y + pad - 4, maxW: 190 });
        L.sub = 2; const lab = L.text("i" + (i + 1), o.label ?? "", { size: big ? 64 : small ? 46 : 54, weight: 700, x: 290, maxW: GRID.right - 290, top: y + pad, maxLines: small ? 1 : 2, min: 34 });
        if (o.sub) { L.sub = 3; const t = L.text("i" + (i + 1), o.sub, { size: big ? 40 : small ? 32 : 36, weight: 500, col: "mute", x: 290, maxW: GRID.right - 290, top: bottomOf(lab) + 8, maxLines: small ? 1 : 2, min: 26 }); if (t && bottomOf(t) > y + rowH - 4) L.issues.push({ role: "i" + (i + 1), msg: `item ${i + 1} is taller than its row`, fix: "shorten label / sub or use fewer items" }); }
      });
      L.next(); L.rule("end", y0 + n * rowH, { th: 3 });
    } },
    // --- quote: a geometric quote mark, the text, a short accent rule and the source
    quote: { keys: ["kicker", "text", "by", "of"], required: ["text"], roles: ["top", "kicker", "mark", "text", "by", "of"], build(sh, L) {
      L.frame(sh); L.next(); L.shape("mark", "qmark", { x: AREA.x, y: 388, w: 220, h: 140 }, { col: "accent" });
      L.next(); const t = L.text("text", sh.text, { size: 108, weight: 700, top: 590, maxLines: 7, min: 44, lh: 1.14, maxH: 540 });
      const y = Math.max(bottomOf(t) + 64, 1100); L.next(); L.shape("by", "rule", { x: AREA.x, y: y - 4, w: 120, h: 8 }, { th: 8, col: "accent" });
      L.sub = 1; const by = sh.by ? L.text("by", sh.by, { size: 46, weight: 700, top: y + 24, maxLines: 1, min: 32 }) : null;
      if (sh.of) { L.sub = 2; L.text("of", sh.of, { size: 36, weight: 500, col: "mute", top: (by ? bottomOf(by) : y + 24) + 6, maxLines: 1, min: 26 }); }
    } },
    // --- ranked horizontal bars (a "map of bars")
    bars: { keys: ["kicker", "items", "unit", "max", "hi", "sort"], required: ["items"], roles: ["top", "kicker", "i1", "i2", "i3", "i4", "i5", "i6", "i7"], build(sh, L) {
      L.frame(sh); let it = (sh.items || []).slice(0, 7).map((o) => ({ ...o })); if (sh.sort) it.sort((a, b) => num(b.value, 0) - num(a.value, 0));
      const n = it.length, vals = it.map((o) => num(o.value, 0)), mx = num(sh.max, Math.max(...vals, 1e-9)), rowH = clamp(Math.floor(940 / Math.max(1, n)), 100, 300), y0 = 380, barH = clamp(Math.round(rowH * 0.32), 44, 96), lab = clamp(Math.round(rowH * 0.2), 38, 54), vs = clamp(Math.round(rowH * 0.26), 46, 76), unit = sh.unit ? " " + sh.unit : "";
      const hi = sh.hi != null ? [].concat(sh.hi).map(Number) : [vals.indexOf(Math.max(...vals))];
      const vtxt = it.map((o) => (o.text != null ? String(o.text) : (o.value ?? "") + unit)), vwid = Math.max(...vtxt.map((t) => measure(t, vs, 800, "disp")), 60), barMax = clamp(Math.round(AREA.w - Math.min(vwid, 360) - 24), 360, 690);
      it.forEach((o, i) => {
        L.next(); const y = y0 + i * rowH, bw = Math.max(6, barMax * clamp(vals[i] / mx)), col = hi.includes(i) ? "accent" : "ink";
        L.text("i" + (i + 1), o.label ?? "", { size: lab, weight: 600, col: "mute", top: y, maxW: 640, maxLines: 1, min: 28 });
        L.sub = 1; L.shape("i" + (i + 1), "bar", { x: AREA.x, y: y + lab + 20, w: bw, h: barH }, { value: 1, col });
        L.sub = 2; L.text("i" + (i + 1), vtxt[i], { size: vs, weight: 800, fam: "disp", col: hi.includes(i) ? "accent" : "ink", x: AREA.x + bw + 16, top: y + lab + 20 + (barH - vs * 0.74) / 2 - vs * 0.13, maxW: Math.max(90, GRID.right - (AREA.x + bw + 16)), min: 26 });
      });
    } },
    // --- grid diagram: any pieces of the library on the grid
    diagram: { keys: ["kicker", "title", "pieces"], required: ["pieces"], roles: ["top", "kicker", "title", "p1", "p2", "p3", "p4", "p5", "p6", "p7", "p8", "p9", "p10", "p11", "p12"], build(sh, L) {
      L.frame(sh); L.next(); if (sh.title) L.text("title", sh.title, { size: 88, weight: 800, fam: "disp", top: 372, maxLines: 2, min: 50, lh: 1.08 });
      (sh.pieces || []).slice(0, 12).forEach((p, i) => { L.next(); addPiece(L, "p" + (i + 1), p, boxOf(p.box, p.rect)); });
    } },
  };

  function boxOf(b, r) {
    if (Array.isArray(r) && r.length === 4) return { x: r[0], y: r[1], w: r[2], h: r[3] };
    if (Array.isArray(b) && b.length >= 2) return cell(num(b[0], 0), num(b[1], 0), num(b[2], 1), num(b[3], 1));
    return cell(0, 0, 6, 4);
  }
  // a piece (shape or text) plus its optional label
  function addPiece(L, role, p, box) {
    const o = { at: p.at };
    if (p.shape === "text") {
      const sz = num(p.size, 60), e = L.text(role, p.text ?? "", { size: sz, weight: num(p.weight, 700), fam: p.display ? "disp" : "text", col: p.col || "ink", x: p.align === "center" ? box.x + box.w / 2 : p.align === "right" ? box.x + box.w : box.x, align: p.align || "left", top: box.y, maxW: box.w, maxLines: Math.max(1, Math.floor(box.h / (sz * 1.15))), min: 26, at: p.at });
      return e;
    }
    L.shape(role, p.shape, box, p, o);
    if (p.label != null && p.label !== "" && p.shape !== "bracket") {
      const pos = p.labelPos || "below", sz = num(p.labelSize, 36), top = pos === "above" ? box.y - sz * 1.4 - 8 : box.y + box.h + 10;
      L.sub = 1; L.text(role, p.label, { size: sz, weight: 600, col: "mute", x: box.x, top, maxW: Math.max(box.w, 200), maxLines: 1, min: 24, at: p.at });
    }
    return null;
  }

  function layoutShot(sh) {
    const L = Lay(sh), T = TYPES[sh.type];
    if (!T) return { els: [], issues: [{ role: "type", msg: `unknown scene type "${sh.type}"` }] };
    try { T.build(sh, L); } catch (e) { L.issues.push({ role: "layout", msg: "layout failed: " + (e && e.message ? e.message : e), fix: "check the item fields against the catalog" }); }
    // optical centring: the content block (everything but the kicker) moves down so its middle sits at y 840 inside the picture area (y 360-1340); it never moves up or past y 1340
    const body = L.els.filter((e) => e.role !== "kicker");
    if (body.length) {
      const y0 = Math.min(...body.map((e) => e.box.y)), y1 = Math.max(...body.map((e) => e.box.y + e.box.h)), dy = Math.max(0, Math.min(840 - (y0 + y1) / 2, GRID.bottom - y1));
      if (dy > 1) for (const e of body) { e.box = { ...e.box, y: e.box.y + dy }; if (e.kind === "text") e.base0 += dy; }
    }
    return { els: L.els, issues: L.issues };
  }

  // ================= text and shape painting (entrance per motion) =================
  function paintText(g, e, T, mot, ko, pal, TT) {
    const col = pal[e.col] || pal.ink; g.font = `${e.weight} ${e.size}px ${FAM[e.fam] || FAM.text}`; g.letterSpacing = lsOf(e.lines.join(""), e.size) + "px"; g.fillStyle = col; g.textAlign = e.align; g.textBaseline = "alphabetic";
    e.lines.forEach((ln, li) => {
      const kl = mot.dur > 0 ? ez(clamp((T - e.t0 - li * 0.07) / mot.dur)) : T >= e.t0 + (mot.text === "cut" ? li * 0.12 : 0) ? 1 : 0, kv = kl * (1 - ko);
      if (kv <= 0.001) return;
      const by = e.base0 + li * e.lh; let ox = 0, oy = 0; g.save();
      switch (mot.text) {
        case "rise": g.beginPath(); g.rect(e.box.x - 12, by - e.size * 1.0, e.box.w + 24, e.size * 1.42); g.clip(); oy = e.size * 1.15 * (1 - kl) - e.size * 1.15 * ko; break;
        case "slide": g.beginPath(); g.rect(GRID.x0 - 8, by - e.size * 1.05, W, e.size * 1.5); g.clip(); ox = -(1 - kv) * (e.tw * 0.5 + 140); break;
        case "scale": { const ax = e.align === "center" ? e.x : e.align === "right" ? e.x : e.x, ay = by - e.size * 0.3; g.translate(ax, ay); g.scale(kv, kv); g.translate(-ax, -ay); break; }
        case "reveal": g.beginPath(); g.rect(e.box.x - 12, by - e.size * 1.05, e.box.w + 24, e.size * 1.5 * kv); g.clip(); break;
        default: break;
      }
      g.fillText(ln, e.x + ox, by + oy); g.restore();
    });
  }
  function paintShape(g, e, T, mot, ko, C) {
    const k = mot.dur > 0 ? ez(clamp((T - e.t0) / mot.dur)) : T >= e.t0 ? 1 : 0, kv = k * (1 - ko); if (kv <= 0.001) return;
    const S = SHAPES[e.shape]; if (!S || !S.draw) return; const b = e.box;
    switch (mot.shape) {
      case "grow": S.draw(g, b, e.p, kv, C); break;
      case "slide": g.save(); g.beginPath(); g.rect(GRID.x0 - 8, b.y - 60, W, b.h + 120); g.clip(); g.translate(-(1 - kv) * (b.w + 160), 0); S.draw(g, b, e.p, 1, C); g.restore(); break;
      case "scale": { const cx = b.x + b.w / 2, cy = b.y + b.h / 2; g.save(); g.translate(cx, cy); g.scale(kv, kv); g.translate(-cx, -cy); S.draw(g, b, e.p, 1, C); g.restore(); break; }
      case "reveal": g.save(); g.beginPath(); g.rect(b.x - 10, b.y - 10, b.w + 20, (b.h + 20) * kv); g.clip(); S.draw(g, b, e.p, 1, C); g.restore(); break;
      default: S.draw(g, b, e.p, 1, C);
    }
  }

  // ================= player =================
  function lookups() {
    const CAP = window.CAPTIONS || [], TT = window.TTS_TIMING || {};
    const find = (key) => { const i = CAP.findIndex((c) => c.key === key); if (i < 0) throw new Error(`no line with key "${key}"`); return i; };
    const at = (key) => CAP[find(key)].start, end = (key) => CAP[find(key)].end;
    const atW = (key, word) => { const i = find(key), c = CAP[i], plain = String(c.text || "").replace(/[\[\]]/g, ""), idx = plain.indexOf(word); if (idx < 0) return c.start; const cps = [...plain.slice(0, idx)].length, ch = (TT.chars || [])[i]; return ch && ch.length === [...plain].length ? ch[cps] : c.start + (cps / [...plain].length) * Math.max(0.3, c.end - c.start - 0.25); };
    return { at, end, atW, CAP, TT };
  }

  function build(tl, S, ready) {
    const stage = document.getElementById("stage"), cv = document.createElement("canvas"); cv.width = W; cv.height = H; cv.id = "sw-canvas"; stage.appendChild(cv);
    const g = cv.getContext("2d"), pal = PALETTES[S.palette] || PALETTES.paper, M = lookups(), vars = (() => { try { return window.__hyperframes?.getVariables?.() || {}; } catch { return {}; } })();
    const C = { col: (n) => pal[n] || pal.ink, pal };
    const secs = {}; document.querySelectorAll("section[data-shot]").forEach((s) => { const t0 = parseFloat(s.dataset.start); secs[s.dataset.shot] = [t0, t0 + parseFloat(s.dataset.duration)]; });
    let T0 = 0;
    const SH = S.shots.map((sh, i) => { const r = secs[sh.id], o = { ...sh, i, t0: r ? r[0] : T0, t1: r ? r[1] : T0 + (sh.dur ?? 4) }; T0 = o.t1; return o; });
    SH.forEach((sh, i) => { if (SH[i + 1]) sh.t1 = SH[i + 1].t0; sh.dur = sh.t1 - sh.t0; sh.mot = MOTIONS[sh.motion || S.motion || "snap"] || MOTIONS.snap; });
    const TOTAL = parseFloat(document.getElementById("root").dataset.duration) || T0;
    if (SH.length) { const last = SH[SH.length - 1]; last.t1 = Math.max(last.t1, TOTAL); last.dur = last.t1 - last.t0; }
    SH.forEach((sh, i) => { const nx = SH[i + 1]; sh.exits = !!sh.mot.exit && !!nx && !nx.mot.wipe; sh.closes = !!nx && nx.mot.wipe; });

    // time specs: seconds from the shot start | "@key" | "@key:word" | "@key.end" | "end-0.4" | "40%" | any + "+0.3"
    const TS = (sh, v) => {
      if (v == null) return 0; if (typeof v === "number") return v;
      let s = String(v).trim(), off = 0; const m = s.match(/([+-]\d*\.?\d+)$/); if (m && s.length > m[1].length) { off = parseFloat(m[1]); s = s.slice(0, -m[1].length); }
      if (s === "end") return sh.dur + off; if (s === "start") return off; if (/^\d+(\.\d+)?%$/.test(s)) return (parseFloat(s) / 100) * sh.dur + off;
      if (s[0] === "@") { s = s.slice(1); try { if (s.endsWith(".end")) return M.end(s.slice(0, -4)) - sh.t0 + off; const [key, word] = s.split(":"); return (word ? M.atW(key, word) : M.at(key)) - sh.t0 + off; } catch (e) { console.warn(`[swiss-motion] shot ${sh.id}: ${e.message}`); return 0; } }
      const n = parseFloat(s); return isNaN(n) ? 0 : n + off;
    };

    // ---- layout (rebuilt once when the fonts have loaded: line breaks depend on real glyph widths) ----
    let LAY = null, fontsOk = false;
    function layoutAll() {
      return SH.map((sh) => {
        const r = layoutShot(sh), mot = sh.mot, groups = new Set(r.els.map((e) => e.g)).size, stag = mot.stag ? Math.min(mot.stag, Math.max(0.05, (sh.dur * 0.5 - mot.lead) / Math.max(1, groups))) : 0;
        r.els.forEach((e) => {
          const spec = e.atSpec ?? (sh.at && sh.at[e.role]);
          e.t0 = spec != null ? sh.t0 + TS(sh, spec) : mot.wipe ? -1e9 : sh.t0 + mot.lead + e.g * stag + e.sub * (mot.dur > 0 ? 0.06 : 0.0);
        });
        return r.els;
      });
    }
    const layout = () => { if (!LAY || (fontsOk && !LAY.ok)) { LAY = { els: layoutAll(), ok: fontsOk }; } return LAY.els; };

    // ---- subtitles: phrases of each line (lines.<key>.cap or split at spaces), [word] / hi words in the accent colour ----
    const CAPS = M.CAP, TTs = M.TT, PH = [];
    CAPS.forEach((c, i) => {
      const plain = String(c.text || "").replace(/[\[\]]/g, ""), arr = [...plain], chars = (TTs.chars || [])[i];
      const timeAt = (idx) => (chars && chars.length === arr.length ? chars[Math.min(idx, arr.length - 1)] : c.start + (idx / Math.max(1, arr.length)) * Math.max(0.3, c.end - c.start - 0.25));
      let list = c.cap;
      if (!list) { list = []; let cur = ""; for (const w of plain.split(/\s+/)) { if (!w) continue; if ([...cur].length + [...w].length > (S.caption?.max || 26) && cur) { list.push(cur); cur = w; } else cur = cur ? cur + " " + w : w; } if (cur) list.push(cur); }
      const ens = Array.isArray(c.en) ? c.en : null; let cursor = 0;
      list.forEach((item, j) => {
        const [show, spoken] = Array.isArray(item) ? item : [item, item];
        let idx = plain.indexOf(spoken, [...plain].slice(0, cursor).join("").length); if (idx < 0) idx = plain.indexOf(String(spoken).split(/\s+/)[0]);
        const ci = idx >= 0 ? [...plain.slice(0, idx)].length : cursor;
        PH.push({ th: show, en: ens ? ens[j] ?? "" : j === 0 ? c.en || "" : "", s: Math.max(c.start, timeAt(ci) - 0.05), e: c.end, line: i, hi: c.hi || [] });
        if (idx >= 0) cursor = ci + [...spoken].length;
      });
    });
    PH.sort((a, b) => a.s - b.s); PH.forEach((p, i) => { const n = PH[i + 1]; if (n && (n.line === p.line || n.s - p.e < 0.6)) p.e = n.s; });
    const CAPO = { size: 54, ...(S.caption || {}) };
    function drawCaption(T, sh) {
      if (vars.subtitles === false || CAPO.show === false || window.__NOSUBS || window.__SW_NOSUBS) return;
      const p = PH.find((q) => T >= q.s && T < q.e); if (!p || (sh && sh.subs === false)) return;
      const k = ez(clamp((T - p.s) / 0.18)); if (k <= 0) return;
      const parts = []; let rest = p.th;
      while (rest) { let best = -1, bw = ""; for (const w of p.hi) { const q = w ? rest.indexOf(w) : -1; if (q >= 0 && (best < 0 || q < best)) { best = q; bw = w; } } if (best < 0) { parts.push([rest, false]); break; } if (best > 0) parts.push([rest.slice(0, best), false]); parts.push([bw, true]); rest = rest.slice(best + bw.length); }
      let size = CAPO.size; g.save(); g.font = `700 ${size}px ${FAM.text}`; g.letterSpacing = "0px"; let tw = parts.reduce((s, [q]) => s + g.measureText(q).width, 0); if (tw > AREA.w) { size *= AREA.w / tw; g.font = `700 ${size}px ${FAM.text}`; }
      const y = GRID.subY + 8; g.beginPath(); g.rect(GRID.x0 - 6, y - size * 1.05, AREA.w + 12, size * 1.6); g.clip(); g.translate(0, size * 1.1 * (1 - k)); g.textAlign = "left"; g.textBaseline = "alphabetic";
      let x = GRID.x0; for (const [q, h] of parts) { g.fillStyle = h ? pal.accent : pal.ink; g.fillText(q, x, y); x += g.measureText(q).width; }
      if (CAPO.en !== false && p.en) { let es = 32; g.font = `500 ${es}px ${FAM.text}`; const ew = g.measureText(p.en).width; if (ew > AREA.w) { es *= AREA.w / ew; g.font = `500 ${es}px ${FAM.text}`; } g.fillStyle = pal.mute; g.fillText(p.en, GRID.x0, y + size * 0.72 + 10); }
      g.restore();
    }

    // ---- one frame ----
    const gridLines = S.grid !== false;
    function shutters(T, sh, nx) {
      // grid wipe: six column shutters. They grow downward over the old scene in its last 0.4 s, then slide away downward on the new one (0.75 s).
      let list = null;
      if (sh.mot.wipe && T < sh.t0 + 0.8) list = (c) => 1 - ez(clamp(((T - sh.t0) - c * 0.07) / 0.5));
      else if (sh.closes && T > sh.t1 - 0.42) list = (c) => ez(clamp(((T - (sh.t1 - 0.42)) - c * 0.04) / 0.26));
      if (!list) return;
      for (let c = 0; c < 6; c++) {
        const cov = list(c); if (cov <= 0.001) continue; const x = c * 180, h = H * cov;
        const opening = sh.mot.wipe && T < sh.t0 + 0.8; const y0 = opening ? H - h : 0;
        g.fillStyle = pal.ink; g.fillRect(x, y0, 180, h);
        g.fillStyle = pal.accent; g.fillRect(x, opening ? y0 : y0 + h - 10, 180, 10);
      }
    }
    function draw(T) {
      const els = layout(); let i = SH.findIndex((s) => T >= s.t0 && T < s.t1); if (i < 0) i = T < (SH[0]?.t0 ?? 0) ? 0 : SH.length - 1;
      const sh = SH[i];
      g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = "source-over"; g.fillStyle = pal.bg; g.fillRect(0, 0, W, H);
      if (gridLines) {
        g.fillStyle = pal.faint;
        for (let c = 0; c < 6; c++) { g.fillRect(GRID.x0 + GRID.pitch * c, 0, 1.5, H); g.fillRect(GRID.x0 + GRID.pitch * c + GRID.colW, 0, 1.5, H); }
        for (let y = GRID.y0 % GRID.rowH; y < H; y += GRID.rowH) g.fillRect(0, y, W, 1.5);
      }
      if (!sh) return;
      g.fillStyle = pal.ink; g.fillRect(GRID.x0, GRID.ruleY - 1.5, AREA.w, 3);   // the hairline under the safe-area top stays through every scene
      const ko = sh.exits ? ez(clamp((T - (sh.t1 - EXIT)) / EXIT)) : 0;
      for (const e of els[i]) { if (e.kind === "text") paintText(g, e, T, sh.mot, ko, pal); else paintShape(g, e, T, sh.mot, ko, C); }
      if (!(window.__NOSUBS || window.__SW_NOSUBS) && vars.subtitles !== false && CAPO.show !== false) { g.fillStyle = pal.faint; g.fillRect(GRID.x0, GRID.subRule, AREA.w, 3); }
      drawCaption(T, sh);
      shutters(T, sh);
    }
    const clock = { _t: 0, _q: false, get t() { return this._t; }, set t(v) { this._t = v; if (!this._q) { this._q = true; queueMicrotask(() => { this._q = false; draw(this._t); }); } } };
    tl.fromTo(clock, { t: 0 }, { t: TOTAL, duration: TOTAL, ease: "none", immediateRender: false }, 0);
    draw(0);
    const loads = ['800 100px "Inter Tight"', '700 40px "Inter"', '600 40px "Inter"', '500 40px "Inter"', '400 40px "IBM Plex Sans Thai"', '600 40px "IBM Plex Sans Thai"', '700 40px "IBM Plex Sans Thai"'];
    const done = () => { fontsOk = true; LAY = null; draw(clock._t); if (ready) ready(); };
    if (document.fonts && document.fonts.load) Promise.all(loads.map((f) => document.fonts.load(f, "0123 ทดสอบ abc"))).then(done).catch(done); else done();
    window.SW_DEBUG = { SH, draw, layout, PH, pal, fontsReady: () => fontsOk };
    return { SH, TOTAL };
  }

  // validate → red card, or build. `jsError`: a syntax error caught while the SCENE script ran (MCP page).
  function boot(tl, SCENE, jsError) {
    const total = +document.querySelector("#root").dataset.duration;
    const esc = (x) => String(x).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
    let resolveReady; const readyP = new Promise((r) => { resolveReady = r; });
    window.__hf = window.__hf || {}; window.__hf.buildReady = window.__hf.buildReady || {}; window.__hf.buildReady.sw = readyP;
    const ready = () => resolveReady();
    const card = (list) => {
      if (document.getElementById("swerr")) return;
      const shown = list.slice(0, 4).map((p) => (typeof p === "string" ? `<p>${esc(p.slice(0, 520))}</p>` : `<p>${esc(p.path)}: ${esc(p.msg)}<i>fix: ${esc(String(p.fix || "").slice(0, 400))}</i></p>`)).join("");
      const d = document.createElement("div"); d.id = "swerr"; d.innerHTML = `<b>SCENE data error (${list.length}) - fix set_scenes</b>${shown}${list.length > 4 ? `<p>… and ${list.length - 4} more</p>` : ""}`;
      (document.querySelector("#chrome") || document.querySelector("#root")).appendChild(d); tl.to({}, { duration: total }, 0);
      console.error("swiss-motion: " + list.map((p) => (typeof p === "string" ? p : `${p.path}: ${p.msg} (fix: ${p.fix})`)).join("\n"));
    };
    try {
      if (!SCENE || typeof SCENE !== "object") throw Object.assign(new Error("no SCENE"), { problems: ["scenes_js must be exactly one statement: const SCENE = { palette: \"paper\", motion: \"snap\", lines: {}, shots: { <shotId>: { type: \"number\", value: \"42\", label: \"…\" } } };" + (jsError ? " JavaScript error: " + jsError : "")] });
      const caps = window.CAPTIONS || [], shotIds = [...document.querySelectorAll("section[data-shot]")].map((s) => s.dataset.shot);
      const all = window.SWV.validate(SCENE, caps, shotIds), errs = all.filter((p) => p.level === "error");
      all.filter((p) => p.level === "warn").forEach((p) => console.warn(`[swiss-motion] ${p.path}: ${p.msg} (${p.fix || ""})`));
      if (errs.length) throw Object.assign(new Error("invalid SCENE"), { problems: errs });
      const exp = window.SWV.expand(SCENE, shotIds, caps); return build(tl, exp, ready);
    } catch (e) { card(e.problems || ["engine error: " + (e && e.message ? e.message : e)]); ready(); return null; }
  }

  Object.assign(K, { TYPES, layoutShot, boxOf });
  window.SW = { boot, build };
})(window.SWK);
// genhaha:f20b33ea5eae
