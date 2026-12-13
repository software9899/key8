// ts-validate.js — checks the SCENE data an AI wrote (twist-story) and returns a list of plain-language problems (never throws).
// Every message names the bad value, the path to it, a "did you mean" guess and the valid names, so the model fixes the data in one step.
// The page shows the problems as a red card (preview_frame / render) instead of a blank frame. Classic script: window.TSV.validate(SCENE, ctx); window.TSV.expand(SCENE, shotIds) turns the keyed shots into the kit's array.
// ctx = { keys, texts, shotIds } — caption keys / their text and the shot ids of the page. Names of sets, props, casts, faces, poses come from the loaded pack and rig, so a new pack needs no change here.
(function () {
  const MOODS = ["none", "day-warm", "evening", "night-cold", "horror-dim", "cctv"], ENTER = ["cut", "wipe", "flash", "pop", "black"], ANIM = ["pop", "cut", "drop", "slide"];
  const LIGHTS = ["cone", "slab", "spot", "glow", "crack"], PHONE = ["alert", "chat", "ledger", "cams"], CARD = ["plaque", "plate", "note"];
  const EMOTES = ["!", "?", "sweat", "anger", "heart", "stars", "note", "sparkle", "zzz", "dots"];
  const EVENTS = ["pose", "face", "walk", "move", "hop", "shake", "tilt", "spin", "flip", "scale", "show", "hide", "hold", "drop", "emote", "text", "bubble", "lines", "wiggle", "bounce", "pmove", "pspin", "swap", "wheels", "cam", "shake-cam", "flash", "tint",
    "light", "flicker", "reveal", "mood", "vig", "pushin", "jump", "blackout", "chip", "pill", "ring", "card", "phone", "cctv", "wave", "end", "tv"];
  const NEEDS_WHO = ["pose", "face", "walk", "move", "hop", "tilt", "spin", "flip", "scale", "hold", "drop", "emote", "text", "bubble"];
  const NEEDS_LIGHT = ["light", "flicker", "reveal"];
  const LIMITS = { shots: 14, actors: 6, props: 16, lights: 8, events: 40, text: 140 };
  const SHOT_KEYS = ["set", "mood", "cam", "drift", "vig", "enter", "actors", "props", "lights", "events"];

  const dist = (a, b) => { const m = Array.from({ length: a.length + 1 }, (_, i) => [i]); for (let j = 1; j <= b.length; j++) m[0][j] = j; for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) m[i][j] = Math.min(m[i - 1][j] + 1, m[i][j - 1] + 1, m[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); return m[a.length][b.length]; };
  const near = (v, list) => { const c = list.map((x) => [x, dist(String(v).toLowerCase(), String(x).toLowerCase())]).sort((p, q) => p[1] - q[1])[0]; return c && c[1] <= Math.max(2, Math.ceil(String(v).length / 3)) ? String(c[0]) : null; };
  const guess = (v, list) => { const g = near(v, list); return `${g ? ` Did you mean "${g}"?` : ""} Valid: ${list.join(", ")}.`; };
  const isNum = (v) => typeof v === "number" && isFinite(v);
  const isObj = (v) => v && typeof v === "object" && !Array.isArray(v);

  function validate(S, ctx) {
    const out = [], push = (m) => { if (out.length < 40) out.push(m); };
    const keys = new Set(ctx.keys || []), texts = ctx.texts || {}, shotIds = ctx.shotIds || [];
    if (!isObj(S)) return ['SCENE must be an object: const SCENE = { pack: "thai-house-night", cast: { girl: { rig: "girl" } }, shots: { <shotId>: { set: "bedroom", mood: "night-cold", actors: [], events: [] } } };'];
    const PACKS = window.TS_PACKS || {}, RIG = window.TS_RIG || {};
    const pack = PACKS[S.pack];
    if (!pack) { push(`SCENE.pack "${S.pack}" is not a pack.${guess(S.pack ?? "", Object.keys(PACKS))}`); return out; }
    const SETS = Object.keys(pack.sets), PROPS = Object.keys(pack.props), HELD = Object.keys(pack.held), CASTS = Object.keys(pack.cast);
    const FACES = Object.keys(RIG.FACES || {}), POSES = Object.keys(RIG.POSES || {}), GAITS = Object.keys(RIG.GAITS || {});
    const cast = S.cast || {};
    if (!isObj(cast)) push("SCENE.cast must be an object: { girl: { rig: \"girl\" } } (id → { rig, top?, bottom?, hair?, … })");
    else for (const [id, c] of Object.entries(cast)) { const rig = isObj(c) ? (c.rig ?? id) : null; if (!rig || !CASTS.includes(rig)) push(`SCENE.cast.${id}.rig "${rig}" is not in the pack.${guess(rig ?? "", CASTS)}`); }
    const castIds = new Set(Object.keys(isObj(cast) ? cast : {}));
    for (const k of Object.keys(S)) if (!["pack", "cast", "shots", "endBlack", "fadeOut"].includes(k)) push(`SCENE.${k} is not a field.${guess(k, ["pack", "cast", "shots", "endBlack", "fadeOut"])}`);
    const shots = S.shots;
    if (!isObj(shots)) { push("SCENE.shots must be an object keyed by shot id: shots: { hook: { set, mood, actors, events }, … }"); return out; }
    for (const id of Object.keys(shots)) if (!shotIds.includes(id)) push(`shots.${id} has no <section data-shot="${id}">.${guess(id, shotIds)}`);
    for (const id of shotIds) if (!shots[id]) push(`shot "${id}" is in the script but has no entry in SCENE.shots — add shots.${id} = { set, mood, … }`);
    if (shotIds.length > LIMITS.shots) push(`${shotIds.length} shots (max ${LIMITS.shots})`);

    const timeOk = (v, where) => {
      if (typeof v === "number") { if (!isFinite(v) || v < 0 || v > 60) push(`${where}: time ${v} must be seconds from the shot start (0–60)`); return; }
      if (typeof v !== "string") return push(`${where}: time must be a number of seconds or a string like "@a1", "@a1:word", "@a1.end", "end-1.2"`);
      let s = v; const m = s.match(/([+-]\d*\.?\d+)$/); if (m && s[0] !== "-" && s[0] !== "+") s = s.slice(0, -m[1].length);
      if (s === "end" || s === "start") return;
      if (s[0] !== "@") return push(`${where}: time "${v}" is not valid. Use seconds (0.4), "@key", "@key:word", "@key.end", "end" or a +/-offset like "end-1.2".`);
      s = s.slice(1);
      const end = s.endsWith(".end"); if (end) s = s.slice(0, -4);
      const [key, word] = s.split(":");
      if (!keys.has(key)) return push(`${where}: time "${v}" names caption key "${key}" which is not in set_script.${guess(key, [...keys])}`);
      if (word && !String(texts[key] || "").replace(/[\[\]]/g, "").includes(word)) push(`${where}: word "${word}" does not occur in the line "${texts[key]}" (key ${key}) — copy a word exactly as written in that line`);
    };

    for (const [id, sh] of Object.entries(shots)) {
      const P = `shots.${id}`;
      if (!isObj(sh)) { push(`${P} must be an object`); continue; }
      for (const k of Object.keys(sh)) if (!SHOT_KEYS.includes(k)) push(`${P}.${k} is not a field.${guess(k, SHOT_KEYS)}`);
      if (!SETS.includes(sh.set)) push(`${P}.set "${sh.set}" is not a set.${guess(sh.set ?? "", SETS)}`);
      if (sh.mood != null && !(isObj(sh.mood) || MOODS.includes(sh.mood))) push(`${P}.mood "${sh.mood}".${guess(sh.mood, MOODS)} (or an object { dark:[colour,alpha], tint:[colour,alpha], vig:[alpha,colour,radius] })`);
      if (sh.enter != null && !ENTER.includes(sh.enter)) push(`${P}.enter "${sh.enter}".${guess(sh.enter, ENTER)}`);
      for (const c of ["cam", "drift"]) if (sh[c] != null) { if (!isObj(sh[c])) push(`${P}.${c} must be { x, y, z } numbers`); else for (const [k, v] of Object.entries(sh[c])) if (!["x", "y", "z"].includes(k) || !isNum(v)) push(`${P}.${c}.${k} must be a number and the keys are x, y, z`); }
      if (sh.vig != null && !isObj(sh.vig)) push(`${P}.vig must be { cx, cy, r, a, hole }`);
      const actors = sh.actors || [], props = sh.props || [], lights = sh.lights || [], events = sh.events || [];
      if (!Array.isArray(actors) || !Array.isArray(props) || !Array.isArray(lights) || !Array.isArray(events)) { push(`${P}: actors, props, lights and events must be arrays`); continue; }
      if (actors.length > LIMITS.actors) push(`${P}: ${actors.length} actors (max ${LIMITS.actors})`);
      if (props.length > LIMITS.props) push(`${P}: ${props.length} props (max ${LIMITS.props})`);
      if (lights.length > LIMITS.lights) push(`${P}: ${lights.length} lights (max ${LIMITS.lights})`);
      if (events.length > LIMITS.events) push(`${P}: ${events.length} events (max ${LIMITS.events})`);
      const actorIds = new Set(actors.map((a) => a && a.id)), propIds = new Set(props.map((p) => p && p.id).filter(Boolean)), lightIds = new Set(lights.map((l) => l && l.id));
      actors.forEach((a, i) => {
        const A = `${P}.actors[${i}]`;
        if (!isObj(a) || !a.id) return push(`${A} needs an id`);
        if (!castIds.has(a.cast) && !CASTS.includes(a.cast)) push(`${A}.cast "${a.cast}" is not declared.${guess(a.cast ?? "", [...castIds, ...CASTS])}`);
        if (a.pose != null && !POSES.includes(a.pose)) push(`${A}.pose "${a.pose}".${guess(a.pose, POSES)}`);
        if (a.face != null && !FACES.includes(a.face)) push(`${A}.face "${a.face}".${guess(a.face, FACES)}`);
        if (a.anim != null && !ANIM.includes(a.anim)) push(`${A}.anim "${a.anim}".${guess(a.anim, ANIM)}`);
        for (const k of ["x", "y", "s"]) if (a[k] != null && !isNum(a[k])) push(`${A}.${k} must be a number`);
        if (a.t != null) timeOk(a.t, `${A}.t`);
        for (const k of a.says || []) if (!keys.has(k)) push(`${A}.says "${k}" is not a caption key.${guess(k, [...keys])}`);
      });
      props.forEach((p, i) => {
        const A = `${P}.props[${i}]`;
        if (!isObj(p) || !PROPS.includes(p.type)) push(`${A}.type "${p && p.type}" is not a prop.${guess((p && p.type) ?? "", PROPS)}`);
        else { for (const k of ["x", "y", "s", "rot"]) if (p[k] != null && !isNum(p[k])) push(`${A}.${k} must be a number`); if (p.t != null) timeOk(p.t, `${A}.t`); }
      });
      lights.forEach((l, i) => {
        const A = `${P}.lights[${i}]`;
        if (!isObj(l) || !l.id) return push(`${A} needs an id (events refer to it)`);
        if (!LIGHTS.includes(l.type)) push(`${A}.type "${l.type}".${guess(l.type ?? "", LIGHTS)}`);
        if (l.a != null && !(isNum(l.a) && l.a >= 0 && l.a <= 1)) push(`${A}.a must be 0–1`);
      });
      events.forEach((e, i) => {
        const A = `${P}.events[${i}]`;
        if (!isObj(e)) return push(`${A} must be an object { at, do, … }`);
        if (!EVENTS.includes(e.do)) return push(`${A}.do "${e.do}" is not an event.${guess(e.do ?? "", EVENTS)}`);
        if (e.at == null) push(`${A} (${e.do}) needs "at" (seconds from the shot start, "@key", "@key:word", "end-1")`); else timeOk(e.at, `${A}.at`);
        if (e.until != null) timeOk(e.until, `${A}.until`);
        const who = e.who ?? e.on;
        if (NEEDS_WHO.includes(e.do) && !actorIds.has(e.who) && !propIds.has(e.who)) push(`${A}.who "${e.who}" is not an actor or prop of this shot.${guess(e.who ?? "", [...actorIds, ...propIds])}`);
        if (e.do === "ring" && e.on != null && !actorIds.has(e.on) && !propIds.has(e.on)) push(`${A}.on "${e.on}" is not an actor or prop id of this shot`);
        if (NEEDS_LIGHT.includes(e.do) && !lightIds.has(e.light)) push(`${A}.light "${e.light}" is not a light id of this shot.${guess(e.light ?? "", [...lightIds])}`);
        if (e.do === "pose" && !POSES.includes(e.pose)) push(`${A}.pose "${e.pose}".${guess(e.pose ?? "", POSES)}`);
        if (e.do === "face" && !FACES.includes(e.face)) push(`${A}.face "${e.face}".${guess(e.face ?? "", FACES)}`);
        if (e.do === "walk" && e.gait != null && !GAITS.includes(e.gait)) push(`${A}.gait "${e.gait}".${guess(e.gait, GAITS)}`);
        if (e.do === "hold" && !HELD.includes(e.item)) push(`${A}.item "${e.item}" is not a held item.${guess(e.item ?? "", HELD)}`);
        if (e.do === "emote" && !EMOTES.includes(e.kind)) push(`${A}.kind "${e.kind}".${guess(e.kind ?? "", EMOTES)}`);
        if (e.do === "phone" && !PHONE.includes(e.kind)) push(`${A}.kind "${e.kind}".${guess(e.kind ?? "", PHONE)}`);
        if (e.do === "card" && e.variant != null && !CARD.includes(e.variant)) push(`${A}.variant "${e.variant}".${guess(e.variant, CARD)}`);
        if (e.do === "mood" && !(isObj(e.mood) || MOODS.includes(e.mood))) push(`${A}.mood "${e.mood}".${guess(e.mood ?? "", MOODS)}`);
        if (e.do === "ring" && e.space != null && e.space !== "screen") push(`${A}.space must be "screen" or left out`);
        if (e.do === "phone" && e.rows != null) { if (!Array.isArray(e.rows) || e.rows.length > 8) push(`${A}.rows must be an array of up to 8 rows`); else e.rows.forEach((r, k) => { if (isObj(r) && r.at != null) timeOk(r.at, `${A}.rows[${k}].at`); }); }
        for (const k of ["text", "title", "label"]) if (typeof e[k] === "string" && e[k].length > LIMITS.text) push(`${A}.${k} is ${e[k].length} characters (max ${LIMITS.text})`);
      });
    }
    return out;
  }
  // keyed shots → the kit's array, in page order
  function expand(S, shotIds) {
    return Object.assign({}, S, { shots: shotIds.map((id) => Object.assign({ id }, S.shots[id])) });
  }
  window.TSV = { validate, expand };
})();
// genhaha:2af91b8c41e8
