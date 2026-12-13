// validate.js — checks the SCENE data an AI wrote (risograph) and returns a list of plain-language problems (never throws).
// Every message names the bad value, the path to it, a "did you mean" guess and the valid names, so the model can fix the data in one step.
// The page shows the problems on screen (preview_frame / render) instead of a blank frame. Classic script: window.RSV.validate(SCENE, ctx); window.RISOD.expand(SCENE) turns valid data into the kit's shot list.
// ctx = { keys, texts, shotIds, W, H } — W/H are the frame size read from the page (1080x1920 portrait or 1920x1080 landscape).
(function () {
  const PLATES = ["y", "r", "p", "t", "b"], PLATE_TXT = "y r p t b";
  const PALETTES = ["classic", "pinkblue", "yellowteal", "sunset"], PAPERS = ["cream", "white", "kraft", "mint", "blush"];
  const COMMON = { x: "n", y: "n", s: "n", flip: "b", rot: "n", g: "g", in: "t" };
  const P1 = PLATES, MOODS = ["smile", "shock", "flat"];
  const POSES = ["stand", "walk", "run", "wave", "point", "shock", "carry", "sit", "ride", "cheer", "jump", "shrug", "hold"];
  const KINDS = ["kid", "vendor", "uncle", "girl", "man"];
  const PERSON = { kind: KINDS, pose: POSES, walk: "b", amp: "n", cyc: "n", mood: MOODS, top: P1, bot: P1, hair: P1, skin: P1, cap: P1 };
  const RIDER = { kind: KINDS, pose: POSES, s: "n", x: "n", y: "n", mood: MOODS, top: P1, bot: P1, hair: P1, skin: P1 };
  // part → own fields (on top of COMMON). n number, b boolean, t time, g group name, [..] enum, "rider" nested person
  const PARTS = {
    person: PERSON,
    tuktuk: { still: "b", dps: "n" },
    moto: { still: "b", dps: "n", rider: "rider" },
    bus: { still: "b", dps: "n" },
    bicycle: { still: "b", dps: "n", rider: "rider|false" },
    stall: { a: P1, b: P1, fruitIn: "t", sign: "b" },
    shophouse: { c: P1, c2: P1, w: "n", h: "n" },
    tree: { kind: ["mango", "palm"], sway: "n" },
    cat: { pose: ["sit", "walk"], cyc: "n" },
    sun: { r: "n", ang: "n", rays: "b", spin: "n", ink: P1, dot: P1 },
    cloud: { ink: P1, op: "n" },
    birds: {},
    bunting: { n: "n", w: "n", sag: "n", cols: "plates" },
    basket: {},
    fruit: { kind: ["melon", "lemon", "leaf"], r: "n" },
    melon: { r: "n", dps: "n" },
    road: { dash: "b" },
    skyline: { n: "n", gap: "n", x0: "n" },
    sky: { h: "n", ink: P1, dot: P1, op: "n", step: "n", r1: "n" },
    hill: { p: P1, dot: P1 },
    bubble: { w: "n", h: "n", tail: "n", p: P1 },
    confetti: { n: "n", x0: "n", x1: "n", y0: "n", y1: "n", cols: "plates" },
  };
  const NO_XY = { road: 1, skyline: 1, sky: 1, hill: 1, confetti: 1 };   // placed by their own options (y, h …), x is not needed
  const RAW = {   // raw ink shapes: k + own fields
    circle: { cx: "n", cy: "n", r: "n" }, ellipse: { cx: "n", cy: "n", rx: "n", ry: "n", rot: "n" }, rect: { x: "n", y: "n", w: "n", h: "n", rx: "n", rot: "n" },
    poly: { pts: "pts" }, path: { d: "d" }, line: { x1: "n", y1: "n", x2: "n", y2: "n" }, dots: { cx: "n", cy: "n", r: "n", x: "n", y: "n", w: "n", h: "n", step: "n", r0: "n", r1: "n", ang: "n" },
  };
  const RAW_COMMON = { k: "s", p: "pl", s: "n", col: "col", op: "n", ov: "n", in: "t", g: "g" };
  const TEXT = { s: "str", x: "n", y: "n", size: "n", in: "t", p: "pl1", rot: "n", anchor: ["start", "middle", "end"], col: "col", g: "g", weight: [600, 700, 800] };
  const ANIM = { x: "a2", y: "a2", rot: "a2", sc: "a2", t: "t2", cycle: "n", yoyo: "b", ease: "ease", origin: "s" };
  const EASES = ["none", "linear", "power1.in", "power1.out", "power1.inOut", "power2.in", "power2.out", "power2.inOut", "power3.out", "sine.inOut", "back.out(1.7)", "back.out(2.4)", "elastic.out(1,0.35)", "bounce.out"];
  const SHOT_FIELDS = { jitter: "n", paper: "paper", jolt: "jolt", plateAt: "plateAt", items: "items", text: "texts", anims: "anims", slide: "n" };
  const TOP = { palette: "palette", paper: "paper", seed: "n", shots: "shots" };
  const LIMITS = { items: 220, raw: 260, text: 14, shapesPerShot: 2600 };

  const dist = (a, b) => { const m = Array.from({ length: a.length + 1 }, (_, i) => [i]); for (let j = 1; j <= b.length; j++) m[0][j] = j; for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) m[i][j] = Math.min(m[i - 1][j] + 1, m[i][j - 1] + 1, m[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); return m[a.length][b.length]; };
  const near = (v, list) => { const c = list.map((x) => [x, dist(String(v).toLowerCase(), String(x).toLowerCase())]).sort((p, q) => p[1] - q[1])[0]; return c && c[1] <= Math.max(2, Math.ceil(String(v).length / 3)) ? String(c[0]) : null; };
  const guess = (v, list) => { const g = near(v, list); return `${g ? ` Did you mean "${g}"?` : ""} Valid: ${list.join(", ")}.`; };
  const isNum = (v) => typeof v === "number" && isFinite(v);

  function validate(S, ctx) {
    const out = [], push = (m) => { if (out.length < 40) out.push(m); };
    const keys = new Set(ctx.keys || []), texts = ctx.texts || {}, shotIds = ctx.shotIds || [], W = ctx.W || 1080, H = ctx.H || 1920, land = W > H;
    if (!S || typeof S !== "object" || Array.isArray(S)) return ["SCENE must be an object: const SCENE = { shots: { <shotId>: { items: [...], text: [...] } } };"];
    for (const k of Object.keys(S)) if (!(k in TOP)) push(`SCENE.${k}: unknown field.${guess(k, Object.keys(TOP))}`);
    if (S.palette != null && !PALETTES.includes(S.palette)) push(`SCENE.palette "${S.palette}" is not a palette.${guess(S.palette, PALETTES)}`);
    if (S.paper != null && !PAPERS.includes(S.paper)) push(`SCENE.paper "${S.paper}" is not a paper.${guess(S.paper, PAPERS)}`);
    if (S.seed != null && !isNum(S.seed)) push("SCENE.seed must be a number");
    if (!S.shots || typeof S.shots !== "object" || Array.isArray(S.shots)) { push("SCENE.shots must be an object keyed by shot id: { dawn: { items: [...] }, … }"); return out; }
    for (const id of Object.keys(S.shots)) if (shotIds.length && !shotIds.includes(id)) push(`SCENE.shots.${id}: no such shot in the script.${guess(id, shotIds)}`);
    for (const id of shotIds) if (!S.shots[id]) push(`SCENE.shots.${id} is missing — one entry per script shot (${shotIds.join(", ")})`);

    // a time value: number ≥ 0, "start", "end", "@key", "@key:word", "@key.end", optional +0.3 / -0.2 suffix
    const time = (v, path) => {
      if (isNum(v)) { if (v < 0 || v > 120) push(`${path}: time ${v} must be between 0 and 120 seconds from the shot start`); return; }
      if (typeof v !== "string") return push(`${path}: a time is seconds (1.5) or "@key", "@key:word", "@key.end", "end", "start", with an optional +0.3 / -0.2`);
      let s = v; const m = s.match(/^(.*?)([+-]\d*\.?\d+)$/); if (m && m[1]) s = m[1];
      if (s === "end" || s === "start") return;
      if (s[0] !== "@") return push(`${path}: "${v}" is not a time. Use seconds (1.5) or "@key", "@key:word", "@key.end", "end"`);
      s = s.slice(1);
      const endTag = s.endsWith(".end"); if (endTag) s = s.slice(0, -4);
      const [key, word] = s.split(":");
      if (!keys.has(key)) return push(`${path}: line key "${key}" does not exist in the script.${guess(key, [...keys])}`);
      if (word != null && (endTag || !String(texts[key] || "").includes(word))) push(`${path}: the word "${word}" is not in the text of line ${key} ("${texts[key]}") — copy a word exactly as written in the line`);
    };
    const letter = (v, path, one) => {
      if (typeof v !== "string" || !v.length || (one && v.length !== 1) || [...v].some((c) => !PLATES.includes(c))) return push(`${path}: "${v}" is not an ink${one ? "" : " (or a combination such as \"pb\")"}. Inks: ${PLATE_TXT} (y yellow · r red · p pink · t teal · b blue)${one ? "" : "; \"pb\" prints a shape on two plates (overprint)"}`);
    };
    const colour = (v, path) => { if (typeof v === "string" && (/^#[0-9a-fA-F]{6}$/.test(v) || /^mix:[yrptb]{2,4}$/.test(v))) return; push(`${path}: colour must be "#rrggbb" or "mix:pb" (the pre-mixed overprint of those inks), got ${JSON.stringify(v)}`); };
    const fieldCheck = (o, spec, path) => {
      for (const [k, v] of Object.entries(o)) {
        const t = spec[k], p = `${path}.${k}`;
        if (t === undefined) { push(`${p}: unknown field.${guess(k, Object.keys(spec))}`); continue; }
        if (Array.isArray(t)) { if (!t.includes(v)) push(`${p} "${v}" is not valid.${guess(v, t)}`); continue; }
        if (t === "n") { if (!isNum(v)) push(`${p} must be a number, got ${JSON.stringify(v)}`); else if (Math.abs(v) > 20000) push(`${p} = ${v} is far outside the frame`); continue; }
        if (t === "b") { if (typeof v !== "boolean") push(`${p} must be true or false`); continue; }
        if (t === "t") { time(v, p); continue; }
        if (t === "g") { if (typeof v !== "string" || !/^[a-z][a-z0-9]{0,11}$/.test(v)) push(`${p}: group name must be lower-case letters/digits, up to 12 chars (e.g. "bg", "bike")`); continue; }
        if (t === "pl") { letter(v, p, false); continue; }
        if (t === "pl1") { letter(v, p, true); continue; }
        if (t === "plates") { if (!Array.isArray(v) || !v.length || v.length > 6) push(`${p} must be a list of 1-6 ink letters, e.g. ["p","y","t"]`); else v.forEach((c, i) => letter(c, `${p}[${i}]`, true)); continue; }
        if (t === "col") { colour(v, p); continue; }
        if (t === "str") { if (typeof v !== "string" || !v.trim() || v.length > 40) push(`${p} must be a non-empty string of up to 40 characters`); else if (/[<>&]/.test(v)) push(`${p}: no < > & in text`); continue; }
        if (t === "s") { if (typeof v !== "string") push(`${p} must be a string`); continue; }
        if (t === "pts") { if (!Array.isArray(v) || v.length < 3 || v.length > 40 || v.some((q) => !Array.isArray(q) || q.length !== 2 || !q.every(isNum))) push(`${p} must be a list of 3-40 [x, y] points`); continue; }
        if (t === "d") { if (typeof v !== "string" || v.length > 600 || !/^[MmLlHhVvCcSsQqTtAaZz0-9eE.,\s-]+$/.test(v)) push(`${p} must be an SVG path string (letters M L H V C S Q T A Z, numbers, up to 600 chars)`); continue; }
        if (t === "rider") { if (!v || typeof v !== "object") push(`${p} must be an object like { kind: "man" }`); else fieldCheck(v, RIDER, p); continue; }
        if (t === "rider|false") { if (v !== false) { if (!v || typeof v !== "object") push(`${p} must be false or an object like { kind: "kid" }`); else fieldCheck(v, RIDER, p); } continue; }
      }
    };

    const groupsOf = (items) => { const gs = new Set(); (items || []).forEach((it) => { if (!it || typeof it !== "object") return; if (typeof it.g === "string") gs.add(it.g); if (it.part === "road" && it.dash !== false) gs.add("dash"); if (it.part === "skyline" && !it.g) gs.add("bg"); }); return gs; };

    for (const [id, sh] of Object.entries(S.shots)) {
      const P = `SCENE.shots.${id}`;
      if (!sh || typeof sh !== "object" || Array.isArray(sh)) { push(`${P} must be an object { items: [...], text: [...], anims: {...} }`); continue; }
      for (const k of Object.keys(sh)) if (!(k in SHOT_FIELDS)) push(`${P}.${k}: unknown field.${guess(k, Object.keys(SHOT_FIELDS))}`);
      if (sh.jitter != null && (!isNum(sh.jitter) || sh.jitter < 0 || sh.jitter > 8)) push(`${P}.jitter must be 0-8 (px of plate misregistration; 3-4 is normal)`);
      if (sh.paper != null && !PAPERS.includes(sh.paper) && !/^#[0-9a-fA-F]{6}$/.test(sh.paper)) push(`${P}.paper "${sh.paper}" is not a paper.${guess(sh.paper, PAPERS)}`);
      if (sh.slide != null && (!isNum(sh.slide) || sh.slide < 0 || sh.slide > 1)) push(`${P}.slide must be 0-1 seconds`);
      if (sh.jolt != null) { if (!Array.isArray(sh.jolt) || sh.jolt.length > 6) push(`${P}.jolt must be a list of up to 6 { t, amp } (the plates jump out of register at t)`); else sh.jolt.forEach((j, i) => { if (!j || typeof j !== "object") return push(`${P}.jolt[${i}] must be { t, amp }`); time(j.t, `${P}.jolt[${i}].t`); if (!isNum(j.amp) || j.amp < 0 || j.amp > 40) push(`${P}.jolt[${i}].amp must be a number 0-40`); }); }
      if (sh.plateAt != null) { if (!Array.isArray(sh.plateAt) || !sh.plateAt.length || sh.plateAt.length > 5) push(`${P}.plateAt must be 1-5 times (when each ink plate prints; default 0.05, 0.22, 0.4, 0.58, 0.76)`); else sh.plateAt.forEach((t, i) => time(t, `${P}.plateAt[${i}]`)); }
      const items = sh.items;
      if (!Array.isArray(items) || !items.length) { push(`${P}.items must be a non-empty list of parts: [{ part: "sun", x: 540, y: 900, r: 250 }, { part: "person", kind: "vendor", pose: "wave", x: 330, y: 1320 }]`); }
      else {
        if (items.length > LIMITS.items) push(`${P}.items has ${items.length} entries (max ${LIMITS.items})`);
        let raw = 0, people = 0;
        items.forEach((it, i) => {
          const p = `${P}.items[${i}]`;
          if (!it || typeof it !== "object" || Array.isArray(it)) return push(`${p} must be an object { part: "…" } or a raw shape { k: "circle", … }`);
          if (it.part != null) {
            const spec = PARTS[it.part];
            if (!spec) return push(`${p}.part "${it.part}" is not a part.${guess(it.part, Object.keys(PARTS))}`);
            const { part, ...rest } = it;
            fieldCheck(rest, { ...COMMON, ...spec }, p);
            if (!NO_XY[it.part] && (!isNum(it.x) || !isNum(it.y))) push(`${p} (${it.part}) needs x and y — x is the centre of its feet, y the ground line`);
            if (it.part === "person" || it.part === "cat") people++;
            if (it.part === "person" && it.s != null && (it.s < 0.3 || it.s > 3)) push(`${p}.s = ${it.s}: people look right between 0.7 and 1.6`);
            if ((it.part === "road" || it.part === "hill") && isNum(it.y) && (it.y > H - 120 || it.y < H * 0.3)) push(`${p} (${it.part}) y = ${it.y}: the ground line must sit between y ${Math.round(H * 0.3)} and ${H - 120} in this ${W}x${H} frame (about ${Math.round(H * 0.66)}-${Math.round(H * 0.74)} is normal)`);
            if (it.part === "sun" && !isNum(it.r)) push(`${p} (sun) needs r (radius, 100-300)`);
            if (it.part === "fruit" && !it.kind) push(`${p} (fruit) needs kind: melon | lemon | leaf`);
            if (!land && (it.y > H + 400 || it.x > W + 800 || it.x < -800)) push(`${p}: x/y (${it.x}, ${it.y}) is far outside the ${W}x${H} frame`);
          } else if (it.k != null) {
            raw++;
            const spec = RAW[it.k];
            if (!spec) return push(`${p}.k "${it.k}" is not a shape.${guess(it.k, Object.keys(RAW))}`);
            fieldCheck(it, { ...RAW_COMMON, ...spec }, p);
            const need = { circle: ["cx", "cy", "r"], ellipse: ["cx", "cy", "rx", "ry"], rect: ["x", "y", "w", "h"], poly: ["pts"], path: ["d"], line: ["x1", "y1", "x2", "y2"], dots: [] }[it.k];
            for (const f of need) if (it[f] == null) push(`${p} (${it.k}) needs ${f}`);
            if (it.k === "dots" && !((isNum(it.cx) && isNum(it.cy) && isNum(it.r)) || (isNum(it.x) && isNum(it.y) && isNum(it.w) && isNum(it.h)))) push(`${p} (dots) needs cx, cy, r (round) or x, y, w, h (box)`);
            if (it.k === "dots" && isNum(it.step) && it.step < 14) push(`${p}.step must be at least 14 (smaller makes thousands of dots)`);
            if (it.p == null) push(`${p} needs p: the ink plate letter(s) (y r p t b; "pb" = overprint)`);
          } else push(`${p} needs "part" (${Object.keys(PARTS).join(", ")}) or a raw shape "k" (${Object.keys(RAW).join(", ")})`);
        });
        if (raw > LIMITS.raw) push(`${P}: ${raw} raw shapes (max ${LIMITS.raw}) — use parts`);
        if (people > 6) push(`${P}: ${people} people/cats in one shot is too busy for a poster look (max 6)`);
      }
      if (sh.text != null) {
        if (!Array.isArray(sh.text) || sh.text.length > LIMITS.text) push(`${P}.text must be a list of up to ${LIMITS.text} words/labels`);
        else sh.text.forEach((tx, i) => {
          const p = `${P}.text[${i}]`;
          if (!tx || typeof tx !== "object") return push(`${p} must be { s, x, y, size?, in? }`);
          fieldCheck(tx, TEXT, p);
          if (tx.s == null || !isNum(tx.x) || !isNum(tx.y)) push(`${p} needs s (the words), x and y (baseline)`);
          if (tx.size != null && (tx.size < 40 || tx.size > 320)) push(`${p}.size = ${tx.size}: use 60-260`);
          if (isNum(tx.y) && isNum(tx.size)) {
            if (!land && (tx.y < 250 + tx.size * 0.8 || tx.y > 1500)) push(`${p}: baseline y ${tx.y} puts the text outside the safe area y 250-1520 (cap height ≈ 0.8 x size, so y must be between ${Math.round(250 + tx.size * 0.8)} and 1500)`);
            if (!land && tx.x > 960 && tx.y > 900) push(`${p}: text right of x 960 below y 900 hides under the like/comment buttons`);
            if (land && (tx.y < 60 + tx.size * 0.8 || tx.y > 800)) push(`${p}: 16:9 baseline y ${tx.y} is outside y ${Math.round(60 + tx.size * 0.8)}-800 (subtitles start at y 860)`);
            const em = [...(tx.s || "")].reduce((a, c) => a + (/[\u0E31\u0E34-\u0E3A\u0E47-\u0E4E]/.test(c) ? 0 : /[\u0E00-\u0E7F]/.test(c) ? 0.42 : c === " " ? 0.25 : /[!.,~?:;'|]/.test(c) ? 0.3 : 0.58), 0);   // Kanit ExtraBold: Thai base letters ≈ 0.42 em, marks 0
            const half = (em * tx.size) / 2, lo = tx.x - (tx.anchor === "start" ? 0 : tx.anchor === "end" ? half * 2 : half), hi = lo + half * 2;
            if (lo < (land ? 90 : 40) || hi > (land ? 1830 : 1040)) push(`${p}: "${tx.s}" at size ${tx.size} is about ${Math.round(half * 2)} px wide and runs off the frame (x ${Math.round(lo)}-${Math.round(hi)}) — smaller size or shorter words`);
          }
        });
      }
      if (sh.anims != null) {
        const gs = groupsOf(items); (sh.text || []).forEach((tx) => tx && tx.g && gs.add(tx.g));
        if (typeof sh.anims !== "object" || Array.isArray(sh.anims)) push(`${P}.anims must be an object keyed by group name: { sun: { y: [320, 0], t: [0.1, 1.7] } }`);
        else for (const [g, a] of Object.entries(sh.anims)) {
          const p = `${P}.anims.${g}`;
          if (!gs.has(g)) push(`${p}: no item in this shot has g: "${g}".${guess(g, [...gs])} (set g on the parts that should move together)`);
          if (!a || typeof a !== "object") { push(`${p} must be { x?: [from, to], y?, rot?, sc?, t: [start, end], cycle?, yoyo?, ease? }`); continue; }
          for (const [k, v] of Object.entries(a)) {
            const t = ANIM[k], q = `${p}.${k}`;
            if (!t) { push(`${q}: unknown field.${guess(k, Object.keys(ANIM))}`); continue; }
            if (t === "a2") { if (!Array.isArray(v) || v.length !== 2 || !v.every(isNum)) push(`${q} must be [from, to] numbers`); }
            else if (t === "t2") { if (!Array.isArray(v) || v.length !== 2) push(`${q} must be [start, end] times`); else v.forEach((x, j) => time(x, `${q}[${j}]`)); }
            else if (t === "n") { if (!isNum(v) || v <= 0 || v > 30) push(`${q} must be a number of seconds (0-30)`); }
            else if (t === "b") { if (typeof v !== "boolean") push(`${q} must be true or false`); }
            else if (t === "ease") { if (!EASES.includes(v) && !(typeof v === "string" && /^(back|elastic)\.(out|in|inOut)\([0-9., ]{1,12}\)$/.test(v))) push(`${q} "${v}" is not an ease.${guess(v, EASES)}`); }
            else if (t === "s") { if (typeof v !== "string" || !/^[-0-9. ]+$/.test(v)) push(`${q} must be "x y" numbers`); }
          }
        }
      }
    }
    return out;
  }

  // ---- valid SCENE → the kit's shot list (RISO_SCENE) ----
  const colv = (v) => (typeof v === "string" && v.startsWith("mix:") ? RISO.mix(v.slice(4)) : v);
  function expand(S, ctx) {
    const W = ctx.W, H = ctx.H, P = RISOP;
    RISO.use({ palette: S.palette || "classic", paper: S.paper || "cream", frame: [W, H] });
    const shots = Object.keys(S.shots).map((id) => {
      const sh = S.shots[id], shapes = [];
      (sh.items || []).forEach((it) => {
        if (it.part) {
          const { part, ...o } = it;
          if (o.rider && typeof o.rider === "object") o.rider = { ...o.rider };
          if (part === "fruit") shapes.push(...P.fruit(o.kind, o));
          else shapes.push(...P[part](o));
        } else shapes.push({ ...it, ...(it.col ? { col: colv(it.col) } : {}) });
      });
      return { id, jitter: sh.jitter, paper: sh.paper, jolt: sh.jolt, plateAt: sh.plateAt, slide: sh.slide, anims: sh.anims, shapes,
        text: (sh.text || []).map((t) => ({ ...t, ...(t.col ? { col: colv(t.col) } : {}) })) };
    });
    return { w: W, h: H, seed: S.seed || 7, shots, _count: shots.map((s) => s.shapes.length) };
  }
  window.RSV = { validate, LIMITS };
  window.RISOD = { expand };
})();
// genhaha:ae6fb57172bc
