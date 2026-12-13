// st-art.js - the sticker icon library: every picture is drawn by code (flat shapes with an ink outline). No emoji, no photos, no AI pictures, no real brands or logos.
// Each icon is draw(ctx, v, P) in a 360x360 box centred on (0,0); v = seconds since the sticker was pressed down (a few icons move); P = sheet palette + natural colours.
//   STK.ICONS[name] = { group, draw }      STK.ICON_GROUPS = { hands: [...], water: [...], ... }
(function (K) {
  const TAU = Math.PI * 2;
  const NAT = { skin: "#f6b88f", skinD: "#df9568", water: "#4aa8ff", waterL: "#c4e6ff", white: "#ffffff", metal: "#b9c4d0", metalD: "#7d8da0", wood: "#d29a5c", woodD: "#a36d34", green: "#5cb870", greenD: "#3d8f52", yellow: "#ffd23f", red: "#ef5350", cream: "#fff4dc", grey: "#e3e8ee", dark: "#3a4658", pink: "#ff8fa3" };
  function H(c, P) {
    const fin = (fill, lw, stroke) => { if (fill) { c.fillStyle = fill; c.fill(); } if (lw !== 0) { c.strokeStyle = stroke || P.ink; c.lineWidth = lw == null ? 7 : lw; c.lineJoin = "round"; c.lineCap = "round"; c.stroke(); } };
    const pts = (a) => a.forEach((q, i) => (i ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1])));
    return {
      rr: (x, y, w, h, r, fill, lw) => { c.beginPath(); c.roundRect(x, y, w, h, r); fin(fill, lw); },
      ci: (x, y, r, fill, lw) => { c.beginPath(); c.arc(x, y, r, 0, TAU); fin(fill, lw); },
      el: (x, y, rx, ry, fill, lw, rot = 0) => { c.beginPath(); c.ellipse(x, y, rx, ry, rot, 0, TAU); fin(fill, lw); },
      po: (a, fill, lw, open) => { c.beginPath(); pts(a); if (!open) c.closePath(); fin(fill, lw); },
      ln: (a, w, col) => { c.beginPath(); pts(a); c.strokeStyle = col || P.ink; c.lineWidth = w || 7; c.lineCap = "round"; c.lineJoin = "round"; c.stroke(); },
      p: (fn, fill, lw) => { c.beginPath(); fn(c); fin(fill, lw); },
      arc: (x, y, r, a0, a1, w, col) => { c.beginPath(); c.arc(x, y, r, a0, a1); c.strokeStyle = col || P.ink; c.lineWidth = w || 7; c.lineCap = "round"; c.stroke(); },
    };
  }
  const bub = (h, x, y, r) => { h.ci(x, y, r, "rgba(255,255,255,0.7)", Math.max(4, r * 0.14)); h.arc(x, y, r * 0.62, Math.PI * 1.15, Math.PI * 1.5, Math.max(3, r * 0.14), "#ffffff"); };
  const drop = (h, c, x, y, s, fill) => h.p((q) => { q.moveTo(x, y - 30 * s); q.bezierCurveTo(x + 26 * s, y - 2 * s, x + 24 * s, y + 24 * s, x, y + 24 * s); q.bezierCurveTo(x - 24 * s, y + 24 * s, x - 26 * s, y - 2 * s, x, y - 30 * s); q.closePath(); }, fill, 6);
  const sparkle = (h, c, x, y, r, col, P) => { if (r <= 0) return; h.po(Array.from({ length: 8 }, (_, i) => { const a = (i * Math.PI) / 4 - Math.PI / 2, rad = i % 2 ? r * 0.3 : r; return [x + Math.cos(a) * rad, y + Math.sin(a) * rad]; }), col, 5); };
  const steam = (h, c, P, x, y, v) => { for (let i = 0; i < 3; i++) { const o = Math.sin(v * 2.4 + i * 1.7) * 7; h.p((q) => { q.moveTo(x + i * 34 - 34 + o, y); q.bezierCurveTo(x + i * 34 - 54 + o, y - 22, x + i * 34 - 14 + o, y - 40, x + i * 34 - 34 + o, y - 62); }, null, 0); c.strokeStyle = "rgba(120,140,165,0.75)"; c.lineWidth = 9; c.lineCap = "round"; c.stroke(); } };

  // palm + fingers + thumb. o: { cuff, nails }
  function handShape(h, c, P, o = {}) {
    const F = [[-48, -150], [-17, -182], [15, -172], [46, -138]];
    c.save(); c.translate(-64, 28); c.rotate(-0.8); h.rr(-17, -96, 34, 124, 17, P.skin); c.restore();
    F.forEach(([fx, top]) => h.rr(fx - 15, top, 30, 130, 15, P.skin));
    h.rr(-66, -52, 132, 160, 46, P.skin);
    [-31, 0, 30].forEach((lx) => h.ln([[lx, -22], [lx, -50]], 5, P.skinD)); h.ln([[-34, 70], [-4, 56], [28, 70]], 5, P.skinD);
    if (o.nails) F.forEach(([fx, top]) => h.rr(fx - 9, top + 8, 18, 24, 8, "#ffe9dc", 4));
    if (o.cuff) { h.rr(-72, 100, 144, 74, 12, P.a); h.rr(-72, 100, 144, 24, 10, "#ffffff"); }
  }
  const mini = (c, x, y, s, rot, flip, fn) => { c.save(); c.translate(x, y); c.rotate((rot * Math.PI) / 180); c.scale(s * (flip ? -1 : 1), s); fn(); c.restore(); };

  const D = {};
  const def = (group, name, draw) => { D[name] = { group, draw }; };

  // ------------------------------------------------------------------ hands
  def("hands", "hand", (c, v, P) => { const h = H(c, P); mini(c, 0, -6, 0.95, 0, false, () => handShape(h, c, P, { cuff: true })); });
  def("hands", "hand-back", (c, v, P) => { const h = H(c, P); mini(c, 0, -6, 0.95, 0, false, () => { handShape(h, c, P, { nails: true, cuff: true }); [[-40, 6], [-8, 6], [24, 6]].forEach(([x, y]) => h.ci(x, y, 7, P.skinD, 0)); }); });
  def("hands", "hands-rub", (c, v, P) => { const h = H(c, P), o = Math.sin(v * 13) * 14;
    mini(c, -62, 20 + o, 0.78, 22, false, () => handShape(h, c, P, {})); mini(c, 62, 20 - o, 0.78, -22, true, () => handShape(h, c, P, {}));
    [[-20, -30, 26], [22, -48, 20], [0, 6, 30], [-38, 36, 18], [40, 26, 22]].forEach(([x, y, r]) => bub(h, x, y, r)); });
  def("hands", "fingers-between", (c, v, P) => { const h = H(c, P);
    h.rr(-178, -150, 78, 300, 34, P.skin); h.rr(100, -150, 78, 300, 34, P.skin);
    for (let i = 0; i < 4; i++) h.rr(-120, -112 + i * 64 - 17, 156, 34, 17, P.skin);
    for (let i = 0; i < 3; i++) h.rr(-36, -80 + i * 64 - 17, 156, 34, 17, P.skinD);
    for (let i = 0; i < 3; i++) bub(h, -30 + i * 30, -125 + (i % 2) * 238, 17 + (i % 2) * 5); });
  def("hands", "nails", (c, v, P) => { const h = H(c, P);
    [[-108, -50], [-36, -96], [36, -80], [108, -34]].forEach(([x, top]) => { h.rr(x - 33, top, 66, 330, 33, P.skin); h.rr(x - 22, top + 14, 44, 60, 18, "#fff1e6", 5); });
    const s = 0.6 + 0.4 * Math.sin(v * 5); sparkle(h, c, 118, -130, 34 * Math.max(0.2, s), P.yellow, P); sparkle(h, c, -140, -110, 24, P.yellow, P); });
  def("hands", "thumbs-up", (c, v, P) => { const h = H(c, P);
    h.rr(-20, -150, 62, 170, 30, P.skin); h.rr(-120, -20, 220, 180, 42, P.skin); h.rr(-182, -6, 62, 170, 12, P.a);
    [30, 70, 110].forEach((y) => h.ln([[-100, y], [60, y]], 5, P.skinD)); });
  def("hands", "hand-point", (c, v, P) => { const h = H(c, P), k = Math.sin(v * 7) * 6;
    h.rr(-14, -168 + k, 44, 210, 22, P.skin); h.rr(-96, 14, 190, 146, 38, P.skin); c.save(); c.translate(-88, 52); c.rotate(-0.9); h.rr(-16, -64, 32, 90, 16, P.skin); c.restore();
    [58, 100].forEach((y) => h.ln([[-60, y], [66, y]], 5, P.skinD)); h.rr(-6, -160 + k, 28, 34, 12, "#ffe9dc", 4); });
  def("hands", "hand-wave", (c, v, P) => { const h = H(c, P); mini(c, -10, 4, 0.9, Math.sin(v * 6) * 14, false, () => handShape(h, c, P, { cuff: true }));
    h.arc(110, -40, 60, -0.9, 0.9, 8, P.b); h.arc(120, -40, 100, -0.8, 0.8, 8, P.b); });
  // ------------------------------------------------------------------ water & bathroom
  def("water", "faucet", (c, v, P) => { const h = H(c, P);
    h.p((q) => { q.moveTo(-110, 60); q.lineTo(-110, -90); q.quadraticCurveTo(-110, -140, -60, -140); q.lineTo(20, -140); q.quadraticCurveTo(70, -140, 70, -90); q.lineTo(70, -60); }, null, 0); c.strokeStyle = P.ink; c.lineWidth = 68; c.lineCap = "round"; c.lineJoin = "round"; c.stroke(); c.strokeStyle = P.metal; c.lineWidth = 54; c.stroke();
    h.rr(36, -70, 68, 46, 12, P.metalD); h.rr(-150, 40, 80, 40, 10, P.metalD); h.rr(-150, -190, 90, 24, 10, P.a);
    h.rr(52, -24, 36, 190, 18, P.water, 0); c.save(); c.strokeStyle = "rgba(255,255,255,0.75)"; c.lineWidth = 8; c.lineCap = "round"; c.setLineDash([30, 40]); c.lineDashOffset = -v * 380; c.beginPath(); c.moveTo(62, -16); c.lineTo(62, 160); c.stroke(); c.restore();
    for (let i = 0; i < 6; i++) { const ph = (v * 2.2 + i / 6) % 1, dir = i % 2 ? 1 : -1; h.ci(70 + dir * (14 + ph * 70), 158 - Math.sin(ph * Math.PI) * 50, 9 * (1 - ph * 0.5), P.water, 0); } });
  def("water", "soap", (c, v, P) => { const h = H(c, P);
    c.save(); c.rotate(-0.25); h.rr(-130, -50, 260, 150, 42, P.waterL); h.ln([[-90, -14], [20, -14]], 12, "#ffffff"); h.rr(-130, -50, 260, 150, 42, null); c.restore();
    bub(h, 100, -100 - Math.sin(v * 3) * 6, 38); bub(h, 150, -30, 24); bub(h, 60, -150, 22); });
  def("water", "pump-bottle", (c, v, P) => { const h = H(c, P), k = Math.max(0, Math.sin(v * 5)) * 10;
    h.rr(-90, -60, 180, 230, 40, P.waterL); h.rr(-90, 30, 180, 140, 40, P.b, 0); h.rr(-90, -60, 180, 230, 40, null);
    h.rr(-18, -112 + k, 36, 56, 8, P.metal); h.rr(-18, -132 + k, 120, 34, 14, P.metal); h.rr(-34, -62, 68, 20, 6, P.metalD); drop(h, c, 0, 100, 1.4, "#ffffff"); });
  def("water", "towel", (c, v, P) => { const h = H(c, P);
    h.rr(-150, -90, 300, 200, 26, "#ffffff"); c.save(); c.beginPath(); c.roundRect(-150, -90, 300, 200, 26); c.clip(); [-50, 6, 62].forEach((y) => { c.fillStyle = P.b; c.fillRect(-160, y, 320, 28); }); c.restore(); h.rr(-150, -90, 300, 200, 26, null);
    for (let i = -7; i <= 7; i++) h.ln([[i * 20, 110], [i * 20, 140]], 5); });
  def("water", "drop", (c, v, P) => { const h = H(c, P), k = 1 + Math.sin(v * 4) * 0.03; c.save(); c.scale(k, k); h.p((q) => { q.moveTo(0, -170); q.bezierCurveTo(110, -30, 140, 40, 100, 100); q.bezierCurveTo(60, 160, -60, 160, -100, 100); q.bezierCurveTo(-140, 40, -110, -30, 0, -170); q.closePath(); }, P.water, 8); h.arc(-34, 60, 62, Math.PI * 0.55, Math.PI * 0.95, 12, "#ffffff"); c.restore(); });
  def("water", "bubbles", (c, v, P) => { const h = H(c, P); [[-70, 50, 80], [60, -10, 62], [-10, -90, 44], [90, 100, 34], [-110, -70, 26]].forEach(([x, y, r], i) => bub(h, x, y + Math.sin(v * 2 + i) * 6, r)); });
  def("water", "toothbrush", (c, v, P) => { const h = H(c, P); c.save(); c.rotate(-0.6);
    h.rr(-190, -22, 270, 44, 22, P.b); h.rr(60, -34, 120, 68, 16, "#ffffff"); for (let i = 0; i < 6; i++) h.rr(68 + i * 18, -62, 12, 34, 5, P.a, 4); c.restore(); });
  def("water", "toothpaste", (c, v, P) => { const h = H(c, P);
    h.po([[-100, -120], [60, -120], [90, 70], [-130, 70]], P.b); h.rr(-110, 60, 210, 90, 10, "#ffffff"); h.rr(-20, -170, 70, 50, 10, P.metal); h.rr(-90, 90, 150, 14, 6, P.a, 0);
    h.p((q) => { q.moveTo(60, -150); q.quadraticCurveTo(130, -190, 170, -130); q.quadraticCurveTo(190, -80, 140, -90); }, null, 0); c.strokeStyle = P.ink; c.lineWidth = 34; c.lineCap = "round"; c.stroke(); c.strokeStyle = "#e9fff6"; c.lineWidth = 22; c.stroke(); });
  def("water", "sink", (c, v, P) => { const h = H(c, P);
    h.rr(-170, 20, 340, 150, 40, "#ffffff"); h.rr(-130, 40, 260, 50, 24, P.waterL); h.rr(-20, -60, 40, 82, 6, P.metalD); h.p((q) => { q.moveTo(0, -60); q.quadraticCurveTo(0, -130, 60, -130); q.lineTo(100, -130); }, null, 0); c.strokeStyle = P.ink; c.lineWidth = 40; c.lineCap = "round"; c.stroke(); c.strokeStyle = P.metal; c.lineWidth = 26; c.stroke();
    h.rr(-30, -170, 60, 22, 8, P.a); h.rr(86, -150, 28, 28, 8, P.metalD); });
  def("water", "shower", (c, v, P) => { const h = H(c, P);
    h.ln([[-150, 140], [-150, -120], [-60, -150]], 24, P.ink); h.ln([[-150, 140], [-150, -120], [-60, -150]], 12, P.metal);
    h.po([[-70, -160], [90, -120], [70, -60], [-90, -100]], P.metal); for (let i = 0; i < 9; i++) { const ph = (v * 1.6 + i / 9) % 1, x = -40 + (i % 3) * 50 + ph * 20, y = -40 + ph * 200 + Math.floor(i / 3) * 6; drop(h, c, x, y, 0.5, P.water); } });
  // ------------------------------------------------------------------ kitchen & food
  def("kitchen", "pot", (c, v, P) => { const h = H(c, P);
    steam(h, c, P, 0, -80, v); h.rr(-130, -50, 260, 190, 28, P.metal); h.rr(-180, -20, 56, 28, 12, P.metalD); h.rr(124, -20, 56, 28, 12, P.metalD); h.rr(-142, -76, 284, 44, 18, P.metalD); h.rr(-16, -102, 32, 30, 10, P.a); h.ln([[-96, 20], [-96, 100]], 10, "rgba(255,255,255,0.7)"); });
  def("kitchen", "kettle", (c, v, P) => { const h = H(c, P);
    steam(h, c, P, 110, -70, v); h.p((q) => { q.moveTo(80, 0); q.lineTo(160, -60); q.lineTo(180, -40); q.lineTo(100, 50); q.closePath(); }, P.metal, 7);
    h.p((q) => { q.moveTo(-130, -70); q.bezierCurveTo(-170, -140, 40, -170, 20, -70); }, null, 0); c.strokeStyle = P.ink; c.lineWidth = 30; c.lineCap = "round"; c.stroke(); c.strokeStyle = P.a; c.lineWidth = 16; c.stroke();
    h.rr(-150, -70, 240, 210, 70, P.metal); h.rr(-150, 70, 240, 70, 34, P.metalD, 0); h.rr(-150, -70, 240, 210, 70, null); h.rr(-40, -96, 60, 36, 14, P.a); h.ln([[-110, -10], [-110, 60]], 10, "rgba(255,255,255,0.75)"); });
  def("kitchen", "bowl", (c, v, P) => { const h = H(c, P);
    steam(h, c, P, 0, -70, v); h.p((q) => { q.moveTo(-170, -20); q.quadraticCurveTo(-120, 150, 0, 150); q.quadraticCurveTo(120, 150, 170, -20); q.closePath(); }, P.a, 8);
    h.p((q) => { q.moveTo(-160, -40); q.quadraticCurveTo(-60, -110, 0, -60); q.quadraticCurveTo(60, -110, 160, -40); q.lineTo(150, -10); q.lineTo(-150, -10); q.closePath(); }, P.yellow, 7);
    h.ln([[100, -150], [20, -30]], 12, P.woodD); h.ln([[130, -140], [50, -20]], 12, P.wood); });
  def("kitchen", "noodle-block", (c, v, P) => { const h = H(c, P);
    h.rr(-150, -110, 300, 220, 40, P.yellow); for (let i = 0; i < 5; i++) { const y = -70 + i * 38; h.p((q) => { q.moveTo(-120, y); for (let x = -120; x < 120; x += 30) q.quadraticCurveTo(x + 15, y + (x % 60 ? 16 : -16), x + 30, y); }, null, 0); c.strokeStyle = "#e4a900"; c.lineWidth = 8; c.lineCap = "round"; c.stroke(); }
    h.rr(-150, -110, 300, 220, 40, null); });
  def("kitchen", "egg", (c, v, P) => { const h = H(c, P);
    h.p((q) => { q.moveTo(0, -160); q.bezierCurveTo(110, -140, 130, 40, 100, 100); q.bezierCurveTo(70, 160, -70, 160, -100, 100); q.bezierCurveTo(-130, 40, -110, -140, 0, -160); q.closePath(); }, "#fffaf0", 8); h.arc(-50, 40, 70, Math.PI * 0.6, Math.PI * 0.95, 10, "#f0e3cc"); });
  def("kitchen", "mug", (c, v, P) => { const h = H(c, P);
    steam(h, c, P, -10, -60, v); h.p((q) => { q.moveTo(90, -10); q.bezierCurveTo(200, -20, 200, 100, 80, 90); }, null, 0); c.strokeStyle = P.ink; c.lineWidth = 42; c.lineCap = "round"; c.stroke(); c.strokeStyle = P.b; c.lineWidth = 28; c.stroke();
    h.rr(-120, -40, 220, 200, 36, P.b); h.rr(-120, -40, 220, 56, 20, "#ffffff"); });
  def("kitchen", "fork-spoon", (c, v, P) => { const h = H(c, P);
    h.rr(-70, -40, 24, 210, 12, P.metal); h.ln([[-100, -150], [-100, -60]], 12, P.metal); h.ln([[-70, -160], [-70, -60]], 12, P.metal); h.ln([[-40, -150], [-40, -60]], 12, P.metal); h.rr(-100, -80, 90, 46, 20, P.metal);
    h.el(70, -90, 44, 66, P.metal, 7); h.rr(58, -30, 24, 200, 12, P.metal); });
  def("kitchen", "pan", (c, v, P) => { const h = H(c, P);
    h.rr(80, -22, 110, 44, 20, P.woodD); h.ci(-20, 0, 130, P.dark); h.ci(-20, 0, 98, "#566478", 0); h.arc(-20, 0, 70, 3.5, 4.5, 10, "rgba(255,255,255,0.35)"); h.ci(-30, 4, 36, "#ffffff", 5); h.ci(-30, 4, 17, P.yellow, 4); });
  def("kitchen", "flame", (c, v, P) => { const h = H(c, P), k = 1 + Math.sin(v * 9) * 0.04, k2 = 1 + Math.sin(v * 11 + 1) * 0.06;
    c.save(); c.scale(k, k2); h.p((q) => { q.moveTo(0, -180); q.bezierCurveTo(30, -90, 130, -50, 120, 50); q.bezierCurveTo(112, 140, 40, 170, 0, 170); q.bezierCurveTo(-40, 170, -112, 140, -120, 50); q.bezierCurveTo(-128, -20, -50, -50, 0, -180); q.closePath(); }, P.a, 8);
    h.p((q) => { q.moveTo(0, -50); q.bezierCurveTo(20, 0, 70, 20, 66, 80); q.bezierCurveTo(62, 130, 20, 150, 0, 150); q.bezierCurveTo(-20, 150, -62, 130, -66, 80); q.bezierCurveTo(-70, 30, -20, 0, 0, -50); q.closePath(); }, P.yellow, 0); c.restore(); });
  def("kitchen", "apple", (c, v, P) => { const h = H(c, P);
    h.p((q) => { q.moveTo(0, -90); q.bezierCurveTo(60, -140, 150, -90, 140, 10); q.bezierCurveTo(130, 110, 60, 160, 0, 140); q.bezierCurveTo(-60, 160, -130, 110, -140, 10); q.bezierCurveTo(-150, -90, -60, -140, 0, -90); q.closePath(); }, P.red, 8);
    h.ln([[0, -90], [14, -150]], 12, P.woodD); h.p((q) => { q.moveTo(20, -130); q.quadraticCurveTo(80, -190, 120, -140); q.quadraticCurveTo(70, -110, 20, -130); q.closePath(); }, P.green, 6); h.arc(-70, -10, 50, Math.PI * 0.9, Math.PI * 1.35, 12, "rgba(255,255,255,0.55)"); });
  def("kitchen", "cutting-board", (c, v, P) => { const h = H(c, P);
    h.rr(-160, -110, 320, 230, 36, P.wood); h.ci(110, -62, 18, "#ffffff"); h.rr(-110, -40, 150, 80, 40, P.green, 0); h.ci(-80, 0, 26, P.a, 6); h.ci(-30, 0, 26, P.yellow, 6); h.ci(20, 0, 26, P.green, 6); });
  // ------------------------------------------------------------------ office & tools
  def("office", "clipboard", (c, v, P) => { const h = H(c, P);
    h.rr(-120, -150, 240, 310, 26, P.wood); h.rr(-96, -118, 192, 258, 14, "#ffffff"); h.rr(-52, -178, 104, 56, 16, P.metal);
    [-60, -6, 48, 100].forEach((y, i) => { h.ci(-62, y, 11, i < 2 ? P.green : null, 5); h.ln([[-36, y], [64, y]], 7, "#9aa7b6"); }); });
  def("office", "laptop", (c, v, P) => { const h = H(c, P);
    h.rr(-130, -120, 260, 170, 20, P.dark); h.rr(-108, -98, 216, 126, 8, P.waterL); [-60, -30, 0].forEach((y, i) => h.ln([[-80, y], [i === 2 ? 0 : 70, y]], 8, i === 0 ? P.a : "#ffffff")); h.po([[-170, 60], [170, 60], [140, 110], [-140, 110]], P.metal); h.ln([[-40, 86], [40, 86]], 7); });
  def("office", "paper", (c, v, P) => { const h = H(c, P);
    h.po([[-110, -160], [50, -160], [120, -90], [120, 160], [-110, 160]], "#ffffff"); h.po([[50, -160], [50, -90], [120, -90]], "#dfe6ee", 6); [-40, 10, 60, 110].forEach((y, i) => h.ln([[-70, y], [i === 3 ? 20 : 80, y]], 8, "#9aa7b6")); h.ln([[-70, -80], [10, -80]], 12, P.a); });
  def("office", "envelope", (c, v, P) => { const h = H(c, P);
    h.rr(-170, -100, 340, 220, 22, "#ffffff"); h.po([[-170, -90], [0, 30], [170, -90]], P.sky || "#dbe9f7", 7, true); h.ln([[-168, 112], [-30, 10]], 6, "#9aa7b6"); h.ln([[168, 112], [30, 10]], 6, "#9aa7b6"); h.ci(0, 44, 22, P.a, 5); });
  def("office", "calendar", (c, v, P) => { const h = H(c, P);
    h.rr(-140, -120, 280, 270, 30, "#ffffff"); h.p((q) => { q.roundRect(-140, -120, 280, 80, [30, 30, 0, 0]); }, P.a, 7); h.ci(-70, -128, 14, "#ffffff"); h.ci(70, -128, 14, "#ffffff");
    for (let r = 0; r < 3; r++) for (let k = 0; k < 4; k++) h.rr(-104 + k * 62, -14 + r * 54, 40, 34, 8, r === 1 && k === 2 ? P.a : "#e8eef5", r === 1 && k === 2 ? 5 : 0); });
  def("office", "pencil", (c, v, P) => { const h = H(c, P); c.save(); c.rotate(-0.75);
    h.rr(-170, -30, 250, 60, 8, P.yellow); h.rr(-190, -30, 36, 60, 10, P.pink); h.rr(-160, -30, 12, 60, 0, P.metal, 4); h.po([[80, -30], [150, 0], [80, 30]], P.wood); h.po([[128, -10], [150, 0], [128, 10]], P.dark, 3); c.restore(); });
  def("office", "ruler", (c, v, P) => { const h = H(c, P); c.save(); c.rotate(-0.5);
    h.rr(-190, -50, 380, 100, 14, P.yellow); for (let i = 0; i < 14; i++) h.ln([[-170 + i * 26, -50], [-170 + i * 26, i % 2 ? -24 : -4]], 5); c.restore(); });
  def("office", "scissors", (c, v, P) => { const h = H(c, P), a = 0.2 + Math.abs(Math.sin(v * 5)) * 0.08;
    [1, -1].forEach((sg, i) => { c.save(); c.translate(30, 0); c.rotate(sg * a); h.po([[0, -18], [160, -6], [176, 0], [160, 6], [0, 18]], i ? "#d5dde7" : P.metal, 7); h.rr(-110, -13, 112, 26, 12, P.a, 6); c.beginPath(); c.arc(-150, 0, 36, 0, TAU); c.strokeStyle = P.ink; c.lineWidth = 30; c.stroke(); c.strokeStyle = P.a; c.lineWidth = 16; c.stroke(); c.restore(); });
    h.ci(30, 0, 14, P.ink, 0); h.ci(30, 0, 6, "#ffffff", 0); });
  def("office", "wrench", (c, v, P) => { const h = H(c, P); c.save(); c.rotate(-0.7);
    h.rr(-190, -22, 250, 44, 22, P.metal); c.beginPath(); c.arc(110, 0, 52, 0.62, TAU - 0.62); c.strokeStyle = P.ink; c.lineWidth = 62; c.lineCap = "round"; c.stroke(); c.strokeStyle = P.metal; c.lineWidth = 46; c.stroke(); h.ci(-166, 0, 11, "#ffffff"); c.restore(); });
  def("office", "screwdriver", (c, v, P) => { const h = H(c, P); c.save(); c.rotate(-0.8);
    h.rr(-190, -34, 150, 68, 28, P.a); h.rr(-50, -12, 200, 24, 6, P.metal); h.po([[140, -12], [186, -6], [186, 6], [140, 12]], P.metalD, 5); c.restore(); });
  def("office", "key", (c, v, P) => { const h = H(c, P); c.save(); c.rotate(-0.5);
    h.rr(-30, -18, 200, 36, 12, P.yellow); h.rr(110, 18, 22, 44, 6, P.yellow); h.rr(144, 18, 22, 34, 6, P.yellow); h.ci(-90, 0, 64, P.yellow); h.ci(-90, 0, 24, "#ffffff", 6); c.restore(); });
  def("office", "lightbulb", (c, v, P) => { const h = H(c, P), g = 0.5 + 0.5 * Math.sin(v * 4);
    for (let i = 0; i < 7; i++) { const a = -Math.PI + (i * Math.PI) / 6 + 0.0, r0 = 140, r1 = 140 + 26 + g * 14; h.ln([[Math.cos(a) * r0, -40 + Math.sin(a) * r0], [Math.cos(a) * r1, -40 + Math.sin(a) * r1]], 9, P.a); }
    h.p((q) => { q.moveTo(-50, 70); q.bezierCurveTo(-50, 30, -110, 10, -110, -50); q.arc(0, -50, 110, Math.PI, 0); q.bezierCurveTo(110, 10, 50, 30, 50, 70); q.closePath(); }, P.yellow, 8);
    h.rr(-50, 66, 100, 34, 10, P.metal); h.rr(-42, 100, 84, 30, 10, P.metalD); h.ln([[-30, -40], [-10, 50], [10, -40], [30, 50]], 6, P.a); });
  def("office", "plug", (c, v, P) => { const h = H(c, P);
    h.rr(-80, -40, 160, 130, 40, P.dark); h.rr(-52, -112, 28, 74, 8, P.metal); h.rr(24, -112, 28, 74, 8, P.metal); h.p((q) => { q.moveTo(0, 90); q.quadraticCurveTo(0, 170, 90, 150); }, null, 0); c.strokeStyle = P.ink; c.lineWidth = 26; c.lineCap = "round"; c.stroke(); c.strokeStyle = P.dark; c.lineWidth = 12; c.stroke(); h.ln([[-30, 10], [30, 10]], 8, P.waterL); });
  // ------------------------------------------------------------------ health & general
  def("general", "heart", (c, v, P) => { const h = H(c, P), k = 1 + Math.max(0, Math.sin(v * 6)) * 0.06; c.save(); c.scale(k, k);
    h.p((q) => { q.moveTo(0, 150); q.bezierCurveTo(-190, 20, -150, -130, -60, -120); q.bezierCurveTo(-20, -116, 0, -90, 0, -70); q.bezierCurveTo(0, -90, 20, -116, 60, -120); q.bezierCurveTo(150, -130, 190, 20, 0, 150); q.closePath(); }, P.a, 8); h.arc(-70, -40, 44, Math.PI * 1.1, Math.PI * 1.55, 12, "rgba(255,255,255,0.6)"); c.restore(); });
  def("general", "bandage", (c, v, P) => { const h = H(c, P); c.save(); c.rotate(-0.6);
    h.rr(-180, -52, 360, 104, 52, "#f2c9a0"); h.rr(-70, -52, 140, 104, 8, "#fbe3c8"); for (let i = 0; i < 3; i++) for (let k = 0; k < 2; k++) h.ci(-30 + i * 30, -16 + k * 32, 5, "#e0b085", 0); c.restore(); });
  def("general", "thermometer", (c, v, P) => { const h = H(c, P), lv = 0.55 + 0.1 * Math.sin(v * 3);
    h.rr(-34, -170, 68, 250, 34, "#ffffff"); h.ci(0, 100, 62, "#ffffff"); h.ci(0, 100, 44, P.red, 0); h.rr(-14, -150 + (1 - lv) * 220, 28, 240 - (1 - lv) * 220, 14, P.red, 0); [-110, -70, -30].forEach((y) => h.ln([[34, y], [60, y]], 6)); h.ci(0, 100, 62, null); h.rr(-34, -170, 68, 250, 34, null); });
  def("general", "glass", (c, v, P) => { const h = H(c, P), w = Math.sin(v * 3) * 6;
    h.po([[-100, -150], [100, -150], [78, 150], [-78, 150]], "#ffffff", 8); c.save(); c.beginPath(); c.moveTo(-93, -150); c.lineTo(93, -150); c.lineTo(76, 144); c.lineTo(-76, 144); c.closePath(); c.clip();
    c.fillStyle = P.water; c.beginPath(); c.moveTo(-110, -30 + w); c.quadraticCurveTo(-55, -50 + w, 0, -30); c.quadraticCurveTo(55, -10 - w, 110, -30 + w); c.lineTo(110, 160); c.lineTo(-110, 160); c.closePath(); c.fill(); c.restore();
    h.ln([[-60, -120], [-48, 60]], 10, "rgba(255,255,255,0.8)"); h.po([[-100, -150], [100, -150], [78, 150], [-78, 150]], null, 8); });
  def("general", "moon", (c, v, P) => { const h = H(c, P);
    h.p((q) => { q.moveTo(67, -117); q.arc(0, 0, 135, -1.047, 1.047, true); q.bezierCurveTo(-8, 80, -8, -80, 67, -117); q.closePath(); }, P.yellow, 8);
    [[100, -80, 26], [140, 20, 16], [80, 100, 20]].forEach(([x, y, r], i) => sparkle(h, c, x, y, r * (0.8 + 0.2 * Math.sin(v * 5 + i)), "#ffffff", P)); });
  def("general", "stopwatch", (c, v, P) => { const h = H(c, P), a = -Math.PI / 2 + v * 2.4;
    h.rr(-24, -170, 48, 34, 8, P.metalD); h.rr(-70, -190, 140, 26, 10, P.metal, 0); h.ci(0, 20, 130, "#ffffff"); h.ci(0, 20, 106, "#eef3f9", 5); for (let i = 0; i < 12; i++) { const t = (i * TAU) / 12; h.ln([[Math.cos(t) * 92, 20 + Math.sin(t) * 92], [Math.cos(t) * 78, 20 + Math.sin(t) * 78]], 6); }
    h.p((q) => { q.moveTo(0, 20); q.arc(0, 20, 92, -Math.PI / 2, a); q.closePath(); }, "rgba(239,83,80,0.35)", 0); h.ln([[0, 20], [Math.cos(a) * 84, 20 + Math.sin(a) * 84]], 9, P.a); h.ci(0, 20, 12, P.ink, 0); });
  def("general", "clock", (c, v, P) => { const h = H(c, P), m = v * 1.2, hr = m / 12;
    h.ci(0, 0, 150, "#ffffff"); for (let i = 0; i < 12; i++) { const t = (i * TAU) / 12; h.ln([[Math.cos(t) * 128, Math.sin(t) * 128], [Math.cos(t) * 110, Math.sin(t) * 110]], 7); }
    h.ln([[0, 0], [Math.cos(-1.2 + hr) * 70, Math.sin(-1.2 + hr) * 70]], 12); h.ln([[0, 0], [Math.cos(-0.2 + m) * 105, Math.sin(-0.2 + m) * 105]], 9, P.a); h.ci(0, 0, 12, P.ink, 0); });
  def("general", "check", (c, v, P) => { const h = H(c, P), k = Math.min(1, v * 3 + 0.4); h.ci(0, 0, 150, P.green); h.ln([[-70, 6], [-20, 58], [76, -52]], 34 * k, "#ffffff"); });
  def("general", "cross", (c, v, P) => { const h = H(c, P); h.ci(0, 0, 150, P.red); h.ln([[-60, -60], [60, 60]], 32, "#ffffff"); h.ln([[60, -60], [-60, 60]], 32, "#ffffff"); });
  def("general", "warn", (c, v, P) => { const h = H(c, P), k = 1 + Math.sin(v * 7) * 0.025; c.save(); c.scale(k, k);
    h.po([[0, -160], [170, 130], [-170, 130]], P.yellow, 14); h.rr(-14, -70, 28, 110, 14, P.ink, 0); h.ci(0, 82, 17, P.ink, 0); c.restore(); });
  def("general", "star", (c, v, P) => { const h = H(c, P); c.save(); c.rotate(Math.sin(v * 3) * 0.06); h.po(Array.from({ length: 10 }, (_, i) => { const a = (i * Math.PI) / 5 - Math.PI / 2, r = i % 2 ? 70 : 170; return [Math.cos(a) * r, Math.sin(a) * r]; }), P.yellow, 8); c.restore(); });
  def("general", "sparkle", (c, v, P) => { const h = H(c, P); sparkle(h, c, 0, 0, 170 * (0.9 + 0.1 * Math.sin(v * 6)), P.yellow, P); sparkle(h, c, 110, -100, 52, "#ffffff", P); sparkle(h, c, -120, 100, 40, "#ffffff", P); });
  def("general", "sun", (c, v, P) => { const h = H(c, P); c.save(); c.rotate(v * 0.5); for (let i = 0; i < 10; i++) { const a = (i * TAU) / 10; h.ln([[Math.cos(a) * 110, Math.sin(a) * 110], [Math.cos(a) * 170, Math.sin(a) * 170]], 16, P.yellow); } c.restore(); h.ci(0, 0, 96, P.yellow, 8); });
  def("general", "snowflake", (c, v, P) => { const h = H(c, P); c.save(); c.rotate(v * 0.4); for (let i = 0; i < 3; i++) { c.save(); c.rotate((i * Math.PI) / 3); h.ln([[-160, 0], [160, 0]], 16, P.b); [-1, 1].forEach((sd) => { h.ln([[sd * 90, 0], [sd * 130, -38]], 12, P.b); h.ln([[sd * 90, 0], [sd * 130, 38]], 12, P.b); }); c.restore(); } c.restore(); h.ci(0, 0, 26, "#ffffff", 7); });
  def("general", "hourglass", (c, v, P) => { const h = H(c, P), p = (v * 0.3) % 1;
    h.rr(-110, -170, 220, 30, 10, P.wood); h.rr(-110, 140, 220, 30, 10, P.wood); h.po([[-90, -140], [90, -140], [14, 0], [90, 140], [-90, 140], [-14, 0]], "#ffffff", 7);
    h.po([[-70 + p * 40, -130 + p * 100], [70 - p * 40, -130 + p * 100], [6, -10 + p * 0], [-6, -10]], P.yellow, 0); h.po([[-60, 134], [60, 134], [0, 134 - 40 - p * 70]], P.yellow, 0); h.ln([[0, -8], [0, 120]], 4, P.yellow); });
  def("general", "lock", (c, v, P) => { const h = H(c, P);
    h.p((q) => { q.moveTo(-70, -30); q.lineTo(-70, -80); q.arc(0, -80, 70, Math.PI, 0); q.lineTo(70, -30); }, null, 0); c.strokeStyle = P.ink; c.lineWidth = 44; c.lineCap = "round"; c.stroke(); c.strokeStyle = P.metal; c.lineWidth = 28; c.stroke();
    h.rr(-110, -30, 220, 180, 28, P.yellow); h.ci(0, 40, 22, P.ink, 0); h.rr(-8, 50, 16, 50, 6, P.ink, 0); });
  def("general", "bin", (c, v, P) => { const h = H(c, P);
    h.po([[-110, -80], [110, -80], [90, 160], [-90, 160]], P.b); [-45, 0, 45].forEach((x) => h.ln([[x, -40], [x * 0.85, 120]], 9, "rgba(255,255,255,0.7)")); h.rr(-130, -120, 260, 40, 14, P.metal); h.rr(-34, -154, 68, 34, 10, P.metalD); });
  def("general", "arrow", (c, v, P) => { const h = H(c, P), k = Math.sin(v * 6) * 8;
    h.po([[-160 + k, -50], [30 + k, -50], [30 + k, -110], [170 + k, 0], [30 + k, 110], [30 + k, 50], [-160 + k, 50]], P.a, 8); });

  K.ICONS = D; K.NAT = NAT;
  K.ICON_GROUPS = {}; Object.keys(D).forEach((n) => { (K.ICON_GROUPS[D[n].group] = K.ICON_GROUPS[D[n].group] || []).push(n); });
  K.drawIcon = (c, name, v, P) => { const d = D[name]; if (!d) return; c.save(); c.lineJoin = "round"; c.lineCap = "round"; d.draw(c, Math.max(0, v), P); c.restore(); };
})((typeof window !== "undefined" ? (window.STK = window.STK || {}) : {}));
// genhaha:51a2907c7c1c
