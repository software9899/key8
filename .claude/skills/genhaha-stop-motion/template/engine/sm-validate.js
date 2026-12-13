// sm-validate.js — stop-motion data checks IN THE PAGE (cloud/MCP: errors become a red card in preview_frame) and in node (tools/stop-motion-sync.mjs).
//   SMV.catalog()                        every valid name, read from the loaded registries (sm-lib.js + sm-pieces.js)
//   SMV.validate(SCENE, caps, shotIds)   → [{ level: "error"|"warn", path, msg, fix }]
//   SMV.expand(SCENE, shotIds, caps)     → scene for SM.build (shots object → array in section order); merges SCENE.lines into caps
// MCP form: const SCENE = { set, light, seed, fps, caption, lines: { <key>: { cap, en, hi, alert } }, shots: { <shotId>: { set?, light?, cam?, out?, subs?, pieces: [ … ] } } }
// Local form (vids-gen-good scene.js: window.SM_SCENE) may use shots: [{ id, … }] and keep cap/en/hi in captions.js — both are accepted.
(function () {
  const K = window.SMK || {};
  const COMMON = { p: "piece name", id: "stable id (same id = same hand jitter)", x: "centre x", y: "centre y", rot: "degrees", s: "scale", alpha: "0…1", z: "layer order", at: "appears", until: "leaves",
    in: "entry move", out: "exit move", inDur: "entry seconds", outDur: "exit seconds", flipAt: "turns the card over (back / backCol)", jit: "hand-jitter multiplier", hop: "px it hops while moving", lift: "shadow distance (height above the table)" };
  const TEXT_Y = { min: 250, max: 1520 };
  function catalog() {
    const P = K.PIECES || {};
    return {
      sets: Object.fromEntries(Object.entries(K.SETS || {}).map(([k, v]) => [k, v.label])), lights: Object.keys(K.LIGHTS || {}),
      pieces: Object.fromEntries(Object.entries(P).map(([k, v]) => [k, { group: v.group, desc: v.desc, params: v.params }])),
      common: COMMON, moves_in: Object.keys(K.MOVES_IN || {}), moves_out: Object.keys(K.MOVES_OUT || {}), cams: Object.keys(K.CAMS || {}), transitions: Object.keys(K.TRANSITIONS || {}), captions: Object.keys(K.CAPTION_STYLES || {}),
      timeSpec: "number = s from shot start | \"@key\" | \"@key:word\" | \"@key.end\" | \"end-0.4\" | \"40%\" | + \"+0.3\"",
    };
  }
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
  const isKeys = (v) => Array.isArray(v) && v.length > 0 && v.every((k) => Array.isArray(k) && k.length >= 2 && (typeof k[0] === "number" || typeof k[0] === "string"));

  function validate(S, caps, shotIds) {
    const C = catalog(), out = [], E = (p, msg, fix) => out.push({ level: "error", path: p, msg, fix }), Wn = (p, msg, fix) => out.push({ level: "warn", path: p, msg, fix });
    if (!S || typeof S !== "object") { E("SCENE", "no data", "const SCENE = { set: \"desk\", shots: { <shotId>: { pieces: [ … ] } } };"); return out; }
    if (!S.shots || (Array.isArray(S.shots) ? !S.shots.length : !Object.keys(S.shots).length)) { E("shots", "no shots", "shots: { <shotId>: { pieces: [{ p: \"tag\", text: \"…\", x: 540, y: 600 }] }, … } — one entry per script shot"); return out; }
    const keys = new Map((caps || []).map((c) => [c.key, plain(c.text)]));
    const PN = Object.keys(C.pieces), SN = Object.keys(C.sets);
    const enumCheck = (p, v, list, what) => { if (v != null && !list.includes(v)) { const n = near(v, list); E(p, `unknown ${what} "${v}"`, `use one of: ${list.join(", ")}${n ? ` (did you mean "${n}"?)` : ""}`); return false; } return true; };
    const timeCheck = (p, v) => {
      if (typeof v === "number" || v == null) return;
      if (typeof v !== "string") { E(p, `a time must be a number or a string, got ${JSON.stringify(v).slice(0, 40)}`, "1.2 · \"@key\" · \"@key:word\" · \"end-0.4\" · \"40%\""); return; }
      if (v[0] !== "@") { if (!/^(end|start|\d*\.?\d+%?)([+-]\d*\.?\d+)?$/.test(v.trim())) E(p, `bad time "${v}"`, C.timeSpec); return; }
      const m = v.slice(1).replace(/[+-]\d*\.?\d+$/, "").replace(/\.end$/, ""), [k, w] = m.split(":");
      if (!keys.has(k)) E(p, `no script line with key "${k}"`, `keys: ${[...keys.keys()].join(", ")}`);
      else if (w && !keys.get(k).includes(w)) E(p, `"${w}" is not in line ${k} ("${keys.get(k)}")`, "copy a word exactly as written in that line");
    };
    const noFn = (p, o, d = 0) => { if (d > 8 || o == null) return; if (typeof o === "function") return E(p, "functions are not allowed", "write plain data: numbers, strings, arrays, objects"); if (Array.isArray(o)) o.forEach((x, i) => noFn(`${p}[${i}]`, x, d + 1)); else if (typeof o === "object") for (const [k, v] of Object.entries(o)) noFn(`${p}.${k}`, v, d + 1); };
    noFn("SCENE", S);
    if (S.set != null) enumCheck("set", S.set, SN, "set");
    if (S.light != null) enumCheck("light", S.light, C.lights, "light");
    if (S.caption && S.caption.style != null) enumCheck("caption.style", S.caption.style, C.captions, "caption style");
    if (S.fps != null && !(S.fps >= 6 && S.fps <= 15)) Wn("fps", `fps ${S.fps} is outside 6…15 (poses per second)`, "12 = classic \"on twos\"; 8 = choppier, 15 = smoother");
    if (!Array.isArray(S.shots) && shotIds) {
      for (const id of Object.keys(S.shots)) if (!shotIds.includes(id)) E(`shots.${id}`, `no script shot "${id}"`, `shot ids: ${shotIds.join(", ")}`);
      for (const id of shotIds) if (!S.shots[id]) Wn(`shots.${id}`, "no data for this shot → empty set", `add shots.${id}`);
    }
    if (S.lines) for (const [k, l] of Object.entries(S.lines)) {
      if (!keys.has(k)) { E(`lines.${k}`, `no script line with key "${k}"`, `keys: ${[...keys.keys()].join(", ")}`); continue; }
      if (l && l.cap) [].concat(l.cap).forEach((c, j) => { const spoken = Array.isArray(c) ? c[1] : c; if (typeof spoken === "string" && !keys.get(k).includes(spoken.split(/\s+/)[0])) Wn(`lines.${k}.cap[${j}]`, `phrase "${spoken}" not found in line ${k}`, "cap items are the spoken words in order; [\"shown\", \"as spoken\"] to show digits"); });
    }
    shotList(S, shotIds).forEach((sh) => {
      const P = Array.isArray(S.shots) ? `shots[${sh.id}]` : `shots.${sh.id}`;
      if (sh.set != null) enumCheck(`${P}.set`, sh.set, SN, "set");
      if (sh.light != null) enumCheck(`${P}.light`, sh.light, C.lights, "light");
      if (typeof sh.cam === "string") enumCheck(`${P}.cam`, sh.cam, C.cams, "cam"); else if (sh.cam && typeof sh.cam === "object") { timeCheck(`${P}.cam.at`, sh.cam.at); }
      if (sh.out != null) enumCheck(`${P}.out`, sh.out, C.transitions, "transition");
      for (const k of Object.keys(sh)) if (!["id", "set", "light", "cam", "out", "subs", "pieces", "dur", "note"].includes(k)) Wn(`${P}.${k}`, `unknown shot field "${k}"`, "shot fields: set, light, cam, out, subs, pieces");
      if (sh.pieces != null && !Array.isArray(sh.pieces)) { E(`${P}.pieces`, "pieces must be an array", "pieces: [{ p: \"tag\", text: \"…\", x: 540, y: 600 }, …]"); return; }
      if (!sh.pieces || !sh.pieces.length) Wn(`${P}.pieces`, "no pieces → only the empty set is shown", "add pieces that act out the line");
      (sh.pieces || []).forEach((pc, j) => {
        const Q = `${P}.pieces[${j}]`;
        if (!pc || typeof pc !== "object" || Array.isArray(pc)) { E(Q, "each piece is an object", "{ p: \"circle\", x: 540, y: 700 }"); return; }
        if (!enumCheck(`${Q}.p`, pc.p, PN, "piece")) return;
        const pre = C.pieces[pc.p];
        if (pc.in != null) enumCheck(`${Q}.in`, pc.in, C.moves_in, "entry move"); if (pc.out != null) enumCheck(`${Q}.out`, pc.out, C.moves_out, "exit move");
        if (pc.p === "many" && pc.of != null) enumCheck(`${Q}.of`, pc.of, PN.filter((n) => n !== "many"), "piece for many.of");
        for (const k of ["at", "until", "flipAt"]) timeCheck(`${Q}.${k}`, pc[k]);
        for (const [k, v] of Object.entries(pc)) {
          if (!(k in COMMON) && !(k in pre.params) && !(pc.p === "many" && pc.of && C.pieces[pc.of] && k in C.pieces[pc.of].params)) { const n = near(k, [...Object.keys(COMMON), ...Object.keys(pre.params)]); Wn(`${Q}.${k}`, `"${pc.p}" has no parameter "${k}" (ignored)`, `${pc.p} takes: ${Object.keys(pre.params).join(", ")}${n ? ` (did you mean "${n}"?)` : ""}`); }
          if (isKeys(v) && k !== "pts") v.forEach((kk, i) => timeCheck(`${Q}.${k}[${i}][0]`, kk[0]));
          else if (Array.isArray(v) && v.length && Array.isArray(v[0]) && k !== "pts" && k !== "rows") E(`${Q}.${k}`, "keyframes must be [[time, value], …]", "e.g. x: [[0, 200], [\"@k1:word\", 540]]");
        }
        if ((pc.flipAt != null) && pc.back == null && pre.params && "back" in pre.params) Wn(`${Q}.flipAt`, "flipAt without back → the back shows the same text", "add back: \"…\"");
        if (pre.params && "text" in pre.params && typeof pc.y === "number" && (pc.y < TEXT_Y.min || pc.y > TEXT_Y.max)) Wn(`${Q}.y`, `text piece at y ${pc.y} is outside the phone safe area (${TEXT_Y.min}–${TEXT_Y.max})`, "keep words in y 250–1320 (subtitles sit at 1350–1490)");
        if (pc.p === "fibre" && !Array.isArray(pc.to)) Wn(`${Q}.to`, "fibre needs to: [x, y]", "to: [790, 830]");
      });
    });
    return out;
  }

  // SCENE (MCP form) → scene for SM.build; merges per-line subtitle data into window.CAPTIONS (the platform only keeps t/key/sfx/pause)
  function expand(S, shotIds, caps) {
    const lines = S.lines || {};
    (caps || []).forEach((c) => {
      const l = lines[c.key] || {};
      const br = [...String(c.text || "").matchAll(/\[([^\]]+)\]/g)].map((m) => m[1]);
      for (const f of ["cap", "en", "alert"]) if (l[f] != null) c[f] = l[f];
      const hi = [].concat(c.hi || [], l.hi || [], br); if (hi.length) c.hi = [...new Set(hi)];
    });
    const { lines: _l, shots: _s, ...rest } = S;
    return { ...rest, shots: shotList(S, shotIds) };
  }
  window.SMV = { catalog, validate, expand };
})();
// genhaha:46f49f85f614
