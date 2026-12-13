// packs/thai-house-night.js — theme pack "thai-house-night" for twist-story: ordinary Thai homes at night (and by day). PURE DATA + drawing fns, no engine code (same contract as story-2d packs, docs/39 §"เพิ่มธีม").
//   sets[name]  = { ref:[cx0,cy0], layers:[{ id, f, x0, x1, svg:()=>"…", front? }] }  f = parallax (0 pinned … 1 moves with the world … >1 foreground); front layers are drawn OVER the actors (a blanket, a low wall)
//   props[name](opts) → svg centred on the ground contact (0,0; up = −y) · held[name]() → svg hanging from the hand (grip 0,0, extends +y) · cast[name] = puppet def (ts-rig.js)
// Flat colours (NO outlines, NO filters). The sets are painted in NEUTRAL lit colours: the shot's `mood` (night-cold / horror-dim / evening / day-warm) darkens and tints them, lights (cone/slab/spot/glow/crack) lift the dark.
//   sets: living · cctv · gate / gate-day · alley · corridor · ward · bedroom · door · fence
(function () {
  const X0 = -300, X1 = 2700, GY = 1250;
  const f1 = (n) => Math.round(n * 10) / 10;
  const rngf = (seed) => { let a = (seed >>> 0) || 1; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
  const shade = (hex, k) => { const n = parseInt(hex.slice(1), 16), c = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => Math.max(0, Math.min(255, Math.round(k < 0 ? v * (1 + k) : v + (255 - v) * k)))); return "#" + c.map((v) => v.toString(16).padStart(2, "0")).join(""); };
  const rect = (x, y, w, h, fill, o = {}) => `<rect x="${f1(x)}" y="${f1(y)}" width="${f1(w)}" height="${f1(h)}" ${o.r ? `rx="${o.r}"` : ""} fill="${fill}" ${o.op ? `opacity="${o.op}"` : ""}/>`;
  const circ = (x, y, r, fill, o = {}) => `<circle cx="${f1(x)}" cy="${f1(y)}" r="${r}" fill="${fill}" ${o.op ? `opacity="${o.op}"` : ""}/>`;
  const poly = (pts, fill, o = {}) => `<path d="M${pts.map((p) => p.join(" ")).join(" L")}Z" fill="${fill}" ${o.op ? `opacity="${o.op}"` : ""}/>`;
  const line = (x1, y1, x2, y2, c, w = 4) => `<path d="M${f1(x1)} ${f1(y1)} L${f1(x2)} ${f1(y2)}" stroke="${c}" stroke-width="${w}" stroke-linecap="round"/>`;
  const bands = (cols, y0, y1, x0 = X0, x1 = X1) => cols.map((c, i) => rect(x0, y0 + ((y1 - y0) * i) / cols.length, x1 - x0, (y1 - y0) / cols.length + 1, c)).join("");
  const stars = (n, seed, yMax = 700, c = "#fff") => { const r = rngf(seed); let s = ""; for (let i = 0; i < n; i++) s += circ(X0 + r() * (X1 - X0), 40 + r() * yMax, 1.5 + r() * 2.5, c, { op: 0.35 + r() * 0.5 }); return s; };
  const FONT = `font-family="Kanit, sans-serif"`;
  const text = (s, x, y, size, fill, w = 700) => `<text x="${x}" y="${y}" ${FONT} font-weight="${w}" font-size="${size}" fill="${fill}" text-anchor="middle">${s}</text>`;
  const frame = (x, y, w, h, kind = 0) => {                       // a framed family photo: tiny heads and shoulders inside a cream mat
    const fig = (cx, base, k, c) => circ(cx, base - 26 * k, 11 * k, "#e8bf9c") + `<path d="M${cx - 20 * k} ${base} Q${cx} ${base - 34 * k} ${cx + 20 * k} ${base}Z" fill="${c}"/>`;
    let inner = rect(x + 12, y + 12, w - 24, h - 24, "#d8cba9");
    if (kind === 0) inner += fig(x + w * 0.32, y + h - 14, 1.15, "#4a6a8a") + fig(x + w * 0.62, y + h - 14, 1.15, "#a05a6a") + fig(x + w * 0.47, y + h - 14, 0.8, "#6a9a6a");
    else if (kind === 1) inner += fig(x + w * 0.5, y + h - 14, 1.3, "#7a6a50");
    else inner += fig(x + w * 0.38, y + h - 14, 1.1, "#4a6a8a") + fig(x + w * 0.64, y + h - 14, 1.1, "#c08a4a");
    return rect(x, y, w, h, "#6b4a30", { r: 6 }) + inner;
  };

  const SETS = {};
  // ================================================================= living: the family living room (wood floor, photos on the wall, window with curtains)
  SETS.living = { ref: [900, 960], layers: [
    { id: "wall", f: 0.2, x0: X0, x1: X1, svg: () => {
      let s = rect(X0, 0, X1 - X0, 1180, "#e6d5b8"); for (let x = X0; x < X1; x += 180) s += rect(x, 0, 90, 1180, "#e1cfb0");
      s += rect(X0, 0, X1 - X0, 70, "#cdbb98") + rect(X0, 1090, X1 - X0, 100, "#f3ead8") + rect(X0, 1090, X1 - X0, 8, "#d7c9ab");
      // window with curtains
      s += rect(540, 300, 340, 520, "#8a5a3c", { r: 8 }) + rect(560, 320, 300, 480, "#7f9fc8") + rect(700 - 5, 320, 10, 480, "#8a5a3c") + rect(560, 560 - 5, 300, 10, "#8a5a3c") + circ(780, 440, 34, "#f4ecc8", { op: 0.9 });
      s += `<path d="M500 280 H600 Q590 540 612 840 H500Z" fill="#8a3a4a"/><path d="M820 280 H920 V840 H808 Q830 540 820 280Z" fill="#8a3a4a"/>` + rect(480, 270, 460, 20, "#5a3a2a", { r: 8 });
      // framed photos + wall clock
      s += frame(1120, 330, 200, 250, 0) + frame(1360, 380, 150, 190, 1) + frame(1560, 340, 180, 150, 2) + frame(1360, 640, 220, 160, 2);
      s += circ(1850, 380, 70, "#f4efe2") + circ(1850, 380, 62, "#fffdf6") + line(1850, 380, 1850, 336, "#2a2a34", 6) + line(1850, 380, 1880, 398, "#2a2a34", 5) + circ(1850, 380, 6, "#2a2a34");
      s += rect(2150, 220, 280, 880, "#7a5236", { r: 6 }) + rect(2170, 240, 240, 840, "#8a5a3c") + circ(2380, 700, 14, "#e8c860");   // door to the hall
      return s; } },
    { id: "floor", f: 1, x0: X0, x1: X1, svg: () => {
      let s = rect(X0, 1180, X1 - X0, 740, "#b9805a") + rect(X0, 1180, X1 - X0, 16, "#8c5a3a");
      for (let y = 1250; y < 1920; y += 86) s += rect(X0, y, X1 - X0, 5, "#a06a46"); for (let k = 0, y = 1180; y < 1920; y += 86, k++) for (let x = X0 + (k % 2) * 160; x < X1; x += 320) s += rect(x, y, 5, 86, "#a06a46");
      s += rect(480, 1400, 820, 300, "#7a3a3a", { r: 24 }) + rect(510, 1430, 760, 240, "#9a4a4a", { r: 16 }) + rect(560, 1470, 660, 160, "#7a3a3a", { r: 12 });
      return s; } },
  ] };

  // ================================================================= cctv: the same living room from a high corner camera (perspective floor, small figures; greened by the cctv overlay)
  SETS.cctv = { ref: [900, 960], layers: [
    { id: "room", f: 0.15, x0: X0, x1: X1, svg: () => {
      let s = rect(X0, -200, X1 - X0, 2400, "#241f1d");
      s += poly([[100, 0], [1700, 0], [1380, 360], [420, 360]], "#c9bda2") + poly([[100, 0], [420, 360], [420, 900], [100, 1920]], "#cdbd9c") + poly([[1700, 0], [1380, 360], [1380, 900], [1700, 1920]], "#bfae8c");
      s += rect(420, 360, 960, 540, "#e0cfb0") + rect(420, 820, 960, 80, "#f0e6d0") + poly([[420, 900], [1380, 900], [1700, 1920], [100, 1920]], "#a8714c");
      for (let k = 1; k < 9; k++) { const y = 900 + 1020 * (k / 9) ** 1.6; s += line(420 - (320 * (y - 900)) / 1020, y, 1380 + (320 * (y - 900)) / 1020, y, "#8f5c3c", 4); }
      s += frame(500, 430, 150, 190, 0) + frame(690, 460, 110, 140, 1) + frame(1010, 440, 130, 170, 2) + circ(1250, 520, 52, "#f4efe2") + line(1250, 520, 1250, 484, "#2a2a34", 5) + line(1250, 520, 1274, 534, "#2a2a34", 4);
      return s; } },
  ] };

  // ================================================================= gate: the house seen from the street (night-leaning sky; `gate-day` swaps the sky)
  const gate = (day) => ({ ref: [900, 960], layers: [
    { id: "sky", f: 0, x0: X0, x1: X1, svg: () => day
      ? bands(["#79c4f0", "#9ad3f5", "#b9e2f8", "#d6f0fb", "#fff2d4"], 0, 1160) + circ(1300, 300, 120, "#fff1b0") + circ(1300, 300, 84, "#ffe26a") + `<g fill="#fff"><circle cx="300" cy="260" r="46"/><circle cx="352" cy="246" r="58"/><circle cx="412" cy="264" r="44"/><rect x="254" y="264" width="204" height="44" rx="22"/></g>`
      : bands(["#27355f", "#2f406f", "#3a4c7e", "#475b8c", "#5a6c98"], 0, 1160) + stars(46, 7, 620) + circ(1280, 300, 96, "#f6f0d0", { op: 0.16 }) + circ(1280, 300, 66, "#f6f0d0") },
    { id: "far", f: 0.25, x0: X0, x1: X1, svg: () => { const r = rngf(13); let s = ""; for (let x = X0; x < X1; x += 130 + r() * 110) { const h = 200 + r() * 240, w = 120 + r() * 100; s += rect(x, 1130 - h, w, h, day ? "#a9c4d8" : "#1f2a4a"); if (!day && r() < 0.35) s += rect(x + 30, 1130 - h + 40, 22, 30, "#ffe39a"); } for (let x = X0 + 60; x < X1; x += 360 + r() * 200) s += circ(x, 1010, 90 + r() * 40, day ? "#6fb86a" : "#17223e") + rect(x - 10, 1010, 20, 130, day ? "#6a4a3a" : "#17223e"); return s; } },
    { id: "house", f: 0.55, x0: X0, x1: X1, svg: () => {
      let s = rect(380, 470, 820, 700, day ? "#e8dcc2" : "#d3c9b4") + poly([[330, 480], [1250, 480], [1130, 330], [450, 330]], "#8a4a44") + rect(330, 470, 920, 24, "#6a3a36");
      for (let x = 470; x < 1130; x += 60) s += line(x, 335, x - 10 + (x - 790) * 0.05, 478, "#7a403a", 4);
      s += rect(450, 560, 190, 210, "#6a4a3a", { r: 6 }) + rect(466, 576, 158, 178, day ? "#bfe0f4" : "#ffe39a") + rect(541, 576, 8, 178, "#6a4a3a") + rect(466, 660, 158, 8, "#6a4a3a");   // lit window (upstairs-left)
      s += rect(940, 560, 190, 210, "#6a4a3a", { r: 6 }) + rect(956, 576, 158, 178, day ? "#bfe0f4" : "#3b465f") + rect(1031, 576, 8, 178, "#6a4a3a");
      s += rect(420, 800, 760, 24, "#c8bfaa") + rect(420, 790, 760, 8, "#6a4a3a") + Array.from({ length: 19 }, (_, k) => rect(424 + k * 40, 800, 8, 52, "#6a4a3a")).join("");   // balcony
      s += rect(450, 900, 150, 260, "#6a4a3a", { r: 6 }) + rect(466, 916, 118, 244, "#7f5a42") + circ(572, 1040, 8, "#e8c860");                                 // door
      s += rect(780, 930, 340, 200, "#6a4a3a", { r: 6 }) + rect(796, 946, 308, 168, day ? "#bfe0f4" : "#2f3a52") + rect(945, 946, 10, 168, "#6a4a3a");
      s += rect(380, 1140, 820, 30, "#bdb4a0");
      return s; } },
    { id: "ground", f: 1, x0: X0, x1: X1, svg: () => {
      let s = rect(X0, 1160, X1 - X0, 100, day ? "#c9c4b8" : "#9aa0ad") + rect(X0, 1250, X1 - X0, 700, day ? "#7a7f8c" : "#4a4f5e") + rect(X0, 1244, X1 - X0, 14, day ? "#a7a296" : "#7a808d");
      for (let x = X0; x < X1; x += 260) s += rect(x, 1490, 140, 14, day ? "#e8e4d4" : "#8a90a0");
      s += rect(X0, 1080, X1 - X0, 100, "#c9c2b2") + rect(X0, 1070, X1 - X0, 14, "#e0d9c8");                                                                          // low wall
      for (let x = 380; x < 1220; x += 42) s += rect(x, 800, 8, 270, "#2a2d38") + poly([[x - 6, 800], [x + 4, 770], [x + 14, 800]], "#2a2d38");
      s += rect(380, 800, 840, 10, "#2a2d38") + rect(380, 1030, 840, 10, "#2a2d38");
      return s; } },
  ] });
  SETS.gate = gate(false); SETS["gate-day"] = gate(true);

  // ================================================================= alley: a narrow soi of shuttered shop-houses with power lines (put a lamppost prop in)
  SETS.alley = { ref: [900, 960], layers: [
    { id: "sky", f: 0, x0: X0, x1: X1, svg: () => bands(["#1e2850", "#26325e", "#2f3c6a", "#3a4876"], 0, 1160) + stars(30, 21, 500) },
    { id: "far", f: 0.3, x0: X0, x1: X1, svg: () => { const r = rngf(31); let s = ""; for (let x = X0; x < X1; x += 150 + r() * 60) { const h = 360 + r() * 300; s += rect(x, 1140 - h, 140, h, "#1b2442"); for (let k = 0; k < 4; k++) if (r() < 0.5) s += rect(x + 24 + (k % 2) * 60, 1140 - h + 50 + Math.floor(k / 2) * 90, 36, 46, r() < 0.3 ? "#ffe39a" : "#2b3658"); } return s; } },
    { id: "mid", f: 0.6, x0: X0, x1: X1, svg: () => { const r = rngf(41), cols = ["#cfc5ae", "#b8c3b0", "#d4bfa6", "#bdb8c9"]; let s = "", i = 0; for (let x = X0; x < X1; ) { const w = 300 + r() * 80, c = cols[i++ % 4], h = 640 + r() * 120; s += rect(x, 1160 - h, w, h, c) + rect(x, 1160 - h, w, 26, shade(c, -0.25)); s += rect(x + 40, 1160 - 330, w - 80, 330, "#8c929e"); for (let y = 1160 - 320; y < 1150; y += 22) s += rect(x + 40, y, w - 80, 4, "#6f7584"); s += rect(x + 30, 1160 - 330, w - 60, 16, "#5a606e") + rect(x + 40, 1160 - h + 70, w - 80, 90, shade(c, -0.12)) + rect(x + 70, 1160 - h + 220, 70, 90, "#2f3a52"); x += w + 30; } for (let y of [330, 380]) s += `<path d="M${X0} ${y} Q${(X0 + X1) / 2} ${y + 90} ${X1} ${y}" fill="none" stroke="#10131f" stroke-width="5"/>`; return s; } },
    { id: "ground", f: 1, x0: X0, x1: X1, svg: () => rect(X0, 1160, X1 - X0, 100, "#8e93a2") + rect(X0, 1250, X1 - X0, 700, "#3e4150") + rect(X0, 1246, X1 - X0, 14, "#6e7484") + Array.from({ length: 12 }, (_, k) => rect(X0 + 100 + k * 270, 1500, 150, 12, "#7c8292")).join("") + circ(1100, 1620, 70, "#32343f") },
  ] };

  // ================================================================= corridor (upstairs at home) + ward (a pale hospital corridor): one factory, two palettes
  const corridor = (P) => ({ ref: [900, 960], layers: [
    { id: "wall", f: 0.2, x0: X0, x1: X1, svg: () => {
      let s = rect(X0, 0, X1 - X0, 1200, P.wall) + rect(X0, 0, X1 - X0, 100, P.ceil) + rect(X0, 780, X1 - X0, 420, P.wain) + rect(X0, 770, X1 - X0, 14, P.rail);
      for (let x = 60; x < X1; x += 470) { s += rect(x, 240, 230, 900, P.doorFrame, { r: 6 }) + rect(x + 16, 256, 198, 884, P.door); if (P.window) s += rect(x + 60, 300, 110, 150, P.glass); else s += rect(x + 40, 330, 150, 260, shade(P.door, -0.08), { r: 8 }) + rect(x + 40, 640, 150, 360, shade(P.door, -0.08), { r: 8 }); s += circ(x + 190, 760, 11, "#d8c070"); }
      for (let x = 290; x < X1; x += 470) s += rect(x, 180, 160, 12, "#fff", { op: 0.9 });
      return s; } },
    { id: "floor", f: 1, x0: X0, x1: X1, svg: () => { let s = rect(X0, 1200, X1 - X0, 720, P.floor) + rect(X0, 1200, X1 - X0, 16, P.base); for (let y = 1290; y < 1920; y += 96) s += rect(X0, y, X1 - X0, 4, P.seam); for (let x = X0; x < X1; x += 240) s += rect(x, 1200, 4, 720, P.seam); return s; } },
  ] });
  SETS.corridor = corridor({ wall: "#d8c7a8", ceil: "#bfae8c", wain: "#8a6a4a", rail: "#5a4030", doorFrame: "#5a3a2a", door: "#8a5a3c", floor: "#a8714c", base: "#7a4a2c", seam: "#936038" });
  SETS.ward = corridor({ wall: "#cfe3d6", ceil: "#e8f0ec", wain: "#a8c8b6", rail: "#f4f8f6", doorFrame: "#e8eee9", door: "#d4dcd8", window: true, glass: "#9ec0d6", floor: "#e6e9e4", base: "#b8c4be", seam: "#cdd3ce" });

  // ================================================================= bedroom (a bed with a FRONT blanket layer so a sitting character looks tucked in)
  SETS.bedroom = { ref: [900, 960], layers: [
    { id: "wall", f: 0.2, x0: X0, x1: X1, svg: () => {
      let s = rect(X0, 0, X1 - X0, 1180, "#dcc9d0"); for (let x = X0; x < X1; x += 200) s += rect(x, 0, 100, 1180, "#d6c2ca");
      s += rect(X0, 1090, X1 - X0, 100, "#f2e8ec") + rect(X0, 0, X1 - X0, 60, "#c3b0b8");
      s += rect(1380, 300, 360, 500, "#8a5a3c", { r: 8 }) + rect(1400, 320, 320, 460, "#7f9fc8") + circ(1620, 440, 40, "#f4ecc8") + rect(1556, 320, 10, 460, "#8a5a3c") + rect(1400, 546, 320, 10, "#8a5a3c");
      s += `<path d="M1340 280 H1440 Q1430 520 1450 820 H1340Z" fill="#7a5a8a"/><path d="M1680 280 H1780 V820 H1668 Q1690 520 1680 280Z" fill="#7a5a8a"/>`;
      s += frame(300, 380, 170, 210, 1) + frame(520, 420, 130, 160, 0);
      return s; } },
    { id: "bed", f: 1, x0: X0, x1: X1, svg: () => {
      let s = rect(X0, 1180, X1 - X0, 740, "#b9805a") + rect(X0, 1180, X1 - X0, 16, "#8c5a3a"); for (let y = 1260; y < 1920; y += 86) s += rect(X0, y, X1 - X0, 5, "#a06a46");
      s += rect(600, 720, 700, 520, "#7a5236", { r: 14 }) + rect(640, 760, 620, 120, "#8a6244", { r: 10 }) + rect(600, 1100, 700, 150, "#6a4426");                    // headboard + base
      s += rect(670, 980, 560, 130, "#ece4f0", { r: 26 }) + rect(700, 930, 200, 90, "#f6f0fa", { r: 30 }) + rect(1000, 930, 200, 90, "#f6f0fa", { r: 30 });           // mattress + pillows
      return s; } },
    { id: "blanket", f: 1, front: true, x0: X0, x1: X1, svg: () => `<path d="M610 1250 L630 1090 Q660 1050 740 1060 Q820 1040 900 1062 Q980 1040 1060 1060 Q1160 1048 1210 1090 L1250 1250Z" fill="#7a68b0"/><path d="M630 1130 Q760 1160 900 1134 Q1060 1160 1226 1128 L1234 1160 Q1060 1190 900 1166 Q760 1192 626 1160Z" fill="#9a88d0"/>` + rect(590, 1236, 680, 14, "#5a4a8a") },
  ] };

  // ================================================================= door: a closed wooden front door in a wall (a note / plaque goes on it as a card)
  SETS.door = { ref: [900, 960], layers: [
    { id: "wall", f: 0.2, x0: X0, x1: X1, svg: () => rect(X0, 0, X1 - X0, 1200, "#cdbd9c") + Array.from({ length: 60 }, (_, k) => rect(X0 + k * 60, 0, 4, 1200, "#c3b290")).join("") + rect(X0, 1130, X1 - X0, 70, "#e8dcc2") },
    { id: "door", f: 0.6, x0: X0, x1: X1, svg: () => rect(740, 240, 360, 930, "#4a3020", { r: 8 }) + rect(764, 264, 312, 906, "#8a5a3c") + rect(790, 300, 260, 340, "#7a4a2c", { r: 6 }) + rect(790, 690, 260, 400, "#7a4a2c", { r: 6 }) + circ(1030, 760, 16, "#e8c860") + rect(700, 1160, 440, 20, "#a89a7c") },
    { id: "floor", f: 1, x0: X0, x1: X1, svg: () => rect(X0, 1200, X1 - X0, 720, "#9a9690") + rect(X0, 1200, X1 - X0, 14, "#7a766f") + rect(640, 1300, 520, 200, "#5a7a4a", { r: 16 }) },
  ] };

  // ================================================================= fence: a picket fence with a temple roof far away, grass path (day)
  SETS.fence = { ref: [900, 960], layers: [
    { id: "sky", f: 0, x0: X0, x1: X1, svg: () => bands(["#79c4f0", "#9ad3f5", "#b9e2f8", "#d6f0fb"], 0, 1160) + `<g fill="#fff"><circle cx="500" cy="300" r="46"/><circle cx="552" cy="286" r="58"/><circle cx="612" cy="304" r="44"/><rect x="454" y="304" width="204" height="44" rx="22"/></g>` },
    { id: "far", f: 0.3, x0: X0, x1: X1, svg: () => poly([[1500, 1000], [1560, 800], [1700, 700], [1840, 800], [1900, 1000]], "#d8a850") + poly([[1560, 800], [1700, 640], [1840, 800]], "#c87a38") + rect(1693, 560, 14, 100, "#d8a850") + rect(1380, 1000, 700, 160, "#6fb86a") },
    { id: "ground", f: 1, x0: X0, x1: X1, svg: () => { let s = rect(X0, 1130, X1 - X0, 800, "#78bb5c") + rect(X0, 1130, X1 - X0, 14, "#5da048") + poly([[820, 1160], [980, 1160], [1220, 1920], [560, 1920]], "#d9c697"); for (let x = X0; x < X1; x += 70) s += rect(x, 760, 54, 400, "#c58a58") + poly([[x, 760], [x + 27, 726], [x + 54, 760]], "#c58a58"); s += rect(X0, 860, X1 - X0, 24, "#a8703c") + rect(X0, 1030, X1 - X0, 24, "#a8703c"); return s; } },
  ] };

  // ================================================================= props (origin = ground contact, bottom-centre)
  const PROPS = {}, HELD = {};
  PROPS.sofa = (o = {}) => { const c = o.color ?? "#8a4a4a"; return rect(-190, -170, 380, 120, c, { r: 30 }) + rect(-210, -120, 70, 110, shade(c, -0.15), { r: 26 }) + rect(140, -120, 70, 110, shade(c, -0.15), { r: 26 }) + rect(-140, -100, 280, 70, shade(c, 0.12), { r: 20 }) + rect(-170, -10, 18, 14, "#3a2a20") + rect(152, -10, 18, 14, "#3a2a20"); };
  PROPS.tv = (o = {}) => rect(-150, -60, 300, 60, "#7a5236", { r: 8 }) + rect(-130, -250, 260, 190, "#1c1c22", { r: 14 }) + `<g class="scr1">${rect(-116, -236, 232, 162, o.c1 ?? "#1a1d26", { r: 6 })}</g><g class="scr2" opacity="0">${rect(-116, -236, 232, 162, o.c2 ?? "#6a8aa8", { r: 6 })}</g>`;
  PROPS.lamppost = (o = {}) => rect(-9, -560, 18, 560, "#2a2d38") + rect(-26, -30, 52, 30, "#3a3d4a", { r: 6 }) + `<path d="M0 -560 Q0 -610 50 -610 H120" fill="none" stroke="#2a2d38" stroke-width="14" stroke-linecap="round"/>` + poly([[70, -606], [170, -606], [150, -632], [90, -632]], "#3a3d4a") + `<ellipse class="bulb" cx="120" cy="-598" rx="40" ry="10" fill="${o.on === false ? "#7a7a6a" : "#fff3c0"}"/>`;
  PROPS.pillar = (o = {}) => rect(-72, -430, 144, 430, "#cfc8ba") + rect(-86, -450, 172, 28, "#e0d9c8", { r: 6 }) + rect(-86, -20, 172, 20, "#b8b09e") + (o.num != null ? rect(-56, -330, 112, 76, "#1d4f9c", { r: 10 }) + rect(-50, -324, 100, 64, "none", {}) + `<rect x="-50" y="-324" width="100" height="64" rx="7" fill="none" stroke="#f4f4f0" stroke-width="4"/>` + text(o.num, 0, -272, 44, "#f8f8f2", 800) : "");
  PROPS.door = (o = {}) => { const op = !!o.open; return rect(-100, -340, 200, 340, "#4a3020", { r: 6 }) + (op ? rect(-84, -324, 168, 324, "#150f0c") + poly([[-84, -324], [-30, -300], [-30, -10], [-84, 0]], "#8a5a3c") : rect(-84, -324, 168, 324, "#8a5a3c") + rect(-60, -300, 120, 120, "#7a4a2c", { r: 5 }) + rect(-60, -150, 120, 140, "#7a4a2c", { r: 5 }) + circ(60, -170, 9, "#e8c860")) + (o.note ? `<g transform="translate(0 -230) rotate(-4)">${rect(-34, -40, 68, 80, "#f3edd2")}${[-18, -4, 10, 24].map((y) => rect(-24, y, 48, 4, "#6a6a70")).join("")}</g>` : ""); };
  PROPS.tablelamp = (o = {}) => rect(-80, -150, 160, 150, "#7a5236", { r: 8 }) + rect(-70, -140, 140, 60, "#8a6244", { r: 6 }) + rect(-8, -250, 16, 100, "#c8b890") + poly([[-50, -250], [50, -250], [36, -330], [-36, -330]], o.on === false ? "#bfa070" : "#ffe9b0");
  PROPS.wardrobe = () => rect(-130, -520, 260, 520, "#6a4426", { r: 8 }) + rect(-118, -508, 112, 496, "#7a5236") + rect(6, -508, 112, 496, "#7a5236") + circ(-18, -260, 8, "#e8c860") + circ(18, -260, 8, "#e8c860");
  PROPS.shoes = () => `<path d="M-90 0 Q-90 -34 -60 -36 L-20 -36 Q-8 -22 -8 0Z" fill="#3a3a48"/><path d="M10 0 Q10 -34 40 -36 L80 -36 Q92 -22 92 0Z" fill="#3a3a48"/>`;
  PROPS.parcel = (o = {}) => rect(-80, -100, 160, 100, "#c99a62", { r: 4 }) + rect(-80, -100, 160, 26, "#b8864e") + rect(-14, -100, 28, 100, "#e8dcc0") + (o.label ? rect(20, -64, 44, 32, "#f4f1e8") : "");
  PROPS.camera = (o = {}) => rect(-30, -70, 60, 24, "#c8ccd4", { r: 8 }) + rect(-70, -56, 140, 66, "#e8ecf0", { r: 22 }) + circ(34, -23, 24, "#1c1c22") + circ(34, -23, 10, "#2f4a66") + `<g class="led"><circle cx="-44" cy="-36" r="7" fill="#e23b3b"/></g>`;
  PROPS.plant = () => rect(-50, -90, 100, 90, "#a8603c", { r: 10 }) + `<path d="M0 -90 Q-70 -170 -40 -250 Q-10 -190 0 -90Z M0 -90 Q60 -190 90 -240 Q70 -150 0 -90Z M0 -90 Q-20 -200 10 -290 Q30 -190 0 -90Z" fill="#4a8a50"/>`;
  PROPS.chair = () => rect(-60, -210, 120, 24, "#8a5a3c", { r: 8 }) + rect(-60, -420, 18, 230, "#7a4a2c") + rect(42, -420, 18, 230, "#7a4a2c") + rect(-60, -420, 120, 18, "#7a4a2c") + rect(-52, -186, 14, 186, "#7a4a2c") + rect(38, -186, 14, 186, "#7a4a2c");
  PROPS.bench = () => rect(-170, -150, 340, 26, "#6a7a82", { r: 8 }) + rect(-150, -124, 16, 124, "#4a565c") + rect(134, -124, 16, 124, "#4a565c") + rect(-170, -260, 340, 22, "#6a7a82", { r: 8 });
  PROPS.mailbox = () => rect(-8, -170, 16, 170, "#4a4a56") + rect(-60, -260, 120, 100, "#c0392b", { r: 14 }) + rect(-44, -226, 88, 10, "#7a1e14");

  HELD.phone = (o = {}) => rect(-22, -6, 44, 76, "#14151c", { r: 9 }) + `<g class="scr">${rect(-17, 0, 34, 62, o.screen ?? "#9fd0ff", { r: 5 })}</g>`;
  HELD.torch = () => rect(-9, -8, 18, 70, "#3a3a46", { r: 6 }) + rect(-16, 52, 32, 26, "#c8ccd4", { r: 6 }) + `<ellipse cx="0" cy="80" rx="15" ry="6" fill="#fff3c0"/>`;
  HELD.envelope = () => rect(-34, -4, 68, 48, "#f3ecd8", { r: 4 }) + `<path d="M-34 -4 L0 24 L34 -4" fill="none" stroke="#cfc4a4" stroke-width="4"/>`;
  HELD.parcel = () => rect(-52, -4, 104, 78, "#c99a62", { r: 4 }) + rect(-8, -4, 16, 78, "#e8dcc0");
  HELD.bag = () => `<path d="M-30 10 L30 10 L40 100 H-40Z" fill="#7a5a3c"/><path d="M-16 10 Q0 -22 16 10" fill="none" stroke="#3a2a20" stroke-width="7" stroke-linecap="round"/>`;
  HELD.cup = () => `<path d="M-26 6 H26 L20 64 Q0 72 -20 64Z" fill="#f3efe4"/><path d="M26 18 q22 0 22 18 q0 18 -24 16" fill="none" stroke="#f3efe4" stroke-width="7"/>`;

  // ================================================================= cast (one rig, many people: palette + hair + accessories)
  const CAST = {
    girl:    { skin: "#f0c3a0", hair: { style: "bob", color: "#1f1a22" }, top: "#d98aa0", bottom: "#4a5070", shoe: "#e8e4dc", acc: ["blush", "hood"] },
    mom:     { skin: "#ecb88f", hair: { style: "bun", color: "#2a1f20" }, top: "#5aa6a0", bottom: "#3a4258", acc: ["lanyard", "blush"], accent: "#3a7fd0" },
    figure:  { skin: "#cdb8aa", hair: { style: "short", color: "#241e1e" }, top: "#3a4048", bottom: "#262a34", shoe: "#1c1c24", back: true },
    grandpa: { skin: "#d9a67c", hair: { style: "elder", color: "#e8e8ea" }, top: "#e8e0d0", bottom: "#6a5a4a", lower: "sarong", acc: ["wrinkle"] },
    rider:   { skin: "#c99068", hair: { style: "short", color: "#1f1a18" }, top: "#3a4a6a", bottom: "#2f3445", shoe: "#222", acc: ["cap", "vest"], accent: "#e8803a" },
    boy:     { skin: "#f0c3a0", hair: { style: "part", color: "#2a2020" }, top: "#6aa86a", bottom: "#4a5070", build: 0.9, acc: ["blush"] },
    aunt:    { skin: "#e8b48a", hair: { style: "long", color: "#2a1a1a" }, top: "#c0a040", bottom: "#4a3a5a", acc: ["blush", "scarf"], accent: "#a0506a" },
    dad:     { skin: "#d9a67c", hair: { style: "part", color: "#1f1a18" }, top: "#7a8aa0", bottom: "#3a3f50", build: 1.1, acc: ["collar"] },
  };

  window.TS_PACKS = window.TS_PACKS || {};
  window.TS_PACKS["thai-house-night"] = { name: "thai-house-night", GY, defs: "", sets: SETS, props: PROPS, held: HELD, cast: CAST };
})();
// genhaha:2af91b8c41e8
