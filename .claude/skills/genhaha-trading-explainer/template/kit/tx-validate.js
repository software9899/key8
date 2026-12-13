// tx-validate.js — checks scene.js before anything is drawn. Every unknown name or key gets a "did you mean".
//   TXV.validate(SCENE, CAPTIONS)        market / data / chart / indicators / events / images     -> [{ level, path, msg, fix }]
//   TXMV.validate(SCENE, CAPTIONS, TOTAL) mascot / steps / plan / panels / zoom / lesson cards / pacing
//   TXV.check(model)                      after the simulation: does the story the data tells happen when the narration says so?
// level "error" stops the build (red card on screen), "warn" goes to the console (and to tx-check.mjs output).
(function (G) {
  const L = G.TXL;
  const dym = (v, list) => { const s = L.suggest(v, list); return s ? `did you mean "${s}"? (known: ${list.join(", ")})` : `known: ${list.join(", ")}`; };
  const SCENE_KEYS = ["shots", "pair", "watermark", "source", "theme", "palette", "market", "chart", "indicators", "steps", "lessons", "panels", "events", "mascot", "narrator", "edu", "plan", "checklist", "toasts", "markerSecs"];
  const COLORS = ["up", "down", "amber", "textHi", "textMid", "text", "violet", "blue", "cyan", "pink"];
  const REF_KEYS = ["c", "i", "p", "on"], ON = ["high", "low", "open", "close"];
  const COMMON = ["type", "at", "id", "label", "dur", "until", "color", "note"];
  const EVENT_FIELDS = {
    indicator: { need: ["id", "show"], opt: [] }, layout: { need: ["mode"], opt: [] }, focus: { need: ["on"], opt: [] },
    limit: { need: ["id", "price", "qty"], opt: ["side", "drag", "from", "expect"] }, stop: { need: ["id", "price", "for"], opt: ["side", "drag", "from", "expect", "walk", "walkDur", "walkHold"] },
    takeProfit: { need: ["id", "price", "for"], opt: ["side", "drag", "from", "expect"] }, move: { need: ["id", "price"], opt: [] }, cancel: { need: ["id"], opt: [] },
    market: { need: ["id", "qty", "levels"], opt: ["side", "hold"] }, hline: { need: ["id", "price"], opt: ["kind"] }, trendline: { need: ["id", "from", "to"], opt: ["extend"] },
    posTool: { need: ["id", "entry", "stop", "target", "risk"], opt: ["c0", "c1", "lot"] }, toolMove: { need: ["id", "stop"], opt: [] }, remove: { need: ["id"], opt: [] },
    note: { need: ["id", "rows"], opt: ["title"] }, toast: { need: ["text"], opt: [] }, cursor: { need: [], opt: [] }, zone: { need: ["id", "from", "to", "kind"], opt: ["value"] },
    highlight: { need: ["on"], opt: [] }, panels: { need: [], opt: ["preset", "set", "height"] }, zoom: { need: ["target"], opt: ["scale", "callout", "dim", "pad"] }, close: { need: ["id"], opt: [] }, lesson: { need: ["id"], opt: [] },
    fib: { need: ["id", "from", "to"], opt: ["levels", "highlight", "stagger"] }, box: { need: ["id", "from", "to", "c0"], opt: ["c1", "i0", "i1", "kind"] }, gap: { need: ["id"], opt: ["c", "i"] },
    arrow: { need: ["id", "to"], opt: ["from"] }, callout: { need: ["id", "text"], opt: ["c", "i", "p", "on", "side", "dx", "px"] }, liq: { need: ["id"], opt: ["price", "for", "lev", "mm"] },
    chartStyle: { need: ["style"], opt: [] }, image: { need: ["id", "src", "mode"], opt: ["alt", "caption", "fit", "kb", "marks", "corner", "w"] }, mascot: { need: ["mode"], opt: [] },
  };
  const HLINE_KINDS = ["support", "resistance"], BOX_KINDS = ["support", "resistance", "demand", "supply", "range", "note"], ZONES = ["risk", "reward"], FOCUS = ["chart", "book", "orders", null], HIGHLIGHTS = ["bestAsk", "bestBid", null];
  const imgCheck = (err, warn, path, src, alt, needAlt = true) => {
    if (typeof src !== "string" || !src) { err(path, "missing image path", 'src: "assets/my-picture.png"'); return; }
    if (/^[a-z]+:/i.test(src)) { err(path, `"${src}" is a URL — images must be files in this project`, 'download it, put it in assets/, use "assets/<file>"'); return; }
    if (/^\/|\\/.test(src) || /(^|\/)\.\.(\/|$)/.test(src)) { err(path, `"${src}" is not a relative path inside the project`, 'use "assets/<file>" (no leading "/", no "../")'); return; }
    if (!/\.(png|jpe?g|svg|webp)$/i.test(src)) err(path, `"${src}" is not png / jpg / svg / webp`, "convert it");
    if (needAlt && !alt) warn(path.replace(/\.src$|\.before$|\.after$/, "") + ".alt", "no alt text", 'alt: "what the picture shows" (accessibility + the script writer)');
  };
  const refCheck = (err, warn, path, r) => { if (!r || typeof r !== "object") { err(path, "must be { c, p } (candle offset + price) or { i, on }", '{ c: -12, p: 99.5 } or { i: 40, on: "low" }'); return; }
    if (r.c == null && r.i == null) err(path, "needs c (candle offset from the first replayed candle; negative = history) or i (data row index)", "c: -10");
    if (r.p == null && r.on == null) err(path, 'needs p (price) or on ("high" | "low" | "open" | "close")', 'on: "high"');
    if (r.on != null && !ON.includes(r.on)) err(`${path}.on`, `unknown "${r.on}"`, dym(r.on, ON));
    for (const k of Object.keys(r)) if (!REF_KEYS.includes(k)) warn(`${path}.${k}`, `unknown key "${k}"`, dym(k, REF_KEYS)); };

  function validate(S, CAP) {
    const out = [], err = (path, msg, fix) => out.push({ level: "error", path, msg, fix }), warn = (path, msg, fix) => out.push({ level: "warn", path, msg, fix });
    if (!S) { err("TX_SCENE", "scene.js did not define window.TX_SCENE", "window.TX_SCENE = { market, events, ... }"); return out; }
    for (const k of Object.keys(S)) if (!SCENE_KEYS.includes(k)) warn(k, `unknown top-level key "${k}"`, dym(k, SCENE_KEYS));
    const C = G.TXC; if (C) { if (S.theme && !C.THEMES[S.theme]) err("theme", `unknown theme "${S.theme}"`, dym(S.theme, Object.keys(C.THEMES))); if (S.palette && !(S.palette in C.PALETTES)) err("palette", `unknown palette "${S.palette}"`, dym(S.palette, Object.keys(C.PALETTES)));
      if (S.chart) { if (S.chart.style && !C.STYLES.includes(S.chart.style)) err("chart.style", `unknown chart style "${S.chart.style}"`, dym(S.chart.style, C.STYLES)); for (const k of Object.keys(S.chart)) if (k !== "style") warn(`chart.${k}`, `unknown key "${k}"`, dym(k, ["style"])); } }
    const M = S.market || {};
    if (!S.market) err("market", "missing", 'market: { kind: "crypto", seed: 7, path: [...] } (or gen / data)');
    if (M.kind != null && !L.MARKETS[M.kind]) err("market.kind", `unknown market "${M.kind}"`, dym(M.kind, Object.keys(L.MARKETS)));
    for (const k of Object.keys(M)) if (!L.MARKET_KEYS.includes(k)) warn(`market.${k}`, `unknown key "${k}"`, dym(k, L.MARKET_KEYS));
    if (M.axis && !L.AXES.includes(M.axis)) err("market.axis", `unknown axis "${M.axis}"`, dym(M.axis, L.AXES));
    const time = (path, v) => { try { return L.timeOf(v, CAP); } catch (e) { err(path, e.message, 'use a number or a caption key, e.g. "a2+0.4"'); return null; } };
    const modes = [M.path ? "path" : null, M.gen ? "gen" : null, M.data ? "data" : null].filter(Boolean);
    if (!modes.length) err("market", "no price source", 'give ONE of: path (guide keyframes), gen (behaviour generator) or data (your OHLC rows)');
    if (modes.length > 1) err("market", `two price sources (${modes.join(" + ")})`, "keep only one of path / gen / data");
    if (M.path) { if (M.seed == null) warn("market.seed", "no seed", "seed: 7 (same seed = same chart)"); (M.path || []).forEach((k, i) => { time(`market.path[${i}].at`, k.at); if (typeof k.p !== "number") err(`market.path[${i}].p`, "price must be a number", "p: 99.8"); for (const kk of Object.keys(k)) if (!["at", "p", "noise"].includes(kk)) warn(`market.path[${i}].${kk}`, `unknown key "${kk}"`, dym(kk, ["at", "p", "noise"])); }); }
    if (M.gen) { const gk = ["seed", "start", "bars", "vol", "volBase", "steps"]; for (const k of Object.keys(M.gen)) if (!gk.includes(k)) warn(`market.gen.${k}`, `unknown key "${k}"`, dym(k, gk));
      (M.gen.steps || []).forEach((s, i) => { const p = `market.gen.steps[${i}]`; if (!L.GEN_KINDS[s.kind]) { err(`${p}.kind`, `unknown behaviour "${s.kind}"`, dym(s.kind, Object.keys(L.GEN_KINDS))); return; }
        for (const k of Object.keys(s)) if (k !== "kind" && !L.GEN_KINDS[s.kind].includes(k)) warn(`${p}.${k}`, `"${s.kind}" has no "${k}"`, dym(k, L.GEN_KINDS[s.kind]));
        if (s.dir != null && !["up", "down"].includes(s.dir)) err(`${p}.dir`, `unknown dir "${s.dir}"`, dym(s.dir, ["up", "down"])); }); }
    if (M.data) { const dk = ["rows", "cols", "source", "interval", "note"]; for (const k of Object.keys(M.data)) if (!dk.includes(k)) warn(`market.data.${k}`, `unknown key "${k}"`, dym(k, dk));
      if (M.data.cols && !["tohlcv", "tohlc", "ohlcv", "ohlc"].includes(M.data.cols)) err("market.data.cols", `unknown column order "${M.data.cols}"`, dym(M.data.cols, ["tohlcv", "tohlc", "ohlcv", "ohlc"]));
      const rows = L.dataRows(M.data); const bad = L.checkRows(rows); bad.slice(0, 6).forEach((b) => err(`market.data.rows[${b.i}]`, b.msg, b.fix)); if (bad.length > 6) err("market.data.rows", `${bad.length - 6} more bad rows`, "re-run tx-import.mjs on the file");
      if (!M.data.source && !S.source && M.data.source !== null) warn("market.data.source", "no source: the chart labels these numbers \"ข้อมูลจำลอง\" (right for made-up rows)", 'real data? add source: "<where you downloaded it, date>"');
      if (rows.length < 30) warn("market.data.rows", `${rows.length} rows is a short chart`, "60+ rows look like a real chart; tx-import.mjs --last 80"); }
    if (M.replayAt != null) time("market.replayAt", M.replayAt);
    const ids = new Set();
    (S.indicators || []).forEach((d, i) => {
      if (!L.IND_TYPES[d.type]) err(`indicators[${i}].type`, `unknown indicator "${d.type}"`, dym(d.type, Object.keys(L.IND_TYPES)));
      if (!d.id) err(`indicators[${i}].id`, "missing id", 'id: "ma20"'); else if (ids.has(d.id)) err(`indicators[${i}].id`, `duplicate id "${d.id}"`, "ids must be unique"); else ids.add(d.id);
      const ok = ["id", "type", "show", "color", "color2", "label", "width", ...Object.keys((L.IND_TYPES[d.type] || {}).defaults || {})]; for (const k of Object.keys(d)) if (!ok.includes(k)) warn(`indicators[${i}].${k}`, `unknown field "${k}"`, dym(k, ok));
      for (const ck of ["color", "color2"]) if (d[ck] && !COLORS.includes(d[ck]) && !/^#[0-9a-f]{6}$/i.test(d[ck])) err(`indicators[${i}].${ck}`, `unknown colour "${d[ck]}"`, dym(d[ck], COLORS));
    });
    const objIds = new Set(), orderIds = new Set(), allIds = new Set();
    (S.events || []).forEach((e, i) => {
      const p = `events[${i}]`, F = EVENT_FIELDS[e.type];
      if (!F) { err(`${p}.type`, `unknown event "${e.type}"`, dym(e.type, Object.keys(EVENT_FIELDS))); return; }
      time(`${p}.at`, e.at); if (e.until != null) time(`${p}.until`, e.until);
      for (const k of F.need) if (e[k] === undefined) err(`${p}.${k}`, `"${e.type}" needs "${k}"`, `add ${k}`);
      for (const k of Object.keys(e)) if (!COMMON.includes(k) && !F.need.includes(k) && !F.opt.includes(k)) warn(`${p}.${k}`, `unknown field "${k}" on ${e.type}`, dym(k, F.need.concat(F.opt, COMMON)));
      if (e.color && !COLORS.includes(e.color) && !/^#[0-9a-f]{6}$/i.test(e.color)) err(`${p}.color`, `unknown colour "${e.color}"`, dym(e.color, COLORS));
      if (e.id && ["hline", "trendline", "posTool", "note", "zone", "fib", "box", "gap", "arrow", "callout", "liq", "image", "limit", "stop", "takeProfit", "market"].includes(e.type)) { if (allIds.has(e.id)) err(`${p}.id`, `duplicate id "${e.id}"`, "ids must be unique"); allIds.add(e.id); }
      if (e.type === "indicator" && e.id && !ids.has(e.id)) err(`${p}.id`, `no indicator "${e.id}"`, dym(e.id, [...ids]));
      if (e.type === "focus" && !FOCUS.includes(e.on)) err(`${p}.on`, `unknown focus "${e.on}"`, dym(e.on, ["chart", "book", "orders"]));
      if (e.type === "zone" && !ZONES.includes(e.kind)) err(`${p}.kind`, `unknown zone kind "${e.kind}"`, dym(e.kind, ZONES));
      if (e.type === "hline" && e.kind != null && !HLINE_KINDS.includes(e.kind)) err(`${p}.kind`, `unknown line kind "${e.kind}"`, dym(e.kind, HLINE_KINDS));
      if (e.type === "box" && e.kind != null && !BOX_KINDS.includes(e.kind)) err(`${p}.kind`, `unknown box kind "${e.kind}"`, dym(e.kind, BOX_KINDS));
      if (e.type === "highlight" && !HIGHLIGHTS.includes(e.on)) err(`${p}.on`, `unknown highlight "${e.on}"`, dym(e.on, ["bestAsk", "bestBid"]));
      if (e.type === "trendline" || e.type === "fib") { refCheck(err, warn, `${p}.from`, e.from); refCheck(err, warn, `${p}.to`, e.to); }
      if (e.type === "arrow") { refCheck(err, warn, `${p}.to`, e.to); if (e.from) refCheck(err, warn, `${p}.from`, e.from); }
      if (e.type === "callout") { refCheck(err, warn, p, { c: e.c, i: e.i, p: e.p, on: e.on }); if ([...String(e.text || "")].length > 60) warn(`${p}.text`, "callout longer than 60 characters", "one short idea; use \\n for a second line"); }
      if (e.type === "gap" && e.c == null && e.i == null) err(p, "gap needs c or i (the candle that opened away from the previous close)", "c: 3");
      if (e.type === "liq" && e.price == null && !e.for) err(p, "liq needs price, or for (a limit id) + lev", 'for: "L1", lev: 10');
      if (e.type === "fib" && e.levels) e.levels.forEach((lv, j) => { if (typeof lv !== "number" || lv < -1 || lv > 2) err(`${p}.levels[${j}]`, `level ${lv}`, "levels are fractions, e.g. 0.618"); });
      if (e.type === "chartStyle" && G.TXC && !G.TXC.STYLES.includes(e.style)) err(`${p}.style`, `unknown chart style "${e.style}"`, dym(e.style, G.TXC.STYLES));
      if (e.type === "image") { imgCheck(err, warn, `${p}.src`, e.src, e.alt); if (G.TXI && !G.TXI.MODES.includes(e.mode)) err(`${p}.mode`, `unknown image mode "${e.mode}"`, dym(e.mode, G.TXI.MODES));
        if (e.corner && !["tl", "tr", "bl", "br"].includes(e.corner)) err(`${p}.corner`, `unknown corner "${e.corner}"`, dym(e.corner, ["tl", "tr", "bl", "br"])); markCheck(err, warn, time, `${p}.marks`, e.marks); }
      if (e.type === "mascot" && !(G.TX ? G.TX.MASCOT_MODES : ["corner", "small", "hidden", "none"]).includes(e.mode)) err(`${p}.mode`, `unknown mascot mode "${e.mode}"`, dym(e.mode, ["corner", "small", "hidden", "none"]));
      if (e.type === "stop" && e.walk) (e.walk || []).forEach((lv, j) => { if (!Array.isArray(lv) || lv.length !== 2) err(`${p}.walk[${j}]`, "level must be [price, qty]", "[99.0, 300]"); });
      if (["limit", "stop", "takeProfit"].includes(e.type)) { orderIds.add(e.id); if (e.side && !["buy", "sell"].includes(e.side)) err(`${p}.side`, `side "${e.side}"`, dym(e.side, ["buy", "sell"])); if (e.expect != null) time(`${p}.expect`, e.expect); }
      if (["stop", "takeProfit"].includes(e.type) && e.for && !orderIds.has(e.for)) err(`${p}.for`, `no limit order "${e.for}" before this event`, dym(e.for, [...orderIds]));
      if ((e.type === "close" || (e.type === "liq" && e.for)) && !orderIds.has(e.id === undefined || e.type === "liq" ? e.for : e.id)) { const id = e.type === "liq" ? e.for : e.id; err(`${p}.${e.type === "liq" ? "for" : "id"}`, `no limit order "${id}"`, dym(id, [...orderIds])); }
      if (["move", "cancel"].includes(e.type) && e.id && !orderIds.has(e.id)) err(`${p}.id`, `no order "${e.id}"`, dym(e.id, [...orderIds]));
      if (["hline", "trendline", "posTool", "note", "zone", "fib", "box", "gap", "arrow", "callout", "liq"].includes(e.type)) objIds.add(e.id);
      if (["toolMove", "remove"].includes(e.type) && e.id && !objIds.has(e.id)) err(`${p}.id`, `no drawing "${e.id}"`, dym(e.id, [...objIds]));
      if (e.type === "market") { let sum = 0; (e.levels || []).forEach((lv, j) => { if (!Array.isArray(lv) || lv.length !== 2) err(`${p}.levels[${j}]`, "level must be [price, qty]", "[99.85, 300]"); else sum += lv[1]; });
        if (sum < e.qty) warn(`${p}.levels`, `levels hold ${sum} < qty ${e.qty}: the order would not fill completely`, "add a level or lower qty"); }
    });
    return out;
  }
  function markCheck(err, warn, time, path, marks) { const MK = ["id", "at", "x", "y", "w", "h", "label", "color", "arrow"];
    (marks || []).forEach((mk, j) => { const p = `${path}[${j}]`; if (mk.at != null) time(`${p}.at`, mk.at); for (const k of ["x", "y"]) if (typeof mk[k] !== "number" || mk[k] < 0 || mk[k] > 1) err(`${p}.${k}`, `${k} must be 0..1 (fraction of the picture)`, `${k}: 0.42`);
      if (mk.arrow != null && !["left", "right", "up", "down"].includes(mk.arrow)) err(`${p}.arrow`, `unknown arrow "${mk.arrow}"`, dym(mk.arrow, ["left", "right", "up", "down"]));
      for (const k of Object.keys(mk)) if (!MK.includes(k)) warn(`${p}.${k}`, `unknown key "${k}"`, dym(k, MK)); }); }

  function check(m) {
    const out = [], warn = (path, msg, fix) => out.push({ level: "warn", path, msg, fix });
    for (const o of m.orderList) {
      const e = m.EV.find((x) => x.id === o.id && x.type === o.kind);
      if (o.kind === "limit" && o.filled == null) warn(`order ${o.id}`, "limit never filled", "move the path / pick a price the data touches");
      if (o.kind === "limit" && o.filled != null && e && e.expect != null) { const want = L.timeOf(e.expect, m.CAP); if (Math.abs(o.filled - want) > 1.5) warn(`order ${o.id}`, `fills at ${o.filled.toFixed(2)} s, narration expects ${want.toFixed(2)} s`, "move the path keyframes"); }
      if (o.kind !== "limit" && e && e.expect != null) { const want = L.timeOf(e.expect, m.CAP); if (o.triggered == null) warn(`order ${o.id}`, "never triggered", "move the path"); else if (Math.abs(o.triggered - want) > 1.5) warn(`order ${o.id}`, `triggers at ${o.triggered.toFixed(2)} s, narration expects ${want.toFixed(2)} s`, "move the path keyframes"); }
    }
    for (const e of m.EV) { if (e.type === "gap") { const g = e.i != null ? e.i : m.Hh + (e.c ?? 0); if (g < 1 || g >= m.N) warn(`gap ${e.id}`, `candle ${g} is outside the data`, "pick c / i inside the chart"); else if (Math.abs(m.O[g] - m.C[g - 1]) < m.tick * 2) warn(`gap ${e.id}`, `candle ${g} opens at the previous close (no gap to show)`, 'use gen step { kind: "gap" } or pick another candle'); } }
    return out;
  }
  G.TXV = { validate, check, EVENT_FIELDS, SCENE_KEYS, imgCheck, dym };
})(typeof window !== "undefined" ? window : globalThis);

// ---- mascot / steps / plan / panels / zoom / lesson cards / pacing ----
(function (G) {
  const L = G.TXL, M = G.TXM, dym = G.TXV.dym;
  const CUE_FIELDS = ["at", "pose", "expr", "target", "blend", "reach", "tilt", "guide", "note"];
  const MASCOT_KEYS = ["mode", "at", "cues", "mouth", "guideLine"];
  const STEP_ICONS = ["contract", "long", "short", "leverage", "margin", "costs", "cautions", "entry", "sl", "tp", "outcomes", "size", "checklist", "candle", "chart", "quiz", "image", "recap", "risk", "funding", "liquidation", "fib", "news", "indicator", "concept"];
  const PLAN_FIELDS = ["id", "label", "value", "at", "color"];
  const COLORS = ["up", "down", "amber", "textHi", "textMid", "text", "violet", "blue", "cyan", "pink"];
  // fields per lesson card type (beyond type / title / at / alt)
  const CARD_FIELDS = {
    ticket: ["pulse"], contract: ["price", "dealAt", "futureAt", "futureText"], rows: ["rows", "slots", "rowH", "headPx", "textPx", "inline", "mode"],
    position: ["pos", "side", "rule", "pnlDec"], compare: ["a", "b", "aAt", "bAt", "longAt", "shortAt"],
    leverage: ["barsAt", "marginAt", "valueAt", "timesAt", "marginText", "valueText", "timesText", "marginLabel", "valueLabel", "ratio", "rows"],
    margin: ["pos", "deposit", "call", "close", "caption", "callAt", "closeAt", "noteAt", "callText", "closeText", "note", "equityLabel", "callStatus", "closeStatus"],
    concept: ["term", "en", "def", "diagram", "termAt", "defAt", "diagramAt", "note", "noteAt", "termPx", "ratio", "bid", "ask", "spreadText", "from", "to", "pipText", "fundingText"],
    example: ["lines", "result", "note"], quiz: ["q", "options", "answer", "askAt", "thinkAt", "revealAt", "explain", "explainAt", "stagger"],
    glossary: ["terms", "cols"], warning: ["level", "head", "text", "icon", "items", "headAt"], checklist: ["items", "rows", "inline"], recap: ["rows", "items", "slots", "rowH", "mode", "headPx", "textPx"],
    risk: ["items", "rowH"], pause: ["q", "secs", "head", "askAt"], image: ["src", "fit", "kb", "caption", "marks", "dur"],
    news: ["headline", "date", "src", "body", "source", "masthead", "headAt", "bodyAt", "kb", "marks"], wipe: ["before", "after", "labelBefore", "labelAfter", "wipeAt", "wipeDur", "fit", "caption"],
  };
  function validate(S, CAP, TOTAL) {
    const out = [], err = (path, msg, fix) => out.push({ level: "error", path, msg, fix }), warn = (path, msg, fix) => out.push({ level: "warn", path, msg, fix });
    const time = (path, v) => { try { return L.timeOf(v, CAP); } catch (e) { err(path, e.message, 'use a number or a caption key, e.g. "b1+0.4"'); return null; } };
    const D = S.mascot;
    if (D) {
      for (const k of Object.keys(D)) if (!MASCOT_KEYS.includes(k)) warn(`mascot.${k}`, `unknown key "${k}"`, dym(k, MASCOT_KEYS));
      if (D.mode != null && !["corner", "small", "hidden", "none"].includes(D.mode)) err("mascot.mode", `unknown mascot mode "${D.mode}"`, dym(D.mode, ["corner", "small", "hidden", "none"]));
      const at = D.at || {}; if (D.at) for (const k of ["x", "y"]) if (typeof at[k] !== "number") err(`mascot.at.${k}`, "must be a number", "at: { x: 124, y: 1652, scale: 0.5 }");
      const poses = Object.keys(M.POSES), exprs = Object.keys(M.EXPRS); let last = -Infinity;
      (D.cues || []).forEach((c, i) => { const p = `mascot.cues[${i}]`;
        const t = time(`${p}.at`, c.at); if (t != null) { if (t < last - 1e-6) warn(`${p}.at`, `cue at ${t.toFixed(2)} s is before the previous cue (${last.toFixed(2)} s)`, "keep cues in time order"); last = Math.max(last, t); }
        if (!c.pose) err(`${p}.pose`, "missing pose", `pose: one of ${poses.join(", ")}`); else if (!M.POSES[c.pose]) err(`${p}.pose`, `unknown pose "${c.pose}"`, dym(c.pose, poses));
        if (c.expr != null && !M.EXPRS[c.expr]) err(`${p}.expr`, `unknown expression "${c.expr}"`, dym(c.expr, exprs));
        if (c.pose === "point") { if (c.target == null) err(`${p}.target`, 'pose "point" needs a target', `target: one of ${M.TARGETS.join(", ")} or { x, y }`);
          else if (typeof c.target === "string" && !M.TARGETS.includes(c.target)) err(`${p}.target`, `unknown target "${c.target}"`, dym(c.target, M.TARGETS));
          else if (typeof c.target === "object" && (typeof c.target.x !== "number" || typeof c.target.y !== "number")) err(`${p}.target`, "target {x, y} must be numbers inside 1080x1920", "target: { x: 640, y: 720 }"); }
        else if (c.target != null) warn(`${p}.target`, `target is ignored for pose "${c.pose}"`, 'use pose: "point"');
        for (const k of Object.keys(c)) if (!CUE_FIELDS.includes(k)) warn(`${p}.${k}`, `unknown field "${k}"`, dym(k, CUE_FIELDS)); });
      const mo = D.mouth;
      if (D.cues && (!mo || typeof mo.levels !== "string") && !(G.TTS_TIMING && G.TTS_TIMING.envelope)) warn("mascot.mouth", "no mouth envelope: the mouth will stay closed", "make the voice first (it writes the voice envelope into timing.js)");
      else if (mo) { if (/[^0-9]/.test(mo.levels)) err("mascot.mouth.levels", "levels must be digits 0-9 only (one per frame)", "remove mascot.mouth (the voice envelope in timing.js is used)");
        const need = Math.round(TOTAL * (mo.fps || 30)); if (Math.abs(mo.levels.length - need) > (mo.fps || 30) * 0.5) warn("mascot.mouth.levels", `${mo.levels.length} frames but the voice is ${need} frames long`, "the voice changed: remove mascot.mouth"); }
    }
    if (S.narrator) for (const k of Object.keys(S.narrator)) if (k !== "bar") warn(`narrator.${k}`, `unknown key "${k}"`, dym(k, ["bar"]));
    if (S.edu != null && S.edu !== false && typeof S.edu === "object") for (const k of Object.keys(S.edu)) if (k !== "text") warn(`edu.${k}`, `unknown key "${k}"`, dym(k, ["text"]));
    // FINANCE SAFETY: a clip that shows a position, an order, P/L, margin or leverage must carry the line
    // "ข้อมูลจำลอง · เพื่อการศึกษา · ไม่ใช่คำแนะนำการลงทุน" (or "ข้อมูล: <source> · ..." for the creator's own data)
    const MONEY_EV = ["limit", "stop", "takeProfit", "market", "close", "liq", "zone", "posTool"], MONEY_CARD = ["ticket", "position", "margin", "leverage", "contract"];
    const money = (S.events || []).some((e) => e && MONEY_EV.includes(e.type)) || !!(S.plan && (S.plan.rows || []).length) || Object.values(S.lessons || {}).some((c) => c && MONEY_CARD.includes(c.type));
    const srcd = !!((S.market && S.market.data && S.market.data.source) || S.source);
    const eduText = S.edu && typeof S.edu === "object" && S.edu.text;
    if (S.shots != null) { if (typeof S.shots !== "object" || Array.isArray(S.shots)) err("shots", "shots must be an object { <shotId>: \"what this shot teaches\" }", 'shots: { s0: "term card: what a pip is" }');
      else for (const [k, v] of Object.entries(S.shots)) if (typeof v !== "string") err(`shots.${k}`, "must be a short text (a plan note, not drawn)", `shots: { ${k}: "concept card" }`); }
    if (S.edu === false) (money ? err : warn)("edu", money ? "the education line is off but this clip shows a position / order / P&L / margin" : "the education line is off", "remove edu: false (the line ข้อมูลจำลอง · เพื่อการศึกษา · ไม่ใช่คำแนะนำการลงทุน must stay on)");
    else if (eduText && money && !(/เพื่อการศึกษา/.test(eduText) && /ไม่ใช่คำแนะนำการลงทุน/.test(eduText) && (srcd || /ข้อมูลจำลอง/.test(eduText)))) err("edu.text", "the custom education line must say เพื่อการศึกษา and ไม่ใช่คำแนะนำการลงทุน" + (srcd ? "" : " and ข้อมูลจำลอง"), "drop edu.text (the default line is correct) or include those words");
    // no signals / targets / promises in the spoken or shown text (warning: words can be fine in context, e.g. "ไม่มีใครการันตีกำไร")
    const BAD = /(ซื้อเลย|ขายเลย|เข้าเลย|สัญญาณซื้อ|สัญญาณขาย|เป้าราคา|ราคาเป้าหมาย|กำไรแน่นอน|การันตีกำไร|รวยเร็ว|รวยง่าย|ได้กำไรชัวร์|ชัวร์\s*100|ไม่มีทางขาดทุน|ทำกำไรง่าย|buy now|sell now|price target|guaranteed (profit|return)|easy (money|profit)|can'?t lose|risk[- ]free)/i;
    const said = (CAP || []).map((c) => [c.key, (c.text || "") + " " + (c.say || "")]);
    for (const [id, c] of Object.entries(S.lessons || {})) said.push([`lessons.${id}`, JSON.stringify(c)]);
    for (const [k, t] of said) { const m = BAD.exec(t); if (m) warn(k, `"${m[0]}" sounds like a trading signal, price target or profit promise`, "this style is education only: explain how a thing works, never what to buy or sell or what price comes next"); }
    (S.steps || []).forEach((s, i) => { time(`steps[${i}].at`, s.at); if (!STEP_ICONS.includes(s.icon) && !(G.TXS && G.TXS.ICONS.includes(s.icon))) err(`steps[${i}].icon`, `unknown icon "${s.icon}"`, dym(s.icon, STEP_ICONS)); });
    const plan = S.plan || {}; const ids = new Set();
    (plan.rows || []).forEach((r, i) => { const p = `plan.rows[${i}]`; for (const k of ["id", "label", "value", "at"]) if (r[k] == null) err(`${p}.${k}`, "missing", `add ${k}`);
      time(`${p}.at`, r.at); if (ids.has(r.id)) err(`${p}.id`, `duplicate id "${r.id}"`, "ids must be unique"); ids.add(r.id);
      if (r.color && !COLORS.includes(r.color) && !/^#[0-9a-f]{6}$/i.test(r.color)) err(`${p}.color`, `unknown colour "${r.color}"`, dym(r.color, COLORS));
      for (const k of Object.keys(r)) if (!PLAN_FIELDS.includes(k)) warn(`${p}.${k}`, `unknown field "${k}"`, dym(k, PLAN_FIELDS)); });
    const TX = G.TX || {}, presets = Object.keys(TX.PRESETS || {}), keys = TX.PANEL_KEYS || [], zt = M.TARGETS.filter((x) => x !== "focus");
    if (S.panels) { for (const k of Object.keys(S.panels)) if (!["initial", "set"].includes(k)) warn(`panels.${k}`, `unknown key "${k}"`, dym(k, ["initial", "set"]));
      if (S.panels.initial && presets.length && !presets.includes(S.panels.initial)) err("panels.initial", `unknown preset "${S.panels.initial}"`, dym(S.panels.initial, presets)); }
    (S.events || []).forEach((e, i) => { const p = `events[${i}]`;
      if (e.type === "panels") { if (e.preset && presets.length && !presets.includes(e.preset)) err(`${p}.preset`, `unknown preset "${e.preset}"`, dym(e.preset, presets));
        if (!e.preset && !e.set) err(p, "panels needs a preset or set", `preset: one of ${presets.join(", ")}`);
        for (const k of Object.keys(e.set || {})) { if (!keys.includes(k)) err(`${p}.set.${k}`, `unknown panel "${k}"`, dym(k, keys)); }
        if (e.height != null && (e.height < 0 || e.height > 1080)) err(`${p}.height`, "panel height must be 0-1080 px", "height: 300"); }
      if (e.type === "zoom") { if (!zt.includes(e.target)) err(`${p}.target`, `unknown focus target "${e.target}"`, dym(e.target, zt));
        if (e.scale != null && (e.scale < 1 || e.scale > 4)) warn(`${p}.scale`, "scale outside 1-4", "scale: 1.7");
        if (e.dim != null && !["dim", "hide", "none"].includes(e.dim)) err(`${p}.dim`, `unknown dim "${e.dim}"`, dym(e.dim, ["dim", "hide", "none"]));
        if (e.callout && [...e.callout].length > 34) warn(`${p}.callout`, "callout longer than 34 characters", "keep it short"); } });
    const LS = G.TXS, cards = S.lessons || {}, cardIds = Object.keys(cards);
    if (LS) for (const id of cardIds) { const cd = cards[id], p = `lessons.${id}`;
      if (!LS.CARD_TYPES.includes(cd.type)) { err(`${p}.type`, `unknown card type "${cd.type}"`, dym(cd.type, LS.CARD_TYPES)); continue; }
      const ok = ["type", "title", "at", "alt", ...(CARD_FIELDS[cd.type] || [])]; for (const k of Object.keys(cd)) if (!ok.includes(k)) warn(`${p}.${k}`, `unknown field "${k}" for a ${cd.type} card`, dym(k, ok));
      for (const k of Object.keys(cd)) if (/At$/.test(k) || k === "at") time(`${p}.${k}`, cd[k]);
      (cd.pulse || []).forEach((q, i) => { time(`${p}.pulse[${i}].at`, q.at); if (!["buy", "sell"].includes(q.on)) err(`${p}.pulse[${i}].on`, `unknown button "${q.on}"`, dym(q.on, ["buy", "sell"])); });
      if ((cd.type === "position" || cd.type === "margin") && !(S.events || []).some((e) => e.type === "limit" && e.id === cd.pos)) err(`${p}.pos`, `no limit order "${cd.pos}" in events`, dym(cd.pos, (S.events || []).filter((e) => e.type === "limit").map((e) => e.id)));
      const list = cd.rows || cd.items || [];
      let lastT = -Infinity; if (Array.isArray(list)) list.forEach((r, i) => { const rp = `${p}.${cd.rows ? "rows" : "items"}[${i}]`; if (r.at != null) { const tt = time(`${rp}.at`, r.at); if (tt != null) { if (tt < lastT) warn(`${rp}.at`, "row appears before the row above it", "keep rows in time order (one new thing at a time)"); lastT = tt; } }
        if (!r.head && !r.text) err(`${rp}.head`, "missing", 'head: "ค่าธรรมเนียม"'); if (r.icon && !LS.ICONS.includes(r.icon)) err(`${rp}.icon`, `unknown icon "${r.icon}"`, dym(r.icon, LS.ICONS));
        if (r.color && !COLORS.includes(r.color) && !/^#[0-9a-f]{6}$/i.test(r.color)) err(`${rp}.color`, `unknown colour "${r.color}"`, dym(r.color, COLORS));
        for (const k of Object.keys(r)) if (!["id", "at", "icon", "head", "text", "color", "note", "done"].includes(k)) warn(`${rp}.${k}`, `unknown field "${k}"`, dym(k, ["id", "at", "icon", "head", "text", "color", "note", "done"])); });
      if (cd.type === "concept") { if (!cd.term) err(`${p}.term`, "missing", 'term: "เลเวอเรจ"'); if (!cd.def) err(`${p}.def`, "missing", "def: one short sentence"); if (cd.diagram && !LS.DIAGRAMS.includes(cd.diagram)) err(`${p}.diagram`, `unknown diagram "${cd.diagram}"`, dym(cd.diagram, LS.DIAGRAMS)); }
      if (cd.type === "quiz") { const n = (cd.options || []).length; if (n < 2 || n > 4) err(`${p}.options`, `${n} options`, "give 2-4 options"); if (!(cd.answer >= 0 && cd.answer < n)) err(`${p}.answer`, `answer ${cd.answer} is not an option index`, `answer: 0..${n - 1}`);
        if (cd.revealAt == null) err(`${p}.revealAt`, "missing", 'revealAt: "q2" (the line that says the answer)'); else { const a = time(`${p}.askAt`, cd.askAt ?? cd.at ?? 0), r = time(`${p}.revealAt`, cd.revealAt); if (a != null && r != null && r - a < 2) warn(`${p}.revealAt`, `only ${(r - a).toFixed(1)} s of think time`, "give viewers >= 2 s (3 s is better)"); }
        (cd.options || []).forEach((o, i) => { if ([...String(o)].length > 34) warn(`${p}.options[${i}]`, "option longer than 34 characters", "shorten it"); }); }
      if (cd.type === "example") { (cd.lines || []).forEach((ln, i) => { time(`${p}.lines[${i}].at`, ln.at); for (const k of Object.keys(ln)) if (!["at", "label", "value", "color"].includes(k)) warn(`${p}.lines[${i}].${k}`, `unknown field "${k}"`, dym(k, ["at", "label", "value", "color"])); });
        if (cd.result) { time(`${p}.result.at`, cd.result.at); for (const k of Object.keys(cd.result)) if (!["at", "label", "value", "color"].includes(k)) warn(`${p}.result.${k}`, `unknown field "${k}"`, dym(k, ["at", "label", "value", "color"])); } }
      if (cd.type === "glossary") (cd.terms || []).forEach((it, i) => { time(`${p}.terms[${i}].at`, it.at); if (!it.term) err(`${p}.terms[${i}].term`, "missing", 'term: "สเปรด"'); for (const k of Object.keys(it)) if (!["id", "at", "term", "en", "def", "color"].includes(k)) warn(`${p}.terms[${i}].${k}`, `unknown field "${k}"`, dym(k, ["id", "at", "term", "en", "def", "color"])); });
      if (cd.type === "compare") for (const s of ["a", "b"]) if (cd[s]) { for (const k of Object.keys(cd[s])) if (!["title", "icon", "color", "head", "text"].includes(k)) warn(`${p}.${s}.${k}`, `unknown field "${k}"`, dym(k, ["title", "icon", "color", "head", "text"])); if (cd[s].icon && !LS.ICONS.includes(cd[s].icon)) err(`${p}.${s}.icon`, `unknown icon "${cd[s].icon}"`, dym(cd[s].icon, LS.ICONS)); }
      if (cd.type === "warning" && cd.level && !["caution", "risk"].includes(cd.level)) err(`${p}.level`, `unknown level "${cd.level}"`, dym(cd.level, ["caution", "risk"]));
      if (cd.type === "image") G.TXV.imgCheck(err, warn, `${p}.src`, cd.src, cd.alt);
      if (cd.type === "news") { if (!cd.headline) err(`${p}.headline`, "missing", "headline: a short made-up headline (no real outlet names)"); if (cd.src) G.TXV.imgCheck(err, warn, `${p}.src`, cd.src, cd.alt); }
      if (cd.type === "wipe") { G.TXV.imgCheck(err, warn, `${p}.before`, cd.before, cd.alt); G.TXV.imgCheck(err, warn, `${p}.after`, cd.after, cd.alt, false); if (cd.wipeAt == null) err(`${p}.wipeAt`, "missing", 'wipeAt: "b2"'); }
    }
    (S.events || []).forEach((e, i) => { if (e.type === "lesson" && !cards[e.id]) err(`events[${i}].id`, `no lesson card "${e.id}"`, dym(e.id, cardIds)); });
    // pacing: two panel / card / zoom changes closer than 1 s; a lesson card on screen < 4 s (slow lessons: 6-10 s per idea)
    const ch = (S.events || []).filter((e) => ["panels", "lesson", "zoom", "chartStyle", "image"].includes(e.type)).map((e) => { try { return { e, t: L.timeOf(e.at, CAP) }; } catch { return null; } }).filter(Boolean).sort((a, b) => a.t - b.t);
    for (let i = 1; i < ch.length; i++) { const a = ch[i - 1], b = ch[i]; const pair = [a.e.type, b.e.type].sort().join("+"); if (b.t - a.t < 0.95 && !["lesson+panels", "image+panels", "lesson+mascot"].includes(pair)) warn(`events (${a.e.type}@${a.e.at} / ${b.e.type}@${b.e.at})`, "two screen changes within 1 s", "space them >= 1 s apart (slow pace)"); }
    const ls = ch.filter((x) => x.e.type === "lesson"); for (let i = 0; i < ls.length; i++) { const end = i + 1 < ls.length ? ls[i + 1].t : TOTAL; if (end - ls[i].t < 4 && end < TOTAL - 0.5) warn(`events (lesson ${ls[i].e.id})`, `card on screen only ${(end - ls[i].t).toFixed(1)} s`, "one idea per scene, 6-10 s (>= 4 s)"); }
    if (S.checklist) (S.checklist.items || []).forEach((it, i) => { if (!it.head || !it.text) err(`checklist.items[${i}]`, "needs head + text", '{ head: "จุดเข้า", text: "…" }'); });
    return out;
  }
  G.TXMV = { validate, STEP_ICONS, CARD_FIELDS };
})(typeof window !== "undefined" ? window : globalThis);
// genhaha:9a081f76eea2
