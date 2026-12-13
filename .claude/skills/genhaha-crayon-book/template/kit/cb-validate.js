// cb-validate.js — crayon-book data checks, IN THE PAGE (an error becomes the red card in preview / snapshot) and in node (cb-sync.mjs).
//   CBV.catalog()                        every valid name, read from the loaded kit (cb-lib.js PALETTES, cb-art.js PARTS/GROUNDS/BORDERS)
//   CBV.validate(SCENE, caps, shotIds)   → [{ level: "error"|"warn", path, msg, fix }]  (unknown names come with "did you mean")
//   CBV.expand(SCENE, shotIds, caps)     → scene for CBK.build (shots object → array in <section data-shot> order)
// Form: window.CB_SCENE = { palette, motion, transition, border, seed, caption, lines: { <key>: { cap } }, shots: { <shotId>: { type, title, … } } }
(function (K) {
  "use strict";
  const TYPES = ["title", "story", "bigpic", "compare", "count", "steps", "bedtime", "finale"];
  const MOTIONS = ["scribble", "bounce", "wobble", "sticker", "zoom"];
  const TRANSITIONS = ["turn", "flip", "slide", "cut"];
  const ACTS = ["still", "bounce", "wiggle", "walk", "wave", "sleep", "float"];
  const POSES = ["stand", "wave", "wave2", "up", "sleep", "plain", "face"];
  const TOP_KEYS = ["palette", "motion", "transition", "border", "seed", "caption", "lines", "shots", "title", "note"];
  const COMMON = ["type", "title", "sub", "ground", "cast", "palette", "motion", "transition", "border", "subs", "focus", "note", "boil"];
  const TYPE_KEYS = { title: [], story: [], bigpic: [], bedtime: [], finale: [], compare: ["left", "right"], count: ["part", "n", "c", "c2", "from"], steps: ["steps"] };
  const CAST_KEYS = ["part", "x", "y", "s", "flip", "c", "c2", "pose", "act", "to", "at"];
  const SIDE_KEYS = ["label", "part", "cast", "ground", "c", "c2", "tint"];
  const STEP_KEYS = ["label", "part", "c", "c2"];
  const LIMITS = { title: 24, sub: 30, label: 18, side: 14, cast: 6, n: 10, stepsMin: 2, stepsMax: 4 };
  const NO_ZOOM = ["compare", "count", "steps"];
  const EMOJI = /[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{2B00}-\u{2BFF}\u{FE0F}]/u;

  function catalog() {
    const P = K.PARTS || {}, byGroup = {};
    for (const [n, p] of Object.entries(P)) (byGroup[p.g] ||= []).push(n);
    return { types: TYPES, parts: Object.keys(P), partsByGroup: byGroup, partColours: Object.fromEntries(Object.entries(P).map(([n, p]) => [n, [p.c, p.c2].filter(Boolean)])),
      palettes: Object.keys(K.PALETTES || {}), colours: K.SLOTS || [], grounds: Object.keys(K.GROUNDS || {}), borders: Object.keys(K.BORDERS || {}),
      motions: MOTIONS, transitions: TRANSITIONS, acts: ACTS, poses: POSES, topKeys: TOP_KEYS, shotKeys: COMMON, typeKeys: TYPE_KEYS, castKeys: CAST_KEYS, sideKeys: SIDE_KEYS, stepKeys: STEP_KEYS, limits: LIMITS };
  }
  const near = (v, list) => {
    let best = null, bd = 1e9; const a = String(v);
    for (const b of list) { const dp = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]); for (let j = 1; j <= b.length; j++) dp[0][j] = j; for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) dp[i][j] = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); if (dp[a.length][b.length] < bd) { bd = dp[a.length][b.length]; best = b; } }
    return bd <= Math.max(2, a.length / 2) ? best : null;
  };
  const len = (s) => [...String(s || "").replace(/\|/g, "")].length;
  const shotList = (S, shotIds) => {
    if (Array.isArray(S.shots)) return S.shots.map((s, i) => ({ ...s, id: s.id || `s${i + 1}` }));
    const o = S.shots || {}, ids = shotIds && shotIds.length ? shotIds : Object.keys(o);
    return ids.map((id) => ({ ...(o[id] || {}), id }));
  };

  function validate(S, caps = [], shotIds = []) {
    const out = [], C = catalog();
    const err = (path, msg, fix) => out.push({ level: "error", path, msg, fix });
    const warn = (path, msg, fix) => out.push({ level: "warn", path, msg, fix });
    const name = (path, v, list, what) => { if (v == null) return; if (!list.includes(v)) { const d = near(v, list); err(path, `unknown ${what} "${v}"`, d ? `did you mean "${d}"?` : `use one of: ${list.join(", ")}`); } };
    const keys = (path, obj, allowed) => { for (const k of Object.keys(obj || {})) if (!allowed.includes(k)) { const d = near(k, allowed); warn(path + "." + k, `unknown key "${k}" (ignored)`, d ? `did you mean "${d}"?` : `allowed: ${allowed.join(", ")}`); } };
    const text = (path, v, max) => { if (v == null) return; if (typeof v !== "string") return err(path, "must be a string", `"${max} characters or less"`); if (EMOJI.test(v)) err(path, "emoji are not allowed (the style draws everything in crayon)", "remove the emoji"); if (len(v) > max) err(path, `${len(v)} characters, max ${max}`, "shorten it (Thai: 1–2 short words per line; '|' forces a line break)"); };
    const colour = (path, v) => { if (v == null) return; name(path, v, C.colours.concat(["line"]), "crayon colour"); };
    const cast = (path, list) => {
      if (list == null) return;
      if (!Array.isArray(list)) return err(path, "cast must be an array", 'cast: ["bear", { part: "moon", x: 0.8, y: 0.15 }]');
      if (list.length > LIMITS.cast) err(path, `${list.length} pieces, max ${LIMITS.cast}`, "split the page in two");
      list.forEach((it, i) => {
        const p = `${path}[${i}]`, o = typeof it === "string" ? { part: it } : it;
        if (!o || typeof o !== "object") return err(p, "a cast item is a part name or { part, x, y, s, … }", '"bear"');
        keys(p, o, CAST_KEYS); name(p + ".part", o.part, C.parts, "part"); name(p + ".act", o.act, ACTS, "act"); name(p + ".pose", o.pose, POSES, "pose");
        colour(p + ".c", o.c); colour(p + ".c2", o.c2 === "none" ? null : o.c2);
        for (const k of ["x", "y", "to"]) if (o[k] != null && !(o[k] >= -0.2 && o[k] <= 1.2)) err(`${p}.${k}`, `${k} is a fraction of the picture (0 = left/top, 1 = right/bottom)`, `${k}: 0.5`);
        if (o.s != null && !(o.s >= 0.2 && o.s <= 2.5)) err(p + ".s", "s (size) must be 0.2–2.5", "s: 1");
        if (!o.part) err(p, "missing part", 'part: "rabbit"');
      });
    };
    if (!S || typeof S !== "object") return [{ level: "error", path: "SCENE", msg: "no scene data", fix: 'window.CB_SCENE = { palette: "classic", shots: { s1: { type: "title", title: "…", cast: ["bear"] } } };' }];
    keys("SCENE", S, TOP_KEYS);
    name("palette", S.palette, C.palettes, "palette"); name("motion", S.motion, MOTIONS, "motion"); name("transition", S.transition, TRANSITIONS, "transition"); name("border", S.border, C.borders, "border");
    const shots = shotList(S, shotIds);
    if (!shots.length) err("shots", "no shots", 'shots: { s1: { type: "title", title: "…" } }');
    if (shotIds.length && !Array.isArray(S.shots)) for (const k of Object.keys(S.shots || {})) if (!shotIds.includes(k)) { const d = near(k, shotIds); err("shots." + k, `no <section data-shot="${k}"> / caption shot "${k}"`, d ? `did you mean "${d}"?` : `shot ids: ${shotIds.join(", ")}`); }
    shots.forEach((sh) => {
      const p = "shots." + sh.id, t = sh.type || "story";
      name(p + ".type", t, TYPES, "scene type");
      keys(p, sh, COMMON.concat(TYPE_KEYS[t] || []).concat(["id"]));
      name(p + ".palette", sh.palette, C.palettes, "palette"); name(p + ".motion", sh.motion, MOTIONS, "motion"); name(p + ".transition", sh.transition, TRANSITIONS, "transition");
      name(p + ".ground", sh.ground, C.grounds, "ground"); name(p + ".border", sh.border, C.borders, "border");
      text(p + ".title", sh.title, t === "finale" || t === "title" ? LIMITS.title : 20); text(p + ".sub", sh.sub, LIMITS.sub);
      cast(p + ".cast", sh.cast);
      if ((sh.motion || S.motion) === "zoom" && NO_ZOOM.includes(t)) warn(p + ".motion", `zoom is not used on "${t}" pages (labels would leave the safe area) — drawn as scribble`, 'motion: "scribble"');
      if (t === "compare") for (const side of ["left", "right"]) {
        const o = sh[side], q = `${p}.${side}`;
        if (!o || typeof o !== "object") { err(q, `compare needs ${side}: { label, part }`, `${side}: { label: "กลางวัน", part: "sun" }`); continue; }
        keys(q, o, SIDE_KEYS); text(q + ".label", o.label, LIMITS.side); name(q + ".part", o.part, C.parts, "part"); name(q + ".ground", o.ground, C.grounds, "ground"); colour(q + ".tint", o.tint); colour(q + ".c", o.c); cast(q + ".cast", o.cast);
        if (!o.part && !o.cast) err(q, "a compare side needs part or cast", `${side}: { label: "…", part: "sun" }`);
      }
      if (t === "count") {
        name(p + ".part", sh.part, C.parts, "part"); colour(p + ".c", sh.c);
        if (!sh.part) err(p + ".part", "count needs the part to count", 'part: "star"');
        if (!(Number.isInteger(sh.n) && sh.n >= 1 && sh.n <= LIMITS.n)) err(p + ".n", `n must be a whole number 1–${LIMITS.n}`, "n: 5");
      }
      if (t === "steps") {
        if (!Array.isArray(sh.steps) || sh.steps.length < LIMITS.stepsMin || sh.steps.length > LIMITS.stepsMax) err(p + ".steps", `steps needs ${LIMITS.stepsMin}–${LIMITS.stepsMax} items`, 'steps: [{ label: "แปรงฟัน", part: "toothbrush" }, …]');
        else sh.steps.forEach((st, i) => { const q = `${p}.steps[${i}]`; keys(q, st, STEP_KEYS); text(q + ".label", st.label, LIMITS.label); name(q + ".part", st.part, C.parts, "part"); colour(q + ".c", st.c); if (!st.label) err(q + ".label", "missing label", 'label: "แปรงฟัน"'); });
      }
      if (["title", "finale"].includes(t) && !sh.title) warn(p + ".title", `a ${t} page usually has a title`, 'title: "…"');
    });
    if (caps && caps.length) {
      const capShots = [...new Set(caps.map((c) => c.shot))];
      for (const sh of shots) if (!capShots.includes(sh.id)) warn("shots." + sh.id, "no caption line for this shot (silent page)", "add a chunk with this shot id in captions.js");
      for (const c of caps) if (EMOJI.test(c.text || "")) err("captions", `emoji in caption "${c.text}"`, "remove the emoji");
    }
    for (const [k, v] of Object.entries(S.lines || {})) { if (v && v.cap != null) text(`lines.${k}.cap`, Array.isArray(v.cap) ? v.cap.join(" ") : v.cap, 70); }
    return out;
  }

  function expand(S, shotIds = [], caps = []) {
    const shots = shotList(S, shotIds).map((sh) => {
      const t = sh.type || "story", o = { ...sh, type: t };
      if ((o.motion || S.motion) === "zoom" && NO_ZOOM.includes(t)) o.motion = "scribble";
      return o;
    });
    return { palette: S.palette || "classic", motion: S.motion || "scribble", transition: S.transition || "turn", border: S.border || "none", seed: S.seed ?? 1, caption: S.caption || {}, lines: S.lines || {}, shots };
  }

  K.catalog = catalog; K.validate = validate; K.expand = expand; K.near = near;
})((function () {
  const G = typeof window !== "undefined" ? window : globalThis, CB = G.CB || (G.CB = {});
  return (G.CBV = G.CBV || { get PARTS() { return CB.PARTS; }, get PALETTES() { return CB.PALETTES; }, get SLOTS() { return CB.SLOTS; }, get GROUNDS() { return CB.GROUNDS; }, get BORDERS() { return CB.BORDERS; } });
})());
// genhaha:9c69e6c2aece
