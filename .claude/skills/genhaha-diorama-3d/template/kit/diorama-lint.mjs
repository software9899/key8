// Adapted from sloemo01/diorama (MIT) — see CREDITS.md. diorama-3d scene lint: self-correcting "did you mean" messages for people AND models.
// Pure module (no DOM, no three.js): the page runs it at load (red error card, diorama-boot.mjs) and the skill runs the same code in Node (`sync`, `check`).
// Every name it accepts comes from diorama-data.mjs / diorama-camera.mjs. Shots are an object keyed by the script's shot id: shots: { hook: {…}, kid: {…} }.
import * as D from "./diorama-data.mjs";
import * as CAM from "./diorama-camera.mjs";

// ---------- did you mean ----------
function lev(a, b) { const m = a.length, n = b.length, d = Array.from({ length: m + 1 }, (_, i) => [i, ...Array(n).fill(0)]); for (let j = 1; j <= n; j++) d[0][j] = j; for (let i = 1; i <= m; i++) for (let j = 1; j <= n; j++) d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); return d[m][n]; }
const nearest = (x, list) => { let best = null, bd = 1e9; for (const c of list) { const d = lev(String(x).toLowerCase(), c.toLowerCase()); if (d < bd) { bd = d; best = c; } } return bd <= Math.max(2, Math.floor(String(x).length / 3)) ? best : null; };


// ---------- time specs ----------
function resolver(CAP, TT) {
  const chars = TT?.chars || [];
  const atW = (i, word) => { const c = CAP[i], plain = c.text.replace(/[\[\]]/g, ""), idx = plain.indexOf(word); if (idx < 0) return null; const cps = [...plain.slice(0, idx)].length, ch = chars[i]; return ch && ch.length === [...plain].length ? ch[cps] : c.start + (cps / [...plain].length) * (c.end - c.start - 0.25); };
  return (spec, base = 0) => {
    if (typeof spec === "number") return { t: base + spec };
    const m = String(spec).match(/^@([^:+\-]+)(?::([^+\-]+))?([+-]\d*\.?\d+)?$/);
    if (!m) return { err: `"${spec}" is not a time (use seconds from the shot start, "@key", "@key:word", optional +0.3)` };
    const i = CAP.findIndex((c) => c.key === m[1]);
    if (i < 0) { const n = nearest(m[1], CAP.map((c) => c.key)); return { err: `caption key "${m[1]}" does not exist${n ? ` → did you mean "@${n}"?` : ""} (keys: ${CAP.map((c) => c.key).join(" ")})` }; }
    if (!m[2]) return { t: CAP[i].start + (+m[3] || 0) };
    const w = atW(i, m[2]); if (w == null) return { err: `word "${m[2]}" is not in line ${m[1]} ("${CAP[i].text}") — copy a word exactly as written there` };
    return { t: w + (+m[3] || 0) };
  };
}

// project a world point with a camera pose (pure math, matches three.js PerspectiveCamera + setViewOffset(oy))
function project(c, q) {
  const dir = CAM.orbitDir(c.az, c.el), right = norm(cross([0, 1, 0], dir)), up = cross(dir, right), p = q.map((v, i) => v - c.pos[i]);
  const depth = -(p[0] * dir[0] + p[1] * dir[1] + p[2] * dir[2]), th = Math.tan((c.fov * Math.PI) / 360);
  return { x: (p[0] * right[0] + p[1] * right[1] + p[2] * right[2]) / (depth * th * (9 / 16)), y: (p[0] * up[0] + p[1] * up[1] + p[2] * up[2]) / (depth * th) - 2 * (c.oy || 0) * -1, depth, th };
}
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norm = (a) => { const l = Math.hypot(...a) || 1; return a.map((v) => v / l); };

// ---------- lint (array form: shots: [ { id, … } ]) ----------
export function lintScene(scene, CAP, { TT = null, starts = null } = {}) {
  const errors = [], warnings = [];
  const E = (p, msg, fix, valid) => errors.push({ path: p, msg, ...(fix ? { fix } : {}), ...(valid ? { valid } : {}) });
  const W = (p, msg, fix) => warnings.push({ path: p, msg, ...(fix ? { fix } : {}) });
  const enumCheck = (p, v, list, what) => { const L = Array.isArray(list) ? list : Object.keys(list); if (L.includes(v)) return true; const n = nearest(v, L); E(p, `"${v}" is not a valid ${what}${n ? ` → did you mean "${n}"?` : ""}`, n ? `${p.split(".").pop().replace(/\[\d+\]$/, "")}: "${n}"` : "use one of the valid values", L); return false; };
  const keysCheck = (p, obj, allowed, what) => { for (const k of Object.keys(obj)) if (!allowed.includes(k)) { const n = nearest(k, allowed); E(`${p}.${k}`, `unknown ${what} key "${k}"${n ? ` → did you mean "${n}"?` : ""}`, n ? `rename "${k}" to "${n}"` : `remove "${k}"`, allowed); } };
  const hex = (p, v) => { if (typeof v !== "string" || !/^#[0-9a-fA-F]{6}$/.test(v)) E(p, `"${v}" is not a colour — use "#rrggbb"`, `${p.split(".").pop()}: "#ff5b4a"`); };
  const R = resolver(CAP || [], TT);
  if (!scene || typeof scene !== "object") { E("SCENE", "scene.js must be ONE statement: const SCENE = { … }"); return { errors, warnings }; }
  keysCheck("scene", scene, D.SCENE_KEYS, "scene");
  const setName = scene.set || "pool"; enumCheck("set", setName, D.SETS, "set");
  for (const [k, list, what] of [["palette", D.PALETTES, "palette"], ["mood", D.MOODS, "mood"], ["look", D.LOOKS, "look"], ["quality", D.QUALITY, "quality"]]) if (scene[k] != null) enumCheck(k, scene[k], list, what);
  if (scene.seed != null && !Number.isInteger(scene.seed)) E("seed", "seed is an integer", "seed: 2");
  if (scene.stamp && [...scene.stamp].length > D.LIMITS.stampChars) W("stamp", `stamp "${scene.stamp}" is longer than ${D.LIMITS.stampChars} characters`);
  // custom poses (data)
  const JOINTS = ["pelvis", "torso", "head", "shoulderL", "shoulderR", "elbowL", "elbowR", "wristL", "wristR", "hipL", "hipR", "kneeL", "kneeR", "ankleL", "ankleR"];
  for (const [name, P] of Object.entries(scene.poses || {})) {
    const p = `poses.${name}`; if (!P || typeof P !== "object") { E(p, "a pose is { j: { joint: [x, y, z] }, o: [[joint, axis, amp, freq, phase]], drop?, lift? }"); continue; }
    keysCheck(p, P, ["j", "o", "drop", "lift", "use"], "pose");
    for (const [j, v] of Object.entries(P.j || {})) { if (!JOINTS.includes(j)) enumCheck(`${p}.j.${j}`, j, JOINTS, "joint"); else if (!Array.isArray(v) || v.length !== 3 || v.some((x) => typeof x !== "number")) E(`${p}.j.${j}`, "joint angles are [x, y, z] in radians", `${j}: [-1.2, 0, 0.1]`); else if (v.some((x) => Math.abs(x) > 3.5)) W(`${p}.j.${j}`, "an angle above 3.5 rad (200°) — radians, not degrees?"); }
    (P.o || []).forEach((o, i) => { if (!Array.isArray(o) || o.length < 4) return E(`${p}.o[${i}]`, "an oscillation is [joint, axis 0|1|2, amp, freq, phase?]", `["shoulderL", 0, 0.3, 8]`); if (!["lift", "drop", ...JOINTS].includes(o[0])) enumCheck(`${p}.o[${i}][0]`, o[0], ["lift", "drop", ...JOINTS], "joint"); if (![0, 1, 2].includes(o[1])) E(`${p}.o[${i}][1]`, "axis is 0 (x), 1 (y) or 2 (z)"); });
    if (D.POSES[name]) W(p, `custom pose "${name}" replaces the built-in pose of the same name`);
  }
  const POSES = [...Object.keys(D.POSES), ...Object.keys(scene.poses || {})], GAITS = Object.keys(D.GAITS);
  const cast = scene.cast || {};
  for (const [name, c] of Object.entries(cast)) { const p = `cast.${name}`; if (!c || typeof c !== "object") { E(p, "a cast member is { outfit, skin, shirt, pants, hairStyle, … }"); continue; }
    keysCheck(p, c, D.CAST_KEYS, "cast"); if (c.outfit) enumCheck(`${p}.outfit`, c.outfit, D.OUTFITS, "outfit"); if (c.hairStyle) enumCheck(`${p}.hairStyle`, c.hairStyle, D.HAIR, "hair style");
    for (const k of ["skin", "shirt", "pants", "shoes", "hair", "hat", "vest", "apron", "helmet", "goggles"]) if (c[k] != null) hex(`${p}.${k}`, c[k]);
    if (c.scale != null && (c.scale < 0.4 || c.scale > 2)) W(`${p}.scale`, `scale ${c.scale} looks odd (0.7 = child, 1 = adult)`); }
  if (!Array.isArray(scene.shots) || !scene.shots.length) { E("shots", "scene needs shots: [ { id, cam, actors, … } ]"); return { errors, warnings }; }
  for (let i = 0; i < scene.shots.length; i++) if (!scene.shots[i] || typeof scene.shots[i] !== "object") E(`shots[${i}]`, "empty or non-object shot (a double comma ,, in the list?)", "remove the extra comma");
  if (errors.length) return { errors, warnings };
  const capShots = {}; for (const c of CAP || []) { const r = capShots[c.shot] ||= { s: 1e9, e: 0 }; r.s = Math.min(r.s, c.start); r.e = Math.max(r.e, c.end); }
  const ids = new Set();
  scene.shots.forEach((sh, i) => {
    const p = `shots[${i}]`;
    keysCheck(p, sh, D.SHOT_KEYS, "shot");
    if (!sh.id || typeof sh.id !== "string") E(`${p}.id`, "every shot needs a string id that matches a shot id in captions.js", `id: "s${i + 1}"`);
    else if (ids.has(sh.id)) E(`${p}.id`, `duplicate id "${sh.id}"`); else ids.add(sh.id);
    if (CAP && sh.id && !capShots[sh.id]) { const n = nearest(sh.id, Object.keys(capShots)); E(`${p}.id`, `no captions.js shot "${sh.id}"${n ? ` → did you mean "${n}"?` : ""}`, n ? `id: "${n}"` : "add the shot to captions.js", Object.keys(capShots)); }
    const sname = sh.set || setName; if (!D.SETS[sname]) { enumCheck(`${p}.set`, sname, D.SETS, "set"); return; }
    const SET = D.SETS[sname];
    for (const [k, list, what] of [["palette", D.PALETTES, "palette"], ["mood", D.MOODS, "mood"]]) if (sh[k] != null) enumCheck(`${p}.${k}`, sh[k], list, what);
    const base = starts?.[sh.id] ?? capShots[sh.id]?.s ?? null;
    const next = scene.shots[i + 1], end = next ? (starts?.[next.id] ?? capShots[next.id]?.s ?? null) : (capShots[sh.id]?.e != null ? capShots[sh.id].e + 0.6 : null);
    const dur = base != null && end != null ? end - base : 4;
    if (base != null && end != null) { if (dur < D.LIMITS.shotMin) W(p, `shot is ${dur.toFixed(2)} s — under ${D.LIMITS.shotMin} s the picture changes too fast (3–5 s per picture)`, "merge it with the next line or add words"); if (dur > D.LIMITS.shotMax) W(p, `shot is ${dur.toFixed(2)} s — over ~5 s it feels static; split the line or add a camera move`); }
    const timeCheck = (q, spec) => { if (spec == null) return null; const r = R(spec, 0); if (r.err) { E(q, r.err, `${q.split(".").pop()}: 0.5`); return null; }
      const local = typeof spec === "number" ? spec : base != null ? r.t - base : null;
      if (local != null && (local < -0.05 || local > dur + 0.05)) W(q, `${typeof spec === "number" ? spec : `"${spec}"`} falls at ${local.toFixed(2)} s, outside this shot (0 … ${dur.toFixed(2)} s) — it will never be seen`);
      return local; };
    const onSlab = (q, at) => { const x = at[0], z = at[at.length - 1]; if (Math.abs(x) > SET.slab.w / 2 || Math.abs(z) > SET.slab.d / 2) W(q, `[${at.join(", ")}] is off the slab (±${SET.slab.w / 2} m × ±${SET.slab.d / 2} m) — it will be clipped at the slab edge`); };
    const xyz = (q, a, allow2 = true) => { if (!Array.isArray(a) || !(a.length === 3 || (allow2 && a.length === 2)) || a.some((v) => typeof v !== "number")) { E(q, `must be [x, z] on the ground or [x, y, z] in metres (the slab is ${SET.slab.w} × ${SET.slab.d} m, centre [0, 0])`, `${q.split(".").pop()}: [0.5, 1.2]`); return false; } onSlab(q, a); return true; };
    // props + hide
    const shotProps = (sh.props || []).map((pr, j) => { const q = `${p}.props[${j}]`; const P = typeof pr === "string" ? { kind: pr } : pr;
      if (!P || !P.kind) { E(q, "a prop needs kind", `{ kind: "crate", at: [0.8, 0] }`); return null; }
      keysCheck(q, P, D.PROP_KEYS, "prop"); if (!enumCheck(`${q}.kind`, P.kind, D.PROPS, "prop")) return null; if (P.at) xyz(`${q}.at`, P.at); if (P.color) hex(`${q}.color`, P.color); return P; }).filter(Boolean);
    const setIds = SET.props.map((x) => x.id), hide = new Set(sh.hide || []);
    (sh.hide || []).forEach((h, j) => { if (!setIds.includes(h) && !SET.props.some((x) => x.kind === h)) { const n = nearest(h, [...setIds, ...new Set(SET.props.map((x) => x.kind))]); E(`${p}.hide[${j}]`, `"${h}" is not a prop id/kind of set "${sname}"${n ? ` → did you mean "${n}"?` : ""}`, n ? `"${n}"` : "remove it", setIds); } });
    // actors
    const who = new Set();
    (sh.actors || []).forEach((a, j) => { const q = `${p}.actors[${j}]`; if (!a || typeof a !== "object") return E(q, "an actor is { who, at, pose, path, jump, … }");
      keysCheck(q, a, D.ACTOR_KEYS, "actor");
      if (!a.who || !cast[a.who]) { const n = nearest(a.who || "", Object.keys(cast)); E(`${q}.who`, `"${a.who}" is not in scene.cast${n ? ` → did you mean "${n}"?` : ""}`, n ? `who: "${n}"` : "add it to cast: { … }", Object.keys(cast)); }
      else if (who.has(a.who)) E(`${q}.who`, `"${a.who}" appears twice in this shot (one figure per cast member)`); else who.add(a.who);
      if (a.at) xyz(`${q}.at`, a.at); if (!a.at && !a.path) W(q, "no at / path → the actor stands at the slab centre [0, 0]", "at: [1, 2]");
      if (a.path) { if (!Array.isArray(a.path) || !a.path.length) E(`${q}.path`, "path is a list of [x, z] / [x, y, z] points", "path: [[0, 2], [2, 2]]"); else a.path.forEach((pt, k) => xyz(`${q}.path[${k}]`, pt)); }
      if (a.gait) enumCheck(`${q}.gait`, a.gait, GAITS, "gait");
      const poseNames = [...POSES, ...GAITS];
      if (a.pose != null) { if (typeof a.pose === "string") enumCheck(`${q}.pose`, a.pose, poseNames, "pose"); else if (Array.isArray(a.pose)) a.pose.forEach((kv, k) => { if (!Array.isArray(kv) || kv.length !== 2) return E(`${q}.pose[${k}]`, `keyed poses are [time, "pose"] pairs`, `pose: [[0, "stand"], ["@k1:ตูม", "cheer"]]`); timeCheck(`${q}.pose[${k}][0]`, kv[0]); enumCheck(`${q}.pose[${k}][1]`, kv[1], poseNames, "pose"); }); else E(`${q}.pose`, "pose is a name or [[time, name], …]"); }
      for (const k of ["start"]) if (a[k] != null) timeCheck(`${q}.${k}`, a[k]);
      if (a.yaw != null && typeof a.yaw !== "number") E(`${q}.yaw`, "yaw is degrees (0 = facing +z, toward the default camera; 90 = facing +x)", "yaw: 90");
      if (a.face != null && a.face !== "camera" && typeof a.face !== "number") E(`${q}.face`, `face is "camera" or degrees`, `face: "camera"`);
      if (a.tilt && (!Array.isArray(a.tilt) || a.tilt.length < 2)) E(`${q}.tilt`, "tilt is [pitch, roll, yOffset] in radians / metres", "tilt: [-1.45, 0, -0.75]");
      if (a.speed != null && (a.speed <= 0 || a.speed > 8)) E(`${q}.speed`, `speed ${a.speed} m/s is out of range 0 … 8`);
      if (a.hold) for (const [s, v] of Object.entries(a.hold)) { if (!["r", "l"].includes(s)) E(`${q}.hold.${s}`, `hold keys are "r" and "l"`, `hold: { r: "trophy" }`); else if (enumCheck(`${q}.hold.${s}`, v, D.PROPS, "prop") && !D.PROPS[v].hold) W(`${q}.hold.${s}`, `"${v}" is not a hand prop (${Object.keys(D.PROPS).filter((k) => D.PROPS[k].hold).join(", ")}) — it will look huge`); }
      if (a.show && (!Array.isArray(a.show) || a.show.length !== 2)) E(`${q}.show`, "show is [from, to] (shot times)", "show: [0, 2.5]"); else if (a.show) a.show.forEach((x, k) => timeCheck(`${q}.show[${k}]`, x));
      if (a.jump) { keysCheck(`${q}.jump`, a.jump, D.JUMP_KEYS, "jump"); timeCheck(`${q}.jump.at`, a.jump.at); if (!a.jump.to) E(`${q}.jump.to`, "jump needs to: [x, z] or [x, y, z]", "to: [0, 1]"); else xyz(`${q}.jump.to`, a.jump.to);
        if (a.jump.pose) enumCheck(`${q}.jump.pose`, a.jump.pose, POSES, "pose"); if (a.jump.dur != null && (a.jump.dur < 0.3 || a.jump.dur > 3)) E(`${q}.jump.dur`, "jump dur is 0.3 … 3 s", "dur: 0.9"); }
    });
    // fx
    (sh.fx || []).forEach((f, j) => { const q = `${p}.fx[${j}]`; if (!f || !f.kind) return E(q, "fx needs kind", `{ kind: "splash", at: [0, 1], t: 1.2 }`); keysCheck(q, f, D.FX_KEYS, "fx");
      if (!enumCheck(`${q}.kind`, f.kind, D.FX, "fx")) return; for (const k of ["t", "from", "to"]) if (f[k] != null) timeCheck(`${q}.${k}`, f[k]);
      if (["splash", "ripples", "smoke", "sparkle"].includes(f.kind) && !f.at) E(`${q}.at`, `${f.kind} needs at: [x, z]`); else if (f.at) xyz(`${q}.at`, f.at);
      if (f.kind === "wake" && (!f.who || !who.has(f.who))) E(`${q}.who`, `wake follows an actor of THIS shot — "${f.who}" is not one (${[...who].join(", ")})`); });
    if (sh.sfx) [].concat(sh.sfx).forEach((s, j) => { if (typeof s !== "string" || !/^[a-z0-9_]+(@.+)?$/.test(s)) E(`${p}.sfx[${j}]`, `sfx is "name@time" (time = shot seconds or "@key:word"), e.g. "whistle@0.4" (names: the sounds listed by the sfx command; a splash, pop and ding are placed for you)`); else if (s.includes("@")) { const at = s.slice(s.indexOf("@") + 1); timeCheck(`${p}.sfx[${j}]`, isNaN(+at) ? at : +at); } });
    if (sh.stamp && [...sh.stamp].length > D.LIMITS.stampChars) W(`${p}.stamp`, `stamp is longer than ${D.LIMITS.stampChars} characters`);
    if (sh.glow) { keysCheck(`${p}.glow`, sh.glow, ["at", "color", "r", "k"], "glow"); if (sh.glow.color) hex(`${p}.glow.color`, sh.glow.color); }
    // camera: keys, then the guard (camera inside a prop = error) + framing checks
    const c = sh.cam; let camOk = true;
    if (c != null) { if (typeof c === "string") camOk = enumCheck(`${p}.cam`, c, D.CAM_PRESETS, "camera preset");
      else if (typeof c !== "object") { E(`${p}.cam`, "cam is a preset name or { preset, move, tg, follow, az, el, dist, fov, … }", `cam: "hero"`); camOk = false; }
      else { keysCheck(`${p}.cam`, c, D.CAM_KEYS, "camera"); if (c.preset) camOk = enumCheck(`${p}.cam.preset`, c.preset, D.CAM_PRESETS, "camera preset") && camOk;
        if (c.move) camOk = enumCheck(`${p}.cam.move`, c.move, D.CAM_MOVES, "camera move") && camOk; if (c.ease) enumCheck(`${p}.cam.ease`, c.ease, D.EASES, "ease");
        if (c.follow && !who.has(c.follow)) { E(`${p}.cam.follow`, `"${c.follow}" is not an actor of this shot (${[...who].join(", ") || "none"})`); camOk = false; }
        if (c.tg && !(Array.isArray(c.tg) && c.tg.length === 3)) { E(`${p}.cam.tg`, "tg (look-at target) is [x, y, z]", "tg: [0, 1, 0]"); camOk = false; }
        if (c.fov != null && (c.fov < 10 || c.fov > 60)) E(`${p}.cam.fov`, `fov ${c.fov} is out of range 10 … 60 (18–26 keeps the miniature look)`, "fov: 22");
        if (c.dist != null && c.dist !== "fit" && !(c.dist > 0.5)) E(`${p}.cam.dist`, `dist is metres > 0.5 or "fit"`, "dist: 9");
        if (c.move === "to" && !c.to) E(`${p}.cam.to`, `move "to" needs to: { az, el, dist, tg, fov }`); if (c.to) keysCheck(`${p}.cam.to`, c.to, ["az", "el", "dist", "tg", "fov"], "cam.to"); } }
    if (camOk) {
      const actorAt = (name, u) => { const a = (sh.actors || []).find((x) => x.who === name); if (!a) return null; const pts = a.path ? [a.at || a.path[0], ...(a.at ? a.path : a.path.slice(1))] : [a.at || [0, 0]];
        let q = pts[pts.length - 1]; if (u <= 0.01) q = pts[0]; if (a.jump && u >= (typeof a.jump.at === "number" ? a.jump.at : 1) + (a.jump.dur ?? 0.9)) q = a.jump.to; return q.length === 3 ? q : [q[0], 0, q[1]]; };
      const boxes = [...SET.props.filter((x) => !hide.has(x.id) && !hide.has(x.kind)), ...shotProps].map((x) => CAM.propBox(x, D.PROPS)).filter(Boolean);
      const hole = SET.slab.hole; const inWater = (b) => hole && Math.abs((b.min[0] + b.max[0]) / 2 - hole.x) < hole.w / 2 && Math.abs((b.min[2] + b.max[2]) / 2 - hole.z) < hole.d / 2;
      const solid = boxes.filter((b) => b.solid && !inWater(b));
      let flagged = false;
      for (const u of [0, dur / 2, dur]) {
        const cp = CAM.shotCam(c || "hero", u, dur, { presets: D.CAM_PRESETS, slab: SET.slab, centre: [0, 0.6, 0], follow: actorAt });
        const g = CAM.guardCamera(cp.pos, cp.tg, solid);
        if (g.moved && !flagged) { flagged = true; const back = CAM.guardCamera(cp.pos, cp.tg, solid);
          E(`${p}.cam`, `camera sits INSIDE prop "${g.moved}" at ${u.toFixed(1)} s (camera [${cp.pos.map((v) => v.toFixed(1)).join(", ")}]) — the page would slide it out (${g.how}) but fix the shot`,
            `hide: ["${g.moved}"]  or change az/el/dist (a guarded distance would be ≈ ${Math.hypot(...back.pos.map((v, k) => v - cp.tg[k])).toFixed(1)} m)`); }
        const hit = CAM.segmentHit(cp.pos, cp.tg, solid); if (hit && hit.f < 0.5 && !flagged) { flagged = true; W(`${p}.cam`, `prop "${hit.name}" sits between the camera and the target (near half of the view) at ${u.toFixed(1)} s — it may fill the frame`, `hide: ["${hit.name}"] or move the camera`); }
        if (u === 0) for (const a of sh.actors || []) { const q = actorAt(a.who, 0); if (!q || !cast[a.who]) continue; const sc = (cast[a.who].scale || 1) * (SET.castScale || 1);
          const top = project(cp, [q[0], q[1] + 1.75 * sc, q[2]]), bot = project(cp, [q[0], q[1], q[2]]); if (bot.depth <= 0) continue;
          const px = Math.abs(top.y - bot.y) / 2 * 1920; if (px < 70 && !(a.show)) W(`${p}.actors (${a.who})`, `"${a.who}" is only ~${Math.round(px)} px tall in this camera — tiny on a phone (aim for ≥ 90 px); use cam "mid"/"close" or a smaller dist`);
          if (Math.abs(bot.x) > 0.95 || bot.y < -1 || bot.y > 1) W(`${p}.actors (${a.who})`, `"${a.who}" starts outside the frame (or on its edge) in this camera`); }
      }
    }
  });
  (CAP || []).forEach((c) => { if ([...c.text.replace(/[\[\]]/g, "")].length > 60) W(`captions (${c.key})`, `line is ${[...c.text].length} chars — more than 3 subtitle lines; split it`); });
  const used = new Set(scene.shots.map((s) => s.id)); for (const id of Object.keys(capShots)) if (!used.has(id)) W(`captions shot "${id}"`, `captions.js has shot "${id}" but scene.js has no shot with that id — its line plays over the previous picture`);
  return { errors, warnings };
}

// ---------- the public entry: shots as an object keyed by shot id ----------
export const DIO = D;
// { shots: { hook: {…} } } → { shots: [ { id: "hook", … } ] } (the shape the kit plays); an array is passed through
export function toKitScene(S) {
  if (!S || typeof S !== "object" || Array.isArray(S.shots) || !S.shots || typeof S.shots !== "object") return S;
  return { ...S, shots: Object.entries(S.shots).map(([id, sh]) => (sh && typeof sh === "object" && !Array.isArray(sh) ? { id, ...sh } : sh)) };
}
// lint a SCENE: { errors, warnings, ids }; each issue { path, msg, fix?, valid? } with paths like shots.hook.cam
export function lintData(S, CAP, opts = {}) {
  const pre = [];
  if (S && typeof S === "object" && S.shots && typeof S.shots === "object" && !Array.isArray(S.shots)) {
    for (const [id, sh] of Object.entries(S.shots)) {
      if (/^\d+$/.test(id)) pre.push({ path: `shots.${id}`, msg: `shot id "${id}" is only digits — JavaScript would reorder it`, fix: `use a name like "s${id}"` });
      if (sh && typeof sh === "object" && !Array.isArray(sh) && "id" in sh) pre.push({ path: `shots.${id}.id`, msg: "do not write id inside a shot — the key is the id", fix: "remove id" });
    }
  }
  const K = toKitScene(S), r = lintScene(K, CAP, opts), ids = Array.isArray(K?.shots) ? K.shots.map((s) => s && s.id) : [];
  const fix = (m) => { const p = String(m.path).replace(/^shots\[(\d+)\]/, (_, i) => `shots.${ids[+i] ?? i}`).replace(/^captions shot/, "captions shot"); return { ...m, path: p }; };
  return { errors: [...pre, ...r.errors.map(fix)], warnings: r.warnings.map(fix), ids };
}

// ---------- sounds placed from the scene: a splash at every jump into water, a pop on confetti, a ding on sparkle, per-shot sfx ----------
// → [{ t, name, mul, why }] with t in seconds from the clip start; names are the skill's synthesized sounds (scripts/sfx.mjs)
export function sceneCues(S, CAP, { TT = null, starts = {} } = {}) {
  const K = toKitScene(S), Rz = resolver(CAP || [], TT), cues = [];
  (K.shots || []).forEach((s) => {
    const st = starts[s.id] ?? 0, SET = D.SETS[s.set || K.set || "pool"], hole = SET && SET.slab.hole;
    const loc = (spec, d = 0) => (spec == null ? d : (Rz(spec, 0).t ?? d) - (typeof spec === "number" ? 0 : st));
    for (const a of s.actors || []) if (a.jump && a.jump.to) {
      const to = a.jump.to, x = to[0], z = to[to.length - 1], wet = hole && Math.abs(x - hole.x) < hole.w / 2 && Math.abs(z - hole.z) < hole.d / 2;
      cues.push({ t: +(st + loc(a.jump.at, 1) + (a.jump.dur ?? 0.9)).toFixed(3), name: wet ? "splash" : "thud", mul: Math.min(1, 0.45 + 0.25 * (a.jump.splash ?? 1.2)), why: `${s.id} ${a.who} lands` });
    }
    for (const f of s.fx || []) {
      if (f.kind === "confetti") cues.push({ t: +(st + loc(f.t, 0)).toFixed(3), name: "pop", mul: 0.5, why: `${s.id} confetti` });
      if (f.kind === "sparkle") cues.push({ t: +(st + loc(f.t, 0)).toFixed(3), name: "ding", mul: 0.45, why: `${s.id} sparkle` });
    }
    for (const x of [].concat(s.sfx || [])) { const [n, at] = String(x).split(/@(.*)/s); cues.push({ t: +(st + (at ? loc(isNaN(+at) ? at : +at, 0) : 0)).toFixed(3), name: n, mul: 0.6, why: `${s.id} sfx` }); }
  });
  return cues.sort((a, b) => a.t - b.t);
}
// genhaha:75737766697d
