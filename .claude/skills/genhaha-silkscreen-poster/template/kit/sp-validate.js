// sp-validate.js — silkscreen-poster data checks, IN THE PAGE (MCP: an error becomes the red card in preview_frame) and in node (sp-sync.mjs).
//   SPV.catalog()                        every valid name, read from the loaded kit (sp-lib.js inks/cameras/…, sp-art.js parts)
//   SPV.validate(SCENE, caps, shotIds)   → [{ level: "error"|"warn", path, msg, fix }]  (unknown names come with "did you mean")
//   SPV.expand(SCENE, shotIds, caps)     → scene for SP.build (shots object → array in section order); merges SCENE.lines into caps
// Form: const SCENE = { palette, tone, bg, camera, transition, border, misreg, marks, seed, caption, lines: { <key>: { cap, hi } }, shots: { <shotId>: { type, … } } }
(function (K) {
  "use strict";
  const TYPES = ["hook", "number", "compare", "timeline", "quote", "list", "route", "finale"];
  const TOP_KEYS = ["palette", "tone", "bg", "camera", "transition", "border", "misreg", "marks", "seed", "caption", "lines", "shots", "title", "note"];
  const COMMON = ["type", "palette", "tone", "bg", "camera", "transition", "border", "kicker", "tag", "title", "sub", "source", "stats", "stamp", "art", "subs", "dur", "note"];
  const TYPE_KEYS = {
    hook: ["size", "art2"], number: ["value", "unit", "label"], compare: ["items", "unit", "mode"], timeline: ["steps"],
    quote: ["quote", "by"], list: ["items"], route: ["stops"], finale: ["wall", "size"],
  };
  const SUB_KEYS = { compareItems: ["label", "value", "unit", "art", "ink"], steps: ["time", "label", "art"], listItems: ["label", "art"], stops: ["label", "art"], stats: ["k", "v"], stamp: ["text", "part", "ink", "at", "x", "y", "size", "rot"] };
  const INKS = ["paper", "light", "mid", "deep", "accent", "over"];
  const NEEDS_SOURCE = { number: () => true, compare: () => true };
  const EMOJI = /[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{2B00}-\u{2BFF}\u{FE0F}]/u;
  const LIMITS = { title: 30, kicker: 32, sub: 44, label: 24, source: 60, quote: 90, by: 40, stamp: 16, items: [2, 4], steps: [2, 5], list: [2, 5], stops: [2, 5], stats: 3 };

  function catalog() {
    const P = K.PARTS || {}, byGroup = {};
    for (const n of Object.keys(P)) (byGroup[P[n].g] ||= []).push(n);
    return { types: TYPES, art: K.ART || [], stamps: K.STAMPS || [], partsByGroup: byGroup, parts: Object.keys(P), palettes: Object.keys(K.PALETTES || {}),
      tones: K.TONES || [], backgrounds: K.BACKGROUNDS || [], cameras: K.CAMERAS || [], transitions: K.TRANSITIONS || [], borders: K.BORDERS || [], inks: INKS,
      topKeys: TOP_KEYS, shotKeys: COMMON, typeKeys: TYPE_KEYS, subKeys: SUB_KEYS, limits: LIMITS,
      sourceRule: "number and compare shots must carry `source`: the real source, or \"ตัวอย่างสมมติ\" for made-up numbers" };
  }
  const near = (v, list) => {
    let best = null, bd = 1e9; const a = String(v);
    for (const b of list) { const dp = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]); for (let j = 1; j <= b.length; j++) dp[0][j] = j; for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) dp[i][j] = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); if (dp[a.length][b.length] < bd) { bd = dp[a.length][b.length]; best = b; } }
    return bd <= Math.max(2, a.length / 2) ? best : null;
  };
  const plain = (t) => String(t || "").replace(/[\[\]]/g, "");
  const shotList = (S, shotIds) => {
    if (Array.isArray(S.shots)) return S.shots.map((s, i) => ({ ...s, id: s.id || `s${i + 1}` }));
    const o = S.shots || {}, ids = shotIds && shotIds.length ? shotIds : Object.keys(o);
    return ids.map((id) => ({ ...(o[id] || {}), id }));
  };
  const len = (s) => [...String(s || "")].length;

  function validate(S, caps, shotIds) {
    const C = catalog(), out = [], E = (p, msg, fix) => out.push({ level: "error", path: p, msg, fix }), Wn = (p, msg, fix) => out.push({ level: "warn", path: p, msg, fix });
    if (!S || typeof S !== "object") { E("SCENE", "no data", "const SCENE = { palette: \"dusk\", shots: { <shotId>: { type: \"hook\", title: \"…\", art: \"moon\" } } };"); return out; }
    if (!S.shots || (Array.isArray(S.shots) ? !S.shots.length : !Object.keys(S.shots).length)) { E("shots", "no shots", "shots: { <shotId>: { type: \"hook\", title: \"…\" }, … } — one entry per script shot"); return out; }
    const keys = new Map((caps || []).map((c) => [c.key, plain(c.text)]));
    const enumCheck = (p, v, list, what) => { if (v != null && !list.includes(v)) { const n = near(v, list); E(p, `unknown ${what} "${v}"`, `use one of: ${list.join(", ")}${n ? ` (did you mean "${n}"?)` : ""}`); return false; } return true; };
    const keyCheck = (p, obj, allowed) => { for (const k of Object.keys(obj)) if (!allowed.includes(k)) { const n = near(k, allowed); Wn(`${p}.${k}`, `unknown key "${k}" (ignored)`, n ? `did you mean "${n}"?` : `keys: ${allowed.join(", ")}`); } };
    const textCheck = (p, s, max, what, level = "error") => { if (s == null) return; if (typeof s !== "string" && typeof s !== "number") return E(p, `${what} must be text`, `${what}: "…"`); if (EMOJI.test(String(s))) E(p, "emoji in text", "no emoji: the font has none (they render as boxes); use a part from the catalog instead"); if (len(s) > max) (level === "error" ? E : Wn)(p, `${what} too long (${len(s)} > ${max} chars)`, `shorten it: ${what} ≤ ${max} characters so it fits the poster`); };
    const num = (p, v, what, min, max) => { if (v == null) return true; if (typeof v !== "number" || !isFinite(v)) { E(p, `${what} must be a number`, `${what}: 10`); return false; } if (min != null && (v < min || v > max)) { E(p, `${what} ${v} out of range`, `${what} between ${min} and ${max}`); return false; } return true; };
    const artCheck = (p, v) => { if (v != null) enumCheck(p, v, C.art, "art part"); };
    const styleChecks = (p, o) => { enumCheck(`${p}palette`, o.palette, C.palettes, "ink set (palette)"); enumCheck(`${p}tone`, o.tone, C.tones, "tone"); enumCheck(`${p}bg`, o.bg, C.backgrounds, "background"); enumCheck(`${p}camera`, o.camera, C.cameras, "camera"); enumCheck(`${p}transition`, o.transition, C.transitions, "transition"); enumCheck(`${p}border`, o.border, C.borders, "border"); };

    keyCheck("SCENE", S, TOP_KEYS); styleChecks("", S);
    num("misreg", S.misreg, "misreg", 0, 3);
    if (!Array.isArray(S.shots) && shotIds) {
      for (const id of Object.keys(S.shots)) if (!shotIds.includes(id)) E(`shots.${id}`, `no script shot "${id}"`, `shot ids: ${shotIds.join(", ")}`);
      for (const id of shotIds) if (!S.shots[id]) Wn(`shots.${id}`, "no data for this shot → a bare background", `add shots.${id}`);
    }
    if (S.lines) for (const [k, l] of Object.entries(S.lines)) {
      if (!keys.has(k)) { E(`lines.${k}`, `no script line with key "${k}"`, `keys: ${[...keys.keys()].join(", ")}`); continue; }
      if (l && l.cap) [].concat(l.cap).forEach((c, j) => { const spoken = Array.isArray(c) ? c[1] : c; if (typeof spoken === "string" && !keys.get(k).includes(spoken.split(/\s+/)[0])) Wn(`lines.${k}.cap[${j}]`, `phrase "${spoken}" not found in line ${k}`, "cap items are the spoken words in order; [\"shown\", \"as spoken\"] to show digits"); });
      for (const t of [].concat((l && l.cap) || []).flat()) if (EMOJI.test(String(t))) E(`lines.${k}.cap`, "emoji in a subtitle", "no emoji: the font has none");
    }
    shotList(S, shotIds).forEach((sh) => {
      const P = Array.isArray(S.shots) ? `shots[${sh.id}]` : `shots.${sh.id}`, type = sh.type || "hook";
      if (!enumCheck(`${P}.type`, type, TYPES, "scene type")) return;
      keyCheck(P, sh, ["id", ...COMMON, ...TYPE_KEYS[type]]);
      styleChecks(`${P}.`, sh);
      textCheck(`${P}.title`, sh.title, LIMITS.title, "title"); textCheck(`${P}.kicker`, sh.kicker, LIMITS.kicker, "kicker"); textCheck(`${P}.tag`, sh.tag, LIMITS.kicker, "tag");
      textCheck(`${P}.sub`, sh.sub, LIMITS.sub, "sub"); textCheck(`${P}.source`, sh.source, LIMITS.source, "source");
      if (!sh.title && type !== "quote") Wn(`${P}.title`, "no title", "every poster prints a big title into the sky (≤ 2 lines); add title: \"…\"");
      artCheck(`${P}.art`, sh.art); num(`${P}.dur`, sh.dur, "dur", 1, 60);
      if (NEEDS_SOURCE[type] && NEEDS_SOURCE[type](sh) && !sh.source) E(`${P}.source`, `a ${type} poster shows numbers but has no source`, `add source: "ตัวอย่างสมมติ" (made-up example) or the real source, e.g. source: "NASA Moon Fact Sheet"`);
      if (sh.stats != null) { if (!Array.isArray(sh.stats)) E(`${P}.stats`, "stats must be a list", "stats: [{ k: \"label\", v: \"value\" }]"); else { if (sh.stats.length > LIMITS.stats) E(`${P}.stats`, `${sh.stats.length} stats`, `≤ ${LIMITS.stats} fit the info band`); sh.stats.forEach((st, j) => { if (!st || typeof st !== "object") return E(`${P}.stats[${j}]`, "must be an object", "{ k: \"…\", v: \"…\" }"); keyCheck(`${P}.stats[${j}]`, st, SUB_KEYS.stats); textCheck(`${P}.stats[${j}].v`, st.v, 14, "v", "warn"); }); } }
      if (sh.stamp != null) { if (typeof sh.stamp === "string") textCheck(`${P}.stamp`, sh.stamp, LIMITS.stamp, "stamp"); else if (typeof sh.stamp === "object") { keyCheck(`${P}.stamp`, sh.stamp, SUB_KEYS.stamp); textCheck(`${P}.stamp.text`, sh.stamp.text, LIMITS.stamp, "stamp text"); enumCheck(`${P}.stamp.part`, sh.stamp.part, C.stamps, "stamp part"); enumCheck(`${P}.stamp.ink`, sh.stamp.ink, INKS, "ink"); num(`${P}.stamp.size`, sh.stamp.size, "size", 120, 360); } else E(`${P}.stamp`, "stamp must be text or an object", "stamp: \"ยืนยันแล้ว\" or { text, part: \"seal\" }"); }
      const list = (key, [min, max], subKind) => { const arr = sh[key]; if (arr == null) { E(`${P}.${key}`, `${type} needs ${key}`, `${key}: [ { … }, … ] (${min}–${max} items)`); return []; } if (!Array.isArray(arr)) { E(`${P}.${key}`, `${key} must be a list`, `${key}: [ … ]`); return []; } if (arr.length < min || arr.length > max) E(`${P}.${key}`, `${key} has ${arr.length} items`, `${min}–${max} items fit the poster`); arr.forEach((it, j) => { if (!it || typeof it !== "object" || Array.isArray(it)) return E(`${P}.${key}[${j}]`, "must be an object", `{ ${SUB_KEYS[subKind].slice(0, 3).join(", ")} }`); keyCheck(`${P}.${key}[${j}]`, it, SUB_KEYS[subKind]); artCheck(`${P}.${key}[${j}].art`, it.art); textCheck(`${P}.${key}[${j}].label`, it.label, LIMITS.label, "label", "warn"); }); return arr; };
      if (type === "hook") { if (!sh.art) Wn(`${P}.art`, "hook without art", "add art: \"<part>\" (see catalog)"); artCheck(`${P}.art2`, sh.art2); num(`${P}.size`, sh.size, "size", 200, 620); }
      if (type === "number") { if (sh.value == null) E(`${P}.value`, "number needs value", "value: 384400 (or a short string like \"1/6\")"); else if (typeof sh.value !== "number") textCheck(`${P}.value`, sh.value, 9, "value"); textCheck(`${P}.unit`, sh.unit, 16, "unit"); textCheck(`${P}.label`, sh.label, 30, "label"); }
      if (type === "compare") { enumCheck(`${P}.mode`, sh.mode, ["bars", "discs"], "mode"); const items = list("items", LIMITS.items, "compareItems"); items.forEach((it, j) => { if (it && typeof it === "object") { if (it.value == null) E(`${P}.items[${j}].value`, "item needs value", "value: 100"); num(`${P}.items[${j}].value`, it.value, "value", 0, 1e12); enumCheck(`${P}.items[${j}].ink`, it.ink, INKS, "ink"); } }); }
      if (type === "timeline") { const st = list("steps", LIMITS.steps, "steps"); st.forEach((x, j) => { if (x && x.time != null) textCheck(`${P}.steps[${j}].time`, String(x.time), 10, "time", "warn"); }); }
      if (type === "quote") { if (!sh.quote) E(`${P}.quote`, "quote needs quote", "quote: \"…\" (≤ 90 chars)"); textCheck(`${P}.quote`, sh.quote, LIMITS.quote, "quote"); textCheck(`${P}.by`, sh.by, LIMITS.by, "by"); }
      if (type === "list") list("items", LIMITS.list, "listItems");
      if (type === "route") list("stops", LIMITS.stops, "stops");
      if (type === "finale") { if (sh.wall != null && typeof sh.wall !== "boolean") E(`${P}.wall`, "wall must be true/false", "wall: true (series wall of the earlier posters) or false (one big part)"); }
    });
    return out;
  }

  function expand(S, shotIds, caps) {
    const shots = shotList(S, shotIds);
    if (S.lines && caps) for (const c of caps) { const l = S.lines[c.key]; if (l) { if (l.cap) c.cap = l.cap; if (l.hi) c.hi = l.hi; } }
    return { ...S, shots };
  }
  window.SPV = { catalog, validate, expand, near };
})(window.SP = window.SP || {});
// genhaha:5a664efb1cf8
