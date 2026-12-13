// ts-kit.js — twist-story engine: a config-driven 2D SVG story player (docs/46). It is a COPY-AND-EXTEND of templates/story-2d/s2d-kit.js (docs/39): the actor / prop / crowd /
// camera / time-spec core is the same (so the story-2d speed lessons apply), plus what the "twist-horror" look needs:
//   · LIGHTING without filters — ambient darkness + vignette per shot (moods), lamp cones, window slabs, spotlights, door-crack light, phone glow, deterministic flicker
//   · UI overlays as data — time chip, name pill (opt-in), red dashed clue ring, plaque/plate/note cards, phone screens (chat/ledger/cams), CCTV frame, sound-wave pill, end card
//   · subtitle mode — white heavy Thai with a gold keyword [คำ] that turns gold exactly when it is spoken, red-box variant   (TS.subtitles)
//   · beat sugar — pushin / jump / blackout / reveal
// Classic script. Load after gsap, timing.js, captions.js, motion.js, ts-rig.js, packs/*.js, scene.js.   <div id="stage"> must exist.
//   const tl = gsap.timeline({ paused: true });  const M = Motion(tl);  TS.build(tl, M, window.TS_SCENE);  TS.subtitles(tl, M);  window.__timelines = { main: tl };
// Why it renders fast: flat colours + gradients only (no filter / blur / drop-shadow / mix-blend-mode / clip-path / mask / css-animation); the camera is one transform per shot (a
// setter-driven clock, its zoom prop is `zm` NOT `z`); everything is a pure function of the GSAP timeline (seeded PRNG, no Math.random / Date). World = 1080×1920 at camera (x:cx0,y:960,z:1); feet line GY ≈ 1250.
(function () {
  const NS = "http://www.w3.org/2000/svg";
  const R = window.TS_RIG;
  const f1 = (n) => Math.round(n * 10) / 10;
  const rngf = (seed) => { let a = (seed >>> 0) || 1; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
  const hash = (s) => { let h = 5381; for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0; return (h >>> 0).toString(36); };
  const O = { svgOrigin: "0 0" };
  const INK = "#2b2b2b";
  const FONT = `font-family="Kanit, sans-serif"`;
  const txt = (s, x, y, size, fill, o = {}) => `<text x="${x}" y="${y}" ${FONT} font-weight="${o.w ?? 800}" font-size="${size}" fill="${fill}" text-anchor="${o.a ?? "middle"}" ${o.stroke ? `stroke="${o.stroke}" stroke-width="${o.sw ?? 10}" paint-order="stroke" stroke-linejoin="round"` : ""}>${s}</text>`;

  window.TS = { version: 1, build };

  function build(tl, M, SCENE) {
    const PACK = (window.TS_PACKS || {})[SCENE.pack];
    if (!PACK) throw new Error(`pack "${SCENE.pack}" not loaded (packs/${SCENE.pack}.js) — have: ${Object.keys(window.TS_PACKS || {}).join(" ")}`);
        const stage = document.getElementById("stage");
    const svg = document.createElementNS(NS, "svg");
    svg.setAttribute("width", 1080); svg.setAttribute("height", 1920); svg.setAttribute("viewBox", "0 0 1080 1920");
    svg.innerHTML = `<defs id="defs"><style>.crowd.pa .fb,.crowd.pb .fa{display:none}</style>${PACK.defs || ""}<pattern id="ts-scan" width="8" height="8" patternUnits="userSpaceOnUse"><rect width="8" height="3" fill="#000" fill-opacity="0.16"/></pattern></defs><g id="shots"></g><g id="ui"></g>`;
    stage.appendChild(svg);
    const defs = svg.querySelector("#defs"), shotsG = svg.querySelector("#shots"), ui = svg.querySelector("#ui");
    const mk = (tag, parent, attrs = {}, html = "") => { const e = document.createElementNS(NS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); if (html) e.innerHTML = html; parent && parent.appendChild(e); return e; };
    const { at, atW, CAP } = M;
    const ST = (target, vars, t) => (t < 0.02 ? gsap.set(target, vars) : tl.set(target, vars, t));
    const secs = {};                                         // shot id → [t0, t1] from the <section data-shot> clips (tools/tts.mjs retimes them)
    document.querySelectorAll("section[data-shot]").forEach((s) => { const t0 = parseFloat(s.dataset.start); secs[s.dataset.shot] = [t0, t0 + parseFloat(s.dataset.duration)]; });
    const F = { cast: SCENE.cast || {}, defs: PACK.cast || {} };
    const castDef = (id) => Object.assign({}, F.defs[F.cast[id]?.rig ?? id] || {}, F.cast[id] || {});

    // time spec → seconds. n = from the shot start · "@key" caption start · "@key:word" the moment the word is spoken · "@key.end" · "+0.3"/"-0.2" suffix · "end" shot end
    function T(sh, v) {
      if (typeof v === "number") return sh.t0 + v;
      let s = String(v), off = 0;
      const m = s.match(/([+-]\d*\.?\d+)$/); if (m && s[0] !== "-" && s[0] !== "+") { off = parseFloat(m[1]); s = s.slice(0, -m[1].length); }
      if (s === "end") return sh.t1 + off;
      if (s === "start") return sh.t0 + off;
      if (s[0] === "@") {
        s = s.slice(1);
        if (s.endsWith(".end")) return M.end(s.slice(0, -4)) + off;
        const [key, word] = s.split(":");
        return (word ? atW(key, word) : at(key)) + off;
      }
      throw new Error(`bad time "${v}" in shot ${sh.id}`);
    }

    // ---------- layers / camera ----------
    const memo = {};
    function layerMarkup(setName, l) {
      const mkey = setName + "/" + l.id, body = memo[mkey] || (memo[mkey] = l.svg());
      return { markup: body, baked: false };
    }

    // ---------- MOODS: ambient darkness + tint + vignette per shot (flat rects + ONE radial gradient; no filter) ----------
    // dark = [colour, alpha] over the whole frame · tint = [colour, alpha] · vig = [alpha, colour, radius px where the vignette reaches full]
    const MOODS = {
      none: {},
      "day-warm": { tint: ["#ffd9a0", 0.10], vig: [0.20, "#2a1a10", 1250] },
      evening: { dark: ["#3a2350", 0.22], tint: ["#ff9a5a", 0.16], vig: [0.40, "#1a0f24", 1100] },
      "night-cold": { dark: ["#071433", 0.50], vig: [0.50, "#02040c", 1050] },
      "horror-dim": { dark: ["#04060e", 0.70], tint: ["#16302a", 0.12], vig: [0.80, "#000000", 900] },
      cctv: { dark: ["#0b1a14", 0.40], vig: [0.35, "#000000", 1200] },
    };
    const moodSpec = (m) => (typeof m === "object" && m ? m : MOODS[m ?? "none"] || (() => { throw new Error(`mood "${m}" — have: ${Object.keys(MOODS).join(" ")}`); })());
    function mkMood(g, shot, si) {
      const sp = moodSpec(shot.mood), vs = Object.assign({ cx: 540, cy: 960 }, shot.vig || {});
      const dark = mk("rect", g, { width: 1080, height: 1920, fill: sp.dark?.[0] ?? "#000", opacity: sp.dark?.[1] ?? 0 });
      const tint = mk("rect", g, { width: 1080, height: 1920, fill: sp.tint?.[0] ?? "#000", opacity: sp.tint?.[1] ?? 0 });
      const lg = mk("g", g, { class: "lg" });
      const gid = "vg" + si, grad = mk("radialGradient", defs, { id: gid, gradientUnits: "userSpaceOnUse", cx: vs.cx, cy: vs.cy, r: vs.r ?? sp.vig?.[2] ?? 1100 });
      const s0 = mk("stop", grad, { offset: vs.hole ?? 0.34, "stop-color": sp.vig?.[1] ?? "#000", "stop-opacity": 0 }), s1 = mk("stop", grad, { offset: 1, "stop-color": sp.vig?.[1] ?? "#000", "stop-opacity": vs.a ?? sp.vig?.[0] ?? 0 });
      mk("rect", g, { width: 1080, height: 1920, fill: `url(#${gid})` });
      const st = { a: vs.a ?? sp.vig?.[0] ?? 0, r: vs.r ?? sp.vig?.[2] ?? 1100, cx: vs.cx, cy: vs.cy, hole: vs.hole ?? 0.34 }, vg = {};
      const put = () => { grad.setAttribute("cx", f1(st.cx)); grad.setAttribute("cy", f1(st.cy)); grad.setAttribute("r", f1(st.r)); s1.setAttribute("stop-opacity", st.a.toFixed(3)); s0.setAttribute("offset", st.hole.toFixed(3)); };
      ["a", "r", "cx", "cy", "hole"].forEach((k) => Object.defineProperty(vg, k, { enumerable: true, get: () => st[k], set: (v) => { st[k] = v; put(); } }));
      return { dark, tint, lg, vg, vst: st, now: { dark: sp.dark ?? [null, 0], tint: sp.tint ?? [null, 0], vig: sp.vig } };
    }

    // ---------- LIGHTS (all stacked gradients with opacity — no blur/blend). Drawn in the world, above the darkness, so a lamp lifts the dark around it ----------
    const gdef = (tag, id, attrs, stops) => { const e = mk(tag, defs, Object.assign({ id }, attrs)); e.innerHTML = stops.map(([o, c, a]) => `<stop offset="${o}" stop-color="${c}" stop-opacity="${a}"/>`).join(""); return `url(#${id})`; };
    function mkLight(sh, spec) {
      const id = spec.id ?? "L" + Object.keys(sh.lights).length, gid = `lt${sh.i}_${id}`, col = spec.color ?? "#ffe7a8", a = spec.a ?? 0.55;
      let x = spec.x ?? 540, y = spec.y ?? 300;
      if (spec.at) { const P = sh.props[spec.at.prop] || sh.actors[spec.at.prop]; if (!P) throw new Error(`shot ${sh.id}: light "${id}" → no prop/actor "${spec.at.prop}"`); x = P.x + (spec.at.dx ?? 0) * (P.s ?? 1); y = P.y + (spec.at.dy ?? 0) * (P.s ?? 1); }
      const g = mk("g", sh.lg, { "data-light": id }); let h = "";
      const rad = (cid, c, aa) => gdef("radialGradient", cid, {}, [[0, c, aa], [0.55, c, aa * 0.45], [1, c, 0]]);
      switch (spec.type ?? "cone") {
        case "cone": {                                               // lamp → trapezoid of light, a pool on the floor, a bulb glow
          const w0 = spec.w0 ?? 50, w = spec.w ?? 420, hh = spec.h ?? 700, lin = gdef("linearGradient", gid + "c", { gradientUnits: "userSpaceOnUse", x1: 0, y1: y, x2: 0, y2: y + hh }, [[0, col, a], [0.7, col, a * 0.5], [1, col, a * 0.18]]);
          h += `<path d="M${f1(x - w0 / 2)} ${f1(y)} L${f1(x + w0 / 2)} ${f1(y)} L${f1(x + w / 2)} ${f1(y + hh)} L${f1(x - w / 2)} ${f1(y + hh)}Z" fill="${lin}"/>`;
          if (spec.pool !== false) h += `<ellipse cx="${f1(x)}" cy="${f1(y + hh)}" rx="${f1(w * 0.56)}" ry="${f1(w * 0.13)}" fill="${rad(gid + "p", col, a * 0.9)}"/>`;
          if (spec.bulb !== false) h += `<circle cx="${f1(x)}" cy="${f1(y)}" r="${spec.bulbR ?? 70}" fill="${rad(gid + "b", "#fff6d0", 0.85)}"/>`;
          break; }
        case "slab": {                                               // window light falling slanted onto the floor / wall
          const w = spec.w ?? 260, hh = spec.h ?? 800, sk = spec.skew ?? -220, lin = gdef("linearGradient", gid + "s", { gradientUnits: "userSpaceOnUse", x1: 0, y1: y, x2: 0, y2: y + hh }, [[0, col, a], [1, col, a * 0.15]]);
          h += `<path d="M${f1(x)} ${f1(y)} h${w} l${sk} ${hh} h${-w}Z" fill="${lin}"/>`; break; }
        case "spot": case "glow": {                                  // a radial pool: spotlight on a character, phone glow, candle
          const r = spec.r ?? (spec.type === "glow" ? 200 : 360);
          h += `<ellipse cx="${f1(x)}" cy="${f1(y)}" rx="${r}" ry="${f1(r * (spec.squash ?? 1))}" fill="${rad(gid + "r", col, a)}"/>`; break; }
        case "crack": {                                              // light spilling under / around a door: a bright line + a spill fan on the floor
          const w = spec.w ?? 10, hh = spec.h ?? 300, sw = spec.spill ?? 260, sy = spec.spillH ?? 200, lin = gdef("linearGradient", gid + "k", { gradientUnits: "userSpaceOnUse", x1: 0, y1: y + hh, x2: 0, y2: y + hh + sy }, [[0, col, a], [1, col, 0]]);
          h += `<rect x="${f1(x - w / 2)}" y="${f1(y)}" width="${w}" height="${hh}" rx="${w / 2}" fill="${col}" opacity="0.9"/><path d="M${f1(x - w / 2)} ${f1(y + hh)} L${f1(x + w / 2)} ${f1(y + hh)} L${f1(x + sw)} ${f1(y + hh + sy)} L${f1(x - sw)} ${f1(y + hh + sy)}Z" fill="${lin}"/>`; break; }
        default: throw new Error(`light type "${spec.type}" — have: cone slab spot glow crack`);
      }
      g.innerHTML = h; gsap.set(g, { opacity: spec.on === false ? 0 : 1 });
      sh.lights[id] = { g, a: spec.on === false ? 0 : 1 };
    }
    // deterministic flicker: [t0,t1] random on/off steps of 0.05 s, then settles at `to`
    function flicker(sh, L, t0, t1, o = {}) {
      const r = rngf(o.seed ?? 5), lo = o.lo ?? 0.1, hi = o.hi ?? 1, p = o.p ?? 0.5;
      for (let t = t0, k = 0; t < t1 - 0.02; t += 0.05 + (r() < 0.3 ? 0.05 : 0), k++) tl.set(L.g, { opacity: r() < p ? lo : hi }, t);
      tl.set(L.g, { opacity: o.to ?? hi }, t1); L.a = o.to ?? hi;
    }

    // ---------- UI overlays as data ----------
    const tw = (s, size) => [...String(s)].length * size * 0.56;                // width estimate (Kanit digits ≈ 0.56 em) — the chip/pill boxes are sized from it
    const pop = (o, i, t, d = 0.3) => { gsap.set(i, { opacity: 0, scale: 0.6, ...O }); tl.to(i, { scale: 1, opacity: 1, duration: d, ease: "back.out(2)", ...O }, t); };
    const unpop = (i, t, d = 0.2) => tl.to(i, { opacity: 0, scale: 0.85, duration: d, ...O }, t);
    const iconSvg = (kind) => kind === "sun" ? `<circle r="9" fill="#f0a020"/>${[0, 45, 90, 135, 180, 225, 270, 315].map((a) => `<path d="M${f1(Math.cos(a * Math.PI / 180) * 14)} ${f1(Math.sin(a * Math.PI / 180) * 14)} L${f1(Math.cos(a * Math.PI / 180) * 20)} ${f1(Math.sin(a * Math.PI / 180) * 20)}" stroke="#f0a020" stroke-width="4" stroke-linecap="round"/>`).join("")}` : kind === "none" ? "" : `<path d="M6 -17 A17 17 0 1 0 17 8 A13 13 0 1 1 6 -17Z" fill="#3b3f63"/>`;
    function chip(sh, e) {                                       // time / place chip: 🌙 23:41 — top-left, slides in
      const t = T(sh, e.at), t2 = e.until != null ? T(sh, e.until) : sh.t1, size = e.size ?? 44, hasIcon = (e.icon ?? "moon") !== "none", x = e.x ?? 70, y = e.y ?? 280;
      const w = (hasIcon ? 100 : 40) + tw(e.text, size) + 24, h = 84;
      const o = mk("g", sh.ui, {}), i = mk("g", o, {}, `<rect width="${f1(w)}" height="${h}" rx="26" fill="#efebe2" fill-opacity="0.95"/>${hasIcon ? `<g transform="translate(48 42)">${iconSvg(e.icon ?? "moon")}</g>` : ""}${txt(e.text, hasIcon ? 84 : 28, 58, size, "#23232c", { a: "start", w: 700 })}`);
      gsap.set(o, { x: x - 420, y, ...O }); gsap.set(i, { opacity: 0 }); tl.set(i, { opacity: 1 }, t); tl.to(o, { x, duration: 0.4, ease: "back.out(1.5)" }, t);
      tl.to(o, { x: x - 420, duration: 0.25, ease: "power2.in" }, t2 - 0.3);
    }
    function pill(sh, e) {                                       // name pill with a coloured dot over a head (OPT-IN: no name chips unless the story asks)
      const t = T(sh, e.at), t2 = e.until != null ? T(sh, e.until) : sh.t1, A = sh.actors[e.who]; if (!A) throw new Error(`shot ${sh.id}: pill → no actor "${e.who}"`);
      const size = e.size ?? 34, w = 70 + tw(e.text, size), p = A.posAt(t);
      const o = mk("g", sh.lg, {}), i = mk("g", o, {}, `<rect x="${f1(-w / 2)}" y="-30" width="${f1(w)}" height="60" rx="30" fill="#f2efe8" fill-opacity="0.95"/><circle cx="${f1(-w / 2 + 30)}" cy="0" r="10" fill="${e.dot ?? "#f2c23a"}"/>${txt(e.text, f1(-w / 2 + 52), 12, size, "#23232c", { a: "start", w: 700 })}`);
      gsap.set(o, { x: p[0] + (e.dx ?? 0) * A.s, y: p[1] - (e.dy ?? 470) * A.s, ...O }); pop(o, i, t); unpop(i, t2 - 0.2);
    }
    function ring(sh, e) {                                       // red dashed clue circle that draws itself clockwise around something (world coords; `space:"screen"` = screen coords 0–1080 drawn in the UI layer, above cards/phones — list the ring AFTER the phone/card event)
      const t = T(sh, e.at), t2 = e.until != null ? T(sh, e.until) : sh.t1, r = e.r ?? 120, col = e.color ?? "#e23b3b", n = e.dashes ?? 16;
      let x = e.x ?? 540, y = e.y ?? 700; const P = e.on ? (sh.props[e.on] || sh.actors[e.on]) : null;
      if (P && e.space !== "screen") { const q = P.posAt ? P.posAt(t) : [P.x, P.y]; x = q[0] + (e.dx ?? 0) * (P.s ?? 1); y = q[1] + (e.dy ?? -200) * (P.s ?? 1); }
      const o = mk("g", e.space === "screen" ? sh.ui : sh.lg, {}); gsap.set(o, { x, y, ...O });
      const dashes = [];
      for (let k = 0; k < n; k++) { const a0 = (k / n) * Math.PI * 2 - Math.PI / 2, a1 = a0 + (Math.PI * 2 / n) * 0.62; const d = mk("path", o, { d: `M${f1(Math.cos(a0) * r)} ${f1(Math.sin(a0) * r)} A${r} ${r} 0 0 1 ${f1(Math.cos(a1) * r)} ${f1(Math.sin(a1) * r)}`, fill: "none", stroke: col, "stroke-width": e.w ?? 9, "stroke-linecap": "round", opacity: 0 }); dashes.push(d); tl.set(d, { opacity: 1 }, t + k * (e.draw ?? 0.03)); }
      const dur = (e.draw ?? 0.03) * n;
      for (let k = 0; k < 3; k++) { tl.to(o, { scale: 1.06, duration: 0.3, ease: "sine.inOut", ...O }, t + dur + k * 0.6); tl.to(o, { scale: 1, duration: 0.3, ease: "sine.inOut", ...O }, t + dur + k * 0.6 + 0.3); }
      dashes.forEach((d) => tl.set(d, { opacity: 0 }, t2));
    }
    function card(sh, e) {                                       // inserts: plaque (kicker + title, red edge) · plate (house number) · note (paper with lines)
      const t = T(sh, e.at), t2 = e.until != null ? T(sh, e.until) : sh.t1, v = e.variant ?? "plaque", x = e.x ?? 540, y = e.y ?? 560, o = mk("g", sh.ui, {});
      let h = "";
      if (v === "plaque") { const w = e.w ?? Math.max(560, tw(e.title, 60) + 120), hh = e.h ?? 200; h = `<rect x="${f1(-w / 2 + 8)}" y="${-hh / 2 + 10}" width="${f1(w)}" height="${hh}" rx="22" fill="#000" opacity="0.28"/><rect x="${f1(-w / 2)}" y="${-hh / 2}" width="${f1(w)}" height="${hh}" rx="22" fill="#efe7da"/><rect x="${f1(-w / 2)}" y="${-hh / 2}" width="14" height="${hh}" rx="7" fill="${e.edge ?? "#c92a2a"}"/>${e.kicker ? txt(e.kicker, f1(-w / 2 + 44), -hh / 2 + 62, 32, "#6b6258", { a: "start", w: 500 }) : ""}${txt(e.title, f1(-w / 2 + 44), hh / 2 - 44, 64, "#1c1c24", { a: "start", w: 800 })}`; }
      else if (v === "plate") { const w = e.w ?? 300, hh = e.h ?? 190; h = `<rect x="${-w / 2 + 8}" y="${-hh / 2 + 10}" width="${w}" height="${hh}" rx="26" fill="#000" opacity="0.28"/><rect x="${-w / 2}" y="${-hh / 2}" width="${w}" height="${hh}" rx="26" fill="#1d4f9c"/><rect x="${-w / 2 + 12}" y="${-hh / 2 + 12}" width="${w - 24}" height="${hh - 24}" rx="18" fill="none" stroke="#f4f4f0" stroke-width="6"/>${txt(e.title, 0, 40, 130, "#f8f8f2", { w: 800 })}`; }
      else if (v === "note") { const lines = e.lines || [e.title], w = e.w ?? 520, hh = 120 + lines.length * 58; h = `<g transform="rotate(${e.rot ?? -3})"><rect x="${-w / 2 + 8}" y="${-hh / 2 + 10}" width="${w}" height="${hh}" fill="#000" opacity="0.26"/><rect x="${-w / 2}" y="${-hh / 2}" width="${w}" height="${hh}" fill="#f3edd2"/><rect x="${-60}" y="${-hh / 2 - 22}" width="120" height="44" fill="#d9d4b8" opacity="0.9"/>${lines.map((l, k) => txt(l, 0, -hh / 2 + 84 + k * 58, e.size ?? 42, "#2a2a30", { w: 600 })).join("")}</g>`; }
      else throw new Error(`card variant "${v}" — have: plaque plate note`);
      const i = mk("g", o, {}, h); gsap.set(o, { x, y, ...O }); pop(o, i, t, 0.34); unpop(i, t2 - 0.15);
    }
    function phone(sh, e) {                                      // phone screens: alert (lock screen + notification) · chat · ledger · cams (camera list)
      const t = T(sh, e.at), t2 = e.until != null ? T(sh, e.until) : sh.t1, w = e.w ?? 600, hh = e.h ?? 1040, x = e.x ?? 540, y = e.y ?? 790, kind = e.kind ?? "alert", rows = e.rows || [];
      const o = mk("g", sh.ui, {}), body = mk("g", o, {}), dark = kind === "cams" || kind === "alert";
      let h = `<rect x="${-w / 2 + 10}" y="${-hh / 2 + 14}" width="${w}" height="${hh}" rx="64" fill="#000" opacity="0.3"/><rect x="${-w / 2}" y="${-hh / 2}" width="${w}" height="${hh}" rx="64" fill="#0d0e14"/><rect x="${-w / 2 + 18}" y="${-hh / 2 + 18}" width="${w - 36}" height="${hh - 36}" rx="48" fill="${dark ? "#15171f" : "#f4f5f8"}"/><rect x="-60" y="${-hh / 2 + 34}" width="120" height="30" rx="15" fill="#0d0e14"/>`;
      const mkRow = (inner, rt) => { const r = mk("g", body, { opacity: 0 }, inner); tl.set(r, { opacity: 1 }, rt); return r; };
      mk("g", body, {}, h);
      const L = -w / 2 + 50, Rr = w / 2 - 50, top = -hh / 2 + 120;
      if (kind === "alert") {
        mk("g", body, {}, txt(e.clock ?? "02:13", 0, top + 150, 190, "#f4f4f8", { w: 300 }) + txt(e.date ?? "", 0, top + 10, 36, "#9aa0b4", { w: 500 }));
        rows.forEach((r, k) => { const rt = r.at != null ? T(sh, r.at) : t + 0.5 + k * 0.6, cy = top + 330 + k * 230; const c = mkRow(`<rect x="${L}" y="${cy}" width="${Rr - L}" height="190" rx="30" fill="#2a2d3a"/><circle cx="${L + 54}" cy="${cy + 54}" r="22" fill="${r.dot ?? "#e23b3b"}"/>${txt(r.title ?? "", L + 96, cy + 66, 34, "#fff", { a: "start", w: 700 })}${txt(r.text ?? "", L + 36, cy + 130, 32, "#c9cddb", { a: "start", w: 500 })}`, rt); gsap.set(c, { y: -30 }); tl.to(c, { y: 0, duration: 0.3, ease: "back.out(1.6)" }, rt); });
      } else if (kind === "chat") {
        mk("g", body, {}, `<rect x="${-w / 2 + 18}" y="${-hh / 2 + 18}" width="${w - 36}" height="130" rx="48" fill="#ffffff"/>${txt(e.title ?? "", 0, -hh / 2 + 104, 40, "#23232c", { w: 700 })}`);
        let cy = top + 60; rows.forEach((r, k) => { const rt = r.at != null ? T(sh, r.at) : t + 0.5 + k * 0.7, bw = Math.min(Rr - L - 20, tw(r.text, 36) + 56), me = r.from === "me", bx = me ? Rr - bw : L; const c = mkRow(`<rect x="${bx}" y="${cy}" width="${bw}" height="74" rx="37" fill="${me ? "#3b82f6" : "#e3e5ec"}"/>${txt(r.text, bx + 28, cy + 50, 36, me ? "#fff" : "#23232c", { a: "start", w: 600 })}`, rt); gsap.set(c, { y: 24 }); tl.to(c, { y: 0, duration: 0.25, ease: "power2.out" }, rt); cy += 98; });
      } else if (kind === "ledger") {
        mk("g", body, {}, `<rect x="${-w / 2 + 18}" y="${-hh / 2 + 18}" width="${w - 36}" height="150" rx="48" fill="#1f3a6a"/>${txt(e.title ?? "", L, -hh / 2 + 82, 40, "#fff", { a: "start", w: 700 })}${txt(e.sub ?? "", L, -hh / 2 + 132, 26, "#b9c6e2", { a: "start", w: 500 })}`);
        let cy = top + 90; rows.forEach((r, k) => { const rt = r.at != null ? T(sh, r.at) : t + 0.4 + k * 0.45; mkRow(`${txt(r.label, L, cy + 36, 30, "#23232c", { a: "start", w: 600 })}${txt(r.sub ?? "", L, cy + 74, 22, "#8a8f9e", { a: "start", w: 400 })}${txt(r.amount, Rr, cy + 52, 34, r.color ?? "#c92a2a", { a: "end", w: 800 })}<path d="M${L} ${cy + 96} H${Rr}" stroke="#dfe2ea" stroke-width="3"/>`, rt); cy += 118; });
      } else if (kind === "cams") {
        mk("g", body, {}, txt(e.title ?? "กล้องบ้าน", L, -hh / 2 + 104, 40, "#fff", { a: "start", w: 700 }) + txt(e.sub ?? "", Rr, -hh / 2 + 104, 28, "#9aa0b4", { a: "end", w: 500 }));
        const tiles = e.tiles || [], cw = (Rr - L - 20) / 2, ch = 300; tiles.forEach((tl2, k) => { const cx = L + (k % 2) * (cw + 20), cy = top + 40 + Math.floor(k / 2) * (ch + 24), rt = tl2.at != null ? T(sh, tl2.at) : t + 0.3 + k * 0.25;
          mkRow(`<rect x="${cx}" y="${cy}" width="${cw}" height="${ch}" rx="22" fill="#1d2a25"/>${tl2.fig ? `<circle cx="${cx + cw / 2}" cy="${cy + 120}" r="26" fill="#cfd8d0"/><path d="M${cx + cw / 2 - 38} ${cy + 230} Q${cx + cw / 2} ${cy + 150} ${cx + cw / 2 + 38} ${cy + 230}Z" fill="#cfd8d0"/>` : tl2.off ? txt("ไม่มีสัญญาณ", cx + cw / 2, cy + 160, 28, "#6a7a72", { w: 500 }) : ""}${txt(tl2.label, cx + 18, cy + 40, 26, "#e8efe9", { a: "start", w: 600 })}<circle cx="${cx + cw - 30}" cy="${cy + 32}" r="8" fill="${tl2.off ? "#6a7a72" : "#e23b3b"}"/>${e.sel === k ? `<rect x="${cx}" y="${cy}" width="${cw}" height="${ch}" rx="22" fill="none" stroke="#f2c23a" stroke-width="7"/>` : ""}`, rt); });
      }
      gsap.set(o, { x, y: y + 360, opacity: 0, ...O }); tl.to(o, { y, opacity: 1, duration: 0.4, ease: "power3.out" }, t); tl.to(o, { y: y + 360, opacity: 0, duration: 0.28, ease: "power2.in" }, t2 - 0.3);
    }
    function cctv(sh, e) {                                       // full-frame CCTV look: green-grey wash, scanlines, corner brackets, blinking REC, label, ticking timestamp
      const t = T(sh, e.at), t2 = e.until != null ? T(sh, e.until) : sh.t1, o = mk("g", sh.ui, { opacity: 0 }), W = 1080, H = 1920, m = 54, b = 90;
      let h = `<rect width="${W}" height="${H}" fill="#0b1a14" opacity="${e.wash ?? 0.34}"/><rect width="${W}" height="${H}" fill="url(#ts-scan)"/>`;
      [[m, m, 1, 1], [W - m, m, -1, 1], [m, H - m, 1, -1], [W - m, H - m, -1, -1]].forEach(([x, y, sx, sy]) => (h += `<path d="M${x} ${y + sy * b} V${y} H${x + sx * b}" fill="none" stroke="#e9f0ea" stroke-width="7" opacity="0.85"/>`));
      h += txt(e.label ?? "CAM 1", m + 8, 306, 40, "#e9f0ea", { a: "start", w: 700, stroke: "#0008", sw: 8 });
      mk("g", o, {}, h);
      const rec = mk("g", o, {}, `<circle cx="${W - m - 150}" cy="294" r="14" fill="#e23b3b"/>${txt("REC", W - m - 120, 308, 38, "#e9f0ea", { a: "start", w: 700 })}`);
      for (let k = 0, tt = t; tt < t2; k++, tt += 0.5) tl.set(rec.firstChild, { opacity: k % 2 ? 0.15 : 1 }, tt);
      const [hh0, mm0, ss0] = (e.time ?? "02:13:07").split(":").map(Number), n = Math.ceil(t2 - t) + 1;
      for (let k = 0; k < n; k++) { const tot = hh0 * 3600 + mm0 * 60 + ss0 + k, s = `${String(Math.floor(tot / 3600) % 24).padStart(2, "0")}:${String(Math.floor(tot / 60) % 60).padStart(2, "0")}:${String(tot % 60).padStart(2, "0")}`; const el = mk("g", o, { opacity: 0 }, txt(s, m + 8, 374, 44, "#e9f0ea", { a: "start", w: 600, stroke: "#0008", sw: 8 })); tl.set(el, { opacity: 1 }, t + k); tl.set(el, { opacity: 0 }, t + k + 1); }
      tl.set(o, { opacity: 1 }, t); tl.set(o, { opacity: 0 }, t2);
    }
    function wave(sh, e) {                                       // sound-wave pill (voicemail / whisper): bars driven by a setter-clock
      const t = T(sh, e.at), t2 = e.until != null ? T(sh, e.until) : sh.t1, n = e.bars ?? 13, w = e.w ?? 420, x = e.x ?? 540, y = e.y ?? 560, gap = (w - 120) / n;
      const o = mk("g", sh.ui, {}), i = mk("g", o, {}, `<rect x="${-w / 2}" y="-44" width="${w}" height="88" rx="44" fill="#efebe2" fill-opacity="0.95"/><circle cx="${-w / 2 + 44}" cy="0" r="20" fill="#23232c"/><path d="M${-w / 2 + 38} -9 L${-w / 2 + 38} 9 L${-w / 2 + 54} 0Z" fill="#efebe2"/>`);
      const bars = Array.from({ length: n }, (_, k) => mk("rect", i, { x: f1(-w / 2 + 90 + k * gap), y: -6, width: f1(gap * 0.5), height: 12, rx: f1(gap * 0.25), fill: "#23232c" }));
      const ph = {}; let v = 0; Object.defineProperty(ph, "v", { get: () => v, set: (val) => { v = val; bars.forEach((b, k) => { const hgt = 10 + 56 * Math.abs(Math.sin(val * 7.3 + k * 1.9) * Math.cos(val * 3.1 + k * 0.7)); b.setAttribute("height", f1(hgt)); b.setAttribute("y", f1(-hgt / 2)); }); } });
      gsap.set(o, { x, y, ...O }); pop(o, i, t); tl.fromTo(ph, { v: 0 }, { v: (t2 - t) * 2.2, duration: t2 - t, ease: "none", immediateRender: false }, t); unpop(i, t2 - 0.2);
    }
    function endcard(sh, e) {                                    // "(จบ)" / "(ต่อ)" over black
      const t = T(sh, e.at), o = mk("g", sh.ui, { opacity: 0 }, `<rect width="1080" height="1920" fill="${e.bg ?? "#000"}"/>${txt(e.text ?? "(จบ)", 540, 960, e.size ?? 150, e.color ?? "#f4efe6", { w: 800 })}${e.sub ? txt(e.sub, 540, 1060, 44, "#c8a64a", { w: 500 }) : ""}`);
      tl.to(o, { opacity: 1, duration: e.d ?? 0.5 }, t);
    }

    const shotEls = [];
    SCENE.shots.forEach((shot, si) => {
      const [t0, t1] = secs[shot.id] || (() => { throw new Error(`no <section data-shot="${shot.id}"> in index.html — run: node tools/ts-sync.mjs --project <name>`); })();
      const sh = { id: shot.id, t0, t1, i: si, cfg: shot };
      const set = PACK.sets[shot.set]; if (!set) throw new Error(`shot ${shot.id}: set "${shot.set}" not in pack ${SCENE.pack} — have: ${Object.keys(PACK.sets).join(" ")}`);
      const g = mk("g", shotsG, { id: "sh-" + shot.id, display: "none" });
      sh.g = g;
      const camg = mk("g", g, {});
      const ref = set.ref || [900, 960];
      const layers = [];
      const addLayers = (front) => (set.layers || []).filter((l) => !!l.front === front).forEach((l) => {
        const lg = mk("g", camg, { class: "ly" }), lm = layerMarkup(shot.set, l);
        lg.innerHTML = lm.markup; layers.push({ g: lg, f: l.f, baked: lm.baked });
      });
      addLayers(false);
      const act = mk("g", camg, { class: "act" });
      sh.act = act;
      addLayers(true);
      const mood = mkMood(g, shot, si), lg = mood.lg;

      // camera clock: cam.x/y/z/sx/sy are tweened; every set re-applies the transforms (cheap: 1 + #layers attributes)
      const st = { x: shot.cam?.x ?? ref[0], y: shot.cam?.y ?? ref[1], zm: shot.cam?.z ?? 1, sx: 0, sy: 0, dx: 0, dy: 0, dz: 0, pz: 0 };
      const cam = {}; ["x", "y", "zm", "sx", "sy", "dx", "dy", "dz", "pz"].forEach((k) => Object.defineProperty(cam, k, { enumerable: true, get: () => st[k], set: (v) => { st[k] = v; apply(); } }));
      function apply() {
        const cx = st.x + st.dx, cy = st.y + st.dy;
        const tr = `translate(${f1(540 + st.sx)} ${f1(960 + st.sy)}) scale(${(st.zm + st.dz + st.pz).toFixed(4)}) translate(${f1(-cx)} ${f1(-cy)})`; camg.setAttribute("transform", tr); lg.setAttribute("transform", tr);
        for (const l of layers) l.g.setAttribute("transform", `translate(${f1((cx - ref[0]) * (1 - l.f))} ${f1((cy - ref[1]) * (1 - l.f))})`);
      }
      apply();
      sh.cam = cam; sh.st = st;
      // slow push-in over the whole shot (a living picture for free): shot.drift = { x, y, z } deltas
      if (shot.drift) tl.fromTo(cam, { dx: 0, dy: 0, dz: 0 }, { dx: shot.drift.x ?? 0, dy: shot.drift.y ?? 0, dz: shot.drift.z ?? 0, duration: t1 - t0, ease: "none", immediateRender: false }, t0);
      sh.camNow = { x: st.x, y: st.y, z: st.zm };            // build-time track of the camera for `cam` events
      sh.lg = lg; sh.mood = mood; sh.lights = {}; mood.vnow = { a: mood.vst.a, r: mood.vst.r, cx: mood.vst.cx, cy: mood.vst.cy, hole: mood.vst.hole };
      shotEls.push(sh);
    });

    // ---------- crowd frames (pose A / B), built once per palette ----------
    const frameCache = {};
    function poseStatic(root, pose) {
      const P = R.POSES[pose] || R.POSES.zombie, S = { A: 1, B: -1 };
      for (const k of ["A", "B"]) { const up = root.querySelector(`.arm${k}.up`), fo = root.querySelector(`.arm${k}.fo`); up && up.setAttribute("transform", `rotate(${P[k][0] * S[k]})`); fo && fo.setAttribute("transform", `rotate(${P[k][1] * S[k]})`); }
    }
    function crowdFrame(castId, frame, pose = "zombie") {
      const key = castId + ":" + frame + ":" + pose;
      if (frameCache[key]) return frameCache[key];
      const id = "cf" + hash(key), gg = mk("g", defs, { id });
      gg.innerHTML = R.puppet(castDef(castId));
      const leg = frame === "a" ? 18 : -18;
      const lA = gg.querySelector(".legA"), lB = gg.querySelector(".legB");
      lA.setAttribute("transform", `rotate(${leg})`); lB.setAttribute("transform", `rotate(${leg})`);   // both legs swing the same side → a shuffle step
      poseStatic(gg, pose);
      gg.querySelector(".body").setAttribute("transform", `rotate(${frame === "a" ? 7 : 10} 0 -146) translate(0 ${frame === "a" ? 0 : -8})`);
      const face = castDef(castId).kind === "zombie" ? "zombie" : "scream";
      gg.querySelectorAll(".f").forEach((f) => f.setAttribute("opacity", f.classList.contains("f-" + face) ? 1 : 0));
      return (frameCache[key] = id);
    }

    // ---------- actors ----------
    function actor(sh, spec) {
      const def = castDef(spec.cast ?? spec.id), s = spec.s ?? 1, flip = spec.flip ? -1 : 1;
      const outer = mk("g", sh.act, { class: "actor", "data-id": spec.id }), inner = mk("g", outer, {}, R.puppet(def));
      gsap.set(outer, { x: spec.x ?? 540, y: spec.y ?? 1250, scaleX: s * flip, scaleY: s, ...O });
      const q = (sel) => inner.querySelector(sel);
      const arms = { A: [q(".armA.up"), q(".armA.fo")], B: [q(".armB.up"), q(".armB.fo")] }, legs = { A: q(".legA"), B: q(".legB") };
      const body = q(".body"), bodyw = q(".bodyw"), head = q(".hd"), talk = q(".talk");
      const sign = { A: 1, B: -1 };
      const A = { id: spec.id, outer, inner, def, s, flip, x: spec.x ?? 540, y: spec.y ?? 1250, cur: JSON.parse(JSON.stringify(R.POSES.idle)), face: spec.face ?? (def.face ?? (def.kind === "zombie" ? "zombie" : "neutral")), followers: [], segs: [], vis: spec.t == null, rng: rngf(spec.seed ?? (spec.id.length * 97 + 11)) };
      const setPoseNow = (P) => { for (const k of ["A", "B"]) [0, 1].forEach((j) => gsap.set(arms[k][j], { rotation: P[k][j] * sign[k], ...O })); gsap.set(legs.A, { rotation: P.lA, ...O }); gsap.set(legs.B, { rotation: -P.lB, ...O }); gsap.set(body, { rotation: P.lean, svgOrigin: "0 -146" }); gsap.set(head, { rotation: P.head, ...O }); };
      const P0 = R.POSES[spec.pose ?? (def.kind === "zombie" ? "zombie" : "idle")];
      setPoseNow(P0); A.cur = JSON.parse(JSON.stringify(P0));
      { const dflt = def.face ?? (def.kind === "zombie" ? "zombie" : "neutral"); if (spec.face && spec.face !== dflt) { gsap.set(q(".f-" + dflt), { opacity: 0 }); gsap.set(q(".f-" + spec.face), { opacity: 1 }); } }
      A.pose = (name, t, d = 0.28, ease = "back.out(1.6)") => {
        const P = typeof name === "string" ? R.POSES[name] : name; if (!P) throw new Error(`pose "${name}" — have: ${Object.keys(R.POSES).join(" ")}`);
        for (const k of ["A", "B"]) [0, 1].forEach((j) => tl.fromTo(arms[k][j], { rotation: A.cur[k][j] * sign[k] }, { rotation: P[k][j] * sign[k], duration: d, ease, ...O, immediateRender: false }, t));
        tl.fromTo(legs.A, { rotation: A.cur.lA }, { rotation: P.lA, duration: d, ease, ...O, immediateRender: false }, t);
        tl.fromTo(legs.B, { rotation: -A.cur.lB }, { rotation: -P.lB, duration: d, ease, ...O, immediateRender: false }, t);
        tl.fromTo(body, { rotation: A.cur.lean }, { rotation: P.lean, duration: d, ease: "power2.out", svgOrigin: "0 -146", immediateRender: false }, t);
        tl.fromTo(head, { rotation: A.cur.head }, { rotation: P.head, duration: d, ease, ...O, immediateRender: false }, t);
        A.cur = JSON.parse(JSON.stringify(P)); return A;
      };
      const faces = inner.querySelectorAll(".f");
      A.setFace = (t, name) => { if (!R.FACES[name]) throw new Error(`face "${name}" — have: ${Object.keys(R.FACES).join(" ")}`); ST(q(".f-" + A.face), { opacity: 0 }, t); ST(q(".f-" + name), { opacity: 1 }, t); A.face = name; return A; };
      A.say = (c0, c1, o = {}) => {
        ST(talk, { opacity: 1 }, c0); let t = c0, open = true;
        while (t < c1 - 0.05) { const d = 0.1 + A.rng() * 0.08; ST(talk, { attr: { ry: f1(open ? 6 + A.rng() * 10 : 2) } }, t); open = !open; t += d; }
        tl.set(talk, { opacity: 0 }, c1);
        if (o.gesture !== false) { A.pose(A.rng() < 0.5 ? "talk" : "talk2", c0, 0.22); A.pose("idle", c1 - 0.05, 0.3, "power2.inOut"); }
      };
      A.hop = (t, h = 50) => { tl.to(bodyw, { y: -h, duration: 0.15, ease: "power2.out" }, t); tl.to(bodyw, { y: 0, duration: 0.2, ease: "bounce.out" }, t + 0.15); };
      A.tilt = (t, deg, d = 0.3) => tl.to(head, { rotation: deg, duration: d, ease: "back.out(1.8)", ...O }, t);
      A.shake = (t, amp = 10, n = 6) => { for (let k = 0; k < n; k++) tl.to(inner, { x: (k % 2 ? -1 : 1) * amp * (1 - k / n), duration: 0.05 }, t + k * 0.05); tl.to(inner, { x: 0, duration: 0.05 }, t + n * 0.05); };
      A.spin = (t, d = 0.5) => { tl.fromTo(inner, { rotation: 0 }, { rotation: 360, duration: d, ease: "power2.inOut", svgOrigin: "0 -200", immediateRender: false }, t); };
      A.posAt = (t) => { let p = [spec.x ?? 540, spec.y ?? 1250]; for (const g of A.segs) { if (t >= g.t1) p = [g.x1, g.y1]; else if (t > g.t0) { const k = (t - g.t0) / (g.t1 - g.t0); p = [g.x0 + (g.x1 - g.x0) * k, g.y0 + (g.y1 - g.y0) * k]; break; } else break; } return p; };
      A.move = (t, d, x, y, ease = "power2.inOut") => { A.segs.push({ t0: t, t1: t + d, x0: A.x, y0: A.y, x1: x, y1: y }); tl.fromTo(outer, { x: A.x, y: A.y }, { x, y, duration: d, ease, immediateRender: false }, t); A.followers.forEach((f) => f.moveBy(t, d, x - A.x, y - A.y, ease)); A.x = x; A.y = y; };
      A.scaleTo = (t, d, ns) => { tl.fromTo(outer, { scaleX: A.s * flip, scaleY: A.s }, { scaleX: ns * flip, scaleY: ns, duration: d, ease: "power2.inOut", ...O, immediateRender: false }, t); A.s = ns; };
      A.look = (t, dir) => { A.flipTo(t, dir); };
      A.flipTo = (t, dir) => { const nf = dir < 0 ? -1 : 1; if (nf !== A.flip) { tl.set(outer, { scaleX: A.s * nf }, t); A.flip = nf; } };
      A.show = (t, anim = "pop", d = 0.4) => {
        gsap.set(inner, { opacity: 0 });
        if (anim === "pop") { gsap.set(inner, { scale: 0, ...O }); tl.to(inner, { scale: 1, opacity: 1, duration: d, ease: "back.out(2)", ...O }, t); }
        else if (anim === "drop") { gsap.set(inner, { y: -900 }); tl.to(inner, { y: 0, opacity: 1, duration: d, ease: "bounce.out" }, t); }
        else if (anim === "slide") { const dx = spec.x < 540 ? -900 : 900; gsap.set(inner, { x: dx }); tl.to(inner, { x: 0, opacity: 1, duration: d + 0.3, ease: "power3.out" }, t); }
        else if (anim === "cut") tl.set(inner, { opacity: 1 }, t);
        else tl.to(inner, { opacity: 1, duration: d }, t);
      };
      A.hide = (t, d = 0.2) => (d <= 0 ? tl.set(inner, { opacity: 0 }, t) : tl.to(inner, { opacity: 0, scale: 0.7, duration: d, ...O }, t));
      // walking: legs/arms scissor on a yoyo (seekable), body bob, x tween. The whole cycle ends exactly at t0+n*per/2, then the pose is restored.
      A.walk = (t0, t1, x, o = {}) => {
        const g = Object.assign({}, R.GAITS[o.gait ?? "walk"]), per = g.per, half = per / 2, n = Math.max(1, Math.round((t1 - t0) / half)), dur = n * half;
        if (o.flipToward !== false) A.flipTo(t0, x < A.x ? -1 : 1);
        const base = R.POSES[g.pose ?? "idle"], armSw = g.arm;
        if (g.pose) A.pose(g.pose, t0, 0.2);
        tl.fromTo(legs.A, { rotation: g.leg }, { rotation: -g.leg, duration: half, yoyo: true, repeat: n - 1, ease: "sine.inOut", ...O, immediateRender: false }, t0);
        tl.fromTo(legs.B, { rotation: g.leg }, { rotation: -g.leg, duration: half, yoyo: true, repeat: n - 1, ease: "sine.inOut", ...O, immediateRender: false }, t0);   // B's sign is mirrored (-lB) so the same numbers scissor
        if (!g.pose) { [0, 1].forEach((j) => { tl.fromTo(arms.A[j], { rotation: base.A[j] - armSw }, { rotation: base.A[j] + armSw, duration: half, yoyo: true, repeat: n - 1, ease: "sine.inOut", ...O, immediateRender: false }, t0); tl.fromTo(arms.B[j], { rotation: -(base.B[j] + armSw) }, { rotation: -(base.B[j] - armSw), duration: half, yoyo: true, repeat: n - 1, ease: "sine.inOut", ...O, immediateRender: false }, t0); }); }
        tl.fromTo(bodyw, { y: 0 }, { y: -g.bob, duration: half / 2, yoyo: true, repeat: n * 2 - 1, ease: "sine.out", immediateRender: false }, t0);
        tl.fromTo(body, { rotation: A.cur.lean }, { rotation: g.lean, duration: 0.2, ease: "power2.out", svgOrigin: "0 -146", immediateRender: false }, t0);
        if (g.head) tl.fromTo(head, { rotation: -g.head }, { rotation: g.head, duration: half * 1.3, yoyo: true, repeat: Math.max(1, Math.round(dur / (half * 1.3)) - 1), ease: "sine.inOut", ...O, immediateRender: false }, t0);
        if (g.sway) tl.fromTo(inner, { rotation: -g.sway }, { rotation: g.sway, duration: half, yoyo: true, repeat: n - 1, ease: "sine.inOut", svgOrigin: "0 0", immediateRender: false }, t0);
        const x0 = A.x, y0 = A.y, ty = o.y ?? A.y; A.segs.push({ t0, t1, x0, y0, x1: x, y1: ty });
        tl.fromTo(outer, { x: x0, y: y0 }, { x, y: ty, duration: t1 - t0, ease: o.ease ?? "none", immediateRender: false }, t0);
        A.followers.forEach((f) => f.moveBy(t0, t1 - t0, x - x0, ty - y0, o.ease ?? "none"));
        // restore: legs back to the rest pose of the current arm pose
        const rest = R.POSES[g.pose ?? "idle"]; const te = t0 + dur;
        tl.fromTo(legs.A, { rotation: n % 2 ? -g.leg : g.leg }, { rotation: A.cur.lA, duration: 0.15, ...O, immediateRender: false }, te);
        tl.fromTo(legs.B, { rotation: n % 2 ? -g.leg : g.leg }, { rotation: -A.cur.lB, duration: 0.15, ...O, immediateRender: false }, te);
        tl.fromTo(bodyw, { y: 0 }, { y: 0, duration: 0.01, immediateRender: false }, te);
        if (!g.pose) { [0, 1].forEach((j) => { tl.to(arms.A[j], { rotation: A.cur.A[j], duration: 0.15, ...O }, te); tl.to(arms.B[j], { rotation: -A.cur.B[j], duration: 0.15, ...O }, te); }); }
        tl.to(body, { rotation: A.cur.lean, duration: 0.2, svgOrigin: "0 -146" }, te);
        if (g.sway) tl.to(inner, { rotation: 0, duration: 0.15, svgOrigin: "0 0" }, te);
        if (g.pose) A.cur = JSON.parse(JSON.stringify(R.POSES[g.pose]));
        A.x = x; A.y = ty;
      };
      A.hold = (t, itemSvg, hand = "B", o = {}) => {
        const h = q(".hand" + hand), it = mk("g", h, {}, itemSvg); gsap.set(it, { opacity: 0, rotation: o.rot ?? 0, scale: o.s ?? 1, ...O }); tl.set(it, { opacity: 1 }, t);
        A.held = it; return it;
      };
      A.drop = (t) => { if (A.held) tl.set(A.held, { opacity: 0 }, t); };
      if (spec.t != null) A.show(T(sh, spec.t), spec.anim ?? "pop");
      // idle: a gentle breath (period 1.2 s) so no still frame is truly still
      if (spec.idle !== false) { const per = def.kind === "zombie" ? 0.9 : 1.2, amp = def.kind === "zombie" ? 6 : 4, n = Math.floor((sh.t1 - sh.t0) / per); tl.fromTo(body, { y: 0 }, { y: -amp, duration: per / 2, yoyo: true, repeat: n * 2 - 1, ease: "sine.inOut", immediateRender: false }, sh.t0); A.idleEnd = sh.t0 + n * per; }
      return A;
    }

    // ---------- props ----------
    function prop(sh, spec) {
      const fn = PACK.props[spec.type]; if (!fn) throw new Error(`prop "${spec.type}" — have: ${Object.keys(PACK.props).join(" ")}`);
      const outer = mk("g", sh.act, { class: "prop", "data-id": spec.id ?? spec.type }), inner = mk("g", outer, {}, fn(spec.opts || {}));
      const s = spec.s ?? 1, flip = spec.flip ? -1 : 1;
      gsap.set(outer, { x: spec.x ?? 540, y: spec.y ?? 1250, scaleX: s * flip, scaleY: s, rotation: spec.rot ?? 0, ...O });
      const P = { id: spec.id ?? spec.type, outer, inner, x: spec.x ?? 540, y: spec.y ?? 1250, q: (sel) => inner.querySelector(sel), qa: (sel) => Array.from(inner.querySelectorAll(sel)) };
      P.moveBy = (t, d, dx, dy, ease) => { tl.fromTo(outer, { x: P.x, y: P.y }, { x: P.x + dx, y: P.y + dy, duration: d, ease, immediateRender: false }, t); P.x += dx; P.y += dy; };
      P.move = (t, d, x, y, ease = "power2.inOut") => P.moveBy(t, d, x - P.x, y - P.y, ease);
      P.show = (t, anim = "pop", d = 0.4) => {
        gsap.set(inner, { opacity: 0 });
        if (anim === "pop") { gsap.set(inner, { scale: 0, ...O }); tl.to(inner, { scale: 1, opacity: 1, duration: d, ease: "back.out(2.2)", ...O }, t); }
        else if (anim === "drop") { gsap.set(inner, { y: -700 }); tl.to(inner, { y: 0, opacity: 1, duration: d, ease: "bounce.out" }, t); }
        else if (anim === "slide") { gsap.set(inner, { x: spec.x < 540 ? -900 : 900 }); tl.to(inner, { x: 0, opacity: 1, duration: d + 0.2, ease: "power3.out" }, t); }
        else tl.to(inner, { opacity: 1, duration: d }, t);
      };
      P.hide = (t, d = 0.2) => tl.to(inner, { opacity: 0, scale: 0.8, duration: d, ...O }, t);
      P.wiggle = (t, n = 3, amp = 6, d = 0.08) => { for (let k = 0; k < n * 2; k++) tl.to(inner, { rotation: k % 2 ? amp : -amp, duration: d, ease: "sine.inOut", ...O }, t + k * d); tl.to(inner, { rotation: 0, duration: d, ...O }, t + n * 2 * d); };
      P.shake = (t, amp = 10, n = 6) => { for (let k = 0; k < n; k++) tl.to(inner, { x: (k % 2 ? -1 : 1) * amp * (1 - k / n), duration: 0.05 }, t + k * 0.05); tl.to(inner, { x: 0, duration: 0.05 }, t + n * 0.05); };
      P.bounce = (t, h = 24, n = 2, d = 0.16) => { for (let k = 0; k < n; k++) { tl.to(inner, { y: -h, duration: d, ease: "power2.out" }, t + k * d * 2); tl.to(inner, { y: 0, duration: d, ease: "power2.in" }, t + k * d * 2 + d); } };
      P.swap = (t, sel, visible = true) => tl.set(P.qa(sel), { opacity: visible ? 1 : 0 }, t);
      P.spin = (t, d, deg = 360, ease = "none") => tl.fromTo(inner, { rotation: 0 }, { rotation: deg, duration: d, ease, svgOrigin: "0 -40", immediateRender: false }, t);
      P.rollWheels = (t, d, deg) => P.qa(".wheel").forEach((w) => tl.fromTo(w, { rotation: 0 }, { rotation: deg, duration: d, ease: "none", ...O, immediateRender: false }, t));
      if (spec.t != null) P.show(T(sh, spec.t), spec.anim ?? "pop");
      return P;
    }

    // ---------- crowds ----------
    function crowd(sh, spec) {
      const n = spec.n ?? 20, r = rngf(spec.seed ?? 3), kinds = spec.cast || ["zombie"];
      const grp = mk("g", sh.act, { class: "crowd pa", "data-id": spec.id ?? "crowd" });
      const ids = kinds.map((k) => [crowdFrame(k, "a", spec.pose), crowdFrame(k, "b", spec.pose)]);
      const members = [];
      for (let i = 0; i < n; i++) {
        const k = Math.floor(r() * kinds.length), s = (spec.s ?? 0.8) * (0.85 + r() * 0.3), x = spec.x0 + (spec.x1 - spec.x0) * (n === 1 ? 0 : i / (n - 1)) + (r() - 0.5) * 70, y = (spec.y ?? 1250) + (r() - 0.5) * (spec.depth ?? 60);
        const m = mk("g", grp, {}, `<use class="fa" href="#${ids[k][0]}"/><use class="fb" href="#${ids[k][1]}"/>`);
        gsap.set(m, { x, y, scaleX: s * (spec.flip ? -1 : 1), scaleY: s, ...O });
        members.push({ m, x, y, s });
      }
      members.sort((a, b) => a.y - b.y).forEach((o) => grp.appendChild(o.m));      // painter's order by depth
      const c = { grp, members };
      c.march = (t0, t1, dx, o = {}) => {
        members.forEach((o2, i) => { tl.fromTo(o2.m, { x: o2.x }, { x: o2.x + dx * (1 + (r() - 0.5) * (o.jitter ?? 0.12)), duration: t1 - t0, ease: "none", immediateRender: false }, t0); o2.x += dx; });
        const per = o.per ?? 0.9, half = per / 2, steps = Math.floor((t1 - t0) / half);
        for (let k = 0; k <= steps; k++) tl.set(grp, { attr: { class: "crowd " + (k % 2 ? "pb" : "pa") } }, t0 + k * half);
      };
      c.show = (t, anim = "pop") => { gsap.set(grp, { opacity: 0 }); tl.to(grp, { opacity: 1, duration: 0.3 }, t); };
      if (spec.march) c.march(T(sh, spec.march.from ?? 0), T(sh, spec.march.to ?? "end"), spec.march.dx ?? 400, spec.march);
      else { /* idle shuffle in place */ const half = 0.45, steps = Math.floor((sh.t1 - sh.t0) / half); for (let k = 0; k <= steps; k++) tl.set(grp, { attr: { class: "crowd " + (k % 2 ? "pb" : "pa") } }, sh.t0 + k * half); }
      if (spec.t != null) c.show(T(sh, spec.t));
      return c;
    }

    // ---------- emotes + comic text ----------
    const EMOTE = {
      "!": (c = "#ff3b3b") => `<path d="M-14 -62 L14 -62 L8 -12 L-8 -12Z" fill="${c}" stroke="${INK}" stroke-width="6" stroke-linejoin="round"/><circle cy="14" r="11" fill="${c}" stroke="${INK}" stroke-width="6"/>`,
      "?": (c = "#3d86d9") => `<path d="M-26 -38 Q-26 -70 0 -70 Q28 -70 28 -44 Q28 -28 8 -18 Q0 -12 0 0" fill="none" stroke="${INK}" stroke-width="22" stroke-linecap="round"/><path d="M-26 -38 Q-26 -70 0 -70 Q28 -70 28 -44 Q28 -28 8 -18 Q0 -12 0 0" fill="none" stroke="${c}" stroke-width="10" stroke-linecap="round"/><circle cy="26" r="12" fill="${c}" stroke="${INK}" stroke-width="5"/>`,
      sweat: () => `<path d="M0 -40 Q-26 -4 0 12 Q26 -4 0 -40Z" fill="#8fd8ff" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/><ellipse cx="-7" cy="-4" rx="5" ry="9" fill="#fff" opacity="0.8"/>`,
      anger: () => `<path d="M-26 -26 Q-6 -8 -26 12 M26 -26 Q6 -8 26 12 M-26 -26 L-8 -24 M-26 12 L-8 10 M26 -26 L8 -24 M26 12 L8 10" stroke="#ff3b3b" stroke-width="10" fill="none" stroke-linecap="round"/>`,
      heart: () => `<path d="M0 30 C-60 -10 -34 -52 0 -22 C34 -52 60 -10 0 30Z" fill="#ff5a7a" stroke="${INK}" stroke-width="6" stroke-linejoin="round"/>`,
      stars: () => [-44, 0, 44].map((x, i) => `<path transform="translate(${x} ${i === 1 ? -12 : 4}) scale(${i === 1 ? 1.1 : 0.85})" d="M0 -22 L6 -7 L22 -6 L10 4 L14 20 L0 11 L-14 20 L-10 4 L-22 -6 L-6 -7Z" fill="#ffd23a" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/>`).join(""),
      note: () => `<path d="M-14 24 V-34 L22 -44 V14" fill="none" stroke="${INK}" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/><ellipse cx="-22" cy="26" rx="16" ry="12" fill="${INK}"/><ellipse cx="14" cy="16" rx="16" ry="12" fill="${INK}"/>`,
      sparkle: () => `<path d="M0 -44 Q4 -4 44 0 Q4 4 0 44 Q-4 4 -44 0 Q-4 -4 0 -44Z" fill="#fff6a8" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/>`,
      zzz: () => txt("Z", -20, 10, 54, "#fff", { stroke: INK, sw: 9 }) + txt("z", 20, -22, 40, "#fff", { stroke: INK, sw: 8 }),
      dots: () => [-34, 0, 34].map((x) => `<circle cx="${x}" cy="0" r="10" fill="${INK}"/>`).join(""),
    };
    function emote(sh, spec) {
      const kind = spec.kind, fn = EMOTE[kind]; if (!fn) throw new Error(`emote "${kind}" — have: ${Object.keys(EMOTE).join(" ")}`);
      const t = T(sh, spec.at), hold = spec.hold ?? 1.0;
      const who = spec.who ? sh.actors[spec.who] : null;
      const wp = who ? who.posAt(t) : null, x = spec.x ?? (who ? wp[0] + (spec.dx ?? 70) * who.s : 540), y = spec.y ?? (who ? wp[1] - (spec.dy ?? 470) * who.s : 600);
      const o = mk("g", sh.act, {}), i = mk("g", o, {}, fn(spec.color));
      gsap.set(o, { x, y, scaleX: spec.s ?? 1, scaleY: spec.s ?? 1, ...O }); gsap.set(i, { opacity: 0, scale: 0, ...O });
      tl.to(i, { scale: 1, opacity: 1, duration: 0.22, ease: "back.out(3)", ...O }, t);
      if (kind === "sweat") tl.to(i, { y: 26, duration: hold, ease: "power1.in" }, t + 0.2);
      else if (kind === "stars" || kind === "note") tl.to(i, { rotation: kind === "stars" ? 360 : 14, duration: hold, ease: "none", ...O }, t);
      else tl.to(i, { y: -14, duration: hold, ease: "sine.out" }, t + 0.2);
      tl.to(i, { opacity: 0, scale: 0.7, duration: 0.22, ...O }, t + hold);
    }
    // comic sound-word / short exclamation, screen-space-ish (lives in the camera group so it stays on the spot)
    function comic(sh, spec) {
      const t = T(sh, spec.at), size = spec.size ?? 120, col = spec.color ?? "#ffd23a";
      const o = mk("g", sh.act, {}), i = mk("g", o, {}, txt(spec.text, 0, size * 0.34, size, col, { stroke: spec.stroke ?? INK, sw: size * 0.16 }));
      gsap.set(o, { x: spec.x ?? 540, y: spec.y ?? 560, rotation: spec.rot ?? -6, ...O }); gsap.set(i, { opacity: 0, scale: 0, ...O });
      tl.to(i, { scale: 1, opacity: 1, duration: 0.2, ease: "back.out(3)", ...O }, t);
      if (spec.wobble !== false) for (let k = 0; k < 4; k++) tl.to(i, { rotation: k % 2 ? 4 : -4, duration: 0.12, ease: "sine.inOut", ...O }, t + 0.22 + k * 0.12);
      tl.to(i, { opacity: 0, scale: 1.15, duration: 0.22, ...O }, t + (spec.hold ?? 1.0));
    }
    // speed lines (screen space): converging streaks
    function lines(sh, spec) {
      const t = T(sh, spec.at), t2 = spec.until != null ? T(sh, spec.until) : t + 1.0, r = rngf(spec.seed ?? 9), n = spec.n ?? 16, dir = spec.dir ?? 0;
      const g = mk("g", sh.ui, { opacity: 0 });
      for (let k = 0; k < n; k++) { const y = 200 + r() * 1100, x = r() * 1000, l = 160 + r() * 260, w = 5 + r() * 7; mk("rect", g, { x, y, width: l, height: w, rx: w / 2, fill: spec.color ?? "#fff", opacity: 0.55 + r() * 0.3 }); }
      tl.set(g, { opacity: 1 }, t); const steps = Math.max(1, Math.floor((t2 - t) / 0.1));
      for (let k = 0; k < steps; k++) tl.set(g, { x: (k % 2 ? 1 : -1) * (dir || 1) * 70 * (k % 3) }, t + k * 0.1);
      tl.set(g, { opacity: 0 }, t2);
    }
    function bubble(sh, spec) {
      const t = T(sh, spec.at), hold = spec.hold ?? 1.8, w = spec.w ?? 420, h = spec.h ?? 120, tailX = spec.tail ?? -w * 0.25;
      const o = mk("g", sh.act, {}), i = mk("g", o, {}, `<path d="M${-w / 2 + 40} ${-h / 2} H${w / 2 - 40} Q${w / 2} ${-h / 2} ${w / 2} ${-h / 2 + 40} V${h / 2 - 40} Q${w / 2} ${h / 2} ${w / 2 - 40} ${h / 2} H${tailX + 30} L${tailX} ${h / 2 + 46} L${tailX - 6} ${h / 2} H${-w / 2 + 40} Q${-w / 2} ${h / 2} ${-w / 2} ${h / 2 - 40} V${-h / 2 + 40} Q${-w / 2} ${-h / 2} ${-w / 2 + 40} ${-h / 2}Z" fill="#fff" stroke="${INK}" stroke-width="6" stroke-linejoin="round"/>${txt(spec.text, 0, spec.size ? spec.size * 0.35 : 18, spec.size ?? 52, INK, { w: 700 })}`);
      gsap.set(o, { x: spec.x ?? 540, y: spec.y ?? 560, ...O }); gsap.set(i, { opacity: 0, scale: 0, ...O });
      tl.to(i, { scale: 1, opacity: 1, duration: 0.25, ease: "back.out(2.4)", ...O }, t); tl.to(i, { opacity: 0, scale: 0.9, duration: 0.2, ...O }, t + hold);
    }

    // ---------- events, shot by shot ----------
    const UIBAND = (color) => mk("g", ui, { opacity: 0 }, `<polygon points="240,-60 1960,-60 1720,1980 0,1980" fill="${color}"/><polygon points="120,-60 240,-60 0,1980 -120,1980" fill="#fff" opacity="0.9"/>`);
    SCENE.shots.forEach((shot, si) => {
      const sh = shotEls[si], { t0, t1 } = sh;
      sh.actors = {}; sh.props = {}; sh.crowds = {};
      sh.ui = mk("g", sh.g, { class: "sui" });                // screen-space fx of this shot (above the camera group)
      // visibility window: [enter, next shot's enter + the wipe]
      const enter = shot.enter ?? "cut";
      const nextEnter = SCENE.shots[si + 1]?.enter ?? "cut";
      const showAt = t0, hideAt = t1 + 0.01;
      if (t0 < 0.02) sh.g.setAttribute("display", "inline"); else tl.set(sh.g, { attr: { display: "inline" } }, showAt);
      if (si < SCENE.shots.length - 1) tl.set(sh.g, { attr: { display: "none" } }, hideAt);
      // actors / props / crowds
      const keyed = [];                                       // painter's order: spec.z, else the feet line y; ties keep creation order (crowds, props, actors)
      (shot.crowds || []).forEach((c) => { const C = crowd(sh, c); sh.crowds[c.id ?? "crowd"] = C; keyed.push([C.grp, c.z ?? (c.y ?? 1250) - 1]); });
      (shot.props || []).forEach((p) => { const P = prop(sh, p); sh.props[P.id] = P; keyed.push([P.outer, p.z ?? (p.y ?? 1250)]); });
      (shot.actors || []).forEach((a) => { const A = actor(sh, a); sh.actors[a.id] = A; keyed.push([A.outer, a.z ?? (a.y ?? 1250)]); });
      (shot.props || []).forEach((p) => { if (p.follow) sh.actors[p.follow].followers.push(sh.props[p.id ?? p.type]); });
      keyed.map((k, i) => [k, i]).sort((a, b) => a[0][1] - b[0][1] || a[1] - b[1]).forEach(([k]) => sh.act.appendChild(k[0]));
      (shot.lights || []).forEach((l) => mkLight(sh, l));
      // says: mouth flap on the listed caption keys
      (shot.actors || []).forEach((a) => (a.says || []).forEach((key) => { const c = CAP.find((c) => c.key === key); if (!c) throw new Error(`no caption key "${key}" (actor ${a.id})`); sh.actors[a.id].say(c.start, c.end, { gesture: a.gesture }); }));
      // enter transition (the wipe band sweeps across the boundary)
      if (enter === "wipe" && si > 0) {
        const band = UIBAND(shot.wipeColor ?? "#ffd23a"); gsap.set(band, { x: 1200 });
        tl.fromTo(band, { x: 1200, opacity: 1 }, { x: -430, opacity: 1, duration: 0.24, ease: "power2.out", immediateRender: false }, t0 - 0.26);
        tl.to(band, { x: -1900, duration: 0.24, ease: "power2.in" }, t0 + 0.04);
        tl.set(band, { opacity: 0 }, t0 + 0.3);
        // the previous shot must stay up until the band covers the screen
        tl.set(shotEls[si - 1].g, { attr: { display: "inline" } }, t0 - 0.26);
        tl.set(shotEls[si - 1].g, { attr: { display: "none" } }, t0 + 0.02);
      } else if (enter === "flash" && si > 0) {
        const fl = mk("rect", ui, { width: 1080, height: 1920, fill: "#fff", opacity: 0 }); tl.set(fl, { opacity: 0.95 }, t0); tl.to(fl, { opacity: 0, duration: 0.3 }, t0 + 0.04);
      } else if (enter === "pop" && si > 0) {
        tl.fromTo(sh.cam, { pz: 0.14 }, { pz: 0, duration: 0.28, ease: "power3.out", immediateRender: false }, t0);
      } else if (enter === "black" && si > 0) {
        const bl = mk("rect", ui, { width: 1080, height: 1920, fill: "#000", opacity: 0 }); tl.set(bl, { opacity: 1 }, t0 - 0.12); tl.to(bl, { opacity: 0, duration: 0.35 }, t0 + 0.12);
      }
      // events in chronological order
      const evs = (shot.events || []).map((e) => Object.assign({}, e, { _t: T(sh, e.at) })).sort((a, b) => a._t - b._t);
      for (const e of evs) {
        const t = e._t, W = e.who ? sh.actors[e.who] : null, Pp = e.prop ? sh.props[e.prop] : null;
        if (e.who && !W && e.do !== "show") throw new Error(`shot ${shot.id}: unknown actor "${e.who}"`);
        switch (e.do) {
          case "pose": W.pose(e.pose, t, e.d ?? 0.28); break;
          case "face": W.setFace(t, e.face); break;
          case "walk": W.walk(t, e.until != null ? T(sh, e.until) : t + (e.dur ?? 2), e.to, { gait: e.gait, ease: e.ease, y: e.y }); break;
          case "move": W.move(t, e.dur ?? 0.6, e.to, e.y ?? W.y, e.ease); break;
          case "hop": W.hop(t, e.h); break;
          case "shake": (W || Pp).shake(t, e.amp, e.n); break;
          case "tilt": W.tilt(t, e.deg ?? 12); break;
          case "spin": W.spin(t, e.dur ?? 0.5); break;
          case "flip": W.flipTo(t, e.dir ?? -1); break;
          case "scale": W.scaleTo(t, e.dur ?? 0.4, e.s ?? 1); break;
          case "show": (W || Pp || sh.crowds[e.crowd]).show(t, e.anim ?? "pop"); break;
          case "hide": (W || Pp).hide(t, e.d); break;
          case "hold": W.hold(t, PACK.held[e.item](e.opts || {}), e.hand ?? "B", e); break;
          case "drop": W.drop(t); break;
          case "emote": emote(sh, e); break;
          case "text": comic(sh, e); break;
          case "bubble": bubble(sh, e); break;
          case "lines": lines(sh, e); break;
          case "wiggle": Pp.wiggle(t, e.n, e.amp); break;
          case "bounce": Pp.bounce(t, e.h, e.n); break;
          case "pmove": Pp.move(t, e.dur ?? 0.6, e.to, e.y ?? Pp.y, e.ease); break;
          case "pspin": Pp.spin(t, e.dur ?? 1, e.deg ?? 360, e.ease); break;
          case "swap": Pp.swap(t, e.sel, e.visible !== false); break;
          case "wheels": Pp.rollWheels(t, e.dur ?? 1, e.deg ?? 720); break;
          case "march": sh.crowds[e.crowd].march(t, e.until != null ? T(sh, e.until) : t + (e.dur ?? 2), e.dx ?? 400, e); break;
          case "cam": {
            const to = e.to || {}, from = sh.camNow;
            tl.fromTo(sh.cam, { x: from.x, y: from.y, zm: from.z }, { x: to.x ?? from.x, y: to.y ?? from.y, zm: to.z ?? from.z, duration: e.until != null ? T(sh, e.until) - t : (e.dur ?? 0.8), ease: e.ease ?? "power2.inOut", immediateRender: false }, t);
            sh.camNow = { x: to.x ?? from.x, y: to.y ?? from.y, z: to.z ?? from.z }; break;
          }
          case "shake-cam": { const amp = e.amp ?? 14, n = e.n ?? 8; for (let k = 0; k < n; k++) tl.to(sh.cam, { sx: (k % 2 ? -1 : 1) * amp * (1 - k / n), sy: (k % 2 ? 1 : -1) * amp * 0.5 * (1 - k / n), duration: 0.05 }, t + k * 0.05); tl.to(sh.cam, { sx: 0, sy: 0, duration: 0.05 }, t + n * 0.05); break; }
          case "flash": { const fl = mk("rect", sh.ui, { width: 1080, height: 1920, fill: e.color ?? "#fff", opacity: 0 }); tl.set(fl, { opacity: e.a ?? 0.8 }, t); tl.to(fl, { opacity: 0, duration: e.d ?? 0.3 }, t + 0.04); break; }
          case "tint": { const tr = mk("rect", sh.ui, { width: 1080, height: 1920, fill: e.color ?? "#ff0000", opacity: 0 }); tl.to(tr, { opacity: e.a ?? 0.25, duration: e.d ?? 0.4 }, t); if (e.until != null) tl.to(tr, { opacity: 0, duration: 0.3 }, T(sh, e.until)); break; }
          case "light": { const L = sh.lights[e.light]; if (!L) throw new Error(`shot ${shot.id}: unknown light "${e.light}" — have: ${Object.keys(sh.lights).join(" ")}`); const a = e.a ?? 1; if ((e.d ?? 0.3) <= 0) tl.set(L.g, { opacity: a }, t); else tl.fromTo(L.g, { opacity: L.a }, { opacity: a, duration: e.d ?? 0.3, ease: "none", immediateRender: false }, t); L.a = a; break; }
          case "flicker": { const L = sh.lights[e.light]; if (!L) throw new Error(`shot ${shot.id}: unknown light "${e.light}"`); flicker(sh, L, t, e.until != null ? T(sh, e.until) : t + (e.dur ?? 1.0), e); break; }
          case "reveal": { const L = sh.lights[e.light]; if (!L) throw new Error(`shot ${shot.id}: unknown light "${e.light}"`); tl.set(L.g, { opacity: e.a ?? 1 }, t); L.a = e.a ?? 1; const fl = mk("rect", sh.ui, { width: 1080, height: 1920, fill: e.flash ?? "#fff", opacity: 0 }); tl.set(fl, { opacity: e.fa ?? 0.5 }, t); tl.to(fl, { opacity: 0, duration: 0.25 }, t + 0.04); if (e.shake) for (let k = 0; k < 6; k++) tl.to(sh.cam, { sx: (k % 2 ? -1 : 1) * 12 * (1 - k / 6), duration: 0.05 }, t + k * 0.05); break; }
          case "mood": {
            const sp = moodSpec(e.mood), M0 = sh.mood.now, dk = sp.dark ?? [M0.dark[0], 0], tn = sp.tint ?? [M0.tint[0], 0], d = e.d ?? 0.6;
            tl.set(sh.mood.dark, { attr: { fill: dk[0] ?? "#000" } }, t); tl.fromTo(sh.mood.dark, { opacity: M0.dark[1] }, { opacity: dk[1], duration: d, ease: "none", immediateRender: false }, t);
            tl.set(sh.mood.tint, { attr: { fill: tn[0] ?? "#000" } }, t); tl.fromTo(sh.mood.tint, { opacity: M0.tint[1] }, { opacity: tn[1], duration: d, ease: "none", immediateRender: false }, t);
            const V = sh.mood.vnow, to = { a: sp.vig?.[0] ?? 0, r: sp.vig?.[2] ?? V.r, cx: V.cx, cy: V.cy, hole: V.hole };
            tl.fromTo(sh.mood.vg, { ...V }, { ...to, duration: d, ease: "none", immediateRender: false }, t); Object.assign(V, to); sh.mood.now = { dark: dk, tint: tn }; break; }
          case "vig": { const V = sh.mood.vnow, to = { a: e.a ?? V.a, r: e.r ?? V.r, cx: e.cx ?? V.cx, cy: e.cy ?? V.cy, hole: e.hole ?? V.hole }; tl.fromTo(sh.mood.vg, { ...V }, { ...to, duration: e.d ?? 0.6, ease: e.ease ?? "power2.inOut", immediateRender: false }, t); Object.assign(V, to); break; }
          case "pushin": { const to = e.to || {}, from = sh.camNow, dur = e.until != null ? T(sh, e.until) - t : (e.dur ?? (sh.t1 - t)); tl.fromTo(sh.cam, { x: from.x, y: from.y, zm: from.z }, { x: to.x ?? from.x, y: to.y ?? from.y, zm: to.z ?? from.z * 1.25, duration: dur, ease: e.ease ?? "sine.inOut", immediateRender: false }, t); sh.camNow = { x: to.x ?? from.x, y: to.y ?? from.y, z: to.z ?? from.z * 1.25 }; break; }
          case "jump": { const to = e.to || {}, from = sh.camNow; tl.set(sh.cam, { x: to.x ?? from.x, y: to.y ?? from.y, zm: to.z ?? from.z }, t); sh.camNow = { x: to.x ?? from.x, y: to.y ?? from.y, z: to.z ?? from.z }; if (e.shake !== false) for (let k = 0; k < 6; k++) tl.to(sh.cam, { sx: (k % 2 ? -1 : 1) * (e.amp ?? 16) * (1 - k / 6), sy: (k % 2 ? 1 : -1) * (e.amp ?? 16) * 0.4 * (1 - k / 6), duration: 0.05 }, t + k * 0.05); tl.set(sh.cam, { sx: 0, sy: 0 }, t + 0.32); break; }
          case "blackout": { const r = mk("rect", sh.ui, { width: 1080, height: 1920, fill: e.color ?? "#000", opacity: 0 }); tl.set(r, { opacity: 1 }, t); if (e.until != null) tl.set(r, { opacity: 0 }, T(sh, e.until)); break; }
          case "chip": chip(sh, e); break;
          case "pill": pill(sh, e); break;
          case "ring": ring(sh, e); break;
          case "card": card(sh, e); break;
          case "phone": phone(sh, e); break;
          case "cctv": cctv(sh, e); break;
          case "wave": wave(sh, e); break;
          case "end": endcard(sh, e); break;
          case "tv": { Pp.swap(t, e.sel ?? ".scr2", true); Pp.swap(t, e.hide ?? ".scr1", false); break; }
          default: throw new Error(`shot ${shot.id}: unknown event "${e.do}" — have: pose face walk move hop shake tilt spin flip scale show hide hold drop emote text bubble lines wiggle bounce pmove pspin swap wheels march cam shake-cam flash tint tv light flicker reveal mood vig pushin jump blackout chip pill ring card phone cctv wave end`);
        }
      }
    });
    // final fade to black (shot.fadeOut)
    const last = shotEls[shotEls.length - 1];
    if (SCENE.endBlack) { const bl = mk("rect", ui, { width: 1080, height: 1920, fill: "#000", opacity: 0 }); tl.set(bl, { opacity: 1 }, last.t1 - SCENE.endBlack); }
    if (SCENE.fadeOut) { const bl = mk("rect", ui, { width: 1080, height: 1920, fill: "#000", opacity: 0 }); tl.to(bl, { opacity: 1, duration: SCENE.fadeOut }, last.t1 - SCENE.fadeOut); }
    return { shots: shotEls };
  }

  // ---------- SUBTITLES: bottom-centre white heavy Thai; a [keyword] turns gold exactly when it is spoken (chars from align.mjs); c.style:"redbox" = red box per line ----------
  function subtitles(tl, opts = {}) {
    const CAP = window.CAPTIONS || [], TT = window.TTS_TIMING || {}, CH = TT.chars || [], root = document.getElementById("captions"), GOLD = opts.gold ?? "#ffc83d";
    const vars = (() => { try { return window.__hyperframes?.getVariables?.() || {}; } catch { return {}; } })();
    if (vars.subtitles === false) root.style.display = "none";
    const seg = new Intl.Segmenter("th", { granularity: "word" });
    const tokens = (s) => { const out = []; for (const { segment, isWordLike } of seg.segment(s)) { if (!isWordLike && segment.trim() && out.length && out[out.length - 1].trim()) out[out.length - 1] += segment; else out.push(segment); } return out; };
    CAP.forEach((c, i) => {
      const plain = [], kw = []; let inK = false;
      for (const ch of String(c.sub ?? c.text)) { if (ch === "[") inK = true; else if (ch === "]") inK = false; else { plain.push(ch); kw.push(inK); } }
      const times = c.sub == null && CH[i] && CH[i].length === plain.length ? CH[i] : plain.map((_, k) => c.start + (k / Math.max(1, plain.length)) * Math.max(0.3, c.end - c.start - 0.25));
      const el = document.createElement("div"); el.className = "cap" + (c.style === "redbox" ? " redbox" : ""); el.id = `cap-${i}`;
      const line = document.createElement("span"); line.className = "line"; let idx = 0;
      if (c.quote) { const q = document.createElement("span"); q.className = "w q"; q.textContent = "“"; line.appendChild(q); }
      for (const segment of tokens(plain.join(""))) {
        const w = document.createElement("span"), n = [...segment].length, isK = kw.slice(idx, idx + n).some(Boolean);
        w.className = "w" + (isK ? " k" : ""); w.textContent = segment; line.appendChild(w);
        if (isK) { const tk = Math.max(c.start, times[idx] - 0.03); tl.set(w, { color: GOLD }, tk); tl.fromTo(w, { scale: 1 }, { scale: 1.14, duration: 0.12, ease: "power2.out", yoyo: true, repeat: 1, immediateRender: false }, tk); }
        idx += n;
      }
      if (c.quote) { const q = document.createElement("span"); q.className = "w q"; q.textContent = "”"; line.appendChild(q); }
      el.appendChild(line); root.appendChild(el);
      tl.fromTo(el, { opacity: 0, y: 12 }, { opacity: 1, y: 0, duration: 0.18, ease: "power2.out" }, c.start);
      tl.set(el, { opacity: 0 }, c.end + (c.hold ?? 0.12));
    });
  }
  window.TS.subtitles = subtitles;
})();
// genhaha:2af91b8c41e8
