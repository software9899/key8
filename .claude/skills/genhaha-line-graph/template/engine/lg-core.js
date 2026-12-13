// lg-core.js — line-graph shared core: registries (themes / kinds / intros / payoffs), number + x formatting, time specs, layout constants and
// the scene validator. Pure data + pure functions; loaded by the browser kit (lg-kit.js) AND by tools/lg-sync.mjs in node (vm), so the lint and
// the render agree on every rule. No DOM here. Deterministic: rnd(seed) only, never Math.random / Date.
(function () {
  const C = {};
  // ---------- registries (schema.json lists the same names; tools/lg-sync.mjs fails if they drift) ----------
  C.THEMES = {
    light:  { bg: "#ffffff", fg: "#000000", line: "#000000", mute: "#7d7d7d", axis: "#a3a3a3", grid: "#e6e6e6", cap: "#1a1a1a", cmp: "#a0a0a0", bar: "#d4d4d4", band: "#000000", bandA: 0.045, glow: 0 },
    dark:   { bg: "#000000", fg: "#ffffff", line: "#ffffff", mute: "#8a8a8a", axis: "#707070", grid: "#262626", cap: "#ececec", cmp: "#6e6e6e", bar: "#3a3a3a", band: "#ffffff", bandA: 0.07, glow: 0 },
    paper:  { bg: "#f3ecdf", fg: "#2b2118", line: "#2b2118", mute: "#75664f", axis: "#a8987f", grid: "#e0d4bf", cap: "#2b2118", cmp: "#b0412e", bar: "#d9ccb4", band: "#7a5a2e", bandA: 0.08, glow: 0 },
    accent: { bg: "#ffffff", fg: "#000000", line: "#e5484d", mute: "#7d7d7d", axis: "#a3a3a3", grid: "#ececec", cap: "#1a1a1a", cmp: "#a0a0a0", bar: "#f3c6c7", band: "#e5484d", bandA: 0.07, glow: 0 },
    neon:   { bg: "#070b16", fg: "#e9f1ff", line: "#3ef2e0", mute: "#7180a3", axis: "#3d4a6b", grid: "#141d33", cap: "#dfe7f7", cmp: "#ff5fb7", bar: "#173a45", band: "#3ef2e0", bandA: 0.08, glow: 0.2 },
  };
  C.KINDS = ["line", "step", "area", "bars"];
  C.INTROS = ["people", "waffle", "pictogram", "bars", "ticker", "none"];
  C.PAYOFFS = ["drop", "zoom", "ratio", "none"];
  C.XFMT = ["auto", "year", "month", "category"];
  C.MONTHS = ["ม.ค.", "ก.พ.", "มี.ค.", "เม.ย.", "พ.ค.", "มิ.ย.", "ก.ค.", "ส.ค.", "ก.ย.", "ต.ค.", "พ.ย.", "ธ.ค."];
  // ---------- layout: 9:16 (1080×1920, phone safe area: text inside y 250–1520, left of x 960) or 16:9 (1920×1080: big number + labels in the left column x 110–780,
  // the chart across x 840–1790 / y 190–720, captions on the lane y 826–960, source below; text inside x 90–1830, y 80–1000) ----------
  // fs = font scale (16:9 text is read on a 1080-high frame, so annotations are drawn 1.3x larger); introX/introW/cx/introY0/1 = the box the first-shot recipes fill
  const TALL = { wide: false, W: 1080, H: 1920, X0: 120, X1: 940, Y0: 1200, Y1: 760, labY: 290, numY: 338, numSize: 210, numW: 840, rdY: 600, tickY: 1252, capY: 1292, capSize: 46, capW: 860, srcY: 1460, introY0: 800, introY1: 1180, introX: 120, introW: 840, cx: 540, fs: 1, labSize: 38, srcSize: 26, plotX: 30, plotW: 1020, zx: 540, zy: 980, ratioDx: 10, maxTicks: 5 };
  const WIDE = { wide: true, W: 1920, H: 1080, X0: 880, X1: 1800, Y0: 720, Y1: 190, labY: 170, numY: 235, numSize: 250, numW: 700, rdY: 520, tickY: 774, capY: 800, capSize: 52, capW: 1700, srcY: 950, introY0: 200, introY1: 710, introX: 880, introW: 920, cx: 1340, fs: 1.3, labSize: 44, srcSize: 33, plotX: 790, plotW: 1100, zx: 1340, zy: 455, ratioDx: 10, maxTicks: 7 };
  C.L = Object.assign({}, TALL);
  C.TALL = TALL; C.WIDE = WIDE;
  // the frame comes from #root data-width/height (the page), or is forced (the skill's node lint knows it from the project): call before check / build
  C.setWide = (wide) => { C._forced = !!wide; Object.assign(C.L, wide ? WIDE : TALL); if (typeof document !== "undefined") document.documentElement.classList.toggle("lg-wide", !!wide); };
  C.fit = () => { if (C._forced != null || typeof document === "undefined") return C.L.wide; const r = document.getElementById("root"); const wide = !!r && parseFloat(r.dataset.width) > parseFloat(r.dataset.height); if (wide !== C.L.wide) { Object.assign(C.L, wide ? WIDE : TALL); document.documentElement.classList.toggle("lg-wide", wide); } return wide; };
  C.F = (n) => Math.round(n * C.L.fs);

  // ---------- small helpers ----------
  C.rnd = (seed) => { let s = (Math.abs(Math.floor(seed || 1)) % 2147483646) + 1; return () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; };
  // text width estimate in px for Kanit (Thai combining marks take no width)
  C.estW = (s, size) => { let w = 0; for (const ch of String(s)) { if (/[ัิ-ฺ็-๎]/.test(ch)) continue; w += /[0-9]/.test(ch) ? 0.58 : /\s/.test(ch) ? 0.26 : /[.,:]/.test(ch) ? 0.25 : /[%฿$]/.test(ch) ? 0.8 : /[A-Z]/.test(ch) ? 0.64 : 0.52; } return w * size; };
  C.didYou = (name, list) => { const d = (a, b) => { const m = [...Array(b.length + 1).keys()]; for (let i = 1; i <= a.length; i++) { let p = m[0]; m[0] = i; for (let j = 1; j <= b.length; j++) { const t = m[j]; m[j] = Math.min(m[j] + 1, m[j - 1] + 1, p + (a[i - 1] === b[j - 1] ? 0 : 1)); p = t; } } return m[b.length]; }; let best = null, bd = 1e9; for (const x of list) { const v = d(String(name), String(x)); if (v < bd) { bd = v; best = x; } } return best != null && bd <= Math.max(2, String(name).length / 2) ? best : null; };

  // ---------- data normalisation ----------
  C.xs = (S) => { const x = S.x; if (Array.isArray(x)) return x.slice(); if (x && typeof x === "object" && x.from != null) { const out = [], st = x.step || 1; for (let v = x.from; v <= x.to + 1e-9; v += st) out.push(+v.toFixed(6)); return out; } return (S.y || []).map((_, i) => i); };
  C.xfmt = (S) => { const f = S.xfmt || "auto"; if (f !== "auto") return f; const x = C.xs(S); if (x.every((v) => typeof v === "string" && /^\d{4}-\d{2}$/.test(v))) return "month"; if (x.every((v) => typeof v === "number" && v > 1000 && v < 3000 && Number.isInteger(v))) return "year"; return "category"; };
  C.xLabel = (S, i, long) => { const x = C.xs(S)[i], f = C.xfmt(S), be = S.be ? 543 : 0; if (x == null) return ""; if (f === "year") return String(x + be); if (f === "month") { const [y, m] = String(x).split("-").map(Number); return long ? `${C.MONTHS[m - 1]} ${y + be}` : C.MONTHS[m - 1]; } return String(x); };
  C.indexOf = (S, v) => { const x = C.xs(S); let i = x.findIndex((a) => a === v || String(a) === String(v)); return i; };
  C.unit = (S) => Object.assign({ prefix: "", suffix: "", decimals: 0, scale: 1 }, S.unit || {});
  C.fmt = (S, v) => { const u = C.unit(S), d = Math.max(0, Math.min(4, u.decimals | 0)), k = Math.pow(10, d), r = Math.round((v / (u.scale || 1)) * k) / k; return { pre: u.prefix || "", num: r.toLocaleString("en-US", { minimumFractionDigits: d, maximumFractionDigits: d }), suf: u.suffix || "" }; };
  C.fmtStr = (S, v) => { const f = C.fmt(S, v); return f.pre + f.num + f.suf; };
  // short suffixes ("%", "฿") sit at full size; word suffixes (" ล้านคน", " คน") are drawn smaller → width estimate of the big number
  C.numW = (S, v, size) => { const f = C.fmt(S, v), small = f.suf.length > 2; return C.estW(f.pre + f.num + (small ? "" : f.suf), size) + (small ? C.estW(f.suf, size * 0.3) : 0); };

  // ---------- seed-driven defaults ("auto") ----------
  C.resolveAuto = (S) => {
    const r = C.rnd(S.seed || 1), pick = (a) => a[Math.floor(r() * a.length) % a.length];
    const out = Object.assign({}, S);
    if (S.beats && !Array.isArray(S.beats) && typeof S.beats === "object") out.beats = Object.keys(S.beats).map((k) => Object.assign({ shot: k }, S.beats[k]));   // beats as { s1: { to: 1960 }, s2: {} } (keyed by shot id) or as [{ shot, to }]
    if (!out.theme || out.theme === "auto") out.theme = S.theme === "auto" ? pick(Object.keys(C.THEMES)) : "light";
    if (out.kind === "auto") out.kind = pick(C.xfmt(S) === "month" || C.xfmt(S) === "category" ? ["bars", "area"] : ["line", "area", "step"]);
    if (!out.kind) out.kind = "line";
    const intro = Object.assign({}, S.intro || {});
    if (!intro.mode || intro.mode === "auto") {
      const u = C.unit(S), v0 = (S.y || [0])[0];
      intro.mode = u.suffix.trim() === "%" ? pick(["people", "waffle"]) : v0 > 0 && v0 <= 12 && (u.decimals || 0) <= 1 ? "pictogram" : S.compare ? "bars" : "ticker";
    }
    out.intro = intro;
    const pay = Object.assign({}, S.payoff || {}); if (!pay.mode || pay.mode === "auto") pay.mode = pick(["drop", "ratio", "zoom"]); out.payoff = pay;
    // small look knobs that vary per seed (all overridable): tip style, grid count, lit-cell scatter
    const r2 = C.rnd((S.seed || 1) * 7 + 3);
    out.grid = S.grid != null ? S.grid : [2, 2, 3, 0][Math.floor(r2() * 4)];
    out.tip = S.tip || ["ring", "ring", "solid"][Math.floor(r2() * 3)];
    out.scatter = S.scatter != null ? S.scatter : (S.seed || 1) % 2 === 0;
    return out;
  };

  // ---------- times ----------
  // CAP = window.CAPTIONS (merged with TTS timing). TT = window.TTS_TIMING (chars from tools/align.mjs). total = clip length.
  C.timebase = (CAP, TT, total) => {
    const shots = {}, order = [];
    (CAP || []).forEach((c, i) => { let s = shots[c.shot]; if (!s) { s = shots[c.shot] = { id: c.shot, t0: c.start, t1: c.end, said: c.said ?? c.end, keys: [] }; order.push(c.shot); } s.t1 = Math.max(s.t1, c.end); s.said = c.said ?? c.end; s.keys.push(c.key); });
    const at = (key) => { const c = CAP.find((c) => c.key === key); if (!c) throw new Error(`no caption key "${key}"`); return c.start; };
    const end = (key) => { const c = CAP.find((c) => c.key === key); if (!c) throw new Error(`no caption key "${key}"`); return c.said ?? c.end; };
    const miss = [];
    const atW = (key, word) => {
      const i = CAP.findIndex((c) => c.key === key), c = CAP[i]; if (!c) throw new Error(`no caption key "${key}"`);
      const plain = (c.say || c.text).replace(/[\[\]]/g, ""), idx = plain.indexOf(word);   // spoken text: `say` when the line has one (platform: t = on-screen, say = spoken), else t
      if (idx < 0) { miss.push(`"${word}" is not in line ${key} ("${plain}")`); return c.start; }
      const cps = [...plain.slice(0, idx)].length, ch = ((TT && TT.chars) || [])[i];
      return ch && ch.length === [...plain].length ? ch[cps] : c.start + (cps / [...plain].length) * ((c.said ?? c.end) - c.start - 0.25);
    };
    // spec: number = seconds from ctx start · "start" · "end" · "@key" · "@key:word" · "@key.end" · any of them + "+0.3" / "-0.2"
    const T = (v, ctx) => {
      if (typeof v === "number") return ctx.t0 + v;
      let s = String(v).trim(), off = 0; const m = s.match(/([+-]\d*\.?\d+)$/); if (m && s.length > m[1].length) { off = parseFloat(m[1]); s = s.slice(0, -m[1].length); }
      if (s === "end") return ctx.said + off; if (s === "start") return ctx.t0 + off;
      if (s[0] === "@") { s = s.slice(1); if (s.endsWith(".end")) return end(s.slice(0, -4)) + off; const k = s.indexOf(":"); return (k > 0 ? atW(s.slice(0, k), s.slice(k + 1)) : at(s)) + off; }
      throw new Error(`bad time "${v}"`);
    };
    return { shots, order, T, miss, total, video: { t0: 0, said: total, t1: total } };
  };

  // beats → [{ shot, i, s (draw start), e (arrival), count }] + intro/out times. Throws nothing; problems go to errs.
  C.plan = (S, TB, errs) => {
    const beats = [], N = (S.y || []).length; let prev = 0;
    (S.beats || []).forEach((b, k) => {
      const sh = TB.shots[b.shot]; if (!sh) return;
      let i = null;
      if (b.i != null) i = b.i; else if (b.to != null) { i = C.indexOf(S, b.to); if (i < 0) { errs && errs.push({ path: `beats[${k}].to`, msg: `x value ${JSON.stringify(b.to)} is not in x`, fix: `use one of x: ${C.xs(S).slice(0, 6).join(", ")}${N > 6 ? " …" : ""}` }); i = null; } }
      const tt = (v, d) => { try { return TB.T(v ?? d, sh); } catch (e) { errs && errs.push({ path: `beats[${k}]`, msg: e.message, fix: "time spec: 1.2 · \"start+0.2\" · \"end-0.3\" · \"@key:word\" · \"@key.end\"" }); return TB.T(d, sh); } };
      const s = tt(b.from, "start+0.2"), e = tt(b.land, "end-0.25");
      const count = tt(b.count, sh.t0 + (sh.said - sh.t0) * 0.55 - sh.t0);
      beats.push({ k, shot: b.shot, i, from: i == null ? null : prev, s, e: Math.max(e, s + 0.3), count, t0: sh.t0, said: sh.said });
      if (i != null) prev = i;
    });
    return beats;
  };

  // ---------- validator: returns { errors: [{path,msg,fix}], warnings: [...] } ----------
  C.check = (S0, CAP, TT, total, schema) => {
    C.fit();
    const E = [], W = [], S = C.resolveAuto(S0 || {});
    const enumOf = (k, fb) => (schema && schema.enums && schema.enums[k]) || fb;
    const en = (path, v, list) => { if (v != null && !list.includes(v)) { const n = C.didYou(v, list); E.push({ path, msg: `unknown value "${v}"`, fix: n ? `did you mean "${n}"? valid: ${list.join(" | ")}` : `valid: ${list.join(" | ")}` }); } };
    const num = (path, v, lo, hi, opt = true) => { if (v == null) { if (!opt) E.push({ path, msg: "missing number", fix: `set ${path} to a number in ${lo}..${hi}` }); return; } if (typeof v !== "number" || !isFinite(v)) E.push({ path, msg: `${JSON.stringify(v)} is not a number`, fix: `set ${path} to a number in ${lo}..${hi}` }); else if (v < lo || v > hi) E.push({ path, msg: `${v} is out of range ${lo}..${hi}`, fix: `clamp ${path} into ${lo}..${hi}` }); };
    const fitW = (path, s, size, maxW, lines = 1) => { if (s == null) return; String(s).split("\n").forEach((l, j) => { const w = C.estW(l, size); if (w > maxW) W.push({ path, msg: `line ${j + 1} "${l}" is ~${Math.round(w)}px wide at ${size}px (max ${maxW}px, the right edge of the safe area)`, fix: `shorten to about ${Math.floor(l.length * maxW / w)} characters or add "\\n"` }); }); if (String(s).split("\n").length > lines) W.push({ path, msg: `${String(s).split("\n").length} lines (max ${lines})`, fix: "cut the text: one idea per line" }); };
    const known0 = Object.keys(S0 || {}), KEYS = enumOf("sceneKeys", ["theme", "accent", "seed", "kind", "title", "source", "unit", "x", "xfmt", "be", "ticks", "readout", "y", "ymin", "ymax", "grid", "smooth", "tip", "scatter", "compare", "intro", "beats", "refs", "bands", "notes", "payoff", "sfx"]);
    for (const k of known0) if (!KEYS.includes(k)) { const n = C.didYou(k, KEYS); W.push({ path: k, msg: `unknown field "${k}" (ignored)`, fix: n ? `did you mean "${n}"?` : `fields: ${KEYS.join(", ")}` }); }
    en("theme", S0.theme, [...enumOf("theme", Object.keys(C.THEMES)), "auto"].filter((v, i, a) => a.indexOf(v) === i));
    en("kind", S0.kind, [...enumOf("kind", C.KINDS), "auto"].filter((v, i, a) => a.indexOf(v) === i));
    en("xfmt", S0.xfmt, enumOf("xfmt", C.XFMT));
    en("intro.mode", S0.intro && S0.intro.mode, [...enumOf("intro", C.INTROS), "auto"].filter((v, i, a) => a.indexOf(v) === i));
    en("payoff.mode", S0.payoff && S0.payoff.mode, [...enumOf("payoff", C.PAYOFFS), "auto"].filter((v, i, a) => a.indexOf(v) === i));
    en("tip", S0.tip, ["ring", "solid"]);
    if (S0.accent != null && !/^#[0-9a-fA-F]{6}$/.test(S0.accent)) E.push({ path: "accent", msg: `"${S0.accent}" is not a #rrggbb colour`, fix: 'e.g. accent: "#e5484d"' });
    num("seed", S0.seed, 0, 1e6); num("grid", S0.grid, 0, 6); num("smooth", S0.smooth, 0, 1);
    if (S0.unit) { num("unit.decimals", S0.unit.decimals, 0, 4); num("unit.scale", S0.unit.scale, 1e-9, 1e12); }
    // series
    const y = S.y, N = Array.isArray(y) ? y.length : 0, X = C.xs(S);
    if (!Array.isArray(y) || N < 2) E.push({ path: "y", msg: "y must be an array of at least 2 numbers", fix: "y: [3.7, 5.6, 7.7, …] (one value per x)" });
    else { y.forEach((v, i) => { if (typeof v !== "number" || !isFinite(v)) E.push({ path: `y[${i}]`, msg: `${JSON.stringify(v)} is not a number`, fix: "fill gaps by interpolation or cut the range; null is not allowed" }); }); if (N > 120) W.push({ path: "y", msg: `${N} points — the line gets busy`, fix: "aggregate (yearly / monthly) to ≤ 60 points" }); }
    if (Array.isArray(S.x) && S.x.length !== N) E.push({ path: "x", msg: `x has ${S.x.length} values but y has ${N}`, fix: "x and y must be the same length" });
    if (S.x && !Array.isArray(S.x) && X.length !== N) E.push({ path: "x", msg: `x {from,to,step} gives ${X.length} values but y has ${N}`, fix: `set x.to so that (to-from)/step+1 = ${N}` });
    if (S.kind === "bars" && N > 40) W.push({ path: "kind", msg: `${N} bars are thin`, fix: 'use kind "line"/"area" or ≤ 30 points' });
    if (S.compare) { const cy = S.compare.y; if (!Array.isArray(cy) || cy.length !== N) E.push({ path: "compare.y", msg: `compare.y must have ${N} numbers like y`, fix: "same x, one value per x" }); else cy.forEach((v, i) => { if (typeof v !== "number") E.push({ path: `compare.y[${i}]`, msg: `${JSON.stringify(v)} is not a number`, fix: "numbers only" }); }); if (!S.compare.name) W.push({ path: "compare.name", msg: "no name: the viewer cannot tell the 2 lines apart", fix: 'compare.name: "ค่าเฉลี่ยโลก"' }); else fitW("compare.name", S.compare.name, C.F(28), 300); }
    if (S.ticks && Array.isArray(S.ticks)) S.ticks.forEach((t, j) => { if (C.indexOf(S, t) < 0) E.push({ path: `ticks[${j}]`, msg: `${JSON.stringify(t)} is not in x`, fix: 'use x values, or ticks: "auto" | "milestones"' }); });
    else if (S.ticks != null) en("ticks", S.ticks, ["auto", "milestones", "none"]);
    // text
    if (!S.title) W.push({ path: "title", msg: "no title: the number has no meaning on screen", fix: 'title: "คนไทยที่ใช้อินเทอร์เน็ต (% ของประชากร)"' });
    fitW("title", S.title, C.L.labSize, C.L.numW); fitW("source", S.source, C.L.srcSize, C.L.wide ? C.L.capW : C.L.numW);
    if (!S.source) W.push({ path: "source", msg: "no source line", fix: 'source: "ที่มา: World Bank · …" (facts need a source on screen)' });
    if (N >= 2 && E.length === 0) { const vals = [...y, ...(S.compare ? S.compare.y : [])]; let big = 0, bv = 0; vals.forEach((v) => { const w = C.numW(S, v, C.L.numSize); if (w > big) { big = w; bv = v; } }); if (big > C.L.numW) { const fs = Math.round(C.L.numSize * C.L.numW / big); (fs < 120 ? W : []).push({ path: "unit", msg: `the big number "${C.fmtStr(S, bv)}" shrinks to ${fs}px to fit`, fix: "use unit.scale (e.g. 1e6 with suffix \" ล้าน\") or fewer decimals" }); } }
    // intro
    const I = S.intro || {}, ICONS = (schema && schema.enums && schema.enums.icon) || null;
    if (I.mode === "people" || I.mode === "waffle") { num("intro.n", I.n, 4, 200); num("intro.on", I.on, 0, I.n || 100); if (I.on == null) W.push({ path: "intro.on", msg: "nothing lights up", fix: "intro.on: how many of intro.n to highlight (e.g. 4 of 100)" }); }
    if (I.mode === "pictogram") num("intro.n", I.n, 1, 12, false);
    if ((I.mode === "people" || I.mode === "pictogram") && I.icon && ICONS) en("intro.icon", I.icon, ICONS);
    if (I.mode === "bars") { if (!Array.isArray(I.items) || I.items.length < 2 || I.items.length > 5) E.push({ path: "intro.items", msg: "bars intro needs 2–5 items", fix: 'intro.items: [{ label: "ไทย", value: 6.3 }, { label: "โลก", value: 4.7 }]' }); else I.items.forEach((it, j) => { if (typeof it.value !== "number") E.push({ path: `intro.items[${j}].value`, msg: "missing number", fix: "value: 4.7" }); fitW(`intro.items[${j}].label`, it.label, 32, 230); }); }
    fitW("intro.label", I.label, C.F(34), C.L.introW);
    // times
    const TB = C.timebase(CAP || [], TT, total);
    const shotIds = TB.order;
    if (!shotIds.length) E.push({ path: "captions.js", msg: "no caption lines", fix: "write SHOTS in captions.js: one shot per beat, 1–2 lines each" });
    const B = S.beats || [];
    if (!Array.isArray(B) || !B.length) E.push({ path: "beats", msg: "no beats", fix: 'beats: [{ shot: "s1", to: 2000 }, …] one per captions.js shot' });
    B.forEach((b, k) => { if (!b.shot) E.push({ path: `beats[${k}].shot`, msg: "missing shot id", fix: `one of: ${shotIds.join(", ")}` }); else if (!TB.shots[b.shot]) { const n = C.didYou(b.shot, shotIds); E.push({ path: `beats[${k}].shot`, msg: `no captions.js shot "${b.shot}"`, fix: n ? `did you mean "${n}"? shots: ${shotIds.join(", ")}` : `shots: ${shotIds.join(", ")}` }); } });
    const plan = C.plan(S, TB, E), ms = plan.filter((p) => p.i != null);
    if (ms.length && (ms.length < 2 || ms.length > 8)) W.push({ path: "beats", msg: `${ms.length} milestones (beats with "to")`, fix: "2–8 narrated milestones read best" });
    for (let j = 1; j < ms.length; j++) if (ms[j].i < ms[j - 1].i) E.push({ path: `beats[${ms[j].k}].to`, msg: `goes back in x (${C.xLabel(S, ms[j].i)} after ${C.xLabel(S, ms[j - 1].i)})`, fix: "milestones must move forward along x" });
    for (let j = 1; j < plan.length; j++) if (plan[j].t0 < plan[j - 1].t0) E.push({ path: `beats[${j}]`, msg: "beats are not in captions order", fix: "list beats in the order of captions.js shots" });
    plan.forEach((p, j) => { const d = j === plan.length - 1 ? total - p.t0 : p.said - p.t0; if (TT && d > 6.5) W.push({ path: `beats[${p.k}]`, msg: `shot ${p.shot} holds ${d.toFixed(1)} s on one segment`, fix: "split into 2 shots/beats or add a note/band in it (picture change every 3–5 s)" }); if (TT && d < 2.3) W.push({ path: `beats[${p.k}]`, msg: `shot ${p.shot} is only ${d.toFixed(1)} s`, fix: "min 2.5 s per picture: merge with the next shot" }); if (p.e > total + 0.01) E.push({ path: `beats[${p.k}].land`, msg: `lands at ${p.e.toFixed(2)} s, after the clip end ${total.toFixed(2)} s`, fix: 'land: "end-0.25"' }); });
    const T = (path, v, ctx) => { try { const t = TB.T(v, ctx); if (t < 0 || t > total + 0.01) E.push({ path, msg: `time ${t.toFixed(2)} s is outside the clip 0..${total.toFixed(2)} s`, fix: "use a caption anchor like \"@key:word\"" }); return t; } catch (e) { E.push({ path, msg: e.message, fix: `keys: ${(CAP || []).map((c) => c.key).join(", ")} · spec: 1.2 | "@key" | "@key:word" | "@key.end" | +/-0.3` }); return null; } };
    const first = plan[0] ? TB.shots[plan[0].shot] : TB.video;
    if (I.at != null) T("intro.at", I.at, first); if (I.on_at != null) T("intro.on_at", I.on_at, first); if (I.out != null) T("intro.out", I.out, first);
    (S.refs || []).forEach((r, j) => { num(`refs[${j}].y`, r.y, -1e15, 1e15, false); fitW(`refs[${j}].label`, r.label, C.F(26), C.L.wide ? 700 : 600); if (r.at != null) T(`refs[${j}].at`, r.at, TB.video); });
    (S.bands || []).forEach((b, j) => { ["from", "to"].forEach((k) => { if (C.indexOf(S, b[k]) < 0) E.push({ path: `bands[${j}].${k}`, msg: `${JSON.stringify(b[k])} is not in x`, fix: "band from/to are x values" }); }); fitW(`bands[${j}].label`, b.label, C.F(26), C.L.wide ? 560 : 400); if (b.at != null) T(`bands[${j}].at`, b.at, TB.video); if (b.out != null) T(`bands[${j}].out`, b.out, TB.video); });
    (S.notes || []).forEach((n, j) => { if (C.indexOf(S, n.x) < 0) E.push({ path: `notes[${j}].x`, msg: `${JSON.stringify(n.x)} is not in x`, fix: "note x is an x value" }); if (!n.text) E.push({ path: `notes[${j}].text`, msg: "missing text", fix: 'text: "ช่วงโควิด"' }); fitW(`notes[${j}].text`, n.text, C.F(28), C.L.wide ? 520 : 380); if (n.at != null) T(`notes[${j}].at`, n.at, TB.video); if (n.out != null) T(`notes[${j}].out`, n.out, TB.video); });
    if (S.payoff && S.payoff.at != null) T("payoff.at", S.payoff.at, TB.video);
    if (S.payoff && S.payoff.x != null && C.indexOf(S, S.payoff.x) < 0) E.push({ path: "payoff.x", msg: `${JSON.stringify(S.payoff.x)} is not in x`, fix: "payoff.x = the x value to zoom on / end the ratio at (default: last milestone)" });
    if (S.payoff && S.payoff.text) fitW("payoff.text", S.payoff.text, C.F(64), C.L.wide ? 900 : 700);
    num("payoff.scale", S.payoff && S.payoff.scale, 1.1, 3);
    (CAP || []).forEach((c, j) => fitW(`captions[${c.key}].sub`, String(c.sub || c.text).replace(/[\[\]]/g, ""), C.L.capSize, C.L.capW, 2));
    TB.miss.forEach((m) => W.push({ path: "time", msg: m, fix: "copy the word exactly as written in captions.js t (spoken Thai words, not digits)" }));
    if (I.mode === "none" && plan[0] && plan[0].said - plan[0].t0 > 3) W.push({ path: "intro.mode", msg: "first shot has only the empty axes for > 3 s", fix: 'pick intro.mode "people" | "waffle" | "pictogram" | "bars" | "ticker"' });
    return { errors: E, warnings: W, S, plan };
  };

  if (typeof window !== "undefined") window.LGC = C;
})();
// genhaha:8a12695c43f7
