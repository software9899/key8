// tx-media.js — the creator's own images (png / jpg / svg / webp in the project's assets/ folder, RELATIVE paths only, never a URL).
// window.TXI. Images are preloaded once at boot (tx-kit waits for them before the first frame); a missing / broken file is a red error
// card, not a silent hole. Drawing is a pure function of time:
//   paint(ctx, src, box, opt)   fit "cover" | "contain", ken-burns (kb: { from: [scale, x, y], to: [...] } x/y = focus 0..1), rounded frame
//   marks(ctx, ...)             highlight rectangles + arrows + labels placed in IMAGE coordinates (fractions 0..1 of the picture),
//                               so they stay on the right spot whatever the crop.
//   overlay(ctx, m, t, g, st, A) chart overlays from events {type:"image", mode: "pip" | "side" | "full"} (picture-in-picture over the
//                               chart, side-by-side with the chart, full-bleed over the whole frame) with caption + optional marks.
// Card types that use images (tx-lesson.js): image, news, wipe (before / after).
(function (G) {
  const L = G.TXL, C = G.TXC, COL = C.COL, F = C.F, TH = C.TH;
  const IMG = {}, BAD = [];
  const okPath = (s) => typeof s === "string" && !/^[a-z]+:|^\/|\\|(^|\/)\.\.(\/|$)/i.test(s) && /\.(png|jpe?g|svg|webp)$/i.test(s);
  function collect(S) { const out = new Set(), add = (s) => { if (s) out.add(s); };
    for (const e of S.events || []) if (e.type === "image") add(e.src);
    for (const id in S.lessons || {}) { const cd = S.lessons[id]; add(cd.src); add(cd.before); add(cd.after); add(cd.thumb); (cd.items || []).forEach((it) => add(it.src)); }
    return [...out]; }
  function load(S) {
    const list = collect(S).filter(okPath);
    return Promise.all(list.map((src) => new Promise((res) => { const im = new Image(); im.onload = () => { IMG[src] = im; res(); }; im.onerror = () => { BAD.push(src); res(); }; im.src = src; })))
      .then(() => { if (typeof document !== "undefined") { const box = document.getElementById("alt") || (() => { const d = document.createElement("div"); d.id = "alt"; d.style.cssText = "position:absolute;left:-9999px;top:0;width:1px;height:1px;overflow:hidden"; (document.getElementById("root") || document.body).appendChild(d); return d; })();
        for (const e of S.events || []) if (e.type === "image" && e.alt) { const s = document.createElement("span"); s.setAttribute("role", "img"); s.setAttribute("aria-label", e.alt); box.appendChild(s); }
        for (const id in S.lessons || {}) { const cd = S.lessons[id]; if (cd.alt) { const s = document.createElement("span"); s.setAttribute("role", "img"); s.setAttribute("aria-label", cd.alt); box.appendChild(s); } } }
        return BAD.slice(); });
  }
  // source rect -> dest rect mapping for cover / contain + ken-burns
  function layout(im, box, opt = {}, t = 0) {
    const iw = im.naturalWidth || im.width || 1, ih = im.naturalHeight || im.height || 1, fit = opt.fit || "cover";
    const kb = opt.kb, k = kb ? L.ease(L.prog(t, opt.t0 ?? 0, opt.dur ?? 6)) : 0, from = (kb && kb.from) || [1, 0.5, 0.5], to = (kb && kb.to) || from;
    const z = L.lerp(from[0], to[0], k), fx = L.lerp(from[1], to[1], k), fy = L.lerp(from[2], to[2], k);
    const base = fit === "cover" ? Math.max(box.w / iw, box.h / ih) : Math.min(box.w / iw, box.h / ih), s = base * z, dw = iw * s, dh = ih * s;
    let dx = box.x + box.w / 2 - fx * dw + (0.5 * dw - box.w / 2) * 0 , dy = box.y + box.h / 2 - fy * dh;
    if (fit === "cover") { dx = L.clamp(dx, box.x + box.w - dw, box.x); dy = L.clamp(dy, box.y + box.h - dh, box.y); } else { dx = box.x + (box.w - dw) / 2; dy = box.y + (box.h - dh) / 2; }
    return { dx, dy, dw, dh, s, map: (u, v) => [dx + u * dw, dy + v * dh] };
  }
  function paint(ctx, src, box, opt = {}, t = 0) {
    const im = IMG[src]; ctx.save(); C.roundRect(ctx, box.x, box.y, box.w, box.h, opt.r ?? 14); ctx.clip();
    ctx.fillStyle = opt.bg || COL.panel2; ctx.fillRect(box.x, box.y, box.w, box.h);
    if (!im) { ctx.fillStyle = COL.down; ctx.font = F(700, 26, TH); ctx.textBaseline = "middle"; ctx.fillText("ไม่พบรูป: " + src, box.x + 20, box.y + box.h / 2); ctx.restore(); return null; }
    const Lt = layout(im, box, opt, t); ctx.drawImage(im, Lt.dx, Lt.dy, Lt.dw, Lt.dh); ctx.restore();
    if (opt.frame !== false) { ctx.save(); ctx.strokeStyle = opt.frameColor || COL.border; ctx.lineWidth = opt.frameW || 3; C.roundRect(ctx, box.x, box.y, box.w, box.h, opt.r ?? 14); ctx.stroke(); ctx.restore(); }
    return Lt;
  }
  // marks: [{ at, x, y, w, h, label, color, arrow: "left" | "right" | "up" | "down" | null }] — x/y/w/h in image fractions
  function marks(ctx, m, t, Lt, list, box, A, key = "mark") {
    if (!Lt) return; let newest = null;
    (list || []).forEach((mk, i) => { const t0 = L.timeOf(mk.at ?? 0, m.CAP), k = L.easeOut(L.prog(t, t0, 0.5)); if (k <= 0) return; const c = C.colOf(mk.color, COL.amber);
      const [x0, y0] = Lt.map(mk.x, mk.y), [x1, y1] = Lt.map(mk.x + (mk.w || 0.1), mk.y + (mk.h || 0.1)), pulse = 0.5 + 0.5 * Math.sin((t - t0) * 5);
      ctx.save(); C.roundRect(ctx, box.x, box.y, box.w, box.h, 14); ctx.clip(); ctx.globalAlpha = k;
      ctx.fillStyle = C.rgba(c, 0.12 + 0.08 * pulse * (t - t0 < 2 ? 1 : 0)); ctx.fillRect(x0, y0, x1 - x0, y1 - y0); ctx.strokeStyle = c; ctx.lineWidth = 5; C.roundRect(ctx, x0, y0, x1 - x0, y1 - y0, 8); ctx.stroke(); ctx.restore();
      const dir = mk.arrow === undefined ? (x0 - box.x > box.x + box.w - x1 ? "left" : "right") : mk.arrow; let lx = (x0 + x1) / 2, ly = y0 - 40;
      ctx.save(); ctx.globalAlpha = k;
      if (dir) { const ax = dir === "left" ? x0 - 12 : dir === "right" ? x1 + 12 : (x0 + x1) / 2, ay = dir === "up" ? y0 - 12 : dir === "down" ? y1 + 12 : (y0 + y1) / 2;
        const len = 90 * k, bx = ax + (dir === "left" ? -len : dir === "right" ? len : 0), by = ay + (dir === "up" ? -len : dir === "down" ? len : 0);
        ctx.strokeStyle = c; ctx.lineWidth = 6; ctx.lineCap = "round"; ctx.beginPath(); ctx.moveTo(bx, by); ctx.lineTo(ax, ay); ctx.stroke(); C.arrowHead(ctx, ax, ay, Math.atan2(ay - by, ax - bx), 24, c); lx = bx; ly = by + (dir === "down" ? 30 : dir === "up" ? -30 : 0); }
      if (mk.label) { ctx.font = F(700, 26, TH); const tw = ctx.measureText(mk.label).width + 24, tx = L.clamp(lx - tw / 2, box.x + 6, box.x + box.w - tw - 6), ty = L.clamp(dir === "left" || dir === "right" ? ly - 46 : ly, box.y + 24, box.y + box.h - 24); C.tag(ctx, tx, ty, mk.label, c, COL.ink, 26, TH); }
      ctx.restore(); const bx2 = { x: x0, y: y0, w: x1 - x0, h: y1 - y0 }; A[key + "." + (mk.id || i)] = { x: (x0 + x1) / 2, y: (y0 + y1) / 2, box: bx2 }; if (!newest || t0 >= newest.t0) newest = { t0, a: A[key + "." + (mk.id || i)] }; });
    if (newest) A[key] = newest.a;
  }
  function caption(ctx, text, box, opt = {}) { if (!text) return; ctx.save(); ctx.font = F(600, opt.px || 26, TH); const tw = Math.min(box.w - 24, ctx.measureText(text).width + 28), h = (opt.px || 26) + 20, x = box.x + 12, y = box.y + box.h - h - 12;
    ctx.fillStyle = COL.card; C.roundRect(ctx, x, y, tw, h, 10); ctx.fill(); ctx.fillStyle = COL.textHi; ctx.textBaseline = "middle"; ctx.fillText(text, x + 14, y + h / 2 + 1, tw - 28); ctx.restore(); }

  // chart overlays: {type:"image", id, src, mode: "pip" | "side" | "full", until | dur, caption, alt, fit, kb, marks, corner, w}
  function active(m, t) { return m.EV.filter((e) => e.type === "image").map((e) => { const end = e.until != null ? L.timeOf(e.until, m.CAP) : e.t + (e.dur ?? 6); return { e, end, a: Math.min(L.easeOut(L.prog(t, e.t, 0.5)), 1 - L.prog(t, end - 0.5, 0.5)) }; }).filter((x) => t >= x.e.t && x.a > 0); }
  // side share (0..1) of the chart area taken by a side-by-side image at time t (tx-kit narrows the chart by this)
  function sideK(m, t) { let k = 0; for (const x of active(m, t)) if (x.e.mode === "side") k = Math.max(k, x.a); return k; }
  function overlay(ctx, m, t, g, st, A, pass) {
    for (const { e, a } of active(m, t)) { const mode = e.mode || "pip";
      if ((pass === "full") !== (mode === "full")) continue;
      ctx.save(); ctx.globalAlpha = a; let box;
      if (mode === "full") { box = { x: 0, y: 0, w: 1080, h: 1920 }; const Lt = paint(ctx, e.src, box, { fit: e.fit || "cover", kb: e.kb || { from: [1.0, 0.5, 0.5], to: [1.08, 0.5, 0.45] }, t0: e.t, dur: e.dur ?? 6, r: 0, frame: false }, t);
        const vg = ctx.createLinearGradient(0, 1100, 0, 1920); vg.addColorStop(0, "rgba(0,0,0,0)"); vg.addColorStop(1, "rgba(0,0,0,0.55)"); ctx.fillStyle = vg; ctx.fillRect(0, 1100, 1080, 820);
        marks(ctx, m, t, Lt, e.marks, { x: 0, y: 250, w: 1080, h: 1086 }, A, "image"); if (e.caption) caption(ctx, e.caption, { x: 40, y: 250, w: 900, h: 1080 }); }
      else if (mode === "side") { const x0 = g.x1 + 10, w = 956 - x0; if (w > 40) { box = { x: x0, y: g.top, w, h: g.timeBot - g.top }; const Lt = paint(ctx, e.src, box, { fit: e.fit || "cover", kb: e.kb, t0: e.t, dur: e.dur ?? 6 }, t); marks(ctx, m, t, Lt, e.marks, box, A, "image"); caption(ctx, e.caption, box, { px: 24 }); } }
      else { const w = e.w || 400, ar = (() => { const im = IMG[e.src]; return im ? (im.naturalHeight || 1) / (im.naturalWidth || 1) : 0.66; })(), h = Math.min(w * ar, (g.priceBot - g.priceTop) - 120);
        const corner = e.corner || "tr", x = corner.includes("l") ? g.plotL + 14 : g.plotR - w - 14, y = corner.includes("b") ? g.priceBot - h - 14 : g.priceTop + 86, k = L.easeBack(L.prog(t, e.t, 0.55));
        box = { x, y: y + (1 - L.clamp(k)) * 30, w, h }; ctx.shadowColor = COL.shadow; ctx.shadowBlur = 24; ctx.fillStyle = COL.panel; C.roundRect(ctx, box.x, box.y, box.w, box.h, 14); ctx.fill(); ctx.shadowBlur = 0;
        const Lt = paint(ctx, e.src, box, { fit: e.fit || "cover", kb: e.kb, t0: e.t, dur: e.dur ?? 6, frameColor: COL.amber }, t); marks(ctx, m, t, Lt, e.marks, box, A, "image"); caption(ctx, e.caption, box, { px: 22 }); }
      ctx.restore(); if (box) A.image = A.image || { x: box.x + box.w / 2, y: box.y + box.h / 2, box }; }
  }
  G.TXI = { load, paint, marks, caption, layout, overlay, sideK, active, okPath, IMG, BAD, collect, MODES: ["pip", "side", "full"] };
})(typeof window !== "undefined" ? window : globalThis);
// genhaha:9a081f76eea2
