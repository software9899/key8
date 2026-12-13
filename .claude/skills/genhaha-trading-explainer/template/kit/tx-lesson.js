// tx-lesson.js — LESSON CARDS drawn in the panel under the chart (preset chart+lesson / lesson-focus) or over the whole content area
// (preset lesson-full). scene.js: lessons { <id>: { type, title, ... } } + events {type:"lesson", id, at} (latest card shows; cross-fade).
// Card types (CARD_TYPES):
//   trading:  ticket | contract | position | margin | leverage | rows
//   teaching: concept (term + definition + mini diagram) | example (worked numbers) | compare (A vs B; default long vs short) | quiz
//             (question, 2-4 options, think time, reveal + explanation) | glossary (term chips) | warning | checklist | recap | risk
//             (disclaimer / risk card) | pause (pause-for-thought beat)
//   images:   image (creator picture + highlight marks + ken-burns + caption) | news (news-style card, "ตัวอย่างสมมติ" unless a source)
//             | wipe (before / after)
// Everything inside a card that appears later has its own `at` (caption time spec), so only ONE new thing appears at a time; the newest
// item gets a soft amber flash. Text: titles 34 px, body >= 26 px, numbers >= 30 px. Thai wraps at spaces or "\n" (never mid-word).
// draw() writes anchors the mascot / focus zoom can use (see TARGETS in tx-mascot.js). Pure in (model, t, state). window.TXS.
(function (G) {
  const L = G.TXL, C = G.TXC, COL = C.COL, F = C.F, MONO = C.MONO, TH = C.TH, I = G.TXI;
  const CARD_TYPES = ["ticket", "contract", "rows", "position", "compare", "leverage", "margin", "concept", "example", "quiz", "glossary", "warning", "checklist", "recap", "risk", "pause", "image", "news", "wipe"];
  const ICONS = ["check", "warn", "updown", "infinity", "fee", "roll", "gap", "emotion", "fast", "money", "demo", "stop", "pct", "noadd", "nochase", "journal", "long", "short", "lev", "info", "edu", "clock", "book", "chart", "coin", "globe", "shield", "bulb", "target", "candle"];
  const DIAGRAMS = ["candle", "longshort", "leverage", "spread", "pip", "liquidation", "stoploss", "funding", "none"];
  const T = (m, s) => (s == null ? -Infinity : L.timeOf(s, m.CAP));
  const appear = (t, t0, d = 0.6) => L.easeOut(L.prog(t, t0, d));
  const flash = (t, t0) => (t >= t0 ? 1 - L.prog(t, t0 + 0.2, 1.2) : 0);
  const colOf = (c, d = COL.textHi) => (c ? COL[c] || c : d);

  // ---- Thai-safe wrap: break at spaces / "\n"; a too-long run breaks between characters but never before a combining mark ----
  const COMB = /[ัิ-ฺ็-๎]/;
  function wrap(ctx, text, maxW) { const out = [];
    for (const para of String(text ?? "").split("\n")) { const toks = para.split(/(\s+)/); let line = "";
      for (const tk of toks) { const tryL = line + tk; if (ctx.measureText(tryL.trimEnd()).width <= maxW || !line.trim()) { line = tryL; if (ctx.measureText(line.trimEnd()).width > maxW) { // hard split
            let cur = ""; for (const ch of line) { if (ctx.measureText(cur + ch).width > maxW && cur && !COMB.test(ch)) { out.push(cur); cur = ch; } else cur += ch; } line = cur; } }
        else { out.push(line.trimEnd()); line = tk.trimStart(); } }
      out.push(line.trimEnd()); }
    return out; }
  function textBlock(ctx, text, x, y, maxW, px, lh, color, weight = 600, align = "left") { ctx.font = F(weight, px, TH); ctx.fillStyle = color; ctx.textBaseline = "middle"; ctx.textAlign = align;
    const lines = wrap(ctx, text, maxW); lines.forEach((s, i) => ctx.fillText(s, x, y + i * lh)); ctx.textAlign = "left"; return lines.length * lh; }

  function cardsAt(m, t) {
    const ev = m.EV.filter((e) => e.type === "lesson"); let cur = null, prev = null;
    for (const e of ev) { if (e.t > t) break; prev = cur; cur = e; }
    const out = []; if (!cur) return out;
    const kIn = L.ease(L.prog(t, cur.t + (prev ? 0.3 : 0), 0.6)); if (prev) { const kOut = 1 - L.ease(L.prog(t, cur.t, 0.5)); if (kOut > 0) out.push({ id: prev.id, a: kOut, t0: prev.t }); }
    out.push({ id: cur.id, a: kIn, t0: cur.t }); return out;
  }
  function title(ctx, x, y, w, text, a) { ctx.globalAlpha = a; ctx.textBaseline = "middle"; ctx.font = F(700, 34, TH); ctx.fillStyle = COL.textHi; ctx.fillText(text, x + 22, y + 33, w - 44);
    const tw = Math.min(w - 44, ctx.measureText(text).width); ctx.fillStyle = COL.amber; ctx.fillRect(x + 22, y + 58, tw, 4); ctx.fillStyle = COL.line; ctx.fillRect(x, y + 66, w, 1); }

  // ---- glyphs (stroke in colour c, centred at cx, cy, size s) ----
  function glyph(ctx, name, cx, cy, s, c) {
    ctx.save(); ctx.strokeStyle = c; ctx.fillStyle = c; ctx.lineWidth = Math.max(3, s * 0.11); ctx.lineCap = "round"; ctx.lineJoin = "round"; const u = s / 2;
    const P = (pts, close) => { ctx.beginPath(); pts.forEach(([x, y], i) => (i ? ctx.lineTo(cx + x * u, cy + y * u) : ctx.moveTo(cx + x * u, cy + y * u))); if (close) ctx.closePath(); ctx.stroke(); };
    const O = (x, y, r, fill) => { ctx.beginPath(); ctx.arc(cx + x * u, cy + y * u, r * u, 0, 7); fill ? ctx.fill() : ctx.stroke(); };
    switch (name) {
      case "check": P([[-0.55, 0.05], [-0.15, 0.45], [0.6, -0.4]]); break;
      case "cross": P([[-0.45, -0.45], [0.45, 0.45]]); P([[0.45, -0.45], [-0.45, 0.45]]); break;
      case "warn": P([[0, -0.7], [0.72, 0.6], [-0.72, 0.6]], true); P([[0, -0.2], [0, 0.18]]); O(0, 0.4, 0.12, true); break;
      case "updown": P([[-0.35, 0.6], [-0.35, -0.6]]); P([[-0.6, -0.3], [-0.35, -0.6], [-0.1, -0.3]]); P([[0.35, -0.6], [0.35, 0.6]]); P([[0.1, 0.3], [0.35, 0.6], [0.6, 0.3]]); break;
      case "infinity": ctx.beginPath(); for (let i = 0; i <= 64; i++) { const a = (i / 64) * Math.PI * 2, d = 1 + Math.sin(a) ** 2; const x = (0.75 * Math.cos(a)) / d, y = (0.75 * Math.sin(a) * Math.cos(a)) / d; i ? ctx.lineTo(cx + x * u, cy + y * u * 1.3) : ctx.moveTo(cx + x * u, cy + y * u * 1.3); } ctx.stroke(); break;
      case "fee": case "money": case "coin": O(0, 0, 0.62); ctx.font = F(700, Math.round(s * 0.62), TH); ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText(name === "coin" ? "$" : "฿", cx, cy + 1); break;
      case "roll": ctx.strokeRect(cx - 0.6 * u, cy - 0.45 * u, 1.2 * u, 1.05 * u); P([[-0.6, -0.15], [0.6, -0.15]]); P([[-0.3, -0.7], [-0.3, -0.4]]); P([[0.3, -0.7], [0.3, -0.4]]); P([[-0.25, 0.25], [0.25, 0.25]]); P([[0.08, 0.1], [0.25, 0.25], [0.08, 0.4]]); break;
      case "gap": ctx.fillRect(cx - 0.6 * u, cy - 0.7 * u, 0.32 * u, 0.6 * u); ctx.fillRect(cx + 0.28 * u, cy + 0.1 * u, 0.32 * u, 0.6 * u); ctx.setLineDash([4, 4]); P([[-0.28, -0.1], [0.28, 0.1]]); ctx.setLineDash([]); break;
      case "emotion": O(0, 0, 0.66); O(-0.24, -0.15, 0.14, true); O(0.24, -0.15, 0.14, true); ctx.beginPath(); ctx.arc(cx, cy + 0.42 * u, 0.26 * u, Math.PI * 1.15, Math.PI * 1.85); ctx.stroke(); break;
      case "fast": P([[0.1, -0.7], [-0.35, 0.05], [0.05, 0.05], [-0.1, 0.7], [0.4, -0.15], [0.0, -0.15], [0.1, -0.7]], true); break;
      case "demo": P([[-0.25, -0.7], [-0.25, -0.15], [-0.6, 0.55], [0.6, 0.55], [0.25, -0.15], [0.25, -0.7]]); P([[-0.38, -0.7], [0.38, -0.7]]); P([[-0.4, 0.25], [0.4, 0.25]]); break;
      case "stop": P([[0, -0.7], [0.6, -0.45], [0.55, 0.15], [0, 0.7], [-0.55, 0.15], [-0.6, -0.45]], true); P([[-0.25, 0], [0.25, 0]]); break;
      case "shield": P([[0, -0.7], [0.6, -0.45], [0.55, 0.15], [0, 0.7], [-0.55, 0.15], [-0.6, -0.45]], true); P([[-0.25, 0], [-0.05, 0.22], [0.3, -0.2]]); break;
      case "pct": O(-0.32, -0.35, 0.17); O(0.32, 0.35, 0.17); P([[0.5, -0.6], [-0.5, 0.6]]); break;
      case "noadd": P([[0, -0.45], [0, 0.45]]); P([[-0.45, 0], [0.45, 0]]); O(0, 0, 0.7); P([[-0.5, 0.5], [0.5, -0.5]]); break;
      case "nochase": P([[-0.6, 0.4], [-0.1, -0.1], [0.15, 0.15], [0.6, -0.4]]); P([[0.3, -0.4], [0.6, -0.4], [0.6, -0.1]]); O(0, 0, 0.78); P([[-0.55, -0.55], [0.55, 0.55]]); break;
      case "journal": case "book": ctx.strokeRect(cx - 0.5 * u, cy - 0.65 * u, 1.0 * u, 1.3 * u); P([[-0.25, -0.3], [0.25, -0.3]]); P([[-0.25, 0], [0.25, 0]]); P([[-0.25, 0.3], [0.1, 0.3]]); break;
      case "long": P([[0, 0.65], [0, -0.6]]); P([[-0.45, -0.15], [0, -0.6], [0.45, -0.15]]); break;
      case "short": P([[0, -0.65], [0, 0.6]]); P([[-0.45, 0.15], [0, 0.6], [0.45, 0.15]]); break;
      case "lev": P([[-0.7, 0.45], [0.7, 0.45]]); P([[-0.6, 0.1], [0.6, -0.35]]); P([[-0.1, 0.45], [0, -0.05], [0.1, 0.45]], true); break;
      case "edu": P([[-0.7, -0.2], [0, -0.55], [0.7, -0.2], [0, 0.15]], true); P([[-0.4, -0.05], [-0.4, 0.35], [0, 0.55], [0.4, 0.35], [0.4, -0.05]]); break;
      case "clock": O(0, 0, 0.66); P([[0, -0.4], [0, 0], [0.3, 0.15]]); break;
      case "chart": P([[-0.65, -0.65], [-0.65, 0.6], [0.65, 0.6]]); P([[-0.45, 0.3], [-0.1, -0.05], [0.15, 0.15], [0.55, -0.4]]); break;
      case "candle": P([[-0.25, -0.75], [-0.25, 0.75]]); ctx.fillRect(cx - 0.45 * u, cy - 0.4 * u, 0.4 * u, 0.7 * u); P([[0.3, -0.6], [0.3, 0.6]]); ctx.strokeRect(cx + 0.12 * u, cy - 0.3 * u, 0.36 * u, 0.5 * u); break;
      case "globe": O(0, 0, 0.66); ctx.beginPath(); ctx.ellipse(cx, cy, 0.3 * u, 0.66 * u, 0, 0, 7); ctx.stroke(); P([[-0.66, 0], [0.66, 0]]); break;
      case "bulb": ctx.beginPath(); ctx.arc(cx, cy - 0.15 * u, 0.48 * u, Math.PI * 0.8, Math.PI * 2.2); ctx.stroke(); P([[-0.22, 0.35], [-0.22, 0.6], [0.22, 0.6], [0.22, 0.35]]); P([[-0.15, 0.78], [0.15, 0.78]]); break;
      case "target": O(0, 0, 0.66); O(0, 0, 0.36); O(0, 0, 0.1, true); break;
      case "pause": ctx.fillRect(cx - 0.42 * u, cy - 0.55 * u, 0.28 * u, 1.1 * u); ctx.fillRect(cx + 0.14 * u, cy - 0.55 * u, 0.28 * u, 1.1 * u); break;
      default: O(0, -0.35, 0.16, true); P([[0, -0.05], [0, 0.6]]); // info
    }
    ctx.restore();
  }

  // ---- rows (also recap / checklist share the look) ----
  function rows(ctx, m, t, cd, B, a, A) {
    const items = cd.rows || cd.items || [], top = B.y + 76, n = Math.max(items.length, cd.slots || 0), rh = Math.min(cd.rowH || 112, (B.h - 86) / Math.max(1, n));
    let newest = null;
    items.forEach((r, i) => { const t0 = T(m, r.at), k = appear(t, t0); if (k <= 0) return; const y = top + i * rh, cy = y + rh / 2, c = colOf(r.color, COL.amber), fl = flash(t, t0);
      ctx.globalAlpha = a * k; const dx = (1 - k) * 26;
      if (fl > 0) { ctx.fillStyle = C.rgba(COL.amber, 0.16 * fl); C.roundRect(ctx, B.x + 10, y + 5, B.w - 20, rh - 10, 12); ctx.fill(); }
      const ic = Math.min(58, rh * 0.62), icx = B.x + 26 + ic / 2 + dx;
      if (cd.mode === "check") { const done = r.done !== false, kt = appear(t, t0 + 0.3, 0.4); ctx.strokeStyle = c; ctx.lineWidth = 4; C.roundRect(ctx, icx - ic / 2, cy - ic / 2, ic, ic, 10); ctx.stroke(); if (done && kt > 0) { ctx.globalAlpha = a * k * kt; glyph(ctx, "check", icx, cy, ic * 0.8, c); ctx.globalAlpha = a * k; } }
      else if (cd.mode === "number") { ctx.fillStyle = C.rgba(c, 0.18); ctx.beginPath(); ctx.arc(icx, cy, ic / 2 + 4, 0, 7); ctx.fill(); ctx.font = F(700, Math.round(ic * 0.62), MONO); ctx.fillStyle = c; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText(String(i + 1), icx, cy + 1); ctx.textAlign = "left"; }
      else { ctx.fillStyle = C.rgba(c, 0.16); ctx.beginPath(); ctx.arc(icx, cy, ic / 2 + 6, 0, 7); ctx.fill(); glyph(ctx, r.icon || "check", icx, cy, ic * 0.78, c); }
      const tx = B.x + 26 + ic + 28 + dx, maxW = B.x + B.w - 22 - tx; ctx.textBaseline = "middle";
      if (r.text && !cd.inline) { ctx.font = F(700, cd.headPx || 34, TH); ctx.fillStyle = c; ctx.fillText(r.head, tx, cy - 21, maxW); ctx.font = F(600, cd.textPx || 28, TH); ctx.fillStyle = COL.textMid; ctx.fillText(r.text, tx, cy + 23, maxW); }
      else { ctx.font = F(700, cd.headPx || 34, TH); ctx.fillStyle = c; ctx.fillText(r.head, tx, cy + 1, maxW); if (r.text) { const hw = ctx.measureText(r.head).width; ctx.font = F(600, cd.textPx || 28, TH); ctx.fillStyle = COL.textMid; ctx.fillText(r.text, tx + hw + 16, cy + 1, Math.max(40, maxW - hw - 16)); } }
      if (r.note) { ctx.font = F(600, 22, TH); ctx.fillStyle = COL.text; ctx.textAlign = "right"; ctx.fillText(r.note, B.x + B.w - 22, cy + (r.text && !cd.inline ? 23 : 1)); ctx.textAlign = "left"; }
      const box = { x: B.x + 12, y: y + 4, w: B.w - 24, h: rh - 8 }; A["row." + (r.id || i)] = { x: box.x + box.w / 2, y: cy, box }; if (!newest || t0 >= newest.t0) newest = { t0, a: { x: tx + 120, y: cy, box } };
      ctx.globalAlpha = a; });
    if (newest) A.row = newest.a;
  }
  const recap = (ctx, m, t, cd, B, a, A) => rows(ctx, m, t, { ...cd, rows: cd.rows || cd.items, mode: cd.mode || "number" }, B, a, A);
  const checklist = (ctx, m, t, cd, B, a, A) => rows(ctx, m, t, { ...cd, rows: (cd.items || cd.rows || []).map((x) => ({ ...x, head: x.head || x.text, text: x.head ? x.text : null, color: x.color || "up" })), mode: "check", inline: cd.inline ?? true }, B, a, A);

  function ticket(ctx, m, t, cd, B, a, A) {
    const lp = m.lastTick(t).p, y0 = B.y + 86; ctx.textBaseline = "middle";
    ctx.font = F(600, 28, TH); ctx.fillStyle = COL.text; ctx.fillText(m.lab("kind"), B.x + 26, y0 + 10); ctx.font = F(700, 30, MONO); ctx.fillStyle = COL.textHi; ctx.fillText(m.pair, B.x + 200, y0 + 10);
    ctx.font = F(600, 28, TH); ctx.fillStyle = COL.text; ctx.fillText(m.lab("price"), B.x + 26, y0 + 62); ctx.font = F(600, 34, MONO); ctx.fillStyle = COL.textHi; ctx.fillText(L.fmtP(lp, m.dec), B.x + 200, y0 + 62);
    ctx.font = F(600, 23, TH); ctx.fillStyle = COL.amber; ctx.textAlign = "right"; ctx.fillText(m.badge, B.x + B.w - 24, y0 + 62); ctx.textAlign = "left";
    const bw = (B.w - 26 * 2 - 24) / 2, bh = Math.min(160, B.y + B.h - (y0 + 110) - 24), by = y0 + 110;
    for (const [i, side] of [[0, "buy"], [1, "sell"]]) { const x = B.x + 26 + i * (bw + 24), c = side === "buy" ? COL.up : COL.down;
      const p = (cd.pulse || []).filter((q) => q.on === side).reduce((s, q) => Math.max(s, L.env(t, T(m, q.at), T(m, q.at) + 1.6, 0.3, 0.6)), 0);
      ctx.globalAlpha = a; ctx.fillStyle = C.rgba(c, 0.85 + 0.15 * p); C.roundRect(ctx, x, by - 6 * p, bw, bh, 16); ctx.fill();
      if (p > 0) { ctx.strokeStyle = C.rgba(COL.textHi, 0.85 * p); ctx.lineWidth = 5; C.roundRect(ctx, x - 6, by - 6 * p - 6, bw + 12, bh + 12, 20); ctx.stroke(); }
      ctx.fillStyle = COL.ink; ctx.textAlign = "center"; ctx.font = F(700, 46, TH); ctx.fillText(side === "buy" ? "ซื้อ" : "ขาย", x + bw / 2, by - 6 * p + bh * 0.4); ctx.font = F(700, 28, TH); ctx.fillText(side === "buy" ? `${m.lab("long")} (Long)` : `${m.lab("short")} (Short)`, x + bw / 2, by - 6 * p + bh * 0.76); ctx.textAlign = "left";
      A["ticket." + side] = { x: x + bw / 2, y: by + bh / 2, box: { x, y: by, w: bw, h: bh } }; }
  }
  function contract(ctx, m, t, cd, B, a, A) {
    const k1 = appear(t, T(m, cd.dealAt), 0.8), k2 = appear(t, T(m, cd.futureAt), 0.8), cy = B.y + 74 + (B.h - 74) * 0.42;
    const person = (x, label, c) => { ctx.strokeStyle = c; ctx.fillStyle = c; ctx.lineWidth = 6; ctx.beginPath(); ctx.arc(x, cy - 46, 26, 0, 7); ctx.stroke(); ctx.beginPath(); ctx.arc(x, cy + 34, 46, Math.PI, 0); ctx.stroke();
      ctx.font = F(700, 30, TH); ctx.textAlign = "center"; ctx.fillText(label, x, cy + 74); ctx.textAlign = "left"; };
    ctx.globalAlpha = a * k1; const xl = B.x + 120, xr = B.x + B.w - 120, mx = B.x + B.w / 2;
    person(xl, "ผู้ซื้อ", COL.up); person(xr, "ผู้ขาย", COL.down);
    const sw = 270, sh = 190, sx = mx - sw / 2, sy = cy - sh / 2 - 10; ctx.fillStyle = COL.paper; C.roundRect(ctx, sx, sy, sw, sh, 12); ctx.fill();
    ctx.fillStyle = COL.paperInk; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.font = F(700, 30, TH); ctx.fillText("สัญญา", mx, sy + 36);
    ctx.font = F(600, 24, TH); ctx.fillStyle = COL.paperMid; ctx.fillText("ราคาที่ตกลงวันนี้", mx, sy + 84); ctx.font = F(600, 40, MONO); ctx.fillStyle = COL.paperInk; ctx.fillText(cd.price || "100.00", mx, sy + 130);
    ctx.font = F(600, 22, TH); ctx.fillStyle = COL.paperLow; ctx.fillText("(ตัวเลขสมมติ)", mx, sy + 168); ctx.textAlign = "left";
    ctx.strokeStyle = C.rgba(COL.textHi, 0.6); ctx.lineWidth = 3; ctx.setLineDash([8, 7]); ctx.beginPath(); ctx.moveTo(xl + 60, cy - 10); ctx.lineTo(sx - 14, cy - 10); ctx.moveTo(sx + sw + 14, cy - 10); ctx.lineTo(xr - 60, cy - 10); ctx.stroke(); ctx.setLineDash([]);
    A.contract = { x: mx, y: cy, box: { x: sx, y: sy, w: sw, h: sh } };
    if (k2 > 0) { ctx.globalAlpha = a * k2; const fy = sy + sh + 34 + (1 - k2) * 20, fw = 540, fx = mx - fw / 2, fl = flash(t, T(m, cd.futureAt));
      ctx.fillStyle = C.rgba(COL.amber, 0.14 + 0.14 * fl); C.roundRect(ctx, fx, fy, fw, 74, 14); ctx.fill(); ctx.strokeStyle = COL.amber; ctx.lineWidth = 3; ctx.stroke();
      glyph(ctx, "roll", fx + 48, fy + 37, 46, COL.amber); ctx.font = F(700, 30, TH); ctx.fillStyle = COL.amber; ctx.textBaseline = "middle"; ctx.fillText(cd.futureText || "ส่งมอบ / ชำระ ในวันข้างหน้า", fx + 92, fy + 38);
      A.row = { x: mx, y: fy + 37, box: { x: fx, y: fy, w: fw, h: 74 } }; }
  }
  function position(ctx, m, t, cd, B, a, A) {
    const pos = m.positions.find((p) => p.id === cd.pos), o = m.orders[cd.pos], long = (o ? o.side : cd.side) === "buy", c = long ? COL.up : COL.down;
    const x = B.x + 26, y = B.y + 86; ctx.textBaseline = "middle";
    ctx.fillStyle = c; C.roundRect(ctx, x, y, 320, 70, 12); ctx.fill(); glyph(ctx, long ? "long" : "short", x + 40, y + 35, 44, COL.ink);
    ctx.font = F(700, 32, TH); ctx.fillStyle = COL.ink; ctx.fillText(long ? m.lab("long") : m.lab("short"), x + 76, y + 37, 230);
    const open = pos && t >= pos.open, closed = pos && pos.close != null && t >= pos.close, lp = closed ? pos.exit : m.lastTick(t).p;
    const lab = (txt, val, yy, vc = COL.textHi) => { ctx.font = F(600, 28, TH); ctx.fillStyle = COL.text; ctx.fillText(txt, x, yy); ctx.font = F(600, 34, MONO); ctx.fillStyle = vc; ctx.fillText(val, x + 190, yy, B.w * 0.55 - 200); };
    lab("ราคาเข้า", open ? L.fmtP(pos.entry, m.dec) : "—", y + 124); lab(closed ? "ราคาปิด" : "ราคาตอนนี้", L.fmtP(lp, m.dec), y + 176); lab("ขนาด", `${m.fq(o ? o.qty : 0)} ${m.lab("qty")}`, y + 228, COL.textMid);
    const px = B.x + B.w * 0.56, pw = B.x + B.w - 24 - px, pyT = y, ph = 236, pnl = open ? m.pnl(pos, lp) : 0, pc = !open ? COL.text : pnl > 0 ? COL.up : pnl < 0 ? COL.down : COL.textHi;
    ctx.fillStyle = COL.panel2; C.roundRect(ctx, px, pyT, pw, ph, 14); ctx.fill(); ctx.strokeStyle = C.rgba(pc, 0.7); ctx.lineWidth = 2.5; ctx.stroke();
    ctx.font = F(600, 27, TH); ctx.fillStyle = COL.text; ctx.textAlign = "center"; ctx.fillText(closed ? "ผลเมื่อปิด" : "กำไร / ขาดทุน", px + pw / 2, pyT + 40);
    ctx.font = F(600, 58, MONO); ctx.fillStyle = pc; ctx.fillText(open ? L.fmtSigned(pnl, cd.pnlDec ?? (Math.abs(pnl) >= 100 ? 0 : 2)) : "—", px + pw / 2, pyT + 120, pw - 20); ctx.font = F(600, 25, TH); ctx.fillStyle = COL.text; ctx.fillText(open ? `${m.lab("money")} (${m.badgeShort})` : "รอเปิดสถานะ", px + pw / 2, pyT + 182, pw - 20); ctx.textAlign = "left";
    A.pnl = { x: px + pw / 2, y: pyT + ph / 2, box: { x: px, y: pyT, w: pw, h: ph } };
    const ry = B.y + B.h - 52; if (ry > y + 262) { ctx.fillStyle = C.rgba(c, 0.12); C.roundRect(ctx, B.x + 18, ry - 30, B.w - 36, 60, 12); ctx.fill(); ctx.font = F(700, 29, TH); ctx.fillStyle = c; ctx.textAlign = "center";
      ctx.fillText(cd.rule || (long ? "ราคาขึ้น = กำไร · ราคาลง = ขาดทุน" : "ราคาลง = กำไร · ราคาขึ้น = ขาดทุน"), B.x + B.w / 2, ry + 1, B.w - 60); ctx.textAlign = "left"; }
  }
  // A vs B side by side; default A = long, B = short. a/b: { title, icon, color, head, text }
  function compare(ctx, m, t, cd, B, a, A) {
    const gap = 22, w = (B.w - 26 * 2 - gap) / 2, y = B.y + 88, h = B.h - 88 - 24;
    const def = { a: { title: m.lab("long"), icon: "long", color: "up", head: "หวังราคาขึ้น", text: "ราคาลง = ขาดทุน" }, b: { title: m.lab("short"), icon: "short", color: "down", head: "หวังราคาลง", text: "ราคาขึ้น = ขาดทุน" } };
    for (const [i, key, at] of [[0, "a", cd.aAt ?? cd.longAt], [1, "b", cd.bAt ?? cd.shortAt]]) { const k = appear(t, T(m, at), 0.7); if (k <= 0) continue; const s = { ...def[key], ...(cd[key] || {}) }, x = B.x + 26 + i * (w + gap), c = colOf(s.color, COL.amber), fl = flash(t, T(m, at));
      ctx.globalAlpha = a * k; const yy = y + (1 - k) * 24; ctx.fillStyle = C.rgba(c, 0.1 + 0.1 * fl); C.roundRect(ctx, x, yy, w, h, 18); ctx.fill(); ctx.strokeStyle = c; ctx.lineWidth = 3.5; ctx.stroke();
      const cx = x + w / 2; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.font = F(700, 38, TH); ctx.fillStyle = c; ctx.fillText(s.title, cx, yy + 50, w - 30);
      glyph(ctx, s.icon || "info", cx, yy + h * 0.42, Math.min(120, h * 0.3), c);
      textBlock(ctx, s.head || "", cx, yy + h - 120, w - 40, 33, 42, COL.textHi, 700, "center"); if (s.text) textBlock(ctx, s.text, cx, yy + h - 48, w - 40, 27, 34, COL.textMid, 600, "center");
      const an = { x: cx, y: yy + h / 2, box: { x, y: yy, w, h } }; A["compare." + key] = an; A["compare." + (key === "a" ? "long" : "short")] = an; }
  }
  function leverage(ctx, m, t, cd, B, a, A) {
    const kb = appear(t, T(m, cd.barsAt), 0.9), x = B.x + 26, w = B.w - 52, y1 = B.y + 106, y2 = y1 + 132; ctx.textBaseline = "middle";
    if (kb > 0) { ctx.globalAlpha = a * kb; const bar = (y, frac, c, label, val, valAt) => { ctx.font = F(700, 28, TH); ctx.fillStyle = c; ctx.fillText(label, x, y); ctx.fillStyle = C.rgba(c, 0.85); C.roundRect(ctx, x, y + 22, Math.max(12, w * frac * kb), 34, 8); ctx.fill();
        const kv = appear(t, T(m, valAt), 0.6); if (kv > 0) { ctx.globalAlpha = a * kv; ctx.font = F(600, 32, MONO); ctx.fillStyle = COL.textHi; ctx.textAlign = "right"; ctx.fillText(val, x + w, y); ctx.textAlign = "left"; ctx.globalAlpha = a * kb; } };
      const fr = cd.ratio ? 1 / cd.ratio : 0.1; bar(y1, fr, COL.amber, cd.marginLabel || `${m.lab("margin")}ที่วาง`, cd.marginText || "10,000", cd.marginAt); bar(y2, 1, COL.blue, cd.valueLabel || "มูลค่าสถานะที่คุม", cd.valueText || "100,000", cd.valueAt);
      A.bars = { x: x + w / 2, y: y1 + 60, box: { x: x - 6, y: y1 - 22, w: w + 12, h: y2 + 64 - y1 } };
      const kx = appear(t, T(m, cd.timesAt), 0.6); if (kx > 0) { ctx.globalAlpha = a * kx; const bx = x + w * fr + 36, by = y1 + 39; ctx.font = F(700, 34, TH); const tw = ctx.measureText(cd.timesText || "= 10 เท่า").width + 34;
        ctx.fillStyle = COL.amber; C.roundRect(ctx, bx, by - 26, tw, 52, 12); ctx.fill(); ctx.fillStyle = COL.ink; ctx.fillText(cd.timesText || "= 10 เท่า", bx + 17, by + 1); A.row = { x: bx + tw / 2, y: by, box: { x: bx, y: by - 26, w: tw, h: 52 } }; } }
    ctx.globalAlpha = a; const sub = { ...B, y: y2 + 96, h: B.y + B.h - (y2 + 96) }; rows(ctx, m, t, { rows: cd.rows || [], inline: true, rowH: 74, headPx: 32, textPx: 30 }, { ...sub, y: sub.y - 76 }, a, A);
  }
  function margin(ctx, m, t, cd, B, a, A) {
    const pos = m.positions.find((p) => p.id === cd.pos), dep = cd.deposit || 10000, x = B.x + 26, w = B.w - 52; ctx.textBaseline = "middle";
    const open = pos && t >= pos.open, closed = pos && pos.close != null && t >= pos.close, lp = closed ? pos.exit : m.lastTick(t).p, pnl = open ? m.pnl(pos, lp) : 0, eq = dep + pnl;
    const y = B.y + 94; ctx.font = F(600, 27, TH); ctx.fillStyle = COL.text; ctx.fillText(cd.caption || "", x, y, w);
    ctx.font = F(600, 28, TH); ctx.fillStyle = COL.textHi; ctx.fillText(cd.equityLabel || `${m.lab("margin")}คงเหลือ`, x, y + 56);
    const callV = cd.call ?? 7000, closeV = cd.close ?? 5000, ec = eq <= closeV + 1e-9 ? COL.down : eq <= callV + 1e-9 ? COL.amber : COL.up;
    ctx.font = F(600, 52, MONO); ctx.fillStyle = ec; ctx.textAlign = "right"; ctx.fillText(L.fmtQ(Math.round(eq)), x + w, y + 54); ctx.textAlign = "left";
    const my = y + 106, mh = 46, fx = (v) => x + (w * L.clamp(v / dep, 0, 1)); ctx.fillStyle = COL.track; C.roundRect(ctx, x, my, w, mh, 12); ctx.fill();
    ctx.fillStyle = ec; C.roundRect(ctx, x, my, Math.max(14, fx(eq) - x), mh, 12); ctx.fill();
    A.meter = { x: x + w / 2, y: my + mh / 2, box: { x: x - 8, y: y + 24, w: w + 16, h: my + mh + 12 - (y + 24) } };
    for (const [v, at, txt, c, row] of [[callV, cd.callAt, cd.callText || "เรียกเงินเพิ่ม", COL.amber, 0], [closeV, cd.closeAt, cd.closeText || m.lab("liq"), COL.down, 1]]) { if (at == null) continue; const k = appear(t, T(m, at), 0.6); if (k <= 0) continue;
      ctx.globalAlpha = a * k; const xx = fx(v); ctx.fillStyle = c; ctx.fillRect(xx - 2.5, my - 12, 5, mh + 24); ctx.font = F(700, 25, TH); const tx = `${txt} ${L.fmtQ(v)}`, tw = ctx.measureText(tx).width;
      const ly = my + mh + 34 + row * 40, lx = L.clamp(xx - tw / 2, x, x + w - tw); ctx.fillText(tx, lx, ly); ctx.fillRect(xx - 1, my + mh + 12, 2, ly - (my + mh + 12) - 14); ctx.globalAlpha = a; }
    let tCall = null; if (pos && cd.callAt != null) for (let tt = pos.open; tt <= Math.min(t, m.TOTAL); tt += m.ts) { const p2 = pos.close != null && tt >= pos.close ? pos.exit : m.lastTick(tt).p; if (dep + m.pnl(pos, p2) <= callV + 1e-6) { tCall = tt; break; } }
    const st = []; if (tCall != null) st.push({ t0: tCall, c: COL.amber, txt: cd.callStatus || "ถูกเรียกให้เติมเงิน (Margin Call)", icon: "warn" }); if (closed) st.push({ t0: pos.close, c: COL.down, txt: `${cd.closeStatus || m.lab("liq")} · ${L.fmtSigned(Math.round(pnl), 0)} ${m.lab("money")}`, icon: "stop" });
    const sy0 = my + mh + 120; st.forEach((s, i) => { const k = appear(t, s.t0, 0.5), fl = flash(t, s.t0), yy = sy0 + i * 70; ctx.globalAlpha = a * k; ctx.fillStyle = C.rgba(s.c, 0.14 + 0.14 * fl); C.roundRect(ctx, x, yy - 30, w, 60, 12); ctx.fill();
      glyph(ctx, s.icon, x + 34, yy, 38, s.c); ctx.font = F(700, 30, TH); ctx.fillStyle = s.c; ctx.fillText(s.txt, x + 72, yy + 1, w - 90); A.row = { x: x + w / 2, y: yy, box: { x, y: yy - 30, w, h: 60 } }; ctx.globalAlpha = a; });
    const kn = cd.noteAt != null ? appear(t, T(m, cd.noteAt), 0.6) : 0; if (kn > 0) { ctx.globalAlpha = a * kn; ctx.font = F(600, 26, TH); ctx.fillStyle = COL.textMid; ctx.textAlign = "center"; ctx.fillText(cd.note || "ตัวเลขสมมติ · ระดับจริงขึ้นกับสินค้าและผู้ให้บริการ", x + w / 2, B.y + B.h - 34, w); ctx.textAlign = "left"; }
  }

  // ---------------- teaching cards ----------------
  // concept: { term, en, def, diagram, termAt, defAt, diagramAt, note }
  function concept(ctx, m, t, cd, B, a, A) {
    const x = B.x + 30, w = B.w - 60; let y = B.y + 96; const kt = appear(t, T(m, cd.termAt ?? cd.at), 0.6);
    ctx.globalAlpha = a * kt; ctx.textBaseline = "middle"; ctx.font = F(700, cd.termPx || 60, TH); ctx.fillStyle = COL.amber; ctx.fillText(cd.term || "", x, y + 30, w);
    const tw = Math.min(w, ctx.measureText(cd.term || "").width); A.term = { x: x + tw / 2, y: y + 30, box: { x: x - 8, y: y - 8, w: tw + 16, h: 76 } };
    if (cd.en) { ctx.font = F(600, 28, MONO); ctx.fillStyle = COL.text; ctx.fillText(cd.en, x + tw + 22 < x + w - 120 ? x + tw + 22 : x, x + tw + 22 < x + w - 120 ? y + 36 : y + 84); if (!(x + tw + 22 < x + w - 120)) y += 40; }
    y += 92; const kd = appear(t, T(m, cd.defAt ?? cd.termAt ?? cd.at), 0.6);
    if (kd > 0) { ctx.globalAlpha = a * kd; ctx.fillStyle = C.rgba(COL.amber, 0.08); ctx.font = F(600, 34, TH); const lines = wrap(ctx, cd.def || "", w - 48), h = lines.length * 48 + 30;
      C.roundRect(ctx, x, y, w, h, 14); ctx.fill(); ctx.fillStyle = COL.amber; ctx.fillRect(x, y, 6, h); textBlock(ctx, cd.def || "", x + 28, y + 15 + 24, w - 48, 34, 48, COL.textHi, 600); A.def = { x: x + w / 2, y: y + h / 2, box: { x, y, w, h } }; y += h + 26; }
    const kg = cd.diagram && cd.diagram !== "none" ? appear(t, T(m, cd.diagramAt ?? cd.defAt ?? cd.at), 0.7) : 0;
    const dh = B.y + B.h - 24 - y - (cd.note ? 50 : 0);
    if (kg > 0 && dh > 120) { ctx.globalAlpha = a * kg; const D = { x, y, w, h: dh }; ctx.fillStyle = COL.panel2; C.roundRect(ctx, D.x, D.y, D.w, D.h, 16); ctx.fill(); ctx.strokeStyle = COL.line; ctx.lineWidth = 2; ctx.stroke();
      diagram(ctx, m, t, cd, D, kg, T(m, cd.diagramAt ?? cd.defAt ?? cd.at)); A.diagram = { x: D.x + D.w / 2, y: D.y + D.h / 2, box: D }; }
    if (cd.note) { ctx.globalAlpha = a * appear(t, T(m, cd.noteAt ?? cd.diagramAt ?? cd.at), 0.6); ctx.font = F(600, 24, TH); ctx.fillStyle = COL.text; ctx.textBaseline = "middle"; ctx.fillText(cd.note, x, B.y + B.h - 34, w); }
    ctx.globalAlpha = a;
  }
  // mini diagrams — drawn with code, labels >= 22 px, values hypothetical
  function diagram(ctx, m, t, cd, D, k, t0) {
    const cx = D.x + D.w / 2, cy = D.y + D.h / 2, s = Math.min(D.w / 760, D.h / 360), lab = (txt, x, y, c = COL.textMid, px = 24, al = "left") => { ctx.font = F(600, Math.max(22, px), TH); ctx.fillStyle = c; ctx.textAlign = al; ctx.textBaseline = "middle"; ctx.fillText(txt, x, y); ctx.textAlign = "left"; };
    const p = (d) => L.easeOut(L.prog(t, t0 + d, 0.6));
    ctx.save(); ctx.lineCap = "round";
    switch (cd.diagram) {
      case "candle": { const bw = 90 * s, x0 = cx - 220 * s, top = D.y + 40, bot = D.y + D.h - 40, yo = L.lerp(top, bot, 0.68), yc = L.lerp(top, bot, 0.3), yh = top, yl = bot;
        for (const [i, up] of [[0, true], [1, false]]) { const xx = x0 + i * 300 * s, c = up ? COL.up : COL.down, o = up ? yo : yc, cl = up ? yc : yo; ctx.globalAlpha = p(i * 0.5);
          ctx.strokeStyle = c; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(xx, yh); ctx.lineTo(xx, yl); ctx.stroke(); ctx.fillStyle = c; ctx.fillRect(xx - bw / 2, Math.min(o, cl), bw, Math.abs(cl - o));
          lab(up ? "ปิด" : "เปิด", xx + bw / 2 + 14, Math.min(o, cl) + 2, c); lab(up ? "เปิด" : "ปิด", xx + bw / 2 + 14, Math.max(o, cl) - 2, c); lab("สูง", xx + 16, yh + 8, COL.text, 22); lab("ต่ำ", xx + 16, yl - 8, COL.text, 22); }
        ctx.globalAlpha = p(1.0); lab("ไส้เทียน = ช่วงที่ราคาเคยไป", cx + 170 * s, cy - 30, COL.textHi, 26, "center"); lab("ตัวเทียน = เปิด → ปิด", cx + 170 * s, cy + 22, COL.textHi, 26, "center"); break; }
      case "longshort": { for (const [i, up] of [[0, true], [1, false]]) { const xx = D.x + D.w * (i ? 0.72 : 0.28), c = up ? COL.up : COL.down; ctx.globalAlpha = p(i * 0.5);
          glyph(ctx, up ? "long" : "short", xx, cy - 20, Math.min(150, D.h * 0.45), c); lab(up ? m.lab("long") : m.lab("short"), xx, D.y + D.h - 40, c, 32, "center"); } break; }
      case "leverage": { const x = D.x + 40, w = D.w - 80, r = cd.ratio || 10; ctx.globalAlpha = p(0); lab(`${m.lab("margin")} 1 ส่วน`, x, D.y + 50, COL.amber, 26); ctx.fillStyle = COL.amber; C.roundRect(ctx, x, D.y + 76, w / r, 40, 8); ctx.fill();
        ctx.globalAlpha = p(0.6); lab(`คุมสถานะ ${r} ส่วน`, x, D.y + 160, COL.blue, 26); ctx.fillStyle = COL.blue; C.roundRect(ctx, x, D.y + 186, w * L.easeOut(L.prog(t, t0 + 0.6, 1.0)), 40, 8); ctx.fill();
        ctx.globalAlpha = p(1.4); lab(`ราคาขยับ 1% → ${m.lab("margin")}ขยับ ${r}%`, cx, D.y + D.h - 40, COL.textHi, 28, "center"); break; }
      case "spread": { const bid = cd.bid || "1.08500", ask = cd.ask || "1.08512", y0 = cy - 20; ctx.globalAlpha = p(0);
        ctx.fillStyle = C.rgba(COL.up, 0.18); const bh2 = 120 * Math.max(1, s); C.roundRect(ctx, D.x + 40, y0 - bh2 / 2, D.w * 0.36, bh2, 14); ctx.fill(); ctx.fillStyle = C.rgba(COL.down, 0.18); C.roundRect(ctx, D.x + D.w - 40 - D.w * 0.36, y0 - bh2 / 2, D.w * 0.36, bh2, 14); ctx.fill();
        lab("ราคาเสนอซื้อ (Bid)", D.x + 40 + D.w * 0.18, y0 - 30, COL.up, 24, "center"); lab("ราคาเสนอขาย (Ask)", D.x + D.w - 40 - D.w * 0.18, y0 - 30, COL.down, 24, "center");
        ctx.font = F(600, Math.round(40 * Math.max(1, s)), MONO); ctx.textAlign = "center"; ctx.fillStyle = COL.textHi; ctx.fillText(bid, D.x + 40 + D.w * 0.18, y0 + 22); ctx.fillText(ask, D.x + D.w - 40 - D.w * 0.18, y0 + 22); ctx.textAlign = "left";
        ctx.globalAlpha = p(0.8); ctx.strokeStyle = COL.amber; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(D.x + 60 + D.w * 0.36, y0); ctx.lineTo(D.x + D.w - 60 - D.w * 0.36, y0); ctx.stroke();
        lab(cd.spreadText || "ส่วนต่าง = สเปรด", cx, D.y + D.h - 40, COL.amber, Math.round(28 * Math.max(1, s)), "center"); break; }
      case "pip": { const a0 = cd.from || "1.08500", b0 = cd.to || "1.08510"; ctx.globalAlpha = p(0); ctx.font = F(600, Math.round(52 * Math.max(1, s)), MONO); ctx.textAlign = "center"; ctx.fillStyle = COL.textHi; ctx.fillText(a0, cx - D.w * 0.24, cy - 30); ctx.fillText(b0, cx + D.w * 0.24, cy - 30); ctx.textAlign = "left";
        ctx.globalAlpha = p(0.5); ctx.strokeStyle = COL.amber; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(cx - 60, cy - 30); ctx.lineTo(cx + 50, cy - 30); ctx.stroke(); C.arrowHead(ctx, cx + 64, cy - 30, 0, 22, COL.amber);
        ctx.globalAlpha = p(1.0); lab(cd.pipText || "ตำแหน่งที่ 4 ขยับ 1 = 1 pip (0.0001)", cx, cy + 70 * Math.max(1, s), COL.amber, Math.round(28 * Math.max(1, s)), "center"); break; }
      case "liquidation": case "stoploss": { const x0 = D.x + 40, x1 = D.x + D.w - 40, yE = D.y + 70, yS = D.y + D.h - 70, liq = cd.diagram === "liquidation", c = liq ? COL.down : COL.amber;
        ctx.globalAlpha = p(0); ctx.setLineDash([12, 8]); ctx.strokeStyle = COL.textMid; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x0, yE); ctx.lineTo(x1, yE); ctx.stroke(); lab("ราคาเข้า", x0 + 6, yE - 24, COL.textMid, 24);
        ctx.strokeStyle = c; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(x0, yS); ctx.lineTo(x1, yS); ctx.stroke(); ctx.setLineDash([]); lab(liq ? m.lab("liq") : "จุดตัดขาดทุน", x0 + 6, yS + 26, c, 24);
        const k2 = L.easeOut(L.prog(t, t0 + 0.4, 2.0)); ctx.strokeStyle = COL.blue; ctx.lineWidth = 5; ctx.beginPath(); for (let i = 0; i <= 60 * k2; i++) { const u = i / 60, xx = L.lerp(x0 + 80, x1 - 60, u), yy = L.lerp(yE, yS, u) + Math.sin(u * 19) * 18 * (1 - u); i ? ctx.lineTo(xx, yy) : ctx.moveTo(xx, yy); } ctx.stroke();
        if (k2 > 0.98) { ctx.fillStyle = c; ctx.beginPath(); ctx.arc(x1 - 60, yS, 12, 0, 7); ctx.fill(); lab(liq ? "ระบบปิดสถานะให้" : "ออกตามแผน", x1 - 80, yS - 34, c, 26, "right"); } break; }
      case "funding": { ctx.globalAlpha = p(0); for (const [i, up] of [[0, true], [1, false]]) { const xx = D.x + D.w * (i ? 0.78 : 0.22), c = up ? COL.up : COL.down; glyph(ctx, up ? "long" : "short", xx, cy - 30, 110, c); lab(up ? m.lab("long") : m.lab("short"), xx, cy + 60, c, 28, "center"); }
        ctx.globalAlpha = p(0.6); const kk = (t - t0) % 2 / 2; ctx.strokeStyle = COL.amber; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(D.x + D.w * 0.35, cy - 30); ctx.lineTo(D.x + D.w * 0.65, cy - 30); ctx.stroke(); C.arrowHead(ctx, D.x + D.w * 0.67, cy - 30, 0, 22, COL.amber); C.arrowHead(ctx, D.x + D.w * 0.33, cy - 30, Math.PI, 22, COL.amber);
        ctx.fillStyle = COL.amber; ctx.beginPath(); ctx.arc(L.lerp(D.x + D.w * 0.36, D.x + D.w * 0.64, kk), cy - 30, 9, 0, 7); ctx.fill();
        lab(cd.fundingText || "จ่ายกันเป็นรอบ ๆ ระหว่างสองฝั่ง", cx, D.y + D.h - 40, COL.textHi, 26, "center"); break; }
    }
    ctx.restore();
  }
  // example: { lines: [{at, label, value, color}], result: {at, label, value, color}, note }
  function example(ctx, m, t, cd, B, a, A) {
    const x = B.x + 30, w = B.w - 60, lines = cd.lines || [], rh = Math.min(84, (B.h - 96 - 170) / Math.max(1, lines.length)); let y = B.y + 92;
    lines.forEach((ln, i) => { const t0 = T(m, ln.at), k = appear(t, t0); if (k <= 0) return; const fl = flash(t, t0), cy = y + i * rh + rh / 2; ctx.globalAlpha = a * k;
      if (fl > 0) { ctx.fillStyle = C.rgba(COL.amber, 0.14 * fl); C.roundRect(ctx, x - 8, cy - rh / 2 + 4, w + 16, rh - 8, 10); ctx.fill(); }
      ctx.textBaseline = "middle"; ctx.font = F(600, 30, TH); ctx.fillStyle = COL.text; ctx.fillText(ln.label || "", x, cy, w * 0.55); ctx.font = F(600, 36, /[ก-๙]/.test(ln.value || "") ? TH : MONO); ctx.fillStyle = colOf(ln.color, COL.textHi); ctx.textAlign = "right"; ctx.fillText(ln.value || "", x + w, cy, w * 0.5); ctx.textAlign = "left";
      ctx.fillStyle = COL.line; ctx.fillRect(x, cy + rh / 2 - 1, w, 1); A.row = { x: x + w / 2, y: cy, box: { x: x - 8, y: cy - rh / 2 + 4, w: w + 16, h: rh - 8 } }; });
    const R = cd.result; if (R) { const t0 = T(m, R.at), k = appear(t, t0, 0.5); if (k > 0) { const ry = y + lines.length * rh + 26, c = colOf(R.color, COL.amber), h = 128; ctx.globalAlpha = a * k;
        ctx.fillStyle = C.rgba(c, 0.14 + 0.12 * flash(t, t0)); C.roundRect(ctx, x, ry, w, h, 16); ctx.fill(); ctx.strokeStyle = c; ctx.lineWidth = 3.5; ctx.stroke();
        ctx.textBaseline = "middle"; ctx.font = F(700, 32, TH); ctx.fillStyle = COL.textHi; ctx.fillText(R.label || "ผลลัพธ์", x + 26, ry + h / 2, w * 0.45); ctx.font = F(700, 56, /[ก-๙]/.test(R.value || "") ? TH : MONO); ctx.fillStyle = c; ctx.textAlign = "right"; ctx.fillText(R.value || "", x + w - 26, ry + h / 2 + 2, w * 0.55); ctx.textAlign = "left";
        A.result = { x: x + w / 2, y: ry + h / 2, box: { x, y: ry, w, h } }; A.pnl = A.pnl || A.result; } }
    if (cd.note) { ctx.globalAlpha = a; ctx.font = F(600, 24, TH); ctx.fillStyle = COL.text; ctx.textBaseline = "middle"; ctx.fillText(cd.note, x, B.y + B.h - 32, w); }
  }
  // quiz: { q, options: [..2-4], answer, askAt, thinkAt, revealAt, explain, explainAt }
  function quiz(ctx, m, t, cd, B, a, A) {
    const x = B.x + 30, w = B.w - 60, tq = T(m, cd.askAt ?? cd.at), tr = T(m, cd.revealAt), tk = T(m, cd.thinkAt ?? cd.askAt), opts = cd.options || [];
    ctx.font = F(700, 42, TH); const qLines = wrap(ctx, cd.q || "", w).length, ohN = Math.min(140, (B.h - 120 - qLines * 58 - (cd.explain ? 170 : 30)) / Math.max(1, opts.length) - 16), blockH = qLines * 58 + 34 + opts.length * (ohN + 16) + (cd.explain ? 170 : 0);
    let y = B.y + 80 + Math.max(0, (B.h - 80 - blockH) * 0.35); ctx.globalAlpha = a * appear(t, tq); const qh = textBlock(ctx, cd.q || "", x, y + 29, w, 42, 58, COL.textHi, 700); A["quiz.q"] = { x: x + w / 2, y: y + qh / 2, box: { x: x - 8, y: y - 4, w: w + 16, h: qh + 8 } }; y += qh + 26;
    const revealed = t >= tr, kr = appear(t, tr, 0.5), oh = ohN;
    opts.forEach((o, i) => { const t0 = tq + 0.35 + i * (cd.stagger ?? 0.3), k = appear(t, t0, 0.45); if (k <= 0) return; const oy = y + i * (oh + 14), right = i === cd.answer;
      const c = revealed ? (right ? COL.up : COL.down) : COL.blue, dim = revealed && !right ? L.lerp(1, 0.45, kr) : 1; ctx.globalAlpha = a * k * dim;
      ctx.fillStyle = revealed && right ? C.rgba(COL.up, 0.12 + 0.16 * kr) : COL.panel2; C.roundRect(ctx, x + (1 - k) * 30, oy, w, oh, 14); ctx.fill(); ctx.strokeStyle = revealed ? C.rgba(c, 0.5 + 0.5 * kr) : COL.border; ctx.lineWidth = revealed && right ? 4 : 2; ctx.stroke();
      const bx = x + 20 + oh * 0.36; ctx.fillStyle = c; ctx.beginPath(); ctx.arc(bx, oy + oh / 2, oh * 0.32, 0, 7); ctx.fill();
      if (revealed && kr > 0.4) glyph(ctx, right ? "check" : "cross", bx, oy + oh / 2, oh * 0.4, COL.ink); else { ctx.font = F(700, Math.round(oh * 0.36), MONO); ctx.fillStyle = COL.ink; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText("ABCD"[i], bx, oy + oh / 2 + 1); ctx.textAlign = "left"; }
      ctx.font = F(700, Math.min(40, oh * 0.36), TH); ctx.fillStyle = COL.textHi; ctx.textBaseline = "middle"; ctx.fillText(o, bx + oh * 0.5, oy + oh / 2 + 1, w - (bx - x) - oh * 0.6);
      A["option." + i] = { x: x + w / 2, y: oy + oh / 2, box: { x, y: oy, w, h: oh } }; if (right && revealed) A["quiz.answer"] = A["option." + i]; });
    ctx.globalAlpha = a;
    // think-time ring between thinkAt and revealAt
    if (!revealed && t >= tk && isFinite(tr)) { const k = L.clamp((t - tk) / Math.max(0.5, tr - tk)), rx = x + w - 54, ry = B.y + 40, sec = Math.max(0, Math.ceil(tr - t));
      ctx.globalAlpha = a * appear(t, tk, 0.4); ctx.strokeStyle = COL.track; ctx.lineWidth = 9; ctx.beginPath(); ctx.arc(rx, ry, 30, 0, 7); ctx.stroke(); ctx.strokeStyle = COL.amber; ctx.beginPath(); ctx.arc(rx, ry, 30, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (1 - k)); ctx.stroke();
      ctx.font = F(700, 30, MONO); ctx.fillStyle = COL.amber; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText(String(sec), rx, ry + 1); ctx.textAlign = "right"; ctx.font = F(700, 26, TH); ctx.fillText("คิดก่อนนะ", rx - 46, ry + 1); ctx.textAlign = "left"; A.timer = { x: rx, y: ry, box: { x: rx - 36, y: ry - 36, w: 72, h: 72 } }; }
    if (cd.explain && revealed) { const ke = appear(t, T(m, cd.explainAt ?? cd.revealAt) + 0.3, 0.6); if (ke > 0) { const ey = y + opts.length * (oh + 14) + 8; ctx.font = F(600, 29, TH); const eh = Math.min(B.y + B.h - 20 - ey, wrap(ctx, cd.explain, w - 100).length * 40 + 44); ctx.globalAlpha = a * ke;
        ctx.fillStyle = C.rgba(COL.amber, 0.1); C.roundRect(ctx, x, ey, w, eh, 14); ctx.fill(); ctx.fillStyle = COL.amber; ctx.fillRect(x, ey, 6, eh); glyph(ctx, "bulb", x + 42, ey + 42, 44, COL.amber);
        textBlock(ctx, cd.explain, x + 80, ey + 40, w - 100, 29, 40, COL.textHi, 600); A["quiz.explain"] = { x: x + w / 2, y: ey + eh / 2, box: { x, y: ey, w, h: eh } }; } }
    ctx.globalAlpha = a;
  }
  // glossary: { terms: [{ at, term, en, def, color }] } — chips in a 2-column grid (1 column when cols: 1)
  function glossary(ctx, m, t, cd, B, a, A) {
    const items = cd.terms || [], cols = cd.cols || (items.length > 4 ? 2 : 1), gap = 18, x0 = B.x + 24, w = (B.w - 48 - gap * (cols - 1)) / cols, rowsN = Math.ceil(items.length / cols), h = Math.min(300, (B.h - 100 - gap * (rowsN - 1)) / Math.max(1, rowsN)), big = h > 230;
    let newest = null;
    items.forEach((it, i) => { const t0 = T(m, it.at), k = appear(t, t0, 0.5); if (k <= 0) return; const cx = x0 + (i % cols) * (w + gap), cy = B.y + 88 + Math.floor(i / cols) * (h + gap), c = colOf(it.color, [COL.amber, COL.blue, COL.up, COL.violet, COL.cyan, COL.pink][i % 6]);
      ctx.globalAlpha = a * k; const yy = cy + (1 - k) * 20; ctx.fillStyle = C.rgba(c, 0.1 + 0.12 * flash(t, t0)); C.roundRect(ctx, cx, yy, w, h, 16); ctx.fill(); ctx.strokeStyle = c; ctx.lineWidth = 3; ctx.stroke(); ctx.fillStyle = c; ctx.fillRect(cx, yy + 14, 6, h - 28);
      ctx.textBaseline = "middle"; ctx.font = F(700, big ? 44 : 34, TH); ctx.fillStyle = c; ctx.fillText(it.term, cx + 24, yy + (big ? 52 : 38), w - 40); if (it.en) { const tw = ctx.measureText(it.term).width; ctx.font = F(600, 22, MONO); ctx.fillStyle = COL.text; if (big) ctx.fillText(it.en, cx + 24, yy + 98); else if (tw + 40 + ctx.measureText(it.en).width < w - 30) ctx.fillText(it.en, cx + 24 + tw + 14, yy + 42); }
      if (it.def && h > 90) textBlock(ctx, it.def, cx + 24, yy + (big ? 150 : 86), w - 44, big ? 30 : 26, big ? 40 : 34, COL.textMid, 600);
      const an = { x: cx + w / 2, y: yy + h / 2, box: { x: cx, y: yy, w, h } }; A["term." + (it.id || i)] = an; if (!newest || t0 >= newest.t0) newest = { t0, an }; });
    if (newest) { A.row = newest.an; A.term = A.term || newest.an; }
  }
  // warning: { level: "caution" | "risk", head, text, icon, items: [{at, head}] }
  function warning(ctx, m, t, cd, B, a, A) {
    const c = cd.level === "caution" ? COL.amber : COL.down, x = B.x + 26, w = B.w - 52, y = B.y + 90, k = appear(t, T(m, cd.headAt ?? cd.at), 0.6);
    ctx.globalAlpha = a * k; ctx.fillStyle = C.rgba(c, 0.12); C.roundRect(ctx, x, y, w, 170, 18); ctx.fill(); ctx.strokeStyle = c; ctx.lineWidth = 4; ctx.stroke();
    ctx.save(); C.roundRect(ctx, x, y, w, 24, 12); ctx.clip(); for (let i = -2; i < w / 34 + 2; i++) { ctx.fillStyle = i % 2 ? c : C.rgba(c, 0.3); ctx.beginPath(); ctx.moveTo(x + i * 34, y + 24); ctx.lineTo(x + i * 34 + 17, y); ctx.lineTo(x + i * 34 + 34, y); ctx.lineTo(x + i * 34 + 17, y + 24); ctx.fill(); } ctx.restore();
    glyph(ctx, cd.icon || "warn", x + 70, y + 100, 80, c); ctx.textBaseline = "middle"; ctx.font = F(700, 40, TH); ctx.fillStyle = c; ctx.fillText(cd.head || "ระวัง", x + 130, y + 80, w - 150);
    if (cd.text) { ctx.font = F(600, 28, TH); ctx.fillStyle = COL.textHi; ctx.fillText(cd.text, x + 130, y + 128, w - 150); }
    A.warning = { x: x + w / 2, y: y + 85, box: { x, y, w, h: 170 } };
    ctx.globalAlpha = a; if (cd.items && cd.items.length) rows(ctx, m, t, { rows: cd.items.map((it) => ({ icon: "warn", color: cd.level === "caution" ? "amber" : "down", ...it })), inline: true, rowH: 88, headPx: 32, textPx: 27 }, { x: B.x, y: y + 120, w: B.w, h: B.y + B.h - (y + 120) }, a, A);
  }
  // risk: disclaimer card — defaults are the house line; the creator can add rows
  function risk(ctx, m, t, cd, B, a, A) {
    const items = cd.items || [{ icon: "edu", head: "เพื่อการศึกษาเท่านั้น", text: "ไม่ใช่คำแนะนำการลงทุน", color: "amber" }, { icon: "chart", head: m.dataSource ? `ข้อมูล: ${m.dataSource}` : "ตัวเลขในคลิปเป็นข้อมูลจำลอง", color: "blue" },
      { icon: "warn", head: "ราคาขึ้นลงได้ อาจขาดทุน", text: "ศึกษาข้อมูลทางการก่อนตัดสินใจ", color: "down" }];
    rows(ctx, m, t, { rows: items.map((it, i) => ({ at: it.at ?? (cd.at != null ? `${cd.at}` : 0), ...it, at: it.at ?? cd.at ?? 0 })), rowH: cd.rowH || 132 }, B, a, A);
  }
  // pause for thought: { q, secs, at }
  function pause(ctx, m, t, cd, B, a, A) {
    const t0 = T(m, cd.at ?? cd.askAt), secs = cd.secs || 3, k = appear(t, t0, 0.6), cx = B.x + B.w / 2, cy = B.y + B.h * 0.36, r = Math.min(110, B.h * 0.18), p = L.clamp((t - t0 - 0.5) / secs);
    ctx.globalAlpha = a * k; ctx.strokeStyle = COL.track; ctx.lineWidth = 14; ctx.beginPath(); ctx.arc(cx, cy, r, 0, 7); ctx.stroke(); ctx.strokeStyle = COL.amber; ctx.beginPath(); ctx.arc(cx, cy, r, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (1 - p)); ctx.stroke();
    glyph(ctx, "pause", cx, cy, r * 0.9, COL.amber); ctx.font = F(700, 38, TH); ctx.fillStyle = COL.amber; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText(cd.head || "หยุดคิดสักนิด", cx, cy + r + 56);
    textBlock(ctx, cd.q || "", cx, cy + r + 124, B.w - 100, 34, 46, COL.textHi, 600, "center"); A.pause = { x: cx, y: cy, box: { x: cx - r - 10, y: cy - r - 10, w: 2 * r + 20, h: 2 * r + 20 } };
  }
  // image card: { src, alt, fit, kb, caption, marks }
  function image(ctx, m, t, cd, B, a, A) {
    const box = { x: B.x + 18, y: B.y + 82, w: B.w - 36, h: B.h - 100 }, t0 = T(m, cd.at ?? 0); ctx.globalAlpha = a;
    const Lt = I.paint(ctx, cd.src, box, { fit: cd.fit || "cover", kb: cd.kb || { from: [1, 0.5, 0.5], to: [1.07, 0.5, 0.5] }, t0: isFinite(t0) ? t0 : 0, dur: cd.dur ?? 7 }, t);
    I.marks(ctx, m, t, Lt, cd.marks, box, A, "mark"); I.caption(ctx, cd.caption, box); A.image = { x: box.x + box.w / 2, y: box.y + box.h / 2, box };
  }
  // news card: { headline, date, src, body, source } — a generic news layout (no outlet name / logo); "ตัวอย่างข่าวสมมติ" unless source
  function news(ctx, m, t, cd, B, a, A) {
    const x = B.x + 24, w = B.w - 48, y = B.y + 84, h = B.h - 104; ctx.globalAlpha = a; ctx.fillStyle = COL.paper; C.roundRect(ctx, x, y, w, h, 16); ctx.fill();
    ctx.fillStyle = COL.paperInk; ctx.fillRect(x, y + 70, w, 3); ctx.font = F(700, 30, TH); ctx.fillStyle = COL.paperInk; ctx.textBaseline = "middle"; ctx.fillText(cd.masthead || "ข่าวการเงิน", x + 24, y + 38);
    ctx.font = F(600, 22, TH); ctx.fillStyle = COL.down; ctx.textAlign = "right"; ctx.fillText(cd.source ? `ที่มา: ${cd.source}` : "ตัวอย่างข่าวสมมติ", x + w - 24, y + 38); ctx.textAlign = "left";
    const kh = appear(t, T(m, cd.headAt ?? cd.at ?? 0), 0.6); ctx.globalAlpha = a * kh; const hh = textBlock(ctx, cd.headline || "", x + 24, y + 116, w - 48, 42, 56, COL.paperInk, 700);
    if (cd.date) { ctx.font = F(600, 24, TH); ctx.fillStyle = COL.paperLow; ctx.fillText(cd.date, x + 24, y + 104 + hh + 12); }
    const iy = y + 104 + hh + 44, ih = Math.max(0, Math.min(h * 0.5, y + h - iy - (cd.body ? 120 : 24)));
    if (cd.src && ih > 60) { const box = { x: x + 24, y: iy, w: w - 48, h: ih }; const Lt = I.paint(ctx, cd.src, box, { fit: "cover", kb: cd.kb, t0: T(m, cd.at ?? 0), dur: 7, bg: COL.panel2 }, t); I.marks(ctx, m, t, Lt, cd.marks, box, A, "mark"); A.image = { x: box.x + box.w / 2, y: box.y + box.h / 2, box }; }
    if (cd.body) { ctx.globalAlpha = a * appear(t, T(m, cd.bodyAt ?? cd.headAt ?? cd.at ?? 0), 0.6); textBlock(ctx, cd.body, x + 24, iy + ih + 40, w - 48, 28, 38, COL.paperMid, 600); }
    A.news = { x: x + w / 2, y: y + h / 2, box: { x, y, w, h } }; A.headline = { x: x + w / 2, y: y + 116, box: { x: x + 16, y: y + 84, w: w - 32, h: hh + 16 } };
  }
  // before / after wipe: { before, after, labelBefore, labelAfter, wipeAt, wipeDur }
  function wipe(ctx, m, t, cd, B, a, A) {
    const box = { x: B.x + 18, y: B.y + 82, w: B.w - 36, h: B.h - 100 }, k = L.ease(L.prog(t, T(m, cd.wipeAt), cd.wipeDur ?? 1.6)), xs = box.x + box.w * (1 - k);
    ctx.globalAlpha = a; I.paint(ctx, cd.before, box, { fit: cd.fit || "cover" }, t);
    ctx.save(); ctx.beginPath(); ctx.rect(xs, box.y, box.x + box.w - xs, box.h); ctx.clip(); I.paint(ctx, cd.after, box, { fit: cd.fit || "cover" }, t); ctx.restore();
    if (k > 0 && k < 1) { ctx.fillStyle = COL.amber; ctx.fillRect(xs - 3, box.y, 6, box.h); }
    C.tag(ctx, box.x + 16, box.y + 30, cd.labelBefore || "ก่อน", COL.card, COL.textHi, 26, TH); if (k > 0.3) { ctx.globalAlpha = a * L.prog(k, 0.3, 0.3); ctx.font = F(600, 26, TH); const tw = ctx.measureText(cd.labelAfter || "หลัง").width + 16; C.tag(ctx, box.x + box.w - tw - 16, box.y + 30, cd.labelAfter || "หลัง", COL.amber, COL.ink, 26, TH); }
    ctx.globalAlpha = a; I.caption(ctx, cd.caption, box); A.image = { x: box.x + box.w / 2, y: box.y + box.h / 2, box }; A.wipe = { x: xs, y: box.y + box.h / 2, box: { x: xs - 40, y: box.y, w: 80, h: box.h } };
  }

  const PAINT = { ticket, contract, rows, position, compare, leverage, margin, concept, example, quiz, glossary, warning, checklist, recap, risk, pause, image, news, wipe };
  function draw(ctx, m, t, [xa, xb], top, bot, A, vis = 1) {
    const B = { x: xa, y: top, w: xb - xa, h: bot - top };
    for (const c of cardsAt(m, t)) { const cd = (m.SC.lessons || {})[c.id]; if (!cd) continue; const a = vis * c.a; if (a <= 0.01) continue;
      ctx.save(); ctx.beginPath(); ctx.rect(B.x, B.y, B.w, B.h); ctx.clip(); ctx.globalAlpha = a; if (cd.title !== false) title(ctx, B.x, B.y, B.w, cd.title || "", a); ctx.globalAlpha = a;
      const sub = {}; PAINT[cd.type](ctx, m, t, cd, B, a, sub); ctx.restore();
      if (c.a > 0.5) Object.assign(A, sub); }
    A.lesson = { x: B.x + B.w / 2, y: B.y + B.h / 2, box: { x: B.x + 4, y: B.y + 4, w: B.w - 8, h: B.h - 8 } };
  }

  G.TXS = { draw, CARD_TYPES, ICONS, DIAGRAMS, glyph, wrap };
})(typeof window !== "undefined" ? window : globalThis);
// genhaha:9a081f76eea2
