// cw-validate.js — checks a cinematic-wall scene.js (CW_SCENE) against the captions before anything is drawn.
// In the page: cw-kit.js shows the errors on a red card. In node:
//   node cw-validate.js <proj>/scene.js <proj>/captions.js [<proj>/timing.js]     → prints errors, exit 1 if any
//   node cw-validate.js --catalog                                                  → every key, type, colour, look
(function (root) {
  let P = root.CWPLAN;
  const V = (root.CWV = {});
  const COMMON = ["id", "type", "at", "out", "z", "x", "y", "on", "fx", "fy", "dx", "dy", "place"];
  V.FIELDS = {
    photo: ["src", "w", "rot", "label", "labelAt", "labelColor", "paper", "pin", "tone", "grade", "aspect", "dim", "frame", "caption"],
    doc: ["w", "h", "rot", "header", "rows", "sentence", "sentenceRow", "sentenceSize", "pin", "seed"],
    card: ["w", "h", "rot", "title", "lines", "color", "textColor", "accent", "titleSize", "bodySize"],
    text: ["text", "size", "font", "color", "bar", "block", "type_on", "hit", "shadow", "grunge", "track"],
    counter: ["value", "from", "prefix", "suffix", "caption", "size", "dur", "color"],
    stamp: ["text", "size", "rot", "color", "shake", "solid"],
    pen: ["kind", "w", "h", "width", "dur", "rot", "color", "seed"],
    string: ["from", "to", "sag", "dur", "width", "keep", "hold", "color"],
    route: ["from", "to", "bend", "dur", "width", "color"],
    marker: ["label", "side", "k", "labelSize", "color"],
    pin: ["label", "side", "k", "labelSize", "color"],
    fill: ["regions", "color", "to", "change", "alpha", "map"],
    dots: ["around", "points", "n", "r", "until", "color", "seed"],
    note: ["text", "lines", "color", "textColor", "w", "h", "rot", "size", "by", "tape"],
    receipt: ["title", "sub", "rows", "total", "w", "h", "rot", "size", "step", "barcode"],
    headline: ["text", "kicker", "sub", "w", "h", "rot", "size", "color"],
    timeline: ["ticks", "w", "h", "dur", "size", "color", "vertical"],
    plate: ["text", "sub", "style", "size", "rot", "color"],
    list: ["title", "items", "mark", "w", "h", "rot", "size", "step", "color", "accent", "textColor"],
    redact: ["w", "h", "rot", "color", "dur", "label"],
    art: ["src", "w", "h", "rot", "aspect", "behind", "shadow", "tone", "frame", "label", "labelAt", "labelColor"],
  };
  V.REQUIRED = { photo: ["src"], art: ["src"], text: ["text"], counter: ["value"], stamp: ["text"], string: ["from", "to"], route: ["from", "to"], fill: ["regions"], note: [], receipt: ["rows"], headline: ["text"], timeline: ["ticks"], plate: ["text"], list: ["items"] };
  V.TOP = ["look", "grade", "presenter", "hook", "clusters", "shots", "cues", "gap", "fadeIn", "fadeOut", "layout", "end", "subTop", "subBottom", "flow"];
  V.CLUSTER = ["id", "at", "dx", "dy", "map", "items", "layout", "pad", "cols", "hub", "step", "backdrop"];
  V.BACKDROP = ["src", "w", "h", "x", "y", "rot", "at", "out", "aspect", "shadow", "tone", "frame", "z"];   // cluster.backdrop: a drawn scene (art) behind the cluster
  V.HOOK = ["lines", "until", "pos", "size"];
  V.MAP = ["center", "span", "w", "h", "look", "places"];
  V.SHOT = ["at", "on", "zoom", "fx", "fy", "dx", "dy", "rot", "wide", "spot", "r", "fill"];
  V.TONES = ["photo", "paper", "doc", "color"];
  V.ART_TONES = ["none", ...["sepia", "bw", "natural", "duotone", "cold", "warm-film", "noir"]];   // art.tone: none (the drawing's own colours) or a photo grade

  const lev = (a, b) => { const d = Array.from({ length: a.length + 1 }, (_, i) => [i, ...new Array(b.length).fill(0)]); for (let j = 1; j <= b.length; j++) d[0][j] = j;
    for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); return d[a.length][b.length]; };
  const mean = (w, list) => { let bd = 1e9, ds = []; const lw = String(w).toLowerCase(); for (const c of list) { const d = lev(lw, String(c).toLowerCase()); ds.push([d, c]); if (d < bd) bd = d; }
    const best = ds.filter((x) => x[0] === bd).map((x) => x[1]).slice(0, 3); return best.length && bd <= Math.max(2, String(w).length / 3) ? ` (did you mean ${best.map((b) => `"${b}"`).join(" or ")}?)` : ""; };
  // where a country sits, for "add it to map.places": centre of its biggest outline (from cw-world.js)
  const centre = (name) => { const rings = (root.CW_WORLD || {})[name]; if (!rings || !rings.length) return null; const r = rings.reduce((a, b) => (b.length > a.length ? b : a));
    let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for (let i = 0; i < r.length; i += 2) { x0 = Math.min(x0, r[i]); x1 = Math.max(x1, r[i]); y0 = Math.min(y0, r[i + 1]); y1 = Math.max(y1, r[i + 1]); }
    return [+((y0 + y1) / 2).toFixed(1), +((x0 + x1) / 2).toFixed(1)]; };
  const placeHelp = (name, places, hasMap) => {
    const world = root.CW_WORLD || {}, n = String(name), hit = Object.keys(world).find((k) => k.toLowerCase() === n.toLowerCase()), near = mean(n, [...places]);
    if (!hasMap) return " — no cluster has a `map` (add map: { center: [lat, lon], span, places: {…} } to the cluster that holds the map)";
    if (near) return near + ` — places on this wall: ${[...places].join(", ") || "none"}`;
    if (hit) return ` — "${hit}" is a country, not a place: add it to the map cluster, map.places: { "${hit}": [${centre(hit)}] } (a country centre; use a city's [lat, lon] for a city) — or use fill regions: ["${hit}"]`;
    const w = mean(n, Object.keys(world)); return `${w} — add it to map.places: { "${n}": [lat, lon] }${places.size ? ` (places on this wall: ${[...places].join(", ")})` : ""}`;
  };
  const isColor = (c) => c == null || Array.isArray(c) || /^#[0-9a-f]{6}$/i.test(c) || (P && c in P.COLORS);   // note colours (yellow pink blue green orange white) are all in P.COLORS

  // art / backdrop picture path: the same rules as photos (assets/photos, assets/gen, assets/user), and .svg only from assets/user/ (add_svg)
  const artSrc = (src, where, E) => {
    if (typeof src !== "string" || !src) { E.push(`${where}: "src" must be a path like "assets/user/shop-sign.svg"`); return; }
    if (P.ART_SRC.test(src)) return;
    if (/^(https?:|data:|file:|\/\/)/i.test(src)) E.push(`${where}.src "${src}": no web addresses or data: URLs, only a file of the project (add_svg gives "assets/user/<name>.svg")`);
    else if (/^assets\/user\/[^\/]+\.svg$/i.test(src)) E.push(`${where}.src "${src}": the file name may only have letters, digits, - and _ (add_svg names are a-z, 0-9 and -)`);
    else if (/\.svg$/i.test(src)) E.push(`${where}.src "${src}": a drawing must be "assets/user/<name>.svg" (made with add_svg, or the .svg file placed in assets/user/); .svg is not accepted from assets/photos or assets/gen`);
    else if (/^assets\/user\//.test(src) && !/\.(png|webp|jpe?g)$/i.test(src)) E.push(`${where}.src "${src}": art takes .svg or .png (alpha) / .webp / .jpg, name with letters, digits, - and _ only`);
    else E.push(`${where}.src "${src}": must be assets/user/<name>.svg | .png (a drawing: add_svg), or assets/photos/<file> / assets/gen/<file>.png|.webp|.jpg`);
  };

  V.validate = function (S, captions, tts) {
    const E = [];
    if (!S || typeof S !== "object") return ["SCENE is missing (scene.js must be ONE statement: const SCENE = {…})"];
    for (const k of Object.keys(S)) if (!V.TOP.includes(k)) E.push(`unknown top-level key "${k}"${mean(k, V.TOP)}`);
    if (S.look && !P.LOOKS[S.look]) E.push(`look "${S.look}"${mean(S.look, Object.keys(P.LOOKS))} — one of ${Object.keys(P.LOOKS).join(", ")}`);
    if (S.grade && !P.GRADES.includes(S.grade)) E.push(`grade "${S.grade}"${mean(S.grade, P.GRADES)} — one of ${P.GRADES.join(", ")}`);
    if (S.flow && !["right", "down", "auto"].includes(S.flow)) E.push(`flow "${S.flow}"${mean(S.flow, ["right", "down", "auto"])} — right (clusters left to right, default) | down (top to bottom) | auto (right in 16:9, down in 9:16)`);
    if (S.layout && !P.LAYOUTS.includes(S.layout)) E.push(`layout "${S.layout}"${mean(S.layout, P.LAYOUTS)} — one of ${P.LAYOUTS.join(", ")}`);
    if (S.subTop != null && !(typeof S.subTop === "number" && S.subTop >= 700 && S.subTop <= 1700)) E.push(`subTop ${S.subTop} — a number of px between 700 and 1700 (9:16: where the subtitles start; default 1300)`);
    if (S.subBottom != null && !(typeof S.subBottom === "number" && S.subBottom >= 40 && S.subBottom <= 500)) E.push(`subBottom ${S.subBottom} — a number of px between 40 and 500 (16:9: distance from the bottom edge; default 96)`);
    if (S.presenter && !["right", "left", "none", "bottom"].includes(S.presenter)) E.push(`presenter "${S.presenter}" — right | left | bottom | none`);
    const TL = P.timeline(captions || [], tts);
    const tcheck = (v, where) => { if (v == null) return; try { P.time(v, TL); } catch (e) { const key = String(v).split(/[@>+-]/)[0]; E.push(`${where}: ${e.message}${TL.byKey[key] ? "" : mean(key, Object.keys(TL.byKey))}`); } };
    const ids = new Set(), places = new Set(), world = root.CW_WORLD || null;
    const clusters = S.clusters && typeof S.clusters === "object" ? P.clusters(S) : (E.push("clusters must be a list [{ id, items: […] }] or an object { <id>: { items: […] } }"), []);
    clusters.forEach((c, ci) => { ids.add(c.id || `c${ci + 1}`); if (c.backdrop) ids.add(`${c.id || `c${ci + 1}`}-backdrop`); (c.items || []).forEach((it, k) => ids.add(it.id || `${c.id || `c${ci + 1}`}-${k + 1}`)); if (c.map && c.map.places) Object.keys(c.map.places).forEach((p) => places.add(p)); });
    const hasMap = clusters.some((c) => c.map);
    const ref = (r, where) => {
      if (r == null) return;
      if (Array.isArray(r)) { if (r.length !== 2 || r.some((n) => typeof n !== "number")) E.push(`${where}: a point is [x, y]`); return; }
      if (typeof r === "string") { if (r.startsWith("map:")) { if (!places.has(r.slice(4))) E.push(`${where}: no map place "${r.slice(4)}"${placeHelp(r.slice(4), places, hasMap)}`); } else if (!ids.has(r)) E.push(`${where}: no item "${r}"${mean(r, [...ids])}`); return; }
      if (r.place && !places.has(r.place)) E.push(`${where}: no map place "${r.place}"${placeHelp(r.place, places, hasMap)}`);
      if (r.on && !ids.has(r.on)) E.push(`${where}: no item "${r.on}"${mean(r.on, [...ids])}`);
    };
    clusters.forEach((c, ci) => {
      const cw = `cluster ${c.id || ci + 1}`;
      for (const k of Object.keys(c)) if (!V.CLUSTER.includes(k)) E.push(`${cw}: unknown key "${k}"${mean(k, V.CLUSTER)}`);
      if (c.layout && !P.LAYOUTS.includes(c.layout)) E.push(`${cw}.layout "${c.layout}"${mean(c.layout, P.LAYOUTS)} — one of ${P.LAYOUTS.join(", ")}`);
      if (c.hub != null && !(c.items || []).some((q) => q.id === c.hub)) E.push(`${cw}.hub "${c.hub}": no item with that id in this cluster${mean(c.hub, (c.items || []).map((q) => q.id).filter(Boolean))}`);
      if (c.backdrop != null) {
        const b = c.backdrop, bw = `${cw}.backdrop`;
        if (!b || typeof b !== "object" || Array.isArray(b)) E.push(`${bw} must be { src: "assets/user/<name>.svg", w?, x?, y?, rot?, at?, out?, shadow?, frame?, tone? }`);
        else {
          for (const k of Object.keys(b)) if (!V.BACKDROP.includes(k)) E.push(`${bw}: unknown key "${k}"${mean(k, V.BACKDROP)}`);
          if (b.src == null) E.push(`${bw}: needs "src"`); else artSrc(b.src, bw, E);
          tcheck(b.at, `${bw}.at`); tcheck(b.out, `${bw}.out`);
          if (b.frame && !P.ART_FRAMES.includes(b.frame)) E.push(`${bw}.frame "${b.frame}"${mean(b.frame, P.ART_FRAMES)} — ${P.ART_FRAMES.join(" | ")}`);
          if (b.tone && !V.ART_TONES.includes(b.tone)) E.push(`${bw}.tone "${b.tone}"${mean(b.tone, V.ART_TONES)} — ${V.ART_TONES.join(" | ")}`);
          for (const f of ["w", "h", "x", "y", "rot"]) if (b[f] != null && typeof b[f] !== "number") E.push(`${bw}.${f} must be a number`);
        }
      }
      if (c.map) {
        for (const k of Object.keys(c.map)) if (!V.MAP.includes(k)) E.push(`${cw}.map: unknown key "${k}"${mean(k, V.MAP)}`);
        if (!Array.isArray(c.map.center) || c.map.center.length !== 2) E.push(`${cw}.map.center must be [lat, lon]`);
        if (c.map.look && !P.MAP_LOOKS[c.map.look]) E.push(`${cw}.map.look "${c.map.look}" — ${Object.keys(P.MAP_LOOKS).join(" | ")}`);
        for (const [n, ll] of Object.entries(c.map.places || {})) if (!Array.isArray(ll) || Math.abs(ll[0]) > 90) E.push(`${cw}.map.places.${n} must be [lat, lon]`);
      }
      (c.items || []).forEach((it, k) => {
        const w = `${cw} item ${it.id || k + 1}`;
        if (!P.TYPES.includes(it.type)) { E.push(`${w}: type "${it.type}"${mean(it.type, P.TYPES)} — one of ${P.TYPES.join(", ")}`); return; }
        const ok = [...COMMON, ...V.FIELDS[it.type]];
        for (const f of Object.keys(it)) if (!ok.includes(f)) E.push(`${w} (${it.type}): unknown key "${f}"${mean(f, ok)}`);
        for (const f of V.REQUIRED[it.type] || []) if (it[f] == null) E.push(`${w} (${it.type}): needs "${f}"`);
        tcheck(it.at, `${w}.at`); tcheck(it.out, `${w}.out`); tcheck(it.labelAt, `${w}.labelAt`); tcheck(it.until, `${w}.until`); tcheck(it.change, `${w}.change`);
        if (it.on) ref(it.on, `${w}.on`); if (it.place) ref({ place: it.place }, `${w}.place`); ref(it.from, `${w}.from`); ref(it.to, `${w}.to`); if (it.around) ref(it.around, `${w}.around`);
        for (const f of ["color", "bar", "accent", "labelColor", "textColor", "to"]) if (it[f] != null && f !== "to" && !isColor(it[f])) E.push(`${w}.${f} "${it[f]}"${mean(it[f], Object.keys(P.COLORS))} — a name (${Object.keys(P.COLORS).join(", ")}) or "#rrggbb"`);
        if (it.type === "fill" && it.to != null && !isColor(it.to)) E.push(`${w}.to "${it.to}" is not a colour`);
        if (it.type === "photo" && it.grade && !P.GRADES.includes(it.grade)) E.push(`${w}.grade "${it.grade}"${mean(it.grade, P.GRADES)} — ${P.GRADES.join(" | ")}`);
        if (it.type === "photo" && it.frame && !P.PHOTO_FRAMES.includes(it.frame)) E.push(`${w}.frame "${it.frame}"${mean(it.frame, P.PHOTO_FRAMES)} — ${P.PHOTO_FRAMES.join(" | ")}`);
        if (it.type === "plate" && it.style && !P.PLATE_STYLES.includes(it.style)) E.push(`${w}.style "${it.style}"${mean(it.style, P.PLATE_STYLES)} — ${P.PLATE_STYLES.join(" | ")}`);
        if (it.type === "list" && it.mark && !P.LIST_MARKS.includes(it.mark)) E.push(`${w}.mark "${it.mark}"${mean(it.mark, P.LIST_MARKS)} — ${P.LIST_MARKS.join(" | ")}`);
        if (it.type === "list" && !Array.isArray(it.items)) E.push(`${w}.items must be a list of "text" or ["text", time]`);
        if (it.type === "list" && Array.isArray(it.items)) it.items.forEach((q, j) => { if (Array.isArray(q)) { if (typeof q[0] !== "string") E.push(`${w}.items[${j}]: ["text", time?]`); else tcheck(q[1], `${w}.items[${j}]`); } else if (typeof q !== "string") E.push(`${w}.items[${j}] must be text or ["text", time]`); });
        if (it.type === "receipt" && (!Array.isArray(it.rows) || it.rows.some((q) => !Array.isArray(q) || q.length < 1))) E.push(`${w}.rows must be a list of ["label", "value"]`);
        if (it.type === "receipt" && it.total != null && !Array.isArray(it.total)) E.push(`${w}.total must be ["TOTAL", "value"]`);
        if (it.type === "timeline") { if (!Array.isArray(it.ticks) || it.ticks.length < 2) E.push(`${w}.ticks must be a list of at least 2 ["date", "label", time?]`); else it.ticks.forEach((q, j) => { if (!Array.isArray(q) || typeof q[0] !== "string") E.push(`${w}.ticks[${j}] must be ["date", "label", time?]`); else tcheck(q[2], `${w}.ticks[${j}]`); }); }
        if (it.type === "note" && it.text == null && !Array.isArray(it.lines)) E.push(`${w} (note): needs "text" (or "lines": [])`);
        if (it.type === "pen" && it.kind && !P.PEN_KINDS.includes(it.kind)) E.push(`${w}.kind "${it.kind}"${mean(it.kind, P.PEN_KINDS)} — ${P.PEN_KINDS.join(" | ")}`);
        if (it.type === "text" && it.font && !P.FONTS.includes(it.font)) E.push(`${w}.font "${it.font}"${mean(it.font, P.FONTS)} — ${P.FONTS.join(" | ")}`);
        if (it.type === "art") {
          if (it.src != null) artSrc(it.src, w, E);
          if (it.frame && !P.ART_FRAMES.includes(it.frame)) E.push(`${w}.frame "${it.frame}"${mean(it.frame, P.ART_FRAMES)} — ${P.ART_FRAMES.join(" | ")}`);
          if (it.tone && !V.ART_TONES.includes(it.tone)) E.push(`${w}.tone "${it.tone}"${mean(it.tone, V.ART_TONES)} — ${V.ART_TONES.join(" | ")} (none keeps the drawing's own colours)`);
          for (const f of ["w", "h", "rot"]) if (it[f] != null && typeof it[f] !== "number") E.push(`${w}.${f} must be a number`);
          for (const f of ["shadow", "behind"]) if (it[f] != null && typeof it[f] !== "boolean") E.push(`${w}.${f} must be true or false`);
          if (it.behind && (it.on || it.place)) E.push(`${w}: a behind drawing is placed by x / y, not on / place`);
        }
        if (it.type === "photo" && it.tone && !V.TONES.includes(it.tone)) E.push(`${w}.tone "${it.tone}" — ${V.TONES.join(" | ")}`);
        if (it.type === "fill") { if (!c.map && !clusters.some((q) => q.map)) E.push(`${w}: fill needs a map cluster`); if (world) for (const r of it.regions || []) if (!world[r]) E.push(`${w}: country "${r}" not in the map data${mean(r, Object.keys(world))}`); }
        if (it.type === "fill" && it.map != null && !clusters.some((q) => q.map && q.id === it.map)) E.push(`${w}.map "${it.map}": no map cluster with that id${mean(it.map, clusters.filter((q) => q.map).map((q) => q.id))}`);
        if (it.type === "counter" && typeof it.value !== "number") E.push(`${w}.value must be a number`);
      });
    });
    (S.shots || []).forEach((s, i) => {
      const w = `shot ${i + 1}`;
      for (const k of Object.keys(s)) if (!V.SHOT.includes(k)) E.push(`${w}: unknown key "${k}"${mean(k, V.SHOT)}`);
      if (s.at == null) E.push(`${w}: needs "at"`); tcheck(s.at, `${w}.at`);
      if (!s.wide && s.on == null) E.push(`${w}: needs "on" (an item id, "map:Place" or [x, y]) or wide: true`);
      if (s.on != null) ref(s.on, `${w}.on`);
      if (s.wide && s.wide !== true && s.wide !== "all" && !ids.has(s.wide)) E.push(`${w}.wide "${s.wide}": true, "all" or a cluster id${mean(s.wide, [...ids])}`);
      if (s.zoom != null && !(s.zoom > 0.02 && s.zoom < 4)) E.push(`${w}.zoom ${s.zoom} — 0.05 (whole wall) … 1.5 (close-up)`);
    });
    if (S.end != null && !P.END_MODES.includes(S.end) && !ids.has(S.end)) E.push(`end "${S.end}"${mean(S.end, [...P.END_MODES, ...ids])} — ${P.END_MODES.join(" | ")} or an item / cluster id`);
    (S.cues || []).forEach((q, i) => { if (!P.SFX_MAP[q.sfx]) E.push(`cue ${i + 1}: sfx "${q.sfx}"${mean(q.sfx, Object.keys(P.SFX_MAP))}`); tcheck(q.at, `cue ${i + 1}.at`); });
    if (S.hook) {
      if (!Array.isArray(S.hook.lines)) E.push(`hook.lines must be a list of 1–2 short lines ("[word]" = accent)`); tcheck(S.hook.until, "hook.until");
      for (const k of Object.keys(S.hook)) if (!V.HOOK.includes(k)) E.push(`hook: unknown key "${k}"${mean(k, V.HOOK)}`);
      if (S.hook.pos && !P.HOOK_POS.includes(S.hook.pos)) E.push(`hook.pos "${S.hook.pos}"${mean(S.hook.pos, P.HOOK_POS)} — ${P.HOOK_POS.join(" | ")}`);
    }
    // the full plan catches anything left (bad refs inside points, etc.)
    if (!E.length) try { P.plan(S, TL, {}, { W: 1920, H: 1080, presenter: S.presenter || "none" }); } catch (e) { E.push(e.message); }
    return E;
  };

  // design warnings: not errors (the scene renders), but they usually look weak. node cw-validate.js prints them as "!"
  V.warnings = function (S) {
    const W = [];
    if (!S || typeof S !== "object" || !S.clusters || typeof S.clusters !== "object") return W;
    const cl = P.clusters(S);
    cl.forEach((c) => (c.items || []).forEach((it, k) => {
      const w = `cluster ${c.id} item ${it.id || k + 1}`;
      if (it.type === "stamp" && it.size != null && it.size < 280) W.push(`${w}: stamp size ${it.size} reads small and faint, especially on a photo or at the end: use 330+ (and solid: true for a stamp that must be read)`);
      if (it.type === "stamp" && it.size == null) W.push(`${w}: stamp has no size (default 260 is small): set size 330–520 (solid: true reads best)`);
      if (it.type === "text" && it.text && [...String(it.text)].length > 34 && (it.size || 300) > 260) W.push(`${w}: long big text ("${String(it.text).slice(0, 24)}…" at size ${it.size || 300}) will be wider than one frame: shorten it or use size 200–230`);
      if (it.type === "art" && it.w != null && it.w < 800 && !it.behind) W.push(`${w}: art w ${it.w} is small (a hero drawing is w 1800–3200 world units)`);
      if (it.type === "art" && /\.svg$/i.test(it.src || "") && it.tone && it.tone !== "none" && it.tone !== "natural") W.push(`${w}: tone "${it.tone}" grades the drawing like a photo: its own colours are lost and it is rasterised at 2048 px max (leave tone out for crisp art)`);
      if (it.type === "list" && (it.items || []).length > 6) W.push(`${w}: a list of more than 6 lines is too much to read: split it`);
    }));
    if (cl.length > 8) W.push(`${cl.length} clusters: a long wall; in 9:16 the end frame shows only the last chapter (end: "last"), and far camera moves blur — consider layout: "grid" or fewer chapters`);
    if (S.hook && Array.isArray(S.hook.lines) && S.hook.lines.some((l) => [...String(l).replace(/[\[\]]/g, "")].length > 22)) W.push(`hook: a line longer than ~22 characters wraps or runs off the frame (96 px type): shorten it or set hook.size`);
    return W;
  };

  V.catalog = function () {
    const out = ["cinematic-wall scene.js catalog", "", `top: ${V.TOP.join(", ")}`, `looks: ${Object.keys(P.LOOKS).join(", ")} · grade: ${P.GRADES.join(" | ")} · presenter: right | left | bottom | none`,
      `layout (top or cluster): ${P.LAYOUTS.join(" | ")} · end: ${P.END_MODES.join(" | ")} | <item or cluster id> · flow: right | down | auto · subTop (9:16 px) · subBottom (16:9 px) · hook: ${V.HOOK.join(", ")} (pos: ${P.HOOK_POS.join(" | ")})`,
      `cluster: ${V.CLUSTER.join(", ")} · map: ${V.MAP.join(", ")} (center/places are [lat, lon]; map.look ${Object.keys(P.MAP_LOOKS).join(" | ")})`,
      `item (all): ${COMMON.join(", ")}`, `cluster.backdrop: ${V.BACKDROP.join(", ")} (a drawn scene behind the cluster; src assets/user/<name>.svg)`];
    for (const [t, f] of Object.entries(V.FIELDS)) out.push(`  ${t}: ${f.join(", ")}${V.REQUIRED[t] && V.REQUIRED[t].length ? `  (needs ${V.REQUIRED[t].join(", ")})` : t === "note" ? "  (needs text or lines)" : ""}`);
    out.push(`shot: ${V.SHOT.join(", ")}`, `pen kinds: ${P.PEN_KINDS.join(", ")} · fonts: ${P.FONTS.join(", ")} · photo tone: ${V.TONES.join(", ")} · photo frame: ${P.PHOTO_FRAMES.join(" | ")} · art frame: ${P.ART_FRAMES.join(" | ")} · art tone: ${V.ART_TONES.join(" | ")}`,
      `plate style: ${P.PLATE_STYLES.join(" | ")} · list mark: ${P.LIST_MARKS.join(" | ")} · timeline ticks: [["1932", "label", time?]] · receipt rows: [["label", "value"]] · list items: ["text", ["text", time]]`,
      `colours: ${Object.keys(P.COLORS).join(", ")} or "#rrggbb" · cue sfx: ${Object.keys(P.SFX_MAP).join(", ")}`,
      `times: "a1" line start · "a1>" line end · "a1@คำ" word (#2 = 2nd) · "+0.3"/"-0.2" · "end" · seconds`);
    return out.join("\n");
  };

  // CLI (works whether node treats this file as CommonJS or ES module: the project package.json has "type": "module")
  const isMain = typeof window === "undefined" && typeof process !== "undefined" && /cw-validate\.js$/.test(String(process.argv[1] || ""));
  if (isMain) {
    const gm = (n) => (typeof require !== "undefined" ? require(n) : process.getBuiltinModule(n));
    const fs = gm("fs"), path = gm("path"), vm = gm("vm"), dir = path.dirname(process.argv[1]);
    for (const f of ["cw-world.js", "cw-plan.js"]) vm.runInThisContext(fs.readFileSync(path.join(dir, f), "utf8"));
    P = root.CWPLAN;
    const a = process.argv.slice(2);
    if (!a.length || a[0] === "--catalog") { console.log(V.catalog()); process.exit(0); }
    const ctx = { window: {} }; vm.createContext(ctx);
    for (const f of [a[2], a[1]].filter(Boolean)) if (fs.existsSync(f)) vm.runInContext(fs.readFileSync(f, "utf8"), ctx);
    vm.runInContext(fs.readFileSync(a[0], "utf8") + "\n;window.CW_SCENE = typeof SCENE !== 'undefined' ? SCENE : window.CW_SCENE;", ctx);
    const errs = V.validate(ctx.window.CW_SCENE, ctx.window.CAPTIONS, ctx.window.TTS_TIMING);
    if (/\bfunction\b|=>/.test(fs.readFileSync(a[0], "utf8").replace(/\/\/.*$/gm, ""))) errs.push("scene.js has a function or => — it must be DATA ONLY (one statement)");
    const warns = V.warnings(ctx.window.CW_SCENE);
    if (errs.length) { console.log(`✗ ${errs.length} problem(s):\n` + errs.map((e) => "  • " + e).join("\n")); process.exit(1); }
    const cl = P.clusters(ctx.window.CW_SCENE); console.log(`✓ scene.js OK · ${cl.length} clusters · ${cl.reduce((n, c) => n + (c.items || []).length, 0)} items · ${(ctx.window.CW_SCENE.shots || []).length || "auto"} shots`);
    for (const w of warns) console.log("  ! " + w);
  }
})(typeof window !== "undefined" ? window : globalThis);
if (typeof module !== "undefined" && module.exports) module.exports = globalThis.CWV;
// genhaha:88aa269c9c45
