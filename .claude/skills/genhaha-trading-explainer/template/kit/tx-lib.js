// tx-lib.js — trading-explainer maths, no drawing. window.TXL (also loadable in node via vm for checks / tx-check.mjs).
//   MARKETS: presets per market kind (stock | crypto | forex | futures | index | commodity): number formats, tick, units and labels
//   in Thai + English, axis time format, leverage vocabulary, a default hypothetical price generator.
//   L.build(SCENE, CAPTIONS, TOTAL) -> model. Three price sources, all deterministic:
//     1. market.path  — a guide path keyed to caption times + mean-reverting noise (exact narration sync: "price hits 101 at e2+2.0")
//     2. market.gen   — seeded behaviour generator (trend | range | spike | gap | revert | squeeze) -> OHLCV bars, replayed bar by bar
//     3. market.data  — the creator's own OHLC(V) rows (inline arrays, made with tx-import.mjs), replayed bar by bar
//   then: candles (history + forming), volumes, indicators (MA / EMA / Bollinger / VWAP / RSI / MACD / ATR / volume MA, each with a
//   LIVE value for the forming candle), Heikin-Ashi values, orders resolved from `events` (limit fills when a tick touches it, stop /
//   take-profit on touch, OCO), market-order and stop walks through book levels (slippage), trades-tape prints, P/L with the contract
//   multiplier of the market. Same seed + same data + same voice timing = same pictures.
(function (G) {
  const L = {};
  L.clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
  L.lerp = (a, b, k) => a + (b - a) * k;
  L.ease = (k) => { k = L.clamp(k); return k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2; };
  L.easeOut = (k) => 1 - Math.pow(1 - L.clamp(k), 3);
  L.easeBack = (k) => { k = L.clamp(k); const c = 1.70158; return 1 + (c + 1) * Math.pow(k - 1, 3) + c * Math.pow(k - 1, 2); };
  L.prog = (t, t0, dur) => L.clamp((t - t0) / Math.max(1e-6, dur));
  L.env = (t, a, b, fi = 0.3, fo = 0.3) => (t < a || t > b ? 0 : Math.min(L.easeOut((t - a) / fi), L.easeOut((b - t) / fo)));
  L.rng = (seed) => { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
  L.hash = (a, b = 0, c = 0) => { let h = (Math.imul(a | 0, 374761393) + Math.imul(b | 0, 668265263) + Math.imul(c | 0, 1274126177)) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); h ^= h >>> 16; return (h >>> 0) / 4294967296; };
  L.gauss = (r) => { let u = 0; while (!u) u = r(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * r()); };

  const commas = (s) => s.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  L.fmtP = (p, d = 2) => { const neg = p < 0; const [i, f] = Math.abs(p).toFixed(d).split("."); return (neg ? "−" : "") + commas(i) + (f ? "." + f : ""); };
  L.fmtQ = (q, d = 0) => { const s = L.fmtP(Math.abs(q), d); return (q < 0 ? "−" : "") + (d ? s.replace(/\.?0+$/, "") : s); };
  L.fmtSigned = (v, d = 2) => (v > 0 ? "+" : v < 0 ? "−" : "") + L.fmtP(Math.abs(v), d);
  L.fmtVol = (v) => (v >= 1e9 ? (v / 1e9).toFixed(2) + "B" : v >= 1e6 ? (v / 1e6).toFixed(2) + "M" : v >= 1e3 ? (v / 1e3).toFixed(1) + "K" : v >= 10 ? String(Math.round(v)) : v.toFixed(2));

  // ---- "did you mean" ----
  L.lev = (a, b) => { const m = a.length, n = b.length, d = Array.from({ length: m + 1 }, (_, i) => [i]); for (let j = 1; j <= n; j++) d[0][j] = j;
    for (let i = 1; i <= m; i++) for (let j = 1; j <= n; j++) d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); return d[m][n]; };
  L.suggest = (name, list) => { let best = null, bd = 1e9; for (const x of list) { const d = L.lev(String(name).toLowerCase(), String(x).toLowerCase()); if (d < bd) { bd = d; best = x; } } return best && bd <= Math.max(2, String(name).length / 2) ? best : null; };

  // ---- time specs: 3.2 | "a2" | "a2+0.4" | "a2.said-0.3" | "a2.end" ----
  L.TIME_RE = /^([A-Za-z_][A-Za-z0-9_]*)(?:\.(start|end|said))?([+-]\d+(?:\.\d+)?)?$/;
  L.timeOf = (spec, CAP) => {
    if (typeof spec === "number") return spec;
    const m = L.TIME_RE.exec(String(spec || "").trim());
    if (!m) throw new Error(`bad time "${spec}" (use a number, "key", "key+0.4" or "key.said-0.2")`);
    const c = CAP.find((x) => x.key === m[1]);
    if (!c) throw new Error(`unknown caption key "${m[1]}"${L.suggest(m[1], CAP.map((x) => x.key)) ? ` — did you mean "${L.suggest(m[1], CAP.map((x) => x.key))}"?` : ""}`);
    const base = m[2] === "end" ? c.end : m[2] === "said" ? (c.said ?? c.end) : c.start;
    return base + (m[3] ? Number(m[3]) : 0);
  };

  // ======================================================================================================================
  // MARKETS — presets. Prices are generic and hypothetical; pair names are generic market names, never a broker / exchange.
  // vol = typical move per bar as a fraction of price (drives noise when market.noise is not given). mult = money per 1.0 price
  // move per 1 unit of qty (forex: qty in lots of 100,000 units). axis: "clock" (intraday hh:mm) | "clock24" (24/7, date at 00:00)
  // | "date" (daily bars). L = Thai labels, EN = English labels (header / chips / cards read them through m.lab()).
  // ======================================================================================================================
  L.MARKETS = {
    stock:     { pair: "DEMO", quote: "THB", decimals: 2, tick: 0.05, start: 100, vol: 0.0012, mult: 1, qtyDec: 0, lot: 100, axisW: 92, tf: "5น.", candleMinutes: 5, clockStart: 600, axis: "clock",
      L: { kind: "หุ้น", qty: "หุ้น", money: "บาท", long: "ซื้อ", short: "ขาย", longPos: "ถือหุ้น", lev: "บัญชีมาร์จิ้น", margin: "เงินประกัน", liq: "ถูกบังคับขาย", price: "ราคา", tickWord: "ช่วงราคา" },
      EN: { kind: "Stock", qty: "shares", money: "THB", long: "Buy", short: "Sell", lev: "Margin account" } },
    crypto:    { pair: "BTC/USDT", quote: "USDT", decimals: 1, tick: 0.1, start: 64000, vol: 0.0018, mult: 1, qtyDec: 3, lot: 0.001, axisW: 118, tf: "15น.", candleMinutes: 15, clockStart: 1260, axis: "clock24", perp: true, funding: "0.0100%", fundingEvery: "8 ชม.",
      L: { kind: "คริปโต", qty: "BTC", money: "USDT", long: "ลอง", short: "ชอร์ต", lev: "เลเวอเรจ", margin: "มาร์จิ้น", liq: "ราคาล้างพอร์ต", price: "ราคา", perp: "สัญญาไม่มีวันหมดอายุ", funding: "ค่าธรรมเนียมถือสถานะ (Funding)" },
      EN: { kind: "Crypto", qty: "BTC", money: "USDT", long: "Long", short: "Short", lev: "Leverage", liq: "Liquidation", perp: "Perpetual" } },
    forex:     { pair: "EUR/USD", quote: "USD", decimals: 5, tick: 0.00001, pip: 0.0001, start: 1.085, vol: 0.00025, mult: 100000, qtyDec: 2, lot: 0.01, axisW: 112, tf: "15น.", candleMinutes: 15, clockStart: 420, axis: "clock24", spread: 0.00012,
      sessions: [{ name: "เอเชีย", en: "Asia", from: 0, to: 9 }, { name: "ลอนดอน", en: "London", from: 7, to: 16 }, { name: "นิวยอร์ก", en: "New York", from: 12, to: 21 }],
      L: { kind: "ฟอเร็กซ์", qty: "ล็อต", money: "USD", long: "ซื้อ (ลอง)", short: "ขาย (ชอร์ต)", lev: "เลเวอเรจ", margin: "มาร์จิ้น", liq: "ถูกตัดสถานะ (Stop out)", price: "ราคา", pip: "pip", spread: "สเปรด" },
      EN: { kind: "Forex", qty: "lots", money: "USD", long: "Buy", short: "Sell", lev: "Leverage", liq: "Stop out", pip: "pip", spread: "Spread" } },
    futures:   { pair: "DEMO FUTURES", quote: "THB", decimals: 2, tick: 0.05, start: 100, vol: 0.0012, mult: 1, qtyDec: 0, lot: 1, axisW: 92, tf: "5น.", candleMinutes: 5, clockStart: 600, axis: "clock", expiry: "DEC",
      L: { kind: "ฟิวเจอร์ส", qty: "หน่วย", money: "บาท", long: "ลอง", short: "ชอร์ต", lev: "เลเวอเรจ", margin: "เงินประกัน", liq: "บังคับปิด", price: "ราคา", expiry: "หมดอายุ" },
      EN: { kind: "Futures", qty: "units", money: "THB", long: "Long", short: "Short", lev: "Leverage", liq: "Forced close", expiry: "Expiry" } },
    index:     { pair: "DEMO INDEX", quote: "จุด", decimals: 2, tick: 0.1, start: 1400, vol: 0.0009, mult: 1, qtyDec: 0, lot: 1, axisW: 104, tf: "1ว.", candleMinutes: 1440, clockStart: 0, axis: "date",
      L: { kind: "ดัชนี", qty: "สัญญา", money: "จุด", long: "ลอง", short: "ชอร์ต", lev: "เลเวอเรจ", margin: "เงินประกัน", liq: "บังคับปิด", price: "ระดับดัชนี" },
      EN: { kind: "Index", qty: "contracts", money: "points", long: "Long", short: "Short", lev: "Leverage", liq: "Forced close" } },
    commodity: { pair: "XAU/USD", quote: "USD", decimals: 2, tick: 0.01, start: 2350, vol: 0.0011, mult: 1, qtyDec: 0, lot: 1, axisW: 112, tf: "1ชม.", candleMinutes: 60, clockStart: 360, axis: "clock24",
      L: { kind: "สินค้าโภคภัณฑ์ (ทองคำ)", qty: "ออนซ์", money: "USD", long: "ลอง", short: "ชอร์ต", lev: "เลเวอเรจ", margin: "มาร์จิ้น", liq: "บังคับปิด", price: "ราคา" },
      EN: { kind: "Commodity (gold)", qty: "oz", money: "USD", long: "Long", short: "Short", lev: "Leverage", liq: "Forced close" } },
  };
  L.MARKET_KEYS = ["kind", "pair", "quote", "decimals", "tick", "start", "vol", "mult", "qtyDec", "lot", "axisW", "tf", "tfLabel", "candleMinutes", "clockStart", "axis", "perp", "funding", "fundingEvery", "pip", "spread", "sessions", "expiry",
    "seed", "candleSecs", "tickSecs", "noise", "revert", "rightPad", "pad", "glide", "history", "volume", "path", "gen", "data", "replayAt", "show", "source", "labels", "sessionsBand"];
  L.AXES = ["clock", "clock24", "date"];
  // merged market spec: preset of SCENE.market.kind (default "futures") + the scene's own fields
  L.marketOf = (SC) => { const M = SC.market || {}, P = L.MARKETS[M.kind || "futures"] || L.MARKETS.futures; return { ...P, ...M, L: { ...P.L, ...(M.labels || {}) }, EN: P.EN, tfLabel: M.tfLabel || M.tf || P.tf }; };

  // ======================================================================================================================
  // GENERATOR — hypothetical OHLCV bars from behaviours. gen: { seed, start, bars, vol, steps: [{ kind, bars, pct, ... }] }
  //   trend   {bars, pct}            drift pct % over the step (sign = direction)
  //   range   {bars, pct}            oscillate inside a band of ±pct/2 % around the level at the step start
  //   spike   {pct, dir}             one bar with a long wick (dir "up" | "down"), close back near the open
  //   gap     {pct}                  the next bar opens pct % away from the previous close (a price gap)
  //   revert  {bars, to, k}          mean reversion toward price `to` (or the step-start level) at rate k (0.05-0.4)
  //   squeeze {bars, pct, dir}       volatility contracts over `bars`, then one breakout bar of pct % in dir
  // ======================================================================================================================
  L.GEN_KINDS = { trend: ["bars", "pct"], range: ["bars", "pct"], spike: ["pct", "dir"], gap: ["pct"], revert: ["bars", "to", "k"], squeeze: ["bars", "pct", "dir"] };
  L.genBars = (gen, MK) => {
    const r = L.rng((gen.seed ?? MK.seed ?? 1) * 97 + 11), tick = MK.tick, dec = MK.decimals, q = (p) => +(Math.round(p / tick) * tick).toFixed(dec);
    const start = gen.start ?? MK.start, sig0 = start * (gen.vol ?? MK.vol ?? 0.0012), vbase = MK.volume?.base ?? gen.volBase ?? 9000;
    const steps = gen.steps || [], total = gen.bars ?? Math.max(60, steps.reduce((s, x) => s + (x.bars || 1), 0) + 10);
    const out = []; let c = start, gapNext = 0, i = 0;
    const bar = (drift, sigMul, opt = {}) => { const o = q(c * (1 + gapNext)); gapNext = 0; const n = sig0 * sigMul;
      let cl = o + drift + n * L.gauss(r) * 0.8; if (opt.close != null) cl = opt.close; cl = q(cl);
      let h = Math.max(o, cl) + Math.abs(L.gauss(r)) * n * 0.6, l = Math.min(o, cl) - Math.abs(L.gauss(r)) * n * 0.6;
      if (opt.hi != null) h = Math.max(h, opt.hi); if (opt.lo != null) l = Math.min(l, opt.lo);
      const v = vbase * Math.exp(0.28 * L.gauss(r)) * (0.8 + 0.25 * Math.min(4, Math.abs(cl - o) / Math.max(tick, sig0))) * (opt.vmul || 1);
      out.push([o, q(h), q(l), cl, Math.round(v * 100) / 100]); c = cl; i++; };
    for (const s of steps) {
      const n = s.bars || 1, lvl = c;
      if (s.kind === "trend") for (let j = 0; j < n; j++) bar((lvl * (s.pct || 0)) / 100 / n, 1);
      else if (s.kind === "range") for (let j = 0; j < n; j++) { const target = lvl * (1 + ((s.pct || 2) / 200) * Math.sin((j / Math.max(2, n / 2.2)) * Math.PI + r())); bar((target - c) * 0.55, 0.9); }
      else if (s.kind === "spike") { const up = (s.dir || "up") === "up", ext = c * (s.pct || 2) / 100; bar(0, 0.8, { hi: up ? c + ext : null, lo: up ? null : c - ext, close: c + (up ? 1 : -1) * ext * 0.15, vmul: 2.6 }); }
      else if (s.kind === "gap") gapNext = (s.pct || 1) / 100;
      else if (s.kind === "revert") { const to = s.to ?? lvl, k = s.k ?? 0.18; for (let j = 0; j < n; j++) bar((to - c) * k, 0.9); }
      else if (s.kind === "squeeze") { for (let j = 0; j < n; j++) bar(0, L.lerp(1, 0.25, j / Math.max(1, n - 1))); const up = (s.dir || "up") === "up"; bar((up ? 1 : -1) * c * (s.pct || 2) / 100, 1.6, { vmul: 2.4 }); }
    }
    while (out.length < total) bar(0, 1);
    return out;
  };

  // creator data -> [[o,h,l,c,v,time?], ...]. data: { rows: [[time?, o, h, l, c, v?], ...] | [{t,o,h,l,c,v}], cols?: "tohlcv" | "ohlcv" | "ohlc", source, interval }
  L.dataRows = (D) => {
    const cols = D.cols || (Array.isArray(D.rows && D.rows[0]) ? (typeof D.rows[0][0] === "string" || (D.rows[0].length >= 5 && D.rows[0][0] > 1e8) ? "tohlcv" : "ohlcv") : "obj");
    return (D.rows || []).map((r) => { if (cols === "obj") return [r.o, r.h, r.l, r.c, r.v ?? null, r.t ?? null];
      const off = cols[0] === "t" ? 1 : 0; return [r[off], r[off + 1], r[off + 2], r[off + 3], cols.includes("v") ? (r[off + 4] ?? null) : null, off ? r[0] : null]; });
  };
  // returns [{ i, msg, fix }] — used by tx-validate.js and tx-import.mjs
  L.checkRows = (rows) => { const out = [];
    if (rows.length < 2) out.push({ i: -1, msg: `only ${rows.length} row(s)`, fix: "give at least 20 bars (60+ looks like a real chart)" });
    let prevT = null;
    rows.forEach((r, i) => { const [o, h, l, c, v, t] = r;
      if (![o, h, l, c].every((x) => typeof x === "number" && isFinite(x))) { out.push({ i, msg: "open/high/low/close must be numbers", fix: "[o, h, l, c, v]" }); return; }
      if (h < l) out.push({ i, msg: `high ${h} < low ${l}`, fix: "swap them or fix the row" });
      if (h < Math.max(o, c) - 1e-9) out.push({ i, msg: `high ${h} below open/close`, fix: "high must be >= max(open, close)" });
      if (l > Math.min(o, c) + 1e-9) out.push({ i, msg: `low ${l} above open/close`, fix: "low must be <= min(open, close)" });
      if (v != null && (typeof v !== "number" || v < 0)) out.push({ i, msg: `volume ${v}`, fix: "volume must be a number >= 0 (or leave it out)" });
      if (t != null) { const tt = typeof t === "number" ? t : Date.parse(t); if (!isFinite(tt)) out.push({ i, msg: `time "${t}" is not a date`, fix: '"2024-01-02" or "2024-01-02 10:15"' });
        else { if (prevT != null && tt <= prevT) out.push({ i, msg: "times are not increasing", fix: "sort the rows oldest -> newest, no duplicates" }); prevT = tt; } } });
    return out; };

  // ---- indicator maths over arrays (done values) + a live value for the forming candle ----
  L.IND_TYPES = {
    ma:   { pane: "main", defaults: { n: 7 },  label: (p) => `MA(${p.n})` },
    ema:  { pane: "main", defaults: { n: 21 }, label: (p) => `EMA(${p.n})` },
    bb:   { pane: "main", defaults: { n: 20, k: 2 }, label: (p) => `BOLL(${p.n},${p.k})` },
    vwap: { pane: "main", defaults: { anchor: null }, label: () => "VWAP" },
    vol:  { pane: "vol",  defaults: { ma: 20 }, label: (p) => `ปริมาณ MA(${p.ma})` },
    rsi:  { pane: "sub",  defaults: { n: 14 }, label: (p) => `RSI(${p.n})` },
    macd: { pane: "sub",  defaults: { fast: 12, slow: 26, signal: 9 }, label: (p) => `MACD(${p.fast},${p.slow},${p.signal})` },
    atr:  { pane: "sub",  defaults: { n: 14 }, label: (p) => `ATR(${p.n})` },
  };
  function prefix(a) { const s = new Float64Array(a.length); let acc = 0; for (let i = 0; i < a.length; i++) { acc += a[i]; s[i] = acc; } return s; }
  function emaArr(a, n, from = 0) { const k = 2 / (n + 1), e = new Float64Array(a.length).fill(NaN); e[from] = a[from]; for (let i = from + 1; i < a.length; i++) e[i] = e[i - 1] + k * (a[i] - e[i - 1]); return e; }
  L.series = (def, C, V, H, Lo, Hh) => {
    const p = { ...L.IND_TYPES[def.type].defaults, ...def };
    const S = prefix(C), Q = prefix(C.map((c) => c * c)), at = (A, i) => (i < 0 ? 0 : A[i]);
    if (p.type === "ma" || p.type === "bb") {
      const n = p.n;
      const val = (g, c) => { if (g < n - 1) return null; const m = (at(S, g - 1) - at(S, g - n) + c) / n;
        if (p.type === "ma") return { v: m }; const vr = Math.max(0, (at(Q, g - 1) - at(Q, g - n) + c * c) / n - m * m), sd = Math.sqrt(vr); return { mid: m, up: m + p.k * sd, lo: m - p.k * sd }; };
      return { p, at: (g, c) => val(g, c) };
    }
    if (p.type === "ema") { const e = emaArr(C, p.n), k = 2 / (p.n + 1); return { p, at: (g, c) => ({ v: g === 0 ? c : e[g - 1] + k * (c - e[g - 1]) }) }; }
    if (p.type === "vwap") { const a0 = Math.max(0, p.anchor == null ? 0 : Hh + p.anchor), tp = C.map((c, i) => (H[i] + Lo[i] + c) / 3), PV = prefix(tp.map((x, i) => x * V[i])), SV = prefix(V);
      return { p, at: (g, c, v, h, l) => { if (g < a0) return null; const pv = at(PV, g - 1) - at(PV, a0 - 1) + ((h + l + c) / 3) * v, sv = at(SV, g - 1) - at(SV, a0 - 1) + v; return sv > 0 ? { v: pv / sv } : null; } }; }
    if (p.type === "atr") { const n = p.n, tr = C.map((c, i) => (i ? Math.max(H[i] - Lo[i], Math.abs(H[i] - C[i - 1]), Math.abs(Lo[i] - C[i - 1])) : H[i] - Lo[i])), A = new Float64Array(C.length).fill(NaN);
      if (C.length > n) { let s = 0; for (let i = 1; i <= n; i++) s += tr[i]; A[n] = s / n; for (let i = n + 1; i < C.length; i++) A[i] = (A[i - 1] * (n - 1) + tr[i]) / n; }
      return { p, at: (g, c, v, h, l) => { if (g <= n) return null; const t2 = Math.max(h - l, Math.abs(h - C[g - 1]), Math.abs(l - C[g - 1])); return { v: (A[g - 1] * (n - 1) + t2) / n }; } }; }
    if (p.type === "rsi") {
      const n = p.n, ag = new Float64Array(C.length).fill(NaN), al = new Float64Array(C.length).fill(NaN);
      let sg = 0, sl = 0; for (let i = 1; i <= n && i < C.length; i++) { const d = C[i] - C[i - 1]; sg += Math.max(d, 0); sl += Math.max(-d, 0); }
      if (n < C.length) { ag[n] = sg / n; al[n] = sl / n; }
      for (let i = n + 1; i < C.length; i++) { const d = C[i] - C[i - 1]; ag[i] = (ag[i - 1] * (n - 1) + Math.max(d, 0)) / n; al[i] = (al[i - 1] * (n - 1) + Math.max(-d, 0)) / n; }
      return { p, at: (g, c) => { if (g <= n) return null; const d = c - C[g - 1], G2 = (ag[g - 1] * (n - 1) + Math.max(d, 0)) / n, L2 = (al[g - 1] * (n - 1) + Math.max(-d, 0)) / n; return { v: L2 === 0 ? 100 : 100 - 100 / (1 + G2 / L2) }; } };
    }
    if (p.type === "macd") {
      const ef = emaArr(C, p.fast), es = emaArr(C, p.slow), m = C.map((_, i) => ef[i] - es[i]), s0 = p.slow - 1, sig = emaArr(m, p.signal, s0);
      const kf = 2 / (p.fast + 1), ks = 2 / (p.slow + 1), kg = 2 / (p.signal + 1);
      return { p, at: (g, c) => { if (g <= s0 + 1) return null; const f = ef[g - 1] + kf * (c - ef[g - 1]), s = es[g - 1] + ks * (c - es[g - 1]), mm = f - s, sg = sig[g - 1] + kg * (mm - sig[g - 1]); return { macd: mm, signal: sg, hist: mm - sg }; } };
    }
    if (p.type === "vol") { const SV = prefix(V); return { p, at: (g, c, v) => ({ v, ma: g < p.ma - 1 ? null : (at(SV, g - 1) - at(SV, g - p.ma) + v) / p.ma }) }; }
    throw new Error("unknown indicator type " + p.type);
  };

  // ---- the model ----
  L.EVENT_TYPES = ["indicator", "layout", "focus", "limit", "stop", "takeProfit", "move", "cancel", "market", "hline", "trendline", "posTool", "toolMove", "remove", "note", "toast", "cursor", "zone", "highlight", "panels", "zoom", "close", "lesson",
    "fib", "box", "gap", "arrow", "callout", "liq", "chartStyle", "image", "mascot"];
  L.build = (SC, CAP, TOTAL) => {
    const M = L.marketOf(SC), at = (s) => L.timeOf(s, CAP);
    const dec = M.decimals ?? 2, tick = M.tick || 0.05, mult = M.mult ?? 1, qd = M.qtyDec ?? 0;
    const q = (p) => +(Math.round(p / tick) * tick).toFixed(dec);
    const rnd = L.rng(M.seed || 1);
    const EV = (SC.events || []).map((e, n) => ({ ...e, _n: n, t: at(e.at) })).sort((a, b) => a.t - b.t || a._n - b._n);
    const sig = M.noise ?? (M.start * (M.vol || 0.0012) * 0.4);

    // ---- bar source: creator data / generator (replayed bar by bar) or the guide path ----
    const barMode = !!(M.data || M.gen);
    let rows = null; if (M.data) rows = L.dataRows(M.data); else if (M.gen) rows = L.genBars(M.gen, M);
    const ts = M.tickSecs || 0.1, cs = M.candleSecs || (barMode ? 1.2 : 1.6), tpc = Math.round(cs / ts);
    const T0 = barMode ? Math.max(0, at(M.replayAt ?? 0)) : 0, R = (t) => Math.max(0, t - T0), Vt = (r) => (r <= 0 ? 0 : r + T0);
    let Hh, NV;
    if (barMode) { const fit = Math.ceil(Math.max(0, TOTAL - T0) / cs) + 1; NV = Math.max(1, Math.min(rows.length - 2, M.show != null ? rows.length - M.show : fit)); Hh = rows.length - NV; }
    else { NV = Math.ceil(TOTAL / cs) + 1; Hh = M.history?.candles ?? 60; }
    const K = NV * tpc + 1;
    const P = new Float64Array(K);
    if (barMode) { // ticks walk o -> (nearer extreme) -> other extreme -> c inside each replayed bar; after the last bar the price holds
      for (let ci = 0; ci < NV; ci++) { const [o, h, l, c] = rows[Hh + ci], upFirst = Math.abs(h - o) < Math.abs(o - l), pts = upFirst ? [o, h, l, c] : [o, l, h, c], seg = [0, 0.3, 0.7, 1];
        for (let j = 0; j < tpc; j++) { const u = j / Math.max(1, tpc - 1); let s = 0; while (s < 2 && u > seg[s + 1]) s++; const kk = (u - seg[s]) / (seg[s + 1] - seg[s]);
          const wob = (L.hash(ci * tpc + j, M.seed || 1, 3) - 0.5) * Math.abs(h - l) * 0.12 * Math.sin(Math.PI * u);
          P[ci * tpc + j] = q(L.clamp(L.lerp(pts[s], pts[s + 1], L.ease(kk)) + (j && j < tpc - 1 ? wob : 0), l, h)); } }
      P[K - 1] = rows[Hh + NV - 1][3];
    } else {
      const keys = (M.path || [{ at: 0, p: M.start }]).map((k) => ({ t: at(k.at), p: k.p, n: k.noise ?? 1 })).sort((a, b) => a.t - b.t);
      const guide = (t) => { if (t <= keys[0].t) return keys[0]; const last = keys[keys.length - 1]; if (t >= last.t) return last;
        let i = 0; while (keys[i + 1].t < t) i++; const a = keys[i], b = keys[i + 1], k = L.ease((t - a.t) / (b.t - a.t)); return { p: L.lerp(a.p, b.p, k), n: L.lerp(a.n, b.n, k) }; };
      let x = 0; const rev = M.revert ?? 0.25;
      for (let k = 0; k < K; k++) { const g = guide(k * ts); x = x * (1 - rev) + sig * g.n * L.gauss(rnd); P[k] = q(g.p + x); }
    }
    const kAt = (t) => Math.max(0, Math.min(K - 1, Math.floor(R(t) / ts)));
    const kOf = (t) => Math.max(0, Math.ceil(R(t) / ts - 1e-9));
    // market orders walk the ask (or bid) ladder: each consumed level prints at its own price
    const markets = EV.filter((e) => e.type === "market").map((e) => {
      const dur = e.dur || 2.4, n = e.levels.length, fills = []; let left = e.qty;
      e.levels.forEach(([lp, lq], i) => { const take = Math.min(left, lq); left -= take; fills.push({ p: lp, q: take, avail: lq, t: e.t + (i * dur) / n, t1: e.t + ((i + 1) * dur) / n }); });
      const got = fills.reduce((s, f) => s + f.q, 0), avg = fills.reduce((s, f) => s + f.p * f.q, 0) / Math.max(1e-9, got);
      for (const f of fills) if (f.q > 0) for (let k = kOf(f.t); Vt(k * ts) < f.t1 && k < K; k++) P[k] = f.p;
      return { ...e, dur, fills, avg, got, end: e.t + dur };
    });

    // orders: limit fills on touch; stop / take-profit attached to a position trigger on touch (one cancels the other)
    const orders = {}, list = [];
    const priceOf = (o, t) => { let p = o.p0; for (const mv of o.moves) if (t >= mv.t) p = L.lerp(mv.from, mv.to, L.ease((t - mv.t) / mv.dur)); return p; };
    for (const e of EV) {
      if (e.type === "limit" || e.type === "stop" || e.type === "takeProfit") {
        const from = e.from ?? null, drag = e.drag ?? 1.0;
        const o = { id: e.id, kind: e.type, side: e.side || (e.type === "limit" ? "buy" : "sell"), qty: e.qty || 0, label: e.label, t: e.t, p0: e.price, moves: [], for: e.for, placed: e.t + drag };
        if (from != null) { o.p0 = from; o.moves.push({ t: e.t, from, to: e.price, dur: drag }); }
        o.target = e.price; orders[e.id] = o; list.push(o);
      } else if (e.type === "move" && orders[e.id]) { const o = orders[e.id]; const fromP = priceOf(o, e.t); o.moves.push({ t: e.t, from: fromP, to: e.price, dur: e.dur || 1.0 }); o.target = e.price; }
      else if (e.type === "cancel" && orders[e.id]) orders[e.id].cancelled = e.t;
    }
    const positions = [];
    for (const o of list.filter((o) => o.kind === "limit")) {
      for (let k = kOf(o.placed); k < K; k++) { const t = Vt(k * ts); if (o.cancelled != null && t >= o.cancelled) break; const lp = priceOf(o, t);
        if (o.side === "buy" ? P[k] <= lp + 1e-9 : P[k] >= lp - 1e-9) { o.filled = Math.max(t, o.placed); o.fillPrice = q(lp); break; } }
      if (o.filled != null) positions.push({ id: o.id, side: o.side, qty: o.qty, entry: o.fillPrice, open: o.filled, close: null, exit: null, why: null });
    }
    for (const pos of positions) {
      const legs = list.filter((o) => (o.kind === "stop" || o.kind === "takeProfit") && o.for === pos.id);
      for (const o of legs) o.armed = Math.max(o.placed, pos.open);
      if (!legs.length) continue;
      const start = Math.min(...legs.map((o) => o.armed));
      for (let k = kOf(start); k < K; k++) { const t = Vt(k * ts); let hit = null;
        for (const o of legs) { if (t < o.armed || (o.cancelled != null && t >= o.cancelled)) continue; const lp = priceOf(o, t);
          const long = pos.side === "buy";
          if (o.kind === "stop" ? (long ? P[k] <= lp + 1e-9 : P[k] >= lp - 1e-9) : (long ? P[k] >= lp - 1e-9 : P[k] <= lp + 1e-9)) { hit = o; break; } }
        if (hit) { hit.triggered = t; hit.fillPrice = q(priceOf(hit, t)); pos.close = t; pos.exit = hit.fillPrice; pos.why = hit.kind;
          for (const o of legs) if (o !== hit && o.cancelled == null) o.cancelled = t, o.oco = true; break; } }
    }
    // close: {type:"close", id} closes an open position at the tick price of that moment (a market exit; cancels its stop / take-profit legs)
    for (const e of EV.filter((x) => x.type === "close")) { const pos = positions.find((p) => p.id === e.id); if (!pos || e.t < pos.open || (pos.close != null && pos.close <= e.t)) continue;
      const k = Math.min(K - 1, kOf(e.t)); pos.close = Math.max(e.t, Vt(k * ts)); pos.exit = P[k]; pos.why = "close";
      for (const o of list) if (o.for === pos.id && o.triggered == null && o.cancelled == null) { o.cancelled = pos.close; o.oco = true; } }
    // stop with `walk` levels: once triggered it sells through those bid levels (a market sell) -> average below the stop = slippage
    for (const o of list) { if (o.kind !== "stop" || o.triggered == null) continue; const e = EV.find((x) => x.type === "stop" && x.id === o.id); if (!e || !e.walk) continue;
      const pos = positions.find((p) => p.id === o.for), dur = e.walkDur || 1.0, n = e.walk.length, fills = []; let left = pos.qty;
      e.walk.forEach(([lp, lq], i) => { const take = Math.min(left, lq); left -= take; fills.push({ p: lp, q: take, avail: lq, t: o.triggered + (i * dur) / n, t1: o.triggered + ((i + 1) * dur) / n }); });
      const got = fills.reduce((s2, f) => s2 + f.q, 0), avg = fills.reduce((s2, f) => s2 + f.p * f.q, 0) / Math.max(1e-9, got);
      for (const f of fills) if (f.q > 0) for (let k = kOf(f.t); Vt(k * ts) < f.t1 && k < K; k++) P[k] = f.p;
      const sgn = pos.side === "buy" ? 1 : -1;
      o.fillPrice = +avg.toFixed(dec + 2); o.slip = +((o.target - avg) * sgn).toFixed(dec + 2); pos.exit = o.fillPrice;
      markets.push({ id: o.id + "-walk", type: "market", side: pos.side === "buy" ? "sell" : "buy", qty: pos.qty, levels: e.walk, t: o.triggered, dur, fills, avg, got, end: o.triggered + dur, hold: e.walkHold ?? 2.5, stop: o.id });
    }

    // ---- candles ----
    const O = [], Hi = [], Lo = [], C = [], V = [], TT = [];
    if (barMode) { for (let i = 0; i < rows.length; i++) { const [o, h, l, c, v, tm] = rows[i]; O.push(o); Hi.push(h); Lo.push(l); C.push(c); V.push(v); TT.push(tm); } }
    else {
      const shape = M.history?.shape || [P[0], P[0]], hv = M.history?.noise ?? sig * 2.2, hr = L.rng((M.seed || 1) * 7 + 3);
      let c = shape[0];
      for (let i = 0; i < Hh; i++) { const u = (i + 1) / Hh, s = u * (shape.length - 1), j = Math.min(shape.length - 2, Math.floor(s)), tgt = L.lerp(shape[j], shape[j + 1], L.ease(s - j));
        const o = c; c = i === Hh - 1 ? P[0] : q(L.lerp(c, tgt, 0.45) + hv * L.gauss(hr));
        O.push(o); C.push(c); Hi.push(q(Math.max(o, c) + Math.abs(L.gauss(hr)) * hv * 0.8)); Lo.push(q(Math.min(o, c) - Math.abs(L.gauss(hr)) * hv * 0.8)); V.push(null); TT.push(null); }
      for (let ci = 0; ci < NV; ci++) { const k0 = ci * tpc, k1 = Math.min(K - 1, (ci + 1) * tpc - 1); const o = C[C.length - 1]; let h = o, l = o;
        for (let k = k0; k <= k1; k++) { h = Math.max(h, P[k]); l = Math.min(l, P[k]); } O.push(o); C.push(P[k1]); Hi.push(h); Lo.push(l); V.push(null); TT.push(null); }
    }
    const N = C.length;
    // volumes: creator volumes when given, else seeded noise (bigger on big candles), plus spikes on our fills / walks (simulated only)
    const vb = M.volume?.base ?? (M.gen?.volBase ?? 9000), vr = L.rng((M.seed || 1) * 13 + 5), hadVol = V.some((v) => v != null);
    for (let i = 0; i < N; i++) if (V[i] == null) { const rg = Math.abs(C[i] - O[i]) / Math.max(tick, sig); V[i] = Math.round(vb * Math.exp(0.26 * L.gauss(vr)) * (0.8 + 0.2 * Math.min(3, rg))); }
    const gOf = (t) => Hh + Math.min(NV - 1, Math.max(0, Math.floor(R(t) / cs)));
    if (!M.data) { const spikes = [];
      for (const o of list) { if (o.filled != null) spikes.push({ t: o.filled, v: vb * 1.4 }); if (o.triggered != null) spikes.push({ t: o.triggered, v: vb * 1.6 }); }
      for (const mk of markets) spikes.push({ t: mk.t, v: vb * 1.8 });
      for (const s of spikes) V[gOf(s.t)] += Math.round(s.v); }

    // trades tape
    const prints = [];
    { const pr = L.rng((M.seed || 1) * 31 + 9); let side = "b"; const lotQ = () => +(Math.ceil(Math.exp(L.gauss(pr)) * 5) * (M.lot || 100)).toFixed(qd);
      for (let i = 0; i < 14; i++) { const t = -0.2 * (14 - i); prints.push({ t, p: q(P[0] + tick * Math.round(L.gauss(pr))), q: lotQ(), s: pr() < 0.5 ? "b" : "s" }); }
      for (let k = 1; k < K; k++) { const r = L.hash(k, M.seed || 1, 77); if (P[k] === P[k - 1] && r > 0.32) continue;
        side = P[k] > P[k - 1] ? "b" : P[k] < P[k - 1] ? "s" : side; prints.push({ t: Vt(k * ts), p: P[k], q: lotQ(), s: side }); }
      for (const o of list) { if (o.filled != null) prints.push({ t: o.filled + 0.01, p: o.fillPrice, q: o.qty, s: o.side === "buy" ? "b" : "s", mine: true });
        if (o.triggered != null && !markets.some((mk) => mk.stop === o.id)) { const pos = positions.find((x) => x.id === o.for); prints.push({ t: o.triggered + 0.01, p: o.fillPrice, q: pos ? pos.qty : o.qty, s: pos && pos.side === "sell" ? "b" : "s", mine: true }); } }
      for (const mk of markets) for (const f of mk.fills) if (f.q) prints.push({ t: f.t + 0.02, p: f.p, q: f.q, s: mk.side === "sell" ? "s" : "b", mine: true });
      prints.sort((a, b) => a.t - b.t); }

    const ind = {};
    for (const d of SC.indicators || []) ind[d.id] = { def: d, ...L.series(d, C, V, Hi, Lo, Hh) };

    const glide = M.glide ?? 0.07;
    const priceAt = (t) => { const r = R(t), k = kAt(t); const a = P[Math.max(0, k - 1)], b = P[k]; return k === 0 ? b : L.lerp(a, b, L.easeOut((r - k * ts) / glide)); };
    const lastTick = (t) => { const k = kAt(t); return { p: P[k], prev: P[Math.max(0, k - 1)], k }; };
    const formingIndex = (t) => gOf(t);
    const candle = (g, t) => {
      const fi = formingIndex(t);
      if (g < fi || (barMode && g === N - 1 && R(t) >= NV * cs)) return { o: O[g], h: Hi[g], l: Lo[g], c: C[g], v: V[g], done: true };
      const ci = g - Hh, k0 = ci * tpc, kNow = kAt(t), c = priceAt(t); let h = Math.max(O[g], c), l = Math.min(O[g], c);
      for (let k = k0; k < kNow; k++) { h = Math.max(h, P[k]); l = Math.min(l, P[k]); }
      const frac = L.clamp((R(t) - ci * cs) / cs), jit = 0.85 + 0.3 * L.hash(kNow, g, 5);
      return { o: O[g], h, l, c, v: V[g] * L.clamp(frac * jit + 0.04, 0, 1), done: false, frac };
    };
    const indAt = (id, g, t) => { const s = ind[id]; const cd = candle(g, t); return s.at(g, cd.c, cd.v, cd.h, cd.l); };
    // Heikin-Ashi: done candles precomputed, the forming one live
    const haO = new Float64Array(N), haC = new Float64Array(N);
    for (let g = 0; g < N; g++) { haC[g] = (O[g] + Hi[g] + Lo[g] + C[g]) / 4; haO[g] = g ? (haO[g - 1] + haC[g - 1]) / 2 : (O[g] + C[g]) / 2; }
    const haCandle = (g, t) => { const cd = candle(g, t), o = g ? (haO[g - 1] + haC[g - 1]) / 2 : (cd.o + cd.c) / 2, c = (cd.o + cd.h + cd.l + cd.c) / 4; return { o, c, h: Math.max(cd.h, o, c), l: Math.min(cd.l, o, c), v: cd.v, done: cd.done }; };
    // money P/L of a position at price px (contract multiplier of the market)
    const pnl = (pos, px) => (px - pos.entry) * pos.qty * mult * (pos.side === "buy" ? 1 : -1);
    const fq = (v) => L.fmtQ(v, qd);
    const ofType = (ty) => EV.filter((e) => e.type === ty);
    return { SC, M, CAP, TOTAL, ts, cs, tick, dec, mult, tpc, NV, K, Hh, N, P, O, Hi, Lo, C, V, TT, EV, ofType, orders, orderList: list, positions, markets, prints, ind,
      priceAt, lastTick, candle, haCandle, indAt, formingIndex, priceOf, q, pnl, fq, barMode, T0, R, hadVol, dataSource: M.data ? (M.data.source || M.source || null) : null };
  };

  G.TXL = L;
  if (typeof module !== "undefined") module.exports = L;
})(typeof window !== "undefined" ? window : globalThis);
// genhaha:9a081f76eea2
