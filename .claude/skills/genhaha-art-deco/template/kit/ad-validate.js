// ad-validate.js — checks the SCENE data before anything is drawn and says what is wrong with a "did you mean" and the valid names.
//   AD.V.validate(SCENE, CAPTIONS, shotIds) -> [{ level: "error"|"warn", path, msg, fix }]      AD.V.catalog() -> every name + parameters (for `catalog` / the guide)
// Runs in the page (red card in the picture), in the skill's `lint` / `check` (node vm) and in the MCP test. Pure: no DOM.
// Load after ad-deco.js, ad-props.js, ad-kit.js.
(function (K) {
  const D = K.D, PROPS = K.PROPS;
  const PALETTES = Object.keys(D.PAL), TYPES = Object.keys(K.TYPES), BGS = Object.keys(K.BG), CAMS = Object.keys(K.CAMS), ENTERS = ["doors", "iris", "fan", "cut"], INS = ["pop", "draw", "fade", "drop", "rise", "none"], PN = Object.keys(PROPS);
  const SCENE_KEYS = ["palette", "seed", "outro", "lines", "shots"];
  const COMMON = ["type", "bg", "palette", "cam", "enter", "at", "props", "flash"];
  const TYPE_FIELDS = {
    title: ["title", "sub", "size", "y", "chase", "deco"], bignum: ["value", "unit", "label", "sub", "count", "size", "y", "laurel"], compare: ["title", "a", "b", "unit", "win", "vs"], timeline: ["title", "marks"], steps: ["title", "items"],
    quote: ["text", "by", "size"], skyline: ["title", "label", "n", "seed", "rise", "y"], gauge: ["kind", "label", "sub", "unit", "from", "to", "v0", "v1", "t0", "t1", "ticker", "y"], canvas: [],
  };
  const PROP_COMMON = ["prop", "x", "y", "s", "rot", "flip", "t", "in", "d", "out"];
  const TIME_PROP_KEYS = ["t", "out", "open", "t0", "t1", "chase", "rise"];
  const EMOJI = /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{2B50}\u{2B55}\u{FE0F}]/u;

  const lev = (a, b) => { a = String(a); b = String(b); const m = a.length, n = b.length, d = Array.from({ length: m + 1 }, (_, i) => [i]); for (let j = 1; j <= n; j++) d[0][j] = j; for (let i = 1; i <= m; i++) for (let j = 1; j <= n; j++) d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); return d[m][n]; };
  const mean = (x, list) => { x = String(x).toLowerCase(); const c = list.map((n) => [n, lev(x, n.toLowerCase()) - (n.toLowerCase().startsWith(x.slice(0, 3)) ? 1 : 0) - (n.toLowerCase().includes(x) || x.includes(n.toLowerCase()) ? 1 : 0)]).sort((a, b) => a[1] - b[1]); return c[0] && c[0][1] <= Math.max(2, Math.floor(x.length / 3)) ? c[0][0] : null; };
  const nameFix = (x, list, what) => { const m = mean(x, list); return `${m ? `did you mean "${m}"? ` : ""}valid ${what}: ${list.join(", ")}`; };
  const isNum = (v) => typeof v === "number" && isFinite(v);

  function validate(S, caps, shotIds) {
    const out = [], err = (path, msg, fix) => out.push({ level: "error", path, msg, fix }), warn = (path, msg, fix) => out.push({ level: "warn", path, msg, fix });
    caps = caps || []; shotIds = shotIds || [];
    const keys = new Set(caps.map((c) => c.key)), byKey = Object.fromEntries(caps.map((c) => [c.key, c]));
    if (!S || typeof S !== "object" || Array.isArray(S)) { err("SCENE", "SCENE must be an object", 'const SCENE = { palette: "gold", shots: { e1: { type: "title", title: ["..."] } } };'); return out; }
    for (const k of Object.keys(S)) if (!SCENE_KEYS.includes(k)) warn(k, `unknown scene key "${k}"`, nameFix(k, SCENE_KEYS, "scene keys"));
    if (S.palette != null && !PALETTES.includes(S.palette)) err("palette", `unknown palette "${S.palette}"`, nameFix(S.palette, PALETTES, "palettes"));
    if (S.outro != null && S.outro !== "doors") err("outro", `outro "${S.outro}" is not valid`, 'use "doors" (closes the doors on the last shot) or leave it out');
    if (!S.shots || typeof S.shots !== "object" || Array.isArray(S.shots)) { err("shots", "shots must be an object keyed by shot id", `shots: { ${shotIds.join(": {...}, ") || "e1"}: {...} }`); return out; }
    for (const id of shotIds) if (!S.shots[id]) err(`shots.${id}`, `no data for shot "${id}" (it would be an empty picture)`, `add shots.${id} = { type: "${TYPES[0]}", ... } — types: ${TYPES.join(", ")}`);
    for (const id of Object.keys(S.shots)) if (shotIds.length && !shotIds.includes(id)) warn(`shots.${id}`, `shot "${id}" is not in the script`, `${mean(id, shotIds) ? `did you mean "${mean(id, shotIds)}"? ` : ""}shot ids: ${shotIds.join(", ")}`);
    if (S.lines) for (const [k, v] of Object.entries(S.lines)) { if (caps.length && !keys.has(k)) err(`lines.${k}`, `no script line with key "${k}"`, `line keys: ${[...keys].join(", ")}`); if (v && v.show != null && typeof v.show !== "string") err(`lines.${k}.show`, "show must be a string", ""); }

    // ---- time specs ----
    const checkTime = (path, v) => {
      if (v == null) return;
      if (typeof v === "number") { if (!isNum(v) || v < -1 || v > 120) err(path, `time ${v} s is out of range`, "seconds from the start of the shot (0-60)"); return; }
      if (typeof v !== "string") { err(path, "a time must be a number of seconds or a string like \"@e1:word\"", ""); return; }
      let s = v.trim(); const m = s.match(/([+-]\d*\.?\d+)$/); if (m && s.length > m[1].length) s = s.slice(0, -m[1].length);
      if (s === "end" || s === "start" || /^\d+(\.\d+)?%$/.test(s) || /^\d+(\.\d+)?$/.test(s)) return;
      if (s[0] !== "@") { err(path, `time "${v}" is not understood`, 'use seconds (1.2), "@key", "@key:word", "@key.end", "end", "40%", optionally "+0.3"'); return; }
      s = s.slice(1); const endOnly = s.endsWith(".end"), [key, word] = (endOnly ? s.slice(0, -4) : s).split(":");
      if (!caps.length) return;
      if (!keys.has(key)) { err(path, `time "${v}": no script line with key "${key}"`, nameFix(key, [...keys], "line keys")); return; }
      if (word) { const plain = String(byKey[key].text || "").replace(/[\[\]]/g, ""); if (!plain.includes(word)) err(path, `time "${v}": the word "${word}" is not in line ${key}`, `line ${key} says: ${plain}`); }
    };
    const checkNoEmoji = (path, v) => { if (typeof v === "string" && EMOJI.test(v)) err(path, "emoji / pictograph characters are not allowed in this look", "use words, numbers or a prop"); };
    const deepEmoji = (path, v) => { if (typeof v === "string") checkNoEmoji(path, v); else if (Array.isArray(v)) v.forEach((x, i) => deepEmoji(`${path}[${i}]`, x)); else if (v && typeof v === "object") for (const k of Object.keys(v)) deepEmoji(`${path}.${k}`, v[k]); };
    const lenWarn = (path, s, max) => { if (typeof s === "string" && [...s].length > max) warn(path, `"${s.slice(0, 24)}..." is ${[...s].length} characters (over ${max}) — it will shrink to fit and get small`, "shorten it"); };
    const num = (path, v, lo, hi) => { if (v != null && (!isNum(v) || v < lo || v > hi)) err(path, `${path.split(".").pop()} must be a number between ${lo} and ${hi}`, ""); };

    // ---- props (free pieces) ----
    const checkProp = (path, p) => {
      if (!p || typeof p !== "object") { err(path, "a prop must be an object { prop: \"sign\", x, y, ... }", ""); return; }
      if (p.prop == null) { err(`${path}.prop`, "missing prop name", nameFix("", PN, "props")); return; }
      if (!PROPS[p.prop]) { err(`${path}.prop`, `unknown prop "${p.prop}"`, nameFix(p.prop, PN, "props")); return; }
      const allowed = [...PROP_COMMON, ...Object.keys(PROPS[p.prop].params || {})];
      for (const k of Object.keys(p)) if (!allowed.includes(k)) warn(`${path}.${k}`, `"${k}" is not a parameter of prop "${p.prop}"`, nameFix(k, allowed, `${p.prop} keys`));
      if (p.in != null && !INS.includes(p.in)) err(`${path}.in`, `unknown reveal "${p.in}"`, nameFix(p.in, INS, "reveals"));
      for (const k of TIME_PROP_KEYS) if (p[k] != null && !Array.isArray(p[k])) checkTime(`${path}.${k}`, p[k]);
      if (Array.isArray(p.rise)) p.rise.forEach((v, i) => checkTime(`${path}.rise[${i}]`, v));
      if (p.words) p.words.forEach((w, i) => { if (!Array.isArray(w) || typeof w[0] !== "string") err(`${path}.words[${i}]`, "a word is [text, time, row]", '["OPEN", "@e1:word", 0]'); else checkTime(`${path}.words[${i}][1]`, w[1]); });
      num(`${path}.x`, p.x, -300, 1400); num(`${path}.y`, p.y, -300, 2200); num(`${path}.s`, p.s, 0.1, 8);
      // text-bearing props: keep text in the phone safe area (y 250-1520, not right of x 960 below y 900) and above the subtitle bar (y 1300)
      const tx = p.prop === "sign" ? (p.words || []).map((w) => w[0]) : p.text != null ? [].concat(p.text) : [];
      if (tx.length && isNum(p.y)) {
        const size = p.size ?? (p.prop === "badge" ? 56 : p.prop === "sign" ? 70 : 46), hh = (p.h ?? tx.length * size * 1.3 + 50) / 2 * (p.s ?? 1), ww = Math.max(...tx.map((l) => D.estW(String(l), size))) / 2 * (p.s ?? 1) + 40, x = p.x ?? 540;
        if (p.y - hh < 250) err(`${path}.y`, `text of "${p.prop}" reaches y ${Math.round(p.y - hh)} — above the phone safe area (y 250)`, `move it to y >= ${Math.round(250 + hh)}`);
        if (p.y + hh > 1290) err(`${path}.y`, `text of "${p.prop}" reaches y ${Math.round(p.y + hh)} — it sits under the subtitle bar (y 1300-1520)`, `move it up to y <= ${Math.round(1290 - hh)}`);
        if (x + ww > 960 && p.y + hh > 900) err(`${path}.x`, `text of "${p.prop}" reaches x ${Math.round(x + ww)} below y 900 — under the like / comment buttons (x 960)`, `move it left or make it narrower (x + half width <= 960)`);
        if (x - ww < 40 || x + ww > 1040) warn(`${path}.x`, `text of "${p.prop}" is wider than the frame (x ${Math.round(x - ww)}-${Math.round(x + ww)})`, "smaller size or shorter text");
      }
    };

    // ---- shots ----
    for (const id of Object.keys(S.shots)) {
      const sh = S.shots[id], P = `shots.${id}`; if (!sh || typeof sh !== "object") { err(P, "a shot must be an object", ""); continue; }
      deepEmoji(P, sh);
      const type = sh.type;
      if (type == null) err(`${P}.type`, "missing type", nameFix("", TYPES, "types"));
      else if (!TYPES.includes(type)) err(`${P}.type`, `unknown type "${type}"`, nameFix(type, TYPES, "types"));
      const allowed = [...COMMON, ...(TYPE_FIELDS[type] || [])];
      for (const k of Object.keys(sh)) if (!allowed.includes(k)) warn(`${P}.${k}`, `"${k}" is not a field of type "${type}"`, nameFix(k, allowed, `fields of ${type}`));
      if (sh.palette != null && !PALETTES.includes(sh.palette)) err(`${P}.palette`, `unknown palette "${sh.palette}"`, nameFix(sh.palette, PALETTES, "palettes"));
      if (sh.bg != null && !BGS.includes(sh.bg)) err(`${P}.bg`, `unknown background "${sh.bg}"`, nameFix(sh.bg, BGS, "backgrounds"));
      if (sh.enter != null && !ENTERS.includes(sh.enter)) err(`${P}.enter`, `unknown scene change "${sh.enter}"`, nameFix(sh.enter, ENTERS, "scene changes"));
      if (sh.cam != null && typeof sh.cam === "string" && !CAMS.includes(sh.cam)) err(`${P}.cam`, `unknown camera move "${sh.cam}"`, nameFix(sh.cam, CAMS, 'camera moves (or { from: { s, x, y }, to: { s, x, y } })'));
      if (sh.cam && typeof sh.cam === "object") for (const e of ["from", "to"]) if (sh.cam[e]) { num(`${P}.cam.${e}.s`, sh.cam[e].s, 0.8, 1.6); num(`${P}.cam.${e}.x`, sh.cam[e].x, 0, 1080); num(`${P}.cam.${e}.y`, sh.cam[e].y, 0, 1920); }
      if (sh.at != null) { if (!Array.isArray(sh.at)) err(`${P}.at`, "at must be a list of time specs, one per piece in order", 'at: ["@e1:word", "@e1:other", 2.4]'); else sh.at.forEach((v, i) => checkTime(`${P}.at[${i}]`, v)); }
      if (sh.flash) [].concat(sh.flash).forEach((v, i) => checkTime(`${P}.flash[${i}]`, v));
      if (sh.props) { if (!Array.isArray(sh.props)) err(`${P}.props`, "props must be a list", ""); else { sh.props.forEach((p, i) => checkProp(`${P}.props[${i}]`, p)); if (sh.props.length > 6) warn(`${P}.props`, `${sh.props.length} extra props — one hero plus 2-4 helpers reads better`, "remove some"); } }
      // type-specific required fields and lengths
      const T = (k, req) => { if (req && (sh[k] == null || sh[k] === "")) err(`${P}.${k}`, `type "${type}" needs "${k}"`, ""); };
      if (type === "title") { T("title", true); const t = [].concat(sh.title || []); if (t.length > 3) warn(`${P}.title`, "more than 3 lines in a sign", "use 1-3 short lines"); t.forEach((l, i) => lenWarn(`${P}.title[${i}]`, l, 22)); lenWarn(`${P}.sub`, sh.sub, 36); }
      if (type === "bignum") { T("value", true); lenWarn(`${P}.value`, String(sh.value ?? ""), 9); lenWarn(`${P}.label`, sh.label, 30); lenWarn(`${P}.unit`, sh.unit, 18); lenWarn(`${P}.sub`, sh.sub, 36); }
      if (type === "compare") { for (const k of ["a", "b"]) { const c = sh[k]; if (!c || typeof c !== "object") { err(`${P}.${k}`, `compare needs "${k}": { label, value, note }`, ""); continue; } if (c.value == null) err(`${P}.${k}.value`, "missing value", ""); lenWarn(`${P}.${k}.value`, String(c.value ?? ""), 7); lenWarn(`${P}.${k}.label`, c.label, 14); lenWarn(`${P}.${k}.note`, c.note, 22); } if (sh.win != null && !["a", "b"].includes(sh.win)) err(`${P}.win`, 'win must be "a" or "b"', ""); }
      if (type === "timeline") { if (!Array.isArray(sh.marks) || !sh.marks.length) err(`${P}.marks`, "timeline needs marks: [{ year, label, sub }] (2-5 of them)", ""); else { if (sh.marks.length > 5) err(`${P}.marks`, `${sh.marks.length} marks do not fit (max 5)`, "split into two shots"); sh.marks.forEach((m, i) => { if (!m || !m.label) err(`${P}.marks[${i}].label`, "each mark needs a label", ""); lenWarn(`${P}.marks[${i}].label`, m && m.label, 26); lenWarn(`${P}.marks[${i}].sub`, m && m.sub, 34); lenWarn(`${P}.marks[${i}].year`, m && String(m.year ?? ""), 6); }); } }
      if (type === "steps") { if (!Array.isArray(sh.items) || !sh.items.length) err(`${P}.items`, "steps needs items: [{ title, sub }] (2-4 of them)", ""); else { if (sh.items.length > 4) err(`${P}.items`, `${sh.items.length} steps do not fit (max 4)`, "split into two shots"); sh.items.forEach((m, i) => { if (!m || !m.title) err(`${P}.items[${i}].title`, "each step needs a title", ""); lenWarn(`${P}.items[${i}].title`, m && m.title, 24); lenWarn(`${P}.items[${i}].sub`, m && m.sub, 34); }); } }
      if (type === "quote") { T("text", true); if (typeof sh.text === "string" && [...sh.text].length > 90) warn(`${P}.text`, `quote is ${[...sh.text].length} characters`, "keep it under 90 so the frame stays above the subtitle"); lenWarn(`${P}.by`, sh.by, 30); }
      if (type === "skyline") { num(`${P}.n`, sh.n, 3, 11); if (sh.rise) { if (!Array.isArray(sh.rise) || sh.rise.length !== 2) err(`${P}.rise`, "rise is [start, end] time specs", 'rise: [0.4, "@e1:word"]'); else sh.rise.forEach((v, i) => checkTime(`${P}.rise[${i}]`, v)); } lenWarn(`${P}.title`, sh.title, 26); }
      if (type === "gauge") { if (sh.kind != null && !["clock", "dial"].includes(sh.kind)) err(`${P}.kind`, `unknown gauge kind "${sh.kind}"`, 'use "clock" or "dial"'); for (const k of ["from", "to"]) if (sh[k] != null && !/^\d{1,2}:\d{2}(:\d{2})?$/.test(String(sh[k]))) err(`${P}.${k}`, `${k} must be a clock time "HH:MM:SS"`, '"11:50:00" (24:00:04 crosses midnight)'); lenWarn(`${P}.label`, sh.label, 30); }
      if (type === "canvas" && !(sh.props || []).length) err(`${P}.props`, "a canvas shot needs props", 'props: [{ prop: "skyline", x: 540, y: 800 }]');
    }
    // ---- pacing from the script ----
    const span = {}; for (const c of caps) { const x = (span[c.shot] = span[c.shot] || { s: 1e9, e: 0 }); x.s = Math.min(x.s, c.start); x.e = Math.max(x.e, c.end); }
    for (const [id, x] of Object.entries(span)) { const d = x.e - x.s; if (d < 2.4) warn(`shots.${id}`, `shot ${id} is on screen ${d.toFixed(1)} s (under 2.5 s)`, "merge the line into a neighbour"); else if (d > 7.5) warn(`shots.${id}`, `shot ${id} is on screen ${d.toFixed(1)} s on one picture`, "split it or add a camera move"); }
    return out;
  }

  const catalog = () => ({
    palettes: PALETTES, types: Object.fromEntries(TYPES.map((t) => [t, ["(common) " + COMMON.join(", "), ...(TYPE_FIELDS[t] || [])].join(" | ")])), backgrounds: BGS, cameras: CAMS, scene_changes: ENTERS, reveals: INS,
    props: Object.fromEntries(PN.map((n) => [n, { anchor: PROPS[n].anchor, doc: PROPS[n].doc, params: PROPS[n].params }])), prop_common: PROP_COMMON,
  });
  K.V = { validate, catalog, mean };
})(window.AD);
// genhaha:a56843e0cdf2
