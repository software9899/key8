// fs-validate.js — field-story data checks IN THE PAGE (cloud/MCP: errors become a red card in preview_frame).
//   FSV.catalog()                        every valid name, read from the loaded kit (fs-lib/world/chars/props/ui + fs-kit CAMS)
//   FSV.validate(SCENE, caps, shotIds)   → [{ level: "error"|"warn", path, msg, fix }]
//   FSV.expand(SCENE, shotIds, caps)     → FS_SCENE for FS.build (shots object → array in section order) and merges SCENE.lines into caps
// MCP form: const SCENE = { light, env, seed, hud, outro, caption, lines: { <key>: { cap, en, hi, alert } }, shots: { <shotId>: { … } } }
// Local form (vids-gen-good scene.js) uses shots: [{ id, … }] and keeps cap/en/hi/alert in captions.js — both are accepted.
(function () {
  const K = window.FSK || {};
  function catalog() {
    const cams = Object.keys((window.FS && window.FS.CAMS) || {});
    return {
      lights: Object.keys(K.THEMES || {}), envs: Object.keys(K.ENVS || {}),
      fg: Object.fromEntries(Object.entries(K.ENVS || {}).map(([k, e]) => [k, Object.keys(e.fg || {})])),
      looks: Object.keys(K.LOOKS || {}), poses: Object.keys(K.POSES || {}), dogLooks: Object.keys(K.DOG_LOOKS || {}), dogStates: Object.keys(K.DOG_STATES || {}),
      props: Object.keys(K.PROPS || {}), ui: Object.keys(K.UI || {}), cams, transitions: ["cut", "fade", "black", "wipe"],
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

  function validate(S, caps, shotIds) {
    const C = catalog(), out = [], E = (p, msg, fix) => out.push({ level: "error", path: p, msg, fix }), Wn = (p, msg, fix) => out.push({ level: "warn", path: p, msg, fix });
    if (!S || typeof S !== "object") { E("SCENE", "no data", "const SCENE = { light: \"dawn\", env: \"soi\", shots: { <shotId>: { … } } };"); return out; }
    if (!S.shots || (Array.isArray(S.shots) ? !S.shots.length : !Object.keys(S.shots).length)) { E("shots", "no shots", "shots: { <shotId>: { actors: [], ui: [] }, … } — one entry per script shot"); return out; }
    const keys = new Map((caps || []).map((c) => [c.key, plain(c.text)]));
    const enumCheck = (p, v, list, what) => { if (v != null && !list.includes(v)) { const n = near(v, list); E(p, `unknown ${what} "${v}"`, `use one of: ${list.join(", ")}${n ? ` (did you mean "${n}"?)` : ""}`); } };
    const timeCheck = (p, v) => {
      if (typeof v !== "string" || v[0] !== "@") return;
      const m = v.slice(1).replace(/[+-]\d*\.?\d+$/, "").replace(/\.end$/, ""), [k, w] = m.split(":");
      if (!keys.has(k)) E(p, `no script line with key "${k}"`, `keys: ${[...keys.keys()].join(", ")}`);
      else if (w && !keys.get(k).includes(w)) E(p, `"${w}" is not in line ${k} ("${keys.get(k)}")`, "copy a word exactly as written in that line");
    };
    const TK = ["at", "until", "tickAt", "strikeAt", "wordAt"];
    const walk = (p, o) => { if (o == null) return; if (typeof o === "string") return timeCheck(p, o); if (Array.isArray(o)) return o.forEach((x, i) => walk(`${p}[${i}]`, x)); if (typeof o === "object") for (const [k, v] of Object.entries(o)) if (TK.includes(k) || typeof v === "object") walk(`${p}.${k}`, v); };
    enumCheck("light", S.light, C.lights, "light"); enumCheck("env", S.env, C.envs, "env");
    if (!Array.isArray(S.shots) && shotIds) {
      for (const id of Object.keys(S.shots)) if (!shotIds.includes(id)) E(`shots.${id}`, `no script shot "${id}"`, `shot ids: ${shotIds.join(", ")}`);
      for (const id of shotIds) if (!S.shots[id]) Wn(`shots.${id}`, "no data for this shot → plain backdrop", `add shots.${id}`);
    }
    if (S.lines) for (const [k, l] of Object.entries(S.lines)) {
      if (!keys.has(k)) { E(`lines.${k}`, `no script line with key "${k}"`, `keys: ${[...keys.keys()].join(", ")}`); continue; }
      if (l.cap) [].concat(l.cap).forEach((c, j) => { const spoken = Array.isArray(c) ? c[1] : c; if (typeof spoken === "string" && !keys.get(k).includes(spoken.split(/\s+/)[0])) Wn(`lines.${k}.cap[${j}]`, `phrase "${spoken}" not found in line ${k}`, "cap items are the spoken words in order; [\"shown\", \"as spoken\"] to show digits"); });
    }
    const items = (S.hud && S.hud.list && S.hud.list.items) || [];
    shotList(S, shotIds).forEach((sh) => {
      const P = Array.isArray(S.shots) ? `shots[${sh.id}]` : `shots.${sh.id}`, env = sh.env || S.env || "soi";
      enumCheck(`${P}.env`, sh.env, C.envs, "env"); enumCheck(`${P}.light`, sh.light, C.lights, "light");
      if (typeof sh.cam === "string") enumCheck(`${P}.cam`, sh.cam, C.cams, "cam");
      if (sh.out) enumCheck(`${P}.out`, sh.out, C.transitions, "transition");
      [].concat(sh.fg || []).forEach((f, j) => enumCheck(`${P}.fg[${j}]`, f, C.fg[env] || [], `fg for env ${env}`));
      (sh.actors || []).forEach((a, j) => {
        const Q = `${P}.actors[${j}]`, dog = a.kind === "dog";
        if (a.kind && !["person", "dog"].includes(a.kind)) E(`${Q}.kind`, `unknown kind "${a.kind}"`, "person | dog");
        if (typeof a.look === "string") enumCheck(`${Q}.look`, a.look, dog ? C.dogLooks : C.looks, dog ? "dog look" : "look");
        [a.pose, a.state, ...(a.poses || []).map((x) => x && x[1])].filter(Boolean).forEach((p) => enumCheck(`${Q}.pose`, p, dog ? C.dogStates : C.poses, dog ? "dog state" : "pose"));
        walk(Q, a);
      });
      (sh.props || []).forEach((p, j) => { enumCheck(`${P}.props[${j}].p`, p.p, C.props, "prop"); walk(`${P}.props[${j}]`, p); });
      (sh.ui || []).forEach((u, j) => { enumCheck(`${P}.ui[${j}].ui`, u.ui, C.ui, "ui"); walk(`${P}.ui[${j}]`, u); if (u.ui === "fact" && !u.src) Wn(`${P}.ui[${j}]`, "fact card without src", "every fact card names its source (src: \"WHO · …\")"); });
      if (sh.hud && typeof sh.hud === "object") walk(`${P}.hud`, sh.hud);
      if (sh.hud && sh.hud.tick != null) for (const [v] of Array.isArray(sh.hud.tick) ? sh.hud.tick : [[sh.hud.tick]]) if (!items[v - 1]) E(`${P}.hud.tick`, `tick ${v} but hud.list has ${items.length} items`, "add the item to hud.list.items");
    });
    return out;
  }

  // SCENE (MCP form) → FS_SCENE; merges per-line subtitle data into window.CAPTIONS (the platform only keeps t/key/sfx/pause)
  function expand(S, shotIds, caps) {
    const lines = S.lines || {};
    (caps || []).forEach((c) => {
      const l = lines[c.key] || {};
      const br = [...String(c.text || "").matchAll(/\[([^\]]+)\]/g)].map((m) => m[1]);
      for (const f of ["cap", "en", "alert"]) if (l[f] != null) c[f] = l[f];
      const hi = [].concat(l.hi || [], br); if (hi.length) c.hi = hi;
    });
    const { lines: _l, shots: _s, ...rest } = S;
    return { ...rest, outro: S.outro || {}, shots: shotList(S, shotIds) };
  }
  window.FSV = { catalog, validate, expand };
})();
// genhaha:35fbd1a5dda6
