// validate.js — checks the SCENE data an AI wrote and returns plain-language problems (never throws): bad name → "did you mean" + the valid names.
// The page shows them on screen (preview_frame / render) instead of a blank frame. Classic script: window.SPV.validate(SCENE, ctx) with ctx = { keys, texts, shotIds }.
(function () {
  const A = window.SP_ART, WHO = Object.keys(A.PUPPETS), SCN = Object.keys(A.SCENERY), POSE = Object.keys(window.SP.POSES).filter((p) => p !== "still"), FX = ["dust", "stars", "bang", "rope"];
  const FXK = { dust: ["x", "t0", "t1", "dur"], stars: ["at", "dx", "dy", "oy", "t0", "t1", "dur"], bang: ["at", "dx", "dy", "t0", "t1", "dur"], rope: ["x", "x2", "y", "t0", "t1", "dur"] };
  const SHOT_KEYS = ["layers", "cast", "fx", "cam", "shake", "zoom"], ACTOR_KEYS = ["id", "who", "scale", "face", "x", "y", "rot", "sc", "anim"], LAYER_KEYS = ["par", "base", "op", "period", "items"];
  const LIM = { shots: 60, layers: 10, items: 24, cast: 8, fx: 16, keys: 40 };
  const num = (v) => typeof v === "number" && Number.isFinite(v), isObj = (v) => v && typeof v === "object" && !Array.isArray(v);
  const lev = (a, b) => { const m = [...Array(b.length + 1).keys()]; for (let i = 1; i <= a.length; i++) { let p = m[0]; m[0] = i; for (let j = 1; j <= b.length; j++) { const t = m[j]; m[j] = Math.min(m[j] + 1, m[j - 1] + 1, p + (a[i - 1] === b[j - 1] ? 0 : 1)); p = t; } } return m[b.length]; };
  const near = (v, list) => { const s = String(v); const b = list.map((x) => [lev(s, x), x]).sort((x, y) => x[0] - y[0])[0]; return b && b[0] <= Math.max(2, s.length / 2) ? ` Did you mean "${b[1]}"?` : ""; };
  function validate(SC, ctx) {
    const out = [], P = (m) => out.length < 40 && out.push(m);
    const bad = (path, v, list, what) => P(`${path}: ${what} ${JSON.stringify(v)} is not valid.${near(v, list)} Valid: ${list.join(", ")}`);
    const keysOnly = (path, o, ok) => { for (const k of Object.keys(o)) if (!ok.includes(k)) P(`${path}.${k}: unknown key.${near(k, ok)} Valid: ${ok.join(", ")}`); };
    if (!isObj(SC)) return ["SCENE must be an object { shots: { <shotId>: {…} }, end?: \"จบ\" }"];
    keysOnly("SCENE", SC, ["shots", "end"]);
    if (SC.end != null && (typeof SC.end !== "string" || [...SC.end].length > 12)) P("SCENE.end must be a string of at most 12 characters (shown big at the close, default \"จบ\")");
    if (!isObj(SC.shots)) return out.concat("SCENE.shots must be an object keyed by the shot ids of set_script: { " + ctx.shotIds.join(": {…}, ") + ": {…} }");
    for (const id of ctx.shotIds) if (!SC.shots[id]) P(`SCENE.shots.${id} is missing (every shot of the script needs an entry; use {} for an empty screen)`);
    for (const id of Object.keys(SC.shots)) if (!ctx.shotIds.includes(id)) P(`SCENE.shots.${id}: not a shot id of the script.${near(id, ctx.shotIds)} Script shots: ${ctx.shotIds.join(", ")}`);
    // time spec: number | "end" | "start" | "@key" | "@key.end" | "@key:word", each with an optional +/-seconds
    const time = (path, v) => {
      if (num(v)) return;
      if (typeof v !== "string") return P(`${path}: a time is a number of seconds or a string like "@a1", "@a1:word", "@a1.end", "end-0.5" (got ${JSON.stringify(v)})`);
      const m = v.match(/^(.*?)([+-]\d*\.?\d+)?$/), base = v[0] === "-" || v[0] === "+" ? v : m[1];
      if (base === "end" || base === "start") return;
      if (base[0] !== "@") return P(`${path}: time ${JSON.stringify(v)} must be a number, "end", "start" or start with @ (a line key)`);
      const body = base.slice(1);
      if (body.endsWith(".end")) { if (!ctx.keys.includes(body.slice(0, -4))) P(`${path}: no line with key "${body.slice(0, -4)}".${near(body.slice(0, -4), ctx.keys)} Keys: ${ctx.keys.join(", ")}`); return; }
      const [key, word] = body.split(":");
      if (!ctx.keys.includes(key)) return P(`${path}: no line with key "${key}".${near(key, ctx.keys)} Keys: ${ctx.keys.join(", ")}`);
      if (word && !String(ctx.texts[key] || "").replace(/[\[\]]/g, "").includes(word)) P(`${path}: the word "${word}" is not in line ${key} ("${ctx.texts[key]}") — copy a word exactly as written there`);
    };
    // track: number | { from, vel } | [[t, value, "io"|"in"|"out"|"lin"?], …]
    const track = (path, v, anim) => {
      if (v == null || num(v)) return;
      if (isObj(v)) { if (!num(v.from) || !num(v.vel)) P(`${path}: a moving track is { from: px, vel: px per second }`); return; }
      if (!Array.isArray(v) || !v.length) return P(`${path}: must be a number, { from, vel } or a list of keys [[t, value, ease?], …]`);
      if (v.length > LIM.keys) P(`${path}: more than ${LIM.keys} keys`);
      v.forEach((k, i) => {
        if (!Array.isArray(k) || k.length < 2) return P(`${path}[${i}]: a key is [t, value, ease?]`);
        time(`${path}[${i}][0]`, k[0]);
        if (anim) { if (!POSE.includes(k[1])) bad(`${path}[${i}][1]`, k[1], POSE, "pose"); if (k[2] != null && !num(k[2])) P(`${path}[${i}][2]: pose rate must be a number (steps per second, e.g. 1.6)`); }
        else { if (!num(k[1])) P(`${path}[${i}][1]: value must be a number`); if (k[2] != null && !["io", "in", "out", "lin"].includes(k[2])) bad(`${path}[${i}][2]`, k[2], ["io", "in", "out", "lin"], "ease"); }
      });
    };
    ctx.shotIds.slice(0, LIM.shots).forEach((id) => {
      const sh = SC.shots[id]; if (!sh) return; const p = `SCENE.shots.${id}`;
      if (!isObj(sh)) return P(`${p} must be an object`);
      keysOnly(p, sh, SHOT_KEYS);
      if (sh.zoom != null && sh.zoom !== false && !(Array.isArray(sh.zoom) && sh.zoom.length === 2 && sh.zoom.every((z) => num(z) && z >= 0.9 && z <= 1.5))) P(`${p}.zoom: false (no push-in) or [from, to] between 0.9 and 1.5, e.g. [1, 1.12]`);
      const PRE = Object.keys(window.SP.PRESETS);
      if (typeof sh.layers === "string") { if (!PRE.includes(sh.layers)) bad(`${p}.layers`, sh.layers, PRE, "backdrop preset"); }
      else if (!Array.isArray(sh.layers || [])) P(`${p}.layers must be a backdrop preset name (${PRE.join(", ")}) or a list of layers`);
      else if ((sh.layers || []).length > LIM.layers) P(`${p}.layers: max ${LIM.layers}`);
      (Array.isArray(sh.layers) ? sh.layers : []).forEach((L, li) => {
        const lp = `${p}.layers[${li}]`; if (!isObj(L)) return P(`${lp} must be an object { par, base, op, items }`);
        keysOnly(lp, L, LAYER_KEYS);
        for (const k of ["par", "base", "op", "period"]) if (L[k] != null && !num(L[k])) P(`${lp}.${k} must be a number`);
        if (num(L.par) && (L.par < 0 || L.par > 1)) P(`${lp}.par must be 0..1 (0 = does not move with the camera, 1 = moves with it)`);
        if (num(L.op) && (L.op < 0 || L.op > 1)) P(`${lp}.op must be 0..1`);
        if (!Array.isArray(L.items) || !L.items.length) return P(`${lp}.items must be a list of [type, x, arg?, dy?]`);
        if (L.items.length > LIM.items) P(`${lp}.items: max ${LIM.items}`);
        L.items.forEach((it, ii) => {
          const ip = `${lp}.items[${ii}]`;
          if (!Array.isArray(it) || it.length < 2) return P(`${ip} must be [type, x, arg?, dy?], e.g. ["palm", 120, 600]`);
          if (!SCN.includes(it[0])) bad(`${ip}[0]`, it[0], SCN, "scenery");
          if (!num(it[1])) P(`${ip}[1] (x) must be a number`);
          const a = [].concat(it[2] == null ? [] : it[2]); if (a.some((v) => !num(v))) P(`${ip}[2] (size) must be a number or [number, number]`);
          if (it[3] != null && !num(it[3])) P(`${ip}[3] (dy) must be a number`);
        });
      });
      const ids = new Set();
      (Array.isArray(sh.cast) ? sh.cast : sh.cast == null ? [] : (P(`${p}.cast must be a list`), [])).forEach((c, ci) => {
        const cp = `${p}.cast[${ci}]`; if (!isObj(c)) return P(`${cp} must be an object`);
        keysOnly(cp, c, ACTOR_KEYS);
        if (typeof c.id !== "string" || !c.id) P(`${cp}.id (a name for this puppet in the shot) is required`); else if (ids.has(c.id)) P(`${cp}.id "${c.id}" is used twice in this shot`); else ids.add(c.id);
        if (!WHO.includes(c.who)) bad(`${cp}.who`, c.who, WHO, "puppet");
        if (c.scale != null && !(num(c.scale) && c.scale >= 0.3 && c.scale <= 3)) P(`${cp}.scale must be a number 0.3–3`);
        if (c.face != null && !(c.face === 1 || c.face === -1 || Array.isArray(c.face))) P(`${cp}.face must be 1 (looks right), -1 (looks left) or a track`);
        for (const k of ["x", "y", "rot", "sc", "face"]) if (c[k] != null) track(`${cp}.${k}`, c[k]);
        if (typeof c.anim === "string") { if (!POSE.includes(c.anim)) bad(`${cp}.anim`, c.anim, POSE, "pose"); } else if (c.anim != null) track(`${cp}.anim`, c.anim, true);
      });
      if (sh.cast && sh.cast.length > LIM.cast) P(`${p}.cast: max ${LIM.cast} puppets`);
      if (sh.cam != null) {
        if (isObj(sh.cam)) { if (sh.cam.follow != null) { if (!ids.has(sh.cam.follow)) P(`${p}.cam.follow "${sh.cam.follow}" is not a cast id of this shot (${[...ids].join(", ") || "none"})`); if (sh.cam.off != null && !num(sh.cam.off)) P(`${p}.cam.off must be a number`); } else P(`${p}.cam: { follow: "<cast id>", off: -380 } or a track of the camera x`); }
        else track(`${p}.cam`, sh.cam);
      }
      if (sh.shake != null) { if (!Array.isArray(sh.shake)) P(`${p}.shake must be a list [[t0, t1, amplitude], …]`); else sh.shake.forEach((w, i) => { if (!Array.isArray(w) || w.length !== 3) return P(`${p}.shake[${i}] must be [t0, t1, amplitude]`); time(`${p}.shake[${i}][0]`, w[0]); time(`${p}.shake[${i}][1]`, w[1]); if (!num(w[2]) || w[2] > 30) P(`${p}.shake[${i}][2] amplitude must be a number up to 30`); }); }
      (Array.isArray(sh.fx) ? sh.fx : sh.fx == null ? [] : (P(`${p}.fx must be a list`), [])).forEach((f, fi) => {
        const fp = `${p}.fx[${fi}]`; if (!isObj(f)) return P(`${fp} must be an object`);
        if (!FX.includes(f.k)) return bad(`${fp}.k`, f.k, FX, "effect");
        keysOnly(fp, f, ["k", ...FXK[f.k]]);
        for (const k of ["t0", "t1", "dur"]) if (f[k] != null) time(`${fp}.${k}`, f[k]);
        if (f.at != null && !ids.has(f.at)) P(`${fp}.at "${f.at}" is not a cast id of this shot (${[...ids].join(", ") || "none"})`);
        if ((f.k === "stars" || f.k === "bang") && f.at == null) P(`${fp}.at (a cast id) is required for ${f.k}`);
        if (f.k === "rope" && (!num(f.x) || !num(f.x2))) P(`${fp}: rope needs x and x2 (the two posts)`);
        if (f.k === "dust" && !num(f.x)) P(`${fp}: dust needs x`);
      });
      if (sh.fx && sh.fx.length > LIM.fx) P(`${p}.fx: max ${LIM.fx}`);
    });
    return out;
  }
  window.SPV = { validate };
})();
// genhaha:e7c3f6f7c9d4
