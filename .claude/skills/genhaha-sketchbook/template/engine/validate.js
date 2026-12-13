// validate.js — named errors with "did you mean" for the sketchbook engine. Loaded BEFORE motion.js and sk-kit.js.
// Every wrong name (item type, sky / tree / person / mark kind, pose, hold, transition, ease, caption key, word, time string, shot id) is recorded in
// window.__SB_VALIDATION = { errors, warnings } instead of crashing half way; bad items are dropped so the page still opens, and Sketch() throws one
// "SCENE has N error(s)" at the end. `sketchbook check` prints the lists.
(function () {
  const V = (window.__SB_VALIDATION = window.__SB_VALIDATION || { errors: [], warnings: [] });
  const ENUM = {
    sky: ["day", "dusk", "night", "storm", "dawn"],
    tree: ["palm", "banana", "round"],
    person: ["villager", "villagerF", "elder", "elderF", "child", "stranger"],
    pose: ["stand", "walk", "hunch", "hunchwalk", "hold", "wave", "point", "cheer", "sit"],
    holds: ["lantern", "bowl", "blanket", "umbrella"],
    mood: ["worry", "o", "smile"],
    mark: ["circle", "underline", "arrow", "x", "q", "bang", "spark", "heart"],
    trans: ["cut", "blot", "turn", "wash", "scribble"],
    in: ["draw", "fade", "pop", "none"], out: ["fade", "none"],
    ease: ["lin", "out", "in", "sine", "inOut", "back"],
    event: ["shake", "flash"],
    anchor: ["start", "middle", "end"],
  };
  const GENERIC = ["type", "x", "y", "s", "rot", "flip", "t0", "t1", "draw", "in", "out", "outDur", "move", "fixed", "clip", "seed", "tall", "wide", "only", "hide", "op", "amp"];
  const TIMEKEYS = ["t0", "t1", "t", "ring", "transAt"];
  const lev = (a, b) => { const d = Array.from({ length: a.length + 1 }, (_, i) => [i]); for (let j = 1; j <= b.length; j++) d[0][j] = j;
    for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); return d[a.length][b.length]; };
  const dym = (name, list) => {
    const n = String(name).toLowerCase(); let best = null, bd = 99;
    for (const x of list) { const l = String(x).toLowerCase(), d = l.includes(n) || n.includes(l) ? 1 : lev(n, l); if (d < bd) { bd = d; best = x; } }
    return best != null && bd <= Math.max(2, Math.floor(n.length / 3)) ? `Did you mean "${best}"? ` : "";
  };
  const err = (m) => { if (!V.errors.includes(m)) V.errors.push(m); };
  const warn = (m) => { if (!V.warnings.includes(m)) V.warnings.push(m); };
  window.SkDYM = dym; window.SkErr = err; window.SkWarn = warn;
  const num = (v) => typeof v === "number" && Number.isFinite(v);
  const clone = (v) => Array.isArray(v) ? v.map(clone) : v && typeof v === "object" ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, clone(x)])) : v;
  const opts = new Map();   // item type -> option names the item's code reads (from its source text)
  const optionsOf = (SK, type) => {
    if (opts.has(type)) return opts.get(type);
    let src = SK.ITEMS[type].fn.toString();
    if (type === "person" || type === "crowd") src += SK.makePerson.toString();
    const set = new Set(GENERIC);
    for (const m of src.matchAll(/\bo2?\.([A-Za-z_]\w*)/g)) set.add(m[1]);
    for (const m of src.matchAll(/\bo2?\["([A-Za-z_]\w*)"\]/g)) set.add(m[1]);
    opts.set(type, set); return set;
  };

  window.SketchValidate = function (SCENE, M, SK) {
    const where = (si, shot, ii, it) => `shot "${shot}"${ii == null ? "" : ` item #${ii + 1}${it && it.type ? ` (${it.type})` : ""}`}`;
    const caps = M.CAP, keys = caps.map((c) => c.key);
    const sections = [...document.querySelectorAll("section[data-shot]")].map((s) => s.dataset.shot);
    const types = Object.keys(SK.ITEMS);
    const out = clone(SCENE);
    if (!out || !Array.isArray(out.shots) || !out.shots.length) { err("SCENE.shots must be a non-empty array of { shot, items }"); out.shots = []; }
    if (out.accent != null && !/^#[0-9a-f]{3,8}$/i.test(String(out.accent))) err(`SCENE.accent "${out.accent}" is not a hex colour like "#a63d24"`);
    const enumCheck = (kind, val, list, w, field) => {
      if (val == null || list.includes(val)) return true;
      err(`${w}: ${field || kind} "${val}" does not exist. ${dym(val, list)}Valid: ${list.join(" ")}`); return false;
    };
    // a time string: "@key" | "@key:word" | "@key.end" | "@key+0.3" | "end" | "end-0.5"
    const timeOK = (v, w, field) => {
      if (typeof v === "number") { if (!Number.isFinite(v)) { err(`${w}: ${field} is not a finite number`); return false; } return true; }
      if (typeof v !== "string") { err(`${w}: ${field} must be seconds or a time string like "@key:word" (got ${typeof v})`); return false; }
      if (/^end([+-]\d*\.?\d+)?$/.test(v)) return true;
      const m = /^@([A-Za-z0-9_]+)(?::([^+\-.]+))?(\.end)?([+-]\d*\.?\d+)?$/.exec(v);
      if (!m) { err(`${w}: ${field} "${v}" is not a valid time (use seconds, "@key", "@key.end", "@key:word", "@key+0.3", "end-0.5")`); return false; }
      const c = caps.find((x) => x.key === m[1]);
      if (!c) { err(`${w}: ${field} "${v}" — no caption line with key "${m[1]}" in captions.js. ${dym(m[1], keys)}Keys: ${keys.join(" ")}`); return false; }
      if (m[2] && !c.text.replace(/[\[\]]/g, "").includes(m[2])) { err(`${w}: ${field} "${v}" — the word "${m[2]}" is not in the line "${c.text.replace(/[\[\]]/g, "")}"`); return false; }
      return true;
    };
    // walk an option tree: every string that looks like a time is checked; bad ones become 0 so the build cannot throw
    const walk = (node, w, path) => {
      if (Array.isArray(node)) { node.forEach((v, i) => { if (typeof v === "string" && /^@/.test(v) && !timeOK(v, w, path + `[${i}]`)) node[i] = 0; else if (v && typeof v === "object") walk(v, w, path + `[${i}]`); }); return; }
      for (const k of Object.keys(node)) {
        const v = node[k];
        if (typeof v === "string" && (/^@/.test(v) || (TIMEKEYS.includes(k) && /^end/.test(v)))) { if (!timeOK(v, w, `${path}${k}`)) node[k] = 0; }
        else if (v && typeof v === "object") walk(v, w, `${path}${k}.`);
      }
    };

    const seenShots = [];
    out.shots.forEach((sh, si) => {
      const id = sh && sh.shot, w0 = `shot "${id}"`;
      if (!id) { err(`SCENE.shots[${si}] has no "shot" id`); sh.shot = `missing${si}`; return; }
      if (!sections.includes(id)) err(`${w0}: there is no <section id="sc-${id}" data-shot="${id}" …> in index.html. Sections: ${sections.join(" ") || "none"}. ${dym(id, sections)}`);
      if (!caps.some((c) => c.shot === id)) err(`${w0}: captions.js has no line for this shot — add a chunk in SHOTS with id "${id}"`);
      if (seenShots.includes(id)) err(`${w0}: used twice in SCENE.shots`); seenShots.push(id);
      enumCheck("transition", sh.trans, ENUM.trans, w0, "trans"); if (sh.trans && !ENUM.trans.includes(sh.trans)) sh.trans = "cut";
      if (sh.transAt != null && !(Array.isArray(sh.transAt) && sh.transAt.length === 2 && sh.transAt.every(num))) { err(`${w0}: transAt must be [fx, fy] fractions of the page, e.g. [0.5, 0.4]`); sh.transAt = null; }
      for (const nm of ["cam", "tallCam", "wideCam"]) if (sh[nm] != null) {
        if (!Array.isArray(sh[nm]) || !sh[nm].length) { err(`${w0}: ${nm} must be an array of { t, at: [x, y], z, ease }`); sh[nm] = null; continue; }
        sh[nm].forEach((k, i) => {
          if (k.at != null && !(Array.isArray(k.at) && k.at.length === 2 && k.at.every(num))) { err(`${w0}: ${nm}[${i}].at must be [x, y] in world pixels (1920x1080)`); k.at = null; }
          if (k.z != null && !(num(k.z) && k.z > 0)) { err(`${w0}: ${nm}[${i}].z must be a positive number (zoom), got ${k.z}`); k.z = 1; }
          if (k.t != null && !timeOK(k.t, w0, `${nm}[${i}].t`)) k.t = 0;
          if (k.ease != null && !ENUM.ease.includes(k.ease)) { err(`${w0}: ${nm}[${i}].ease "${k.ease}" does not exist. ${dym(k.ease, ENUM.ease)}Valid: ${ENUM.ease.join(" ")}`); k.ease = "inOut"; }
        });
      }
      (sh.events || []).forEach((e, i) => { if (!ENUM.event.includes(e.type)) { err(`${w0}: events[${i}].type "${e.type}" does not exist. ${dym(e.type, ENUM.event)}Valid: ${ENUM.event.join(" ")}`); e.type = "flash"; e.amp = 0; } if (e.t != null && !timeOK(e.t, w0, `events[${i}].t`)) e.t = 0; });
      if (!Array.isArray(sh.items)) { if (sh.items != null) err(`${w0}: items must be an array`); sh.items = []; }
      sh.items = sh.items.filter((it, ii) => {
        const w = where(si, id, ii, it);
        if (!it || typeof it !== "object") { err(`${w}: an item must be an object { type, x, y, … }`); return false; }
        if (!SK.ITEMS[it.type]) { err(`${w}: item type "${it.type}" does not exist. ${dym(it.type, types)}Valid: ${types.join(" ")}`); return false; }
        for (const f of ["x", "y", "s", "rot", "draw", "outDur"]) if (it[f] != null && !num(it[f])) { err(`${w}: ${f} must be a number, got ${JSON.stringify(it[f])}`); delete it[f]; }
        if (it.s != null && it.s <= 0) { err(`${w}: s (scale) must be positive, got ${it.s}`); it.s = 1; }
        if (!enumCheck("in", it.in, ENUM.in, w, "in")) it.in = "draw";
        if (!enumCheck("out", it.out, ENUM.out, w, "out")) it.out = "fade";
        if (it.only != null && !["tall", "wide"].includes(it.only)) { err(`${w}: only "${it.only}" — use "tall" (9:16 only) or "wide" (16:9 only)`); delete it.only; }
        for (const nm of ["tall", "wide"]) if (it[nm] != null && (typeof it[nm] !== "object" || Array.isArray(it[nm]))) { err(`${w}: ${nm} must be an object of option overrides, e.g. { x: 600, hide: true }`); delete it[nm]; }
        if (it.move) { if (!(it.move.to != null)) err(`${w}: move needs "to" (x or [x, y])`); if (it.move.ease && !ENUM.ease.includes(it.move.ease)) { err(`${w}: move.ease "${it.move.ease}" does not exist. ${dym(it.move.ease, ENUM.ease)}Valid: ${ENUM.ease.join(" ")}`); it.move.ease = "inOut"; } }
        // type specific
        const t = it.type, ov = [it, it.tall, it.wide].filter(Boolean);
        for (const o of ov) {
          if (t === "sky" && o.kind != null && !enumCheck("sky kind", o.kind, ENUM.sky, w, "kind")) o.kind = "day";
          if (t === "tree" && o.kind != null && !enumCheck("tree kind", o.kind, ENUM.tree, w, "kind")) o.kind = "palm";
          if (t === "mark" && o.kind != null && !enumCheck("mark kind", o.kind, ENUM.mark, w, "kind")) o.kind = "spark";
          if (t === "person") {
            if (o.kind != null && !enumCheck("person kind", o.kind, ENUM.person, w, "kind")) o.kind = "villager";
            if (o.holds != null && !enumCheck("hold", o.holds, ENUM.holds, w, "holds")) o.holds = null;
            if (o.mood != null && !enumCheck("mood", o.mood, ENUM.mood, w, "mood")) o.mood = null;
            if (o.act != null && !(Array.isArray(o.act) && o.act.every((a) => Array.isArray(a) && a.length === 2))) { err(`${w}: act must be [[time, pose], …], e.g. [[0, "walk"], ["@a1:ประตู", "point"]]`); o.act = null; }
            else (o.act || []).forEach((a) => { if (!ENUM.pose.includes(a[1])) { err(`${w}: pose "${a[1]}" does not exist. ${dym(a[1], ENUM.pose)}Valid: ${ENUM.pose.join(" ")}`); a[1] = "stand"; } });
          }
          if (t === "crowd") {
            if ((o === it || o.from != null) && (!Array.isArray(o.from) || !o.from.length || !o.from.every((p) => Array.isArray(p) && p.length === 2))) { err(`${w}: crowd needs from: [[x, y], …] (where people appear, e.g. the doors)`); o.from = [[0, 0]]; }
            if ((o === it || o.to != null) && (!Array.isArray(o.to) || o.to.length !== 2)) { err(`${w}: crowd needs to: [x, y] (where they gather)`); o.to = [0, 0]; }
            (o.kinds || []).forEach((k) => enumCheck("person kind", k, ENUM.person, w, "kinds"));
          }
          if (t === "line" && (o === it || o.pts != null) && !(Array.isArray(o.pts) && o.pts.length >= 2 && o.pts.every((p) => Array.isArray(p) && p.length === 2 && p.every(num)))) { err(`${w}: line needs pts: [[x, y], [x, y], …] (at least two points)`); o.pts = [[0, 0], [1, 0]]; }
          if (t === "text") { if ((o === it || o.text != null) && (typeof o.text !== "string" || !o.text.trim())) { err(`${w}: text needs a non-empty "text" string`); o.text = "?"; } if (o.anchor != null && !enumCheck("anchor", o.anchor, ENUM.anchor, w, "anchor")) o.anchor = "middle"; }
          if (t === "house" && o.door != null && typeof o.door === "object" && !(num(o.door.from) && num(o.door.to))) { err(`${w}: door as an object needs numeric from and to (0 closed … 1 open), e.g. { from: 0.1, to: 0.8, t0: "@b1:ประตู", t1: "end" }`); o.door = 0.2; }
        }
        // option names the item's code actually reads (typos -> warning)
        const known = optionsOf(SK, t);
        for (const k of Object.keys(it)) if (!known.has(k)) warn(`${w}: option "${k}" is not read by item type "${t}". ${dym(k, [...known])}`);
        walk(it, w, "");
        return true;
      });
    });
    sections.forEach((s) => { if (!seenShots.includes(s)) warn(`section "${s}" has no entry in SCENE.shots — that page would stay empty`); });
    // order: the engine cuts each page at the next entry's section start, so SCENE.shots must follow the sections
    const idx = seenShots.map((s) => sections.indexOf(s)).filter((i) => i >= 0);
    if (idx.some((v, i) => i && v < idx[i - 1])) err(`SCENE.shots is not in the same order as the <section> list in index.html (${sections.join(" → ")})`);
    return out;
  };
})();
// genhaha:0569d641f1cf
