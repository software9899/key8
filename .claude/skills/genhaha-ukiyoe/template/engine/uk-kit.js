// uk-kit.js — ukiyoe engine: a config-driven woodblock-print journey player (9:16, SVG only). Classic script; load after gsap, scene.js (and timing.js + captions.js + motion.js when voiced).   <div id="stage"> must exist.
//   UK.build(tl, window.UK_SCENE, M)    data = shots → sky (bokashi stops) + sun / moon + layers + title cartouche(s) + seal.   M = Motion(tl) (optional: needed only for "@key" time specs)
// Cheap by design (same rules as docs/39 §7): flat fills + sumi keylines + linearGradient bokashi only — no filter / blur / mix-blend / mask / clip-path / css animation; only transforms,
// opacity and dash offsets are tweened; no prop named `z`; everything is a pure function of the timeline (seeded rng, no Math.random / Date).
// Print feel: every shape = colour plate (offset by a small "mis-registration") + keyline plate on top; layers are pressed in one after another right behind the closing door leaves;
// paper = cream washi with seeded fibre strokes + vignette; shot change = two indigo door leaves that open outwards.
// Shot times: <section data-shot="id"> of index.html (tools/tts.mjs retimes them to the voice; tools/uk-sync.mjs writes them from scene.js) — silent fallback: the shots' `dur`, back to back.
// Time specs (events): number = seconds from the shot start · "@key" caption start · "@key:word" the moment that word is spoken · "@key.end" · "end" · "+0.3" / "-0.2" suffix.
(function () {
  const NS = "http://www.w3.org/2000/svg", W = 1080, H = 1920;
  const C = { sumi: "#1c1b2e", indigo: "#1f3a68", pruss: "#16335c", blue2: "#3f5f8f", verm: "#d0452c", ochre: "#dba648", green: "#86a57a", dgreen: "#3f5f4c", paper: "#efe2c0", cream: "#f7efd9", peach: "#f0c39b", pink: "#f0b9b0", skin: "#e8c9a0",
    saffron: "#e0842a", straw: "#b88a3e", wood: "#8a6238", roof: "#2e2c44", gold: "#e4b64a" };
  const r1 = (n) => Math.round(n * 10) / 10;
  const mulberry = (a) => () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;");
  const FONT = `font-family="Sriracha, Kanit, sans-serif"`;

  // one printed shape: colour plate (shifted by the mis-registration `reg`) + keyline plate on top
  const shape = (d, fill, o = {}) => {
    const reg = o.reg ?? 0, sw = o.sw ?? 5;
    return (fill && fill !== "none" ? `<path d="${d}" fill="${fill}" ${reg ? `transform="translate(${reg} ${r1(reg * 0.7)})"` : ""}/>` : "") +
      (sw ? `<path d="${d}" fill="none" stroke="${o.line ?? C.sumi}" stroke-width="${sw}" stroke-linejoin="round" stroke-linecap="round"/>` : "");
  };
  const circ = (cx, cy, r) => `M${r1(cx - r)} ${r1(cy)}a${r1(r)} ${r1(r)} 0 1 0 ${r1(2 * r)} 0a${r1(r)} ${r1(r)} 0 1 0 ${r1(-2 * r)} 0Z`;
  const line = (d, w = 4, c = C.sumi, op = 1) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"${op < 1 ? ` opacity="${op}"` : ""}/>`;
  const mirror = (s, x) => `<g transform="translate(${r1(2 * x)} 0) scale(-1 1)">${s}</g>`;

  // ---------- tiny faces (only readable on close shots, s ≥ 1.2) ----------
  const face = (look, cx, cy, r) => {
    const e = r * 0.36, ey = cy - r * 0.04, sw = Math.max(1.6, r * 0.1);
    const dot = (x, rr) => `<circle cx="${r1(x)}" cy="${r1(ey)}" r="${r1(rr)}" fill="${C.sumi}"/>`;
    if (look === "shock") return dot(cx - e, r * 0.17) + dot(cx + e, r * 0.17) + `<ellipse cx="${r1(cx)}" cy="${r1(cy + r * 0.45)}" rx="${r1(r * 0.14)}" ry="${r1(r * 0.22)}" fill="${C.sumi}"/>`;
    if (look === "worry") return dot(cx - e, r * 0.1) + dot(cx + e, r * 0.1) + line(`M${r1(cx - e - r * 0.2)} ${r1(ey - r * 0.3)}L${r1(cx - e + r * 0.16)} ${r1(ey - r * 0.16)}M${r1(cx + e + r * 0.2)} ${r1(ey - r * 0.3)}L${r1(cx + e - r * 0.16)} ${r1(ey - r * 0.16)}`, sw) + line(`M${r1(cx - r * 0.22)} ${r1(cy + r * 0.5)}Q${r1(cx)} ${r1(cy + r * 0.34)} ${r1(cx + r * 0.22)} ${r1(cy + r * 0.5)}`, sw);
    if (look === "smile") return line(`M${r1(cx - e - r * 0.13)} ${r1(ey)}Q${r1(cx - e)} ${r1(ey - r * 0.16)} ${r1(cx - e + r * 0.13)} ${r1(ey)}M${r1(cx + e - r * 0.13)} ${r1(ey)}Q${r1(cx + e)} ${r1(ey - r * 0.16)} ${r1(cx + e + r * 0.13)} ${r1(ey)}`, sw) + line(`M${r1(cx - r * 0.26)} ${r1(cy + r * 0.3)}Q${r1(cx)} ${r1(cy + r * 0.62)} ${r1(cx + r * 0.26)} ${r1(cy + r * 0.3)}`, sw);
    return dot(cx - e, r * 0.1) + dot(cx + e, r * 0.1) + line(`M${r1(cx - r * 0.16)} ${r1(cy + r * 0.45)}L${r1(cx + r * 0.16)} ${r1(cy + r * 0.45)}`, sw);   // calm
  };
  const leg = (x1, x2, ft) => `<path d="M${x1} -40L${x2} 30" stroke="${C.sumi}" stroke-width="9" stroke-linecap="round" fill="none"/><path d="M${x2} 30l${ft} 0" stroke="${C.sumi}" stroke-width="8" stroke-linecap="round"/>`;
  const walkLegs = () => `<g data-limb="legsA">${leg(-6, -30, -14)}${leg(6, 26, 14)}</g><g data-limb="legsB" opacity="0">${leg(-6, -2, 14)}${leg(6, 8, -14)}</g>`;
  const standLegs = () => leg(-8, -14, -14) + leg(8, 14, 14);
  const sitLegs = () => `<path d="M-26 -38Q-62 -30 -44 -6L22 -6M26 -38Q60 -30 44 -6L-22 -6" stroke="${C.sumi}" stroke-width="9" stroke-linecap="round" fill="none"/>`;

  // ---------- layer painters: (o, rnd) → svg string, drawn in a 1080×1920 space, wider than the frame so parallax drift never shows an edge ----------
  const PAINT = {
    mountain(o) {                                   // concave-sided cone with a jagged snow cap; fill = vertical gradient made per layer
      const { x, y, w, h } = o, x0 = x - w / 2, x1 = x + w / 2, top = y - h, pw = w * 0.05;
      const d = `M${x0} ${y}Q${r1(x0 + w * 0.3)} ${r1(y - h * 0.12)} ${r1(x - pw)} ${top}L${r1(x + pw)} ${top}Q${r1(x1 - w * 0.3)} ${r1(y - h * 0.12)} ${x1} ${y}Z`;
      let s = shape(d, o.fill || C.indigo, { reg: 5, sw: 6 });
      if (o.snow !== false) {
        const sy = top + h * 0.3, hw = (sy - top) / h;   // width of the cone at the snow line
        const lx = x - pw - (w * 0.5 - pw) * hw * 1.18, rx = x + pw + (w * 0.5 - pw) * hw * 1.18;
        const zig = [];
        const n = 7; for (let i = 0; i <= n; i++) zig.push(`${r1(rx + (lx - rx) * (i / n))} ${r1(sy + (i % 2 ? 46 : -6) + ((i * 37) % 11))}`);
        const sd = `M${r1(x - pw)} ${top}L${r1(x + pw)} ${top}L${zig.join("L")}Z`;
        s += shape(sd, C.cream, { reg: 4, sw: 5 });
      }
      for (let i = 0; i < 5; i++) { const yy = top + h * (0.4 + i * 0.12), hw2 = (yy - top) / h; s += `<path d="M${r1(x - (w * 0.45) * hw2 * 0.9)} ${r1(yy)}q${r1(w * 0.05)} -14 ${r1(w * 0.2)} 0" fill="none" stroke="${C.cream}" stroke-width="4" opacity=".55" stroke-linecap="round"/>`; }
      return s;
    },
    clouds(o, rnd) {                                // layered lenticular cloud bands with scalloped tops
      let s = ""; const n = o.n ?? 3;
      for (let i = 0; i < n; i++) {
        const cx = (o.x ?? 540) + (rnd() - 0.5) * 700, y = o.y + i * (o.gap ?? 90), w = 380 + rnd() * 300, h = 44 + rnd() * 26, k = 4 + ((rnd() * 3) | 0);
        let d = `M${r1(cx - w / 2)} ${r1(y)}`;
        for (let j = 0; j < k; j++) { const a = cx - w / 2 + (w * j) / k, b = cx - w / 2 + (w * (j + 1)) / k; d += `Q${r1((a + b) / 2)} ${r1(y - h * (1.2 - (j % 2) * 0.35))} ${r1(b)} ${r1(y - 6 + (j % 2) * 4)}`; }
        d += `L${r1(cx + w / 2 - 20)} ${r1(y + 20)}L${r1(cx - w / 2 + 20)} ${r1(y + 20)}Z`;
        s += shape(d, o.c || C.cream, { reg: 3, sw: 4 });
      }
      return s;
    },
    hills(o, rnd) {                                 // rolling flat-colour ridge
      let d = `M-60 ${o.y}`; const step = 150;
      for (let x = -60; x < W + 60; x += step) d += `Q${x + step / 2} ${r1(o.y - (o.amp ?? 70) * (0.4 + rnd() * 0.9))} ${x + step} ${r1(o.y - rnd() * 20)}`;
      d += `L${W + 60} ${H}L-60 ${H}Z`;
      return shape(d, o.c || C.green, { reg: 4, sw: 5 });
    },
    mist(o) {                                       // bokashi mist band: gradient rect, transparent edges
      return `<rect x="-60" y="${o.y - 120}" width="${W + 120}" height="240" fill="url(#g-${o.gid})" opacity="${o.op ?? 0.6}"/>` + `<path d="M-60 ${o.y - 30}q90 -16 180 0t180 0t180 0t180 0t180 0t180 0t180 0" fill="none" stroke="${C.cream}" stroke-opacity=".5" stroke-width="3" stroke-linecap="round"/>`;
    },
    sea(o, rnd) {                                   // bokashi water + a surface pattern (pat: "seigaiha" | "lines" | "ripple") + big claw-crest swells (vs: crest variants to cycle)
      let s = `<rect x="-60" y="${o.y}" width="${W + 120}" height="${H - o.y + 60}" fill="url(#g-${o.gid})"/>`;
      const R = 54, rows = o.rows ?? 8, pat = o.pat || "seigaiha"; let p = "";
      if (pat === "lines") {                        // Hiroshige river: long wavy hairlines
        for (let r = 0; r < rows * 2; r++) { const yy = o.y + 40 + r * 26 + (r % 3) * 5; p += `M-60 ${yy}`; for (let x = -60; x < W + 120; x += 120) p += `q30 ${r % 2 ? -9 : 9} 60 0t60 0`; }
        s += `<path d="${p}" fill="none" stroke="${C.cream}" stroke-opacity=".4" stroke-width="3" stroke-linecap="round"/>`;
      } else if (pat === "ripple") {                // small concentric arcs
        for (let r = 0; r < rows; r++) for (let c = -1; c < 7; c++) { const cx = c * 190 + (r % 2) * 95 + rnd() * 40, cy = o.y + 60 + r * 52; for (let k = 1; k <= 2; k++) p += `M${r1(cx - 26 * k)} ${r1(cy)}q${r1(26 * k)} ${-10 * k} ${r1(52 * k)} 0`; }
        s += `<path d="${p}" fill="none" stroke="${C.cream}" stroke-opacity=".45" stroke-width="3" stroke-linecap="round"/>`;
      } else {
        for (let r = 0; r < rows; r++) for (let c = -1; c < 12; c++) {
          const cx = c * R * 2 + (r % 2) * R, cy = o.y + 70 + r * (R * 0.55);
          for (let k = 3; k >= 1; k--) p += `M${cx - (R * k) / 3} ${r1(cy)}a${r1((R * k) / 3)} ${r1((R * k) / 3)} 0 0 1 ${r1((2 * R * k) / 3)} 0`;
        }
        s += `<path d="${p}" fill="none" stroke="${C.cream}" stroke-opacity=".5" stroke-width="3"/>`;
      }
      const vs = o.vs || [0];
      for (let i = 0; i < (o.crests ?? 3); i++) s += PAINT.crest({ x: 120 + i * (o.gapx ?? 400) + rnd() * 80, y: o.y + 130 + i * (o.gapy ?? 150), s: (o.cs ?? 150) * (0.8 + rnd() * 0.5), c: i % 2 ? C.blue2 : C.pruss, v: vs[i % vs.length], flip: i % 2 === 1 && o.flip !== false });
      return s;
    },
    crest(o) {                                      // one breaking wave. v0 = great claw wave · v1 = tall narrow curl with three finger claws · v2 = low rolling swell with a foam row
      const { x, y, s: S } = o, v = o.v ?? 0;
      let s = "";
      if (v === 1) {
        const d = `M${x - S * 0.7} ${y}C${x - S * 0.5} ${y - S * 0.5} ${x - S * 0.45} ${y - S * 1.2} ${x + S * 0.05} ${y - S * 1.45}C${x + S * 0.55} ${y - S * 1.6} ${x + S * 0.95} ${y - S * 1.25} ${x + S * 0.7} ${y - S * 0.9}C${x + S * 0.55} ${y - S * 1.1} ${x + S * 0.25} ${y - S * 1.15} ${x + S * 0.05} ${y - S * 0.95}C${x - S * 0.1} ${y - S * 0.7} ${x} ${y - S * 0.3} ${x + S * 0.15} ${y}Z`;
        s += shape(d, o.c || C.pruss, { reg: 4, sw: 5 });
        for (let i = 0; i < 3; i++) s += shape(`M${r1(x + S * (0.62 + i * 0.1))} ${r1(y - S * (0.95 + i * 0.1))}q${r1(S * 0.1)} ${r1(S * 0.1)} ${r1(S * 0.02)} ${r1(S * 0.24)}q${r1(-S * 0.1)} ${r1(-S * 0.1)} ${r1(-S * 0.02)} ${r1(-S * 0.24)}Z`, C.cream, { sw: 3 });
        s += line(`M${r1(x - S * 0.25)} ${r1(y - S * 0.5)}q${r1(S * 0.1)} ${r1(-S * 0.5)} ${r1(S * 0.35)} ${r1(-S * 0.7)}`, 4, C.cream, 0.6);
      } else if (v === 2) {
        const d = `M${x - S * 1.5} ${y}Q${x - S * 0.8} ${y - S * 0.55} ${x} ${y - S * 0.4}Q${x + S * 0.8} ${y - S * 0.25} ${x + S * 1.5} ${y - S * 0.1}L${x + S * 1.5} ${y + S * 0.12}L${x - S * 1.5} ${y + S * 0.12}Z`;
        s += shape(d, o.c || C.blue2, { reg: 4, sw: 5 });
        for (let i = 0; i < 7; i++) s += shape(circ(x - S * 1.0 + i * S * 0.33, y - S * (0.42 - i * 0.04) + (i % 2) * 6, S * 0.07), C.cream, { sw: 3 });
        s += line(`M${r1(x - S * 1.2)} ${r1(y - S * 0.1)}q${r1(S * 0.6)} ${r1(-S * 0.3)} ${r1(S * 1.3)} ${r1(-S * 0.15)}`, 4, C.cream, 0.55);
      } else {
        const d = `M${x - S * 1.3} ${y}C${x - S * 0.8} ${y - S * 0.25} ${x - S * 0.35} ${y - S * 0.95} ${x + S * 0.3} ${y - S * 1.05}C${x + S * 0.8} ${y - S * 1.12} ${x + S * 1.15} ${y - S * 0.8} ${x + S * 1.0} ${y - S * 0.45}C${x + S * 0.9} ${y - S * 0.7} ${x + S * 0.55} ${y - S * 0.85} ${x + S * 0.25} ${y - S * 0.7}C${x - S * 0.1} ${y - S * 0.55} ${x - S * 0.05} ${y - S * 0.2} ${x + S * 0.1} ${y}Z`;
        s += shape(d, o.c || C.pruss, { reg: 4, sw: 5 });
        const fy = y - S * 0.45;
        for (let i = 0; i < 5; i++) { const a = -0.9 + i * 0.5, r = S * (0.1 - i * 0.012); s += shape(circ(x + S * 1.0 + Math.cos(a) * S * 0.12 * (i + 1), fy + Math.sin(a) * S * 0.12 * (i + 1) - 4, r), C.cream, { sw: 4 }); }
        s += line(`M${x - S * 0.3} ${y - S * 0.3}q${S * 0.3} ${-S * 0.4} ${S * 0.7} ${-S * 0.5}`, 4, C.cream, 0.6);
      }
      return o.flip ? mirror(s, x) : s;
    },
    pine(o) {                                       // trunk + flattened needle clumps
      const { x, y, s: S } = o;
      let s = shape(`M${x - 12 * S} ${y}Q${x - 6 * S} ${y - 150 * S} ${x + 14 * S} ${y - 280 * S}L${x + 28 * S} ${y - 280 * S}Q${x + 6 * S} ${y - 140 * S} ${x + 14 * S} ${y}Z`, C.sumi, { sw: 3 });
      const cl = [[x + 20 * S, y - 290 * S, 120], [x - 40 * S, y - 215 * S, 100], [x + 70 * S, y - 200 * S, 90], [x + 5 * S, y - 345 * S, 80]];
      for (const [cx, cy, r] of cl) s += shape(`M${r1(cx - r * S)} ${r1(cy)}Q${r1(cx - r * S * 0.6)} ${r1(cy - r * S * 0.55)} ${r1(cx)} ${r1(cy - r * S * 0.5)}Q${r1(cx + r * S * 0.7)} ${r1(cy - r * S * 0.5)} ${r1(cx + r * S)} ${r1(cy)}Q${r1(cx + r * S * 0.2)} ${r1(cy + r * S * 0.28)} ${r1(cx - r * S)} ${r1(cy)}Z`, o.c || C.dgreen, { reg: 3, sw: 4 });
      return s;
    },
    cherry(o) {                                     // dark crooked trunk + blossom clusters
      const { x, y, s: S } = o;
      let s = shape(`M${x - 14 * S} ${y}Q${x - 30 * S} ${y - 170 * S} ${x + 40 * S} ${y - 300 * S}L${x + 62 * S} ${y - 292 * S}Q${x} ${y - 170 * S} ${x + 16 * S} ${y}Z`, C.sumi, { sw: 3 });
      s += `<path d="M${x + 12 * S} ${y - 200 * S}q${70 * S} ${-40 * S} ${130 * S} ${-110 * S}" fill="none" stroke="${C.sumi}" stroke-width="${10 * S}" stroke-linecap="round"/>`;
      for (const [cx, cy, r] of [[x + 50 * S, y - 310 * S, 95], [x + 150 * S, y - 330 * S, 80], [x - 30 * S, y - 270 * S, 70], [x + 120 * S, y - 250 * S, 65]]) s += shape(circ(cx, cy, r * S), o.c || C.pink, { reg: 3, sw: 4 });
      for (let i = 0; i < 9; i++) s += `<circle cx="${r1(x + 20 * S + ((i * 53) % 190) * S)}" cy="${r1(y - 360 * S + ((i * 71) % 130) * S)}" r="${5 * S}" fill="${C.cream}"/>`;
      return s;
    },
    palm(o) {                                       // coconut palm: curved trunk, seven drooping fronds, coconuts
      const { x, y, s: S } = o, tx = x + 40 * S, ty = y - 420 * S;
      let s = shape(`M${x - 12 * S} ${y}Q${x - 40 * S} ${y - 200 * S} ${tx - 8 * S} ${ty}L${tx + 10 * S} ${ty + 6 * S}Q${x - 4 * S} ${y - 200 * S} ${x + 16 * S} ${y}Z`, C.wood, { reg: 3, sw: 4 });
      for (let i = 0; i < 6; i++) s += line(`M${r1(x - (14 - i) * S)} ${r1(y - (60 + i * 55) * S)}l${r1(22 * S)} ${r1(-6 * S)}`, 3, C.sumi, 0.6);
      [-165, -135, -105, -75, -45, -15, 12].forEach((deg, i) => {
        const a = (deg * Math.PI) / 180, L = (170 + (i % 3) * 30) * S, ex = tx + Math.cos(a) * L, ey = ty + Math.sin(a) * L + 70 * S, mx = tx + Math.cos(a) * L * 0.5, my = ty + Math.sin(a) * L * 0.5 - 45 * S;
        s += shape(`M${r1(tx)} ${r1(ty)}Q${r1(mx)} ${r1(my)} ${r1(ex)} ${r1(ey)}Q${r1(mx)} ${r1(my + 26 * S)} ${r1(tx)} ${r1(ty)}Z`, i % 2 ? C.dgreen : C.green, { reg: 3, sw: 4 });
        s += line(`M${r1(tx)} ${r1(ty)}Q${r1(mx)} ${r1(my + 12 * S)} ${r1(ex)} ${r1(ey)}`, 2.5, C.sumi, 0.5);
      });
      for (const [dx, dy] of [[-6, 14], [14, 18], [-18, 24]]) s += shape(circ(tx + dx * S, ty + dy * S, 12 * S), C.dgreen, { sw: 3 });
      return s;
    },
    temple(o) {                                     // Thai temple, front view: plinth, wall with arched doors, three nested gable tiers with upturned chofa tips + spire
      const { x, y, s: S } = o;
      let s = `<g transform="translate(${x} ${y}) scale(${S})">`;
      s += shape(`M-300 0L300 0L300 -30L-300 -30Z`, C.cream, { reg: 3, sw: 5 });
      s += shape(`M-250 -30L250 -30L250 -190L-250 -190Z`, C.cream, { reg: 3, sw: 5 });
      for (const cx of [-150, 0, 150]) s += shape(`M${cx - 34} -30L${cx - 34} -118Q${cx} -168 ${cx + 34} -118L${cx + 34} -30Z`, C.verm, { reg: 2, sw: 4 }) + line(`M${cx} -30L${cx} -140`, 3, C.sumi, 0.5);
      const tier = (hw, base, apex, fill, th) => {      // gable tier: concave slopes, eave band, upturned tips
        let t = shape(`M${-hw} ${base}Q${-hw * 0.55} ${base - 6} 0 ${apex}Q${hw * 0.55} ${base - 6} ${hw} ${base}Q${hw * 0.88} ${base + th} ${hw * 0.8} ${base + th}L${-hw * 0.8} ${base + th}Q${-hw * 0.88} ${base + th} ${-hw} ${base}Z`, fill, { reg: 3, sw: 5 });
        t += line(`M${-hw * 0.82} ${base - 4}Q${-hw * 0.46} ${base - 14} 0 ${apex + 24}Q${hw * 0.46} ${base - 14} ${hw * 0.82} ${base - 4}`, 4, C.cream, 0.7);
        for (const sgn of [-1, 1]) t += shape(`M${sgn * hw} ${base}q${sgn * 22} ${-4} ${sgn * 30} ${-38}q${sgn * -14} 18 ${sgn * -36} 20Z`, C.sumi, { sw: 2 });
        return t;
      };
      s += tier(330, -190, -300, C.saffron, 20);
      s += tier(232, -288, -392, C.verm, 18);
      s += tier(134, -384, -470, C.dgreen, 14);
      s += shape(`M-6 -468L0 -560L6 -468Z`, C.ochre, { sw: 3 });
      return s + `</g>`;
    },
    chedi(o) {                                      // bell-shaped stupa: three square terraces, bell, collar rings, cone of rings, spire (gold)
      const { x, y, s: S } = o;
      let s = `<g transform="translate(${x} ${y}) scale(${S})">`;
      [[170, 0], [140, -36], [110, -72]].forEach(([hw, by], i) => (s += shape(`M${-hw} ${by}L${hw} ${by}L${hw} ${by - 36}L${-hw} ${by - 36}Z`, i % 2 ? C.cream : C.peach, { reg: 3, sw: 4 })));
      s += shape(`M-100 -108Q-122 -190 -50 -250Q0 -292 50 -250Q122 -190 100 -108Z`, C.gold, { reg: 4, sw: 5 });
      s += line(`M-78 -150Q-84 -200 -44 -236`, 5, C.cream, 0.7);
      for (let i = 0; i < 3; i++) s += shape(`M${-52 + i * 4} ${-250 - i * 14}L${52 - i * 4} ${-250 - i * 14}L${46 - i * 4} ${-264 - i * 14}L${-46 + i * 4} ${-264 - i * 14}Z`, i % 2 ? C.verm : C.gold, { sw: 3 });
      for (let i = 0; i < 7; i++) { const w = 34 - i * 4.2, yy = -292 - i * 17; s += shape(`M${-w} ${yy}L${w} ${yy}L${w - 3} ${yy - 17}L${-w + 3} ${yy - 17}Z`, i % 2 ? C.gold : C.ochre, { sw: 2.5 }); }
      s += shape(`M-4 -411L0 -500L4 -411Z`, C.gold, { sw: 2.5 }) + shape(circ(0, -508, 7), C.gold, { sw: 2.5 });
      return s + `</g>`;
    },
    stilthouse(o) {                                 // Thai stilt house: pillars, plank walls, steep dark gable roof with crossed finials, ladder
      const { x, y, s: S } = o;
      let s = `<g transform="translate(${x} ${y}) scale(${S})">`;
      for (const px of [-150, -75, 0, 75, 150]) s += line(`M${px} 0L${px} -92`, 10, C.sumi);
      s += shape(`M-185 -92L185 -92L185 -106L-185 -106Z`, C.wood, { sw: 4 });
      s += shape(`M-150 -106L150 -106L150 -214L-150 -214Z`, "#c99a52", { reg: 3, sw: 5 });
      for (let i = 1; i < 9; i++) s += line(`M${-150 + i * 33.3} -106L${-150 + i * 33.3} -214`, 2, C.sumi, 0.4);
      s += shape(`M-34 -150L34 -150L34 -200L-34 -200Z`, C.sumi, { sw: 4 }) + line(`M-34 -150L34 -200M34 -150L-34 -200`, 2, C.ochre, 0.5);
      s += shape(`M-200 -204L0 -334L200 -204L172 -196L0 -296L-172 -196Z`, C.roof, { reg: 3, sw: 5 });
      for (let i = 1; i < 5; i++) s += line(`M${-170 + i * 8} ${-198 - i * 18}L${170 - i * 8} ${-198 - i * 18}`, 2, C.cream, 0.35);
      s += line(`M0 -334L-16 -364M0 -334L16 -364`, 6, C.sumi);
      s += line(`M185 -100L240 0`, 6, C.sumi) + line(`M196 -86L218 -78M208 -66L230 -58M220 -40L242 -32`, 3, C.sumi);
      return s + `</g>`;
    },
    bridge(o) {                                     // taiko (drum) bridge: arched deck, plank ticks, railing, piers
      const { x, y, w, h } = o, x0 = x - w / 2, x1 = x + w / 2, ap = y - h;
      let s = shape(`M${x0} ${y}Q${x} ${ap - h * 0.55} ${x1} ${y}L${x1} ${y + 36}Q${x} ${ap - h * 0.55 + 36} ${x0} ${y + 36}Z`, C.verm, { reg: 4, sw: 6 });
      for (let i = 1; i < 14; i++) { const t = i / 14, bx = x0 + w * t, by = (1 - t) * (1 - t) * y + 2 * t * (1 - t) * (ap - h * 0.55) + t * t * y; s += `<path d="M${r1(bx)} ${r1(by + 2)}l0 32" stroke="${C.sumi}" stroke-width="3"/>`; }
      s += `<path d="M${x0 + 20} ${y - 40}Q${x} ${ap - h * 0.55 - 44} ${x1 - 20} ${y - 40}" fill="none" stroke="${C.sumi}" stroke-width="7" stroke-linecap="round"/>`;
      for (let i = 0; i <= 6; i++) { const t = 0.08 + i * 0.14, bx = x0 + w * t, by = (1 - t) * (1 - t) * (y - 40) + 2 * t * (1 - t) * (ap - h * 0.55 - 44) + t * t * (y - 40); s += `<path d="M${r1(bx)} ${r1(by)}l0 38" stroke="${C.sumi}" stroke-width="6" stroke-linecap="round"/>`; }
      for (const px of [x0 + w * 0.12, x1 - w * 0.12]) s += shape(`M${px - 14} ${y + 30}L${px + 14} ${y + 30}L${px + 14} ${y + 150}L${px - 14} ${y + 150}Z`, C.sumi, { sw: 3 });
      return s;
    },
    boat(o) {                                       // junk boat with a batten sail
      const { x, y, s: S } = o;
      let s = shape(`M${x - 150 * S} ${y - 40 * S}L${x + 160 * S} ${y - 52 * S}Q${x + 120 * S} ${y + 36 * S} ${x - 90 * S} ${y + 38 * S}Q${x - 140 * S} ${y + 20 * S} ${x - 150 * S} ${y - 40 * S}Z`, C.ochre, { reg: 3, sw: 5 });
      s += shape(`M${x - 4 * S} ${y - 46 * S}L${x - 4 * S} ${y - 330 * S}L${x + 130 * S} ${y - 270 * S}L${x + 120 * S} ${y - 60 * S}Z`, C.cream, { reg: 3, sw: 5 });
      for (let i = 1; i < 5; i++) s += `<path d="M${x - 4 * S} ${y - (46 + i * 56) * S}L${x + 126 * S} ${y - (60 + i * 52) * S}" stroke="${C.sumi}" stroke-width="3" opacity=".7"/>`;
      s += `<path d="M${x - 4 * S} ${y - 46 * S}L${x - 4 * S} ${y - 346 * S}" stroke="${C.sumi}" stroke-width="7" stroke-linecap="round"/>`;
      s += shape(`M${x + 130 * S} ${y - 150 * S}l${54 * S} ${-16 * S}l0 ${24 * S}l${-54 * S} ${12 * S}Z`, C.verm, { sw: 3 });
      return s;
    },
    longtail(o) {                                   // Thai long-tail boat: upswept bow with flower ribbons, small canopy, stern engine on a long propeller shaft, wake lines
      const { x, y, s: S } = o;
      let s = `<g transform="translate(${x} ${y}) scale(${S * (o.face ?? 1)} ${S})">`;
      s += line(`M-300 22q40 -8 80 0t80 0M120 40q60 -8 120 0t120 0`, 4, C.cream, 0.55);
      s += shape(`M-236 -86C-206 -22 -124 6 -40 8L168 8C206 8 238 -10 258 -38L252 26C152 46 -60 48 -172 30C-218 22 -240 -30 -236 -86Z`, C.verm, { reg: 4, sw: 6 });
      s += line(`M-200 -22C-150 2 -60 8 30 6`, 4, C.ochre, 0.9);
      for (let i = 0; i < 4; i++) s += `<path data-limb="rib" d="M-232 ${-80 + i * 3}q${-26 - i * 4} ${6 + i * 8} ${-40 - i * 8} ${34 + i * 12}" fill="none" stroke="${[C.pink, C.ochre, C.green, C.cream][i]}" stroke-width="6" stroke-linecap="round"/>`;
      s += line(`M-60 -4L-60 -124M150 -4L150 -124`, 7, C.sumi);
      s += shape(`M-96 -124L184 -124L164 -168L-76 -168Z`, C.cream, { reg: 3, sw: 5 }) + line(`M-76 -150L164 -150`, 4, C.verm);
      s += shape(`M196 -62L238 -62L238 -22L196 -22Z`, C.sumi, { sw: 3 }) + line(`M214 -62L214 -86`, 6, C.sumi);
      s += line(`M232 -34L430 36`, 7, C.sumi) + shape(circ(436, 40, 10), C.ochre, { sw: 3 });
      return s + `</g>`;
    },
    fisher(o) {                                     // small skiff with a fisherman in a straw cape and wide hat; rod, line and a bobbing float (data-limb="float")
      const { x, y, s: S } = o;
      let s = `<g transform="translate(${x} ${y}) scale(${S * (o.face ?? 1)} ${S})">`;
      s += shape(`M-132 -34L142 -44Q116 30 -84 34Q-124 22 -132 -34Z`, C.ochre, { reg: 3, sw: 5 });
      s += shape(`M-48 -34L-30 -122L14 -122L30 -34Z`, C.straw, { reg: 2, sw: 4 });
      for (let i = 0; i < 4; i++) s += line(`M${-42 + i * 12} ${-46 + i * 2}l8 14l8 -14`, 3, C.sumi, 0.6);
      s += shape(circ(-8, -142, 18), C.skin, { sw: 4 }) + face(o.look || "calm", -8, -140, 18);
      s += shape(`M-58 -150Q-8 -200 42 -150Q-8 -138 -58 -150Z`, C.straw, { reg: 2, sw: 4 });
      s += line(`M16 -98Q80 -140 196 -262`, 5, C.sumi) + line(`M196 -262Q222 -160 230 -6`, 2, C.sumi, 0.8);
      s += `<g data-limb="float">${shape(circ(230, -6, 8), C.verm, { sw: 3 })}<path d="M204 6q26 8 52 0" stroke="${C.cream}" stroke-width="3" fill="none" opacity=".7"/></g>`;
      return s + `</g>`;
    },
    vendorboat(o) {                                 // floating-market boat: heap of fruit in a woven basket, vendor in an indigo shirt and straw hat with a paddle
      const { x, y, s: S } = o;
      let s = `<g transform="translate(${x} ${y}) scale(${S * (o.face ?? 1)} ${S})">`;
      s += shape(`M-170 -30L170 -44Q140 34 -110 38Q-160 24 -170 -30Z`, C.verm, { reg: 3, sw: 5 });
      s += shape(`M-120 -34L-30 -34L-44 -92L-106 -92Z`, "#c99a52", { reg: 2, sw: 4 }) + line(`M-110 -70L-40 -70M-104 -52L-48 -52`, 2, C.sumi, 0.5);
      [[-100, -104, C.verm], [-76, -112, C.ochre], [-52, -104, C.green], [-88, -126, C.ochre], [-64, -128, C.verm]].forEach(([fx, fy, fc]) => (s += shape(circ(fx, fy, 14), fc, { sw: 3 })));
      s += shape(`M10 -34L24 -124L66 -124L84 -34Z`, C.indigo, { reg: 2, sw: 4 });
      s += shape(circ(46, -144, 17), C.skin, { sw: 4 }) + face(o.look || "smile", 46, -142, 17);
      s += shape(`M-6 -152Q46 -204 98 -152Q46 -140 -6 -152Z`, C.straw, { reg: 2, sw: 4 });
      s += line(`M70 -90L170 -10`, 6, C.sumi) + shape(`M158 -20L190 6L178 18L150 -8Z`, C.ochre, { sw: 3 });
      return s + `</g>`;
    },
    traveller(o) {                                  // pilgrim. pose: walk (default, legs/bob cycle) · stand · sit (on a boat) · wave · point.  look: calm smile worry shock.  hat:false = bare head
      const { x, y, s: S } = o, fc = o.face ?? 1, pose = o.pose || "walk", look = o.look || "calm", hat = o.hat !== false;
      let s = `<g transform="translate(${x} ${y}) scale(${S * fc} ${S})">`;
      s += pose === "walk" ? walkLegs() : pose === "sit" ? sitLegs() : standLegs();
      s += `<g data-limb="bob">`;
      s += shape(`M-30 -40L-24 -130Q0 -150 24 -130L30 -40Q0 -26 -30 -40Z`, o.robe || C.indigo, { reg: 2, sw: 5 });
      s += shape(`M-34 -118L-60 -96L-46 -52L-24 -70Z`, C.ochre, { sw: 4 });               // pack
      s += shape(circ(2, -168, 20), C.skin, { sw: 4 }) + face(look, 2, -166, 20);
      s += hat ? shape(`M-52 -176L2 -232L56 -176Q2 -190 -52 -176Z`, C.ochre, { reg: 2, sw: 5 }) + `<path d="M-20 -190l10 -26M10 -192l2 -28M30 -184l14 -22" stroke="${C.sumi}" stroke-width="3" opacity=".6"/>`
        : shape(`M-21 -170Q-14 -196 2 -194Q20 -196 22 -170Q10 -180 -21 -170Z`, C.sumi, { sw: 3 }) + shape(circ(2, -202, 9), C.sumi, { sw: 3 });
      if (pose === "wave") s += `<g data-limb="waveA"><path d="M24 -122L56 -184" stroke="${C.skin}" stroke-width="8" stroke-linecap="round"/><circle cx="58" cy="-190" r="7" fill="${C.skin}" stroke="${C.sumi}" stroke-width="3"/></g><g data-limb="waveB" opacity="0"><path d="M24 -122L82 -166" stroke="${C.skin}" stroke-width="8" stroke-linecap="round"/><circle cx="87" cy="-170" r="7" fill="${C.skin}" stroke="${C.sumi}" stroke-width="3"/></g>`;
      else if (pose === "point") s += `<path d="M24 -122L84 -142" stroke="${C.skin}" stroke-width="8" stroke-linecap="round"/><path d="M84 -142l18 -6" stroke="${C.sumi}" stroke-width="5" stroke-linecap="round"/>`;
      else s += `<g data-limb="staff"><path d="M30 -120L52 70" stroke="${C.sumi}" stroke-width="7" stroke-linecap="round"/><path d="M22 -118q12 -8 22 6" stroke="${C.skin}" stroke-width="8" stroke-linecap="round" fill="none"/></g>`;
      return s + `</g></g>`;
    },
    monk(o) {                                       // monk in a saffron robe, one shoulder bare, alms bowl.  pose: stand (default) · walk · point.  respectful and plain: no jokes drawn on him
      const { x, y, s: S } = o, fc = o.face ?? 1, pose = o.pose || "stand", look = o.look || "smile";
      let s = `<g transform="translate(${x} ${y}) scale(${S * fc} ${S})">`;
      s += pose === "walk" ? walkLegs() : line(`M-12 -34L-14 24M12 -34L14 24`, 9, C.sumi) + line(`M-14 24l-14 0M14 24l14 0`, 8, C.sumi);
      s += `<g data-limb="bob">`;
      s += shape(`M-36 -36L-28 -138Q0 -158 30 -138L38 -36Q0 -18 -36 -36Z`, C.saffron, { reg: 2, sw: 5 });
      s += shape(`M8 -142Q30 -140 30 -126L24 -98Q6 -106 8 -142Z`, C.skin, { sw: 3 });   // bare shoulder
      s += line(`M-28 -136L18 -92M-20 -70L28 -60M-24 -100L-8 -84`, 3, C.sumi, 0.55);
      s += shape(circ(0, -168, 20), C.skin, { sw: 4 }) + shape(`M-21 -164q-6 8 0 14M21 -164q6 8 0 14`, "none", { sw: 3 }) + face(look, 0, -166, 20);
      s += shape(`M-24 -90Q-6 -66 22 -90Z`, C.sumi, { sw: 3 }) + line(`M-22 -90L24 -90`, 3, C.cream, 0.8);
      if (pose === "point") s += `<path d="M26 -124L88 -146" stroke="${C.skin}" stroke-width="9" stroke-linecap="round"/><path d="M88 -146l20 -6" stroke="${C.sumi}" stroke-width="5" stroke-linecap="round"/>`;
      return s + `</g></g>`;
    },
    lanterns(o, rnd) {                              // string of hanging paper lanterns between two posts (glow = stacked translucent rings, no blur); the whole string sways (swayX)
      const x0 = o.x - o.w / 2, x1 = o.x + o.w / 2, y = o.y, n = o.n ?? 5, sag = o.sag ?? 60;
      let s = line(`M${x0} ${y - 30}L${x0} ${y + 200}M${x1} ${y - 30}L${x1} ${y + 200}`, 10, C.sumi) + line(`M${x0} ${y - 20}Q${o.x} ${y + sag} ${x1} ${y - 20}`, 4, C.sumi);
      for (let i = 0; i < n; i++) {
        const t = (i + 1) / (n + 1), lx = x0 + o.w * t, ly = (1 - t) * (1 - t) * (y - 20) + 2 * t * (1 - t) * (y + sag) + t * t * (y - 20) + 8, r = 34 + rnd() * 6, h = r * 1.5, c = o.c || C.verm;
        s += `<g data-limb="glow">${[2.4, 1.7, 1.25].map((k, j) => `<ellipse cx="${r1(lx)}" cy="${r1(ly + h * 0.5)}" rx="${r1(r * k)}" ry="${r1(h * 0.62 * k)}" fill="${C.gold}" opacity="${[0.14, 0.2, 0.3][j]}"/>`).join("")}</g>`;
        s += line(`M${r1(lx)} ${r1(ly - 4)}L${r1(lx)} ${r1(ly + 10)}`, 3);
        s += shape(`M${r1(lx - r * 0.55)} ${r1(ly + 10)}Q${r1(lx - r)} ${r1(ly + h * 0.5)} ${r1(lx - r * 0.55)} ${r1(ly + h)}L${r1(lx + r * 0.55)} ${r1(ly + h)}Q${r1(lx + r)} ${r1(ly + h * 0.5)} ${r1(lx + r * 0.55)} ${r1(ly + 10)}Z`, c, { reg: 2, sw: 4 });
        s += line(`M${r1(lx - r * 0.8)} ${r1(ly + h * 0.35)}Q${r1(lx)} ${r1(ly + h * 0.5)} ${r1(lx + r * 0.8)} ${r1(ly + h * 0.35)}M${r1(lx - r * 0.8)} ${r1(ly + h * 0.7)}Q${r1(lx)} ${r1(ly + h * 0.85)} ${r1(lx + r * 0.8)} ${r1(ly + h * 0.7)}`, 2.5, C.sumi, 0.7);
        s += shape(`M${r1(lx - r * 0.35)} ${r1(ly + h)}l${r1(r * 0.7)} 0l0 10l${r1(-r * 0.7)} 0Z`, C.sumi, { sw: 2 });
      }
      return s;
    },
    krathong(o, rnd) {                              // ลอยกระทง: banana-leaf float with a lotus of folded petals, candle and flame, glow rings.  pts:[[x,y,s],…] or n across the width at y
      const pts = o.pts || Array.from({ length: o.n ?? 5 }, (_, i) => [90 + i * ((W - 180) / Math.max(1, (o.n ?? 5) - 1)) + (rnd() - 0.5) * 70, o.y + (i % 2) * 46 + rnd() * 20, o.s ?? 1]);
      let s = "";
      pts.forEach(([x, y, S], i) => {
        s += `<g data-limb="kr" data-i="${i}"><g transform="translate(${r1(x)} ${r1(y)}) scale(${S})">`;
        s += `<ellipse cx="0" cy="12" rx="74" ry="14" fill="${C.cream}" opacity=".35"/>`;
        s += shape(`M-62 0Q0 22 62 0Q54 24 0 28Q-54 24 -62 0Z`, C.green, { reg: 2, sw: 4 });
        for (let k = -2; k <= 2; k++) s += shape(`M${k * 18} -2Q${k * 26 - 10} -34 ${k * 12} -48Q${k * 20 + 14} -30 ${k * 18 + 14} -2Z`, k % 2 ? C.pink : C.cream, { sw: 3 });
        s += shape(`M-6 -34L6 -34L6 -78L-6 -78Z`, C.cream, { sw: 3 });
        s += `<g data-limb="flame"><ellipse cx="0" cy="-92" rx="40" ry="46" fill="${C.gold}" opacity=".22"/><ellipse cx="0" cy="-92" rx="24" ry="30" fill="${C.gold}" opacity=".35"/>${shape(`M0 -112Q14 -92 0 -80Q-14 -92 0 -112Z`, C.verm, { sw: 3 })}</g>`;
        s += `</g></g>`;
      });
      return s;
    },
    khomloy(o, rnd) {                               // โคมลอย: paper sky lanterns that rise slowly (each tweened by the kit: data-rise)
      let s = ""; const n = o.n ?? 9;
      for (let i = 0; i < n; i++) {
        const S = (o.s ?? 1) * (0.6 + rnd() * 0.7);
        s += `<g data-rise="${i}" data-s="${r1(S)}"><g transform="scale(${r1(S)})"><ellipse cx="0" cy="26" rx="${r1(70)}" ry="${r1(84)}" fill="${C.gold}" opacity=".2"/><ellipse cx="0" cy="26" rx="46" ry="56" fill="${C.gold}" opacity=".3"/>${shape(`M-30 60Q-44 10 -22 -24Q0 -44 22 -24Q44 10 30 60Z`, C.saffron, { reg: 2, sw: 4 })}${line(`M-12 56Q-20 8 -6 -30M12 56Q20 8 6 -30`, 2.5, C.sumi, 0.6)}${shape(`M-30 60L30 60L24 74L-24 74Z`, C.sumi, { sw: 2 })}<ellipse cx="0" cy="58" rx="14" ry="9" fill="${C.cream}" opacity=".9"/></g></g>`;
      }
      return s;
    },
    petals(o) {                                     // falling blossom petals (each tweened by the kit)
      let s = ""; for (let i = 0; i < (o.n ?? 22); i++) s += `<path data-petal="${i}" d="M0 0q8 -12 16 0q-8 8 -16 0Z" fill="${o.c || C.pink}" stroke="${C.sumi}" stroke-width="2"/>`;
      return s;
    },
    rain(o) {                                       // long slanted hairlines (Hiroshige "sudden shower"); slope = dx per dy
      let s = ""; const sl = o.slope ?? 0.3;
      for (let i = 0; i < (o.n ?? 70); i++) { const L = 80 + ((i * 53) % 70); s += `<path data-fall="${i}" data-slope="${sl}" d="M0 0l${r1(-sl * L)} ${L}" stroke="${o.c || C.sumi}" stroke-opacity="${o.op ?? 0.55}" stroke-width="${i % 3 ? 2.5 : 3.5}" stroke-linecap="round" fill="none"/>`; }
      return s;
    },
    snow(o) {                                       // soft flakes (cream discs with a sumi hairline so they read on paper-coloured skies)
      let s = ""; for (let i = 0; i < (o.n ?? 50); i++) s += `<circle data-fall="${i}" data-snow="1" cx="0" cy="0" r="${9 + ((i * 7) % 8)}" fill="${o.c || "#ffffff"}" stroke="${C.indigo}" stroke-opacity=".9" stroke-width="3"/>`;
      return s;
    },
    stars(o, rnd) {                                 // night sky: dots + four-point sparkles that twinkle in steps
      let s = ""; const y0 = o.y0 ?? 80, y1 = o.y1 ?? 900;
      for (let i = 0; i < (o.n ?? 40); i++) {
        const x = 60 + rnd() * (W - 120), y = y0 + rnd() * (y1 - y0), r = 2.5 + rnd() * 3.5;
        s += `<g data-tw="${i}">${i % 5 === 0 ? `<path d="M${r1(x)} ${r1(y - r * 3)}Q${r1(x)} ${r1(y)} ${r1(x + r * 3)} ${r1(y)}Q${r1(x)} ${r1(y)} ${r1(x)} ${r1(y + r * 3)}Q${r1(x)} ${r1(y)} ${r1(x - r * 3)} ${r1(y)}Q${r1(x)} ${r1(y)} ${r1(x)} ${r1(y - r * 3)}Z" fill="${C.cream}"/>` : `<circle cx="${r1(x)}" cy="${r1(y)}" r="${r1(r)}" fill="${C.cream}"/>`}</g>`;
      }
      return s;
    },
    sunburst(o) {                                   // flat sun disc, or a moon (moon:true; phase "full" | "crescent") with halo rings and a mis-registered colour plate
      if (o.moon) {
        let s = [1.9, 1.5, 1.2].map((k, i) => `<path d="${circ(o.x, o.y, o.r * k)}" fill="${C.gold}" opacity="${[0.1, 0.16, 0.24][i]}"/>`).join("");
        if (o.phase === "crescent") return s + shape(`M${o.x} ${o.y - o.r}A${o.r} ${o.r} 0 1 0 ${o.x} ${o.y + o.r}A${r1(o.r * 0.55)} ${o.r} 0 1 1 ${o.x} ${o.y - o.r}Z`, o.c || C.cream, { reg: 5, sw: 5 });
        s += shape(circ(o.x, o.y, o.r), o.c || C.cream, { reg: 5, sw: 5 });
        for (const [dx, dy, k] of [[-0.3, -0.2, 0.22], [0.25, 0.1, 0.16], [-0.1, 0.38, 0.12]]) s += `<path d="${circ(o.x + o.r * dx, o.y + o.r * dy, o.r * k)}" fill="#e9dcae"/>`;
        return s;
      }
      return shape(circ(o.x, o.y, o.r), o.c || C.verm, { reg: 7, sw: 5 }) + `<path d="${circ(o.x, o.y, o.r * 1.18)}" fill="none" stroke="${o.c || C.verm}" stroke-opacity=".35" stroke-width="6"/>`;
    },
  };

  // vertical cartouche: one word per row (Thai can't be stacked glyph by glyph), vermilion double border, red seal stamp. t = {x,y,lines,size,lh,seal:[a,b]}
  const cartouche = (t, seal) => {
    seal = seal || t.seal;
    const x = t.x ?? 880, y = t.y ?? 280, w = t.w ?? 170, lh = t.lh ?? 118, h = t.lines.length * lh + 70;
    let s = `<g class="title"><path d="M${x - w / 2} ${y}h${w}v${h}h${-w}Z" fill="${C.cream}" stroke="${C.verm}" stroke-width="8" transform="translate(3 2)"/><path d="M${x - w / 2 + 12} ${y + 12}h${w - 24}v${h - 24}h${-(w - 24)}Z" fill="none" stroke="${C.sumi}" stroke-width="3"/>`;
    t.lines.forEach((ln, i) => (s += `<text x="${x}" y="${y + 38 + lh * (i + 0.72)}" ${FONT} font-size="${t.size ?? 74}" fill="${C.sumi}" text-anchor="middle">${esc(ln)}</text>`));
    if (seal) s += `<g transform="translate(${x - 8} ${y + h + 20}) rotate(-5)"><rect x="-44" y="-4" width="88" height="88" rx="6" fill="${C.verm}"/><rect x="-36" y="4" width="72" height="72" rx="3" fill="none" stroke="${C.cream}" stroke-width="3"/><text x="0" y="36" ${FONT} font-size="28" fill="${C.cream}" text-anchor="middle">${esc(seal[0])}</text><text x="0" y="68" ${FONT} font-size="28" fill="${C.cream}" text-anchor="middle">${esc(seal[1])}</text></g>`;
    return s + "</g>";
  };
  window.UK = { version: 2, C, build, cartouche, PAINT };

  const STEP1 = (el) => ({ ease: "steps(1)", yoyo: true, immediateRender: true, ...el });

  function build(tl, S, M) {
    const stage = document.getElementById("stage");
    // ---- gradient defs: one per bokashi object (sky / sea / mist / mountain) ----
    let defs = "", gidN = 0;
    const grad = (stops, vertical = true, alphaEdge = false) => {
      const id = "g" + gidN++;
      defs += `<linearGradient id="g-${id}" x1="0" y1="0" x2="${vertical ? 0 : 1}" y2="${vertical ? 1 : 0}">${stops.map((c, i) => `<stop offset="${r1((i / (stops.length - 1)) * 100)}%" stop-color="${c}" ${alphaEdge && (i === 0 || i === stops.length - 1) ? 'stop-opacity="0"' : ""}/>`).join("")}</linearGradient>`;
      return id;
    };
    const svg = document.createElementNS(NS, "svg");
    svg.setAttribute("width", W); svg.setAttribute("height", H); svg.setAttribute("viewBox", `0 0 ${W} ${H}`); svg.setAttribute("data-layout-allow-overflow", "");
    const shotsHtml = [];

    // ---- shot times: <section data-shot> (voiced; retimed by tools/tts.mjs) else the shots' `dur` back to back ----
    const secs = {};
    document.querySelectorAll("section[data-shot]").forEach((s) => { const t0 = parseFloat(s.dataset.start); secs[s.dataset.shot] = [t0, t0 + parseFloat(s.dataset.duration)]; });
    let T = 0;
    const shots = S.shots.map((sh) => { const r = secs[sh.id], o = { ...sh, t0: r ? r[0] : T, t1: r ? r[1] : T + (sh.dur ?? 4.5) }; T = o.t1; return o; });
    shots.forEach((sh, i) => { if (shots[i + 1]) sh.t1 = Math.min(sh.t1, shots[i + 1].t0); sh.dur = sh.t1 - sh.t0; });
    const total = T;
    const TS = (sh, v) => {                         // time spec → absolute seconds
      if (typeof v === "number") return sh.t0 + v;
      let s = String(v), off = 0;
      const m = s.match(/([+-]\d*\.?\d+)$/); if (m && s[0] !== "-" && s[0] !== "+") { off = parseFloat(m[1]); s = s.slice(0, -m[1].length); }
      if (s === "end") return sh.t1 + off;
      if (s === "start") return sh.t0 + off;
      if (s[0] === "@") {
        if (!M) throw new Error(`time spec "${v}" needs M = Motion(tl) as the 3rd argument of UK.build`);
        s = s.slice(1); if (s.endsWith(".end")) return M.end(s.slice(0, -4)) + off; const [key, word] = s.split(":"); return (word ? M.atW(key, word) : M.at(key)) + off;
      }
      throw new Error(`bad time "${v}" in shot ${sh.id}`);
    };

    shots.forEach((sh) => {
      const rnd = mulberry((S.seed ?? 7) * 131 + sh.id.length * 17 + Math.round(sh.t0 * 10));
      let body = "";
      const sg = grad(sh.sky || [C.indigo, C.peach, C.cream]);
      body += `<g data-layer="sky"><rect x="-60" y="-60" width="${W + 120}" height="${H + 120}" fill="url(#g-${sg})"/></g>`;
      if (sh.sun) body += `<g data-layer="sun" data-vx="${sh.sun.vx ?? 0}">${PAINT.sunburst(sh.sun)}</g>`;
      (sh.layers || []).forEach((L, i) => {
        const o = { ...L };
        if (L.t === "mist") o.gid = grad(L.stops || ["#bcc7de", "#a9b6d3", "#bcc7de"], true, true);
        if (L.t === "sea") o.gid = grad(L.stops || [C.blue2, C.pruss, C.indigo]);
        if (L.t === "mountain" && L.stops) { o.fill = `url(#g-${grad(L.stops)})`; }
        if (!PAINT[L.t]) throw new Error(`shot ${sh.id}: unknown layer type "${L.t}" — have: ${Object.keys(PAINT).join(" ")}`);
        const data = ["vx", "bobY", "bobT", "swayX", "at", "out", "keep"].map((k) => (L[k] != null ? ` data-${k.toLowerCase()}="${L[k]}"` : "")).join("");
        body += `<g data-layer="${L.t}" data-i="${i}"${data} data-walk="${L.walk ? JSON.stringify(L.walk) : ""}"><g class="in">${PAINT[L.t](o, rnd)}</g></g>`;
      });
      const titles = (sh.titles || (sh.title ? [{ ...sh.title, seal: sh.seal, at: sh.titleAt }] : [])).map((t) => `<g data-at="${t.at ?? 1.8}">${cartouche(t, t.seal)}</g>`).join("");
      shotsHtml.push(`<g id="sh-${sh.id}" display="none"><g class="cam">${body}</g>${titles}</g>`);
    });

    // ---- paper: seeded fibre strokes + vignette + printed margin (static, above everything) ----
    let fibres = ""; const fr = mulberry(99);
    for (let i = 0; i < 380; i++) { const x = fr() * W, y = fr() * H, l = 14 + fr() * 40, a = fr() * 3.14; fibres += `M${r1(x)} ${r1(y)}l${r1(Math.cos(a) * l)} ${r1(Math.sin(a) * l * 0.4)}`; }
    const paper = `<path d="${fibres}" fill="none" stroke="#8a6f3d" stroke-opacity=".14" stroke-width="2"/>` +
      `<rect width="${W}" height="${H}" fill="url(#vig)"/><rect x="30" y="30" width="${W - 60}" height="${H - 60}" fill="none" stroke="${C.sumi}" stroke-opacity=".55" stroke-width="5"/>`;
    defs += `<radialGradient id="vig" cx="50%" cy="50%" r="75%"><stop offset="55%" stop-color="#5a3d12" stop-opacity="0"/><stop offset="100%" stop-color="#3a2508" stop-opacity=".42"/></radialGradient>`;
    const leaves = `<g id="doorL"><rect x="0" y="-20" width="${W / 2 + 8}" height="${H + 40}" fill="${C.indigo}"/><path d="M${W / 2 + 4} -20V${H + 20}" stroke="${C.ochre}" stroke-width="10"/></g><g id="doorR"><rect x="${W / 2 - 8}" y="-20" width="${W / 2 + 8}" height="${H + 40}" fill="${C.indigo}"/><path d="M${W / 2 - 4} -20V${H + 20}" stroke="${C.ochre}" stroke-width="10"/></g>`;
    svg.innerHTML = `<defs>${defs}</defs><rect width="${W}" height="${H}" fill="${S.paper || C.paper}"/><g id="shots">${shotsHtml.join("")}</g><g id="paper">${paper}</g><g id="doors">${leaves}</g>`;
    stage.appendChild(svg);

    // ---- timeline ----
    const $ = (sel, root = svg) => Array.from(root.querySelectorAll(sel));
    gsap.set("#doorL,#doorR", { x: 0 });                                   // closed at rest: the leaves meet in the middle
    const OPEN = W / 2 + 40;
    shots.forEach((sh, si) => {
      const g = svg.querySelector("#sh-" + sh.id), cam = g.querySelector(".cam");
      gsap.set(g, { display: "none" });
      tl.set(g, { display: "inline" }, sh.t0); if (si < shots.length - 1) tl.set(g, { display: "none" }, sh.t1);
      // door leaves: closed at the cut, open outwards over the first 0.42 s of the shot, close again over the last 0.34 s
      tl.fromTo("#doorL", { x: 0 }, { x: -OPEN, duration: 0.42, ease: "power2.inOut", immediateRender: false }, sh.t0 + 0.02);
      tl.fromTo("#doorR", { x: 0 }, { x: OPEN, duration: 0.42, ease: "power2.inOut", immediateRender: false }, sh.t0 + 0.02);
      if (si < shots.length - 1) { tl.fromTo("#doorL", { x: -OPEN }, { x: 0, duration: 0.32, ease: "power2.out", immediateRender: false }, sh.t1 - 0.34); tl.fromTo("#doorR", { x: OPEN }, { x: 0, duration: 0.32, ease: "power2.out", immediateRender: false }, sh.t1 - 0.34); }
      // slow push-in on the whole picture
      tl.fromTo(cam, { scale: 1, svgOrigin: `${W / 2} ${H / 2}` }, { scale: sh.push ?? 1.06, svgOrigin: `${W / 2} ${H / 2}`, duration: sh.dur, ease: "none", immediateRender: true }, sh.t0);
      // layers: pressed in one after another, starting at the very first frame (hidden behind the door leaves, so the picture is complete as they open); a layer with `at` waits for its event
      const items = $("[data-layer]", g), pressN = items.filter((L) => !L.dataset.at && !["sky", "petals", "rain", "snow", "stars"].includes(L.dataset.layer)).length;
      const step = Math.min(sh.step ?? 0.05, 0.36 / Math.max(1, pressN));
      let k = 0;
      items.forEach((L) => {
        const vx = parseFloat(L.dataset.vx) || 0, kind = L.dataset.layer, inn = L.querySelector(".in");
        const tAt = L.dataset.at != null ? TS(sh, isNaN(+L.dataset.at) ? L.dataset.at : +L.dataset.at) : null;
        const tOut = L.dataset.out != null ? TS(sh, isNaN(+L.dataset.out) ? L.dataset.out : +L.dataset.out) : null;
        const always = ["sky", "petals", "rain", "snow", "stars"].includes(kind);
        const tp = tAt != null ? tAt : sh.t0 + 0.0 + (always ? 0 : k++) * step;
        if (kind !== "sky") {
          if (tAt != null) tl.fromTo(L, { opacity: 0, x: 7, y: 3 }, { opacity: 1, x: 0, y: 0, duration: 0.3, ease: "power2.out", immediateRender: true }, tp);
          else if (kind === "petals" || kind === "rain" || kind === "snow" || kind === "stars") tl.fromTo(L, { opacity: 0 }, { opacity: 1, duration: 0.25, immediateRender: true }, sh.t0 + 0.3);
          else tl.fromTo(L, { opacity: 0, x: 7, y: 3 }, { opacity: 1, x: 0, y: 0, duration: 0.18, ease: "power2.out", immediateRender: true }, tp);
        }
        if (tOut != null) tl.to(L, { opacity: 0, duration: 0.3 }, tOut);
        if (vx) tl.fromTo(inn, { x: 0 }, { x: vx * sh.dur, duration: sh.dur, ease: "none", immediateRender: true }, sh.t0);
        // gentle bob / sway (boats and krathong bob by default; override with bobY: 0)
        const bobY = L.dataset.boby != null ? parseFloat(L.dataset.boby) : ["boat", "longtail", "fisher", "vendorboat", "krathong"].includes(kind) ? 5 : 0;
        if (bobY) { const bt = parseFloat(L.dataset.bobt) || 1.5; tl.fromTo(inn, { y: 0 }, { y: bobY, duration: bt, ease: "sine.inOut", yoyo: true, repeat: Math.ceil(sh.dur / bt) + 1, immediateRender: true }, sh.t0); }
        if (L.dataset.swayx) { const a = parseFloat(L.dataset.swayx); tl.fromTo(inn, { x: -a }, { x: a, duration: 1.3, ease: "sine.inOut", yoyo: true, repeat: Math.ceil(sh.dur / 1.3) + 1, immediateRender: true }, sh.t0); }
        // walking cycle / poses
        const limb = (name) => L.querySelector(`[data-limb="${name}"]`);
        if (kind === "traveller" || kind === "monk") {
          const walk = L.dataset.walk ? JSON.parse(L.dataset.walk) : null, n = Math.ceil(sh.dur / 0.26);
          if (walk) tl.fromTo(inn, { x: walk[0] }, { x: walk[1], duration: sh.dur - 0.4, ease: "none", immediateRender: true }, sh.t0 + 0.4);
          if (limb("legsA")) {
            tl.fromTo(limb("legsA"), { opacity: 1 }, STEP1({ opacity: 0, duration: 0.26, repeat: n }), sh.t0);
            tl.fromTo(limb("legsB"), { opacity: 0 }, STEP1({ opacity: 1, duration: 0.26, repeat: n }), sh.t0);
            tl.fromTo(limb("bob"), { y: 0 }, STEP1({ y: -7, duration: 0.26, repeat: n }), sh.t0);
          }
          if (limb("waveA")) {
            tl.fromTo(limb("waveA"), { opacity: 1 }, STEP1({ opacity: 0, duration: 0.34, repeat: Math.ceil(sh.dur / 0.34) + 1 }), sh.t0);
            tl.fromTo(limb("waveB"), { opacity: 0 }, STEP1({ opacity: 1, duration: 0.34, repeat: Math.ceil(sh.dur / 0.34) + 1 }), sh.t0);
          }
        }
        if (kind === "fisher") tl.fromTo(limb("float"), { y: 0 }, STEP1({ y: 6, duration: 0.7, repeat: Math.ceil(sh.dur / 0.7) + 1 }), sh.t0);
        if (kind === "lanterns") $("[data-limb=glow]", L).forEach((e, i) => tl.fromTo(e, { opacity: 1 }, STEP1({ opacity: 0.55, duration: 0.18 + (i % 3) * 0.05, repeat: Math.ceil(sh.dur / 0.18) + 1 }), sh.t0 + i * 0.04));
        if (kind === "krathong") $("[data-limb=kr]", L).forEach((e, i) => {
          const r = mulberry(i * 19 + 7), d = sh.dur;
          tl.fromTo(e, { x: 0 }, { x: -50 - r() * 40, duration: d, ease: "none", immediateRender: true }, sh.t0);
          tl.fromTo(e.querySelector("[data-limb=flame]"), { opacity: 1 }, STEP1({ opacity: 0.55, duration: 0.2 + r() * 0.1, repeat: Math.ceil(d / 0.2) + 1 }), sh.t0);
        });
        if (kind === "khomloy") $("[data-rise]", L).forEach((e, i) => {
          const r = mulberry(i * 41 + 11), y0 = 500 + r() * 1300, x0 = 80 + r() * (W - 160), sp = 70 + r() * 60, d = (y0 + 200) / sp;
          tl.fromTo(e, { x: x0, y: y0 }, { x: x0 + (r() - 0.5) * 140, y: -200, duration: d, ease: "none", immediateRender: true }, sh.t0);
        });
        if (kind === "petals") $("[data-petal]", L).forEach((p, i) => {
          const r = mulberry(i * 31 + 5), x0 = r() * W, d = 2.4 + r() * 1.8, del = r() * 1.5;
          tl.fromTo(p, { x: x0, y: -60, rotation: 0 }, { x: x0 - 120 - r() * 140, y: H + 120, rotation: 380, duration: d, ease: "none", immediateRender: true }, sh.t0 + 0.6 + del);
        });
        if (kind === "rain" || kind === "snow") $("[data-fall]", L).forEach((p, i) => {
          const r = mulberry(i * 17 + 3), snow = p.dataset.snow, d = snow ? 3 + r() * 2.5 : 0.5 + r() * 0.35, x0 = r() * (W + 320) - 60;
          const x1 = snow ? x0 + (r() - 0.5) * 160 : x0 - (H + 240) * (parseFloat(p.dataset.slope) || 0.3);
          tl.fromTo(p, { x: x0, y: -120 }, { x: x1, y: H + 80, duration: d, ease: "none", repeat: Math.ceil(sh.dur / d) + 1, immediateRender: true }, sh.t0 + r() * d);
        });
        if (kind === "stars") $("[data-tw]", L).forEach((e, i) => tl.fromTo(e, { opacity: 1 }, STEP1({ opacity: 0.25, duration: 0.5 + (i % 4) * 0.25, repeat: Math.ceil(sh.dur / 0.5) + 1 }), sh.t0 + (i % 7) * 0.13));
        if (kind === "sea") tl.fromTo(inn, { x: 0 }, { x: -90, duration: sh.dur, ease: "none", immediateRender: true }, sh.t0);
      });
      $("[data-at]", g).filter((e) => !e.dataset.layer).forEach((ti) => {
        const v = ti.dataset.at, t = TS(sh, isNaN(+v) ? v : +v);
        tl.fromTo(ti, { opacity: 0, y: -26 }, { opacity: 1, y: 0, duration: 0.3, ease: "back.out(1.8)", immediateRender: true }, t);
      });
    });
    return total;
  }
})();
// genhaha:ced9e30192bd
