// rt-validate.js — route-3d scene checker (browser: console warnings; node: any script that sets globalThis.window = globalThis first). Classic script, no dependencies.
//   RT_VALIDATE(scene, { schema?, captions?, total?, shots? }) → { errors: [{path,msg,fix}], warnings: [...] }
//   RT_VALIDATE.schema(lib, icons) → the machine-readable catalog written to templates/route-3d/schema.json (`--write-schema`).
// Messages are written for an LLM to fix in one pass: the path (shots[2].cam), what is wrong, the valid values / nearest match, and a one-line fix.
(function () {
  const W = typeof window !== "undefined" ? window : globalThis;
  // ---- field spec (single source of truth; schema.json is generated from it + rt-themes.js) ----
  const TIME = { type: "time" };
  const SPEC = {
    root: {
      theme: { type: "enum", of: "themes", default: "day" },
      recipe: { type: "enum", of: "recipes", default: "commute", note: "camera sequence for shots without `cam`" },
      mode: { type: "enum", of: "modes", default: "car", note: "default travel mode for every leg" },
      seed: { type: "int", min: 0, max: 99999, default: 7, note: "city layout + camera side; change it for a different-looking city with the same data" },
      accent: { type: "color", note: "route colour for every leg (else per mode/theme)" },
      route: { type: "object", note: "{ preset } or { points: [[x,z],…] } (grid units), optional mirror, wide, branches, river" },
      river: { type: "river", note: "grid z of the river centre (use .5 = mid-block), false = none, 'auto'" },
      city: { type: "object", note: "{ density 0–1 (0.55), parks 0–0.5 (0.06), margin 3–10 (7), parksAt [[i,j]] }" },
      stops: { type: "array", of: "stop", note: "first = start; one pin + one card per later stop" },
      legs: { type: "array", of: "leg", note: "stops.length - 1 legs; each leg = mode + minutes + km + start/arrive times" },
      labels: { type: "array", of: "label", note: "decorative place names (NOT real geography)" },
      eta: { type: "eta", note: "false hides the ETA card; { twist: { at, text } } adds a red 'real life' line" },
      shots: { type: "array", of: "shot", note: "optional per-shot camera; id = captions.js shot id" },
      cards: { type: "array", of: "card" },
      camera: { type: "object", note: "{ az: base compass deg (28), side: 1|-1, zoom: 0.6–1.6 }" },
      maxShot: { type: "num", min: 2.5, max: 8, default: 4.6, note: "longer shots are split into extra angles" },
      intro: { type: "enum", values: ["rise", "none"], default: "rise" },
      markers: { type: "bool", default: true },
      colors: { type: "object", note: "override any theme colour key" },
      ui: { type: "object", note: "override UI words (min, km, arrived, …)" },
    },
    stop: { name: { type: "text", max: 20, font: 44, required: true }, icon: { type: "icon" }, sub: { type: "text", max: 24 }, point: { type: "int", min: 0, note: "index into route points" }, show: TIME, hide: TIME, pinColor: { type: "color" } },
    leg: { mode: { type: "enum", of: "modes" }, minutes: { type: "num", min: 0, max: 1440 }, km: { type: "num", min: 0, max: 2000 }, start: TIME, arrive: { type: "time", note: "the moment the pin lands — put it on the word 'ถึง'" }, color: { type: "color" } },
    label: { text: { type: "text", max: 16, required: true }, at: { type: "grid", required: true } },
    shot: { id: { type: "str", required: true }, cam: { type: "enum", of: "cams" }, in: { type: "enum", of: "transitions" }, target: { type: "target" }, zoom: { type: "num", min: 0.4, max: 3 }, az: { type: "num", min: -360, max: 360 }, pol: { type: "num", min: 2, max: 85 }, dist: { type: "num", min: 8, max: 400 }, spin: { type: "num", min: -360, max: 360 }, split: { type: "bool" } },
    card: { type: { type: "enum", of: "cards", required: true }, at: { type: "time", required: true }, until: TIME, slot: { type: "enum", values: ["top", "mid", "low"] }, icon: { type: "icon" }, color: { type: "color" },
      title: { type: "text", max: 40 }, sub: { type: "text", max: 44 }, value: { type: "any" }, unit: { type: "text", max: 10 }, label: { type: "text", max: 30 },
      near: { type: "num", min: 0, max: 1 }, stop: { type: "int", min: 0 }, at3: { type: "grid" }, side: { type: "num", min: -2, max: 2 }, rows: { type: "rows" }, strike: { type: "object" }, totalLabel: { type: "text", max: 12 } },
    cardNeeds: { hook: ["title"], landmark: ["title"], compare: ["rows"], stat: ["value", "label"], list: [], question: ["title"], note: ["title"], minimap: [] },
  };
  const TEXT_LIMIT = { "card.hook.title": 40, "card.question.title": 40, "card.landmark.title": 22, "card.note.title": 30, "card.compare.title": 26, "card.list.title": 26, "eta.twist.text": 26, "row.label": 22, "row.value": 14 };

  const lev = (a, b) => { a = String(a); b = String(b); const d = Array.from({ length: a.length + 1 }, (_, i) => [i]); for (let j = 1; j <= b.length; j++) d[0][j] = j; for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); return d[a.length][b.length]; };
  const near = (v, list) => { let best = null, bd = 1e9; for (const x of list) { const d = lev(String(v).toLowerCase(), String(x).toLowerCase()); if (d < bd) { bd = d; best = x; } } return bd <= Math.max(3, String(v).length / 2) ? best : null; };
  // visible length: Thai combining marks take no width
  const vlen = (s) => [...String(s)].filter((c) => !/[ัิ-ฺ็-๎]/.test(c)).length;

  function catalog(lib, icons) {
    const pick = (o) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, typeof v === "string" ? v : v.use || ""]));
    return {
      themes: pick(lib.themes), modes: pick(lib.modes), presets: Object.fromEntries(Object.entries(lib.presets).map(([k, v]) => [k, { use: v.use, points: v.points, stops: v.stops, river: v.river }])),
      recipes: Object.fromEntries(Object.entries(lib.recipes).map(([k, v]) => [k, { use: v.use, cams: v.cams, trans: v.trans }])),
      cams: lib.cams, transitions: lib.transitions, cards: lib.cards, slots: lib.slots, icons: Object.keys(icons || {}),
    };
  }
  function schema(lib, icons) {
    return { $comment: "route-3d scene.js catalog (generated by tools/route-3d-sync.mjs --write-schema from rt-validate.js SPEC + rt-themes.js). window.RT_SCENE = { … } — every field optional.",
      time: "number = seconds from clip start | '@key' (caption line start) | '@key:word' (moment the word is spoken) | '@key.end' | '#shotId' | '#shotId.end' | 'end'; optional suffix +0.3 / -0.2",
      grid: "[x, z] in city blocks; streets on integers; negative z = up the screen",
      fields: SPEC, textLimits: TEXT_LIMIT, catalog: catalog(lib, icons) };
  }

  function validate(S, ctx = {}) {
    const lib = ctx.lib || W.RT_LIB, icons = ctx.icons || W.RT_ICONS || {};
    const sch = ctx.schema || schema(lib, icons), cat = sch.catalog, F = sch.fields;
    const errors = [], warnings = [];
    const E = (path, msg, fix) => errors.push({ path, msg: `${path}: ${msg}${fix ? ` · fix: ${fix}` : ""}`, fix });
    const Wn = (path, msg, fix) => warnings.push({ path, msg: `${path}: ${msg}${fix ? ` · fix: ${fix}` : ""}`, fix });
    if (!S || typeof S !== "object") { E("RT_SCENE", "missing — scene.js must set window.RT_SCENE = { … }", "write window.RT_SCENE = { theme: \"day\", route: { preset: \"commute\" }, stops: [{ name: \"บ้าน\" }, { name: \"ออฟฟิศ\" }] };"); return { errors, warnings }; }
    // the scene must be pure data (the MCP contract): a function / class / symbol anywhere is an error with its path
    (function walk(v, p, d) { if (d > 8 || v == null) return; if (typeof v === "function" || typeof v === "symbol") { E(p, `a ${typeof v} - the scene is data only (numbers, strings, booleans, arrays, objects)`, "replace it with a plain value; times are numbers or \"@key:word\" strings"); return; } if (typeof v === "object") for (const k of Object.keys(v)) walk(v[k], Array.isArray(v) ? `${p}[${k}]` : `${p}.${k}`, d + 1); })(S, "RT_SCENE", 0);
    const caps = ctx.captions || null, total = ctx.total ?? null, shotIds = ctx.shots || (caps ? [...new Set(caps.map((c) => c.shot))] : null);
    const enumList = (f) => (f.values ? f.values : Object.keys(cat[f.of] || {}));
    const checkTime = (path, v) => {
      if (v == null) return;
      if (typeof v === "number") { if (total != null && (v < 0 || v > total)) E(path, `${v} s is outside the clip (0–${total.toFixed(1)} s)`, `use a value between 0 and ${total.toFixed(1)} or an anchor like "@b1"`); return; }
      if (typeof v !== "string") return E(path, `time must be a number or a string anchor, got ${typeof v}`, `e.g. "@b1" or "@b1:ถึง" or 4.2`);
      let s = v.trim(); const m = s.match(/([+-]\d*\.?\d+)$/); if (m && m.index > 0) s = s.slice(0, m.index);
      if (s === "end" || s === "start" || !isNaN(+s)) return;
      if (s[0] === "#") { const id = s.slice(1).replace(/\.end$/, ""); if (shotIds && !shotIds.includes(id)) E(path, `"${v}": no shot "${id}"`, `use one of ${shotIds.map((x) => "#" + x).join(", ")}${near(id, shotIds) ? ` (nearest "#${near(id, shotIds)}")` : ""}`); return; }
      if (s[0] !== "@") return E(path, `"${v}" is not a time spec`, `use "@key", "@key:word", "@key.end", "#shot" or seconds`);
      s = s.slice(1).replace(/\.end$/, ""); const i = s.indexOf(":"), key = i > 0 ? s.slice(0, i) : s, word = i > 0 ? s.slice(i + 1) : null;
      if (!caps) return;
      const c = caps.find((x) => x.key === key);
      if (!c) { const keys = caps.map((x) => x.key).filter(Boolean); return E(path, `caption key "${key}" does not exist`, `use one of ${keys.join(", ")}${near(key, keys) ? ` (nearest "${near(key, keys)}")` : ""}`); }
      if (word && !String(c.text).replace(/[\[\]]/g, "").includes(word)) E(path, `word "${word}" is not in caption ${key} ("${c.text}")`, `pick a word that appears in that line, e.g. "@${key}:${String(c.text).replace(/[\[\]]/g, "").split(/\s+/)[0]}"`);
    };
    const checkObj = (path, o, spec, kind) => {
      if (!o || typeof o !== "object" || Array.isArray(o)) return E(path, `must be an object`, `write ${path} = { … }`);
      for (const [k, v] of Object.entries(o)) {
        const f = spec[k];
        if (!f && kind === "root" && ["density", "parks", "margin", "parksAt"].includes(k)) { Wn(`${path}.${k}`, `belongs inside city (ignored here)`, `write city: { ${k}: ${JSON.stringify(v)} }`); continue; }
        if (!f) { const nm = near(k, Object.keys(spec)); (kind === "card" || kind === "root" ? Wn : Wn)(`${path}.${k}`, `unknown field${nm ? ` — did you mean "${nm}"?` : ""} (ignored)`, nm ? `rename to ${nm}` : `remove it; valid: ${Object.keys(spec).join(", ")}`); continue; }
        checkVal(`${path}.${k}`, v, f, k);
      }
      for (const [k, f] of Object.entries(spec)) if (f.required && o[k] == null) E(`${path}.${k}`, "is required", `add ${k}`);
    };
    const checkVal = (path, v, f, key) => {
      if (v == null) return;
      switch (f.type) {
        case "enum": { const L = enumList(f); if (!L.includes(v)) { const nm = near(v, L); E(path, `unknown "${v}"${nm ? ` — did you mean "${nm}"?` : ""}`, `set ${path} = "${nm || L[0]}" (valid: ${L.join(", ")})`); } break; }
        case "int": case "num": { if (typeof v !== "number" || isNaN(v)) { E(path, `must be a number, got ${JSON.stringify(v)}`, `e.g. ${f.default ?? f.min ?? 0}`); break; } if (f.type === "int" && !Number.isInteger(v)) E(path, `must be a whole number`, `use ${Math.round(v)}`); if (f.min != null && v < f.min) E(path, `${v} < min ${f.min}`, `use ${f.min}…${f.max ?? "∞"}`); if (f.max != null && v > f.max) E(path, `${v} > max ${f.max}`, `use ${f.min ?? 0}…${f.max}`); break; }
        case "bool": if (typeof v !== "boolean") E(path, `must be true/false`, `use ${!!v}`); break;
        case "color": if (typeof v !== "string" || !/^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(v)) E(path, `"${v}" is not a #hex colour`, `e.g. "#2f7cf6"`); break;
        case "icon": if (!icons[v]) { const nm = near(v, Object.keys(icons)); E(path, `unknown icon "${v}" (Lucide names only, no emoji)${nm ? ` — nearest "${nm}"` : ""}`, `use "${nm || "map-pin"}"; valid icons are listed in the guide / references`); } break;
        case "text": case "str": { if (typeof v !== "string") { E(path, `must be text`, `wrap it in quotes`); break; } if (/\p{Extended_Pictographic}/u.test(v)) E(path, `contains emoji — the style uses Lucide icons only`, `remove the emoji; use an icon field`); const lim = f.max; if (lim && vlen(v) > lim) Wn(path, `${vlen(v)} visible chars > ${lim} — may overflow the card / safe area`, `shorten to ≤ ${lim} chars`); break; }
        case "time": checkTime(path, v); break;
        case "grid": if (!Array.isArray(v) || v.length !== 2 || v.some((n) => typeof n !== "number")) E(path, `must be [x, z] numbers (grid units)`, `e.g. [2, -5]`); break;
        case "river": if (!(v === false || v === "auto" || typeof v === "number")) E(path, `must be a number (grid z, e.g. -4.5), false or "auto"`, `use -4.5`); else if (typeof v === "number" && Math.abs(v % 1) !== 0.5) Wn(path, `${v} is on a street — rivers look best mid-block`, `use ${Math.floor(v) + 0.5}`); break;
        case "target": if (!(Array.isArray(v) || ["head", "start", "end", "route"].includes(v) || /^stop:\d+$/.test(String(v)))) E(path, `"${v}" is not a target`, `use "head" | "start" | "end" | "route" | "stop:1" | [x, z]`); break;
        case "eta": if (v !== false && (typeof v !== "object" || Array.isArray(v))) E(path, `must be false or { from?, until?, twist? }`, `use { twist: { at: "@c1:จริง", text: "ชีวิตจริง 1 ชม." } }`); else if (v && v.twist) { checkTime(`${path}.twist.at`, v.twist.at); if (!v.twist.text) E(`${path}.twist.text`, "is required", 'add text: "ชีวิตจริง …"'); else if (vlen(v.twist.text) > TEXT_LIMIT["eta.twist.text"]) Wn(`${path}.twist.text`, `too long (${vlen(v.twist.text)} > ${TEXT_LIMIT["eta.twist.text"]})`, "shorten"); checkTime(`${path}.from`, v.from); checkTime(`${path}.until`, v.until); } break;
        case "rows": if (v === "legs") break; if (!Array.isArray(v) || !v.length) { E(path, `must be "legs" or a non-empty array of { icon, label, value, bar?, tone? }`, `e.g. [{ icon: "smartphone", label: "แอปบอก", value: "25 นาที", bar: 0.3 }]`); break; }
          v.forEach((r, i) => { if (!r || !r.label) E(`${path}[${i}].label`, "is required", "add label"); if (r && r.icon) checkVal(`${path}[${i}].icon`, r.icon, { type: "icon" }); if (r && r.tone && !["ok", "bad", "n"].includes(r.tone)) E(`${path}[${i}].tone`, `unknown "${r.tone}"`, 'use "ok" | "bad"'); if (r && r.bar != null && (typeof r.bar !== "number" || r.bar < 0 || r.bar > 1)) E(`${path}[${i}].bar`, `must be 0–1`, "e.g. 0.3"); if (r && r.label && vlen(r.label) > TEXT_LIMIT["row.label"]) Wn(`${path}[${i}].label`, `long label (${vlen(r.label)} chars)`, `≤ ${TEXT_LIMIT["row.label"]}`); }); break;
        case "array": if (!Array.isArray(v)) { E(path, "must be an array", `write ${path}: [ … ]`); break; } v.forEach((x, i) => checkObj(`${path}[${i}]`, x, F[f.of], f.of)); break;
        case "object": if (typeof v !== "object" || Array.isArray(v)) E(path, "must be an object", `${path}: { … }`); break;
      }
    };
    checkObj("RT_SCENE", S, F.root, "root");
    // ---- cross-field checks ----
    const R = S.route || {};
    if (R.preset && !cat.presets[R.preset]) { const nm = near(R.preset, Object.keys(cat.presets)); E("RT_SCENE.route.preset", `unknown preset "${R.preset}"${nm ? ` — did you mean "${nm}"?` : ""}`, `use one of ${Object.keys(cat.presets).join(", ")}`); }
    const pts = R.points || cat.presets[R.preset || "commute"]?.points || [];
    if (R.points) {
      if (!Array.isArray(R.points) || R.points.length < 2) E("RT_SCENE.route.points", "needs at least 2 [x, z] points", "e.g. [[0, 2], [0, -6], [4, -6]]");
      else R.points.forEach((p, i) => { if (!Array.isArray(p) || p.length !== 2) E(`RT_SCENE.route.points[${i}]`, "must be [x, z]", "e.g. [0, -4]"); else { if (p.some((n) => !Number.isInteger(n))) Wn(`RT_SCENE.route.points[${i}]`, `[${p}] is not on a street (integers) — the line may cross buildings`, `use [${p.map(Math.round)}]`); const q = R.points[i - 1]; if (q && q[0] !== p[0] && q[1] !== p[1]) Wn(`RT_SCENE.route.points[${i}]`, `diagonal step from [${q}] to [${p}] cuts through blocks`, `insert [${p[0]}, ${q[1]}] before it`); } });
      const span = Math.max(...R.points.map((p) => Math.abs(p[0]))) * 2 + Math.max(...R.points.map((p) => Math.abs(p[1]))); if (span > 50) Wn("RT_SCENE.route.points", `route spans ${span} blocks — overview shots get small/blurry`, "keep the route within ~20 × 25 blocks");
    }
    const nStops = (S.stops || []).length || 2, legs = S.legs || [];
    if (S.stops && S.stops.length < 2) E("RT_SCENE.stops", "needs at least 2 stops (start + destination)", 'add { name: "ปลายทาง", icon: "flag" }');
    if (S.stops) S.stops.forEach((s, i) => { if (s && s.point != null && s.point >= pts.length) E(`RT_SCENE.stops[${i}].point`, `index ${s.point} but the route has ${pts.length} points`, `use 0…${pts.length - 1}`); });
    if (S.stops && !S.route?.points && cat.presets[R.preset || "commute"] && S.stops.some((s) => s.point == null) && cat.presets[R.preset || "commute"].stops.length !== S.stops.length && S.stops.length > 2)
      Wn("RT_SCENE.stops", `${S.stops.length} stops but preset "${R.preset || "commute"}" defines ${cat.presets[R.preset || "commute"].stops.length} — middle stops are spread evenly`, `set stops[i].point or use preset "errands" (3 stops) / "ferry" (4)`);
    if (legs.length && legs.length !== nStops - 1) E("RT_SCENE.legs", `${legs.length} legs for ${nStops} stops (need ${nStops - 1})`, `give exactly one leg per hop between stops`);
    if (!legs.length) Wn("RT_SCENE.legs", "no legs → no minutes/km on the ETA card and default timing (12–62 % of the clip)", 'add legs: [{ mode: "car", minutes: 25, km: 12, start: "@b1", arrive: "@c1:ถึง" }]');
    const riv = S.river ?? R.river ?? cat.presets[R.preset || "commute"]?.river;
    legs.forEach((g, i) => { if (g && (g.mode || S.mode) === "boat" && riv === false) E(`RT_SCENE.legs[${i}].mode`, `boat needs a river but river is false`, "set river: -3.5 (or use preset \"ferry\")"); });
    // times in order
    if (ctx.resolve) legs.forEach((g, i) => { const a = ctx.resolve(g.start), b = ctx.resolve(g.arrive); if (a != null && b != null && b - a < 1.5) E(`RT_SCENE.legs[${i}]`, `arrive is only ${(b - a).toFixed(2)} s after start`, "give the drawing ≥ 2 s (start on an earlier line)"); });
    (S.cards || []).forEach((c, i) => {
      if (!c || !c.type) return;
      for (const k of F.cardNeeds[c.type] || []) if (c[k] == null) E(`RT_SCENE.cards[${i}].${k}`, `${c.type} card needs ${k}`, `add ${k}`);
      const lim = TEXT_LIMIT[`card.${c.type}.title`]; if (lim && c.title && vlen(c.title) > lim) Wn(`RT_SCENE.cards[${i}].title`, `${vlen(c.title)} chars > ${lim} for a ${c.type} card (safe area x 90–950)`, `shorten to ≤ ${lim}`);
      if (c.type === "landmark" && c.near == null && c.stop == null && !c.at3) Wn(`RT_SCENE.cards[${i}]`, "landmark without near/stop/at3 → placed at the middle of the route", "add near: 0.4 (0 = start, 1 = end)");
      if (c.stop != null && c.stop >= nStops) E(`RT_SCENE.cards[${i}].stop`, `stop ${c.stop} does not exist (have ${nStops})`, `use 0…${nStops - 1}`);
    });
    if (shotIds) (S.shots || []).forEach((s, i) => { if (s && s.id && !shotIds.includes(s.id)) { const nm = near(s.id, shotIds); E(`RT_SCENE.shots[${i}].id`, `"${s.id}" is not a shot in captions.js${nm ? ` — did you mean "${nm}"?` : ""}`, `use one of ${shotIds.join(", ")}`); } });
    if ((S.labels || []).length > 6) Wn("RT_SCENE.labels", `${S.labels.length} labels — busy; 3–5 reads better`, "drop the least important");
    return { errors, warnings };
  }
  validate.schema = schema; validate.catalog = catalog; validate.SPEC = SPEC; validate.vlen = vlen;
  W.RT_VALIDATE = validate;
})();
// genhaha:24ef824db524
