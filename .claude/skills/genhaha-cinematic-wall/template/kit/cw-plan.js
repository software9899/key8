// cw-plan.js — cinematic-wall: turns the DATA in scene.js (CW_SCENE) + the voice timing into a film plan:
// items with world positions and times, camera keys, spotlight keys, shakes and sound cues.
// Pure: no DOM, no canvas. Runs in the page (cw-kit.js draws the plan) and in node (tools/cw-sync.mjs → SFX cues).
// Port of the scene layer of cinematic-skill (MIT, github.com/Moh4696/cinematic-skill): one camera, one wall.
//
// World units: 4K px at zoom 1 (a 1920×1080 frame at zoom 1 shows 3840×2160 world px).
// Times (strings): "a1" line a1 starts · "a1>" it ends · "a1@คำ" that word is spoken (#2 = 2nd time) · "+0.3" / "-0.2"
//                  suffix · "end" · a number = seconds.
(function (root) {
  const CW = root.CWPLAN = {};

  // ---------------------------------------------------------------- constants (shared with cw-kit.js / cw-validate.js)
  CW.COLORS = { red: [176, 24, 20], rust: [186, 86, 52], mustard: [222, 176, 52], yellow: [246, 206, 46], teal: [112, 178, 182],
    ink: [40, 30, 22], cream: [239, 230, 212], white: [246, 243, 236], black: [14, 12, 10], blue: [70, 120, 200], green: [70, 140, 90],
    pink: [226, 120, 156], orange: [230, 128, 40], purple: [112, 78, 150] };
  CW.LOOKS = {
    wall: { board: "cork", bg: [12, 9, 7], grain: 0.026, vignette: 0.75, dim: [6, 4, 3], ink: "light" },
    slate: { board: "slate", bg: [8, 10, 12], grain: 0.024, vignette: 0.7, dim: [6, 4, 3], ink: "light" },
    charcoal: { board: "charcoal", bg: [9, 9, 9], grain: 0.03, vignette: 0.75, dim: [6, 4, 3], ink: "light" },
    paper: { board: "paper", bg: [220, 216, 208], grain: 0.022, vignette: 0.45, dim: [70, 64, 58], ink: "dark" },
    studio: { board: "studio", bg: [214, 212, 208], grain: 0.012, vignette: 0.32, dim: [96, 92, 88], ink: "dark" },
    blueprint: { board: "blueprint", bg: [12, 30, 60], grain: 0.02, vignette: 0.6, dim: [4, 10, 24], ink: "light" },
    night: { board: "night", bg: [7, 9, 15], grain: 0.022, vignette: 0.8, dim: [2, 3, 8], ink: "light" },
    // v2 looks (data presets: a texture + colours; no new files)
    office: { board: "office", bg: [190, 198, 206], grain: 0.012, vignette: 0.28, dim: [96, 106, 118], ink: "dark" },        // light grey-blue felt pin board: bright, business, product
    casefile: { board: "casefile", bg: [196, 166, 112], grain: 0.02, vignette: 0.5, dim: [74, 54, 28], ink: "dark" },     // manila folder: investigation file, biography
    graphpaper: { board: "graphpaper", bg: [232, 230, 220], grain: 0.014, vignette: 0.3, dim: [92, 100, 108], ink: "dark" }, // light grid: science, how-it-works, money
    cyanotype: { board: "cyanotype", bg: [14, 78, 132], grain: 0.018, vignette: 0.55, dim: [3, 22, 48], ink: "light" },       // bright blueprint (blueprint is the dark one)
    velvet: { board: "velvet", bg: [34, 8, 14], grain: 0.02, vignette: 0.72, dim: [14, 2, 6], ink: "light" },                // deep burgundy felt: luxury, brand, fashion
  };
  // grades: how photos are toned when loaded (cw-kit.js grade()). natural leaves colour alone.
  CW.GRADES = ["sepia", "bw", "natural", "duotone", "cold", "warm-film", "noir"];
  CW.NOTE_COLORS = { yellow: [250, 222, 96], pink: [248, 170, 190], blue: [160, 206, 240], green: [176, 222, 150], orange: [248, 184, 96], white: [246, 243, 236] };
  CW.PLATE_STYLES = ["dymo", "brass", "tag", "badge"];
  CW.LIST_MARKS = ["dot", "check", "cross", "number", "dash"];
  CW.PHOTO_FRAMES = ["border", "polaroid", "tape", "clip"];
  CW.ART_FRAMES = ["none", "tape", "pin", "paper"];   // art: nothing behind the drawing (default) · two tape strips · a pin · a paper backing with a border
  CW.ART_SRC = /^assets\/(?:user\/[A-Za-z0-9_-]{1,60}\.(?:svg|png|webp|jpe?g)|(?:photos|gen)\/[^\/\\]+\.(?:png|webp|jpe?g))$/;   // .svg only from assets/user/ (add_svg: sanitised); png / webp keep their alpha
  CW.LAYOUTS = ["free", "row", "column", "grid", "ring", "timeline", "stack", "scatter"];
  CW.END_MODES = ["wall", "last", "hero"];   // or an item / cluster id
  CW.HOOK_POS = ["top-left", "top-right", "top", "center", "low"];
  CW.MAP_LOOKS = {
    period: { sheet: [232, 224, 204], water: [196, 206, 196], land: [222, 206, 172], border: [128, 96, 64], other: [214, 204, 182], frame: [110, 86, 60] },
    explainer: { sheet: [236, 233, 226], water: [112, 178, 182], land: [188, 184, 176], border: [178, 170, 158], other: [222, 218, 210], frame: [60, 58, 56] },
    night: { sheet: [22, 28, 40], water: [12, 18, 30], land: [44, 56, 74], border: [96, 120, 150], other: [32, 40, 54], frame: [90, 110, 140] },
  };
  CW.TYPES = ["photo", "doc", "card", "text", "counter", "stamp", "pen", "string", "marker", "pin", "route", "fill", "dots", "note", "receipt", "headline", "timeline", "plate", "list", "redact", "art"];
  CW.FLOW = ["photo", "doc", "card", "text", "counter", "note", "receipt", "headline", "timeline", "plate", "list", "art"];   // items a cluster `layout` places (when they have no x / y / on / place)
  CW.PEN_KINDS = ["ellipse", "underline", "strike", "arrow", "highlight"];
  CW.FONTS = ["cond", "label", "serif", "serifb", "mono", "hand"];
  // engine cue kind → library/sfx name (sfx.mjs) and gain factor
  CW.SFX_MAP = { pop: ["pop", 0.7], slide: ["cloth_tear", 0.35], whoosh: ["whoosh", 0.8], marker: ["quill", 0.8], pencil: ["quill", 0.7],
    stamp: ["stamp", 1.0], impact: ["thud", 0.9], ticks: ["tick", 0.7], shimmer: ["sparkle", 0.6], riser: ["riser", 0.8], boom: ["boom", 0.9] };

  // ---------------------------------------------------------------- math
  const clamp = (x, a = 0, b = 1) => (x < a ? a : x > b ? b : x);
  CW.clamp = clamp;
  CW.ramp = (t, t0, d) => (d > 0 ? clamp((t - t0) / d) : t >= t0 ? 1 : 0);
  CW.easeOut = (x) => 1 - (1 - clamp(x)) ** 3;
  CW.easeInOut = (x) => { x = clamp(x); return x * x * (3 - 2 * x); };
  CW.easeBack = (x, s = 1.4) => { x = clamp(x) - 1; return 1 + x * x * ((s + 1) * x + s); };
  CW.rng = (seed) => { let s = (seed >>> 0) || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; };
  CW.rot = (cx, cy, dx, dy, deg) => { const r = (deg * Math.PI) / 180; return [cx + dx * Math.cos(r) - dy * Math.sin(r), cy + dx * Math.sin(r) + dy * Math.cos(r)]; };
  CW.hash = (s) => { let h = 2166136261; for (const c of String(s)) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; };

  // Monotone cubic (Fritsch-Carlson): no overshoot, keeps drifting through a monotone run of keys
  CW.Spline = function (keys) {
    keys = keys.slice().sort((a, b) => a[0] - b[0]);
    const T = keys.map((k) => k[0]), V = keys.map((k) => k[1]), n = keys.length;
    const d = []; for (let i = 0; i < n - 1; i++) d.push((V[i + 1] - V[i]) / Math.max(1e-9, T[i + 1] - T[i]));
    const m = new Array(n).fill(0);
    if (n > 1) { m[0] = d[0]; m[n - 1] = d[n - 2]; }
    for (let i = 1; i < n - 1; i++) m[i] = d[i - 1] * d[i] <= 0 ? 0 : (d[i - 1] + d[i]) / 2;
    for (let i = 0; i < n - 1; i++) {
      if (d[i] === 0) { m[i] = m[i + 1] = 0; continue; }
      const a = m[i] / d[i], b = m[i + 1] / d[i], s = a * a + b * b;
      if (s > 9) { const k = 3 / Math.sqrt(s); m[i] = k * a * d[i]; m[i + 1] = k * b * d[i]; }
    }
    return (t) => {
      if (t <= T[0]) return V[0];
      if (t >= T[n - 1]) return V[n - 1];
      let i = 0; while (i < n - 2 && T[i + 1] <= t) i++;
      const h = T[i + 1] - T[i], u = (t - T[i]) / h;
      return (2 * u ** 3 - 3 * u ** 2 + 1) * V[i] + (u ** 3 - 2 * u ** 2 + u) * h * m[i] + (-2 * u ** 3 + 3 * u ** 2) * V[i + 1] + (u ** 3 - u ** 2) * h * m[i + 1];
    };
  };

  // clusters may be a list [{ id, … }] or an object { <id>: { … } } (MCP: key the chapter clusters by the script's shot ids)
  CW.clusters = (S) => (Array.isArray(S && S.clusters) ? S.clusters : Object.entries((S && S.clusters) || {}).map(([id, c]) => Object.assign({ id }, c)));

  // ---------------------------------------------------------------- timing
  // lines: [{ key, text, start, end, chars }] from CAPTIONS (+ TTS_TIMING); duration = voice length
  CW.timeline = function (captions, tts) {
    const chars = (tts && tts.chars) || [];
    const lines = (captions || []).map((c, i) => {
      const ch = tts && tts.chunks && tts.chunks[i];
      const text = String(c.text || "").replace(/[\[\]]/g, "");
      return { key: c.key, text, start: +(ch ? ch.start : c.start) || 0, end: +(ch ? (ch.said ?? ch.end) : c.end) || 0,
               chars: chars[i] && chars[i].length === text.length ? chars[i] : null };
    });
    const duration = (tts && tts.duration) || (lines.length ? lines[lines.length - 1].end + 2 : 10);
    return { lines, duration, byKey: Object.fromEntries(lines.map((l) => [l.key, l])) };
  };

  // parse a time string → seconds; throws with a readable message
  CW.time = function (v, TL) {
    if (v == null) return null;
    if (typeof v === "number") return v;
    let s = String(v).trim(), off = 0;
    const m = s.match(/^(.*?)([+-]\d+(?:\.\d+)?)$/);
    if (m && m[1] !== "") { s = m[1].trim(); off = +m[2]; }
    if (/^-?\d+(\.\d+)?$/.test(s)) return +s + off;
    if (s === "end") return TL.duration + off;
    if (s === "start") return off;
    let key = s, word = null, nth = 1, endOf = false;
    if (s.includes("@")) { [key, word] = s.split("@"); const h = word.match(/^(.*)#(\d+)$/); if (h) { word = h[1]; nth = +h[2]; } }
    if (key.endsWith(">")) { key = key.slice(0, -1); endOf = true; }
    const L = TL.byKey[key];
    if (!L) throw new Error(`time "${v}": no caption key "${key}"`);
    if (endOf) return L.end + off;
    if (!word) return L.start + off;
    let idx = -1, from = 0;
    for (let k = 0; k < nth; k++) { idx = L.text.indexOf(word, from); if (idx < 0) break; from = idx + 1; }
    if (idx < 0) throw new Error(`time "${v}": "${word}" is not in line ${key} ("${L.text}")`);
    const t = L.chars ? L.chars[idx] : L.start + ((L.end - L.start) * idx) / Math.max(1, L.text.length);
    return t + off;
  };

  // ---------------------------------------------------------------- sizes
  const textW = (text, size, font) => String(text).length * size * (font === "cond" ? 0.5 : font === "mono" ? 0.6 : font === "serifb" ? 0.47 : 0.58);
  CW.textW = textW;

  let PORTRAIT = false;   // set by plan(): layouts and the timeline item adapt to a tall frame
  // photo border: [side/top border, extra bottom] (polaroid has a thick bottom; paper clippings have none)
  const photoB = (it, w, h) => (it.paper ? [0, 0] : it.frame === "polaroid" ? [0.045 * Math.min(w, h), 0.17 * w] : [0.035 * Math.min(w, h), 0]);
  // art: the drawing's own box (w, or fitted inside w × h), and its paper border (only frame: "paper")
  const artBox = (it, a) => { const w = it.w || 2400; if (it.h) { const iw = Math.min(w, it.h * a); return [iw, iw / a]; } return [w, w / a]; };
  const artB = (it, w, h) => (it.frame === "paper" ? [0.035 * Math.min(w, h), 0] : [0, 0]);
  const lineCount = (text, size, w, font) => Math.max(1, Math.ceil(textW(text, size, font) / Math.max(1, w)));
  CW.dims = {
    note: (it) => { const w = it.w || 1500; return [w, it.h || Math.round(w * 0.95)]; },
    receipt: (it) => { const base = 560 + 170 * (it.rows || []).length + (it.total ? 330 : 0); return [it.w || 1700, it.h || Math.round(base + (it.barcode === false ? 200 : 420))]; },
    headline: (it) => { const w = it.w || 3400, sz = it.size || 210; return [w, it.h || Math.round(sz * 0.9 + lineCount(it.text || "", sz, w * 0.88, "serifb") * sz * 1.22 + (it.sub ? sz * 0.7 : 0) + sz * 0.5)]; },
    timeline: (it) => { const v = it.vertical ?? PORTRAIT; return [it.w || (v ? 2600 : 5200), it.h || (v ? 4400 : 1100)]; },
    plate: (it) => { const sz = it.size || 220, f = it.style === "tag" || it.style === "badge" ? 1.25 : 1; return [Math.max(textW(it.text || "", sz, "cond") * f, it.sub ? textW(it.sub, sz * 0.45, "cond") : 0) + sz * 1.5, Math.round(sz * (it.style === "badge" ? 2.8 : it.sub ? 2.3 : 1.7))]; },
    list: (it) => { const w = it.w || 2300, sz = it.size || Math.round(w * 0.048), n = (it.items || []).length; return [w, it.h || Math.round(sz * 1.6 + (it.title ? sz * 1.9 : 0) + sz * 1.75 * n + sz * 0.8)]; },
  };

  // natural size of an item before placement (w, h in world units); aspects: { src: w/h }
  function itemSize(it, aspects) {
    switch (it.type) {
      case "photo": { const a = aspects[it.src] || it.aspect || 0.75, w = it.w || 2000, h = w / a, [b, bb] = photoB(it, w, h); return [w + 2 * b, h + 2 * b + bb + (it.label ? 260 : 0)]; }
      case "art": { const a = aspects[it.src] || it.aspect || 1, [iw, ih] = artBox(it, a), [b, bb] = artB(it, iw, ih); return [iw + 2 * b, ih + 2 * b + bb + (it.label ? 260 : 0)]; }
      case "doc": return [it.w || 2400, it.h || 3100];
      case "card": return [it.w || 2400, it.h || 1500];
      case "text": return [textW(it.text, it.size || 300, it.font || "cond"), (it.size || 300) * 1.1];
      case "counter": return [textW((it.prefix || "") + it.value + (it.suffix || ""), it.size || 700, "cond") * 1.1, (it.size || 700) * 1.5];
      case "stamp": return [textW(it.text, it.size || 260, "cond") + (it.size || 260) * 0.84, (it.size || 260) * 1.55];
      default: return CW.dims[it.type] ? CW.dims[it.type](it) : [0, 0];
    }
  }

  // ---------------------------------------------------------------- layouts
  // cluster.layout (or SCENE.layout) places the "flow" items that have no x / y / on / place:
  //   row · column · grid (cols) · ring (hub = item id in the middle) · timeline (alternating above / below an axis) · stack (a pile) · scatter
  // → { [itemIndex]: { x, y, rot? }, axis? }. Explicit x / y always win, so every old scene is unchanged.
  const isFlow = (it) => CW.FLOW.includes(it.type) && !it.behind && it.x == null && it.y == null && !it.on && !it.place;
  function layoutOffsets(cl, aspects, mode) {
    mode = cl.layout || mode;
    if (!mode || mode === "free") return null;
    if (PORTRAIT && mode === "row") mode = "column";   // a row of heroes is a thin strip in a tall frame: stack them
    const flow = []; (cl.items || []).forEach((it, k) => { if (isFlow(it)) { const [w, h] = itemSize(it, aspects); flow.push({ k, it, w, h, ay: it.type === "text" ? 0.35 * (it.size || 300) : it.type === "counter" ? 0.3 * (it.size || 700) : 0 }); } });
    if (!flow.length) return null;
    const out = {}, n = flow.length, pad = cl.pad ?? 260, set = (f, x, y, rot) => { out[f.k] = { x: Math.round(x), y: Math.round(y + f.ay), rot }; };
    let axis = null;
    if (mode === "row" || mode === "column") {
      const horiz = mode === "row", sz = (f) => (horiz ? f.w : f.h), total = flow.reduce((a, f) => a + sz(f), 0) + pad * (n - 1);
      let c = -total / 2; for (const f of flow) { const mid = c + sz(f) / 2; set(f, horiz ? mid : 0, horiz ? 0 : mid); c += sz(f) + pad; }
    } else if (mode === "grid") {
      const cols = Math.max(1, cl.cols || (PORTRAIT ? (n <= 3 ? 1 : 2) : Math.ceil(Math.sqrt(n)))), rows = Math.ceil(n / cols), cw = Array(cols).fill(0), rh = Array(rows).fill(0);
      flow.forEach((f, i) => { cw[i % cols] = Math.max(cw[i % cols], f.w); rh[(i / cols) | 0] = Math.max(rh[(i / cols) | 0], f.h); });
      const tw = cw.reduce((a, b) => a + b, 0) + pad * (cols - 1), th = rh.reduce((a, b) => a + b, 0) + pad * (rows - 1);
      flow.forEach((f, i) => { const c = i % cols, r = (i / cols) | 0; set(f, -tw / 2 + cw.slice(0, c).reduce((a, b) => a + b + pad, 0) + cw[c] / 2, -th / 2 + rh.slice(0, r).reduce((a, b) => a + b + pad, 0) + rh[r] / 2); });
    } else if (mode === "ring") {
      const hub = cl.hub ? flow.find((f) => f.it.id === cl.hub) : null, ring = flow.filter((f) => f !== hub), m = ring.length;
      const big = Math.max(...ring.map((f) => Math.max(f.w, f.h)), 1), R = Math.max(big * 0.95 + (hub ? Math.max(hub.w, hub.h) * 0.5 : 0), (ring.reduce((a, f) => a + Math.max(f.w, f.h), 0) + pad * m) / (2 * Math.PI));
      if (hub) set(hub, 0, 0);
      ring.forEach((f, i) => { const a = -Math.PI / 2 + (2 * Math.PI * i) / Math.max(1, m); set(f, Math.cos(a) * R * 1.3, Math.sin(a) * R); });
    } else if (mode === "timeline") {
      if (PORTRAIT) {   // a vertical axis on the left, items stacked down it
        const total = flow.reduce((a, f) => a + f.h, 0) + pad * 0.6 * (n - 1), maxw = Math.max(...flow.map((f) => f.w));
        let c = -total / 2; flow.forEach((f) => { set(f, 250, c + f.h / 2); c += f.h + pad * 0.6; });
        axis = { vertical: true, x0: -maxw / 2 - 150, y0: -total / 2 - 300, y1: total / 2 + 300, ticks: flow.map((f) => f.k) };
      } else {
        const step = pad * 0.5, total = flow.reduce((a, f) => a + f.w, 0) + step * (n - 1), maxh = Math.max(...flow.map((f) => f.h));
        let c = -total / 2; flow.forEach((f, i) => { const mid = c + f.w / 2, up = i % 2 === 0; set(f, mid, (up ? -1 : 1) * (f.h / 2 + 150)); c += f.w + step; });
        axis = { x0: -total / 2 - 400, x1: total / 2 + 400, y: 0, ticks: flow.map((f) => f.k), maxh };
      }
    } else if (mode === "stack") {
      const rots = [-3.5, 2.5, -1.5, 4, -2.5, 1.5];
      flow.forEach((f, i) => set(f, (i - (n - 1) / 2) * (cl.step ?? 330), (i - (n - 1) / 2) * (cl.step ?? 330) * 0.62, rots[i % rots.length]));
    } else if (mode === "scatter") {
      const r = CW.rng(CW.hash(cl.id || "c") + 5), big = Math.max(...flow.map((f) => Math.max(f.w, f.h))), R = big * Math.sqrt(n) * 0.62;
      flow.forEach((f, i) => { const a = i * 2.399 + r() * 0.5, rr = Math.sqrt((i + 0.5) / n) * R; set(f, Math.cos(a) * rr * 1.35, Math.sin(a) * rr, +(r() * 8 - 4).toFixed(1)); });
    }
    return { offs: out, axis };
  }

  CW.layoutOffsets = layoutOffsets;

  // ---------------------------------------------------------------- map
  // map: { center: [lat, lon], span: degrees of longitude across the sheet, w, h, look, places: { name: [lat, lon] } }
  CW.mapProj = function (mp, ox, oy) {
    const [lat0, lon0] = mp.center, w = mp.w || 9000, h = mp.h || Math.round(w * 0.72), span = mp.span || 20;
    const c = Math.cos((lat0 * Math.PI) / 180), k = w / (span * c);
    const f = (lat, lon) => [ox + (lon - lon0) * c * k, oy - (lat - lat0) * k];
    f.box = [ox - w / 2, oy - h / 2, ox + w / 2, oy + h / 2]; f.k = k; f.c = c; f.lat0 = lat0; f.lon0 = lon0;
    return f;
  };

  // ---------------------------------------------------------------- the plan
  // frame: { W, H, presenter: "right"|"left"|"none"|"bottom" }
  CW.plan = function (SCENE, TL, aspects, frame) {
    aspects = aspects || {};
    const W = frame.W || 1920, H = frame.H || 1080, portrait = H > W; PORTRAIT = portrait;
    const s = Math.max(W, H) / 3840;                     // screen px per world unit at zoom 1
    const look = CW.LOOKS[SCENE.look || "wall"] || CW.LOOKS.wall;
    const presenter = SCENE.presenter || frame.presenter || "none";
    // where a hero sits on screen (fractions): away from the presenter, a little above the subtitles
    // portrait: `subTop` (px, where the subtitles start; default 1300, 980 with a presenter) moves the hero aim and the zoom budget so heroes sit above the subtitles
    const subTop = portrait && SCENE.subTop != null ? SCENE.subTop : null;
    const aim = portrait ? (subTop != null ? [0.5, CW.clamp((0.1 * H + subTop - 80) / 2 / H, 0.2, 0.5)] : presenter === "none" ? [0.5, 0.36] : [0.5, 0.33]) : presenter === "right" ? [0.38, 0.44] : presenter === "left" ? [0.62, 0.44] : [0.5, 0.45];
    const pvf = subTop != null ? CW.clamp((subTop - 0.1 * H - 80) / H / 0.62, 0.4, 1.05) : presenter !== "none" ? 0.75 : 0.82;   // portrait height budget factor
    const T = (v, dflt) => (v == null ? dflt : CW.time(v, TL));
    const items = [], byId = {}, cues = [], shakes = [], clusters = [];
    const gap = SCENE.gap || 1500;
    let cursor = 0;
    const down = SCENE.flow === "down" || (SCENE.flow === "auto" && portrait);   // flow: "auto" = clusters run left to right in 16:9, top to bottom in 9:16

    // pass 1: clusters → origins (left to right unless `at: [x, y]`)
    for (const [ci, cl] of CW.clusters(SCENE).entries()) {
      const id = cl.id || `c${ci + 1}`;
      let w = 0, h = 0, map = null;
      if (cl.map) { w = cl.map.w || 9000; h = cl.map.h || Math.round(w * 0.72); }
      const lay = layoutOffsets(cl, aspects, SCENE.layout);
      const bd0 = cl.backdrop ? Object.assign({}, cl.backdrop, { type: "art", behind: true }) : null;   // a drawn scene behind the cluster's items
      for (const [k, it] of (cl.items || []).entries()) {
        if (it.on || (it.from && it.type !== "counter")) continue;
        const [iw, ih] = itemSize(it, aspects), o = lay && lay.offs[k];
        w = Math.max(w, Math.abs(o ? o.x : it.x || 0) * 2 + iw); h = Math.max(h, Math.abs(o ? o.y : it.y || 0) * 2 + ih);
      }
      w = Math.max(w, 1600); h = Math.max(h, 1600);
      if (bd0) { if (!bd0.w) bd0.w = Math.round(Math.max(w, 2400) * 1.12); const [bw, bh] = itemSize(bd0, aspects); w = Math.max(w, Math.abs(bd0.x || 0) * 2 + bw); h = Math.max(h, Math.abs(bd0.y || 0) * 2 + bh); }
      let ox, oy;
      if (cl.at) [ox, oy] = cl.at;
      else if (down) { oy = cursor + h / 2 + (ci ? gap : 0); ox = cl.dx || 0; }   // 9:16: the wall runs top to bottom
      else { ox = cursor + w / 2 + (ci ? gap : 0); oy = cl.dy || 0; }
      cursor = Math.max(cursor, down && !cl.at ? oy + h / 2 : ox + w / 2);
      if (cl.map) map = CW.mapProj(cl.map, ox, oy);
      clusters.push({ id, ox, oy, w, h, map, src: cl, lay, bd: bd0 });
      byId[id] = { kind: "cluster", x: ox, y: oy, w, h };
    }
    const mapOf = (name) => { for (const c of clusters) if (c.map && c.src.map.places && c.src.map.places[name]) return c; return null; };

    // a point: [x, y] · "itemId" · "map:Place" · { on, fx, fy, dx, dy, place }
    const point = (ref, cl) => {
      if (Array.isArray(ref)) return [ref[0] + (cl ? cl.ox : 0), ref[1] + (cl ? cl.oy : 0)];
      if (typeof ref === "string") {
        if (ref.startsWith("map:")) return point({ place: ref.slice(4) }, cl);
        const o = byId[ref]; if (!o) throw new Error(`no item or cluster "${ref}"`);
        return o.kind === "photo" || o.kind === "doc" ? CW.rot(o.x, o.y, 0, -o.h / 2 + 40, o.rot || 0) : [o.x, o.y];
      }
      if (ref && ref.place) {
        const c = mapOf(ref.place); if (!c) throw new Error(`no map place "${ref.place}"`);
        const [lat, lon] = c.src.map.places[ref.place]; const p = c.map(lat, lon); return [p[0] + (ref.dx || 0), p[1] + (ref.dy || 0)];
      }
      if (ref && ref.on) {
        const o = byId[ref.on]; if (!o) throw new Error(`no item "${ref.on}"`);
        const fx = ref.fx ?? 0.5, fy = ref.fy ?? 0.5;
        const [x, y] = o.w && o.ih ? CW.rot(o.x, o.y, (fx - 0.5) * o.iw, (fy - 0.5) * o.ih + (o.cy0 || 0), o.rot || 0) : [o.x + (fx - 0.5) * (o.w || 0), o.y + (fy - 0.5) * (o.h || 0)];
        return [x + (ref.dx || 0), y + (ref.dy || 0)];
      }
      throw new Error(`bad point ${JSON.stringify(ref)}`);
    };

    // pass 2: items
    for (const cl of clusters) {
      if (cl.map) {
        const mp = cl.src.map;
        const it = { type: "map", id: cl.id, order: 0, t_in: -1, t_out: null, proj: cl.map, look: CW.MAP_LOOKS[mp.look || "period"] || CW.MAP_LOOKS.period,
          box: cl.map.box, x: cl.ox, y: cl.oy, w: cl.w, h: cl.h };
        items.push(it); byId[cl.id] = Object.assign(byId[cl.id], { kind: "map" });
      }
      const rows = (cl.src.items || []).map((raw, k) => [raw, k]);
      if (cl.bd) rows.unshift([Object.assign({ id: `${cl.id}-backdrop` }, cl.bd), -1]);   // the backdrop is an art item drawn first (behind: true)
      for (const [raw, k] of rows) {
        const it = Object.assign({}, raw);
        it.id = raw.id || `${cl.id}-${k + 1}`;
        it.t_in = T(raw.at, 0);
        it.t_out = raw.out != null ? T(raw.out) : null;
        it.cluster = cl.id;
        const at = (dflt) => {
          if (raw.on) return point({ on: raw.on, fx: raw.fx, fy: raw.fy, dx: raw.dx, dy: raw.dy });
          if (raw.place) return point({ place: raw.place, dx: raw.dx, dy: raw.dy });
          const lo = k >= 0 && cl.lay && cl.lay.offs[k];
          if (lo) { it._lrot = lo.rot; return [cl.ox + lo.x, cl.oy + lo.y]; }
          return [cl.ox + (raw.x || 0), cl.oy + (raw.y || 0)] || dflt;
        };
        switch (it.type) {
          case "photo": {
            [it.x, it.y] = at(); it.w = raw.w || 2000;
            const a = aspects[raw.src] || raw.aspect || 0.75; it.iw = it.w; it.ih = it.w / a; it.aspect = a;
            const [pb, pbb] = photoB(raw, it.iw, it.ih); it.b = pb; it.bb = pbb; it.h = it.ih + 2 * it.b + it.bb;
            it.frame = raw.frame || "border"; it.rot = raw.rot ?? it._lrot ?? (it.frame === "polaroid" ? -2.5 : 0);
            it.pin = raw.pin != null ? raw.pin !== false : !(it.frame === "tape" || it.frame === "clip");
            it.labelAt = raw.label ? T(raw.labelAt, it.t_in + 0.35) : null; it.order = raw.z ?? 10;
            cues.push([raw.paper ? "slide" : "pop", it.t_in, raw.paper ? 0.6 : 0.8]);
            byId[it.id] = { kind: "photo", x: it.x, y: it.y, w: it.w, h: it.h, iw: it.iw, ih: it.ih, cy0: -it.bb / 2, rot: it.rot, t: it.t_in, lab: raw.label ? Math.max(120, 0.068 * (it.w + 2 * it.b)) * 1.25 + 40 : 0 }; break;
          }
          case "art": {
            [it.x, it.y] = at();
            const a = aspects[raw.src] || raw.aspect || 1, [iw, ih] = artBox(raw, a); it.iw = iw; it.ih = ih; it.aspect = a;
            const [ab, abb] = artB(raw, iw, ih); it.b = ab; it.bb = abb; it.w = iw + 2 * ab; it.h = ih + 2 * ab + abb;
            it.frame = raw.frame || "none"; it.behind = !!raw.behind; it.shadow = raw.shadow != null ? raw.shadow !== false : !it.behind; it.tone = raw.tone || "none";
            it.rot = raw.rot ?? it._lrot ?? 0; it.labelAt = raw.label ? T(raw.labelAt, it.t_in + 0.35) : null; it.order = raw.z ?? (it.behind ? 4 : 11);
            if (!it.behind) cues.push(["pop", it.t_in, 0.7]);
            byId[it.id] = { kind: "art", x: it.x, y: it.y, w: it.w, h: it.h, iw: it.iw, ih: it.ih, cy0: 0, rot: it.rot, t: it.t_in, behind: it.behind, lab: raw.label ? Math.max(120, 0.068 * it.w) * 1.25 + 40 : 0 }; break;
          }
          case "doc": {
            [it.x, it.y] = at(); it.w = raw.w || 2400; it.h = raw.h || 3100; it.rot = raw.rot ?? it._lrot ?? 0; it.order = raw.z ?? 12; it.iw = it.w; it.ih = it.h;
            cues.push(["pop", it.t_in, 0.8]); byId[it.id] = { kind: "doc", x: it.x, y: it.y, w: it.w, h: it.h, iw: it.w, ih: it.h, rot: it.rot, t: it.t_in }; break;
          }
          case "card": {
            [it.x, it.y] = at(); it.w = raw.w || 2400; it.h = raw.h || 1500; it.rot = raw.rot ?? it._lrot ?? 0; it.order = raw.z ?? 12;
            cues.push(["pop", it.t_in, 0.6]); byId[it.id] = { kind: "card", x: it.x, y: it.y, w: it.w, h: it.h, iw: it.w, ih: it.h, rot: it.rot, t: it.t_in }; break;
          }
          case "text": {
            [it.x, it.y] = at(); it.size = raw.size || 300; it.order = raw.z ?? 70;
            if (raw.hit) cues.push(["impact", it.t_in, raw.hit === true ? 0.6 : raw.hit]);
            byId[it.id] = { kind: "text", x: it.x, y: it.y - it.size * 0.35, w: textW(raw.text, it.size, raw.font || "cond"), h: it.size, t: it.t_in }; break;
          }
          case "counter": {
            [it.x, it.y] = at(); it.size = raw.size || 700; it.dur = raw.dur ?? 1.0; it.order = 70;
            cues.push(["ticks", it.t_in, 0.6]); byId[it.id] = { kind: "counter", x: it.x, y: it.y - it.size * 0.3, w: Math.max(it.size * 2, textW((raw.prefix || "") + raw.value + (raw.suffix || ""), it.size, "cond") * 1.05), h: it.size * 1.5, t: it.t_in }; break;
          }
          case "stamp": {
            [it.x, it.y] = at(); it.size = raw.size || 260; it.rot = raw.rot ?? -8; it.order = raw.z ?? 60;
            cues.push(["stamp", it.t_in, 1.0]); if (raw.shake !== false) shakes.push([it.t_in + 0.1, 10, 0.3]);
            byId[it.id] = { kind: "stamp", x: it.x, y: it.y, w: textW(raw.text, it.size, "cond"), h: it.size * 1.5, t: it.t_in }; break;
          }
          case "pen": {
            [it.x, it.y] = at(); it.kind = raw.kind || "ellipse"; it.w = raw.w || 900; it.h = raw.h ?? (it.kind === "ellipse" ? it.w * 0.7 : 0);
            it.dur = raw.dur ?? (it.kind === "highlight" ? 0.45 : 0.6); it.width = raw.width || (it.kind === "highlight" ? 95 : 24); it.rot = raw.rot ?? 0; it.order = raw.z ?? 50;
            cues.push([it.kind === "highlight" ? "marker" : "pencil", it.t_in, 0.6]); byId[it.id] = { kind: "pen", x: it.x, y: it.y, w: it.w, h: it.h, t: it.t_in }; break;
          }
          case "string": {
            it.a = point(raw.from, cl); it.b = point(raw.to, cl); it.dur = raw.dur ?? 0.8; it.sag = raw.sag ?? 0.04; it.width = raw.width || 16; it.order = 40;
            if (it.t_out == null && !raw.keep) it.t_out = it.t_in + it.dur + (raw.hold ?? 5);
            cues.push(["slide", it.t_in, 0.5]); break;
          }
          case "route": {
            it.a = point(raw.from, cl); it.b = point(raw.to, cl); it.dur = raw.dur ?? 1.3; it.bend = raw.bend ?? 0.18; it.width = raw.width || 50; it.order = 28;
            cues.push(["whoosh", it.t_in, 0.4]); break;
          }
          case "marker": case "pin": {
            [it.x, it.y] = at(); it.k = raw.k || 2.6; it.labelSize = raw.labelSize || 140; it.side = raw.side || "right"; it.order = it.type === "pin" ? 30 : 32;
            cues.push(["pop", it.t_in, 0.6]); byId[it.id] = { kind: it.type, x: it.x, y: it.y, w: 800, h: 600, t: it.t_in }; break;
          }
          case "note": {
            [it.x, it.y] = at(); [it.w, it.h] = CW.dims.note(raw); it.rot = raw.rot ?? it._lrot ?? -3; it.order = raw.z ?? 13; it.iw = it.w; it.ih = it.h;
            cues.push(["pop", it.t_in, 0.6]); byId[it.id] = { kind: "note", x: it.x, y: it.y, w: it.w, h: it.h, iw: it.w, ih: it.h, rot: it.rot, t: it.t_in }; break;
          }
          case "receipt": {
            [it.x, it.y] = at(); [it.w, it.h] = CW.dims.receipt(raw); it.rot = raw.rot ?? it._lrot ?? 1.5; it.order = raw.z ?? 13; it.iw = it.w; it.ih = it.h;
            it.times = (raw.rows || []).map((_, i) => it.t_in + 0.45 + (raw.step ?? 0.3) * i); it.tTotal = raw.total ? it.t_in + 0.6 + (raw.step ?? 0.3) * (raw.rows || []).length : null;
            cues.push(["slide", it.t_in, 0.5]); byId[it.id] = { kind: "receipt", x: it.x, y: it.y, w: it.w, h: it.h, iw: it.w, ih: it.h, rot: it.rot, t: it.t_in }; break;
          }
          case "headline": {
            [it.x, it.y] = at(); [it.w, it.h] = CW.dims.headline(raw); it.rot = raw.rot ?? it._lrot ?? -1; it.order = raw.z ?? 13; it.iw = it.w; it.ih = it.h;
            cues.push(["slide", it.t_in, 0.6]); byId[it.id] = { kind: "headline", x: it.x, y: it.y, w: it.w, h: it.h, iw: it.w, ih: it.h, rot: it.rot, t: it.t_in }; break;
          }
          case "timeline": {
            [it.x, it.y] = at(); [it.w, it.h] = CW.dims.timeline(raw); it.rot = raw.rot ?? 0; it.order = raw.z ?? 14; it.dur = raw.dur ?? 1.6; it.vertical = raw.vertical ?? PORTRAIT;
            const tk = raw.ticks || []; it.tt = tk.map((q, i) => (q[2] != null ? T(q[2]) : it.t_in + 0.3 + it.dur * (tk.length > 1 ? i / (tk.length - 1) : 0)));
            cues.push(["ticks", it.t_in, 0.5]); byId[it.id] = { kind: "timeline", x: it.x, y: it.y, w: it.w, h: it.h, t: it.t_in }; break;
          }
          case "plate": {
            [it.x, it.y] = at(); [it.w, it.h] = CW.dims.plate(raw); it.size = raw.size || 220; it.rot = raw.rot ?? it._lrot ?? -2; it.order = raw.z ?? 34;
            cues.push(["pop", it.t_in, 0.6]); byId[it.id] = { kind: "plate", x: it.x, y: it.y, w: it.w, h: it.h, rot: it.rot, t: it.t_in }; break;
          }
          case "list": {
            [it.x, it.y] = at(); [it.w, it.h] = CW.dims.list(raw); it.rot = raw.rot ?? it._lrot ?? 0; it.order = raw.z ?? 13; it.iw = it.w; it.ih = it.h;
            it.times = (raw.items || []).map((q, i) => (Array.isArray(q) && q[1] != null ? T(q[1]) : it.t_in + 0.45 + (raw.step ?? 0.55) * i));
            cues.push(["pop", it.t_in, 0.6]); byId[it.id] = { kind: "list", x: it.x, y: it.y, w: it.w, h: it.h, iw: it.w, ih: it.h, rot: it.rot, t: it.t_in }; break;
          }
          case "redact": {
            [it.x, it.y] = at(); it.w = raw.w || 1200; it.h = raw.h || 190; it.rot = raw.rot ?? 0; it.dur = raw.dur ?? 0.35; it.order = raw.z ?? 55;
            cues.push(["marker", it.t_in, 0.6]); byId[it.id] = { kind: "redact", x: it.x, y: it.y, w: it.w, h: it.h, t: it.t_in }; break;
          }
          case "fill": {
            const c = clusters.find((q) => q.id === (raw.map || cl.id) && q.map) || clusters.find((q) => q.map);
            if (!c) throw new Error(`fill "${it.id}": no map cluster`);
            it.proj = c.map; it.regions = raw.regions || []; it.alpha = raw.alpha ?? 0.9; it.order = 1;
            it.change = raw.change != null ? T(raw.change) : null; break;
          }
          case "dots": {
            const r0 = raw.r || 40, n = raw.n || 40, rnd = CW.rng(raw.seed || 11);
            let pts = raw.points ? raw.points.map((p) => point(p, cl)) : [];
            if (raw.around) {
              const o = byId[raw.around]; if (!o) throw new Error(`dots "${it.id}": no item "${raw.around}"`);
              for (let i = 0; i < n; i++) { const a = i * 2.399, rr = 0.62 + (i % 5) * 0.06; pts.push([o.x + Math.cos(a) * (o.w || 2000) * rr, o.y + Math.sin(a) * (o.h || 2000) * rr * 0.9]); }
            }
            const t1 = raw.until != null ? T(raw.until) : it.t_in + 1.5;
            it.pts = pts; it.times = pts.map(() => it.t_in + rnd() * (t1 - it.t_in)).sort((a, b) => a - b); it.r = r0; it.order = 8;
            cues.push(["shimmer", it.t_in, 0.5]); break;
          }
          default: throw new Error(`item "${it.id}": unknown type "${it.type}"`);
        }
        items.push(it);
      }
      if (cl.lay && cl.lay.axis) {
        const ax = cl.lay.axis, ts = ax.ticks.map((k) => items.find((q) => q.cluster === cl.id && q.id === ((cl.src.items[k] || {}).id || `${cl.id}-${k + 1}`))).filter(Boolean);
        const ve = ax.vertical;
        items.push({ type: "axis", id: `${cl.id}-axis`, order: 3, cluster: cl.id, t_in: Math.min(...ts.map((q) => q.t_in)) - 0.2, t_out: null, vertical: !!ve,
          a: ve ? [cl.ox + ax.x0, cl.oy + ax.y0] : [cl.ox + ax.x0, cl.oy + ax.y], b: ve ? [cl.ox + ax.x0, cl.oy + ax.y1] : [cl.ox + ax.x1, cl.oy + ax.y], px: ts.map((q) => [ve ? q.y : q.x, q.t_in]) });
      }
    }
    for (const r of SCENE.cues || []) cues.push([r.sfx, T(r.at), r.gain ?? 0.6, r.dur]);

    // world bounds (for the closing pull-back)
    let bx0 = Infinity, by0 = Infinity, bx1 = -Infinity, by1 = -Infinity;
    for (const c of clusters) { bx0 = Math.min(bx0, c.ox - c.w / 2); bx1 = Math.max(bx1, c.ox + c.w / 2); by0 = Math.min(by0, c.oy - c.h / 2); by1 = Math.max(by1, c.oy + c.h / 2); }
    const bounds = isFinite(bx0) ? [bx0, by0, bx1, by1] : [-2000, -1500, 2000, 1500];

    // ---------------------------------------------------------------- camera
    const frameW = (z) => W / (s * z), frameH = (z) => H / (s * z);
    // zoom that fits a w×h world box into `fill` of the frame (portrait keeps room for the presenter/subtitles)
    const fit = (w, h, fill = 0.62, full = false) => Math.min((W * fill * (presenter === "none" || portrait ? 1 : 0.8)) / (s * Math.max(w, 1)), (H * fill) / (s * Math.max(h, 1)) * (portrait && !full ? pvf : 1));
    const target = (ref) => {
      if (ref == null) return null;
      if (typeof ref === "string" && byId[ref]) { const o = byId[ref]; return { x: o.x, y: o.y, w: o.w || 1200, h: o.h || 900 }; }
      const [x, y] = point(ref); return { x, y, w: 1400, h: 1000 };
    };
    const camKeys = [], focKeys = [];
    const key = (t, x, y, z, rot, r, str, full) => {
      // place the hero at `aim` on screen (an ending shot with `full` uses the whole frame: the subtitles are over)
      const cx = x + (0.5 - (full ? 0.5 : aim[0])) * frameW(z), cy = y + (0.5 - (full ? 0.5 : aim[1])) * frameH(z);
      camKeys.push([t, cx, cy, z, rot]); focKeys.push([t, x, y, r || 0.42 * Math.min(frameW(z), frameH(z) * 1.6), str]);
    };
    const shots = SCENE.shots && SCENE.shots.length ? SCENE.shots : CW.autoShots(SCENE, TL, items, byId, portrait, bounds);
    const usedShots = [];
    for (const sh of shots) {
      const t = T(sh.at, 0);
      if (sh.box) {
        const [x0, y0, x1, y1] = sh.box, z = sh.zoom || fit(x1 - x0, y1 - y0, sh.fill || 0.62, sh.full);
        key(t, (x0 + x1) / 2, (y0 + y1) / 2, z, sh.rot ?? 0, null, sh.spot ?? (sh.fill > 0.85 ? 0.3 : 0.55), sh.full);
      } else if (sh.wide) {
        const [x0, y0, x1, y1] = sh.wide === true || sh.wide === "all" ? bounds : (() => { const c = byId[sh.wide]; return [c.x - c.w / 2, c.y - c.h / 2, c.x + c.w / 2, c.y + c.h / 2]; })();
        const z = (sh.zoom || fit(x1 - x0, y1 - y0, 0.92)) * (sh.zoomMul || 1);
        key(t, (x0 + x1) / 2, (y0 + y1) / 2, z, sh.rot || 0, Math.max(x1 - x0, y1 - y0), sh.spot ?? 0.1);
      } else {
        const tg = sh.fx != null || sh.fy != null ? Object.assign(target({ on: sh.on, fx: sh.fx, fy: sh.fy }) || {}, { w: 1000, h: 800 }) : target(sh.on);
        if (!tg) continue;
        const z = sh.zoom || fit(tg.w, tg.h, sh.fill || 0.62);
        key(t, tg.x + (sh.dx || 0), tg.y + (sh.dy || 0), z, sh.rot ?? 0, sh.r, sh.spot ?? 0.55);
      }
      usedShots.push(sh);
    }
    if (!camKeys.length) key(0, 0, 0, 0.3, 0, 4000, 0.2);
    const sp = (i) => CW.Spline(camKeys.map((k) => [k[0], i === 3 ? Math.log(k[3]) : k[i]]));
    const cam = [sp(1), sp(2), sp(3), sp(4)];
    const fsp = (i) => CW.Spline(focKeys.map((k) => [k[0], k[i]]));
    const foc = [fsp(1), fsp(2), fsp(3), fsp(4)];
    const camera = (t) => {
      const x = cam[0](t), y = cam[1](t), z = Math.exp(cam[2](t)), r = cam[3](t);
      let hx = 7 * Math.sin(t * 0.83 + 1.3) + 4 * Math.sin(t * 1.71 + 0.2) + 2.5 * Math.sin(t * 3.3);
      let hy = 6 * Math.sin(t * 0.67 + 2.1) + 3.5 * Math.sin(t * 1.93 + 1.1) + 2 * Math.sin(t * 2.9 + 0.5);
      const hr = 0.12 * Math.sin(t * 0.51 + 0.4) + 0.05 * Math.sin(t * 1.37);
      for (const [ts, amp, dur] of shakes) if (ts <= t && t < ts + dur) { const u = (t - ts) / dur, e = amp * (1 - u) ** 2; hx += e * Math.sin(u * 60); hy += e * Math.cos(u * 47); }
      return [x + hx / z, y + hy / z, z, r + hr];
    };
    const focus = (t) => [foc[0](t), foc[1](t), foc[2](t), foc[3](t)];
    const speed = (t) => { const a = camera(t), b = camera(t + 1 / 30); return Math.hypot(b[0] - a[0], b[1] - a[1]) * a[2] + Math.abs(Math.log(b[2] / a[2])) * 1920 + Math.abs(b[3] - a[3]) * 0.0175 * 1920; };

    // auto whoosh on fast moves (4K screen px per frame), like the engine
    const dur = TL.duration, near = (k, t) => cues.some((c) => c[0] === k && Math.abs(c[1] - t) < 0.15);
    for (let i = 0, last = -9, n = Math.floor(dur * 30); i < n; i++) {
      const t = i / 30;
      if (speed(t) > 90 && t - last > 1.4) {
        let j = i, peak = 0; while (j < n && speed(j / 30) > 60) { peak = Math.max(peak, speed(j / 30)); j++; }
        if (!near("whoosh", t)) cues.push(["whoosh", Math.max(0, t - 0.1), Math.min(0.8, 0.3 + peak / 600)]);
        last = t; i = j;
      }
    }
    cues.sort((a, b) => a[1] - b[1]);
    items.sort((a, b) => (a.order || 0) - (b.order || 0));
    return { W, H, s, look, presenter, aim, subTop, items, byId, clusters, bounds, camera, focus, speed, cues: cues.filter((c) => c[1] >= 0 && c[1] <= dur), shots: usedShots, duration: dur,
             fadeIn: SCENE.fadeIn ?? 0.4, fadeOut: SCENE.fadeOut ?? (SCENE.end && SCENE.end !== "wall" || (portrait && !SCENE.end) ? 0.9 : 1.4) };
  };

  // No shots written → the camera follows the story by itself:
  //  · per line, frame every hero that lands in it inside the same cluster (stamps/pens frame what they sit on);
  //  · hold the previous hero until just before a late hero appears, land ~0.3 s after it appears, then push in;
  //  · between far-apart clusters, pull back to a wide key in the middle of the move (a whip over the wall);
  //  · end on a wide pull-back of the whole wall.
  CW.autoShots = function (SCENE, TL, items, byId, portrait, bounds) {
    const HERO = ["photo", "art", "doc", "card", "text", "counter", "stamp", "marker", "pin", "pen", "note", "receipt", "headline", "timeline", "plate", "list", "redact"];
    const heroes = items.filter((i) => HERO.includes(i.type) && !i.behind).sort((a, b) => a.t_in - b.t_in);
    const boxOf = (id) => { const o = byId[id]; if (!o) return null; const m = o.kind === "marker" || o.kind === "pin" ? 3.2 : 1; const w = Math.max(o.w || 1200, 900) * m, h = Math.max(o.h || 900, 700) * m; return [o.x - w / 2, o.y - h / 2, o.x + w / 2, o.y + h / 2 + (o.lab || 0)]; };
    const union = (A, B) => [Math.min(A[0], B[0]), Math.min(A[1], B[1]), Math.max(A[2], B[2]), Math.max(A[3], B[3])];
    const out = []; let prev = null;
    for (const L of TL.lines) {
      const inLine = heroes.filter((i) => i.t_in >= L.start - 0.4 && i.t_in < L.end - 0.15);
      if (!inLine.length) { if (prev) { out.push({ at: Math.max(prev.t + 0.4, L.end - 0.1), box: prev.box, fill: 0.74, auto: true }); prev.t = Math.max(prev.t + 0.4, L.end - 0.1); } continue; }
      const first = inLine[0], group = inLine.filter((i) => i.cluster === first.cluster);
      let box = null;
      for (const g of group) { const id = (g.type === "stamp" || g.type === "pen" || g.type === "redact") && g.on && byId[g.on] ? g.on : g.id; const bx = boxOf(id); if (bx) box = box ? union(box, bx) : bx; }
      // keep what is already on screen in this cluster inside the frame too (a counter under a photo must not hang half under the subtitles)
      for (const g of heroes) if (g.cluster === first.cluster && g.t_in < L.start - 0.4 && (g.t_out == null || g.t_out > L.end) && g.type !== "stamp" && g.type !== "pen" && g.type !== "redact") { const bx = boxOf(g.id); if (bx && box) box = union(box, bx); }
      if (!box) continue;
      const tArrive = Math.max(L.start + 0.25, first.t_in + 0.3, prev ? prev.t + 0.5 : 0);
      if (prev) {
        const hold = Math.max(prev.t + 0.3, Math.min(tArrive - 0.9, first.t_in - 0.6));
        if (hold > prev.t + 0.25) out.push({ at: hold, box: prev.box, fill: 0.74, auto: true });
        const cx0 = (prev.box[0] + prev.box[2]) / 2, cx1 = (box[0] + box[2]) / 2, cy0 = (prev.box[1] + prev.box[3]) / 2, cy1 = (box[1] + box[3]) / 2;
        const far = Math.hypot(cx1 - cx0, cy1 - cy0) > 1.6 * Math.max(box[2] - box[0], prev.box[2] - prev.box[0]);
        const from = Math.max(prev.t, hold);
        if (far && tArrive - from > 0.5) out.push({ at: (from + tArrive) / 2, box: union(prev.box, box), fill: 0.9, auto: true });
      }
      out.push({ at: tArrive, box, auto: true });
      const tPush = Math.max(tArrive + 0.6, L.end - 0.1);
      out.push({ at: tPush, box, fill: 0.72, auto: true });
      prev = { box, t: tPush, cluster: first.cluster };
    }
    if (!out.length) out.push({ at: 0, wide: true });
    else out.unshift(Object.assign({}, out[0], { at: 0 }));
    // closing pull-back: leave after the last push, settle on the whole wall ~1.5 s before the end, drift a little
    const last = TL.lines.length ? TL.lines[TL.lines.length - 1].end : 0;
    const settle = Math.max((prev ? prev.t : 0) + 1.0, Math.min(TL.duration - 1.0, last + 0.6));
    // ending (SCENE.end): "wall" the whole board (default in 16:9) · "last" the last chapter's cluster (default in 9:16: a long wall is a thin strip) ·
    // "hero" a gentle pull-out of the last hero · an item or cluster id (a summary card / list / headline) framed big
    const endMode = SCENE.end || (portrait ? "last" : "wall");
    const idBox = (id) => { const o = byId[id]; return o ? [o.x - (o.w || 1200) / 2, o.y - (o.h || 900) / 2, o.x + (o.w || 1200) / 2, o.y + (o.h || 900) / 2 + (o.lab || 0)] : null; };
    let eb = null;
    if (endMode === "hero") eb = prev && prev.box;
    else if (endMode === "last") {   // the last chapter's heroes together (not the whole cluster rectangle, which may be mostly empty)
      for (const g of heroes) if (prev && g.cluster === prev.cluster && g.type !== "stamp" && g.type !== "pen" && g.type !== "redact") { const bx = boxOf(g.id); if (bx) eb = eb ? union(eb, bx) : bx; }
      eb = eb || (prev && (idBox(prev.cluster) || prev.box));
    }
    else if (endMode !== "wall") eb = idBox(endMode);
    const settleB = Math.max((prev ? prev.t : 0) + 0.5, Math.min(TL.duration - 1.0, last - 0.3));   // a box ending starts to settle during the last line so it can be read before the fade
    if (eb) out.push({ at: settleB, box: eb, fill: 0.88, spot: 0.12, full: true, auto: true }, { at: "end", box: eb, fill: 0.84, spot: 0.12, full: true, auto: true });
    else out.push({ at: settle, wide: true, auto: true }, { at: "end", wide: true, zoomMul: 0.94, auto: true });
    return out;
  };
})(typeof window !== "undefined" ? window : globalThis);
if (typeof module !== "undefined" && module.exports) module.exports = globalThis.CWPLAN;
// genhaha:88aa269c9c45
