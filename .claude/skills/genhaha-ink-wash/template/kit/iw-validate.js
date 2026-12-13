// iw-validate.js — ink-wash data checks. Runs IN THE PAGE (an error becomes the red card in preview / the MCP preview_frame)
// and in node:  node iw-validate.js <project>/scene.js [<project>/captions.js]   → prints problems, exit 1 on an error
//               node iw-validate.js --catalog                                    → every valid name
//   IWV.catalog() · IWV.validate(SCENE, caps, shotIds) → [{ level, path, msg, fix }] (unknown names come with "did you mean") · IWV.expand(...)
// Form: const SCENE = { palette, seal, transition, reveal, seed, caption, lines: { <key>: { cap, hi } }, shots: { <shotId>: { type, … } } }
(function (root) {
  "use strict";
  const TYPES = ["landscape", "detail", "journey", "word", "compare", "steps", "timeline", "finale"];
  const PALETTES = ["sumi", "vermilion", "indigo", "tea"];
  const SCAPES = ["peaks", "river", "bamboo", "lake", "village", "cliff", "paper"];
  const CAMERAS = ["still", "push", "pull", "pan", "scroll", "drift"];
  const TRANSITIONS = ["bloom", "wipe", "mist", "cut"];
  const REVEALS = ["paint", "bloom", "none"];
  const SEALS = ["bird", "mountain", "bamboo", "moon", "wave"];
  const PARTS = {
    land: ["peak", "range", "rock", "cliff", "water", "ripple", "waterfall", "path"],
    plants: ["bamboo", "shoot", "pine", "plum", "willow", "lotus", "grass", "reeds", "blossom", "seeds"],
    creatures: ["crane", "bird", "geese", "fish"],
    sky: ["moon", "sun", "cloud", "rain", "mist"],
    people: ["figure", "sitter", "boat", "raft"],
    buildings: ["pavilion", "pagoda", "bridge", "hut", "village"],
    marks: ["enso", "stroke", "splash", "seal"],
  };
  const ALL_PARTS = Object.values(PARTS).flat();
  const WALKERS = ["figure", "raft", "boat", "crane", "geese", "bird", "fish", "none"];
  const MARKS = ["enso", "stroke", "splash", "none"];
  const TOP_KEYS = ["palette", "seal", "transition", "reveal", "seed", "caption", "lines", "shots", "title", "note"];
  const COMMON = ["type", "title", "sub", "scape", "parts", "camera", "transition", "reveal", "focus", "seal", "subs", "dur", "red", "align", "note"];
  const TYPE_KEYS = { landscape: [], detail: ["subject", "subjectS", "value", "unit", "label", "source", "flip"], journey: ["walker", "walkerS"], word: ["word", "mark"], compare: ["left", "right", "source"], steps: ["steps"], timeline: ["stages"], finale: ["subject", "subjectS", "flip"] };
  const PART_KEYS = ["p", "x", "y", "s", "z", "flip", "red", "fly", "walk", "move", "n", "k", "wide", "seed", "a"];
  const SIDE_KEYS = ["part", "label", "value", "unit", "s", "red"], STEP_KEYS = ["part", "label", "s", "red"], STAGE_KEYS = ["part", "label", "time", "s", "red"];
  const LIMITS = { title: 22, sub: 60, word: 8, label: 44, source: 60, unit: 16, value: 10, parts: 14, steps: [2, 5], stages: [2, 5], time: 12 };
  const EMOJI = /[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{2B00}-\u{2BFF}\u{FE0F}]/u;

  function catalog() {
    return { types: TYPES, palettes: PALETTES, scapes: SCAPES, cameras: CAMERAS, transitions: TRANSITIONS, reveals: REVEALS, seals: SEALS, parts: PARTS, walkers: WALKERS, marks: MARKS,
      topKeys: TOP_KEYS, shotKeys: COMMON, typeKeys: TYPE_KEYS, partKeys: PART_KEYS, limits: LIMITS,
      rules: ["a number (detail.value, compare.left/right.value) needs `source`: the real source, or \"ความรู้ทั่วไป\" / \"ตัวอย่างสมมติ\"", "red: true shows only with palette \"vermilion\" (one red accent per shot); the seal is always red", "parts x / y are fractions of the shot's world (0..1); move: [dx, dy] fractions over the shot"] };
  }
  const near = (v, list) => {
    let best = null, bd = 1e9; const a = String(v);
    for (const b of list) { const dp = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]); for (let j = 1; j <= b.length; j++) dp[0][j] = j; for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) dp[i][j] = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); if (dp[a.length][b.length] < bd) { bd = dp[a.length][b.length]; best = b; } }
    return bd <= Math.max(2, a.length / 2) ? best : null;
  };
  const len = (s) => [...String(s || "")].length;
  const plain = (t) => String(t || "").replace(/[\[\]]/g, "");
  const shotList = (S, shotIds) => {
    if (Array.isArray(S.shots)) return S.shots.map((s, i) => ({ ...s, id: s.id || `s${i + 1}` }));
    const o = S.shots || {}, ids = shotIds && shotIds.length ? shotIds : Object.keys(o);
    return ids.map((id) => ({ ...(o[id] || {}), id }));
  };

  function validate(S, caps, shotIds) {
    const out = [], E = (p, msg, fix) => out.push({ level: "error", path: p, msg, fix }), Wn = (p, msg, fix) => out.push({ level: "warn", path: p, msg, fix });
    if (!S || typeof S !== "object") { E("SCENE", "no data", "const SCENE = { palette: \"sumi\", shots: { s1: { type: \"landscape\", scape: \"peaks\", title: \"…\" } } };"); return out; }
    if (!S.shots || (Array.isArray(S.shots) ? !S.shots.length : !Object.keys(S.shots).length)) { E("shots", "no shots", "shots: { <shotId>: { type: \"landscape\", … }, … } — one entry per script shot"); return out; }
    const enumCheck = (p, v, list, what) => { if (v != null && !list.includes(v)) { const n = near(v, list); E(p, `unknown ${what} "${v}"`, `use one of: ${list.join(", ")}${n ? ` (did you mean "${n}"?)` : ""}`); return false; } return true; };
    const keyCheck = (p, obj, allowed) => { for (const k of Object.keys(obj)) if (!allowed.includes(k)) { const n = near(k, allowed); Wn(`${p}.${k}`, `unknown key "${k}" (ignored)`, n ? `did you mean "${n}"?` : `keys: ${allowed.join(", ")}`); } };
    const textCheck = (p, s, max, what, level = "error") => { if (s == null) return; if (typeof s !== "string" && typeof s !== "number") return E(p, `${what} must be text`, `${what}: "…"`); if (EMOJI.test(String(s))) E(p, "emoji in text", "no emoji: the fonts have none; draw a part instead"); if (len(s) > max) (level === "error" ? E : Wn)(p, `${what} too long (${len(s)} > ${max} chars)`, `shorten it: ${what} ≤ ${max} characters so it fits the paper`); };
    const num = (p, v, what, min, max) => { if (v == null) return true; if (typeof v !== "number" || !isFinite(v)) { E(p, `${what} must be a number`, `${what}: 1`); return false; } if (min != null && (v < min || v > max)) { E(p, `${what} ${v} out of range`, `${what} between ${min} and ${max}`); return false; } return true; };
    const partCheck = (p, v) => { if (v != null) enumCheck(p, v, ALL_PARTS, "part"); };
    const redUse = (p, sh, count) => { if (count > 1) Wn(p, `${count} red accents in one shot`, "the style allows ONE vermilion accent per frame (plus the seal)"); if (count && S.palette !== "vermilion") Wn(p, "red: true is ignored with this palette", "use palette: \"vermilion\" to show the red accent"); };

    keyCheck("SCENE", S, TOP_KEYS);
    enumCheck("palette", S.palette, PALETTES, "palette"); enumCheck("seal", S.seal, SEALS, "seal"); enumCheck("transition", S.transition, TRANSITIONS, "transition"); enumCheck("reveal", S.reveal, REVEALS, "reveal");
    if (S.caption != null) { if (typeof S.caption !== "object") E("caption", "caption must be an object", "caption: { size: 50, max: 30, show: true }"); else { keyCheck("caption", S.caption, ["size", "max", "show"]); num("caption.size", S.caption.size, "size", 36, 64); } }
    const keys = new Map((caps || []).map((c) => [c.key, plain(c.text)]));
    if (!Array.isArray(S.shots) && shotIds && shotIds.length) {
      for (const id of Object.keys(S.shots)) if (!shotIds.includes(id)) E(`shots.${id}`, `no script shot "${id}"`, `shot ids: ${shotIds.join(", ")}`);
      for (const id of shotIds) if (!S.shots[id]) Wn(`shots.${id}`, "no data for this shot → blank paper", `add shots.${id}`);
    }
    if (S.lines) for (const [k, l] of Object.entries(S.lines)) {
      if (keys.size && !keys.has(k)) { E(`lines.${k}`, `no script line with key "${k}"`, `keys: ${[...keys.keys()].join(", ")}`); continue; }
      if (l && typeof l === "object") { keyCheck(`lines.${k}`, l, ["cap", "hi"]); [].concat(l.cap || []).flat().forEach((t) => { if (EMOJI.test(String(t))) E(`lines.${k}.cap`, "emoji in a subtitle", "no emoji: the font has none"); }); }
    }
    shotList(S, shotIds).forEach((sh) => {
      const P = Array.isArray(S.shots) ? `shots[${sh.id}]` : `shots.${sh.id}`, type = sh.type || "landscape";
      if (!enumCheck(`${P}.type`, type, TYPES, "scene type")) return;
      keyCheck(P, sh, ["id", ...COMMON, ...TYPE_KEYS[type]]);
      enumCheck(`${P}.scape`, sh.scape, SCAPES, "scape"); enumCheck(`${P}.camera`, sh.camera, CAMERAS, "camera"); enumCheck(`${P}.transition`, sh.transition, TRANSITIONS, "transition"); enumCheck(`${P}.reveal`, sh.reveal, REVEALS, "reveal");
      if (sh.align != null) enumCheck(`${P}.align`, sh.align, ["left", "center", "right"], "align");
      textCheck(`${P}.title`, sh.title, LIMITS.title, "title"); textCheck(`${P}.sub`, sh.sub, LIMITS.sub, "sub");
      num(`${P}.dur`, sh.dur, "dur", 1, 60);
      if (sh.focus != null && !(Array.isArray(sh.focus) && sh.focus.length === 2 && sh.focus.every((v) => typeof v === "number" && v >= 0 && v <= 1))) E(`${P}.focus`, "focus must be [x, y] fractions", "focus: [0.5, 0.55]");
      let reds = sh.red ? 1 : 0;
      if (sh.parts != null) {
        if (!Array.isArray(sh.parts)) E(`${P}.parts`, "parts must be a list", "parts: [\"crane\", { p: \"moon\", x: 0.7, y: 0.25 }]");
        else {
          if (sh.parts.length > LIMITS.parts) Wn(`${P}.parts`, `${sh.parts.length} parts`, `≤ ${LIMITS.parts}: empty paper is part of the style`);
          sh.parts.forEach((q, j) => {
            const pp = `${P}.parts[${j}]`;
            if (typeof q === "string") return partCheck(pp, q);
            if (!q || typeof q !== "object") return E(pp, "a part is a name or an object", "{ p: \"pine\", x: 0.2, y: 0.9 }");
            keyCheck(pp, q, PART_KEYS); if (q.p == null) E(`${pp}.p`, "part needs p (its name)", "p: \"pine\""); partCheck(`${pp}.p`, q.p);
            num(`${pp}.x`, q.x, "x", -0.3, 1.3); num(`${pp}.y`, q.y, "y", -0.3, 1.3); num(`${pp}.s`, q.s, "s", 0.1, 4); num(`${pp}.z`, q.z, "z", 0, 2); num(`${pp}.k`, q.k, "k", 0, 1); num(`${pp}.n`, q.n, "n", 1, 8);
            if (q.move != null && !(Array.isArray(q.move) && q.move.length === 2 && q.move.every((v) => typeof v === "number" && Math.abs(v) <= 1.5))) E(`${pp}.move`, "move must be [dx, dy] fractions", "move: [-0.3, 0]");
            if (q.red) reds++;
          });
        }
      }
      const obj = (key, keysAllowed) => { const v = sh[key]; if (v == null) return null; if (typeof v !== "object" || Array.isArray(v)) { E(`${P}.${key}`, `${key} must be an object`, `${key}: { ${keysAllowed.slice(0, 3).join(", ")} }`); return null; } keyCheck(`${P}.${key}`, v, keysAllowed); return v; };
      const list = (key, [min, max], allowed, what) => {
        const arr = sh[key]; if (arr == null) { E(`${P}.${key}`, `${type} needs ${key}`, `${key}: [ { part: "…", label: "…" }, … ] (${min}–${max} items)`); return []; }
        if (!Array.isArray(arr)) { E(`${P}.${key}`, `${key} must be a list`, `${key}: [ … ]`); return []; }
        if (arr.length < min || arr.length > max) E(`${P}.${key}`, `${key} has ${arr.length} items`, `${min}–${max} ${what} fit the frame`);
        arr.forEach((it, j) => { const pp = `${P}.${key}[${j}]`; if (!it || typeof it !== "object") return E(pp, "must be an object", `{ ${allowed.slice(0, 2).join(", ")} }`); keyCheck(pp, it, allowed); partCheck(`${pp}.part`, it.part); textCheck(`${pp}.label`, it.label, LIMITS.label, "label"); if (it.time != null) textCheck(`${pp}.time`, String(it.time), LIMITS.time, "time"); num(`${pp}.s`, it.s, "s", 0.2, 3); if (it.red) reds++; if (!it.label) Wn(`${pp}.label`, "no label", "label: \"…\""); });
        return arr;
      };
      if (type === "landscape" && !sh.title) Wn(`${P}.title`, "a landscape usually carries a title in its empty paper", "title: \"…\" (≤ 22)");
      if (type === "detail") {
        if (!sh.subject) Wn(`${P}.subject`, "detail without a subject → only text", "subject: \"shoot\" (a part, painted big)"); partCheck(`${P}.subject`, sh.subject); num(`${P}.subjectS`, sh.subjectS, "subjectS", 0.3, 3);
        textCheck(`${P}.value`, sh.value, LIMITS.value, "value"); textCheck(`${P}.unit`, sh.unit, LIMITS.unit, "unit"); textCheck(`${P}.label`, sh.label, LIMITS.label * 2, "label"); textCheck(`${P}.source`, sh.source, LIMITS.source, "source");
        if (sh.value != null && !sh.source) E(`${P}.source`, "a number without a source", "source: \"<real source>\" or \"ความรู้ทั่วไป\" / \"ตัวอย่างสมมติ\"");
      }
      if (type === "journey") { enumCheck(`${P}.walker`, sh.walker, WALKERS, "walker"); num(`${P}.walkerS`, sh.walkerS, "walkerS", 0.3, 3); }
      if (type === "word") { if (!sh.word) E(`${P}.word`, "word scene needs word", "word: \"หญ้า\" (≤ 8 characters, painted big)"); textCheck(`${P}.word`, sh.word, LIMITS.word, "word"); enumCheck(`${P}.mark`, sh.mark, MARKS, "mark"); }
      if (type === "compare") {
        for (const side of ["left", "right"]) { const v = obj(side, SIDE_KEYS); if (!v) { E(`${P}.${side}`, `compare needs ${side}`, `${side}: { part: "shoot", label: "…", value: "91", unit: "ซม." }`); continue; } partCheck(`${P}.${side}.part`, v.part); textCheck(`${P}.${side}.label`, v.label, LIMITS.label, "label"); textCheck(`${P}.${side}.value`, v.value, LIMITS.value, "value"); textCheck(`${P}.${side}.unit`, v.unit, LIMITS.unit, "unit"); num(`${P}.${side}.s`, v.s, "s", 0.2, 3); if (v.red) reds++; }
        textCheck(`${P}.source`, sh.source, LIMITS.source, "source");
        if ((sh.left?.value != null || sh.right?.value != null) && !sh.source) E(`${P}.source`, "compare shows numbers without a source", "source: \"<real source>\" or \"ความรู้ทั่วไป\" / \"ตัวอย่างสมมติ\"");
      }
      if (type === "steps") list("steps", LIMITS.steps, STEP_KEYS, "steps");
      if (type === "timeline") list("stages", LIMITS.stages, STAGE_KEYS, "stages");
      if (type === "finale") { if (!sh.title) Wn(`${P}.title`, "finale without a title", "title: \"…\""); partCheck(`${P}.subject`, sh.subject); num(`${P}.subjectS`, sh.subjectS, "subjectS", 0.3, 3); }
      redUse(`${P}`, sh, reds);
    });
    return out;
  }
  function expand(S, shotIds, caps) {
    const shots = shotList(S, shotIds);
    if (S.lines && caps) for (const c of caps) { const l = S.lines[c.key]; if (l) { if (l.cap) c.cap = l.cap; if (l.hi) c.hi = l.hi; } }
    return { ...S, shots };
  }
  const API = { catalog, validate, expand, near, TYPES, PARTS: ALL_PARTS };
  if (typeof window !== "undefined") {
    window.IWV = API;
    // drift guard: the name lists here must match the loaded kit
    try { const kit = window.IWART && Object.keys(window.IWART.PARTS); if (kit) { const miss = kit.filter((n) => !ALL_PARTS.includes(n)).concat(ALL_PARTS.filter((n) => !kit.includes(n))); if (miss.length) console.warn("[ink-wash] part lists differ between iw-art.js and iw-validate.js: " + miss.join(", ")); } } catch (e) {}
  }
  if (typeof module !== "undefined" && module.exports) module.exports = API;
  // CLI (works whether node treats this file as CommonJS or as an ES module: package.json has "type": "module")
  const isMain = typeof window === "undefined" && typeof process !== "undefined" && process.argv && /iw-validate\.js$/.test(String(process.argv[1] || ""));
  if (isMain) {
    {
      const gm = (n) => (typeof require !== "undefined" ? require(n) : process.getBuiltinModule(n));
      const fs = gm("fs"), vm = gm("vm"), a = process.argv.slice(2);
      if (!a.length || a[0] === "--catalog") { console.log(JSON.stringify(catalog(), null, 1)); process.exit(0); }
      const ctx = { window: {}, module: undefined }; vm.createContext(ctx);
      if (a[1]) { vm.runInContext(fs.readFileSync(a[1], "utf8"), ctx); }
      const caps = ctx.window.CAPTIONS || [];
      vm.runInContext(fs.readFileSync(a[0], "utf8"), ctx);
      const src = fs.readFileSync(a[0], "utf8"), dataOnly = !/\bfunction\b|=>/.test(src);
      const S = ctx.window.IW_SCENE, probs = validate(S, caps, caps.length ? [...new Set(caps.map((c) => c.shot))] : null);
      if (!dataOnly) probs.push({ level: "error", path: "scene.js", msg: "scene.js has a function or =>", fix: "scene.js is DATA ONLY (one statement), logic lives in the kit" });
      for (const p of probs) console.log(`${p.level === "error" ? "ERROR" : "warn "} ${p.path}: ${p.msg}${p.fix ? "  → " + p.fix : ""}`);
      const n = probs.filter((p) => p.level === "error").length;
      console.log(n ? `${n} error(s)` : `ok (${probs.length} warning(s)) · ${Object.keys(S.shots).length} shots`);
      process.exit(n ? 1 : 0);
    }
  }
})(typeof globalThis !== "undefined" ? globalThis : this);
// genhaha:a2da8ea518bc
