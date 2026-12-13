// vx-validate.js — checks VX_SCENE (scene.js) against the vocabulary of vx-kit.js and returns a list of problems (strings), each with a "did you mean" guess.
// Used by vx-kit.js in the page (a red card shows the problems instead of a blank frame) and by tools/vx-sync.mjs (node, via vm). Pure data checks, no DOM.
//   window.VX_VALIDATE(scene, { keys:[caption keys], texts:{key: spoken text}, shotIds:[<section data-shot>] }) → string[]
(function () {
  const lev = (a, b) => { const d = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]); for (let j = 1; j <= b.length; j++) d[0][j] = j; for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); return d[a.length][b.length]; };
  const guess = (v, list) => { const s = String(v), best = list.map((n) => [n, lev(s.toLowerCase(), n.toLowerCase())]).sort((x, y) => x[1] - y[1])[0]; return best && best[1] <= Math.max(2, Math.ceil(s.length / 3)) ? ` — did you mean "${best[0]}"?` : ""; };
  const V = {
    kinds: ["head", "paper", "halftone", "news", "icon", "tape", "stamp", "photo"],
    shapes: ["rect", "circle", "blob", "hex", "burst", "star", "arrow", "tag", "socket"],
    anims: ["pop", "slam", "drop", "slide-l", "slide-r", "slide-u", "slide-d", "fade", "flip", "assemble", "none"],
    motions: ["bob", "sway", "flutter", "pulse", "spin", "float", "none"],
    cams: ["push_in", "pull_out", "pan", "pan_l", "tilt", "tilt_d", "parallax", "static", "element"],
    enters: ["cut", "slide", "slide-up"],
    layers: ["bg", "mid", "fg"],
    edges: ["torn", "zig", "straight"],
    decos: ["rays", "dots", "stripes", "none"],
    events: ["shake", "confetti", "move", "hide", "show", "pulse", "flash", "wiggle", "color"],
    chips: ["circle", "rect", "none"],
    dirs: ["r", "l", "u", "d", "c"],
    tokens: ["a", "b", "c", "d", "paper", "ink", "white", "bg", "none"],
    common: ["k", "id", "x", "y", "rot", "s", "layer", "at", "out", "anim", "motion", "z", "color", "dur", "amp"],
    fields: {
      head: ["text", "size", "chips", "tilt", "step", "gap", "pad", "ink", "w"],
      paper: ["shape", "w", "h", "text", "size", "tc", "edge", "border", "shadow", "n"],
      halftone: ["w", "h", "shape", "dot", "gap", "dir", "r"],
      news: ["w", "h", "lines", "title"],
      icon: ["name", "chip", "ic", "ink", "size"],
      tape: ["w", "h"],
      stamp: ["text", "size", "w", "h"],
      photo: ["src", "w", "h", "tape", "dots", "edge", "border", "shadow", "cut"],
    },
    evFields: ["do", "at", "id", "ids", "amp", "dur", "x", "y", "n", "spread", "colors", "power", "rot", "s", "ease", "color", "amt", "out"],
  };
  const icons = () => (window.VX_ICONS ? window.VX_ICONS.names : []);
  const isColor = (c) => typeof c === "number" || /^#[0-9a-f]{3,8}$/i.test(c) || V.tokens.includes(c);

  function validate(scene, ctx = {}) {
    const P = [], bad = (m) => P.push(m);
    const themes = Object.keys(window.VX_THEMES || {});
    if (!scene || typeof scene !== "object") return ["VX_SCENE is not an object — scene.js must be: window.VX_SCENE = { theme, shots: [...] }"];
    const theme = (window.VX_THEMES || {})[scene.theme];
    if (!theme) bad(`theme "${scene.theme}" — have: ${themes.join(", ")}${guess(scene.theme, themes)}`);
    if (!Array.isArray(scene.shots) || !scene.shots.length) return [...P, "VX_SCENE.shots must be a non-empty array"];
    const ids = new Set(), keys = new Set(ctx.keys || []);
    const timeOk = (v, where) => {
      if (typeof v === "number") return;
      if (typeof v !== "string") return bad(`${where}: time must be a number or "@key" / "@key:word" / "@key.end" / "end" (got ${JSON.stringify(v)})`);
      let s = v.replace(/[+-]\d*\.?\d+$/, "");
      if (s === "end" || s === "start") return;
      if (s[0] !== "@") return bad(`${where}: bad time "${v}"`);
      s = s.slice(1);
      if (s.endsWith(".end")) s = s.slice(0, -4);
      const [key, word] = s.split(":");
      if (ctx.keys && !keys.has(key)) return bad(`${where}: caption key "${key}" not in captions.js${guess(key, [...keys])}`);
      if (word && ctx.texts && !String(ctx.texts[key] || "").replace(/[\[\]]/g, "").includes(word)) bad(`${where}: word "${word}" is not in the spoken text of "${key}"`);
    };
    scene.shots.forEach((sh, si) => {
      const w = `shot ${sh && sh.id != null ? sh.id : "#" + si}`;
      if (!sh || !sh.id) return bad(`${w}: needs an id (= captions.js SHOTS id)`);
      if (ids.has(sh.id)) bad(`${w}: duplicate id`); ids.add(sh.id);
      if (ctx.shotIds && !ctx.shotIds.includes(sh.id)) bad(`${w}: no <section data-shot="${sh.id}"> in index.html — run node tools/vx-sync.mjs --project <name>`);
      if (sh.cam != null && !V.cams.includes(sh.cam)) bad(`${w}: cam "${sh.cam}" — have: ${V.cams.join(" ")}${guess(sh.cam, V.cams)}`);
      if (sh.enter != null && !V.enters.includes(sh.enter)) bad(`${w}: enter "${sh.enter}" — have: ${V.enters.join(" ")}${guess(sh.enter, V.enters)}`);
      if (sh.deco != null && !V.decos.includes(sh.deco)) bad(`${w}: deco "${sh.deco}" — have: ${V.decos.join(" ")}${guess(sh.deco, V.decos)}`);
      if (typeof sh.bg === "number" && theme && !theme.bgs[sh.bg]) bad(`${w}: bg ${sh.bg} but theme "${scene.theme}" has ${theme.bgs.length} backgrounds (0–${theme.bgs.length - 1})`);
      if (typeof sh.bg === "string" && !isColor(sh.bg)) bad(`${w}: bg "${sh.bg}" must be an index, a token (${V.tokens.join(" ")}) or #hex`);
      if (!Array.isArray(sh.items) || !sh.items.length) bad(`${w}: items must be a non-empty array`);
      const itemIds = new Set((sh.items || []).map((i) => i && i.id).filter(Boolean));
      (sh.items || []).forEach((it, ii) => {
        const iw = `${w} item #${ii}${it && it.id ? ` (${it.id})` : ""}`;
        if (!it || !V.kinds.includes(it.k)) return bad(`${iw}: k "${it && it.k}" — have: ${V.kinds.join(" ")}${guess(it && it.k, V.kinds)}`);
        const allowed = [...V.common, ...V.fields[it.k]];
        for (const f of Object.keys(it)) if (!allowed.includes(f)) bad(`${iw}: unknown field "${f}" for k:"${it.k}"${guess(f, allowed)} (allowed: ${allowed.join(" ")})`);
        if (it.anim != null && !V.anims.includes(it.anim)) bad(`${iw}: anim "${it.anim}" — have: ${V.anims.join(" ")}${guess(it.anim, V.anims)}`);
        if (it.motion != null && !V.motions.includes(it.motion)) bad(`${iw}: motion "${it.motion}" — have: ${V.motions.join(" ")}${guess(it.motion, V.motions)}`);
        if (it.layer != null && !V.layers.includes(it.layer)) bad(`${iw}: layer "${it.layer}" — have: ${V.layers.join(" ")}${guess(it.layer, V.layers)}`);
        if (it.shape != null && !(it.k === "paper" || it.k === "halftone")) bad(`${iw}: shape only applies to paper / halftone`);
        if (it.k === "paper" && it.shape != null && !V.shapes.includes(it.shape)) bad(`${iw}: shape "${it.shape}" — have: ${V.shapes.join(" ")}${guess(it.shape, V.shapes)}`);
        if (it.k === "halftone" && it.shape != null && !["rect", "circle"].includes(it.shape)) bad(`${iw}: halftone shape must be rect or circle`);
        if (it.k === "halftone" && it.dir != null && !V.dirs.includes(it.dir)) bad(`${iw}: dir "${it.dir}" — have: ${V.dirs.join(" ")}`);
        if (it.edge != null && !V.edges.includes(it.edge)) bad(`${iw}: edge "${it.edge}" — have: ${V.edges.join(" ")}`);
        if (it.k === "icon") { if (!it.name || !icons().includes(it.name)) bad(`${iw}: icon "${it.name}" — have: ${icons().join(" ")}${guess(it.name, icons())}`); if (it.chip != null && !V.chips.includes(it.chip)) bad(`${iw}: chip "${it.chip}" — have: ${V.chips.join(" ")}`); }
        if ((it.k === "head" || it.k === "stamp") && !it.text) bad(`${iw}: needs text`);
        if (it.k === "photo" && !it.src) bad(`${iw}: needs src (a path under assets/)`);
        if (it.color != null && !isColor(it.color)) bad(`${iw}: color "${it.color}" must be a token (${V.tokens.join(" ")}) or #hex`);
        if (it.k === "head" && it.chips) (Array.isArray(it.chips) ? it.chips : [it.chips]).forEach((c) => { if (!isColor(c)) bad(`${iw}: chips colour "${c}"`); });
        if (it.at != null) timeOk(it.at, iw + " at");
        if (it.out != null) timeOk(it.out, iw + " out");
        if (it.k === "head" && it.text && /[\[\]]/.test(it.text)) bad(`${iw}: head text takes "|" for a new line and a space for a new chip — no [brackets]`);
      });
      (sh.events || []).forEach((e, ei) => {
        const ew = `${w} event #${ei}`;
        if (!e || !V.events.includes(e.do)) return bad(`${ew}: do "${e && e.do}" — have: ${V.events.join(" ")}${guess(e && e.do, V.events)}`);
        for (const f of Object.keys(e)) if (!V.evFields.includes(f)) bad(`${ew} (${e.do}): unknown field "${f}"${guess(f, V.evFields)}`);
        if (e.at == null) bad(`${ew}: needs at`); else timeOk(e.at, ew + " at");
        for (const id of [].concat(e.id || [], e.ids || [])) if (!itemIds.has(id)) bad(`${ew}: item id "${id}" not in this shot${guess(id, [...itemIds])}`);
        if (["move", "hide", "show", "pulse", "wiggle", "color"].includes(e.do) && !e.id && !e.ids) bad(`${ew}: ${e.do} needs id`);
      });
    });
    if (ctx.shotIds) for (const s of ctx.shotIds) if (!ids.has(s)) bad(`<section data-shot="${s}"> has no shot in scene.js`);
    return P;
  }
  window.VX_VALIDATE = validate;
  window.VX_VOCAB = V;
})();
// genhaha:529e22854d2a
