// tu-book.js — the panel under the chart: order-book ladder (asks red above, big last price, bids green below, depth bars, flickering
// sizes, our resting order marked, market / stop-walk through the levels), trades tape (scrolling coloured prints, ours highlighted)
// and the PLAN CARD (entry / stop-loss / take-profit / R:R / size rows that fill in from scene.plan) + live P/L / results.
// In layout "recap" the whole panel becomes the checklist (scene.checklist). Numbers >= 22 px, labels >= 20 px (readable on a phone).
// window.TXB. Pure in (model, t, geometry, state). draw() returns anchors {name: {x, y}} the mascot can point at.
(function (G) {
  const L = G.TXL, C = G.TXC, COL = C.COL, F = C.F, MONO = C.MONO, TH = C.TH;

  const marketClock = (m, t) => { const s0 = (m.SC.market.clockStart ?? 14 * 60) * 60, secs = Math.floor(s0 + (t * (m.SC.market.candleMinutes ?? 5) * 60) / m.cs);
    const hh = Math.floor(secs / 3600) % 24, mm = Math.floor(secs / 60) % 60, ss = secs % 60; return [hh, mm, ss].map((x) => String(x).padStart(2, "0")).join(":"); };

  // size resting at a price level: seeded base, re-rolled in some 0.2 s buckets (flicker), with a flash when it just changed
  function levelSize(m, price, t, depth) {
    const id = Math.round(price / m.tick), seed = m.SC.market.seed || 1, b = Math.floor(t * 5);
    let mult = 0.6 + 0.8 * L.hash(id, seed, 4), flash = 0;
    for (let j = 0; j < 10; j++) if (L.hash(id, b - j, 3 + seed) < 0.3) { mult = 0.45 + 1.1 * L.hash(id, b - j, 4); if (j === 0) flash = 1 - (t * 5 - b); break; }
    const lot = m.M.lot || 100; return { q: Math.max(1, Math.round(((300 + 2400 * L.hash(id, seed, 9)) * (1 + 0.12 * depth) * mult) / 100)) * lot, flash };
  }

  function header(ctx, x, y, w, title, active = true) {
    ctx.font = F(700, 23, TH); ctx.textBaseline = "middle"; ctx.fillStyle = active ? COL.textHi : COL.text; ctx.fillText(title, x + 14, y + 21);
    if (active) { const tw = ctx.measureText(title).width; ctx.fillStyle = COL.amber; ctx.fillRect(x + 14, y + 38, tw, 3); }
    ctx.fillStyle = COL.line; ctx.fillRect(x, y + 42, w, 1);
  }
  const COLS = (x0, x1) => ({ book: [x0, x0 + 338], tape: [x0 + 344, x0 + 584], plan: [x0 + 590, x1] });

  // columns re-flow from the panel visibilities (scene.js "panels" events): widths ∝ natural width × visibility; hidden = width 0
  function draw(ctx, m, t, Gm, st) {
    const top = Gm.bookTop, bot = Gm.bookBot, x0 = Gm.x0, x1 = Gm.x1, A = {}, P = st.panels || { book: 1, tape: 1, plan: 1, pnl: 1, recap: 0 };
    ctx.save(); ctx.fillStyle = COL.panel; ctx.fillRect(x0, top, x1 - x0, bot - top);
    const rk = P.recap || 0;
    if (rk < 1) {
      const cols = [["book", 338 * P.book], ["depth", 400 * (P.depth || 0)], ["tape", 240 * P.tape], ["plan", 326 * P.plan]].filter(([, w]) => w > 0.5), sum = cols.reduce((s, [, w]) => s + w, 0), gap = 6;
      let x = x0; const span = x1 - x0 - gap * Math.max(0, cols.length - 1);
      for (const [name, w] of cols) { const cw = (span * w) / sum, xa = x, xb = x + cw, vis = P[name]; x = xb + gap; if (cw < 24) continue;
        ctx.save(); ctx.beginPath(); ctx.rect(xa, top, cw, bot - top); ctx.clip(); ctx.globalAlpha = (1 - rk) * L.clamp(vis * 1.4 - 0.2);
        if (name === "book") { header(ctx, xa, top, cw, "สมุดคำสั่ง"); drawLadder(ctx, m, t, Gm, st, [xa, xb], top + 44, bot, A); }
        if (name === "tape") { header(ctx, xa, top, cw, "รายการซื้อขาย"); drawTape(ctx, m, t, st, [xa, xb], top + 44, bot, A); }
        if (name === "depth") { header(ctx, xa, top, cw, "กราฟความลึก (Depth)"); drawDepth(ctx, m, t, [xa, xb], top + 44, bot, A); }
        if (name === "plan") drawPlan(ctx, m, t, st, [xa, xb], top, bot, A, P);
        ctx.restore();
        if (xb < x1 - 4) { ctx.fillStyle = COL.bg; ctx.fillRect(xb, top, gap, bot - top); } }
    }
    if (rk > 0) drawChecklist(ctx, m, t, st, [x0, x1], top, bot, rk, A);
    if ((P.lesson || 0) > 0.01 && G.TXS) G.TXS.draw(ctx, m, t, [x0, x1], top, bot, A, L.clamp(P.lesson * 1.3 - 0.3));
    ctx.restore();
    if (P.book > 0.5 && A.book) A.tape = { x: x0 + 464, y: (top + bot) / 2 };
    return A;
  }

  function drawLadder(ctx, m, t, Gm, st, [xa, xb], top, bot, A) {
    const k = st.bookK, nSide = Math.round(L.lerp(4, 6, k)), colH = 30, midH = Math.round(L.lerp(48, 58, k));
    const rowH = (bot - top - colH - midH - 6) / (2 * nSide), fs = Math.min(Math.round(L.lerp(23, 25, k)), Math.floor(rowH - 2));
    ctx.font = F(600, 20, TH); ctx.fillStyle = COL.text; ctx.textBaseline = "middle"; ctx.fillText("ราคา", xa + 14, top + colH / 2); ctx.textAlign = "right"; ctx.fillText(`ปริมาณ (${m.lab("qty")})`, xb - 14, top + colH / 2); ctx.textAlign = "left";
    const lt = m.lastTick(t), mk = m.markets.find((e) => t >= e.t - 1.8 && t <= e.end + 1.6);
    const center = mk ? (mk.side === "sell" ? +mk.levels[0][0].toFixed(m.dec) : +(mk.levels[0][0] - m.tick).toFixed(m.dec)) : lt.p;
    const pend = m.orderList.filter((o) => o.kind === "limit" && t >= o.placed && (o.filled == null || t < o.filled) && (o.cancelled == null || t < o.cancelled));
    const rowsTop = top + colH, midY = rowsTop + nSide * rowH;
    const asks = [], bids = [];
    for (let i = 1; i <= nSide; i++) asks.push({ p: +(center + i * m.tick).toFixed(m.dec), d: i });
    for (let i = 0; i < nSide; i++) bids.push({ p: +(center - i * m.tick).toFixed(m.dec), d: i + 1 });
    const fillOf = (p) => mk && mk.fills.find((f) => Math.abs(f.p - p) < 1e-6);
    for (const r of [...asks, ...bids]) { const s = levelSize(m, r.p, t, r.d); r.q = s.q; r.flash = s.flash;
      const f = fillOf(r.p); if (f) { const used = t < f.t ? 0 : t < f.t1 ? f.q * L.ease((t - f.t) / (f.t1 - f.t)) : f.q; r.q = Math.max(0, Math.round((f.avail - used) / 100) * 100); r.walk = t >= f.t && t < f.t1 + 0.15; r.gone = t >= f.t1 && f.q >= f.avail; r.flash = 0; }
      const mine = pend.find((o) => Math.abs(o.target - r.p) < 1e-6); if (mine) { r.q += mine.qty; r.mine = mine; } }
    const maxQ = Math.max(...asks.map((r) => r.q), ...bids.map((r) => r.q), 1);
    const hl = st.highlight; // { on: "bestAsk" | "bestBid", k }
    const row = (r, y, side, best) => { const col = side === "a" ? COL.down : COL.up, cy = y + rowH / 2;
      const bw = ((xb - xa - 20) * r.q) / maxQ; ctx.fillStyle = C.rgba(col, 0.13 + 0.12 * r.flash); ctx.fillRect(xb - 6 - bw, y + 1, bw, rowH - 2);
      if (r.walk) { ctx.fillStyle = C.rgba(COL.amber, 0.28); ctx.fillRect(xa + 4, y, xb - xa - 8, rowH); ctx.strokeStyle = COL.amber; ctx.lineWidth = 2; ctx.strokeRect(xa + 4, y + 1, xb - xa - 8, rowH - 2); }
      if (r.mine) { ctx.fillStyle = C.rgba(COL.amber, 0.2); ctx.fillRect(xa + 4, y, xb - xa - 8, rowH); ctx.fillStyle = COL.amber; ctx.fillRect(xa + 4, y, 5, rowH); }
      if (best && hl && hl.k > 0 && hl.on === (side === "a" ? "bestAsk" : "bestBid")) { ctx.globalAlpha = hl.k; ctx.strokeStyle = COL.amber; ctx.lineWidth = 3; C.roundRect(ctx, xa + 3, y + 1, xb - xa - 6, rowH - 2, 5); ctx.stroke(); ctx.globalAlpha = 1; }
      ctx.globalAlpha = r.gone ? 0.35 : 1; ctx.font = F(500, fs, MONO); ctx.fillStyle = col; ctx.fillText(L.fmtP(r.p, m.dec), xa + 16, cy + 1);
      ctx.textAlign = "right"; ctx.fillStyle = r.flash > 0.4 ? COL.amber : COL.textHi; ctx.fillText(m.fq(r.q), xb - 14, cy + 1); ctx.textAlign = "left";
      if (r.gone) { ctx.strokeStyle = COL.textHi; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(xa + 12, cy); ctx.lineTo(xb - 12, cy); ctx.stroke(); }
      if (r.mine) { ctx.font = F(700, 21, TH); ctx.fillStyle = COL.amber; ctx.fillText("ของเรา", xa + 16 + ctx.measureText(L.fmtP(r.p, m.dec)).width + 30, cy + 1); }
      ctx.globalAlpha = 1; };
    ctx.save(); ctx.beginPath(); ctx.rect(xa, rowsTop, xb - xa, bot - rowsTop); ctx.clip();
    asks.forEach((r, i) => row(r, midY - (i + 1) * rowH, "a", i === 0));
    bids.forEach((r, i) => row(r, midY + midH + i * rowH, "b", i === 0));
    const rb = (y) => ({ x: xa + 3, y, w: xb - xa - 6, h: rowH });
    A["book.ask"] = { x: xa + 120, y: midY - rowH / 2, box: rb(midY - rowH) }; A["book.bid"] = { x: xa + 120, y: midY + midH + rowH / 2, box: rb(midY + midH) }; A.book = { x: xa + 170, y: midY + midH / 2, box: { x: xa + 3, y: midY, w: xb - xa - 6, h: midH } };
    const mineRow = [...asks, ...bids].find((r) => r.mine); if (mineRow) { const i = bids.indexOf(mineRow); if (i >= 0) A["book.mine"] = { x: xa + 150, y: midY + midH + i * rowH + rowH / 2, box: rb(midY + midH + i * rowH) }; }
    // mid: last price, arrow, spread
    const upTick = lt.p >= lt.prev, col = lt.p > lt.prev ? COL.up : lt.p < lt.prev ? COL.down : (m.candle(m.formingIndex(t), t).c >= m.candle(m.formingIndex(t), t).o ? COL.up : COL.down);
    ctx.fillStyle = COL.panel2; ctx.fillRect(xa, midY, xb - xa, midH); const my = midY + midH / 2;
    ctx.font = F(600, Math.round(L.lerp(32, 38, k)), MONO); ctx.fillStyle = col; ctx.textBaseline = "middle"; const txt = L.fmtP(lt.p, m.dec); ctx.fillText(txt, xa + 14, my + 1);
    const tw = ctx.measureText(txt).width; ctx.beginPath(); const ax = xa + 26 + tw, s = 10; if (upTick) { ctx.moveTo(ax, my + s * 0.7); ctx.lineTo(ax + s, my + s * 0.7); ctx.lineTo(ax + s / 2, my - s * 0.7); } else { ctx.moveTo(ax, my - s * 0.7); ctx.lineTo(ax + s, my - s * 0.7); ctx.lineTo(ax + s / 2, my + s * 0.7); } ctx.closePath(); ctx.fill();
    ctx.font = F(600, 20, TH); ctx.fillStyle = COL.text; ctx.textAlign = "right"; ctx.fillText(`${m.lab("spread") || "สเปรด"} ${L.fmtP(m.M.spread ?? m.tick, m.dec)}`, xb - 14, my + 1); ctx.textAlign = "left";
    ctx.restore();
    // our resting order outside the visible ladder: pinned row at the bottom
    for (const o of pend) { if ([...asks, ...bids].some((r) => r.mine === o)) continue; const y = bot - 34; ctx.fillStyle = COL.card; ctx.fillRect(xa + 4, y - 6, xb - xa - 8, 38);
      ctx.fillStyle = COL.amber; ctx.fillRect(xa + 4, y - 6, 5, 38); ctx.font = F(600, 21, TH); ctx.textBaseline = "middle"; ctx.fillText(`ต่ำลงไป ${L.fmtP(o.target, m.dec)} · ของเรา`, xa + 18, y + 13); A["book.mine"] = { x: xa + 150, y: y + 13 }; }
  }

  // depth chart: cumulative size resting on each side around the last price (same seeded sizes as the ladder; simulated)
  function drawDepth(ctx, m, t, [xa, xb], top, bot, A) {
    const n = 14, lt = m.lastTick(t).p, bids = [], asks = []; let cb = 0, ca = 0;
    for (let i = 0; i < n; i++) { cb += levelSize(m, +(lt - i * m.tick).toFixed(m.dec), t, i + 1).q; bids.push([lt - i * m.tick, cb]); ca += levelSize(m, +(lt + (i + 1) * m.tick).toFixed(m.dec), t, i + 1).q; asks.push([lt + (i + 1) * m.tick, ca]); }
    const maxQ = Math.max(cb, ca) * 1.08, x0 = xa + 14, x1 = xb - 14, y0 = top + 14, y1 = bot - 44, lo = bids[n - 1][0], hi = asks[n - 1][0];
    const X = (p) => L.lerp(x0, x1, (p - lo) / (hi - lo)), Y = (q) => y1 - (q / maxQ) * (y1 - y0);
    const side = (pts, col) => { ctx.beginPath(); ctx.moveTo(X(pts[0][0]), y1); for (const [p, q] of pts) { ctx.lineTo(X(p), Y(q)); } ctx.lineTo(X(pts[pts.length - 1][0]), y1); ctx.closePath(); ctx.fillStyle = C.rgba(col, 0.22); ctx.fill();
      ctx.beginPath(); pts.forEach(([p, q], i) => (i ? ctx.lineTo(X(p), Y(q)) : ctx.moveTo(X(p), Y(q)))); ctx.strokeStyle = col; ctx.lineWidth = 3; ctx.stroke(); };
    side(bids, COL.up); side(asks, COL.down);
    const xm = X(lt + m.tick / 2); ctx.strokeStyle = C.rgba(COL.textMid, 0.6); ctx.setLineDash([5, 5]); ctx.beginPath(); ctx.moveTo(xm, y0); ctx.lineTo(xm, y1); ctx.stroke(); ctx.setLineDash([]);
    ctx.textBaseline = "middle"; ctx.font = F(600, 22, MONO); ctx.fillStyle = COL.text; ctx.fillText(L.fmtP(lo, m.dec), x0, bot - 22); ctx.textAlign = "right"; ctx.fillText(L.fmtP(hi, m.dec), x1, bot - 22); ctx.textAlign = "center"; ctx.fillStyle = COL.textHi; ctx.fillText(L.fmtP(lt, m.dec), xm, bot - 22); ctx.textAlign = "left";
    ctx.font = F(600, 22, TH); ctx.fillStyle = COL.up; ctx.fillText("ฝั่งซื้อ", x0 + 6, y0 + 16); ctx.textAlign = "right"; ctx.fillStyle = COL.down; ctx.fillText("ฝั่งขาย", x1 - 6, y0 + 16); ctx.textAlign = "left";
    A.depth = { x: (xa + xb) / 2, y: (top + bot) / 2, box: { x: xa + 4, y: top, w: xb - xa - 8, h: bot - top } };
  }

  function drawTape(ctx, m, t, st, [xa, xb], top, bot) {
    const colH = 30, rowH = 32, fs = 23;
    ctx.font = F(600, 20, TH); ctx.fillStyle = COL.text; ctx.textBaseline = "middle"; ctx.fillText("ราคา", xa + 12, top + colH / 2); ctx.textAlign = "right"; ctx.fillText("ปริมาณ", xb - 12, top + colH / 2); ctx.textAlign = "left";
    const P = m.prints; let hi = P.length - 1; while (hi >= 0 && P[hi].t > t) hi--; if (hi < 0) return;
    const age = t - P[hi].t, e = L.easeOut(age / 0.14), n = Math.ceil((bot - top - colH) / rowH) + 1, y0 = top + colH;
    ctx.save(); ctx.beginPath(); ctx.rect(xa, y0, xb - xa, bot - y0); ctx.clip();
    for (let i = 0; i < n && hi - i >= 0; i++) { const pr = P[hi - i], y = y0 + (i - 1 + e) * rowH, cy = y + rowH / 2, col = pr.s === "b" ? COL.up : COL.down;
      if (pr.mine) { ctx.fillStyle = C.rgba(COL.amber, 0.22); ctx.fillRect(xa + 2, y + 1, xb - xa - 4, rowH - 2); ctx.fillStyle = COL.amber; ctx.fillRect(xa + 2, y + 1, 4, rowH - 2); }
      if (i === 0 && age < 0.4) { ctx.fillStyle = C.rgba(col, 0.25 * (1 - age / 0.4)); ctx.fillRect(xa + 2, y + 1, xb - xa - 4, rowH - 2); }
      ctx.font = F(500, fs, MONO); ctx.fillStyle = col; ctx.fillText(L.fmtP(pr.p, m.dec), xa + 12, cy + 1); ctx.textAlign = "right"; ctx.fillStyle = pr.mine ? COL.amber : COL.textHi; ctx.fillText(m.fq(pr.q), xb - 12, cy + 1); ctx.textAlign = "left"; }
    ctx.restore();
  }

  // ---- plan card: rows fill in at their `at` time (scene.plan.rows), then live position / results (from the simulation) ----
  function planRows(m) { return (m.SC.plan && m.SC.plan.rows) || []; }
  // plan card: natural size 326 px wide. Narrow column: rows then status below. Wide column (>= 560 px): rows left, status right.
  // Scaled up (big numbers) when the panel has room: s = fit(rows block) clamped 1..1.9 — anchors are mapped back to screen px.
  function drawPlan(ctx, m, t, st, [xa, xb], top, bot, A, P) {
    const w = xb - xa, rows = planRows(m), wide = w >= 560, rowsH = 20 + rows.length * 34 + 6, statusH = 112;
    header(ctx, xa, top, w, "แผนเทรด (จำลอง)");
    const avH = bot - top - 44, colW = wide ? w * 0.56 : w;
    const s = L.clamp(Math.min(colW / 326, (avH - (wide || P.pnl < 0.5 ? 0 : statusH)) / rowsH), 1, 1.9);
    const sub = (fx, fy, fs2, fn) => { const L2 = {}; ctx.save(); ctx.translate(fx, fy); ctx.scale(fs2, fs2); fn(L2); ctx.restore();
      for (const k in L2) { const p = L2[k]; A[k] = { x: fx + p.x * fs2, y: fy + p.y * fs2, box: p.box && { x: fx + p.box.x * fs2, y: fy + p.box.y * fs2, w: p.box.w * fs2, h: p.box.h * fs2 } }; } };
    const rw = colW / s; sub(xa, top + 44, s, (L2) => drawPlanRows(ctx, m, t, [0, rw], 0, L2));
    if (P.pnl > 0.02) { ctx.save(); ctx.globalAlpha *= L.clamp(P.pnl);
      if (wide) { const ss = L.clamp(Math.min((w - colW - 12) / 326, avH / statusH), 1, 1.7); ctx.fillStyle = COL.line; ctx.fillRect(xa + colW + 4, top + 54, 2, avH - 20); sub(xa + colW + 10, top + 44 + 10, ss, (L2) => drawStatus(ctx, m, t, [0, (w - colW - 10) / ss], 14, 1e4, L2)); }
      else { sub(xa, top + 44 + rowsH * s, 1, (L2) => drawStatus(ctx, m, t, [0, w], 14, bot - top - 44 - rowsH * s, L2)); }
      ctx.restore(); }
  }
  function drawPlanRows(ctx, m, t, [xa, xb], top, A) {
    const x = xa + 14, w = xb - xa - 28, rows = planRows(m), rh = 34; let y = top + 20; ctx.textBaseline = "middle";
    rows.forEach((r) => { const on = r.t != null && t >= r.t, k = on ? L.easeOut(L.prog(t, r.t, 0.35)) : 0, cy = y;
      const flash = on ? 1 - L.prog(t, r.t, 1.2) : 0; if (flash > 0) { ctx.fillStyle = C.rgba(COL.amber, 0.28 * flash); ctx.fillRect(xa + 4, cy - rh / 2 + 1, xb - xa - 8, rh - 2); }
      const col = r.color ? (COL[r.color] || r.color) : COL.textHi;
      ctx.font = F(600, 21, TH); ctx.fillStyle = on ? COL.textHi : COL.text; ctx.fillText(r.label, x, cy + 1);
      ctx.textAlign = "right";
      if (!on) { ctx.font = F(500, 23, MONO); ctx.fillStyle = COL.muted; ctx.fillText("—", x + w, cy + 1); }
      else { const ga = ctx.globalAlpha; ctx.globalAlpha = ga * k; ctx.font = F(600, 24, /[ก-๙]/.test(r.value) ? TH : MONO); ctx.fillStyle = col; ctx.fillText(r.value, x + w + (1 - k) * 20, cy + 1); ctx.globalAlpha = ga; }
      ctx.textAlign = "left"; ctx.fillStyle = COL.line; ctx.fillRect(x, cy + rh / 2, w, 1);
      A["plan." + r.id] = { x: (xa + xb) / 2, y: cy, box: { x: xa + 4, y: cy - rh / 2, w: xb - xa - 8, h: rh } }; y += rh; });
    A.plan = { x: (xa + xb) / 2, y: top + (rows.length * rh) / 2, box: { x: xa + 4, y: top + 20 - rh / 2, w: xb - xa - 8, h: rows.length * rh } };
  }
  // position / results block
  function drawStatus(ctx, m, t, [xa, xb], y0, maxH, A) {
    const x = xa + 14, w = xb - xa - 28, bot = y0 + maxH; let y = y0; ctx.textBaseline = "middle";
    const small = (txt, col = COL.text) => { ctx.font = F(600, 21, TH); ctx.fillStyle = col; ctx.fillText(txt, x, y); };
    const big = (txt, col, yy) => { ctx.textAlign = "right"; ctx.font = F(700, 30, MONO); ctx.fillStyle = col; ctx.fillText(txt, x + w, yy); ctx.textAlign = "left"; };
    const pb = (yy) => ({ x: (xa + xb) / 2, y: yy, box: { x: xa + 4, y: yy - 16, w: xb - xa - 8, h: 32 } }); A.pnl = pb(y + 20);
    const lims = m.orderList.filter((o) => o.kind === "limit" && t >= o.t); const lim = lims[lims.length - 1];
    const results = m.positions.filter((p) => p.close != null && t >= resultTime(m, p));
    const label = (p) => { const r = (m.SC.plan && m.SC.plan.cases || {})[p.id]; return r || "ผล"; };
    if (!lim) { small("สถานะ"); ctx.textAlign = "right"; ctx.font = F(600, 22, TH); ctx.fillStyle = COL.text; ctx.fillText("ยังไม่มีคำสั่ง", x + w, y); ctx.textAlign = "left"; y += 34; }
    else { const pos = m.positions.find((p) => p.id === lim.id);
      if (!pos || t < pos.open) { small((lim.side === "sell" ? "ลิมิตขาย " : "ลิมิตซื้อ ") + L.fmtP(m.priceOf(lim, t), m.dec)); ctx.textAlign = "right"; ctx.font = F(600, 22, TH); ctx.fillStyle = COL.amber; ctx.fillText(t < lim.placed ? "กำลังวาง" : "รอจับคู่" + ".".repeat(1 + (Math.floor(t * 2.5) % 3)), x + w, y); ctx.textAlign = "left"; y += 36; }
      else if (pos.close == null || t < resultTime(m, pos)) { const walking = pos.close != null && t >= pos.close;
        const lp = walking ? walkPrice(m, pos, t) : m.lastTick(t).p, pnl = m.pnl(pos, lp);
        small(walking ? "กำลังขายออก…" : `${label(pos)} · ถือ ${m.fq(pos.qty)} ${m.lab("qty")}`, walking ? COL.down : COL.text); y += 34; big(L.fmtSigned(pnl, 2), pnl >= 0 ? COL.up : COL.down, y); A.pnl = pb(y); y += 40;
        const fl = 1 - L.prog(t, pos.open, 0.9); if (fl > 0 && t >= pos.open) { ctx.fillStyle = C.rgba(COL.up, 0.2 * fl); ctx.fillRect(xa, y0 - 20, xb - xa, Math.min(maxH, 140)); } }
    }
    for (const p of results) { const res = m.pnl(p, p.exit), isLast = p === results[results.length - 1] && !(lim && lim.id !== p.id && m.positions.find((q) => q.id === lim.id && t >= q.open));
      if (y > bot - 14) break; small(label(p), COL.text); ctx.textAlign = "right"; ctx.font = F(700, isLast ? 27 : 24, MONO); ctx.fillStyle = res >= 0 ? COL.up : COL.down; ctx.fillText(L.fmtSigned(res, 2), x + w, y); ctx.textAlign = "left";
      if (isLast) A.pnl = pb(y); y += isLast ? 32 : 30;
      const st2 = m.orderList.find((o) => o.for === p.id && o.triggered != null && o.slip > 0); if (st2 && isLast && y < bot - 12) { ctx.font = F(600, 20, TH); ctx.fillStyle = COL.amber; ctx.fillText(`สลิปเพจ −${L.fmtQ(st2.slip * p.qty * m.mult)} (เฉลี่ย ${L.fmtP(p.exit, m.dec)})`, x, y); A.pnl.box.h += 28; y += 30; } }
  }
  const walkOf = (m, p) => { const o = m.orderList.find((x) => x.for === p.id && x.triggered != null); return o && m.markets.find((mk) => mk.stop === o.id); };
  function resultTime(m, p) { const w = walkOf(m, p); return w ? w.end : p.close; }
  function walkPrice(m, p, t) { const w = walkOf(m, p); if (!w) return p.exit; let q = 0, v = 0; for (const f of w.fills) { if (t < f.t) break; const k = L.clamp((t - f.t) / (f.t1 - f.t)); q += f.q * k; v += f.p * f.q * k; }
    // unsold part valued at the next level
    const rest = p.qty - q, nextP = (w.fills.find((f) => t < f.t1) || w.fills[w.fills.length - 1]).p; return (v + rest * nextP) / p.qty; }

  // ---- recap: checklist across the whole panel ----
  function drawChecklist(ctx, m, t, st, [xa, xb], top, bot, rk, A) {
    const CL = m.SC.checklist || {}, items = CL.items || [], t0 = st.recapT0 || 0; ctx.save(); ctx.globalAlpha = rk;
    ctx.fillStyle = COL.panel; ctx.fillRect(xa, top, xb - xa, bot - top);
    header(ctx, xa, top, xb - xa, CL.title || "เช็กลิสต์ก่อนกด");
    const rh = Math.min(58, (bot - top - 54) / Math.max(1, items.length)); let y = top + 50 + rh / 2;
    items.forEach((it, i) => { const ti = t0 + (CL.stagger ?? 0.45) * i + 0.3, k = L.easeOut(L.prog(t, ti, 0.35)), tick = L.easeOut(L.prog(t, ti + 0.25, 0.3)); ctx.globalAlpha = rk * k;
      const bx = xa + 22, by = y - 15; ctx.strokeStyle = COL.up; ctx.lineWidth = 3; C.roundRect(ctx, bx, by, 30, 30, 6); ctx.stroke();
      if (tick > 0) { ctx.strokeStyle = COL.up; ctx.lineWidth = 5; ctx.lineCap = "round"; ctx.beginPath(); ctx.moveTo(bx + 7, by + 16); const p1 = [bx + 13, by + 23], p2 = [bx + 25, by + 8];
        if (tick < 0.5) ctx.lineTo(L.lerp(bx + 7, p1[0], tick * 2), L.lerp(by + 16, p1[1], tick * 2)); else { ctx.lineTo(p1[0], p1[1]); ctx.lineTo(L.lerp(p1[0], p2[0], (tick - 0.5) * 2), L.lerp(p1[1], p2[1], (tick - 0.5) * 2)); } ctx.stroke(); ctx.lineCap = "butt"; }
      ctx.textBaseline = "middle"; ctx.font = F(700, 25, TH); ctx.fillStyle = it.color ? (COL[it.color] || it.color) : COL.textHi; ctx.fillText(it.head, bx + 48, y + 1);
      const hw = ctx.measureText(it.head).width; ctx.font = F(600, 23, TH); ctx.fillStyle = COL.textHi; ctx.fillText(it.text, bx + 48 + hw + 14, y + 1);
      y += rh; });
    ctx.restore(); A.checklist = { x: (xa + xb) / 2, y: top + 50 + (rh * items.length) / 2, box: { x: xa + 6, y: top + 48, w: xb - xa - 12, h: rh * items.length + 4 } };
  }

  G.TXB = { draw, marketClock, COLS, walkPrice, walkOf };
})(typeof window !== "undefined" ? window : globalThis);
// genhaha:9a081f76eea2
