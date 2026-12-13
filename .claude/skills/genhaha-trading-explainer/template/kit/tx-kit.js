// tx-kit.js — trading-explainer player. TX.boot(tl, SCENE): theme -> validate -> TXL.build (simulation / data replay) -> resolve story
// state per time -> paint ONE 1080x1920 canvas as a pure function of time (chapter strip, header, chart, panel, lesson cards, image
// overlays, focus zoom). HyperFrames seeks the timeline many times per frame: the clock redraws ONCE per batch of seeks
// (queueMicrotask). Subtitles + the education line are DOM (GSAP opacity) so a safe-area check can measure them.
// Layout (9:16): chapter strip y 62-246 (icons + progress bar, no text) · header y 252-340 · chart y 344..(panel top) · panel ..1336 ·
// subtitles y 1338-1472 · education line y 1478-1514 · mascot (optional) bottom-left. Text stays inside y 250-1520 and nothing with
// text sits right of x 960 below y 900 (the right toolbar is icons only and ends at y 880).
// Mascot modes (scene.mascot.mode + events {type:"mascot", mode}): corner | small | hidden | none. With "none" the subtitle lane and the
// education line take the full width and an optional narrator bar (scene.narrator.bar) shows the voice level instead of a face.
(function () {
  const L = window.TXL, C = window.TXC, B = window.TXB, V = window.TXV, I = window.TXI, COL = C.COL, F = C.F, TH = C.TH, MONO = C.MONO;
  const W = 1080, H = 1920;
  const LAY = { x0: 28, x1: 956, axisW: 92, top: 344, bookBot: 1336, volH: 76, subH: 100, timeH: 30 };
  // ---- panel presets (scene.js events {type:"panels", preset, set:{key: 0|1}, height, dur}); every value animates, the rest re-flows ----
  const PANEL_KEYS = ["chart", "book", "tape", "plan", "pnl", "vol", "sub", "toolbar", "recap", "lesson", "depth", "header", "height"];
  const BASE = { chart: 1, book: 1, tape: 1, plan: 1, pnl: 1, vol: 1, sub: 1, toolbar: 1, recap: 0, lesson: 0, depth: 0, header: 1, height: 330 };
  const PRESETS = {
    full:           { ...BASE },
    "chart-only":   { ...BASE, book: 0, tape: 0, plan: 0, pnl: 0, height: 0 },
    "chart+plan":   { ...BASE, book: 0, tape: 0, plan: 1, pnl: 1, height: 300 },
    "chart+book":   { ...BASE, book: 1, tape: 1, plan: 0, pnl: 0, height: 470, sub: 0 },
    "chart+depth":  { ...BASE, book: 1, tape: 0, plan: 0, pnl: 0, depth: 1, height: 470, sub: 0 },
    "plan-focus":   { ...BASE, book: 0, tape: 0, plan: 1, pnl: 1, height: 430, sub: 0, vol: 0 },
    "plan-only":    { ...BASE, chart: 0, book: 0, tape: 0, plan: 1, pnl: 1, sub: 0, vol: 0 },
    checklist:      { ...BASE, book: 0, tape: 0, plan: 0, pnl: 0, recap: 1, height: 340, sub: 0 },
    "chart+lesson": { ...BASE, book: 0, tape: 0, plan: 0, pnl: 0, lesson: 1, height: 470, sub: 0 },
    "lesson-focus": { ...BASE, book: 0, tape: 0, plan: 0, pnl: 0, lesson: 1, height: 640, sub: 0, vol: 0 },
    "lesson-full":  { ...BASE, chart: 0, book: 0, tape: 0, plan: 0, pnl: 0, lesson: 1, sub: 0, vol: 0, toolbar: 0, header: 0 },
  };
  const MASCOT_MODES = ["corner", "small", "hidden", "none"];
  const LANES = { corner: [246, 710], small: [204, 752], hidden: [246, 710], none: [64, 892] };

  // ---------- story state ----------
  function resolve(m) {
    const S = m.SC, EV = m.EV;
    const vis = {};
    for (const d of S.indicators || []) {
      const evs = EV.filter((e) => e.type === "indicator" && e.id === d.id).map((e) => ({ t: e.t, on: e.show }));
      const init = d.show !== false;
      vis[d.id] = (t) => { let state = init, t0 = -Infinity; for (const e of evs) { if (e.t > t) break; if (!!e.on !== state) { state = !!e.on; t0 = e.t; } }
        if (t0 === -Infinity) return state ? { a: 1, rev: 1, h: 1 } : { a: 0, rev: 0, h: 0 }; const k = t - t0;
        return state ? { a: L.easeOut(k / 0.5), rev: L.clamp(k / 0.9), h: L.ease(k / 0.6), t0 } : { a: 1 - L.easeOut(k / 0.45), rev: 1, h: 1 - L.ease(k / 0.5), t0 }; };
    }
    const pk = EV.filter((e) => e.type === "panels").map((e) => ({ t: e.t, dur: e.dur ?? 0.6, to: { ...PRESETS[e.preset || "full"], ...(e.set || {}), ...(e.height != null ? { height: e.height } : {}) } }));
    const P0 = { ...PRESETS[(S.panels && S.panels.initial) || "full"], ...((S.panels && S.panels.set) || {}) };
    const panelAt = (t, upto = pk.length) => { let v = { ...P0 }; for (let i = 0; i < upto; i++) { const e = pk[i]; if (e.t > t) break; const kk = L.ease((t - e.t) / e.dur); const from = e.from; for (const key of PANEL_KEYS) v[key] = L.lerp(from[key], e.to[key], kk); } return v; };
    pk.forEach((e, i) => { e.from = panelAt(e.t, i); });
    const recapT0 = (pk.find((e) => e.to.recap > 0.5) || {}).t ?? Infinity;
    const zooms = EV.filter((e) => e.type === "zoom").map((e) => ({ ...e, dur: e.dur ?? 2, scale: e.scale ?? 1.7 }));
    const zoomAt = (t) => { for (const z of zooms) { if (t >= z.t && t <= z.t + z.dur) { const k = Math.min(L.ease((t - z.t) / 0.5), L.ease((z.t + z.dur - t) / 0.5)); return { ...z, k }; } } return null; };
    const hlEv = EV.filter((e) => e.type === "highlight");
    const highlight = (t) => { let on = null, t0 = -Infinity; for (const e of hlEv) { if (e.t > t) break; on = e.on; t0 = e.t; } return on ? { on, k: L.easeOut((t - t0) / 0.3) } : null; };
    const focusEv = EV.filter((e) => e.type === "focus");
    const focus = (t) => { let on = null, t0 = -Infinity, prev = null; for (const e of focusEv) { if (e.t > t) break; prev = on; on = e.on; t0 = e.t; }
      const k = L.ease((t - t0) / 0.5); return on ? { on, k } : prev ? { on: prev, k: 1 - k } : { on: null, k: 0 }; };
    // chart style cross-fade (events {type:"chartStyle", style})
    const csEv = EV.filter((e) => e.type === "chartStyle"), cs0 = (S.chart && S.chart.style) || "candles";
    const chartStyle = (t) => { let from = cs0, to = cs0, t0 = -Infinity; for (const e of csEv) { if (e.t > t) break; from = to; to = e.style; t0 = e.t; } return { from, to, k: L.ease((t - t0) / (0.8)) }; };
    // drawings with remove / toolMove
    const DRAW = ["hline", "trendline", "posTool", "note", "zone", "fib", "box", "gap", "arrow", "callout", "liq"];
    const drawings = EV.filter((e) => DRAW.includes(e.type)).map((e) => {
      const rm = EV.find((x) => x.type === "remove" && x.id === e.id && x.t >= e.t), moves = EV.filter((x) => x.type === "toolMove" && x.id === e.id);
      const d = { ...e, end: rm ? rm.t : e.until != null ? L.timeOf(e.until, m.CAP) : Infinity };
      if (e.type === "posTool") d.stopAt = (t) => { let p = e.stop; for (const mv of moves) if (t >= mv.t) p = L.lerp(p, mv.stop, L.ease((t - mv.t) / (mv.dur || 1))); return p; };
      if (e.type === "liq" && e.price == null) { const pos = m.positions.find((p) => p.id === e.for); const o = m.orders[e.for]; const entry = pos ? pos.entry : o ? o.target : m.M.start, lev = e.lev || 10, long = (o ? o.side : "buy") === "buy";
        d.price = m.q(long ? entry * (1 - 1 / lev + (e.mm ?? 0.005)) : entry * (1 + 1 / lev - (e.mm ?? 0.005))); d.long = long; }
      return d; });
    m.longLiq = (d) => (d.long != null ? d.long : true);
    const toasts = [];
    for (const e of EV) if (e.type === "toast") toasts.push({ t: e.t, text: e.text, color: C.colOf(e.color, COL.amber) });
    toasts.sort((a, b) => a.t - b.t); if (!(S.toasts ?? false)) toasts.length = 0;
    const flashes = [], markers = [], sideW = (side) => (side === "buy" ? "ซื้อ" : "ขาย");
    for (const o of m.orderList) {
      if (o.filled != null) { flashes.push({ t: o.filled, g: m.formingIndex(o.filled), p: o.fillPrice, color: COL.up }); markers.push({ t: o.filled, g: m.formingIndex(o.filled), dir: o.side === "buy" ? "up" : "down", text: `${sideW(o.side)} ${L.fmtP(o.fillPrice, m.dec)}`, color: o.side === "buy" ? COL.up : COL.down }); }
      if (o.triggered != null) { const c = o.kind === "stop" ? COL.down : COL.up, walk = m.markets.find((mk) => mk.stop === o.id), pos = m.positions.find((p) => p.id === o.for), exitSide = pos && pos.side === "sell" ? "buy" : "sell"; flashes.push({ t: o.triggered, g: m.formingIndex(o.triggered), p: o.target, color: c });
        markers.push({ t: walk ? walk.end : o.triggered, g: m.formingIndex(o.triggered), dir: exitSide === "buy" ? "up" : "down", text: walk ? `ออก เฉลี่ย ${L.fmtP(o.fillPrice, m.dec)}` : `ออก ${L.fmtP(o.fillPrice, m.dec)}`, color: c }); }
    }
    for (const mk of m.markets) { for (const f of mk.fills) if (f.q) flashes.push({ t: f.t, g: m.formingIndex(f.t), p: f.p, color: COL.amber }); if (mk.stop) continue;
      markers.push({ t: mk.end, g: m.formingIndex(mk.end), dir: mk.side === "sell" ? "down" : "up", text: `มาร์เก็ต เฉลี่ย ${L.fmtP(mk.avg, m.dec)}`, color: COL.amber, until: mk.end + (mk.hold ?? 4) + 2 }); }
    // mascot mode timeline
    const mmEv = EV.filter((e) => e.type === "mascot"), mm0 = m.mascotMode0;
    const mascotAt = (t) => { let from = mm0, to = mm0, t0 = -Infinity; for (const e of mmEv) { if (e.t > t) break; from = to; to = e.mode; t0 = e.t; } return { from, to, k: L.ease((t - t0) / 0.7) }; };

    const stAt = (t) => {
      const pan = panelAt(t), st = { t, vis: {}, panels: pan, bookK: L.clamp((pan.height - 330) / 140) * L.clamp(pan.book + pan.tape), recapK: pan.recap, recapT0, zoom: zoomAt(t), highlight: highlight(t), focus: focus(t), chartStyle: chartStyle(t), mascot: mascotAt(t),
        side: I.sideK(m, t), drawings: [], lines: [], prices: [], flashes, markers: [], toasts };
      for (const id in vis) st.vis[id] = vis[id](t);
      for (const d of drawings) { if (t < d.t) continue; const a = Math.min(L.easeOut((t - d.t) / 0.3), 1 - L.prog(t, d.end, 0.4)); if (a <= 0) continue; st.drawings.push(d); d.a = a;
        if (d.type === "hline" || d.type === "liq") st.prices.push(d.price); if (d.type === "posTool") st.prices.push(d.entry, d.stopAt(t), d.target); if (d.type === "zone" || d.type === "box") st.prices.push(d.from, d.to);
        if (d.type === "fib") st.prices.push(C.pOfRef(m, d.from), C.pOfRef(m, d.to)); if (d.type === "callout" && d.p != null) st.prices.push(d.p); }
      for (const mk of markers) { const until = mk.until ?? mk.t + (S.markerSecs ?? 8); const a = 1 - L.prog(t, until, 0.6); if (t >= mk.t && a > 0) st.markers.push({ ...mk, a }); }
      const lp = m.lastTick(t).p;
      for (const o of m.orderList) { if (t < o.t) continue; const aIn = L.easeOut((t - o.t) / 0.3), side = sideW(o.side);
        const drag = t < o.placed ? 1 : 1 - L.prog(t, o.placed, 0.35);
        if (o.kind === "limit") { const pos = m.positions.find((p) => p.id === o.id);
          if (!pos || t < pos.open) { const a = aIn * (o.cancelled != null ? 1 - L.prog(t, o.cancelled, 0.5) : 1); st.lines.push({ price: m.priceOf(o, t), kind: "entry", id: o.id, color: o.side === "buy" ? COL.up : COL.down, dashed: true, chip: o.label || `ลิมิต${side}`, qty: m.fq(o.qty), a, drag, pulse: 0 }); st.prices.push(o.target); }
          else { const a = pos.close != null ? 1 - L.prog(t, pos.close, 0.9) : 1; if (a > 0) { const wk = B.walkOf(m, pos), px = pos.close != null && t >= pos.close ? (wk && t < wk.end ? B.walkPrice(m, pos, t) : pos.exit) : lp; const pnl = m.pnl(pos, px);
            st.lines.push({ price: pos.entry, kind: "entry", id: o.id, color: COL.textMid, dashed: false, chip: o.side === "buy" ? m.lab("long") : m.lab("short"), qty: m.fq(pos.qty), pnl: L.fmtSigned(pnl, Math.abs(pnl) >= 100 ? 0 : 2), pnlColor: pnl >= 0 ? COL.up : COL.down, a, drag: 0, pulse: 1 - L.prog(t, pos.open, 0.9) }); st.prices.push(pos.entry); } }
        } else { const end = o.triggered ?? o.cancelled; const a = aIn * (end != null ? 1 - L.prog(t, end, 0.9) : 1); if (a <= 0) continue;
          const pos = m.positions.find((p) => p.id === o.for), price = m.priceOf(o, t); let pnl = null;
          if (pos && t >= pos.open) { const v = m.pnl(pos, m.q(price)); pnl = L.fmtSigned(v, Math.abs(v) >= 100 ? 0 : 2); }
          st.lines.push({ price, kind: o.kind, id: o.id, chipX: 14, color: o.kind === "stop" ? COL.down : COL.up, dashed: true, chip: o.label || (o.kind === "stop" ? "จุดตัดขาดทุน (SL)" : "จุดทำกำไร (TP)"), qty: m.fq(pos ? pos.qty : o.qty), pnl, pnlColor: o.kind === "stop" ? COL.down : COL.up, a, drag, pulse: o.triggered != null ? 1 - L.prog(t, o.triggered, 0.9) : 0 });
          st.prices.push(o.target); } }
      return st;
    };
    return { stAt, drawings, panelAt, zooms, PRESETS };
  }

  // ---------- geometry for a state ----------
  function geom(m, st) {
    const P = st.panels, sideW = 430 * st.side, top = L.lerp(256, LAY.top, P.header ?? 1);
    const g = { x0: LAY.x0, x1: LAY.x1 - sideW, top, plotL: LAY.x0 + 4, axisX: LAY.x1 - sideW - m.axisW };
    g.plotR = g.axisX - 2;
    const fullH = LAY.bookBot - top; g.bookBot = LAY.bookBot; g.bookTop = LAY.bookBot - L.lerp(fullH, Math.min(P.height, fullH - 200), P.chart); g.panels = P;
    g.timeBot = g.bookTop - 8; g.timeTop = g.timeBot - LAY.timeH;
    const volId = Object.keys(m.ind).find((k) => m.ind[k].def.type === "vol");
    g.volH = volId ? L.lerp(LAY.volH, 62, st.bookK) * st.vis[volId].h * P.vol : 0;
    const subs = Object.keys(m.ind).filter((k) => L.IND_TYPES[m.ind[k].def.type].pane === "sub" && st.vis[k].h > 0.001).map((k) => ({ id: k, h: L.lerp(LAY.subH, 80, st.bookK) * st.vis[k].h * P.sub }));
    let y = g.timeTop; g.subs = []; for (let i = subs.length - 1; i >= 0; i--) { g.subs.unshift({ id: subs[i].id, top: y - subs[i].h, bot: y }); y -= subs[i].h; }
    g.volBot = y; g.priceBot = y - g.volH; g.priceTop = g.top;
    return g;
  }

  // ---------- painters ----------
  function header(ctx, m, t, a) {
    if (a <= 0.01) return; const x0 = LAY.x0, x1 = LAY.x1, lt = m.lastTick(t), fi = m.formingIndex(t); ctx.save(); ctx.globalAlpha = a;
    ctx.fillStyle = COL.panel; ctx.fillRect(x0, 252, x1 - x0, 88); ctx.fillStyle = COL.line; ctx.fillRect(x0, 339, x1 - x0, 1);
    ctx.textBaseline = "middle"; ctx.font = F(700, 30, MONO); ctx.fillStyle = COL.textHi; ctx.fillText(m.pair, x0 + 16, 276);
    let x = x0 + 22 + ctx.measureText(m.pair).width;
    const chip = (txt, c) => { ctx.font = F(600, 20, TH); const bw = ctx.measureText(txt).width + 18; ctx.strokeStyle = c; ctx.lineWidth = 1.5; C.roundRect(ctx, x + 8, 262, bw, 30, 5); ctx.stroke(); ctx.fillStyle = c; ctx.fillText(txt, x + 17, 278); x += bw + 10; };
    if (m.M.perp) chip("Perp", COL.blue); if (m.M.expiry && m.SC.market.kind === "futures") chip(m.M.expiry, COL.blue); chip(m.badge, COL.amber);
    const tabs = m.M.axis === "date" ? ["1ว.", "1สป.", "1ด."] : ["5น.", "15น.", "1ชม.", "4ชม.", "1ว."]; let tx = x1 - 16; ctx.font = F(600, 20, TH);
    if (!tabs.includes(m.M.tfLabel)) tabs.splice(1, 1, m.M.tfLabel);
    for (let i = tabs.length - 1; i >= 0; i--) { const w = ctx.measureText(tabs[i]).width; if (tx - w < x + 20) break; tx -= w; const on = tabs[i] === m.M.tfLabel;
      if (on) { ctx.fillStyle = COL.chip; C.roundRect(ctx, tx - 8, 262, w + 16, 30, 5); ctx.fill(); } ctx.fillStyle = on ? COL.textHi : COL.text; ctx.fillText(tabs[i], tx, 278); tx -= 26; }
    const open = m.O[Math.max(0, m.Hh - 40)], ch = lt.p - open, col = ch >= 0 ? COL.up : COL.down;
    ctx.font = F(600, 34, MONO); ctx.fillStyle = col; const ptxt = L.fmtP(lt.p, m.dec); ctx.fillText(ptxt, x0 + 16, 316); let px = x0 + 26 + ctx.measureText(ptxt).width;
    ctx.font = F(500, 22, MONO); ctx.fillText(`${L.fmtSigned((ch / open) * 100, 2)}%`, px, 318);
    let hi = -Infinity, lo = Infinity; for (let g = Math.max(0, m.Hh - 40); g <= fi; g++) { const cd = m.candle(g, t); hi = Math.max(hi, cd.h); lo = Math.min(lo, cd.l); }
    const stats = m.M.funding ? [["Funding", m.M.funding], ["สูง", L.fmtP(hi, m.dec)]] : [["สูง", L.fmtP(hi, m.dec)], ["ต่ำ", L.fmtP(lo, m.dec)]]; let sx = x1 - 16; ctx.textAlign = "right";
    for (let i = stats.length - 1; i >= 0; i--) { ctx.font = F(500, 22, MONO); ctx.fillStyle = COL.textHi; ctx.fillText(stats[i][1], sx, 318); sx -= ctx.measureText(stats[i][1]).width + 6; ctx.font = F(600, 19, TH); ctx.fillStyle = COL.text; ctx.fillText(stats[i][0], sx, 318); sx -= ctx.measureText(stats[i][0]).width + 18; }
    ctx.textAlign = "left"; ctx.restore();
  }

  // chapter strip in the top band (icons only, no text: y < 250 is under the phone's status bar / app header) + a progress bar
  const STEP_ICONS = { contract: "journal", long: "long", short: "short", leverage: "lev", margin: "warn", costs: "fee", cautions: "stop", entry: "target", sl: "stop", tp: "check", outcomes: "updown",
    size: "pct", checklist: "check", candle: "candle", chart: "chart", quiz: "bulb", image: "globe", recap: "book", risk: "shield", funding: "clock", liquidation: "warn", fib: "pct", news: "book", indicator: "chart", concept: "edu" };
  function steps(ctx, m, t) {
    const S = m.steps; if (!S.length) return; const n = S.length, gap = 18, w = Math.min(108, (1080 - 2 * 46 - (n - 1) * gap) / n), total = n * w + (n - 1) * gap, x0 = (1080 - total) / 2, y = 92, h = 100;
    let cur = -1; S.forEach((s, i) => { if (t >= s.t) cur = i; });
    ctx.save();
    ctx.fillStyle = COL.stepBg; C.roundRect(ctx, x0 - 22, y - 30, total + 44, h + 84, 26); ctx.fill(); ctx.strokeStyle = COL.stepLine; ctx.lineWidth = 2; ctx.stroke();
    for (let i = 0; i < n - 1; i++) { const xa = x0 + i * (w + gap) + w; ctx.fillStyle = cur > i ? COL.up : COL.chip; ctx.fillRect(xa + 3, y + h / 2 - 2, gap - 6, 4); }
    S.forEach((s, i) => { const x = x0 + i * (w + gap), on = i === cur, done = i < cur, k = on ? L.easeOut(L.prog(t, s.t, 0.6)) : 0, c = on ? COL.amber : done ? COL.up : COL.stepOff;
      ctx.fillStyle = on ? C.rgba(COL.amber, 0.14 + 0.1 * k) : COL.panel; C.roundRect(ctx, x, y - 5 * k, w, h, 18); ctx.fill(); ctx.strokeStyle = c; ctx.lineWidth = on ? 4 : 2; ctx.stroke();
      window.TXS.glyph(ctx, STEP_ICONS[s.icon] || s.icon || "info", x + w / 2, y + h / 2 - 5 * k, 58 * (w / 96), c); });
    const py = y + h + 26, pk = L.clamp(t / m.TOTAL); ctx.fillStyle = COL.track; C.roundRect(ctx, x0, py, total, 8, 4); ctx.fill(); ctx.fillStyle = COL.amber; C.roundRect(ctx, x0, py, Math.max(8, total * pk), 8, 4); ctx.fill();
    ctx.restore();
  }

  function cards(ctx, m, t, g, st) {
    for (const d of st.drawings) { if (d.type !== "note") continue; const k = L.easeOut(L.prog(t, d.t, 0.45)); ctx.globalAlpha = d.a;
      const w = 760, rowH = 62, h = 70 + d.rows.length * rowH, x = (g.plotL + g.plotR) / 2 - w / 2, y = g.priceTop + (g.priceBot - g.priceTop) / 2 - h / 2 + (1 - k) * 30;
      ctx.fillStyle = COL.card; C.roundRect(ctx, x, y, w, h, 14); ctx.fill(); ctx.strokeStyle = COL.border; ctx.lineWidth = 2; ctx.stroke();
      ctx.font = F(700, 26, TH); ctx.fillStyle = COL.textHi; ctx.textBaseline = "middle"; ctx.fillText(d.title || "", x + 28, y + 36);
      d.rows.forEach(([lab, txt, col], i) => { const kk = L.easeOut(L.prog(t, d.t + 0.25 + i * 0.35, 0.35)); ctx.globalAlpha = d.a * kk; const ry = y + 70 + i * rowH + rowH / 2, c = C.colOf(col, COL.amber);
        ctx.fillStyle = c; ctx.font = F(700, 25, TH); const lw = ctx.measureText(lab).width + 26; C.roundRect(ctx, x + 28, ry - 20, lw, 40, 6); ctx.fill(); ctx.fillStyle = COL.ink; ctx.fillText(lab, x + 41, ry + 1);
        ctx.fillStyle = COL.textHi; ctx.font = F(600, 25, TH); ctx.fillText(txt, x + 28 + Math.max(lw, 190) + 18, ry + 1); });
      ctx.globalAlpha = 1; }
  }
  function toolbar(ctx, t, st) {
    const x = 978, w = 64; let y = 354; ctx.fillStyle = COL.panel; C.roundRect(ctx, x, y - 8, w, 520, 10); ctx.fill();
    const active = st.drawings.find((d) => t >= d.t - 0.3 && t < d.t + 1.4);
    const act = active ? { trendline: 1, hline: 2, posTool: 3, box: 3, fib: 4, arrow: 1, callout: 7 }[active.type] ?? -1 : st.lines.some((l) => l.drag > 0.5) ? 2 : -1;
    for (let i = 0; i < 8; i++) { const cx = x + w / 2, cy = y + 30; if (i === act) { ctx.fillStyle = C.rgba(COL.amber, 0.22); C.roundRect(ctx, x + 6, cy - 26, w - 12, 52, 8); ctx.fill(); }
      ctx.strokeStyle = i === act ? COL.amber : COL.tool; ctx.fillStyle = ctx.strokeStyle; ctx.lineWidth = 2.4; ctx.lineCap = "round"; ctx.beginPath();
      if (i === 0) { ctx.moveTo(cx - 14, cy); ctx.lineTo(cx + 14, cy); ctx.moveTo(cx, cy - 14); ctx.lineTo(cx, cy + 14); ctx.stroke(); }
      if (i === 1) { ctx.moveTo(cx - 13, cy + 11); ctx.lineTo(cx + 13, cy - 11); ctx.stroke(); for (const [a, b] of [[-13, 11], [13, -11]]) { ctx.beginPath(); ctx.arc(cx + a, cy + b, 4, 0, 7); ctx.fill(); } }
      if (i === 2) { ctx.moveTo(cx - 15, cy); ctx.lineTo(cx + 15, cy); ctx.stroke(); ctx.beginPath(); ctx.arc(cx, cy, 4, 0, 7); ctx.fill(); }
      if (i === 3) { ctx.strokeRect(cx - 13, cy - 13, 26, 26); ctx.beginPath(); ctx.moveTo(cx - 13, cy + 2); ctx.lineTo(cx + 13, cy + 2); ctx.stroke(); }
      if (i === 4) { for (let j = 0; j < 4; j++) { ctx.beginPath(); ctx.moveTo(cx - 15, cy - 13 + j * 9); ctx.lineTo(cx + 15, cy - 13 + j * 9); ctx.stroke(); } }
      if (i === 5) { ctx.arc(cx, cy - 2, 11, Math.PI, 0); ctx.moveTo(cx - 11, cy - 2); ctx.lineTo(cx - 11, cy + 12); ctx.moveTo(cx + 11, cy - 2); ctx.lineTo(cx + 11, cy + 12); ctx.stroke(); }
      if (i === 6) { ctx.ellipse(cx, cy, 15, 9, 0, 0, 7); ctx.stroke(); ctx.beginPath(); ctx.arc(cx, cy, 4, 0, 7); ctx.fill(); }
      if (i === 7) { ctx.moveTo(cx - 13, cy - 10); ctx.lineTo(cx + 13, cy - 10); ctx.lineTo(cx + 13, cy + 6); ctx.lineTo(cx - 2, cy + 6); ctx.lineTo(cx - 9, cy + 13); ctx.lineTo(cx - 9, cy + 6); ctx.lineTo(cx - 13, cy + 6); ctx.closePath(); ctx.stroke(); }
      y += 63; }
    ctx.lineCap = "butt";
  }
  function focusDim(ctx, g, st) {
    const f = st.focus; if (!f.on || f.k <= 0) return; ctx.fillStyle = `rgba(${COL.dimRGB},${0.5 * f.k})`;
    if (f.on === "book" || f.on === "orders") ctx.fillRect(g.x0, g.top, g.x1 - g.x0, g.timeBot - g.top + 4);
    if (f.on === "chart") ctx.fillRect(g.x0, g.bookTop, g.x1 - g.x0, g.bookBot - g.bookTop);
    if (f.on === "orders") ctx.fillRect(g.x0, g.bookTop, 634, g.bookBot - g.bookTop);
  }
  // narrator bar (no mascot): 9 bars driven by the voice envelope, bottom band (no text)
  function narratorBar(ctx, m, t, a) {
    if (a <= 0.01) return; const lv = m.mouthAt(t), cx = 540, cy = 1600; ctx.save(); ctx.globalAlpha = a;
    ctx.fillStyle = COL.panel; C.roundRect(ctx, cx - 120, cy - 44, 240, 88, 44); ctx.fill(); ctx.strokeStyle = COL.line; ctx.lineWidth = 2; ctx.stroke();
    for (let i = 0; i < 9; i++) { const ph = Math.sin(t * 9 + i * 1.7) * 0.35 + 0.65, hgt = 8 + 56 * lv * ph * (1 - Math.abs(i - 4) / 6); ctx.fillStyle = C.rgba(COL.amber, 0.55 + 0.45 * lv); C.roundRect(ctx, cx - 86 + i * 20, cy - hgt / 2, 12, hgt, 6); ctx.fill(); }
    ctx.restore();
  }

  // ---------- subtitles + education line (DOM) ----------
  function captions(tl, CAP, TOTAL, laneAt) {
    const box = document.getElementById("captions"); if (!box) return;
    const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;");
    CAP.forEach((c, i) => { const el = document.createElement("div"); el.className = "cap"; const [lx, lw] = laneAt(c.start + 0.05); el.style.left = lx + "px"; el.style.width = lw + "px";
      el.innerHTML = `<span>${esc(c.text).replace(/\[([^\]]+)\]/g, "<b>$1</b>").replace(/\{([^}]+)\}/g, "<i>$1</i>")}</span>`; box.appendChild(el);
      const end = Math.min(TOTAL, c.end ?? (CAP[i + 1] ? CAP[i + 1].start : TOTAL));
      tl.fromTo(el, { opacity: 0, y: 10 }, { opacity: 1, y: 0, duration: 0.35, ease: "power2.out", immediateRender: false }, c.start);
      tl.to(el, { opacity: 0, duration: 0.25, immediateRender: false }, Math.max(c.start + 0.4, end - 0.2)); });
  }
  function showError(msg) { const d = document.createElement("div"); d.id = "txerr"; d.textContent = "scene.js error\n" + msg; document.getElementById("root").appendChild(d); }

  // ---------- anchors the mascot / zoom can point at (screen px), recomputed every frame from the same geometry ----------
  function anchors(m, t, g, st, ranges, bookA) {
    const yP = C.yScale(m, t, g, ranges), A = { ...bookA }, clampY = (y) => L.clamp(y, g.priceTop + 12, g.priceBot - 12);
    const pick = (kind) => { const ls = st.lines.filter((l) => l.kind === kind && l.a > 0.4); return ls[ls.length - 1]; };
    const chartOn = g.bookTop - g.top > 140 && g.panels.chart > 0.5;
    if (chartOn) { for (const [name, kind] of [["entry", "entry"], ["sl", "stop"], ["tp", "takeProfit"]]) { const l = pick(kind); if (l) { const b = l.box; A[name] = b ? { x: b.x + b.w / 2, y: b.y + b.h / 2, box: b } : { x: g.plotL + 84, y: clampY(yP(l.price)) }; } }
      A.chart = { x: (g.plotL + g.plotR) / 2, y: (g.priceTop + g.priceBot) / 2, box: { x: g.plotL, y: g.priceTop, w: g.plotR - g.plotL, h: g.priceBot - g.priceTop } };
      const mk = st.markers.filter((x) => x.box && x.a > 0.5).pop(); if (mk) A.marker = { x: mk.box.x + mk.box.w / 2, y: mk.box.y + mk.box.h / 2, box: mk.box };
      const y = L.clamp(yP(m.priceAt(t)), g.priceTop + 15, g.priceBot - 40); A.price = { x: (g.axisX + g.x1) / 2, y, box: { x: g.axisX + 1, y: y - 16, w: g.x1 - g.axisX - 2, h: 32 } };
      const v = C.view(m, t, g); const KIND = { fib: "fib", box: "box", gap: "gap", arrow: "arrow", callout: "callout", liq: "liq", trendline: "trend", hline: "level" };
      for (const d of st.drawings) { if (d.a <= 0.4) continue;
        if (d.type === "zone") { const Bx = C.zoneBox(m, t, g, v, yP, d); A["zone." + d.kind] = { x: (Bx.xa + Bx.xb) / 2, y: (Bx.y0 + Bx.y1) / 2, box: { x: Bx.xa, y: Bx.y0, w: Bx.xb - Bx.xa, h: Bx.y1 - Bx.y0 } }; }
        if (d.type === "posTool") A.tool = d.box ? { x: d.box.x + d.box.w / 2, y: d.box.y + d.box.h / 2, box: d.box } : { x: (g.plotL + g.plotR) / 2, y: clampY(yP(d.stopAt(t)) + 34) };
        if (KIND[d.type] && d.box) { const b = { x: L.clamp(d.box.x, g.plotL, g.plotR - 20), y: L.clamp(d.box.y, g.priceTop, g.priceBot - 20), w: 0, h: 0 }; b.w = Math.min(d.box.w, g.plotR - b.x); b.h = Math.min(d.box.h, g.priceBot - b.y); A[KIND[d.type]] = { x: b.x + b.w / 2, y: b.y + b.h / 2, box: b }; }
        else if (d.type === "liq" || d.type === "hline") { const y2 = clampY(yP(d.price)); A[KIND[d.type]] = { x: g.plotL + 160, y: y2, box: { x: g.plotL + 8, y: y2 - 20, w: 300, h: 40 } }; } } }
    return A;
  }

  // focus zoom: dim + blur the frame, then the target region magnified inside the content area + amber box + short callout
  const CONTENT = { x0: 30, x1: 954, y0: 346, y1: 1334 };
  function zoomPaint(ctx, oc, A, z) {
    const a = A[z.target], b0 = a.box || { x: a.x - 60, y: a.y - 30, w: 120, h: 60 }, pad = z.pad ?? 6;
    const S = { x: b0.x - pad, y: b0.y - pad, w: b0.w + 2 * pad, h: b0.h + 2 * pad };
    let s = z.scale; s = Math.min(s, (CONTENT.x1 - CONTENT.x0) / S.w, (CONTENT.y1 - CONTENT.y0) / S.h);
    const cx = S.x + S.w / 2, cy = S.y + S.h / 2, w = S.w * s, h = S.h * s;
    const Dx = L.clamp(cx - w / 2, CONTENT.x0, CONTENT.x1 - w), Dy = L.clamp(cy - h / 2, CONTENT.y0, CONTENT.y1 - h), k = z.k;
    const D = { x: L.lerp(S.x, Dx, k), y: L.lerp(S.y, Dy, k), w: L.lerp(S.w, w, k), h: L.lerp(S.h, h, k) };
    ctx.save();
    if (z.dim !== "none") { ctx.filter = `blur(${(6 * k).toFixed(2)}px)`; ctx.drawImage(oc, 0, 0); ctx.filter = "none"; ctx.fillStyle = `rgba(${COL.dimRGB},${((z.dim === "dim" ? 0.55 : 0.86) * k).toFixed(3)})`; ctx.fillRect(0, 0, W, H); }
    ctx.shadowColor = COL.shadow; ctx.shadowBlur = 30 * k; ctx.fillStyle = COL.panel; ctx.fillRect(D.x, D.y, D.w, D.h); ctx.shadowBlur = 0;
    ctx.drawImage(oc, S.x, S.y, S.w, S.h, D.x, D.y, D.w, D.h);
    ctx.strokeStyle = C.rgba(COL.amber, k); ctx.lineWidth = 4; C.roundRect(ctx, D.x - 3, D.y - 3, D.w + 6, D.h + 6, 10); ctx.stroke();
    if (z.callout && k > 0.5) { ctx.globalAlpha = L.clamp((k - 0.5) * 2); ctx.font = F(700, 30, TH); const tw = ctx.measureText(z.callout).width + 36, th = 54;
      const above = D.y - th - 14 > CONTENT.y0, ty = above ? D.y - th - 14 : Math.min(D.y + D.h + 14, CONTENT.y1 - th), tx = L.clamp(D.x + D.w / 2 - tw / 2, CONTENT.x0, CONTENT.x1 - tw);
      ctx.fillStyle = COL.amber; C.roundRect(ctx, tx, ty, tw, th, 10); ctx.fill(); ctx.fillStyle = COL.ink; ctx.textBaseline = "middle"; ctx.fillText(z.callout, tx + 18, ty + th / 2 + 1); }
    ctx.restore();
    A[z.target] = { x: D.x + D.w / 2, y: D.y + D.h / 2, box: { x: D.x, y: D.y, w: D.w, h: D.h } }; A.focus = A[z.target];
  }

  // labels / badges shared by every module
  function enrich(m, SCENE) {
    const MK = m.M, src = m.dataSource || SCENE.source || null;
    m.pair = SCENE.pair || MK.pair; m.axisW = MK.axisW || 92;
    m.lab = (k) => (MK.L && MK.L[k]) || "";
    m.badge = src ? `ที่มา: ${src}` : (SCENE.watermark || "ข้อมูลจำลอง"); m.badgeShort = src ? "ข้อมูลจริง" : "จำลอง";
    m.waterText = src ? "" : (SCENE.watermark || "ข้อมูลจำลอง");
    const mo = SCENE.mascot && SCENE.mascot.mouth, lv = (mo && mo.levels) || "", fps = (mo && mo.fps) || 30;
    const env = !lv && window.TTS_TIMING && window.TTS_TIMING.envelope, er = (env && env.rate) || (window.TTS_TIMING && window.TTS_TIMING.envelopeRate) || 30;
    m.mouthAt = lv ? (t) => { const f = t * fps, i = Math.floor(f), a = lv.charCodeAt(i) - 48, b = lv.charCodeAt(i + 1) - 48; return L.lerp(a >= 0 && a <= 9 ? a / 9 : 0, b >= 0 && b <= 9 ? b / 9 : 0, f - i); }
      : env ? (t) => { const f = t * er, i = Math.floor(f); return L.lerp(env[i] || 0, env[i + 1] || 0, f - i); } : () => 0;
    m.mascotMode0 = (SCENE.mascot && SCENE.mascot.mode) || (SCENE.mascot && SCENE.mascot.cues ? "corner" : "none");
  }

  function boot(tl, SCENE) {
    const CAP = window.CAPTIONS || [];
    const TOTAL = (window.TTS_TIMING && window.TTS_TIMING.duration) || (CAP.length ? CAP[CAP.length - 1].end + 1.6 : 20);
    try {
      C.applyTheme(SCENE.theme || "terminal-dark", SCENE.palette || "green-up");
      const rs = document.documentElement.style; for (const [k, v] of [["--bg", COL.bg], ["--sub-bg", COL.subBg], ["--sub-text", COL.subText], ["--sub-hi", COL.subHi], ["--edu-bg", COL.panel], ["--edu-text", COL.textMid], ["--edu-line", COL.line]]) rs.setProperty(k, v);
      const issues = V.validate(SCENE, CAP).concat(window.TXMV ? window.TXMV.validate(SCENE, CAP, TOTAL) : []), errs = issues.filter((i) => i.level === "error");
      if (errs.length) throw new Error(errs.map((e) => `${e.path}: ${e.msg} → ${e.fix}`).join("\n"));
      const warns = issues.filter((i) => i.level === "warn"); if (warns.length) console.warn("[validate]\n" + warns.map((w) => `${w.path}: ${w.msg} → ${w.fix}`).join("\n"));
      const m = L.build(SCENE, CAP, TOTAL); enrich(m, SCENE);
      const post = V.check(m); if (post.length) console.warn("[tx-check]\n" + post.map((w) => `${w.path}: ${w.msg} → ${w.fix}`).join("\n"));
      for (const r of (SCENE.plan && SCENE.plan.rows) || []) r.t = L.timeOf(r.at, CAP);
      m.steps = (SCENE.steps || []).map((s) => ({ ...s, t: L.timeOf(s.at, CAP) })).sort((a, b) => a.t - b.t);
      window.__txModel = m;
      const R = resolve(m), ranges = C.prepare(m, R.stAt);
      const cv = document.createElement("canvas"); cv.width = W; cv.height = H; cv.id = "tx-canvas"; document.getElementById("stage").appendChild(cv);
      const ctx = cv.getContext("2d");
      // mascot placement per mode (blended), subtitle lane per mode
      const at0 = (SCENE.mascot && SCENE.mascot.at) || { x: 124, y: 1652, scale: 0.5 };
      const PLACE = { corner: { x: at0.x, y: at0.y, scale: at0.scale ?? 0.5, alpha: 1 }, small: { x: 96, y: 1622, scale: 0.36, alpha: 1 }, hidden: { x: at0.x, y: at0.y + 760, scale: at0.scale ?? 0.5, alpha: 1 }, none: { x: at0.x, y: at0.y + 760, scale: at0.scale ?? 0.5, alpha: 0 } };
      const placeAt = (st) => { const a = PLACE[st.mascot.from] || PLACE.none, b = PLACE[st.mascot.to] || PLACE.none, k = st.mascot.k; return { x: L.lerp(a.x, b.x, k), y: L.lerp(a.y, b.y, k), scale: L.lerp(a.scale, b.scale, k), alpha: L.lerp(a.alpha, b.alpha, k) }; };
      const laneAt = (t) => { const s = R.stAt(t).mascot; return LANES[s.to] || LANES.none; };
      const host = document.getElementById("mascot"), hasMascot = !!(host && SCENE.mascot && SCENE.mascot.cues && window.TXM && (m.mascotMode0 !== "none" || m.EV.some((e) => e.type === "mascot" && e.mode !== "none")));
      const mascot = hasMascot ? window.TXM.create(host, SCENE.mascot, (s) => L.timeOf(s, CAP), TOTAL, { bg: COL.bg }) : null;
      const oc = document.createElement("canvas"); oc.width = W; oc.height = H; const octx = oc.getContext("2d");
      const narr = SCENE.narrator || {};
      const draw = (t) => { t = L.clamp(t, 0, TOTAL); const st = R.stAt(t), g = geom(m, st), P = st.panels, c = octx;
        c.fillStyle = COL.bg; c.fillRect(0, 0, W, H);
        const pl = placeAt(st);
        if (pl.alpha > 0.01 && pl.y < 1900) { const fg = c.createRadialGradient(pl.x, 1660, 10, pl.x, 1660, 260); fg.addColorStop(0, C.rgba(COL.up, 0.15 * pl.alpha)); fg.addColorStop(1, C.rgba(COL.up, 0)); c.fillStyle = fg; c.fillRect(0, 1360, 520, 560); }
        steps(c, m, t); header(c, m, t, P.header ?? 1);
        const bookA = {};
        if (g.bookTop - g.top > 140 && P.chart > 0.02) { c.save(); c.globalAlpha = P.chart; C.draw(c, m, t, g, st, ranges); cards(c, m, t, g, st); c.restore(); I.overlay(c, m, t, g, st, bookA, "chart"); }
        if (g.bookBot - g.bookTop > 8) Object.assign(bookA, B.draw(c, m, t, g, st)); focusDim(c, g, st);
        if (P.toolbar > 0.02 && st.side < 0.5) { c.save(); c.globalAlpha = P.toolbar * (1 - st.side * 2); toolbar(c, t, st); c.restore(); }
        const A = anchors(m, t, g, st, ranges, bookA);
        I.overlay(c, m, t, g, st, A, "full");
        const noFace = 1 - pl.alpha; if (narr.bar !== false && noFace > 0.01) narratorBar(c, m, t, noFace * (narr.bar === true || !mascot ? 1 : 0));
        ctx.clearRect(0, 0, W, H); ctx.drawImage(oc, 0, 0);
        const z = st.zoom; if (z && A[z.target] && z.k > 0.001) zoomPaint(ctx, oc, A, z);
        window.__txAnchors = A;
        if (mascot) window.__txmState = mascot.update(t, A, pl); };
      if (mascot) { const miss = []; for (const c of mascot.cues) if (c.pose === "point" && typeof c.target === "string") { draw(Math.min(TOTAL, c.t + 0.6)); if (!window.__txAnchors[c.target]) miss.push(`${c.at} -> "${c.target}"`); }
        if (miss.length) { console.warn("[txm-check] point targets not on screen (panel hidden?):\n" + miss.join("\n")); document.body.dataset.tmMissing = miss.join(" | "); } }
      const clock = { _t: 0, _q: false, get t() { return this._t; }, set t(v) { this._t = v; if (!this._q) { this._q = true; queueMicrotask(() => { this._q = false; draw(this._t); }); } } };
      tl.fromTo(clock, { t: 0 }, { t: TOTAL, duration: TOTAL, ease: "none", immediateRender: false }, 0);
      captions(tl, CAP, TOTAL, laneAt);
      // education line: on by default; follows the subtitle lane of the mascot mode
      const edu = document.getElementById("edu");
      if (edu) { if (SCENE.edu === false) edu.style.display = "none"; else { const src = m.dataSource || SCENE.source; edu.textContent = (SCENE.edu && SCENE.edu.text) || `${src ? "ข้อมูล: " + src : "ข้อมูลจำลอง"} · เพื่อการศึกษา · ไม่ใช่คำแนะนำการลงทุน`;
        const [lx, lw] = laneAt(0); edu.style.left = lx + "px"; edu.style.width = lw + "px";
        for (const e of m.EV.filter((x) => x.type === "mascot")) { const [x2, w2] = LANES[e.mode] || LANES.none; tl.to(edu, { left: x2, width: w2, duration: 0.6, ease: "power2.inOut", immediateRender: false }, e.t); } } }
      window.__txDraw = draw;
      const fonts = document.fonts && document.fonts.load ? ["700 40px 'IBM Plex Sans Thai'", "600 40px 'IBM Plex Sans Thai'", "500 40px 'IBM Plex Mono'", "600 40px 'IBM Plex Mono'"].map((f) => document.fonts.load(f, "ทดสอบ 0123456789")) : [];
      const ready = Promise.all([...fonts, I.load(SCENE).then((bad) => { if (bad.length) showError("image not found / unreadable: " + bad.join(", ") + "\n→ put the file in assets/ and use a relative path like \"assets/my-chart.png\""); })]).then(() => draw(clock._t)).catch(() => draw(clock._t));
      return { ready };
    } catch (e) { console.error(e); showError(String(e.message || e)); return { ready: Promise.resolve() }; }
  }

  window.TX = { boot, resolve, geom, LAY, PRESETS, PANEL_KEYS, MASCOT_MODES, LANES };
})();
// genhaha:9a081f76eea2
