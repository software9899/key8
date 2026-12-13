// uk-validate.js — checks the SCENE data an AI wrote and returns plain-language problems (never throws). window.UKV.validate(SCENE, ctx)
// ctx = { keys: caption keys, texts: {key: text}, shotIds }. Every message names the path, a "did you mean" guess and the valid names.
(function () {
  const POSES = ["walk", "stand", "sit", "wave", "point"], LOOKS = ["calm", "smile", "worry", "shock"], MONK_POSES = ["stand", "walk", "point"];
  const COMMON = { t: "s", vx: "n", at: "t", out: "t", bobY: "n", bobT: "n", swayX: "n" };
  const LAYERS = {
    mountain: { x: "n", y: "n", w: "n", h: "n", stops: "stops", fill: "c", snow: "b" },
    clouds: { x: "n", y: "n", n: "n", gap: "n", c: "c" },
    hills: { y: "n", c: "c", amp: "n" },
    mist: { y: "n", stops: "stops", op: "n" },
    sea: { y: "n", rows: "n", crests: "n", gapx: "n", gapy: "n", cs: "n", stops: "stops", pat: ["seigaiha", "lines", "ripple"], vs: "vs", flip: "b" },
    crest: { x: "n", y: "n", s: "n", c: "c", v: [0, 1, 2], flip: "b" },
    pine: { x: "n", y: "n", s: "n", c: "c" }, cherry: { x: "n", y: "n", s: "n", c: "c" },
    palm: { x: "n", y: "n", s: "n" }, temple: { x: "n", y: "n", s: "n" }, chedi: { x: "n", y: "n", s: "n" }, stilthouse: { x: "n", y: "n", s: "n" },
    bridge: { x: "n", y: "n", w: "n", h: "n" },
    boat: { x: "n", y: "n", s: "n", face: [1, -1] }, longtail: { x: "n", y: "n", s: "n", face: [1, -1] },
    fisher: { x: "n", y: "n", s: "n", face: [1, -1], look: LOOKS }, vendorboat: { x: "n", y: "n", s: "n", face: [1, -1], look: LOOKS },
    traveller: { x: "n", y: "lane", s: "n", pose: POSES, look: LOOKS, hat: "b", robe: "c", face: [1, -1], walk: "walk" },
    monk: { x: "n", y: "lane", s: "n", pose: MONK_POSES, look: LOOKS, face: [1, -1], walk: "walk" },
    lanterns: { x: "n", y: "n", w: "n", n: "n", sag: "n", c: "c" },
    krathong: { n: "n", y: "n", s: "n", pts: "pts" }, khomloy: { n: "n", s: "n" },
    petals: { n: "n", c: "c" }, rain: { n: "n", slope: "n", op: "n", c: "c" }, snow: { n: "n", c: "c" }, stars: { n: "n", y0: "n", y1: "n" },
  };
  const LIM = { layers: 26, n: { clouds: 8, lanterns: 12, krathong: 12, khomloy: 24, petals: 40, rain: 110, snow: 80, stars: 120, sea: 0 }, rows: 14, crests: 8 };
  // head heights above the feet (× s) used for the subtitle-band rule
  const HEAD = { traveller: [146, 236], monk: [146, 190], fisher: [122, 164], vendorboat: [124, 162] };
  const BAND = [1320, 1500];
  const num = (v) => typeof v === "number" && Number.isFinite(v), isObj = (v) => v && typeof v === "object" && !Array.isArray(v), hex = (v) => typeof v === "string" && /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(v);
  const lev = (a, b) => { const m = [...Array(b.length + 1).keys()]; for (let i = 1; i <= a.length; i++) { let p = m[0]; m[0] = i; for (let j = 1; j <= b.length; j++) { const t = m[j]; m[j] = Math.min(m[j] + 1, m[j - 1] + 1, p + (a[i - 1] === b[j - 1] ? 0 : 1)); p = t; } } return m[b.length]; };
  const guess = (v, names) => { const s = String(v).toLowerCase(); let best = null, bd = 99; for (const n of names) { const d = String(n).toLowerCase().includes(s) || s.includes(String(n).toLowerCase()) ? 1 : lev(s, String(n).toLowerCase()); if (d < bd) { bd = d; best = n; } } return bd <= 3 ? best : null; };
  const short = (v) => { const s = typeof v === "string" ? v : JSON.stringify(v); return (s ?? "undefined").slice(0, 40); };
  const bandHit = (kind, y, s) => { const h = HEAD[kind]; if (!h) return false; const a = y - h[1] * s, b = y - h[0] * s; return b > BAND[0] && a < BAND[1]; };

  function validate(SCENE, ctx) {
    const P = [], err = (path, msg) => P.push(`${path}: ${msg}`);
    const keys = new Set(ctx.keys || []), texts = ctx.texts || {}, ids = ctx.shotIds || [];
    const unknown = (path, o, allowed, what) => { for (const k of Object.keys(o)) if (!allowed.includes(k)) { const g = guess(k, allowed); err(`${path}.${k}`, `unknown ${what} field${g ? ` — did you mean "${g}"?` : ""} Allowed: ${allowed.join(", ")}`); } };
    const time = (path, v) => {
      if (num(v)) { if (v < 0 || v > 120) err(path, `time ${v} s is outside the shot (use 0–${120}, or "@key:word")`); return; }
      const m = typeof v === "string" && v.match(/^(?:@([A-Za-z][A-Za-z0-9_]*)(?::([^+\-]+?))?(\.end)?|start|end)(?:([+-]\d*\.?\d+))?$/);
      if (!m) return err(path, `bad time ${short(v)} — use seconds from the shot start (1.5), "start", "end", "end-0.5", "@a1", "@a1.end", "@a1:word" (+/- seconds allowed)`);
      if (m[1]) {
        if (!keys.has(m[1])) return err(path, `line key "${m[1]}" does not exist — script keys: ${[...keys].join(" ")}`);
        if (m[2] && !String(texts[m[1]] || "").includes(m[2])) err(path, `the word "${m[2]}" is not in line ${m[1]} ("${texts[m[1]]}") — copy it exactly from the line text (no + - . characters)`);
      }
    };
    if (!isObj(SCENE)) return ['SCENE must be an object: const SCENE = { shots: { <shotId>: { sky: […], layers: […] } } };'];
    unknown("SCENE", SCENE, ["seed", "paper", "shots"], "SCENE");
    if (SCENE.seed != null && !num(SCENE.seed)) err("seed", "must be a number");
    if (SCENE.paper != null && !hex(SCENE.paper)) err("paper", `must be a hex colour like "#efe2c0" (got ${short(SCENE.paper)})`);
    if (!isObj(SCENE.shots)) return P.concat(['SCENE.shots must be an object keyed by shot id: shots: { ' + ids.map((i) => `${i}: {…}`).join(", ") + ' }']);
    for (const id of Object.keys(SCENE.shots)) if (!ids.includes(id)) { const g = guess(id, ids); err(`shots.${id}`, `no shot "${id}" in the script${g ? ` — did you mean "${g}"?` : ""} Script shots: ${ids.join(", ")}`); }
    for (const id of ids) if (!SCENE.shots[id]) err(`shots.${id}`, `missing — every script shot needs an entry (sky + layers)`);
    const colors = (path, v, min, max) => { if (!(Array.isArray(v) && v.length >= min && v.length <= max && v.every(hex))) err(path, `must be an array of ${min}–${max} hex colours, top → bottom, e.g. ["#1f3a68","#f0c39b","#f7e6c0"] (got ${short(v)})`); };
    for (const id of Object.keys(SCENE.shots)) {
      const sh = SCENE.shots[id], at = `shots.${id}`;
      if (!isObj(sh)) { err(at, "must be an object { sky, sun?, layers, title?, … }"); continue; }
      unknown(at, sh, ["sky", "sun", "push", "step", "title", "titles", "titleAt", "seal", "layers", "dur"], "shot");
      if (sh.sky == null) err(`${at}.sky`, 'required: 2–6 hex colours, top → bottom (bokashi), e.g. ["#1f3a68","#f0c39b","#f7e6c0"]'); else colors(`${at}.sky`, sh.sky, 2, 6);
      if (sh.sun != null) {
        if (!isObj(sh.sun)) err(`${at}.sun`, "must be { x, y, r, c? } or { moon: true, phase?: \"full\"|\"crescent\", x, y, r }");
        else { unknown(`${at}.sun`, sh.sun, ["x", "y", "r", "c", "moon", "phase", "vx"], "sun"); for (const k of ["x", "y", "r"]) if (!num(sh.sun[k])) err(`${at}.sun.${k}`, "required number"); if (sh.sun.phase != null && !["full", "crescent"].includes(sh.sun.phase)) err(`${at}.sun.phase`, 'must be "full" or "crescent"'); if (sh.sun.c != null && !hex(sh.sun.c)) err(`${at}.sun.c`, "must be a hex colour"); }
      }
      for (const k of ["push", "step"]) if (sh[k] != null && !num(sh[k])) err(`${at}.${k}`, "must be a number");
      if (sh.push != null && num(sh.push) && (sh.push < 1 || sh.push > 1.2)) err(`${at}.push`, "slow zoom factor must be 1–1.2 (e.g. 1.05)");
      const T = sh.titles || (sh.title ? [{ ...sh.title, seal: sh.seal, at: sh.titleAt }] : []);
      if (sh.titleAt != null) time(`${at}.titleAt`, sh.titleAt);
      if (sh.seal != null && !(Array.isArray(sh.seal) && sh.seal.length === 2 && sh.seal.every((x) => typeof x === "string"))) err(`${at}.seal`, 'must be two short words, e.g. ["เดิน","ทาง"]');
      if (T.length > 2) err(`${at}.titles`, "at most 2 title cartouches per shot");
      T.forEach((t, i) => {
        const p = sh.titles ? `${at}.titles[${i}]` : `${at}.title`;
        if (!isObj(t)) return err(p, "must be { x, y, lines: [\"คำ\",\"คำ\"], size?, lh?, w? }");
        unknown(p, t, ["x", "y", "lines", "size", "lh", "w", "seal", "at"], "title");
        if (!(Array.isArray(t.lines) && t.lines.length >= 1 && t.lines.length <= 5 && t.lines.every((l) => typeof l === "string" && l && [...l].length <= 9))) return err(`${p}.lines`, "must be 1–5 short words (≤ 9 characters each), one word per row: [\"สู่\",\"ภูเขา\",\"ไกล\"]");
        for (const k of ["x", "y", "size", "lh", "w"]) if (t[k] != null && !num(t[k])) err(`${p}.${k}`, "must be a number");
        const lh = t.lh ?? 118, y = t.y ?? 280, h = t.lines.length * lh + 70;
        if (y < 250) err(`${p}.y`, `${y} is above the phone safe area (y ≥ 250)`);
        if (y + h + 110 > 1320) err(`${p}`, `the cartouche (y ${y} → ${y + h + 110} with its seal) runs into the subtitle band at y 1330. Use fewer lines, a smaller lh, or a smaller y`);
        if ((t.x ?? 880) + (t.w ?? 170) / 2 > 960 && y + h > 900) err(`${p}.x`, "the cartouche reaches x > 960 below y 900 (like/comment buttons): move it left");
        if (t.at != null) time(`${p}.at`, t.at);
        if (t.seal != null && !(Array.isArray(t.seal) && t.seal.length === 2)) err(`${p}.seal`, "must be two short words");
      });
      if (!Array.isArray(sh.layers) || !sh.layers.length) { err(`${at}.layers`, "required: an array of layers, painted back → front"); continue; }
      if (sh.layers.length > LIM.layers) err(`${at}.layers`, `at most ${LIM.layers} layers per shot (got ${sh.layers.length})`);
      sh.layers.forEach((L, i) => {
        const p = `${at}.layers[${i}]`;
        if (!isObj(L)) return err(p, "must be an object { t: \"mountain\", … }");
        if (!LAYERS[L.t]) { const g = guess(L.t, Object.keys(LAYERS)); return err(`${p}.t`, `unknown layer type ${short(L.t)}${g ? ` — did you mean "${g}"?` : ""} Valid: ${Object.keys(LAYERS).join(" ")}`); }
        const spec = LAYERS[L.t];
        unknown(p, L, Object.keys({ ...COMMON, ...spec }), `${L.t} layer`);
        for (const [k, kind] of Object.entries({ ...COMMON, ...spec })) {
          const v = L[k]; if (v == null || k === "t") continue;
          const q = `${p}.${k}`;
          if (k === "at" || k === "out") time(q, v);
          else if (kind === "n") { if (!num(v)) err(q, `must be a number (got ${short(v)})`); }
          else if (kind === "b") { if (typeof v !== "boolean") err(q, "must be true or false"); }
          else if (kind === "c") { if (!hex(v)) err(q, `must be a hex colour like "#86a57a" (got ${short(v)})`); }
          else if (kind === "stops") colors(q, v, 2, 5);
          else if (kind === "vs") { if (!(Array.isArray(v) && v.length && v.every((x) => [0, 1, 2].includes(x)))) err(q, "must be a list of wave kinds from 0, 1, 2, e.g. [1,2,0]"); }
          else if (kind === "pts") { if (!(Array.isArray(v) && v.length <= 12 && v.every((a) => Array.isArray(a) && a.length >= 2 && a.every(num)))) err(q, "must be up to 12 points [[x, y, s], …]"); }
          else if (kind === "walk") { if (!(Array.isArray(v) && v.length === 2 && v.every(num))) err(q, "must be [x0, x1] pixel offsets, e.g. [-120, 220]"); }
          else if (kind === "lane") { if (!(num(v) || v === "above" || v === "below")) err(q, 'must be a number, or "above" (figure stands above the subtitle band, feet at y 1300) or "below" (below the band)'); }
          else if (Array.isArray(kind)) { if (!kind.includes(v)) { const g = typeof v === "string" ? guess(v, kind) : null; err(q, `unknown value ${short(v)}${g ? ` — did you mean "${g}"?` : ""} Valid: ${kind.join(", ")}`); } }
        }
        if (LIM.n[L.t] != null && num(L.n) && L.n > LIM.n[L.t]) err(`${p}.n`, `at most ${LIM.n[L.t]} for ${L.t}`);
        if (L.t === "sea" && ((num(L.rows) && L.rows > LIM.rows) || (num(L.crests) && L.crests > LIM.crests))) err(p, `sea: rows ≤ ${LIM.rows}, crests ≤ ${LIM.crests}`);
        const need = { mountain: ["x", "y", "w", "h"], clouds: ["y"], hills: ["y"], mist: ["y"], sea: ["y"], crest: ["x", "y", "s"], bridge: ["x", "y", "w"], lanterns: ["x", "y", "w"], krathong: ["y"] }[L.t] || (HEAD[L.t] || ["pine", "cherry", "palm", "temple", "chedi", "stilthouse", "boat", "longtail"].includes(L.t) ? ["x", "y"] : []);
        for (const k of need) if (L[k] == null && !(L.t === "krathong" && L.pts)) err(`${p}.${k}`, `${L.t} needs ${k}`);
        const s = L.s ?? 1;
        if (HEAD[L.t] && num(L.y) && num(s)) {   // subtitle-band rule: no character head between y 1320 and 1500
          if (bandHit(L.t, L.y, s)) err(p, `the ${L.t}'s head would sit at y ${Math.round(L.y - HEAD[L.t][1] * s)}–${Math.round(L.y - HEAD[L.t][0] * s)}, inside the subtitle band (y 1320–1500). Use y: "above" / y: "below", or move the feet to y ≤ ${Math.round(1320 + HEAD[L.t][0] * s)} or y ≥ ${Math.round(1500 + HEAD[L.t][1] * s)}`);
          if (L.y > 1900) err(`${p}.y`, "feet are off the bottom of the frame (y ≤ 1880)");
        }
      });
    }
    return P;
  }
  window.UKV = { validate, LAYERS, BAND };
})();
// genhaha:ced9e30192bd
