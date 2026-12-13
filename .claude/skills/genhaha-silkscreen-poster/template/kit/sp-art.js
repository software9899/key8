// sp-art.js — silkscreen-poster parts library: every piece is a stack of flat ink layers (one Path2D per ink, fills only, no line work),
// drawn in a 100 × 100 unit box centred on 0 (−50…50). A layer names an ink ROLE (paper light mid deep accent over); the kit maps roles to
// the shot's ink set and tone, prints each layer with its own registration slip, and lays `over` layers as transparent overprint (multiply).
//   SP.PARTS[name] = { g: group, d: description, layers: [{ ink, path, rule? }] }   (built once, lazily)
// Groups: space · nature · travel · objects · symbols · stamps (shapes with a text slot) · textures (fills) · marks (print furniture).
(function (K) {
  "use strict";
  const TAU = Math.PI * 2;
  const P2 = (fn) => { const p = new Path2D(); fn(p); return p; };
  const poly = (p, pts) => { p.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) p.lineTo(pts[i][0], pts[i][1]); p.closePath(); };
  const circ = (p, x, y, r) => { p.moveTo(x + r, y); p.arc(x, y, r, 0, TAU); };
  const ell = (p, x, y, rx, ry, a = 0) => { p.moveTo(x + rx * Math.cos(a), y + rx * Math.sin(a)); p.ellipse(x, y, rx, ry, a, 0, TAU); };
  const ring = (p, x, y, r0, r1) => { p.moveTo(x + r1, y); p.arc(x, y, r1, 0, TAU); p.moveTo(x + r0, y); p.arc(x, y, r0, 0, TAU, true); };
  const rect = (p, x, y, w, h) => p.rect(x, y, w, h);
  const rr = (p, x, y, w, h, r) => { p.roundRect ? p.roundRect(x, y, w, h, r) : p.rect(x, y, w, h); };
  const star = (p, x, y, R, r, n = 5, a0 = -Math.PI / 2) => { const pts = []; for (let i = 0; i < n * 2; i++) { const a = a0 + (i * Math.PI) / n, q = i % 2 ? r : R; pts.push([x + Math.cos(a) * q, y + Math.sin(a) * q]); } poly(p, pts); };
  const L = (ink, fn, rule) => ({ ink, path: P2(fn), rule: rule || "nonzero" });

  const DEF = {
    // ---------- space ----------
    moon: { g: "space", d: "full moon: pale disc, shadow crescent overprint, craters", f: () => [
      L("light", (p) => circ(p, 0, 0, 46)),
      L("over", (p) => { p.moveTo(10, -45); p.arc(0, 0, 46, -1.35, 1.35); p.bezierCurveTo(30, 30, 34, -30, 10, -45); }),
      L("mid", (p) => { circ(p, -16, -14, 9); circ(p, 8, 16, 12); circ(p, -22, 20, 5); circ(p, 18, -22, 5); circ(p, -4, 34, 4); }) ] },
    crescent: { g: "space", d: "crescent moon", f: () => [L("accent", (p) => { p.moveTo(8, -46); p.arc(0, 0, 46, -1.4, 1.4 + Math.PI, true); p.arc(18, 0, 40, 2.0, -2.0); p.closePath(); }, "evenodd")] },
    earth: { g: "space", d: "planet earth: overprint-blue disc, mid-ink continents, light cloud bars", f: () => [
      L("over", (p) => circ(p, 0, 0, 46)),
      L("mid", (p) => { poly(p, [[-30, -30], [-8, -38], [2, -24], [-6, -12], [-20, -6], [-26, 10], [-38, 2]]); poly(p, [[8, -4], [28, -10], [38, 8], [26, 30], [10, 20], [14, 6]]); poly(p, [[-18, 24], [-4, 30], [-10, 42], [-22, 36]]); }),
      L("paper", (p) => { rect(p, -40, -18, 30, 4); rect(p, 6, 36, 26, 4); rect(p, 20, -30, 22, 4); }) ] },
    sun: { g: "space", d: "sun disc with two concentric rings", f: () => [L("accent", (p) => { circ(p, 0, 0, 24); ring(p, 0, 0, 31, 37); ring(p, 0, 0, 43, 48); }, "evenodd")] },
    star: { g: "space", d: "five-point star", f: () => [L("accent", (p) => star(p, 0, 2, 48, 20))] },
    sparkle: { g: "space", d: "four-point twinkle", f: () => [L("paper", (p) => star(p, 0, 0, 48, 9, 4))] },
    planet: { g: "space", d: "ringed planet", f: () => [
      L("mid", (p) => circ(p, 0, 0, 30)),
      L("accent", (p) => { ell(p, 0, 0, 50, 12, -0.32); ell(p, 0, 0, 38, 7, -0.32); }, "evenodd"),
      L("over", (p) => { p.moveTo(-30, 0); p.arc(0, 0, 30, Math.PI, Math.PI * 1.5); p.lineTo(0, 0); p.closePath(); }) ] },
    rocket: { g: "space", d: "rocket with fins and porthole", f: () => [
      L("paper", (p) => { p.moveTo(0, -50); p.bezierCurveTo(18, -34, 18, 10, 14, 30); p.lineTo(-14, 30); p.bezierCurveTo(-18, 10, -18, -34, 0, -50); p.closePath(); }),
      L("mid", (p) => { poly(p, [[-14, 6], [-30, 32], [-26, 40], [-13, 30]]); poly(p, [[14, 6], [30, 32], [26, 40], [13, 30]]); p.moveTo(0, -50); p.bezierCurveTo(9, -42, 13, -34, 15, -26); p.lineTo(-15, -26); p.bezierCurveTo(-13, -34, -9, -42, 0, -50); p.closePath(); }),
      L("deep", (p) => ring(p, 0, -6, 6, 10), "evenodd"),
      L("accent", (p) => poly(p, [[-10, 31], [10, 31], [6, 44], [0, 52], [-6, 44]])) ] },
    helmet: { g: "space", d: "space helmet with visor glint", f: () => [
      L("paper", (p) => { p.moveTo(-42, 34); p.bezierCurveTo(-48, -40, 48, -40, 42, 34); p.closePath(); }),
      L("deep", (p) => { p.moveTo(-30, 16); p.bezierCurveTo(-32, -26, 32, -26, 30, 16); p.bezierCurveTo(10, 24, -10, 24, -30, 16); p.closePath(); }),
      L("over", (p) => poly(p, [[-20, -12], [-8, -18], [-16, 8], [-24, 6]])),
      L("mid", (p) => rect(p, -46, 30, 92, 14)) ] },
    flag: { g: "space", d: "flag on a pole", f: () => [L("deep", (p) => { rect(p, -30, -48, 5, 98); circ(p, -27.5, -48, 4); }), L("accent", (p) => poly(p, [[-25, -42], [36, -42], [28, -26], [36, -10], [-25, -10]])), L("over", (p) => rect(p, -25, -42, 18, 14))] },
    footprint: { g: "space", d: "boot print: sole + heel with knocked-out treads", f: () => [L("deep", (p) => { p.moveTo(-20, -10); p.bezierCurveTo(-26, -40, -8, -50, 4, -48); p.bezierCurveTo(22, -46, 26, -24, 20, -6); p.bezierCurveTo(16, 6, -16, 6, -20, -10); p.closePath(); rr(p, -17, 14, 32, 34, 13); for (let y = -42; y < 0; y += 8) { p.moveTo(-14, y); p.rect(-14, y, 28, 3.5); } for (let y = 20; y < 44; y += 8) { p.moveTo(-11, y); p.rect(-11, y, 22, 3.5); } }, "evenodd")] },
    crater: { g: "space", d: "crater field (ellipses with lit rims)", f: () => [L("mid", (p) => { ell(p, -16, 6, 24, 9); ell(p, 22, -14, 14, 6); ell(p, 18, 24, 18, 7); }), L("light", (p) => { ell(p, -16, 9, 18, 5); ell(p, 22, -12, 10, 3); ell(p, 18, 27, 13, 4); })] },
    // ---------- nature ----------
    mountain: { g: "nature", d: "ridge with a jagged lit facet and snow cap", f: () => [
      L("mid", (p) => poly(p, [[-50, 40], [-14, -30], [0, -16], [14, -40], [50, 40]])),
      L("light", (p) => poly(p, [[14, -40], [6, -8], [16, 6], [8, 40], [50, 40]])),
      L("paper", (p) => poly(p, [[14, -40], [6, -26], [12, -22], [20, -28]])) ] },
    pine: { g: "nature", d: "pine of drooping tiers", f: () => [L("deep", (p) => { poly(p, [[0, -50], [16, -22], [8, -22], [26, 4], [14, 4], [34, 32], [4, 32], [4, 48], [-4, 48], [-4, 32], [-34, 32], [-14, 4], [-26, 4], [-8, -22], [-16, -22]]); })] },
    wave: { g: "nature", d: "three rolling wave bands", f: () => [L("mid", (p) => { for (let i = 0; i < 3; i++) { const y = -24 + i * 22; p.moveTo(-50, y + 10); for (let x = -50; x < 50; x += 25) p.quadraticCurveTo(x + 12, y - 10, x + 25, y + 10); p.lineTo(50, y + 18); p.lineTo(-50, y + 18); p.closePath(); } })] },
    cloud: { g: "nature", d: "flat-bottom cloud", f: () => [L("paper", (p) => { circ(p, -20, 4, 18); circ(p, 4, -8, 24); circ(p, 26, 6, 16); rect(p, -38, 4, 80, 18); })] },
    leaf: { g: "nature", d: "leaf with knocked-out vein", f: () => [L("mid", (p) => { p.moveTo(-40, 40); p.bezierCurveTo(-40, -20, 0, -46, 44, -44); p.bezierCurveTo(44, 0, 20, 40, -40, 40); p.closePath(); poly(p, [[-36, 37], [30, -32], [32, -29], [-33, 39]]); }, "evenodd")] },
    // ---------- travel ----------
    lighthouse: { g: "travel", d: "striped lighthouse with lamp", f: () => [
      L("paper", (p) => poly(p, [[-14, 48], [-9, -20], [9, -20], [14, 48]])),
      L("mid", (p) => { poly(p, [[-12.5, 30], [12.5, 30], [12, 22], [-12, 22]]); poly(p, [[-11, 6], [11, 6], [10.5, -2], [-10.5, -2]]); }),
      L("deep", (p) => { rect(p, -12, -26, 24, 6); rect(p, -7, -40, 14, 14); p.moveTo(-8, -40); p.quadraticCurveTo(0, -54, 8, -40); p.closePath(); }),
      L("accent", (p) => rect(p, -4, -37, 8, 8)) ] },
    ship: { g: "travel", d: "small cargo ship", f: () => [L("deep", (p) => poly(p, [[-46, 4], [40, 4], [50, -2], [36, 22], [-38, 22]])), L("paper", (p) => { rect(p, -40, -22, 18, 26); }), L("accent", (p) => { rect(p, -18, -12, 16, 16); rect(p, 0, -12, 16, 16); }), L("over", (p) => rect(p, 18, -12, 16, 16)), L("mid", (p) => rect(p, -36, -34, 8, 12))] },
    plane: { g: "travel", d: "propeller plane seen from above", f: () => [L("paper", (p) => { rr(p, -6, -44, 12, 88, 6); poly(p, [[-48, -2], [48, -2], [48, 10], [-48, 10]]); poly(p, [[-18, 34], [18, 34], [18, 42], [-18, 42]]); }), L("accent", (p) => { rect(p, -48, -2, 10, 12); rect(p, 38, -2, 10, 12); }), L("deep", (p) => rect(p, -3, -30, 6, 8))] },
    train: { g: "travel", d: "front-on train", f: () => [L("mid", (p) => rr(p, -32, -44, 64, 80, 12)), L("paper", (p) => { rect(p, -24, -34, 48, 26); }), L("accent", (p) => { circ(p, -18, 18, 6); circ(p, 18, 18, 6); }), L("deep", (p) => { poly(p, [[-30, 36], [30, 36], [40, 50], [-40, 50]]); rect(p, -4, -2, 8, 6); })] },
    house: { g: "travel", d: "house with pitched roof", f: () => [L("light", (p) => rect(p, -34, -4, 68, 50)), L("mid", (p) => poly(p, [[-44, 0], [0, -44], [44, 0]])), L("deep", (p) => rect(p, -9, 18, 18, 28)), L("accent", (p) => rect(p, 14, 8, 12, 12))] },
    ticket: { g: "travel", d: "ticket with notched ends and stub perforation", f: () => [L("accent", (p) => { p.moveTo(-50, -26); p.lineTo(50, -26); p.lineTo(50, -8); p.arc(50, 0, 8, -Math.PI / 2, Math.PI / 2, true); p.lineTo(50, 26); p.lineTo(-50, 26); p.lineTo(-50, 8); p.arc(-50, 0, 8, Math.PI / 2, -Math.PI / 2, true); p.closePath(); for (let y = -22; y < 22; y += 8) { p.moveTo(22, y); p.rect(22, y, 3, 4); } }, "evenodd"), L("over", (p) => rect(p, -38, -14, 50, 8))] },
    compass: { g: "travel", d: "compass rose", f: () => [L("deep", (p) => ring(p, 0, 0, 38, 46), "evenodd"), L("accent", (p) => poly(p, [[0, -40], [8, 0], [0, 40], [-8, 0]])), L("mid", (p) => poly(p, [[-40, 0], [0, -7], [40, 0], [0, 7]]))] },
    // ---------- objects ----------
    clock: { g: "objects", d: "clock face with hands", f: () => [L("paper", (p) => circ(p, 0, 0, 44)), L("deep", (p) => { ring(p, 0, 0, 40, 46); rect(p, -2.5, -30, 5, 32); poly(p, [[-2, -2], [22, 10], [20, 14], [-3, 3]]); for (let i = 0; i < 12; i++) { const a = (i * TAU) / 12; circ(p, Math.cos(a) * 34, Math.sin(a) * 34, 2.2); } }, "nonzero"), L("accent", (p) => circ(p, 0, 0, 5))] },
    calendar: { g: "objects", d: "calendar page with rings", f: () => [L("paper", (p) => rect(p, -38, -34, 76, 78)), L("mid", (p) => rect(p, -38, -34, 76, 20)), L("deep", (p) => { rect(p, -24, -44, 6, 18); rect(p, 18, -44, 6, 18); for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) { p.moveTo(-30 + c * 17, -6 + r * 15); p.rect(-30 + c * 17, -6 + r * 15, 10, 9); } }), L("accent", (p) => ring(p, 7.5, 13.5, 8, 12), "evenodd")] },
    book: { g: "objects", d: "open book", f: () => [L("paper", (p) => { poly(p, [[-46, -30], [-2, -24], [-2, 36], [-46, 30]]); poly(p, [[46, -30], [2, -24], [2, 36], [46, 30]]); }), L("mid", (p) => { for (let i = 0; i < 4; i++) { rect(p, -38, -16 + i * 11, 28, 3); rect(p, 10, -16 + i * 11, 28, 3); } }), L("deep", (p) => poly(p, [[-50, 30], [-2, 38], [2, 38], [50, 30], [50, 40], [2, 46], [-2, 46], [-50, 40]]))] },
    bulb: { g: "objects", d: "light bulb with rays", f: () => [L("accent", (p) => { circ(p, 0, -8, 26); poly(p, [[-12, 12], [12, 12], [10, 26], [-10, 26]]); }), L("deep", (p) => { rect(p, -10, 26, 20, 6); rect(p, -8, 34, 16, 6); }), L("paper", (p) => { for (let i = 0; i < 7; i++) { const a = -Math.PI + (i * Math.PI) / 6; poly(p, [[Math.cos(a - 0.05) * 34, -8 + Math.sin(a - 0.05) * 34], [Math.cos(a + 0.05) * 34, -8 + Math.sin(a + 0.05) * 34], [Math.cos(a + 0.04) * 46, -8 + Math.sin(a + 0.04) * 46], [Math.cos(a - 0.04) * 46, -8 + Math.sin(a - 0.04) * 46]]); } })] },
    weight: { g: "objects", d: "kettlebell weight", f: () => [L("deep", (p) => { circ(p, 0, 12, 34); p.moveTo(-22, -10); p.bezierCurveTo(-26, -50, 26, -50, 22, -10); p.lineTo(12, -12); p.bezierCurveTo(14, -34, -14, -34, -12, -12); p.closePath(); }), L("paper", (p) => rr(p, -16, 6, 32, 14, 4))] },
    key: { g: "objects", d: "old key", f: () => [L("accent", (p) => { ring(p, -26, 0, 10, 20); rect(p, -8, -5, 54, 10); rect(p, 30, 5, 6, 12); rect(p, 40, 5, 6, 16); }, "evenodd")] },
    camera: { g: "objects", d: "box camera (film, no phone)", f: () => [L("deep", (p) => { rr(p, -44, -24, 88, 58, 8); rect(p, -30, -34, 22, 12); }), L("paper", (p) => ring(p, 4, 6, 12, 22), "evenodd"), L("accent", (p) => rect(p, 28, -18, 10, 7))] },
    // ---------- symbols ----------
    arrow: { g: "symbols", d: "bold right arrow", f: () => [L("accent", (p) => poly(p, [[-46, -12], [10, -12], [10, -30], [48, 0], [10, 30], [10, 12], [-46, 12]]))] },
    burst: { g: "symbols", d: "16-point starburst", f: () => [L("accent", (p) => star(p, 0, 0, 50, 36, 16))] },
    heart: { g: "symbols", d: "heart", f: () => [L("accent", (p) => { p.moveTo(0, 42); p.bezierCurveTo(-60, 0, -36, -50, 0, -20); p.bezierCurveTo(36, -50, 60, 0, 0, 42); p.closePath(); })] },
    check: { g: "symbols", d: "check mark", f: () => [L("mid", (p) => poly(p, [[-44, 2], [-28, -14], [-12, 4], [30, -40], [46, -24], [-12, 34]]))] },
    cross: { g: "symbols", d: "cross mark", f: () => [L("mid", (p) => { poly(p, [[-40, -28], [-28, -40], [40, 28], [28, 40]]); poly(p, [[28, -40], [40, -28], [-28, 40], [-40, 28]]); })] },
    quote: { g: "symbols", d: "pair of heavy quote marks", f: () => [L("accent", (p) => { for (const x of [-26, 18]) { circ(p, x, -10, 18); poly(p, [[x - 4, -4], [x + 18, -6], [x + 2, 36], [x - 12, 34]]); } })] },
    // ---------- stamps (the kit prints their `text` in the knocked-out middle) ----------
    "stamp-round": { g: "stamps", d: "round rubber stamp ring (text inside)", f: () => [L("mid", (p) => { ring(p, 0, 0, 40, 48); ring(p, 0, 0, 33, 36); }, "evenodd")] },
    "stamp-rect": { g: "stamps", d: "rectangular stamp frame (text inside)", f: () => [L("mid", (p) => { p.rect(-50, -22, 100, 44); p.rect(-44, -16, 88, 32); }, "evenodd")] },
    seal: { g: "stamps", d: "scalloped seal badge (text inside)", f: () => [L("accent", (p) => star(p, 0, 0, 50, 44, 24))] },
    // ---------- textures (fills for a region; the kit clips them to a shape) ----------
    "tex-halftone": { g: "textures", d: "coarse halftone dot field (graphic, not grain)", tex: "halftone", f: () => [] },
    "tex-stripes": { g: "textures", d: "diagonal print stripes", f: () => [L("mid", (p) => { for (let x = -150; x < 50; x += 14) poly(p, [[x, 50], [x + 7, 50], [x + 107, -50], [x + 100, -50]]); })] },
    "tex-bands": { g: "textures", d: "stepped bands (the gradient substitute)", f: () => [L("mid", (p) => { [[-50, 40], [-6, 12], [10, 8], [22, 5], [31, 3], [38, 2]].forEach(([y, h]) => rect(p, -50, y, 100, h)); })] },
    // ---------- marks (print furniture on the sheet margin) ----------
    "reg-target": { g: "marks", d: "registration target (crosshair + ring)", f: () => [L("deep", (p) => { ring(p, 0, 0, 22, 26); rect(p, -48, -1.5, 96, 3); rect(p, -1.5, -48, 3, 96); circ(p, 0, 0, 8); }, "nonzero")] },
    "trim-corner": { g: "marks", d: "trim (crop) mark corner", f: () => [L("deep", (p) => { rect(p, -50, -1, 36, 2); rect(p, -1, -50, 2, 36); })] },
    "colour-bar": { g: "marks", d: "ink test strip: one patch per ink", f: () => [] },
    border: { g: "marks", d: "double rule border", f: () => [L("deep", (p) => { p.rect(-50, -50, 100, 100); p.rect(-48, -48, 96, 96); p.rect(-46, -46, 92, 92); p.rect(-45, -45, 90, 90); }, "evenodd")] },
  };
  const PARTS = {};
  for (const [n, d] of Object.entries(DEF)) PARTS[n] = { g: d.g, d: d.d, tex: d.tex, get layers() { return d._l || (d._l = d.f()); } };   // Path2D built on first use (node can read names)
  const ART = Object.keys(DEF).filter((n) => !["stamps", "textures", "marks"].includes(DEF[n].g));   // pieces that can be a shot's `art`
  const STAMPS = Object.keys(DEF).filter((n) => DEF[n].g === "stamps");
  Object.assign(K, { PARTS, ART, STAMPS, P2, poly, circ, ring, star });
})(window.SP = window.SP || {});
// genhaha:5a664efb1cf8
