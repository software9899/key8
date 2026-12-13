// ax-validate.js — ascii-3d data checks IN THE PAGE (errors become a red card in the picture) and in `ascii-3d sync`.
//   AXV.validate(SCENE, caps, shotIds) → [{ level: "error"|"warn", path, msg, fix }]
//   AXV.expand(SCENE, shotIds, caps)   → scene for AX.build (shots object → array in section order); merges SCENE.lines into caps
// One form everywhere: const SCENE = { look, seed, hud, caption, lines: { <key>: { cap, en, hi, alert } }, shots: { <shotId>: { … } } }
(function () {
  const SCH = window.AX_SCHEMA;   // ax-schema.js loads first (page and sync tool)
  const near = (v, list) => {
    let best = null, bd = 1e9; const a = String(v);
    for (const b of list) {
      const dp = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]);
      for (let j = 1; j <= b.length; j++) dp[0][j] = j;
      for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) dp[i][j] = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      if (dp[a.length][b.length] < bd) { bd = dp[a.length][b.length]; best = b; }
    }
    return bd <= Math.max(2, a.length / 2) ? best : null;
  };
  const plain = (t) => String(t || "").replace(/[\[\]]/g, "");
  const shotList = (S, shotIds) => {
    if (Array.isArray(S.shots)) return S.shots.map((s, i) => ({ ...s, id: s.id || `s${i + 1}` }));
    const o = S.shots || {}, ids = shotIds && shotIds.length ? shotIds : Object.keys(o);
    return ids.map((id) => ({ ...(o[id] || {}), id }));
  };
  const isVec = (v) => Array.isArray(v) && v.length === 3 && v.every((x) => typeof x === "number" && isFinite(x));
  const THAI = /[฀-๿]/;
  const CELL_H = { 10: 16, 12: 20, 15: 24, 18: 30 };

  function validate(S, caps, shotIds) {
    const out = [], E = (p, msg, fix) => out.push({ level: "error", path: p, msg, fix }), Wn = (p, msg, fix) => out.push({ level: "warn", path: p, msg, fix });
    if (!S || typeof S !== "object") { E("SCENE", "no data", "const SCENE = { look: { palette: \"green\" }, shots: { <shotId>: { set: \"space\", objects: [] } } };"); return out; }
    if (!S.shots || (Array.isArray(S.shots) ? !S.shots.length : !Object.keys(S.shots).length)) { E("shots", "no shots", "shots: { <shotId>: { set: \"space\", objects: [ … ] }, … } — one entry per script shot"); return out; }
    const keys = new Map((caps || []).map((c) => [c.key, plain(c.text)]));
    const L = S.look || {};
    const enumCheck = (p, v, list, what) => { if (v != null && !list.includes(v)) { const n = near(v, list); E(p, `unknown ${what} "${v}"`, `use one of: ${list.join(", ")}${n ? ` (did you mean "${n}"?)` : ""}`); return false; } return true; };
    const timeCheck = (p, v) => {
      if (typeof v === "number" || v == null) return;
      if (typeof v !== "string") { E(p, "a time must be a number or a string", "1.2 · \"@key\" · \"@key:word\" · \"@key.end\" · \"end-0.4\" · \"40%\""); return; }
      if (v[0] !== "@") { if (!/^(end|start|\d+(\.\d+)?%?|\d*\.\d+)([+-]\d*\.?\d+)?$/.test(v.trim())) E(p, `bad time "${v}"`, "1.2 · \"@key\" · \"@key:word\" · \"@key.end\" · \"end-0.4\" · \"40%\""); return; }
      const m = v.slice(1).replace(/[+-]\d*\.?\d+$/, "").replace(/\.end$/, ""), [k, w] = m.split(":");
      if (!keys.has(k)) E(p, `no script line with key "${k}"`, `keys: ${[...keys.keys()].join(", ") || "(no script yet)"}`);
      else if (w && !keys.get(k).includes(w)) E(p, `"${w}" is not in line ${k} ("${keys.get(k)}")`, "copy a word exactly as written in that line");
    };
    const numCheck = (p, v) => { if (v == null || typeof v === "number") return; if (Array.isArray(v) && Array.isArray(v[0])) { v.forEach((kf, j) => { if (!Array.isArray(kf) || kf.length < 2 || typeof kf[1] !== "number") E(`${p}[${j}]`, "keyframe must be [at, number]", "[[0, 1], [\"@k:word\", 2]]"); else timeCheck(`${p}[${j}][0]`, kf[0]); }); return; } if (typeof v === "object" && "to" in v) { timeCheck(`${p}.at`, v.at); return; } E(p, "must be a number, keyframes [[at, n], …] or { from, to, at, dur }", "e.g. 1.2 or [[0, 0], [\"end\", 1]]"); };
    const vecCheck = (p, v) => { if (v != null && !isVec(v)) E(p, "must be [x, y, z] (three numbers)", "e.g. [0, 2, -10]"); };

    // scene level
    enumCheck("look.palette", L.palette, Object.keys(SCH.palettes), "palette");
    enumCheck("look.ramp", L.ramp, Object.keys(SCH.ramps), "ramp");
    if (L.cell != null && !SCH.cells.includes(+L.cell)) E("look.cell", `cell ${L.cell} is not supported`, `use one of: ${SCH.cells.join(", ")} (bigger = fewer, larger glyphs = smaller file, faster)`);
    if (L.exposure != null && !(L.exposure > 0.3 && L.exposure < 4)) E("look.exposure", "exposure must be 0.3–4", "1.35 is the default; 1.6 brighter");
    enumCheck("look.cut", L.cut, Object.keys(SCH.outs), "transition");
    if (S.hud != null && S.hud !== false && typeof S.hud !== "object") E("hud", "hud must be { title, right } or false", "hud: { title: \"voyager://link\" }");
    if (S.caption && S.caption.y != null && (S.caption.y < 300 || S.caption.y > 1440)) E("caption.y", `subtitle y ${S.caption.y} leaves the safe area`, "keep caption.y between 300 and 1440 (default 1330)");
    const CH = CELL_H[+L.cell || 12] || 20;

    if (!Array.isArray(S.shots) && shotIds && shotIds.length) {
      for (const id of Object.keys(S.shots)) if (!shotIds.includes(id)) E(`shots.${id}`, `no script shot "${id}"`, `shot ids: ${shotIds.join(", ")}`);
      for (const id of shotIds) if (!S.shots[id]) Wn(`shots.${id}`, "no data for this shot → empty space", `add shots.${id}`);
    }
    if (S.lines) for (const [k, l] of Object.entries(S.lines)) {
      if (!keys.has(k)) { E(`lines.${k}`, `no script line with key "${k}"`, `keys: ${[...keys.keys()].join(", ")}`); continue; }
      if (l && l.cap) [].concat(l.cap).forEach((c, j) => { const spoken = Array.isArray(c) ? c[1] : c; if (typeof spoken === "string" && !keys.get(k).includes(spoken.split(/\s+/)[0])) Wn(`lines.${k}.cap[${j}]`, `phrase "${spoken}" not found in line ${k}`, "cap items are the spoken words in order; [\"shown\", \"as spoken\"] to show digits"); });
    }

    shotList(S, shotIds).forEach((sh) => {
      const P = Array.isArray(S.shots) ? `shots[${sh.id}]` : `shots.${sh.id}`;
      for (const k of Object.keys(sh)) if (k !== "id" && !SCH.shotKeys.includes(k)) { const n = near(k, SCH.shotKeys); Wn(`${P}.${k}`, `unknown shot field "${k}" (ignored)`, `shot fields: ${SCH.shotKeys.join(", ")}${n ? ` (did you mean "${n}"?)` : ""}`); }
      enumCheck(`${P}.set`, sh.set, Object.keys(SCH.sets), "set");
      enumCheck(`${P}.palette`, sh.palette, Object.keys(SCH.palettes), "palette");
      if (sh.out) enumCheck(`${P}.out`, sh.out, Object.keys(SCH.outs), "transition");
      if (sh.setOpt) { if (typeof sh.setOpt !== "object") E(`${P}.setOpt`, "setOpt must be an object", "setOpt: { warp: 1 }"); else { if (sh.setOpt.warp != null) numCheck(`${P}.setOpt.warp`, sh.setOpt.warp); if (sh.setOpt.color) enumCheck(`${P}.setOpt.color`, sh.setOpt.color, Object.keys(SCH.colors), "color"); } }
      if (sh.exposure != null) numCheck(`${P}.exposure`, sh.exposure);
      const ids = new Set((sh.objects || []).map((o, i) => o && (o.id || `${o.kind}${i}`)));
      const ref = (p, v) => { if (v == null || isVec(v)) return; if (typeof v !== "string" || !ids.has(v)) E(p, `"${v}" is not an object id in this shot`, `object ids here: ${[...ids].join(", ") || "(none)"} — or give a point [x, y, z]`); };
      // camera
      const cam = sh.cam;
      if (typeof cam === "string") enumCheck(`${P}.cam`, cam, Object.keys(SCH.cams), "cam");
      else if (cam && typeof cam === "object") {
        if (cam.preset) enumCheck(`${P}.cam.preset`, cam.preset, Object.keys(SCH.cams), "cam preset");
        else if (!cam.from) E(`${P}.cam`, "cam object needs preset or from/to", "cam: { preset: \"orbit\", target: \"probe\", dist: 14 } or { from: { pos: [0,4,20], look: [0,0,0] }, to: { pos: [6,3,12] } }");
        if (cam.target != null) ref(`${P}.cam.target`, cam.target);
        if (cam.from) { vecCheck(`${P}.cam.from.pos`, cam.from.pos); vecCheck(`${P}.cam.from.look`, cam.from.look); }
        if (cam.to && typeof cam.to === "object") { vecCheck(`${P}.cam.to.pos`, cam.to.pos); vecCheck(`${P}.cam.to.look`, cam.to.look); }
        vecCheck(`${P}.cam.pos`, cam.pos); vecCheck(`${P}.cam.look`, cam.look); if (cam.dist != null) numCheck(`${P}.cam.dist`, cam.dist); if (cam.at != null) timeCheck(`${P}.cam.at`, cam.at);
      } else if (cam != null) E(`${P}.cam`, "cam must be a preset name or an object", `presets: ${Object.keys(SCH.cams).join(", ")}`);
      // objects
      if (sh.objects != null && !Array.isArray(sh.objects)) E(`${P}.objects`, "objects must be an array", "objects: [{ kind: \"ship\", id: \"hero\", pos: [0, 0, 0] }]");
      const seen = new Set();
      (Array.isArray(sh.objects) ? sh.objects : []).forEach((o, j) => {
        const Q = `${P}.objects[${j}]`;
        if (!o || typeof o !== "object") { E(Q, "object must be { kind, … }", "{ kind: \"cube\", pos: [0, 0, 0] }"); return; }
        if (!enumCheck(`${Q}.kind`, o.kind, Object.keys(SCH.kinds), "kind")) return;
        if (o.kind == null) E(`${Q}.kind`, "missing kind", `kinds: ${Object.keys(SCH.kinds).join(", ")}`);
        if (o.id != null) { if (typeof o.id !== "string") E(`${Q}.id`, "id must be a string", "id: \"hero\""); else if (seen.has(o.id)) E(`${Q}.id`, `duplicate id "${o.id}"`, "ids must be unique in a shot"); else seen.add(o.id); }
        for (const k of Object.keys(o)) if (!SCH.objectKeys.includes(k)) { const n = near(k, SCH.objectKeys); Wn(`${Q}.${k}`, `unknown object field "${k}" (ignored)`, n ? `did you mean "${n}"?` : `fields: ${SCH.objectKeys.join(", ")}`); }
        if (SCH.models[o.kind]) enumCheck(`${Q}.model`, o.model, SCH.models[o.kind], `${o.kind} model`);
        if (o.color != null) enumCheck(`${Q}.color`, o.color, Object.keys(SCH.colors), "color");
        (o.colors || []).forEach((c, k) => enumCheck(`${Q}.colors[${k}]`, c, Object.keys(SCH.colors), "color"));
        vecCheck(`${Q}.pos`, o.pos); vecCheck(`${Q}.move`, o.move); vecCheck(`${Q}.rot`, o.rot); vecCheck(`${Q}.spin`, o.spin);
        if (o.path != null) { if (!Array.isArray(o.path) || !o.path.length) E(`${Q}.path`, "path must be keyframes [[at, [x, y, z]], …]", "path: [[0, [0, 0, 0]], [\"end\", [0, 0, -60]]]"); else o.path.forEach((kf, k) => { if (!Array.isArray(kf) || kf.length !== 2 || !isVec(kf[1])) E(`${Q}.path[${k}]`, "each keyframe is [at, [x, y, z]]", "[\"@k:word\", [0, 2, -30]]"); else timeCheck(`${Q}.path[${k}][0]`, kf[0]); }); }
        ["scale", "roll", "open"].forEach((k) => o[k] != null && numCheck(`${Q}.${k}`, o[k]));
        SCH.timeKeys.forEach((k) => o[k] != null && timeCheck(`${Q}.${k}`, o[k]));
        if (o.grow && typeof o.grow === "object") timeCheck(`${Q}.grow.at`, o.grow.at);
        if (o.face != null && !["path", "camera"].includes(o.face) && !isVec(o.face)) E(`${Q}.face`, `face "${o.face}"`, "face: \"path\" | \"camera\" | [x, y, z]");
        if (["laser", "beam"].includes(o.kind)) { if (o.from == null) E(`${Q}.from`, `${o.kind} needs from`, "from: \"hero\" or [x, y, z]"); ref(`${Q}.from`, o.from); ref(`${Q}.to`, o.to); if (o.kind === "beam" && o.to == null) E(`${Q}.to`, "beam needs to", "to: \"probe\" or [x, y, z]"); }
        if (o.kind === "explosion") { if (o.target == null && o.pos == null) E(Q, "explosion needs target or pos", "{ kind: \"explosion\", target: \"raider1\", at: \"@k3:ระเบิด\" }"); ref(`${Q}.target`, o.target); }
        if (o.kind === "bars") { if (!Array.isArray(o.values) || !o.values.length || !o.values.every((v) => typeof v === "number")) E(`${Q}.values`, "bars need values: [numbers]", "values: [69, 3000], labels: [\"69 KB\", \"3 MB\"]"); if (o.labels && o.labels.length !== (o.values || []).length) Wn(`${Q}.labels`, "labels and values differ in length", "one label per bar"); }
        if (o.kind === "text3d" && !o.text) E(`${Q}.text`, "text3d needs text", "text: \"HELLO\"");
        if (o.font != null) enumCheck(`${Q}.font`, o.font, SCH.fonts, "font");
        if (o.kind === "rocks" && o.count > 120) Wn(`${Q}.count`, "count above 120 is capped", "count ≤ 120");
      });
      // events
      (sh.events || []).forEach((e, j) => {
        const Q = `${P}.events[${j}]`; if (!e || typeof e !== "object") { E(Q, "event must be { at, do, … }", "{ at: \"@k2:ยิง\", do: \"fire\", from: \"hero\", to: \"raider\" }"); return; }
        enumCheck(`${Q}.do`, e.do, Object.keys(SCH.events), "event"); if (e.do == null) E(`${Q}.do`, "missing do", `do: ${Object.keys(SCH.events).join(" | ")}`);
        timeCheck(`${Q}.at`, e.at); if (e.at == null) Wn(`${Q}.at`, "no at → fires at the shot start", "at: \"@key:word\"");
        if (["explode", "show", "hide"].includes(e.do)) { if (e.target == null && !(e.do === "explode" && e.pos)) E(`${Q}.target`, `${e.do} needs target`, "target: \"<object id>\""); ref(`${Q}.target`, e.target); vecCheck(`${Q}.pos`, e.pos); }
        if (e.do === "fire") { ref(`${Q}.from`, e.from); ref(`${Q}.to`, e.to); if (e.from == null) E(`${Q}.from`, "fire needs from", "from: \"hero\""); }
        if (e.color != null) enumCheck(`${Q}.color`, e.color, Object.keys(SCH.colors), "color");
      });
      // title
      if (sh.title != null) {
        const T = sh.title, Q = `${P}.title`;
        if (typeof T !== "object" || !T.text) E(Q, "title needs text", "title: { text: \"1 วันแสง\", sub: \"ONE LIGHT-DAY\", mode: \"ascii\" }");
        else {
          enumCheck(`${Q}.mode`, T.mode, Object.keys(SCH.titleModes), "title mode"); enumCheck(`${Q}.font`, T.font, SCH.fonts, "font"); enumCheck(`${Q}.color`, T.color, Object.keys(SCH.colors), "color"); enumCheck(`${Q}.reveal`, T.reveal, SCH.reveals, "reveal");
          timeCheck(`${Q}.at`, T.at); timeCheck(`${Q}.until`, T.until);
          const mode = T.mode || "ascii", lines = String(T.text).split("\n"), size = T.size || (mode === "ascii" ? CH * 11 : 120), y = T.y ?? 820, h = size * 1.18 * lines.length;
          if (y - h / 2 < 250 || y + h / 2 + (T.sub ? 90 : 0) > 1520) E(`${Q}.y`, `title spans y ${Math.round(y - h / 2)}–${Math.round(y + h / 2)} — outside the safe area 250–1520`, "move y toward 820 or use a smaller size / fewer lines");
          if (mode === "ascii" && THAI.test(T.text) && size < CH * 9.5) E(`${Q}.size`, `Thai in ASCII is unreadable below ~${Math.ceil(CH * 9.5)} px with cell ${L.cell || 12} (${(size / CH).toFixed(1)} rows)`, `size ≥ ${Math.ceil(CH * 10)}, fewer words, or mode: "crisp"`);
          if (mode === "ascii" && THAI.test(T.text) && [...plain(T.text).replace(/\s/g, "")].length > 12) Wn(`${Q}.text`, "long Thai text in ASCII gets small and hard to read", "≤ 10 Thai characters per line in ascii mode, or mode: \"crisp\"");
        }
      }
      // overlays
      (sh.ui || []).forEach((u, j) => {
        const Q = `${P}.ui[${j}]`; if (!u || typeof u !== "object") { E(Q, "ui item must be { ui, … }", "{ ui: \"stat\", value: 69, unit: \"KB\" }"); return; }
        enumCheck(`${Q}.ui`, u.ui, Object.keys(SCH.ui), "ui"); if (u.ui == null) E(`${Q}.ui`, "missing ui", `ui: ${Object.keys(SCH.ui).join(" | ")}`);
        timeCheck(`${Q}.at`, u.at); timeCheck(`${Q}.until`, u.until);
        if (u.ui === "label") ref(`${Q}.target`, u.target);
        if (u.kind != null) enumCheck(`${Q}.kind`, u.kind, Object.keys(SCH.colors), "kind");
        if (u.color != null) enumCheck(`${Q}.color`, u.color, Object.keys(SCH.colors), "color");
        if (u.y != null && (u.y < 250 || u.y > 1520)) E(`${Q}.y`, `y ${u.y} is outside the safe area 250–1520`, "keep text between y 250 and 1520");
        if (u.ui === "term") { const n = (u.lines || []).length, y = u.y ?? 380; if (!n) E(`${Q}.lines`, "term needs lines", "lines: [\"$ ping voyager1\", \"> 22.8 ชม.\"]"); if (y + 36 + n * 58 > 1520) E(`${Q}.lines`, `terminal ends at y ${y + 36 + n * 58} (below 1520)`, "fewer lines or a smaller y"); }
        if (u.ui === "stat" && u.value == null && u.to == null) E(Q, "stat needs value or to", "{ ui: \"stat\", from: 0, to: 69, unit: \"KB\", label: \"…\" }");
      });
    });
    return out;
  }

  // SCENE → the scene AX.build reads; per-line subtitle extras into CAPTIONS (captions.js keeps t/key/sfx/pause)
  function expand(S, shotIds, caps) {
    const lines = S.lines || {};
    (caps || []).forEach((c) => {
      const l = lines[c.key] || {};
      const br = [...String(c.text || "").matchAll(/\[([^\]]+)\]/g)].map((m) => m[1]);
      for (const f of ["cap", "en", "alert"]) if (l[f] != null) c[f] = l[f];
      const hi = [].concat(c.hi || [], l.hi || [], br); if (hi.length) c.hi = hi;
    });
    const { lines: _l, shots: _s, ...rest } = S;
    return { ...rest, shots: shotList(S, shotIds) };
  }
  const api = { validate, expand };
  if (typeof window !== "undefined") window.AXV = api;
  if (typeof module !== "undefined") module.exports = api;
})();
// genhaha:7522acb5ce63
