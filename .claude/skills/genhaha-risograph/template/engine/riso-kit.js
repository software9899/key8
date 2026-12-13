/* riso-kit.js — risograph print look in plain SVG + GSAP (no filter, no mix-blend-mode, no clip-path, no mask → HyperFrames fast capture stays on).
   Idea: a spot-ink print where every plate (yellow → pink → blue …) is printed on its own pass and never lines up exactly.
   Overprint ("multiply") is faked: a shape that sits on two plates is drawn once per plate — the later plate draws its PURE ink full-size and then the PRE-MULTIPLIED colour
   slightly inset (`ov` px), so the offset edge shows pure ink on one side, pure ink on the other and the mixed colour where the plates really overlap.
   Time specs (scene.js `in`, anims `t`, `plateAt`, jolt `t`): number = seconds from the shot start · "@key" caption start · "@key:word" the moment that word is spoken ·
   "@key.end" · "end" (shot end) · optional "+0.3" / "-0.2" suffix.
   Voiced projects: each shot is a <section data-shot="id"> (tools/riso-sync.mjs writes them, tools/tts.mjs retimes them) — the kit reads the shot's start/duration from it.
   Silent projects: plain <section id="sc-id"> and shot.t0 / shot.dur in scene.js (paper slides in 0.5 s before t0).
   Everything is a pure function of the shot data + seeded rng; one paused GSAP timeline, seeked per frame. */
const RISO = (() => {
  // ---- ink palettes (letters stay y r p t b; 2-ink presets map the unused letters to tints/shades of the same inks) and paper stocks ----
  const PALETTES = {
    classic:    { y: "#ffe800", r: "#ff665e", p: "#ff48b0", t: "#00a39a", b: "#0078bf" },   // 4–5 inks: fluorescent pink, blue, yellow, teal, bright red
    pinkblue:   { y: "#ffc9e4", r: "#ff7fc4", p: "#ff48b0", t: "#7ab8e0", b: "#0078bf" },   // 2 inks (use p, b; y/r/t are tints of them)
    yellowteal: { y: "#ffe800", r: "#ffbf1f", p: "#8fd6cf", t: "#00a39a", b: "#00796f" },   // 2 inks (use y, t; the rest are tints/shades)
    sunset:     { y: "#ffd600", r: "#ff5a3c", p: "#ff3d9a", t: "#2aa5a0", b: "#2b2a8c" },   // 3 inks, warmer + indigo
  };
  const PAPERS = { cream: "#f3eee1", white: "#fbfaf5", kraft: "#d8c4a0", mint: "#e1eee4", blush: "#f6e3e0" };
  let PAPER = PAPERS.cream;
  const FRAME = { w: 1080, h: 1920 };                                               // set by RISOD.expand: 1080x1920 portrait or 1920x1080 landscape (parts read RISO.W / RISO.H)
  const INK = { ...PALETTES.classic };
  const ORDER = ["y", "r", "p", "t", "b"];                                         // print order: light inks first
  const BASE_OFF = { y: [2, 3], r: [-2, 2], p: [4, -2], t: [2, -3], b: [-3, 2] };   // each plate's resting misregistration (px)
  const use = (o = {}) => {                                                         // RISO.use({ palette: "pinkblue", paper: "kraft" }) — call at the top of scene.js
    if (o.palette) { const p = typeof o.palette === "string" ? PALETTES[o.palette] : o.palette; if (!p) throw new Error("riso: unknown palette " + o.palette); Object.assign(INK, p); }
    if (o.paper) PAPER = PAPERS[o.paper] || o.paper;
    if (o.frame) { FRAME.w = o.frame[0]; FRAME.h = o.frame[1]; }
    return api;
  };
  const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const hex = (a) => "#" + a.map((v) => Math.round(v).toString(16).padStart(2, "0")).join("");
  const mix = (letters) => {                                                        // multiply the inks, then relax towards the paper (riso ink is a bit translucent)
    const P = rgb(PAPER);
    const m = letters.split("").map((l) => rgb(INK[l])).reduce((a, c) => a.map((v, i) => (v * c[i]) / 255), [255, 255, 255]);
    return hex(m.map((v, i) => v * 0.9 + P[i] * 0.1));
  };
  const colorFor = (letters, i) => (i === 0 ? INK[letters[0]] : mix(letters.slice(0, i + 1)));
  const mulberry = (a) => () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const f = (n) => Math.round(n * 10) / 10;

  // ---- shape → svg string (coordinates are absolute 1080×1920 unless the shape has `tf`; spin/swing shapes are re-centred on (cx,cy)) ----
  function geo(sh, col, op, edge) {         // edge = [pure ink, width]: poly / path overprint — a pure-ink keyline straddling the edge of the mixed fill (shape grows by width/2 = the plate offset)
    const fill = sh.s ? "none" : col, stroke = sh.s ? col : edge ? edge[0] : "none", sw = sh.s ? ` stroke-width="${sh.s}" stroke-linecap="round" stroke-linejoin="round"` : edge ? ` stroke-width="${edge[1]}" stroke-linejoin="round"` : "";
    const a = `fill="${fill}" stroke="${stroke}"${sw} opacity="${op}"`;
    switch (sh.k) {
      case "circle": return `<circle cx="${sh.cx}" cy="${sh.cy}" r="${sh.r}" ${a}/>`;
      case "ellipse": return `<ellipse cx="${sh.cx}" cy="${sh.cy}" rx="${sh.rx}" ry="${sh.ry}" ${a}${sh.rot ? ` transform="rotate(${sh.rot} ${sh.cx} ${sh.cy})"` : ""}/>`;
      case "rect": return `<rect x="${sh.x}" y="${sh.y}" width="${sh.w}" height="${sh.h}" rx="${sh.rx || 0}" ${a}${sh.rot ? ` transform="rotate(${sh.rot} ${sh.x + sh.w / 2} ${sh.y + sh.h / 2})"` : ""}/>`;
      case "poly": return `<polygon points="${sh.pts.map((p) => p.join(",")).join(" ")}" ${a}/>`;
      case "path": return `<path d="${sh.d}" ${a}/>`;
      case "line": return `<line x1="${sh.x1}" y1="${sh.y1}" x2="${sh.x2}" y2="${sh.y2}" stroke="${col}" stroke-width="${sh.s || 6}" stroke-linecap="round" opacity="${op}"/>`;
      default: throw new Error("riso: unknown shape kind " + sh.k);
    }
  }
  // halftone: a grid of dots inside a circle or rect, dot radius ramps along `ang` (degrees) from r0 to r1
  function dots(sh, col, op) {
    const out = [], step = sh.step || 26, ang = ((sh.ang ?? 45) * Math.PI) / 180, ca = Math.cos(ang), sa = Math.sin(ang);
    const bx0 = sh.r ? sh.cx - sh.r : sh.x, by0 = sh.r ? sh.cy - sh.r : sh.y, bw = sh.r ? sh.r * 2 : sh.w, bh = sh.r ? sh.r * 2 : sh.h;
    const cx = bx0 + bw / 2, cy = by0 + bh / 2, half = Math.abs(ca) * bw / 2 + Math.abs(sa) * bh / 2;
    for (let y = by0 + step / 2, row = 0; y < by0 + bh; y += step, row++) for (let x = bx0 + step / 2 + (row % 2) * step / 2; x < bx0 + bw; x += step) {
      if (sh.r && Math.hypot(x - cx, y - cy) > sh.r - 2) continue;
      const u = Math.min(1, Math.max(0, ((x - cx) * ca + (y - cy) * sa) / (2 * half) + 0.5)), r = (sh.r0 ?? 2) + ((sh.r1 ?? 11) - (sh.r0 ?? 2)) * u;
      if (r > 0.6) out.push(`<circle cx="${f(x)}" cy="${f(y)}" r="${f(r)}"/>`);
    }
    return `<g fill="${col}" opacity="${op}">${out.join("")}</g>`;
  }
  // inset copy used for the overprint core (circle / ellipse / rect only)
  const inset = (sh, d) => {
    if (sh.k === "circle") return { ...sh, r: sh.r - d };
    if (sh.k === "ellipse") return { ...sh, rx: sh.rx - d, ry: sh.ry - d };
    if (sh.k === "rect") return { ...sh, x: sh.x + d, y: sh.y + d, w: sh.w - 2 * d, h: sh.h - 2 * d, rx: Math.max(0, (sh.rx || 0) - d) };
    return null;
  };

  function build(tl, S, M) {
    const W = S.w || FRAME.w, H = S.h || FRAME.h, voiced = !!M && !!document.querySelector("section[data-shot]");
    const SLIDE_V = 0.3, SLIDE_S = 0.5;
    document.getElementById("root").style.background = PAPER;
    ["--paper", PAPER, "--ink-b", INK.b, "--ink-p", INK.p].forEach((v, i, a) => { if (i % 2 === 0) document.documentElement.style.setProperty(v, a[i + 1]); });
    S.shots.forEach((shot, si) => {
      const rng = mulberry((S.seed || 1) * 977 + si * 131), sec = document.getElementById("sc-" + shot.id);
      if (!sec) throw new Error("riso: no <section id=\"sc-" + shot.id + "\"> (run tools/riso-sync.mjs)");
      const secStart = parseFloat(sec.dataset.start), slide = shot.slide ?? (voiced ? SLIDE_V : SLIDE_S);
      const t0 = voiced ? (si > 0 ? secStart + slide : secStart) : shot.t0, dur = voiced ? secStart + parseFloat(sec.dataset.duration) - t0 : shot.dur;
      // time spec → seconds from the shot start
      const TS = (v) => {
        if (typeof v === "number") return v;
        let s = String(v), off = 0;
        if (s !== "" && !isNaN(Number(s))) return Number(s);
        const m = s.match(/([+-]\d*\.?\d+)$/); if (m && s[0] !== "-" && s[0] !== "+") { off = parseFloat(m[1]); s = s.slice(0, -m[1].length); }
        if (s === "end") return dur + off;
        if (s === "start") return off;
        if (s[0] === "@") {
          if (!M) throw new Error("riso: '" + v + "' needs captions.js / timing.js (Motion)");
          s = s.slice(1);
          if (s.endsWith(".end")) return M.end(s.slice(0, -4)) - t0 + off;
          const [key, word] = s.split(":"); return (word ? M.atW(key, word) : M.at(key)) - t0 + off;
        }
        throw new Error(`riso: bad time "${v}" in shot ${shot.id}`);
      };
      const jit = shot.jitter ?? 3, shapes = shot.shapes || [], groups = {};
      const base = {}; ORDER.forEach((l) => (base[l] = []));
      const gOrder = [];
      shapes.forEach((sh) => {
        const letters = (sh.p || "b").split("").sort((a, b) => ORDER.indexOf(a) - ORDER.indexOf(b)).join("");
        letters.split("").forEach((pl, li) => {
          const col = sh.col || colorFor(letters, li), op = f((0.84 + rng() * 0.16) * (sh.op ?? 1)), ov = sh.ov ?? 6;
          const one = (s, c) => (s.k === "dots" ? dots(s, c, op) : geo(s, c, op));
          let svg;
          const core = !sh.col && !sh.s && sh.k !== "dots" && li > 0 && ov > 0 ? inset(sh, ov * li) : null;
          const okCore = core && (core.k === "circle" ? core.r > 0 : core.k === "ellipse" ? core.rx > 0 && core.ry > 0 : core.w > 0 && core.h > 0);
          const edgeOk = !okCore && !sh.col && !sh.s && (sh.k === "poly" || sh.k === "path") && li > 0 && ov > 0;
          if (okCore) svg = one(sh, INK[pl]) + one(core, col);   // pure ink, then the mixed core
          else if (edgeOk) svg = geo(sh, INK[pl], op) + geo(sh, col, op, [INK[pl], ov * 1.4]);   // poly / path: pure ink, then the mix with a pure-ink keyline over its edge
          else svg = one(sh, col);
          if (sh.spin) svg = `<g transform="translate(${sh.spin.cx} ${sh.spin.cy})"><g class="sp" data-sp="${sh.spin.dps}"><g transform="translate(${-sh.spin.cx} ${-sh.spin.cy})">${svg}</g></g></g>`;
          if (sh.swing) { const w = sh.swing; svg = `<g transform="translate(${w.cx} ${w.cy})"><g class="sw" data-amp="${w.amp}" data-cyc="${w.cyc ?? 0.5}" data-ph="${w.ph ?? 1}"><g transform="translate(${-w.cx} ${-w.cy})">${svg}</g></g></g>`; }
          if (sh.tf) svg = `<g transform="${sh.tf}">${svg}</g>`;
          if (sh.in != null) svg = `<g class="pop" data-in="${sh.in}">${svg}</g>`;
          if (sh.g) { const k = pl + "|" + sh.g; if (!groups[k]) { groups[k] = { pl, g: sh.g, s: [] }; gOrder.push(k); } groups[k].s.push(svg); }
          else base[pl].push(svg);
        });
      });
      // text = one more plate item (blue by default)
      (shot.text || []).forEach((tx) => {
        const pl = tx.p || "b", rot = tx.rot ? ` transform="rotate(${tx.rot} ${tx.x} ${tx.y})"` : "";
        const esc = (x) => String(x).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
        const t = `<text class="pop" data-in="${tx.in ?? 1.6}" x="${tx.x}" y="${tx.y}" font-size="${tx.size || 120}" text-anchor="${tx.anchor || "middle"}" fill="${tx.col || INK[pl]}" font-family="Kanit" font-weight="${tx.weight || 800}" opacity="0.96"${rot}>${esc(tx.s)}</text>`;
        if (tx.g) { const k = pl + "|" + tx.g; if (!groups[k]) { groups[k] = { pl, g: tx.g, s: [] }; gOrder.push(k); } groups[k].s.push(t); } else base[pl].push(t);
      });
      let layers = "";
      ORDER.forEach((pl) => {
        const gs = gOrder.filter((k) => groups[k].pl === pl).map((k) => `<g class="ag" data-g="${groups[k].g}">${groups[k].s.join("")}</g>`).join("");
        if (base[pl].length || gs) layers += `<g class="plate" data-pl="${pl}">${base[pl].join("")}${gs}</g>`;
      });
      // paper grain + ink-gap speckle (static, seeded)
      const spk = (n, col, rmax, op) => { let o = ""; for (let i = 0; i < n; i++) o += `<circle cx="${f(rng() * W)}" cy="${f(rng() * H)}" r="${f(0.6 + rng() * rmax)}"/>`; return `<g fill="${col}" opacity="${op}">${o}</g>`; };
      const gaps = spk(260, PAPER, 3.4, 0.55), fibres = spk(360, "#7a6a4f", 1.4, 0.16);
      const bg = shot.paper ? PAPERS[shot.paper] || shot.paper : PAPER;
      sec.innerHTML = `<div class="sheet" style="background:${bg}"><svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" xmlns="http://www.w3.org/2000/svg">${fibres}${layers}${gaps}</svg></div>`;
      const sheet = sec.querySelector(".sheet");

      // ---- timing: paper feeds in (`slide` s before t0), plates print one by one, shapes/text pop, groups animate ----
      if (si > 0) tl.fromTo(sheet, { y: H }, { y: 0, duration: slide, ease: "power3.out" }, t0 - slide);
      const plateAt = (shot.plateAt || (voiced ? [0.05, 0.22, 0.4, 0.58, 0.76] : [0.15, 0.65, 1.15, 1.65, 2.15])).map(TS);
      let pi = 0;
      sec.querySelectorAll(".plate").forEach((el) => {
        const pl = el.dataset.pl, off = BASE_OFF[pl], j = [f((rng() - 0.5) * 2 * jit), f((rng() - 0.5) * 2 * jit)];
        const rx = off[0] + j[0], ry = off[1] + j[1], ts = t0 + (plateAt[pi] ?? plateAt[plateAt.length - 1] + 0.35 * (pi - plateAt.length + 1));
        pi++;
        const dir = pi % 2 ? 1 : -1;
        tl.fromTo(el, { opacity: 0, x: rx + dir * 34, y: ry - 22, scale: 1.045, svgOrigin: `${W / 2} ${H / 2}` }, { opacity: 1, x: rx, y: ry, scale: 1, duration: 0.38, ease: "back.out(2.2)" }, ts);
        (shot.jolt || []).forEach((jt) => { const tj = t0 + TS(jt.t); tl.to(el, { x: rx + dir * jt.amp, y: ry - jt.amp * 0.6, duration: 0.09, ease: "power2.out" }, tj).to(el, { x: rx, y: ry, duration: 0.5, ease: "elastic.out(1,0.35)" }, tj + 0.09); });
      });
      sec.querySelectorAll(".pop").forEach((el) => {
        const at = t0 + TS(el.dataset.in) + rng() * 0.12;
        tl.fromTo(el, { opacity: 0, scale: 0.55, transformOrigin: "50% 50%" }, { opacity: 1, scale: 1, duration: 0.34, ease: "back.out(2.4)" }, at);
      });
      sec.querySelectorAll(".sp").forEach((el) => {
        const dps = Number(el.dataset.sp), d = dur + slide + 0.6;
        tl.fromTo(el, { rotation: 0, svgOrigin: "0 0" }, { rotation: dps * d, duration: d, ease: "none" }, Math.max(0, t0 - slide));
      });
      sec.querySelectorAll(".sw").forEach((el) => {          // limb / tail / ear swing around (cx,cy): sine ping-pong between −amp and +amp
        const amp = Number(el.dataset.amp), cyc = Number(el.dataset.cyc), ph = Number(el.dataset.ph);
        tl.fromTo(el, { rotation: -amp * ph, svgOrigin: "0 0" }, { rotation: amp * ph, duration: cyc, ease: "sine.inOut", repeat: Math.ceil((dur + slide + 1) / cyc), yoyo: true }, Math.max(0, t0 - slide));
      });
      Object.entries(shot.anims || {}).forEach(([name, a]) => {
        const els = sec.querySelectorAll(`[data-g="${name}"]`); if (!els.length) return;
        const from = {}, to = {}, T = (a.t || [0, "end"]).map(TS);
        ["x", "y", "rotation", "scale"].forEach((k) => { const v = a[k === "rotation" ? "rot" : k === "scale" ? "sc" : k]; if (v) { from[k] = v[0]; to[k] = v[1]; } });
        if (a.origin) from.svgOrigin = a.origin;
        const d = T[1] - T[0], tw = { ...to, duration: a.cycle || d, ease: a.ease || "none" };
        if (a.cycle) { tw.repeat = Math.ceil(d / a.cycle); if (a.yoyo) tw.yoyo = true; }
        tl.fromTo(els, from, tw, t0 + T[0]);
      });
    });
    return tl;
  }
  const api = { build, use, mix, PALETTES, PAPERS, get PAPER() { return PAPER; }, get INK() { return INK; }, get W() { return FRAME.w; }, get H() { return FRAME.h; } };
  return api;
})();
// genhaha:ae6fb57172bc
