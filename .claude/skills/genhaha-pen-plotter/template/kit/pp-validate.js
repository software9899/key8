// pp-validate.js — pen-plotter data checks, IN THE PAGE (MCP: an error becomes the red card in preview_frame) and in node (tools/pen-plotter-sync.mjs).
//   PPV.catalog()                        every valid name, read from the loaded kit (pp-lib.js PENS/PAPERS/FILLS/CAMS + pp-shapes.js SHAPES)
//   PPV.validate(SCENE, caps, shotIds)   → [{ level: "error"|"warn", path, msg, fix }]
//   PPV.expand(SCENE, shotIds, caps)     → scene for PP.build (shots object → array in section order); merges SCENE.lines into caps
// Form: const SCENE = { paper, pen, accent, seed, lw, wobble, speed, frame, feed, caption, lines: { <key>: { cap, en, hi } }, shots: { <shotId>: { items: [ … ] } } }
(function (K) {
  const ITEM_KEYS = ["draw", "text", "path", "x", "y", "s", "rot", "flip", "pen", "accent", "fill", "label", "labelSize", "labelPos", "at", "dur", "size", "align", "maxW",
    "w", "h", "r", "rx", "ry", "to", "bend", "both", "head", "headSize", "dash", "values", "labels", "max", "min", "unit", "pens", "marks", "level", "m", "sym", "floors", "gap",
    "points", "step", "cols", "rows", "jiggle", "side", "wavy", "double", "smooth", "close", "valueLabels", "dots", "xLabel", "yLabel", "note"];
  const SHOT_KEYS = ["items", "sheet", "feed", "cam", "pen", "accent", "speed", "subs", "dur", "note"];
  const TOP_KEYS = ["paper", "pen", "accent", "seed", "lw", "wobble", "speed", "frame", "feed", "caption", "carriage", "machine", "lines", "shots", "title", "note"];
  const NUM_KEYS = ["x", "y", "s", "rot", "size", "w", "h", "r", "rx", "ry", "bend", "dur", "max", "min", "level", "m", "floors", "points", "step", "labelSize", "maxW", "headSize", "side", "cols", "rows"];
  const SAFE = [250, 1520];
  function catalog() {
    return {
      shapes: Object.fromEntries(Object.entries(K.SHAPES || {}).map(([k, v]) => [k, `${v.kind}${v.local ? " (x, y, s, rot, flip)" : ""}: ${v.params}`])),
      icons: Object.keys(K.SHAPES || {}).filter((k) => K.SHAPES[k].kind === "icon"), basic: Object.keys(K.SHAPES || {}).filter((k) => K.SHAPES[k].kind === "basic"), charts: Object.keys(K.SHAPES || {}).filter((k) => K.SHAPES[k].kind === "chart"),
      pens: Object.keys(K.PENS || {}), papers: Object.keys(K.PAPERS || {}), fills: Object.keys(K.FILLS || {}), cams: Object.keys(K.CAMS || {}), sheet: ["new", "keep"], feed: ["slide", "cut"],
      itemKeys: ITEM_KEYS, shotKeys: SHOT_KEYS, topKeys: TOP_KEYS,
      timeSpec: "number = s from shot start | \"@key\" | \"@key:word\" | \"@key.end\" | \"end-0.4\" | \"40%\" | any + \"+0.3\"",
    };
  }
  const near = (v, list) => {
    let best = null, bd = 1e9; const a = String(v);
    for (const b of list) { const dp = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]); for (let j = 1; j <= b.length; j++) dp[0][j] = j; for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) dp[i][j] = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); if (dp[a.length][b.length] < bd) { bd = dp[a.length][b.length]; best = b; } }
    return bd <= Math.max(2, a.length / 2) ? best : null;
  };
  const plain = (t) => String(t || "").replace(/[\[\]]/g, "");
  const EMOJI = /[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{2B00}-\u{2BFF}\u{FE0F}]/u;
  const shotList = (S, shotIds) => {
    if (Array.isArray(S.shots)) return S.shots.map((s, i) => ({ ...s, id: s.id || `s${i + 1}` }));
    const o = S.shots || {}, ids = shotIds && shotIds.length ? shotIds : Object.keys(o);
    return ids.map((id) => ({ ...(o[id] || {}), id }));
  };
  const isPt = (p) => Array.isArray(p) && p.length === 2 && p.every((v) => typeof v === "number" && isFinite(v));

  function validate(S, caps, shotIds) {
    const C = catalog(), out = [], E = (p, msg, fix) => out.push({ level: "error", path: p, msg, fix }), Wn = (p, msg, fix) => out.push({ level: "warn", path: p, msg, fix });
    if (!S || typeof S !== "object") { E("SCENE", "no data", "const SCENE = { paper: \"cream\", shots: { <shotId>: { items: [ … ] } } };"); return out; }
    if (!S.shots || (Array.isArray(S.shots) ? !S.shots.length : !Object.keys(S.shots).length)) { E("shots", "no shots", "shots: { <shotId>: { items: [ { draw: \"sun\", x: 540, y: 700 } ] }, … } — one entry per script shot"); return out; }
    const keys = new Map((caps || []).map((c) => [c.key, plain(c.text)]));
    const enumCheck = (p, v, list, what) => { if (v != null && !list.includes(v)) { const n = near(v, list); E(p, `unknown ${what} "${v}"`, `use one of: ${list.join(", ")}${n ? ` (did you mean "${n}"?)` : ""}`); } };
    const timeCheck = (p, v) => {
      if (v == null || typeof v === "number") return;
      if (typeof v !== "string") return E(p, "time must be a number or a string", "1.2 · \"@key\" · \"@key:word\" · \"@key.end\" · \"end-0.4\" · \"40%\"");
      if (v[0] !== "@") { if (!/^(start|end|\d+(\.\d+)?%?|\d*\.\d+)?([+-]\d*\.?\d+)?$/.test(v.trim()) || !v.trim()) E(p, `bad time "${v}"`, C.timeSpec); return; }
      const m = v.slice(1).replace(/[+-]\d*\.?\d+$/, "").replace(/\.end$/, ""), [k, w] = m.split(":");
      if (!keys.has(k)) E(p, `no script line with key "${k}"`, `keys: ${[...keys.keys()].join(", ")}`);
      else if (w && !keys.get(k).includes(w)) E(p, `"${w}" is not in line ${k} ("${keys.get(k)}")`, "copy a word exactly as written in that line");
    };
    for (const k of Object.keys(S)) if (!TOP_KEYS.includes(k)) Wn(k, `unknown scene key "${k}" (ignored)`, `scene keys: ${TOP_KEYS.join(", ")}`);
    enumCheck("paper", S.paper, C.papers, "paper"); enumCheck("pen", S.pen, C.pens, "pen"); enumCheck("accent", S.accent, C.pens, "pen"); enumCheck("feed", S.feed, C.feed, "feed"); enumCheck("machine", S.machine, ["full", "pen", "none"], "machine");
    if (S.caption && S.caption.y != null && (S.caption.y < SAFE[0] || S.caption.y > SAFE[1] - 60)) E("caption.y", `subtitle y ${S.caption.y} is outside the safe area`, "keep caption.y between 1300 and 1460 (default 1410)");
    if (!Array.isArray(S.shots) && shotIds) {
      for (const id of Object.keys(S.shots)) if (!shotIds.includes(id)) E(`shots.${id}`, `no script shot "${id}"`, `shot ids: ${shotIds.join(", ")}`);
      for (const id of shotIds) if (!S.shots[id]) Wn(`shots.${id}`, "no data for this shot → blank sheet", `add shots.${id}`);
    }
    if (S.lines) for (const [k, l] of Object.entries(S.lines)) {
      if (!keys.has(k)) { E(`lines.${k}`, `no script line with key "${k}"`, `keys: ${[...keys.keys()].join(", ")}`); continue; }
      if (l && l.cap) [].concat(l.cap).forEach((c, j) => { const spoken = Array.isArray(c) ? c[1] : c; if (typeof spoken === "string" && !keys.get(k).includes(spoken.split(/\s+/)[0])) Wn(`lines.${k}.cap[${j}]`, `phrase "${spoken}" not found in line ${k}`, "cap items are the spoken words in order; [\"shown\", \"as spoken\"] to show digits"); });
      for (const t of [].concat((l && l.cap) || []).flat()) if (EMOJI.test(String(t))) E(`lines.${k}.cap`, "emoji in a subtitle", "no emoji: the font has none (they render as boxes)");
    }
    shotList(S, shotIds).forEach((sh) => {
      const P = Array.isArray(S.shots) ? `shots[${sh.id}]` : `shots.${sh.id}`;
      for (const k of Object.keys(sh)) if (k !== "id" && !SHOT_KEYS.includes(k)) Wn(`${P}.${k}`, `unknown shot key "${k}" (ignored)`, `shot keys: ${SHOT_KEYS.join(", ")}`);
      enumCheck(`${P}.sheet`, sh.sheet, C.sheet, "sheet"); enumCheck(`${P}.feed`, sh.feed, C.feed, "feed"); enumCheck(`${P}.pen`, sh.pen, C.pens, "pen"); enumCheck(`${P}.accent`, sh.accent, C.pens, "pen");
      if (typeof sh.cam === "string") enumCheck(`${P}.cam`, sh.cam, C.cams, "cam");
      else if (sh.cam != null && (typeof sh.cam !== "object" || Array.isArray(sh.cam))) E(`${P}.cam`, "cam must be a name or { from: { x, y, z }, to: { x, y, z } }", `names: ${C.cams.join(", ")}`);
      if (sh.items != null && !Array.isArray(sh.items)) { E(`${P}.items`, "items must be a list", "items: [ { draw: \"house\", x: 540, y: 800, s: 2 }, { text: \"…\", y: 400 } ]"); return; }
      (sh.items || []).forEach((it, j) => {
        const Q = `${P}.items[${j}]`;
        if (!it || typeof it !== "object" || Array.isArray(it)) return E(Q, "an item must be an object", "{ draw: \"sun\", x: 540, y: 700, s: 1.4 }");
        const kinds = ["draw", "text", "path"].filter((k) => it[k] != null);
        if (kinds.length !== 1) return E(Q, kinds.length ? `item has ${kinds.join(" + ")} — use exactly one` : "item needs draw, text or path", "{ draw: \"<name>\" } | { text: \"…\" } | { path: [[x, y], …] }");
        for (const k of Object.keys(it)) if (!ITEM_KEYS.includes(k)) Wn(`${Q}.${k}`, `unknown item key "${k}" (ignored)`, near(k, ITEM_KEYS) ? `did you mean "${near(k, ITEM_KEYS)}"?` : `item keys: ${ITEM_KEYS.join(", ")}`);
        for (const k of NUM_KEYS) if (it[k] != null && (typeof it[k] !== "number" || !isFinite(it[k]))) E(`${Q}.${k}`, `${k} must be a number`, `${k}: 540`);
        enumCheck(`${Q}.pen`, it.pen, C.pens, "pen"); enumCheck(`${Q}.accent`, it.accent, C.pens, "pen");
        if (typeof it.fill === "string") enumCheck(`${Q}.fill`, it.fill, C.fills, "fill"); else if (it.fill != null && (typeof it.fill !== "object" || Array.isArray(it.fill))) E(`${Q}.fill`, "fill must be a name or { ang, gap, cross }", `names: ${C.fills.join(", ")}`);
        if (it.pens != null) [].concat(it.pens).forEach((p, m) => enumCheck(`${Q}.pens[${m}]`, p, C.pens, "pen"));
        if (it.to != null && !isPt(it.to)) E(`${Q}.to`, "to must be [x, y]", "to: [800, 600]");
        timeCheck(`${Q}.at`, it.at);
        if (it.s != null && (it.s <= 0 || it.s > 8)) E(`${Q}.s`, `scale ${it.s} out of range`, "s between 0.2 and 6 (1 ≈ 200 px tall)");
        const x = it.x ?? 540, y = it.y ?? 960;
        if (it.draw != null) {
          enumCheck(`${Q}.draw`, it.draw, Object.keys(C.shapes), "drawing");
          if ((it.values != null) && (!Array.isArray(it.values) || !it.values.every((v) => typeof v === "number" && isFinite(v)))) E(`${Q}.values`, "values must be a list of numbers", "values: [12, 30, 7]");
          if (["bars", "linechart"].includes(it.draw) && it.labels && y + (it.h ?? 480) / 2 + (it.size ?? 40) * 1.6 > SAFE[1]) E(`${Q}.y`, "chart labels fall below the safe area (y 1520)", `move the chart up: y + h/2 + 70 ≤ 1520 (y ≤ ${Math.floor(SAFE[1] - (it.h ?? 480) / 2 - (it.size ?? 40) * 1.6)})`);
          if (["bars", "linechart", "axes"].includes(it.draw) && y - (it.h ?? 480) / 2 - 60 < SAFE[0]) E(`${Q}.y`, "chart top is above the safe area (y 250)", "move it down or lower h");
        }
        if (it.text != null) {
          if (typeof it.text !== "string" || !it.text.trim()) E(`${Q}.text`, "text must be a non-empty string", "text: \"หอไอเฟล\"");
          const n = String(it.text).split("\n").length, sz = it.size ?? 84, half = (sz * 1.3 * n) / 2;
          if (y - half < SAFE[0] || y + half > SAFE[1]) E(`${Q}.y`, `text "${String(it.text).slice(0, 20)}" (y ${y}, size ${sz}) leaves the safe area y ${SAFE[0]}–${SAFE[1]}`, `keep text between y ${Math.ceil(SAFE[0] + half)} and ${Math.floor(SAFE[1] - half)}; subtitles use y 1360–1500, so plotted text is best above y 1300`);
          if (sz > 260 || sz < 22) E(`${Q}.size`, `text size ${sz} out of range`, "size 28–240 (titles 110–180, labels 40–60)");
        }
        for (const t of [it.text, it.label, ...(it.labels || []), ...((it.marks || []).flatMap((m) => [m && m.label, m && m.sub]))]) if (t != null && EMOJI.test(String(t))) E(Q, "emoji in plotted text", "no emoji: write the word, or draw an icon (draw: \"heart\")");
        if (it.label != null && it.draw && y + (it.s ?? 1) * 100 + 90 > SAFE[1] && it.labelPos !== "above") Wn(`${Q}.label`, "the label may fall below the safe area", "labelPos: \"above\" or move the drawing up");
        if (it.path != null) { const raw = Array.isArray(it.path[0] && it.path[0][0]) ? it.path : [it.path]; if (!Array.isArray(it.path) || !raw.every((p) => Array.isArray(p) && p.length > 1 && p.every(isPt))) E(`${Q}.path`, "path must be [[x, y], [x, y], …] (2+ points) or a list of such paths", "path: [[200, 900], [400, 700], [600, 900]], close: true, fill: \"hatch\""); }
        if (x < -100 || x > 1180 || y < -100 || y > 2020) E(Q, `position (${x}, ${y}) is off the 1080×1920 sheet`, "x 0–1080, y 250–1520 for anything that matters");
      });
    });
    return out;
  }

  // SCENE → scene for PP.build; merges per-line subtitle data into window.CAPTIONS (the platform keeps only t/key/sfx/pause per line); [word] = gold
  function expand(S, shotIds, caps) {
    const lines = S.lines || {};
    (caps || []).forEach((c) => {
      const l = lines[c.key] || {};
      const br = [...String(c.text || "").matchAll(/\[([^\]]+)\]/g)].map((m) => m[1]);
      for (const f of ["cap", "en"]) if (l[f] != null) c[f] = l[f];
      const hi = [].concat(c.hi || [], l.hi || [], br); if (hi.length) c.hi = [...new Set(hi)];
    });
    const { lines: _l, shots: _s, ...rest } = S;
    return { ...rest, shots: shotList(S, shotIds) };
  }
  const api = { catalog, validate, expand };
  if (typeof window !== "undefined") window.PPV = api;
})((typeof window !== "undefined" ? (window.PPK = window.PPK || {}) : {}));
// genhaha:8a088b49e74b
