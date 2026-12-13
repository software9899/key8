// tx-chart.js — THEMES + the chart area of the terminal. window.TXC.
//   THEMES: terminal-dark (default) | paper-light (classroom / whiteboard, high contrast) | ink-green (high-contrast green ink).
//   PALETTES (up / down colours): green-up (default) | red-up (Asian convention: red = up) | cb-safe (blue up / orange down).
//   applyTheme() rewrites the shared COL object in place, so every module that holds COL follows. Scene data never holds hex values
//   for the frame itself; it names tokens (up, down, amber, blue, …).
//   draw(): price pane (grid, watermark/source, series in the chosen chart style, MA / EMA / Bollinger / VWAP, drawings: support /
//   resistance, trend line, Fibonacci retracement, boxes / zones, gap highlight, arrows, text callouts, liquidation line, order lines,
//   markers, high / low, last-price tag + countdown, price axis, legend), volume pane (+ MA), oscillator panes (RSI, MACD, ATR),
//   time axis (clock / 24-7 with dates / daily dates; forex session bands). All functions are pure in (model, t, geometry, state).
(function (G) {
  const L = G.TXL;
  const THEMES = {
    "terminal-dark": { bg: "#0f1216", panel: "#161a20", panel2: "#1b2027", line: "#262c35", grid: "rgba(255,255,255,0.05)", text: "#858d99", textHi: "#e7eaef", textMid: "#cfd4db", ink: "#0d0f12",
      up: "#2ebd85", down: "#f6465d", amber: "#f0b44c", violet: "#a98bf5", blue: "#4f9cf0", cyan: "#3fc2d8", pink: "#e06ac4",
      chip: "#2a303a", track: "#232a33", card: "rgba(14,17,21,0.95)", tag: "rgba(30,35,43,0.92)", legend: "rgba(22,26,32,0.72)", water: "rgba(255,255,255,0.045)", dimRGB: "6,8,11",
      muted: "#4a515c", paper: "#e9edf2", paperInk: "#14171c", paperMid: "#4a515c", paperLow: "#6b7380", hline: "#7fb0ff", stepBg: "#13171c", stepLine: "#20262e", stepOff: "#5b6470", tool: "#7d8692", border: "#353c47", shadow: "rgba(0,0,0,0.6)", subBg: "rgba(8,10,13,0.84)", subText: "#ffffff", subHi: "#f5c451" },
    "paper-light": { bg: "#f3efe6", panel: "#ffffff", panel2: "#f1f3f6", line: "#d9dce2", grid: "rgba(20,24,30,0.07)", text: "#566070", textHi: "#11151b", textMid: "#2c323b", ink: "#ffffff",
      up: "#0e8a5c", down: "#d3243c", amber: "#b25f06", violet: "#6d4fd6", blue: "#1f66d1", cyan: "#0b7f94", pink: "#b8338f",
      chip: "#e6e9ee", track: "#e3e6eb", card: "rgba(255,255,255,0.97)", tag: "rgba(255,255,255,0.95)", legend: "rgba(255,255,255,0.86)", water: "rgba(20,24,30,0.05)", dimRGB: "236,232,224",
      muted: "#9aa1ab", paper: "#fff6dc", paperInk: "#14171c", paperMid: "#4a515c", paperLow: "#6b7380", hline: "#1f66d1", stepBg: "#ffffff", stepLine: "#d9dce2", stepOff: "#9aa1ab", tool: "#6b7380", border: "#c3c8d0", shadow: "rgba(40,30,10,0.16)", subBg: "rgba(255,255,255,0.94)", subText: "#11151b", subHi: "#b25f06" },
    "ink-green": { bg: "#020805", panel: "#06110a", panel2: "#0a1a10", line: "#1b3a26", grid: "rgba(120,255,170,0.07)", text: "#7cc898", textHi: "#e2ffec", textMid: "#b4ecc8", ink: "#021006",
      up: "#39f08a", down: "#ff6b6b", amber: "#e8ff6a", violet: "#b9a4ff", blue: "#6ad0ff", cyan: "#4ff0d8", pink: "#ff8ad8",
      chip: "#12301d", track: "#0f2618", card: "rgba(3,12,7,0.96)", tag: "rgba(6,20,12,0.94)", legend: "rgba(6,17,10,0.8)", water: "rgba(120,255,170,0.05)", dimRGB: "1,6,3",
      muted: "#3e6a4e", paper: "#e2ffec", paperInk: "#021006", paperMid: "#1e4a2e", paperLow: "#3e6a4e", hline: "#6ad0ff", stepBg: "#06110a", stepLine: "#1b3a26", stepOff: "#3e6a4e", tool: "#7cc898", border: "#2a5a3a", shadow: "rgba(0,0,0,0.7)", subBg: "rgba(2,10,5,0.9)", subText: "#e2ffec", subHi: "#e8ff6a" },
  };
  const PALETTES = { "green-up": null, "red-up": "swap", "cb-safe": { "terminal-dark": ["#4f9cf0", "#f08a3c"], "paper-light": ["#1f5fc9", "#c25400"], "ink-green": ["#6ad0ff", "#ffad5c"] } };
  const COL = { ...THEMES["terminal-dark"] };
  function applyTheme(theme = "terminal-dark", palette = "green-up") {
    const T = THEMES[theme] || THEMES["terminal-dark"]; Object.assign(COL, T);
    const p = PALETTES[palette];
    if (p === "swap") { COL.up = T.down; COL.down = T.up; } else if (p && p[theme]) { COL.up = p[theme][0]; COL.down = p[theme][1]; }
    COL.theme = theme; COL.palette = palette; return COL;
  }
  const MONO = "'IBM Plex Mono', monospace", TH = "'IBM Plex Sans Thai', sans-serif";
  const F = (w, px, fam) => `${w} ${px}px ${fam}`;
  const SLOTS = 42, MARGIN = 5;
  const rgba = (hex, a) => { if (!hex || hex[0] !== "#") return hex; const n = parseInt(hex.slice(1), 16); return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`; };
  const STYLES = ["candles", "heikin", "line", "area", "ohlc"];

  // ---- horizontal view: which candles are on screen and where ----
  function headG(m, t) { const r = m.R(t), ci = Math.min(m.NV - 1, Math.max(0, Math.floor(r / m.cs))); return m.Hh + ci - 1 + L.ease((r - ci * m.cs) / 0.35); }
  function view(m, t, Gm) {
    const MG = m.M.rightPad ?? MARGIN, slots = m.M.slots ?? SLOTS, w = (Gm.plotR - Gm.plotL) / slots, head = headG(m, t), fi = m.formingIndex(t);
    const xg = (g) => Gm.plotR - (MG + 0.5) * w - (head - g) * w;
    const gA = Math.max(0, Math.floor(head - (slots - MG)) - 1);
    return { w, head, fi, xg, gA };
  }
  const gOfRef = (m, o) => (o.i != null ? o.i : m.Hh + (o.c ?? 0));
  const pOfRef = (m, o) => { if (o.p != null) return o.p; const g = L.clamp(gOfRef(m, o), 0, m.N - 1); return o.on === "low" ? m.Lo[g] : o.on === "open" ? m.O[g] : o.on === "close" ? m.C[g] : m.Hi[g]; };

  // ---- vertical ranges: computed for every video frame once, smoothed (fast to grow, slow to shrink) ----
  function prepare(m, stAt) {
    const FPS = 30, NF = Math.ceil(m.TOTAL * FPS) + 2, dummy = { plotL: 0, plotR: 1000 };
    const lo = new Float64Array(NF), hi = new Float64Array(NF), vmax = new Float64Array(NF), mmax = new Float64Array(NF), amax = new Float64Array(NF);
    let cl, ch, cv, cm, ca;
    for (let f = 0; f < NF; f++) {
      const t = f / FPS, st = stAt(t), v = view(m, t, dummy);
      let a = Infinity, b = -Infinity, vm = 1e-9, mm = 1e-9, am = 1e-9;
      for (let g = v.gA; g <= v.fi; g++) { const cd = m.candle(g, t); a = Math.min(a, cd.l); b = Math.max(b, cd.h); vm = Math.max(vm, cd.v);
        for (const id in st.vis) { const s = st.vis[id]; if (s.a < 0.25) continue; const ty = m.ind[id].def.type;
          if (ty === "bb") { const r = m.indAt(id, g, t); if (r) { a = Math.min(a, r.lo); b = Math.max(b, r.up); } }
          if (ty === "macd") { const r = m.indAt(id, g, t); if (r) mm = Math.max(mm, Math.abs(r.macd), Math.abs(r.signal), Math.abs(r.hist)); }
          if (ty === "atr") { const r = m.indAt(id, g, t); if (r) am = Math.max(am, r.v); } } }
      for (const p of st.prices) { a = Math.min(a, p); b = Math.max(b, p); }
      const pd = m.M.pad || [0.09, 0.09], span = Math.max(b - a, m.tick * 10); b += span * pd[0] + m.tick * 2; a -= span * pd[1] + m.tick * 2;
      if (f === 0) { cl = a; ch = b; cv = vm; cm = mm; ca = am; }
      else { ch += (b - ch) * (b > ch ? 0.3 : 0.06); cl += (a - cl) * (a < cl ? 0.3 : 0.06); cv += (vm - cv) * (vm > cv ? 0.3 : 0.05); cm += (mm - cm) * (mm > cm ? 0.3 : 0.05); ca += (am - ca) * (am > ca ? 0.3 : 0.05); }
      lo[f] = cl; hi[f] = ch; vmax[f] = cv * 1.12; mmax[f] = cm * 1.15; amax[f] = ca * 1.15;
    }
    const pick = (A, t) => { const x = L.clamp(t * FPS, 0, NF - 1), i = Math.floor(x), j = Math.min(NF - 1, i + 1); return L.lerp(A[i], A[j], x - i); };
    return (t) => ({ lo: pick(lo, t), hi: pick(hi, t), vmax: pick(vmax, t), mmax: pick(mmax, t), amax: pick(amax, t) });
  }

  function niceStep(span, n) { const raw = span / Math.max(1, n), e = Math.pow(10, Math.floor(Math.log10(raw))); for (const s of [1, 2, 2.5, 5, 10]) if (s * e >= raw) return s * e; return 10 * e; }
  // time labels: creator data times, else a synthetic clock (hypothetical) in the market's axis format
  const TH_MON = ["ม.ค.", "ก.พ.", "มี.ค.", "เม.ย.", "พ.ค.", "มิ.ย.", "ก.ค.", "ส.ค.", "ก.ย.", "ต.ค.", "พ.ย.", "ธ.ค."];
  const pad2 = (x) => String(x).padStart(2, "0");
  function timeInfo(m, g) {
    const raw = m.TT[g];
    if (raw != null) { const d = new Date(typeof raw === "number" ? (raw < 1e12 ? raw * 1000 : raw) : String(raw).replace(" ", "T"));
      if (!isFinite(d)) return { text: String(raw), day: false };
      const intraday = (m.M.axis || "clock") !== "date" && /[T ]\d/.test(String(raw)) || typeof raw === "number" && m.M.axis !== "date";
      return intraday ? { text: `${pad2(d.getHours())}:${pad2(d.getMinutes())}`, day: d.getHours() === 0 && d.getMinutes() === 0, date: `${d.getDate()} ${TH_MON[d.getMonth()]}` } : { text: `${d.getDate()} ${TH_MON[d.getMonth()]}`, day: d.getDate() === 1, date: `${d.getDate()} ${TH_MON[d.getMonth()]}` }; }
    const mins = (m.M.clockStart ?? 600) + (g - m.Hh) * (m.M.candleMinutes ?? 5);
    if (m.M.axis === "date") { const d = new Date(Date.UTC(2026, 0, 5) + Math.round(mins / 1440) * 86400000); return { text: `${d.getUTCDate()} ${TH_MON[d.getUTCMonth()]}`, day: d.getUTCDate() === 1 }; }
    const hh = ((Math.floor(mins / 60) % 24) + 24) % 24, mm = ((mins % 60) + 60) % 60, day = Math.floor(mins / 1440);
    const d = new Date(Date.UTC(2026, 0, 12) + day * 86400000);
    return { text: `${pad2(hh)}:${pad2(mm)}`, day: hh === 0 && mm === 0, date: `${d.getUTCDate()} ${TH_MON[d.getUTCMonth()]}`, hour: hh + mm / 60 };
  }
  const clock = (m, g) => timeInfo(m, g).text;

  function roundRect(ctx, x, y, w, h, r) { r = Math.max(0, Math.min(r, w / 2, h / 2)); ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }
  function tag(ctx, x, y, text, bg, fg = COL.ink, px = 20, fam = MONO, padX = 8) { ctx.font = F(600, px, fam); ctx.textAlign = "left"; const w = ctx.measureText(text).width + padX * 2, h = px + 10;
    ctx.fillStyle = bg; roundRect(ctx, x, y - h / 2, w, h, 4); ctx.fill(); ctx.fillStyle = fg; ctx.textBaseline = "middle"; ctx.fillText(text, x + padX, y + 1); return w; }
  function poly(ctx, pts) { if (pts.length < 2) return; ctx.lineJoin = "round"; ctx.beginPath(); pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.stroke(); }
  function arrowHead(ctx, x, y, ang, s, col) { ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - s * Math.cos(ang - 0.45), y - s * Math.sin(ang - 0.45)); ctx.lineTo(x - s * Math.cos(ang + 0.45), y - s * Math.sin(ang + 0.45)); ctx.closePath(); ctx.fill(); }
  const colOf = (c, d) => (c ? COL[c] || c : d);

  // ---- one chart style: candles | heikin | line | area | ohlc ----
  function series(ctx, m, t, v, yP, style, a, Gm) {
    if (a <= 0.01) return; ctx.save(); ctx.globalAlpha *= a; const bw = Math.max(3, v.w * 0.68), cdOf = style === "heikin" ? m.haCandle : m.candle;
    if (style === "line" || style === "area") { const pts = []; for (let g = v.gA; g <= v.fi; g++) pts.push([v.xg(g), yP(m.candle(g, t).c)]);
      if (style === "area" && pts.length > 1) { const gr = ctx.createLinearGradient(0, Gm.priceTop, 0, Gm.priceBot); gr.addColorStop(0, rgba(COL.blue, 0.32)); gr.addColorStop(1, rgba(COL.blue, 0.02)); ctx.fillStyle = gr;
        ctx.beginPath(); pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.lineTo(pts[pts.length - 1][0], Gm.priceBot); ctx.lineTo(pts[0][0], Gm.priceBot); ctx.closePath(); ctx.fill(); }
      ctx.strokeStyle = COL.blue; ctx.lineWidth = 3.2; poly(ctx, pts); const lp = pts[pts.length - 1]; if (lp) { ctx.fillStyle = COL.blue; ctx.beginPath(); ctx.arc(lp[0], lp[1], 6, 0, 7); ctx.fill(); } ctx.restore(); return; }
    for (let g = v.gA; g <= v.fi; g++) { const cd = cdOf(g, t), x = v.xg(g); if (x < Gm.plotL - v.w || x > Gm.plotR + v.w) continue; const up = cd.c >= cd.o, col = up ? COL.up : COL.down; ctx.strokeStyle = col; ctx.fillStyle = col;
      if (style === "ohlc") { const xx = Math.round(x) + 0.5; ctx.lineWidth = 2.6; ctx.beginPath(); ctx.moveTo(xx, yP(cd.h)); ctx.lineTo(xx, yP(cd.l)); ctx.moveTo(xx - bw / 2, yP(cd.o)); ctx.lineTo(xx, yP(cd.o)); ctx.moveTo(xx, yP(cd.c)); ctx.lineTo(xx + bw / 2, yP(cd.c)); ctx.stroke(); continue; }
      ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(Math.round(x) + 0.5, yP(cd.h)); ctx.lineTo(Math.round(x) + 0.5, yP(cd.l)); ctx.stroke();
      const y0 = yP(Math.max(cd.o, cd.c)), y1 = yP(Math.min(cd.o, cd.c)); ctx.fillRect(Math.round(x - bw / 2), y0, Math.round(bw), Math.max(2, y1 - y0)); }
    ctx.restore();
  }

  // ---- main draw ----
  function draw(ctx, m, t, Gm, st, R) {
    const v = view(m, t, Gm), r = R(t), { plotL, plotR, axisX, x1 } = Gm;
    const yP = (p) => Gm.priceTop + ((r.hi - p) / (r.hi - r.lo)) * (Gm.priceBot - Gm.priceTop);
    const last = m.priceAt(t), lt = m.lastTick(t), fc = m.candle(v.fi, t);
    ctx.save();
    ctx.fillStyle = COL.panel; ctx.fillRect(Gm.x0, Gm.top, Gm.x1 - Gm.x0, Gm.timeBot - Gm.top);
    // ---- price pane grid + axis labels ----
    const step = niceStep(r.hi - r.lo, (Gm.priceBot - Gm.priceTop) / 78);
    ctx.font = F(500, 19, MONO); ctx.textBaseline = "middle";
    const tagYs = [L.clamp(yP(last), Gm.priceTop + 15, Gm.priceBot - 40) + 12, ...st.lines.filter((o) => o.a > 0.3).map((o) => yP(o.price))];
    const gdec = Math.min(m.dec, Math.max(0, -Math.floor(Math.log10(step) + 1e-9)));
    for (let p = Math.ceil(r.lo / step) * step; p <= r.hi; p += step) { const y = Math.round(yP(p)) + 0.5; if (y < Gm.priceTop + 6 || y > Gm.priceBot - 6) continue; const hidden = tagYs.some((ty) => Math.abs(ty - y) < 26);
      ctx.strokeStyle = COL.grid; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(plotL, y); ctx.lineTo(plotR, y); ctx.stroke();
      if (!hidden) { ctx.fillStyle = COL.text; ctx.fillText(L.fmtP(p, Math.max(gdec, m.dec > 2 ? m.dec - 1 : gdec)), axisX + 8, y); } }
    const labelEvery = m.M.labelEvery ?? 6;
    // forex-style session bands (hypothetical clock, approximate hours) under the candles
    if (m.M.sessions && m.M.sessionsBand !== false && m.M.axis !== "date") for (let g = v.gA; g <= v.fi + 6; g++) { const ti = timeInfo(m, g); if (ti.hour == null) break;
      m.M.sessions.forEach((s, j) => { if (ti.hour >= s.from && ti.hour < s.to) { const x = v.xg(g); ctx.fillStyle = rgba([COL.violet, COL.blue, COL.amber][j % 3], 0.05); ctx.fillRect(x - v.w / 2, Gm.priceTop + 76 + j * 10, v.w + 0.5, 8); } }); }
    ctx.strokeStyle = COL.grid;
    for (let g = v.gA - 6; g <= v.fi + (m.M.rightPad ?? MARGIN); g++) { if ((g - m.Hh) % labelEvery) continue; const x = Math.round(v.xg(g)) + 0.5; if (x < plotL || x > plotR) continue;
      ctx.beginPath(); ctx.moveTo(x, Gm.priceTop); ctx.lineTo(x, Gm.timeTop); ctx.stroke(); }
    ctx.strokeStyle = COL.line; ctx.lineWidth = 1.5;
    for (const y of [Gm.priceBot, ...(Gm.volH > 2 ? [Gm.volBot] : []), ...Gm.subs.map((s) => s.bot)]) { ctx.beginPath(); ctx.moveTo(Gm.x0, y); ctx.lineTo(Gm.x1, y); ctx.stroke(); }
    ctx.beginPath(); ctx.moveTo(axisX, Gm.top); ctx.lineTo(axisX, Gm.timeBot); ctx.stroke();

    // ---- clip to the plot for series ----
    ctx.save(); ctx.beginPath(); ctx.rect(plotL, Gm.priceTop, plotR - plotL, Gm.priceBot - Gm.priceTop); ctx.clip();
    ctx.textAlign = "center"; ctx.fillStyle = COL.water; ctx.font = F(700, 86, TH); ctx.fillText(m.waterText, (plotL + plotR) / 2, (Gm.priceTop + Gm.priceBot) / 2 - 10);
    ctx.font = F(600, 30, MONO); ctx.fillText(`${m.pair} · ${m.M.tfLabel}`, (plotL + plotR) / 2, (Gm.priceTop + Gm.priceBot) / 2 + 58); ctx.textAlign = "left";

    for (const d of st.drawings) if (d.type === "posTool") drawPosTool(ctx, m, t, Gm, v, yP, d, "zones");
    for (const d of st.drawings) if (d.type === "zone") drawZone(ctx, m, t, Gm, v, yP, d, "fill");
    for (const d of st.drawings) if (d.type === "box" || d.type === "gap") drawBox(ctx, m, t, Gm, v, yP, d, "fill");
    for (const d of st.drawings) if (d.type === "fib") drawFib(ctx, m, t, Gm, v, yP, d, "fill");

    const revealClip = (s, fn) => { ctx.save(); ctx.beginPath(); ctx.rect(plotL, Gm.priceTop - 5, (plotR - plotL) * L.easeOut(s.rev) + 2, Gm.timeBot); ctx.clip(); ctx.globalAlpha = s.a; fn(); ctx.restore(); };
    for (const id in st.vis) { const s = st.vis[id], d = m.ind[id].def; if (s.a <= 0.01 || d.type !== "bb") continue;
      revealClip(s, () => { const up = [], lo = [], mid = []; for (let g = v.gA; g <= v.fi; g++) { const q = m.indAt(id, g, t); if (!q) continue; const x = v.xg(g); up.push([x, yP(q.up)]); lo.push([x, yP(q.lo)]); mid.push([x, yP(q.mid)]); }
        if (!up.length) return; const c = colOf(d.color, COL.blue); ctx.fillStyle = rgba(c, 0.08); ctx.beginPath(); up.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); for (let i = lo.length - 1; i >= 0; i--) ctx.lineTo(lo[i][0], lo[i][1]); ctx.closePath(); ctx.fill();
        ctx.lineWidth = 2; ctx.strokeStyle = rgba(c, 0.85); for (const pts of [up, lo]) poly(ctx, pts); ctx.setLineDash([6, 5]); ctx.strokeStyle = rgba(c, 0.6); poly(ctx, mid); ctx.setLineDash([]); }); }
    // series: cross-fade between chart styles
    const cs = st.chartStyle || { from: "candles", to: "candles", k: 1 };
    if (cs.from !== cs.to && cs.k < 1) series(ctx, m, t, v, yP, cs.from, 1 - cs.k, Gm);
    series(ctx, m, t, v, yP, cs.to, cs.from !== cs.to ? cs.k : 1, Gm);
    const bw = Math.max(3, v.w * 0.68);
    for (const id in st.vis) { const s = st.vis[id], d = m.ind[id].def; if (s.a <= 0.01 || !["ma", "ema", "vwap"].includes(d.type)) continue;
      revealClip(s, () => { const pts = []; for (let g = v.gA; g <= v.fi; g++) { const q = m.indAt(id, g, t); if (q) pts.push([v.xg(g), yP(q.v)]); } ctx.strokeStyle = colOf(d.color, COL.amber); ctx.lineWidth = d.width || (d.type === "vwap" ? 2.8 : 2.2); if (d.type === "vwap") ctx.setLineDash([12, 6]); poly(ctx, pts); ctx.setLineDash([]); }); }
    // drawings over the series
    for (const d of st.drawings) {
      if (d.type === "trendline") { const k = L.easeOut(L.prog(t, d.t, d.dur || 1.0)) * d.a; if (k <= 0) continue; const xa = v.xg(gOfRef(m, d.from)), ya = yP(pOfRef(m, d.from)), xb0 = v.xg(gOfRef(m, d.to)), yb0 = yP(pOfRef(m, d.to));
        const ext = d.extend ?? 0.6, xb = xb0 + (xb0 - xa) * ext * k, yb = yb0 + (yb0 - ya) * ext * k, xe = L.lerp(xa, xb, Math.min(1, k)), ye = L.lerp(ya, yb, Math.min(1, k)), c = colOf(d.color, COL.textMid);
        ctx.globalAlpha = d.a; ctx.strokeStyle = c; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(xa, ya); ctx.lineTo(xe, ye); ctx.stroke();
        for (const [hx, hy] of [[xa, ya], [xe, ye]]) { ctx.fillStyle = COL.panel; ctx.beginPath(); ctx.arc(hx, hy, 6, 0, 7); ctx.fill(); ctx.stroke(); }
        if (d.label && k > 0.6) { ctx.globalAlpha = d.a * L.prog(k, 0.6, 0.4); tag(ctx, L.clamp(xe - 220, plotL + 8, plotR - 330), ye - 30, d.label, COL.tag, c, 22, TH); }
        d.box = { x: Math.min(xa, xe) - 6, y: Math.min(ya, ye) - 6, w: Math.abs(xe - xa) + 12, h: Math.abs(ye - ya) + 12 }; ctx.globalAlpha = 1; }
      if (d.type === "hline" || d.type === "liq") { const k = L.easeOut(L.prog(t, d.t, d.dur || 0.8)) * d.a; if (k <= 0) continue; const y = Math.round(yP(d.price)) + 0.5;
        const c = colOf(d.color, d.type === "liq" ? COL.down : d.kind === "support" ? COL.up : d.kind === "resistance" ? COL.down : COL.hline);
        ctx.globalAlpha = d.a; ctx.strokeStyle = c; ctx.lineWidth = d.type === "liq" ? 3.5 : d.kind ? 3 : 2; if (d.type === "liq") ctx.setLineDash([14, 8]);
        ctx.beginPath(); ctx.moveTo(plotL, y); ctx.lineTo(L.lerp(plotL, plotR, k), y); ctx.stroke(); ctx.setLineDash([]);
        if (d.type === "liq") { ctx.fillStyle = rgba(COL.down, 0.12); ctx.fillRect(plotL, y, (plotR - plotL) * k, (m.longLiq(d) ? 1 : -1) * 26); }
        const lab = d.label || (d.kind === "support" ? "แนวรับ" : d.kind === "resistance" ? "แนวต้าน" : "");
        if (lab && k > 0.5) { ctx.globalAlpha = d.a * L.prog(k, 0.5, 0.5); const ty = y - 44 < Gm.priceTop + 76 ? y + 26 : y - 24; const w = tag(ctx, plotL + 12, ty, lab, COL.tag, c, 22, TH); d.box = { x: plotL + 12, y: ty - 17, w, h: 34 }; } ctx.globalAlpha = 1; }
      if (d.type === "arrow") drawArrow(ctx, m, t, Gm, v, yP, d);
    }
    // markers: entries / exits / market average
    for (const mk of st.markers) { const a = mk.a; if (a <= 0) continue; const x = v.xg(mk.g), cd = m.candle(mk.g, t), below = mk.dir === "up";
      const y = below ? yP(cd.l) + 16 : yP(cd.h) - 16, k = L.easeBack(L.prog(t, mk.t, 0.45)); ctx.globalAlpha = a; ctx.fillStyle = mk.color;
      ctx.beginPath(); const s = 11 * k; if (below) { ctx.moveTo(x, y - s); ctx.lineTo(x + s, y + s * 0.9); ctx.lineTo(x - s, y + s * 0.9); } else { ctx.moveTo(x, y + s); ctx.lineTo(x + s, y - s * 0.9); ctx.lineTo(x - s, y - s * 0.9); } ctx.closePath(); ctx.fill();
      if (k > 0.5) { ctx.font = F(600, 22, TH); const tw = ctx.measureText(mk.text).width + 16; const tx = L.clamp(x - tw / 2, plotL + 4, plotR - tw - 4), ty = below ? y + 32 : y - 32; tag(ctx, tx, ty, mk.text, mk.color, COL.ink, 22, TH); mk.box = { x: Math.min(x - 14, tx), y: Math.min(y - 14, ty - 16), w: Math.max(x + 14, tx + tw) - Math.min(x - 14, tx), h: Math.abs(ty - y) + 32 }; } ctx.globalAlpha = 1; }
    if (m.M.hiLo !== false) { let hg = v.gA, lg = v.gA, hv = -Infinity, lv = Infinity; for (let g = v.gA; g <= v.fi; g++) { const x = v.xg(g); if (x < plotL + 10 || x > plotR) continue; const cd = m.candle(g, t); if (cd.h > hv) { hv = cd.h; hg = g; } if (cd.l < lv) { lv = cd.l; lg = g; } }
      ctx.font = F(500, 18, MONO); ctx.fillStyle = COL.textMid; ctx.strokeStyle = COL.textMid; ctx.lineWidth = 1.2;
      for (const [g, p, dy] of [[hg, hv, -10], [lg, lv, 12]]) { const x = v.xg(g), y = yP(p) + dy, left = x > (plotL + plotR) / 2, txt = L.fmtP(p, m.dec), tw = ctx.measureText(txt).width;
        ctx.beginPath(); ctx.moveTo(x + (left ? -4 : 4), y); ctx.lineTo(x + (left ? -24 : 24), y); ctx.stroke(); ctx.fillText(txt, left ? x - 28 - tw : x + 28, y); } }
    for (const d of st.drawings) if (d.type === "posTool") drawPosTool(ctx, m, t, Gm, v, yP, d, "labels");
    for (const d of st.drawings) if (d.type === "zone") drawZone(ctx, m, t, Gm, v, yP, d, "labels");
    for (const d of st.drawings) if (d.type === "box" || d.type === "gap") drawBox(ctx, m, t, Gm, v, yP, d, "labels");
    for (const d of st.drawings) if (d.type === "fib") drawFib(ctx, m, t, Gm, v, yP, d, "labels");
    for (const d of st.drawings) if (d.type === "callout") drawCallout(ctx, m, t, Gm, v, yP, d);
    ctx.restore();
    ctx.save(); ctx.beginPath(); ctx.rect(Gm.x0, Gm.priceTop, Gm.x1 - Gm.x0, Gm.priceBot - Gm.priceTop); ctx.clip();
    const upCol = fc.c >= fc.o ? COL.up : COL.down, ly = yP(last);
    ctx.setLineDash([4, 4]); ctx.strokeStyle = rgba(upCol, 0.85); ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(plotL, Math.round(ly) + 0.5); ctx.lineTo(axisX, Math.round(ly) + 0.5); ctx.stroke(); ctx.setLineDash([]);
    for (const o of st.lines) drawOrderLine(ctx, m, t, Gm, yP, o);
    for (const fl of st.flashes) { const k = L.prog(t, fl.t, 0.9); if (k <= 0 || k >= 1) continue; const x = v.xg(fl.g), y = yP(fl.p);
      ctx.strokeStyle = rgba(fl.color, 1 - k); ctx.lineWidth = 4 * (1 - k) + 1; ctx.beginPath(); ctx.arc(x, y, 10 + 70 * L.easeOut(k), 0, 7); ctx.stroke();
      ctx.fillStyle = rgba(fl.color, 0.35 * (1 - k)); ctx.fillRect(plotL, y - 3 - 6 * (1 - k), plotR - plotL, 6 + 12 * (1 - k));
      ctx.fillStyle = rgba(fl.color, 0.9 * (1 - k)); ctx.beginPath(); ctx.arc(x, y, 9, 0, 7); ctx.fill(); }
    { const txt = L.fmtP(lt.p, m.dec); ctx.font = F(600, 22, MONO); const w = x1 - axisX - 2, h = 32, y = L.clamp(ly, Gm.priceTop + 15, Gm.priceBot - 40);
      ctx.fillStyle = upCol; roundRect(ctx, axisX + 1, y - h / 2, w, h, 4); ctx.fill(); ctx.fillStyle = "#ffffff"; ctx.textBaseline = "middle"; ctx.fillText(txt, axisX + 7, y + 1);
      const frac = fc.frac ?? 1, rem = Math.max(0, Math.round((1 - frac) * Math.min(m.M.candleMinutes ?? 5, 240) * 60));
      const blocked = st.lines.some((o) => o.a > 0.2 && Math.abs(yP(o.price) - (y + h / 2 + 13)) < 30);
      if (!blocked && !fc.done) { ctx.fillStyle = rgba(upCol, 0.55); roundRect(ctx, axisX + 1, y + h / 2 + 1, w, 24, 3); ctx.fill();
        ctx.font = F(500, 17, MONO); ctx.fillStyle = "#ffffff"; ctx.fillText(rem >= 3600 ? `${Math.floor(rem / 3600)}:${pad2(Math.floor(rem / 60) % 60)}:${pad2(rem % 60)}` : `${pad2(Math.floor(rem / 60))}:${pad2(rem % 60)}`, axisX + 12, y + h / 2 + 14); } }
    ctx.restore();

    // legend (top-left of the price pane)
    { let y = Gm.priceTop + 18; const x0 = plotL + 10; ctx.textBaseline = "middle"; ctx.fillStyle = COL.legend; ctx.fillRect(plotL, Gm.priceTop, Math.min(640, plotR - plotL), 72);
      const pair = (lab, val, col, x) => { ctx.font = F(600, 18, TH); ctx.fillStyle = COL.text; ctx.fillText(lab, x, y); x += ctx.measureText(lab).width + 6; ctx.font = F(500, 18, MONO); ctx.fillStyle = col; ctx.fillText(val, x, y); x += ctx.measureText(val).width + 16; return x; };
      const cc = fc.c >= fc.o ? COL.up : COL.down; let x = x0;
      x = pair("เปิด", L.fmtP(fc.o, m.dec), cc, x); x = pair("สูง", L.fmtP(fc.h, m.dec), cc, x); x = pair("ต่ำ", L.fmtP(fc.l, m.dec), cc, x); if (x < plotR - 150) x = pair("ปิด", L.fmtP(lt.p, m.dec), cc, x);
      y += 28; x = x0;
      for (const id in st.vis) { const s = st.vis[id], d = m.ind[id].def; if (s.a <= 0.01 || L.IND_TYPES[d.type].pane !== "main") continue; const q = m.indAt(id, v.fi, t); if (!q) continue;
        const lab = d.label || L.IND_TYPES[d.type].label({ ...L.IND_TYPES[d.type].defaults, ...d }); const val = d.type === "bb" ? `${L.fmtP(q.up, m.dec)} ${L.fmtP(q.lo, m.dec)}` : L.fmtP(q.v, m.dec);
        ctx.font = F(600, 18, MONO); const need = ctx.measureText(lab + " " + val).width + 24; if (x + need > plotR - 10 && x > x0) { y += 26; x = x0; }
        const xx = x - 16 * (1 - L.easeOut(s.rev)); ctx.globalAlpha = s.a; ctx.fillStyle = colOf(d.color, COL.amber); ctx.fillText(lab, xx, y); const lw = ctx.measureText(lab).width; ctx.font = F(500, 18, MONO); ctx.fillText(val, xx + lw + 8, y); ctx.globalAlpha = 1; x += need; } }

    // ---- volume pane ----
    if (Gm.volH > 4) { const id = Object.keys(m.ind).find((k) => m.ind[k].def.type === "vol"), s = st.vis[id] || { a: 1, rev: 1 }; const top = Gm.priceBot, bot = Gm.volBot, h = bot - top - 6;
      ctx.save(); ctx.beginPath(); ctx.rect(plotL, top, plotR - plotL, bot - top); ctx.clip(); ctx.globalAlpha = s.a;
      const yv = (val) => bot - (val / r.vmax) * h;
      for (let g = v.gA; g <= v.fi; g++) { const cd = m.candle(g, t), x = v.xg(g); ctx.fillStyle = rgba(cd.c >= cd.o ? COL.up : COL.down, 0.7); const y = yv(cd.v); ctx.fillRect(Math.round(x - bw / 2), y, Math.round(bw), bot - y); }
      const pts = []; for (let g = v.gA; g <= v.fi; g++) { const q = m.indAt(id, g, t); if (q && q.ma != null) pts.push([v.xg(g), yv(q.ma)]); } ctx.strokeStyle = colOf(m.ind[id].def.color, COL.cyan); ctx.lineWidth = 2; poly(ctx, pts);
      ctx.restore();
      const q = m.indAt(id, v.fi, t); ctx.globalAlpha = s.a; ctx.textBaseline = "middle"; ctx.font = F(600, 17, TH); ctx.fillStyle = COL.text; ctx.fillText("ปริมาณ", plotL + 10, top + 15);
      ctx.font = F(500, 17, MONO); ctx.fillStyle = (fc.c >= fc.o ? COL.up : COL.down); ctx.fillText(L.fmtVol(q.v), plotL + 76, top + 15); if (q.ma != null) { ctx.fillStyle = colOf(m.ind[id].def.color, COL.cyan); ctx.fillText(`MA(${m.ind[id].p.ma}) ${L.fmtVol(q.ma)}`, plotL + 170, top + 15); }
      ctx.fillStyle = COL.text; ctx.fillText(L.fmtVol(r.vmax * 0.8), axisX + 8, yv(r.vmax * 0.8)); ctx.globalAlpha = 1; }

    // ---- oscillator sub-panes ----
    for (const sp of Gm.subs) { if (sp.bot - sp.top < 6) continue; const s = st.vis[sp.id], d = m.ind[sp.id].def, top = sp.top + 4, bot = sp.bot - 4;
      ctx.save(); ctx.beginPath(); ctx.rect(Gm.x0, sp.top, Gm.x1 - Gm.x0, sp.bot - sp.top); ctx.clip(); ctx.globalAlpha = s.a; ctx.textBaseline = "middle";
      const reveal = () => { ctx.save(); ctx.beginPath(); ctx.rect(plotL, sp.top, (plotR - plotL) * L.easeOut(s.rev), sp.bot - sp.top); ctx.clip(); };
      if (d.type === "rsi") { const yr = (val) => bot - (val / 100) * (bot - top);
        ctx.fillStyle = rgba(COL.violet, 0.07); ctx.fillRect(plotL, yr(70), plotR - plotL, yr(30) - yr(70)); ctx.setLineDash([5, 5]); ctx.strokeStyle = rgba(COL.textMid, 0.35); ctx.lineWidth = 1;
        for (const lv of [70, 30]) { ctx.beginPath(); ctx.moveTo(plotL, yr(lv)); ctx.lineTo(plotR, yr(lv)); ctx.stroke(); ctx.font = F(500, 17, MONO); ctx.fillStyle = COL.text; ctx.fillText(String(lv), axisX + 8, yr(lv)); } ctx.setLineDash([]);
        reveal(); const pts = []; for (let g = v.gA; g <= v.fi; g++) { const q = m.indAt(sp.id, g, t); if (q) pts.push([v.xg(g), yr(q.v)]); } ctx.strokeStyle = colOf(d.color, COL.violet); ctx.lineWidth = 2.2; poly(ctx, pts); ctx.restore();
        const q = m.indAt(sp.id, v.fi, t); ctx.font = F(600, 17, MONO); ctx.fillStyle = colOf(d.color, COL.violet); ctx.fillText(`RSI(${m.ind[sp.id].p.n}) ${q ? q.v.toFixed(2) : "-"}`, plotL + 10, sp.top + 16); }
      if (d.type === "macd") { const mid = (top + bot) / 2, ym = (val) => mid - (val / r.mmax) * ((bot - top) / 2), dd = Math.max(2, m.dec + 1);
        ctx.strokeStyle = rgba(COL.textMid, 0.25); ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(plotL, mid); ctx.lineTo(plotR, mid); ctx.stroke();
        reveal(); const a1 = [], a2 = []; for (let g = v.gA; g <= v.fi; g++) { const q = m.indAt(sp.id, g, t); if (!q) continue; const x = v.xg(g); ctx.fillStyle = rgba(q.hist >= 0 ? COL.up : COL.down, 0.7); const y = ym(q.hist); ctx.fillRect(Math.round(x - bw / 2), Math.min(y, mid), Math.round(bw), Math.abs(y - mid)); a1.push([x, ym(q.macd)]); a2.push([x, ym(q.signal)]); }
        ctx.lineWidth = 2; ctx.strokeStyle = colOf(d.color, COL.blue); poly(ctx, a1); ctx.strokeStyle = colOf(d.color2, COL.amber); poly(ctx, a2); ctx.restore();
        const q = m.indAt(sp.id, v.fi, t), p = m.ind[sp.id].p; ctx.font = F(600, 17, MONO); let x = plotL + 10;
        for (const [lab, col] of [[`MACD(${p.fast},${p.slow},${p.signal})`, COL.text], [q ? q.macd.toFixed(dd) : "-", colOf(d.color, COL.blue)], [q ? q.signal.toFixed(dd) : "-", colOf(d.color2, COL.amber)]]) { ctx.fillStyle = col; ctx.fillText(lab, x, sp.top + 16); x += ctx.measureText(lab).width + 14; }
        ctx.fillStyle = COL.text; ctx.font = F(500, 17, MONO); ctx.fillText("0", axisX + 8, mid); }
      if (d.type === "atr") { const ya = (val) => bot - (val / r.amax) * (bot - top - 18);
        reveal(); const pts = []; for (let g = v.gA; g <= v.fi; g++) { const q = m.indAt(sp.id, g, t); if (q) pts.push([v.xg(g), ya(q.v)]); } ctx.strokeStyle = colOf(d.color, COL.cyan); ctx.lineWidth = 2.4; poly(ctx, pts); ctx.restore();
        const q = m.indAt(sp.id, v.fi, t); ctx.font = F(600, 17, MONO); ctx.fillStyle = colOf(d.color, COL.cyan); ctx.fillText(`ATR(${m.ind[sp.id].p.n}) ${q ? L.fmtP(q.v, m.dec) : "-"}`, plotL + 10, sp.top + 16);
        ctx.fillStyle = COL.text; ctx.font = F(500, 17, MONO); ctx.fillText(L.fmtP(r.amax * 0.8, m.dec), axisX + 6, ya(r.amax * 0.8)); }
      ctx.restore(); }

    // ---- time axis ----
    ctx.save(); ctx.beginPath(); ctx.rect(plotL, Gm.timeTop, plotR - plotL, Gm.timeBot - Gm.timeTop); ctx.clip(); ctx.font = F(500, 18, MONO); ctx.textAlign = "center"; ctx.textBaseline = "middle";
    for (let g = v.gA - 6; g <= v.fi + (m.M.rightPad ?? MARGIN) + 1; g++) { if ((g - m.Hh) % labelEvery) continue; const x = v.xg(g), ti = timeInfo(m, g), tx = ti.day && ti.date ? ti.date : ti.text, hw = ctx.measureText(tx).width / 2 + 2;
      ctx.globalAlpha = L.clamp(Math.min(x - hw - plotL, plotR - hw - x) / 24); if (ctx.globalAlpha > 0) { ctx.fillStyle = ti.day ? COL.textHi : COL.text; ctx.font = F(ti.day ? 700 : 500, 18, ti.day ? TH : MONO); ctx.fillText(tx, x, (Gm.timeTop + Gm.timeBot) / 2); } } ctx.globalAlpha = 1;
    ctx.restore(); ctx.font = F(600, 17, TH); ctx.fillStyle = COL.text; ctx.textBaseline = "middle"; ctx.fillText(m.M.tfLabel, axisX + 14, (Gm.timeTop + Gm.timeBot) / 2);
    ctx.restore();
  }

  // one order / position line. o = { price, color, dashed, chip, qty, pnl, a, pulse, drag }
  function drawOrderLine(ctx, m, t, Gm, yP, o) {
    if (o.a <= 0.01) return; const y = Math.round(yP(o.price)) + 0.5; ctx.save(); ctx.globalAlpha = o.a;
    ctx.strokeStyle = o.color; ctx.lineWidth = o.dashed ? 2 : 2.4; ctx.setLineDash(o.dashed ? [9, 6] : []); ctx.beginPath(); ctx.moveTo(Gm.plotL, y); ctx.lineTo(Gm.axisX, y); ctx.stroke(); ctx.setLineDash([]);
    if (o.pulse > 0) { ctx.fillStyle = rgba(o.color, 0.25 * o.pulse); ctx.fillRect(Gm.plotL, y - 8, Gm.axisX - Gm.plotL, 16); }
    let x = Gm.plotL + (o.chipX ?? 14); ctx.textBaseline = "middle"; const h = 34;
    const seg = (text, bg, fg, fam = TH) => { ctx.font = F(600, 22, fam); const w = ctx.measureText(text).width + 18; ctx.fillStyle = bg; ctx.fillRect(x, y - h / 2, w, h); ctx.fillStyle = fg; ctx.fillText(text, x + 9, y + 1); x += w; };
    seg(o.chip, o.color, COL.ink); if (o.qty) seg(o.qty, COL.textHi, COL.panel, MONO); if (o.pnl) seg(o.pnl, COL.card, o.pnlColor || COL.textHi, MONO);
    ctx.strokeStyle = o.color; ctx.lineWidth = 2; ctx.strokeRect(Gm.plotL + (o.chipX ?? 14), y - h / 2, x - Gm.plotL - (o.chipX ?? 14), h);
    o.box = { x: Gm.plotL + (o.chipX ?? 14), y: y - h / 2, w: x - Gm.plotL - (o.chipX ?? 14), h };
    if (o.drag > 0) { const hx = x + 22; ctx.globalAlpha = o.a * o.drag; drawPointer(ctx, hx, y + 4); }
    ctx.globalAlpha = o.a; ctx.font = F(600, 20, MONO); ctx.fillStyle = o.color; roundRect(ctx, Gm.axisX + 1, y - 15, Gm.x1 - Gm.axisX - 2, 30, 4); ctx.fill(); ctx.fillStyle = COL.ink; ctx.fillText(L.fmtP(o.price, m.dec), Gm.axisX + 7, y + 1);
    ctx.restore();
  }
  function drawPointer(ctx, x, y) { ctx.save(); ctx.translate(x, y); ctx.fillStyle = "#ffffff"; ctx.strokeStyle = "#0d0f12"; ctx.lineWidth = 2; ctx.beginPath();
    ctx.moveTo(0, 0); ctx.lineTo(0, 30); ctx.lineTo(8, 23); ctx.lineTo(14, 35); ctx.lineTo(19, 33); ctx.lineTo(13, 21); ctx.lineTo(23, 21); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.restore(); }

  // risk / reward zone in the empty right margin (next to the forming candle)
  function zoneBox(m, t, Gm, v, yP, d) { const xa = v.xg(v.fi) + v.w * 1.1, xb = Gm.plotR - 6; const ya = yP(d.from), yb = yP(d.to); return { xa, xb, y0: Math.min(ya, yb), y1: Math.max(ya, yb) }; }
  function drawZone(ctx, m, t, Gm, v, yP, d, pass) {
    const a = d.a; if (a <= 0.01) return; const k = L.easeOut(L.prog(t, d.t, 0.6)), B = zoneBox(m, t, Gm, v, yP, d), col = d.kind === "reward" ? COL.up : COL.down;
    const grow = d.kind === "reward" ? [B.y1 - (B.y1 - B.y0) * k, B.y1] : [B.y0, B.y0 + (B.y1 - B.y0) * k];
    ctx.save(); ctx.globalAlpha = a;
    if (pass === "fill") { ctx.fillStyle = rgba(col, 0.2); ctx.fillRect(B.xa, grow[0], B.xb - B.xa, grow[1] - grow[0]); ctx.strokeStyle = rgba(col, 0.9); ctx.lineWidth = 2; ctx.strokeRect(B.xa + 1, grow[0], B.xb - B.xa - 2, grow[1] - grow[0]); ctx.restore(); return; }
    if (k < 0.7) { ctx.restore(); return; } ctx.globalAlpha = a * L.prog(k, 0.7, 0.3);
    const cx = (B.xa + B.xb) / 2, cy = (B.y0 + B.y1) / 2; ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.font = F(600, 22, TH); ctx.fillStyle = COL.textHi; ctx.fillText(d.label || "", cx, cy - 15); ctx.font = F(700, 25, MONO); ctx.fillStyle = col; ctx.fillText(d.value || "", cx, cy + 15);
    ctx.textAlign = "left"; ctx.restore();
  }
  // rectangle zone between two candles and two prices (support / resistance / demand / supply / range / note), or a price gap
  function boxGeom(m, t, Gm, v, yP, d) {
    if (d.type === "gap") { const g = gOfRef(m, d), a = m.C[g - 1], b = m.O[g]; return { xa: v.xg(g - 1), xb: Gm.plotR - 4, y0: yP(Math.max(a, b)), y1: yP(Math.min(a, b)), up: b > a }; }
    const ga = gOfRef(m, { c: d.c0, i: d.i0 }), gb = d.c1 == null && d.i1 == null ? null : gOfRef(m, { c: d.c1, i: d.i1 });
    const xa = v.xg(ga) - v.w / 2, xb = gb == null ? Gm.plotR - 4 : v.xg(gb) + v.w / 2; return { xa, xb, y0: yP(Math.max(d.from, d.to)), y1: yP(Math.min(d.from, d.to)) };
  }
  const BOX_COL = { support: "up", demand: "up", resistance: "down", supply: "down", range: "blue", note: "amber", gap: "amber" };
  function drawBox(ctx, m, t, Gm, v, yP, d, pass) {
    const a = d.a; if (a <= 0.01) return; const k = L.easeOut(L.prog(t, d.t, 0.7)), B = boxGeom(m, t, Gm, v, yP, d), col = colOf(d.color, COL[BOX_COL[d.kind || (d.type === "gap" ? "gap" : "range")] || "blue"]);
    const xb = L.lerp(B.xa, B.xb, k); ctx.save(); ctx.globalAlpha = a;
    if (pass === "fill") { ctx.fillStyle = rgba(col, d.type === "gap" ? 0.26 : 0.16); ctx.fillRect(B.xa, B.y0, xb - B.xa, Math.max(3, B.y1 - B.y0)); ctx.strokeStyle = rgba(col, 0.9); ctx.lineWidth = 2.4; ctx.setLineDash(d.type === "gap" ? [8, 6] : []); ctx.strokeRect(B.xa, B.y0, xb - B.xa, Math.max(3, B.y1 - B.y0)); ctx.setLineDash([]); ctx.restore();
      d.box = { x: B.xa, y: B.y0 - 4, w: B.xb - B.xa, h: Math.max(8, B.y1 - B.y0) + 8 }; return; }
    const lab = d.label || (d.type === "gap" ? "ช่องว่างราคา (Gap)" : { support: "โซนแนวรับ", resistance: "โซนแนวต้าน", demand: "โซนอุปสงค์", supply: "โซนอุปทาน", range: "กรอบราคา", note: "" }[d.kind || "range"]);
    if (lab && k > 0.6) { ctx.globalAlpha = a * L.prog(k, 0.6, 0.4); ctx.font = F(700, 23, TH); const tw = ctx.measureText(lab).width + 20, above = B.y0 - 40 > Gm.priceTop + 76;
      const tx = L.clamp(B.xa + 6, Gm.plotL + 6, Gm.plotR - tw - 6), ty = above ? B.y0 - 22 : B.y1 + 22; tag(ctx, tx, ty, lab, col, COL.ink, 23, TH); }
    ctx.restore();
  }
  // Fibonacci retracement from swing `from` to swing `to` (each {c|i, p|on}); levels default 0 .236 .382 .5 .618 .786 1
  function drawFib(ctx, m, t, Gm, v, yP, d, pass) {
    const a = d.a; if (a <= 0.01) return; const pa = pOfRef(m, d.from), pb = pOfRef(m, d.to), xa = Math.min(v.xg(gOfRef(m, d.from)), v.xg(gOfRef(m, d.to))) - v.w / 2, xb = Gm.plotR - 4;
    const lv = d.levels || [0, 0.236, 0.382, 0.5, 0.618, 0.786, 1], hiL = d.highlight || [0.5, 0.618], cols = [COL.textMid, COL.violet, COL.blue, COL.cyan, COL.amber, COL.pink, COL.textMid];
    ctx.save(); ctx.globalAlpha = a;
    lv.forEach((l, i) => { const k = L.easeOut(L.prog(t, d.t + i * (d.stagger ?? 0.18), 0.5)); if (k <= 0) return; const p = pb - (pb - pa) * l, y = Math.round(yP(p)) + 0.5, c = cols[i % cols.length], hl = hiL.some((h) => Math.abs(h - l) < 1e-6);
      if (pass === "fill") { if (i < lv.length - 1) { const p2 = pb - (pb - pa) * lv[i + 1]; ctx.fillStyle = rgba(c, hl ? 0.14 : 0.06) ; ctx.fillRect(xa, Math.min(y, yP(p2)), (xb - xa) * k, Math.abs(yP(p2) - y)); } return; }
      ctx.strokeStyle = c; ctx.lineWidth = hl ? 3 : 1.8; ctx.beginPath(); ctx.moveTo(xa, y); ctx.lineTo(L.lerp(xa, xb, k), y); ctx.stroke();
      if (k > 0.5) { ctx.globalAlpha = a * L.prog(k, 0.5, 0.5); ctx.font = F(hl ? 700 : 600, 22, MONO); ctx.textBaseline = "middle"; const txt = `${(l * 100).toFixed(l * 1000 % 10 ? 1 : 0)}%  ${L.fmtP(p, m.dec)}`, tw = ctx.measureText(txt).width + 14;
        ctx.fillStyle = COL.tag; ctx.fillRect(xb - tw - 4, y - 14, tw, 28); ctx.fillStyle = c; ctx.fillText(txt, xb - tw + 3, y + 1); ctx.globalAlpha = a; } });
    if (pass !== "fill") { ctx.strokeStyle = rgba(COL.textMid, 0.6); ctx.setLineDash([6, 6]); ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(v.xg(gOfRef(m, d.from)), yP(pa)); ctx.lineTo(v.xg(gOfRef(m, d.to)), yP(pb)); ctx.stroke(); ctx.setLineDash([]);
      if (d.label) { ctx.globalAlpha = a * L.easeOut(L.prog(t, d.t + 0.4, 0.5)); const yl = Math.min(Gm.priceBot - 22, Math.max(yP(pa), yP(pb)) + 30); tag(ctx, Math.max(Gm.plotL + 6, xa + 6), yl, d.label, COL.tag, COL.amber, 22, TH); }
      d.box = { x: xa, y: Math.min(yP(pa), yP(pb)) - 8, w: xb - xa, h: Math.abs(yP(pa) - yP(pb)) + 16 }; }
    ctx.restore();
  }
  function drawArrow(ctx, m, t, Gm, v, yP, d) {
    const k = L.easeOut(L.prog(t, d.t, d.dur || 0.7)) * d.a; if (k <= 0) return; const c = colOf(d.color, COL.amber);
    const tx = v.xg(gOfRef(m, d.to)), ty = yP(pOfRef(m, d.to)), fx = d.from ? v.xg(gOfRef(m, d.from)) : tx - 90, fy = d.from ? yP(pOfRef(m, d.from)) : ty - 110;
    const ex = L.lerp(fx, tx, k), ey = L.lerp(fy, ty, k), mx = (fx + ex) / 2 + (ey - fy) * 0.18, my = (fy + ey) / 2 - (ex - fx) * 0.18;
    ctx.save(); ctx.globalAlpha = d.a; ctx.strokeStyle = c; ctx.lineWidth = 5; ctx.lineCap = "round"; ctx.beginPath(); ctx.moveTo(fx, fy); ctx.quadraticCurveTo(mx, my, ex, ey); ctx.stroke();
    arrowHead(ctx, ex, ey, Math.atan2(ey - my, ex - mx), 22, c);
    if (d.label && k > 0.7) { ctx.globalAlpha = d.a * L.prog(k, 0.7, 0.3); ctx.font = F(700, 24, TH); const tw = ctx.measureText(d.label).width + 20; tag(ctx, L.clamp(fx - tw / 2, Gm.plotL + 6, Gm.plotR - tw - 6), fy + (fy < ty ? -26 : 26), d.label, c, COL.ink, 24, TH); }
    d.box = { x: Math.min(fx, tx) - 20, y: Math.min(fy, ty) - 20, w: Math.abs(tx - fx) + 40, h: Math.abs(ty - fy) + 40 }; ctx.restore();
  }
  function drawCallout(ctx, m, t, Gm, v, yP, d) {
    const k = L.easeBack(L.prog(t, d.t, 0.5)) , a = d.a * L.clamp(k); if (a <= 0.01) return; const c = colOf(d.color, COL.amber), px = v.xg(gOfRef(m, d)), py = yP(pOfRef(m, d));
    ctx.save(); ctx.font = F(700, d.px || 26, TH); const lines = String(d.text).split("\n"), tw = Math.max(...lines.map((s) => ctx.measureText(s).width)) + 32, th = lines.length * ((d.px || 26) + 10) + 18;
    const side = d.side || (py - th - 50 > Gm.priceTop + 76 ? "above" : "below"), bx = L.clamp(px - tw / 2 + (d.dx || 0), Gm.plotL + 6, Gm.plotR - tw - 6), by = side === "above" ? py - th - 34 : py + 34;
    ctx.globalAlpha = a; ctx.translate(px, py); ctx.scale(L.lerp(0.85, 1, L.clamp(k)), L.lerp(0.85, 1, L.clamp(k))); ctx.translate(-px, -py);
    ctx.fillStyle = COL.card; roundRect(ctx, bx, by, tw, th, 12); ctx.fill(); ctx.strokeStyle = c; ctx.lineWidth = 3; ctx.stroke();
    ctx.beginPath(); ctx.moveTo(L.clamp(px, bx + 18, bx + tw - 18) - 10, side === "above" ? by + th : by); ctx.lineTo(px, py + (side === "above" ? -8 : 8)); ctx.lineTo(L.clamp(px, bx + 18, bx + tw - 18) + 10, side === "above" ? by + th : by); ctx.closePath(); ctx.fillStyle = c; ctx.fill();
    ctx.beginPath(); ctx.arc(px, py, 7, 0, 7); ctx.fill();
    ctx.fillStyle = COL.textHi; ctx.textBaseline = "middle"; lines.forEach((s, i) => ctx.fillText(s, bx + 16, by + 9 + ((d.px || 26) + 10) * (i + 0.5)));
    ctx.restore(); d.box = { x: bx, y: by, w: tw, h: th };
  }

  // position-size tool: entry, stop, target zones + live "risk / distance = size" label
  function drawPosTool(ctx, m, t, Gm, v, yP, d, pass) {
    const a = d.a; if (a <= 0.01) return; const k = L.easeOut(L.prog(t, d.t, 0.7));
    const xa = v.xg(m.Hh + d.c0) - v.w / 2, xb = Math.min(Gm.plotR - 4, L.lerp(xa, v.xg(m.Hh + d.c1) + v.w / 2, k));
    const entry = d.entry, stop = d.stopAt(t), target = d.target, ye = yP(entry), ys = yP(stop), yt = yP(target);
    ctx.save(); ctx.globalAlpha = a;
    if (pass === "zones") { ctx.fillStyle = rgba(COL.down, 0.17); ctx.fillRect(xa, ye, xb - xa, ys - ye); ctx.fillStyle = rgba(COL.up, 0.15); ctx.fillRect(xa, yt, xb - xa, ye - yt);
      ctx.strokeStyle = rgba(COL.textMid, 0.7); ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(xa, ye); ctx.lineTo(xb, ye); ctx.stroke(); ctx.restore(); return; }
    if (k < 0.6) { ctx.restore(); return; }
    ctx.globalAlpha = a * L.prog(k, 0.6, 0.4);
    const dist = Math.max(m.tick, Math.abs(entry - stop)), units = Math.floor(d.risk / (dist * m.mult) / (d.lot || 1)) * (d.lot || 1);
    const cx = (xa + xb) / 2; ctx.textAlign = "center"; ctx.textBaseline = "middle";
    const tagC = (yy, text, bg, fg, px) => { ctx.font = F(600, px, TH); const tw = ctx.measureText(text).width + 16; tag(ctx, L.clamp(cx - tw / 2, Gm.plotL + 6, Gm.plotR - tw - 6), yy, text, bg, fg, px, TH); };
    if (Math.abs(ys - ye) > 34) tagC((ye + ys) / 2, `ระยะจุดตัด ${L.fmtP(dist, m.dec)}`, COL.down, "#ffffff", 22);
    if (Math.abs(yt - ye) > 34) tagC((ye + yt) / 2, `จุดทำกำไร ${L.fmtP(target, m.dec)}`, COL.up, COL.ink, 22);
    const by = Math.min(Gm.priceBot - 34, ys + 34); ctx.textAlign = "left";
    const line1 = `ยอมเสีย ${L.fmtQ(d.risk)} ÷ ${L.fmtP(dist, m.dec)} = ${m.fq(units)} ${m.lab("qty")}`;
    ctx.font = F(700, 26, TH); const w = ctx.measureText(line1).width + 32; const bx = L.clamp(cx - w / 2, Gm.plotL + 8, Gm.plotR - w - 8);
    ctx.fillStyle = COL.card; roundRect(ctx, bx, by - 24, w, 48, 8); ctx.fill(); ctx.strokeStyle = COL.amber; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = COL.textHi; ctx.fillText(line1, bx + 16, by + 1); d.box = { x: bx, y: by - 24, w, h: 48 };
    ctx.restore();
  }

  const yScale = (m, t, Gm, R) => { const r = R(t); return (p) => Gm.priceTop + ((r.hi - p) / (r.hi - r.lo)) * (Gm.priceBot - Gm.priceTop); };
  G.TXC = { COL, THEMES, PALETTES, STYLES, applyTheme, MONO, TH, F, SLOTS, MARGIN, view, prepare, draw, tag, roundRect, rgba, drawPointer, clock, timeInfo, yScale, zoneBox, gOfRef, pOfRef, colOf, arrowHead };
})(typeof window !== "undefined" ? window : globalThis);
// genhaha:9a081f76eea2
