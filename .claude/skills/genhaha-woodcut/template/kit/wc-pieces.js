// wc-pieces.js — the scene pieces of the woodcut kit: K.PIECES[name] = { z, p: { param: "n" | "b" | [enum] }, doc, draw(c, o) }.
// A piece is drawn around its origin (x, y of the item) in local units (about 300 tall at s = 1); `c` is the drawing context of wc-lib.js (makeCtx).
// Standing things have their origin at the ground contact (bottom centre); sky things (moon, sun, rays, ...) at their centre.
// z = default depth 0 (far) - 10 (near): pieces are painted far to near, then in list order. Only the data (names + numbers) is public; code stays here.
(function (K) {
  const PI = Math.PI, P = {}, pick = (R, a, b) => a + R() * (b - a);

  // ---------- helpers shared by pieces ----------
  function pineAt(c, x, y, h, n, t = 0) {
    const R = c.R, w0 = h * 0.3, st = (h * 0.8) / n;
    c.sil(c.rect(x - h * 0.03, y - h * 0.14, h * 0.06, h * 0.14), { t });
    for (let i = n - 1; i >= 0; i--) {
      const ap = y - h + i * st, bs = ap + st * 2.1, hw = w0 * (0.32 + (0.68 * (i + 1)) / n), pts = [[x, ap]];
      const k = 5; for (let j = 0; j <= k; j++) pts.push([x + hw - (2 * hw * j) / k + (R() - 0.5) * 3, bs + (j % 2 ? 7 : -3)]);
      pts.splice(1, 0, [x + hw * 0.9, bs - 4]); pts.push([x - hw * 0.9, bs - 4]);
      c.sil(c.poly(pts), { t: t + 0.05 + (n - i) * 0.04 });
      for (let q = 0; q < 3; q++) { const bx = x - hw * (0.15 + q * 0.28), by = ap + (bs - ap) * (0.35 + q * 0.07); c.b(bx, by, bx - hw * 0.2, by + st * 0.9, 5, { t: t + 0.15 + i * 0.03 }); }
    }
  }
  function hutAt(c, x, y, k, lit, t = 0) {
    const R = c.R, S = (v) => v * k;
    c.sil(c.poly([[x - S(130), y - S(90)], [x, y - S(205)], [x + S(130), y - S(90)]]), { t });                       // roof
    c.sil(c.rect(x - S(95), y - S(95), S(190), S(100)), { t: t + 0.05 });                                            // walls
    for (const px of [-80, -28, 28, 80]) c.line(`M${K.pt([x + S(px), y + S(5)])}L${K.pt([x + S(px), y + S(95)])}`, 6 * k, c.CUT, { t: t + 0.1 });   // stilts
    c.line(`M${K.pt([x - S(110), y + S(95)])}L${K.pt([x + S(110), y + S(95)])}`, 5 * k, c.CUT, { t: t + 0.12 });
    c.cutf(c.rect(x - S(28), y - S(70), S(56), S(60)), { t: t + 0.12 });                                              // window cut
    if (lit) c.accf(c.rect(x - S(22), y - S(64), S(44), S(48)), { t: t + 0.3, m: "pop", d: 0.25, ox: x, oy: y - S(40) });
    for (let i = 0; i < 4; i++) c.b(x - S(95) + S(30) * i, y - S(95), x - S(60) + S(30) * i, y - S(176) + S(20) * i, S(5), { t: t + 0.14 });
    c.b(x - S(70), y - S(14), x + S(70), y - S(14), S(4), { t: t + 0.16 });
  }
  const ridgeAt = (pts, x) => { for (let i = 1; i < pts.length; i++) if (x <= pts[i][0]) { const a = pts[i - 1], b = pts[i], k = (x - a[0]) / (b[0] - a[0] || 1); return a[1] + (b[1] - a[1]) * k; } return pts[pts.length - 1][1]; };

  // ---------- sky ----------
  P.stars = { z: 0, p: { n: "n", w: "n", h: "n" }, doc: "stab-cut stars scattered over a band (w x h, centred)", draw(c, o) {
    const n = o.n ?? 40, w = o.w ?? 900, h = o.h ?? 320;
    for (let i = 0; i < n; i++) { const x = (c.R() - 0.5) * w, y = (c.R() - 0.5) * h, r = 2.5 + c.R() * 5; c.cutf(c.ell(x, y, r, r * (0.7 + c.R() * 0.3)), { t: (i / n) * 1.2, d: 0.14, m: "pop", ox: x, oy: y }); }
  } };
  P.sky = { z: 0, p: { w: "n", h: "n", n: "n" }, doc: "carved sky: horizontal gouge strokes, denser toward the bottom (w x h, centred)", draw(c, o) {
    const w = o.w ?? 940, h = o.h ?? 700, n = o.n ?? 34;
    for (let i = 0; i < n; i++) { const k = Math.pow(i / n, 1.25), y = -h / 2 + k * h, x = -w / 2 + c.R() * w * 0.7, L = 90 + c.R() * 260 * (0.4 + k); c.b(x, y, x + L, y + (c.R() - 0.5) * 4, 2.5 + k * 5, { t: i * 0.018, d: 0.3 }); }
  } };
  P.moon = { z: 1, p: { r: "n", phase: ["full", "crescent", "half"], warm: "b", halo: "b" }, doc: "carved moon with craters and broken halo rings; warm: true prints the accent plate behind it", draw(c, o) {
    const r = o.r ?? 120, ph = o.phase || "full";
    if (o.warm) c.accf(c.circ(10, 8, r + 4), { t: 0, m: "pop", d: 0.4 });
    c.cutf(c.circ(0, 0, r), { t: 0.04, m: "pop", d: 0.4 });
    if (ph !== "full") c.fill(c.circ(ph === "crescent" ? r * 0.42 : r * 0.7, -r * 0.08, r * (ph === "crescent" ? 0.92 : 0.98)), c.BLOCK, { t: 0.2, m: "pop", d: 0.3 });
    if (ph === "full") for (const [cx, cy, rr] of [[-0.35, -0.2, 0.2], [0.3, 0.25, 0.16], [0.1, -0.45, 0.11], [-0.1, 0.5, 0.1]]) c.fill(c.ell(cx * r, cy * r, rr * r, rr * r * 0.85), c.BLOCK, { t: 0.3, m: "pop", d: 0.25 });
    if (o.halo !== false) for (let k = 0; k < 3; k++) for (let sg = 0; sg < 5; sg++) { const a0 = c.R() * PI * 2, da = 0.35 + c.R() * 0.5, rad = r + 26 + k * 26, pts = K.arcPts(0, 0, rad, a0, a0 + da, 7), pb = K.arcPts(0, 0, rad + 4 + k, a0, a0 + da, 7).reverse(); c.cutf(c.poly([...pts, ...pb]), { t: 0.3 + k * 0.1 + c.R() * 0.2, d: 0.25, m: "pop", ox: 0, oy: 0 }); }
  } };
  P.sun = { z: 1, p: { r: "n", rays: "n", warm: "b" }, doc: "carved sun: disc with radial cuts; warm: true prints the accent plate behind it", draw(c, o) {
    const r = o.r ?? 110;
    if (o.warm !== false) c.accf(c.circ(9, 6, r + 3), { t: 0, m: "pop", d: 0.4 });
    c.cutf(c.circ(0, 0, r * 0.82), { t: 0.04, m: "pop", d: 0.4 });
    c.burst(0, 0, o.rays ?? 40, r * 0.98, r * 1.1, 14, { t: 0.2 });
  } };
  P.rays = { z: 9, p: { n: "n", len: "n", r0: "n", core: "n", warm: "n", a0: "n", a1: "n" }, doc: "carved light: knife cuts bursting from a point (the origin); core = bright disc; warm = share of rays in the accent plate; a0 / a1 = angle range in degrees", draw(c, o) {
    const core = o.core ?? 0;
    if (core) { c.accf(c.circ(6, 4, core), { t: 0, m: "pop", d: 0.3 }); c.cutf(c.circ(0, 0, core * 0.72), { t: 0, m: "pop", d: 0.3 }); }
    const a0 = ((o.a0 ?? 0) * PI) / 180, a1 = ((o.a1 ?? 360) * PI) / 180, n = o.n ?? 70, warm = o.warm ?? 0;
    for (let i = 0; i < n; i++) { const a = a0 + (i / n) * (a1 - a0) + (c.R() - 0.5) * 0.05, q = (o.r0 ?? 40) + c.R() * 22, L = (o.len ?? 360) * (0.45 + c.R() * 0.75); c.b(Math.cos(a) * q, Math.sin(a) * q, Math.cos(a) * (q + L), Math.sin(a) * (q + L), 16 * (0.5 + c.R() * 0.7), { t: c.R() * 1.0 }, c.R() < warm ? c.ACC : c.CUT); }
  } };
  P.cloud = { z: 2, p: { w: "n" }, doc: "carved cloud: stacked curl strokes", draw(c, o) {
    const w = o.w ?? 420;
    for (let i = 0; i < 3; i++) { const y = -i * 24, x0 = -w / 2 + i * 26 + (c.R() - 0.5) * 20, x1 = w / 2 - i * 30; c.b(x0, y, x1, y, 8 - i, { t: i * 0.1, d: 0.35 }); }
    for (let i = 0; i < 4; i++) { const cx = -w * 0.3 + i * (w * 0.2), r = 30 + c.R() * 22; c.line(K.smooth(K.arcPts(cx, -42, r, PI * 1.05, PI * 1.95, 6)), 6, c.CUT, { t: 0.2 + i * 0.07, m: "grow", ox: cx, oy: -42 }); }
  } };
  P.birds = { z: 3, p: { n: "n", w: "n" }, doc: "a flock of flying birds (n, spread over w)", draw(c, o) {
    const n = o.n ?? 5, w = o.w ?? 380;
    for (let i = 0; i < n; i++) { const x = (i / Math.max(1, n - 1) - 0.5) * w + (c.R() - 0.5) * 30, y = Math.sin(i * 1.7) * 40 + (c.R() - 0.5) * 20, k = 0.7 + c.R() * 0.7;
      c.cutf(K.smooth([[x - 38 * k, y + 6 * k], [x - 18 * k, y - 14 * k], [x, y + 2 * k], [x + 18 * k, y - 14 * k], [x + 38 * k, y + 6 * k], [x + 16 * k, y - 4 * k], [x, y + 8 * k], [x - 16 * k, y - 4 * k]], true), { t: i * 0.1, d: 0.25, m: "pop", ox: x, oy: y }); }
  } };
  P.bird = { z: 7, p: {}, doc: "one bird in flight", draw(c) {
    c.cutf(K.smooth([[-70, 6], [-36, -34], [0, 4], [36, -34], [70, 6], [30, -8], [0, 12], [-30, -8]], true), { t: 0, d: 0.3, m: "pop", ox: 0, oy: 0 });
    c.b(-30, -4, 28, -4, 5, { t: 0.2 }, c.BLOCK);
  } };
  P.crow = { z: 8, p: { branch: "b" }, doc: "a perched crow facing right (on a branch)", draw(c, o) {
    if (o.branch !== false) c.ol(K.smooth([[-160, 6], [-60, -4], [60, 2], [170, -10]]), 12, { t: 0 });
    c.line("M-6 -26L-10 4M14 -24L16 4", 7, c.CUT, { t: 0.05 });
    c.sil(K.smooth([[-104, -2], [-52, -30], [-6, -56], [30, -72], [46, -100], [74, -104], [100, -86], [72, -82], [62, -60], [48, -30], [14, -10], [-34, -8]], true), { t: 0.1 });
    c.cutf(c.circ(66, -92, 4.5), { t: 0.25, m: "pop", ox: 66, oy: -92 });
    c.b(-70, -14, -4, -40, 5, { t: 0.2 }); c.b(-44, -6, 26, -34, 5, { t: 0.24 }); c.b(-10, -20, 38, -50, 4, { t: 0.27 });
  } };
  // ---------- land ----------
  P.pine = { z: 6, p: { h: "n", tiers: "n" }, doc: "layered pine / casuarina with carved needle cuts", draw(c, o) { pineAt(c, 0, 0, o.h ?? 340, o.tiers ?? 5); } };
  P.forest = { z: 6, p: { w: "n", n: "n", h: "n" }, doc: "a row of pines across a width (w), n trees of varying height around h", draw(c, o) {
    const n = o.n ?? 8, w = o.w ?? 900, h = o.h ?? 300;
    for (let i = 0; i < n; i++) { const x = (i / Math.max(1, n - 1) - 0.5) * w + (c.R() - 0.5) * 40, hh = h * (0.65 + c.R() * 0.6); pineAt(c, x, (c.R() - 0.5) * 20, hh, 3 + Math.floor(c.R() * 3), i * 0.07); }
  } };
  P.tree = { z: 7, p: { h: "n", bare: "b" }, doc: "gnarled tree; bare: true = a dead tree with no leaves", draw(c, o) {
    const h = o.h ?? 320, R = c.R; let t = 0;
    const br = (x, y, a, L, w, d) => {
      const x2 = x + Math.cos(a) * L, y2 = y + Math.sin(a) * L; c.ol(K.smooth([[x, y], [(x + x2) / 2 + (R() - 0.5) * L * 0.2, (y + y2) / 2 + (R() - 0.5) * L * 0.2], [x2, y2]]), w, { t: (t += 0.025), d: 0.3 });
      if (d > 0) { const k = 2 + (R() < 0.4 ? 1 : 0); for (let i = 0; i < k; i++) br(x2, y2, a + (i - (k - 1) / 2) * (0.5 + R() * 0.4), L * (0.62 + R() * 0.18), Math.max(3, w * 0.62), d - 1); }
      else if (!o.bare) c.sil(c.ell(x2, y2, 26 + R() * 14, 20 + R() * 10), { t: (t += 0.01), m: "pop", d: 0.2, ox: x2, oy: y2 });
    };
    br(0, 0, -PI / 2 + (R() - 0.5) * 0.1, h * 0.38, 26, 3);
  } };
  P.mountain = { z: 3, p: { w: "n", h: "n", snow: "b" }, doc: "mountain with carved facets along the lit slope; snow: true adds a light cap", draw(c, o) {
    const w = o.w ?? 760, h = o.h ?? 520, R = c.R, pts = [[-w / 2, 8]], n = 12, pkI = 5;
    for (let i = 1; i < n; i++) { const k = i / n, env = Math.sin(k * PI), hi = i === pkI ? 1 : Math.max(0.12, env * (0.4 + R() * 0.38) * (1 - Math.abs(i - pkI) / 14)); pts.push([-w / 2 + k * w + (R() - 0.5) * 20, -h * hi]); }
    pts.push([w / 2, 8]);
    c.sil(c.poly(pts), { t: 0, d: 0.5 });
    const pk = pts.reduce((a, b) => (b[1] < a[1] ? b : a)), sx = pk[0] + w / 2, sy = pk[1] - 8, L0 = Math.hypot(sx, sy) || 1, ux = sx / L0, uy = sy / L0;
    for (let i = 0; i < 26; i++) { const x = pts[0][0] + R() * (pk[0] - pts[0][0]) * 0.95, top = ridgeAt(pts, x), y = top + 16 + R() * Math.min(150, -top * 0.7), L = 36 + R() * 90; c.b(x, y, x + ux * L, y + uy * L, 4 + R() * 3.5, { t: 0.2 + i * 0.018 }); }
    for (let i = 0; i < 8; i++) { const x = pk[0] + 20 + R() * (w / 2 - pk[0] - 60), top = ridgeAt(pts, x); c.b(x, top + 24 + R() * 40, x + 10 + R() * 40, top + 70 + R() * 90, 3, { t: 0.5 + i * 0.02 }); }
    if (o.snow) { const cap = [[pk[0] - w * 0.14, pk[1] + h * 0.26], [pk[0] - w * 0.07, pk[1] + h * 0.16], [pk[0] - w * 0.02, pk[1] + h * 0.27], [pk[0] + w * 0.04, pk[1] + h * 0.14], [pk[0] + w * 0.12, pk[1] + h * 0.24], [pk[0] + w * 0.015, pk[1] + 4]]; c.cutf(c.poly(cap), { t: 0.35, d: 0.3 }); }
  } };
  P.hills = { z: 5, p: { w: "n", amp: "n", h: "n", n: "n" }, doc: "rolling hills band filled with the block down to the bottom, ridge line and gouges", draw(c, o) {
    const w = o.w ?? 1100, amp = o.amp ?? 70, h = o.h ?? 420, R = c.R, pts = [], ph = R() * 6;
    for (let x = -w / 2; x <= w / 2; x += 40) pts.push([x, Math.sin(x / 170 + ph) * amp + Math.sin(x / 63 + ph * 2) * amp * 0.25]);
    c.fill(K.poly([...pts, [w / 2, h], [-w / 2, h]]), c.BLOCK, { t: 0, d: 0.5 });
    c.line(K.smooth(pts), 3.4, c.CUT, { t: 0.1, d: 0.4, m: "fade" });
    for (let i = 0; i < (o.n ?? 12); i++) { const x = (R() - 0.5) * w * 0.9, y = ridgeAt(pts, x) + 22 + R() * (h * 0.7); c.b(x, y, x + 70 + R() * 200, y + (R() - 0.5) * 4, 3 + R() * 3, { t: 0.2 + i * 0.02 }); }
  } };
  P.sea = { z: 5, p: { w: "n", h: "n", rows: "n", glow: "b" }, doc: "water: block fill from the horizon line down, ripple cuts getting longer toward the viewer (origin = horizon, centre)", draw(c, o) {
    const w = o.w ?? 1100, h = o.h ?? 460, rows = o.rows ?? 13, R = c.R;
    c.fill(K.rect(-w / 2, 0, w, h), c.BLOCK, { t: 0, d: 0.4 });
    c.line(`M${K.pt([-w / 2, 0])}L${K.pt([w / 2, 0])}`, 3.4, c.CUT, { t: 0.05, d: 0.3, m: "fade" });
    for (let i = 0; i < rows; i++) { const y = 20 + i * 22 * (1 + i * 0.08), x = -w / 2 + R() * w * 0.7, L = 70 + R() * 240 * (1 + i * 0.05); c.b(x, y, x + L, y + (R() - 0.5) * 4, 3 + R() * 2.4, { t: 0.15 + i * 0.03 }); }
    if (o.glow) for (let i = 0; i < 6; i++) c.b(-60 + R() * 40, 24 + i * 28, 60 + R() * 40, 24 + i * 28, 6, { t: 0.5 + i * 0.05 }, c.ACC);
  } };
  P.wave = { z: 6, p: { glow: "b" }, doc: "a curling wave with claw-like foam and spiral cuts", draw(c, o) {
    const body = [[-330, 0], [-230, -60], [-140, -150], [-40, -250], [60, -320], [150, -330], [230, -290], [262, -220], [236, -170], [190, -176], [196, -214], [160, -246], [104, -240], [56, -190], [40, -120], [90, -60], [170, -20], [260, 0]];
    c.sil(K.smooth(body, true), { t: 0, d: 0.5 });
    for (let k = 0; k < 5; k++) c.line(K.smooth(K.arcPts(150 - k * 6, -250 + k * 6, 56 - k * 9, PI * 0.9, PI * 2.3, 10)), 5, c.CUT, { t: 0.2 + k * 0.05, m: "fade", d: 0.3 });
    for (let i = 0; i < 9; i++) { const a = -0.3 + i * 0.22, x = 120 + Math.cos(a) * 140 + 100, y = -250 + Math.sin(a) * 120; c.b(250 + Math.cos(a) * 20, -300 + Math.sin(a) * 20, x + Math.cos(a) * 60, y - 50 + i * 4, 10, { t: 0.35 + i * 0.03 }); }
    for (let i = 0; i < 12; i++) c.cutf(c.ell(60 + c.R() * 200, -200 - c.R() * 110, 5, 4), { t: 0.5 + i * 0.03, d: 0.15, m: "pop", ox: 150, oy: -250 });
    for (let i = 0; i < 8; i++) c.b(-320 + c.R() * 200, -4 - c.R() * 60, -150 + c.R() * 260, -30 - c.R() * 90, 5, { t: 0.3 + i * 0.03 });
    if (o.glow) c.b(-100, -30, 150, -30, 7, { t: 0.7 }, c.ACC);
  } };
  P.hut = { z: 7, p: { lit: "b" }, doc: "stilt house with a steep roof; lit: true prints the accent plate in the window", draw(c, o) { hutAt(c, 0, -80, 1.1, o.lit, 0); c.b(-110, 18, 110, 18, 5, { t: 0.2 }); } };
  P.village = { z: 6, p: { n: "n", w: "n", lit: "n" }, doc: "a cluster of n small stilt houses spread over w; lit = how many windows glow", draw(c, o) {
    const n = o.n ?? 4, w = o.w ?? 760, lit = o.lit ?? 1;
    for (let i = 0; i < n; i++) { const k = 0.45 + c.R() * 0.4, x = (i / Math.max(1, n - 1) - 0.5) * w, y = -60 + (c.R() - 0.5) * 24; hutAt(c, x, y, k, i < lit, i * 0.1); }
    c.b(-w / 2 - 30, 20, w / 2 + 30, 20, 4, { t: 0.4 });
  } };
  P.temple = { z: 6, p: { lit: "b" }, doc: "a Thai temple hall with a three-tier roof and chofa horns", draw(c, o) {
    c.sil(c.rect(-170, -24, 340, 24), { t: 0 }); c.sil(c.rect(-140, -128, 280, 108), { t: 0.05 });
    for (const px of [-110, -60, 60, 110]) c.cutf(c.rect(px - 11, -118, 22, 94), { t: 0.12 });
    c.cutf(c.poly([[-24, -24], [-24, -104], [0, -122], [24, -104], [24, -24]]), { t: 0.14 });
    if (o.lit) c.accf(c.poly([[-16, -26], [-16, -98], [0, -112], [16, -98], [16, -26]]), { t: 0.3, m: "pop", d: 0.25, ox: 0, oy: -60 });
    const tier = (y, hw, hh, t) => { c.sil(c.poly([[-hw, y], [-hw * 0.8, y - hh], [hw * 0.8, y - hh], [hw, y], [hw - 14, y + 8], [-hw + 14, y + 8]]), { t }); c.b(-hw * 0.75, y - hh * 0.5, hw * 0.75, y - hh * 0.5, 5, { t: t + 0.05 }); c.b(-hw * 0.6, y - hh * 0.2, hw * 0.6, y - hh * 0.2, 4, { t: t + 0.06 }); };
    tier(-128, 200, 62, 0.15); tier(-182, 150, 58, 0.22); tier(-232, 96, 52, 0.3);
    for (const sx of [-1, 1]) c.sil(K.smooth([[sx * 190, -130], [sx * 214, -150], [sx * 222, -184], [sx * 204, -170], [sx * 196, -150]], true), { t: 0.34 });
    c.sil(c.poly([[0, -300], [8, -276], [-8, -276]]), { t: 0.38 });
  } };
  P.chedi = { z: 6, p: { h: "n" }, doc: "a bell-shaped chedi (stupa) with ring cuts and a spire", draw(c, o) {
    const h = (o.h ?? 400) / 400;
    c.sil(c.rect(-110 * h, -30 * h, 220 * h, 30 * h), { t: 0 }); c.sil(c.rect(-86 * h, -64 * h, 172 * h, 34 * h), { t: 0.05 });
    c.sil(K.smooth([[-76 * h, -64 * h], [-70 * h, -150 * h], [-38 * h, -240 * h], [0, -270 * h], [38 * h, -240 * h], [70 * h, -150 * h], [76 * h, -64 * h]]), { t: 0.1 });
    for (let i = 0; i < 4; i++) c.b(-58 * h + i * 6, (-96 - i * 34) * h, 58 * h - i * 6, (-96 - i * 34) * h, 4, { t: 0.2 + i * 0.05 });
    c.sil(c.rect(-30 * h, -290 * h, 60 * h, 22 * h), { t: 0.3 }); c.sil(c.poly([[-14 * h, -290 * h], [0, -400 * h], [14 * h, -290 * h]]), { t: 0.34 });
    c.b(-8 * h, -300 * h, 0, -380 * h, 4, { t: 0.4 });
  } };
  P.shrine = { z: 8, p: { lit: "b" }, doc: "a Thai spirit house on a pole, with offerings", draw(c, o) {
    c.sil(c.rect(-14, -150, 28, 150), { t: 0 }); c.sil(c.rect(-76, -176, 152, 28), { t: 0.05 });
    c.sil(c.rect(-56, -246, 112, 72), { t: 0.1 }); c.sil(c.poly([[-84, -246], [0, -312], [84, -246]]), { t: 0.14 });
    c.cutf(c.rect(-22, -228, 44, 52), { t: 0.2 }); if (o.lit) c.accf(c.rect(-16, -222, 32, 40), { t: 0.35, m: "pop", d: 0.25, ox: 0, oy: -200 });
    c.b(-70, -262, 0, -300, 4, { t: 0.18 }); c.b(70, -262, 0, -300, 4, { t: 0.2 });
    for (const x of [-52, 52]) { c.cutf(c.circ(x, -190, 7), { t: 0.3, m: "pop", ox: x, oy: -190 }); }
    c.b(-90, 6, 90, 6, 5, { t: 0.3 });
  } };
  P.bridge = { z: 7, p: { w: "n", h: "n" }, doc: "an arched bridge with railing posts over water", draw(c, o) {
    const w = o.w ?? 700, h = o.h ?? 180, a = [];
    for (let i = 0; i <= 12; i++) { const k = i / 12; a.push([-w / 2 + k * w, -Math.sin(k * PI) * h]); }
    c.sil(K.poly([...a, ...a.map(([x, y]) => [x, y + 36]).reverse()]), { t: 0, d: 0.4 });
    c.line(K.smooth(a.map(([x, y]) => [x, y + 36 + (Math.sin(((x + w / 2) / w) * PI) * 0)])), 3, c.CUT, { t: 0.1, m: "fade" });
    for (let i = 1; i < 12; i += 1) { const [x, y] = a[i]; c.line(`M${K.pt([x, y])}L${K.pt([x, y - 36])}`, 5, c.CUT, { t: 0.1 + i * 0.02, m: "grow", ox: x, oy: y }); }
    c.line(K.smooth(a.map(([x, y]) => [x, y - 36])), 4, c.CUT, { t: 0.3, m: "fade" });
    for (let i = 0; i < 6; i++) { const x = -w / 2 + (i + 0.5) * (w / 6); c.b(x, -Math.sin(((x + w / 2) / w) * PI) * h + 44, x + 40, -Math.sin(((x + w / 2) / w) * PI) * h + 74, 5, { t: 0.35 + i * 0.03 }); }
  } };
  P.city = { z: 5, p: { w: "n", hmin: "n", hmax: "n", lit: "n", seed: "n" }, doc: "a skyline of blocks with window cuts; lit = share of windows lit in the accent plate", draw(c, o) {
    const w = o.w ?? 1100, R = K.mulberry((o.seed ?? 3) * 977 + 13), hmin = o.hmin ?? 220, hmax = o.hmax ?? 620; let x = -w / 2, i = 0;
    c.fill(K.rect(-w / 2 - 40, 0, w + 80, 400), c.BLOCK, { t: 0, d: 0.3 }); c.line(`M${K.pt([-w / 2 - 40, 0])}L${K.pt([w / 2 + 40, 0])}`, 3, c.CUT, { t: 0.1, m: "fade" });
    while (x < w / 2) {
      const bw = 90 + R() * 100, bh = hmin + R() * (hmax - hmin), t = 0.05 + (i++) * 0.045;
      c.sil(K.rect(x, -bh, bw, bh), { t, d: 0.45 });
      if (R() < 0.4) c.sil(K.rect(x + bw * 0.22, -bh - 40, bw * 0.4, 42), { t: t + 0.05 });
      const cols = Math.max(2, Math.floor(bw / 36)), rows = Math.max(3, Math.floor((bh - 50) / 56)), cw = (bw - 26) / cols, rh = (bh - 60) / rows;
      for (let cc = 0; cc < cols; cc++) for (let rr = 0; rr < rows; rr++) { const wx = x + 13 + cc * cw + cw * 0.2, wy = -bh + 36 + rr * rh + rh * 0.15; if (R() < 0.12) c.line(K.rect(wx, wy, cw * 0.6, rh * 0.6), 2.4, c.CUT, { t: t + 0.1 }); else if (R() < (o.lit ?? 0.12)) { c.accf(K.rect(wx - 3, wy - 3, cw * 0.6 + 8, rh * 0.6 + 8), { t: t + 0.2, m: "pop", d: 0.2, ox: wx, oy: wy }); c.cutf(K.rect(wx, wy, cw * 0.6, rh * 0.6), { t: t + 0.22, m: "pop", d: 0.2, ox: wx, oy: wy }); } }
      x += bw + 6 + R() * 8;
    }
  } };
  P.train = { z: 8, p: { smoke: "b" }, doc: "a steam locomotive with two carriages on a rail; the headlamp is the accent plate", draw(c, o) {
    c.line("M-420 66L420 66M-420 80L420 80", 4, c.CUT, { t: 0 });
    c.sil(K.poly([[-262, -30], [-262, -130], [-240, -150], [70, -150], [70, -30]]), { t: 0.05 });
    c.sil(K.poly([[-205, -150], [-205, -230], [-160, -230], [-150, -245], [-120, -245], [-112, -230], [-112, -150]]), { t: 0.1 }); c.sil(K.poly([[-70, -150], [-40, -205], [-6, -150]]), { t: 0.12 });
    c.sil(K.rect(70, -230, 140, 200), { t: 0.14 }); c.cutf(K.rect(100, -205, 80, 62), { t: 0.2 });
    c.sil(K.poly([[210, -30], [210, -90], [420, -90], [420, -30]]), { t: 0.18 }); c.sil(K.rect(250, -200, 150, 110), { t: 0.2 });
    for (const x of [280, 340]) c.cutf(K.rect(x, -176, 40, 52), { t: 0.26 });
    for (const [x, rr] of [[-160, 46], [-60, 46], [120, 38], [300, 30], [380, 30]]) { c.sil(c.circ(x, 30, rr), { t: 0.25 }); c.cutf(c.circ(x, 30, rr * 0.26), { t: 0.28 }); }
    c.accf(c.circ(-257, -93, 22), { t: 0.4, m: "pop", ox: -257, oy: -93 }); c.cutf(c.circ(-262, -96, 14), { t: 0.42, m: "pop", ox: -262, oy: -96 });
    if (o.smoke !== false) for (let k = 0; k < 6; k++) c.cutf(c.ell(-150 + k * 36, -280 - k * 38, 18 + k * 7, 14 + k * 5), { t: 0.3 + k * 0.08, m: "pop", d: 0.3, ox: -150, oy: -250 });
  } };
  P.fire = { z: 8, p: { h: "n" }, doc: "a campfire or torch: crossed logs, an accent flame and a few sparks", draw(c, o) {
    const h = (o.h ?? 200) / 200;
    c.sil(K.poly([[-90, 0], [-84, -18], [60, -8], [70, 6]]), { t: 0 }); c.sil(K.poly([[90, 0], [84, -18], [-60, -8], [-70, 6]]), { t: 0.04 });
    c.accf(K.smooth([[0, -210 * h], [46 * h, -120 * h], [38 * h, -44 * h], [0, -18], [-38 * h, -44 * h], [-46 * h, -120 * h]], true), { t: 0.15, m: "pop", d: 0.3, ox: 0, oy: -20 });
    c.cutf(K.smooth([[0, -150 * h], [24 * h, -96 * h], [18 * h, -44 * h], [0, -26], [-18 * h, -44 * h], [-24 * h, -96 * h]], true), { t: 0.25, m: "pop", d: 0.25, ox: 0, oy: -26 });
    for (let i = 0; i < 9; i++) c.cutf(c.ell((c.R() - 0.5) * 120, -150 * h - c.R() * 150, 3.5, 3.5), { t: 0.4 + i * 0.05, d: 0.15, m: "pop", ox: 0, oy: -120 });
    c.burst(0, -100 * h, 16, 90 * h, 60, 7, { t: 0.3 });
  } };

  // ---------- water craft ----------
  P.boat = { z: 8, p: { lantern: "b", vendor: "b", cargo: "b" }, doc: "a paddled boat with a conical-hat paddler, fruit cargo and an optional lantern", draw(c, o) {
    c.cutf(K.poly([[-170, 0], [-120, 56], [-60, 60], [100, 60], [160, 46], [196, -24], [110, 14]]), { t: 0 });
    c.line("M-120 22Q0 36 150 20", 3.5, c.BLOCK, { t: 0.1, m: "fade" }); c.line("M-70 44Q40 52 120 40", 3.5, c.BLOCK, { t: 0.12, m: "fade" });
    if (o.vendor !== false) { c.sil(K.poly([[-52, 4], [-36, -118], [12, -118], [28, 4]]), { t: 0.2 }); c.sil(c.circ(-12, -142, 21), { t: 0.24 }); c.sil(K.poly([[-52, -150], [-12, -214], [30, -150]]), { t: 0.28 }); c.line("M14 -96L212 54", 5, c.CUT, { t: 0.3, m: "grow", ox: 14, oy: -96 }); }
    if (o.cargo !== false) for (let k = 0; k < 9; k++) c.put(`<circle cx="${c.X(70 + (k % 4) * 26 + (k > 3 ? 13 : 0))}" cy="${c.Y(-14 - Math.floor(k / 4) * 24)}" r="${14 * c.s}" fill="${c.CUT}" stroke="${c.BLOCK}" stroke-width="${3 * c.s}"/>`, { t: 0.3 + k * 0.02, m: "pop", ox: 90, oy: -20 });
    if (o.lantern) { c.line("M150 -10L150 -150", 5, c.CUT, { t: 0.4 }); c.accf(c.ell(156, -176, 28, 36), { t: 0.45, m: "pop", ox: 156, oy: -176 }); c.cutf(c.ell(150, -180, 19, 26), { t: 0.47, m: "pop", ox: 150, oy: -180 }); c.burst(156, -178, 12, 48, 60, 6, { t: 0.55 }); }
  } };
  P.ship = { z: 8, p: { sails: "n" }, doc: "an old sailing ship (square sails, flag) for history and sea tales", draw(c, o) {
    const n = Math.max(1, Math.min(3, o.sails ?? 2));
    c.sil(K.poly([[-190, -30], [-150, 40], [150, 40], [200, -40], [150, -26], [-160, -22]]), { t: 0 });
    for (let i = 0; i < n; i++) { const x = (i - (n - 1) / 2) * 130; c.sil(K.rect(x - 4, -380, 8, 360), { t: 0.1 + i * 0.05 }); c.cutf(K.poly([[x - 64, -330], [x + 64, -330], [x + 56, -140], [x - 56, -140]]), { t: 0.18 + i * 0.05 }); c.b(x - 50, -290, x + 50, -290, 5, { t: 0.3 }, c.BLOCK); c.b(x - 46, -230, x + 46, -230, 5, { t: 0.32 }, c.BLOCK); c.b(x - 42, -180, x + 42, -180, 5, { t: 0.34 }, c.BLOCK); }
    c.accf(K.poly([[0, -380], [58, -366], [0, -346]]), { t: 0.45, m: "grow", ox: 0, oy: -380 });
    for (let i = 0; i < 5; i++) c.cutf(K.rect(-120 + i * 52, -10, 26, 16), { t: 0.4 + i * 0.03, m: "pop", ox: -100 + i * 52, oy: 0 });
  } };

  // ---------- light ----------
  P.lantern = { z: 8, p: { glow: "b", rays: "n", h: "n" }, doc: "a hanging paper lantern with an accent body and carved light rays", draw(c, o) {
    const h = (o.h ?? 160) / 160;
    c.line(`M0 ${-260 * h}L0 ${-170 * h}`, 4, c.CUT, { t: 0 }); c.sil(K.rect(-22 * h, -176 * h, 44 * h, 14 * h), { t: 0.05 });
    c.accf(c.ell(0, -90 * h, 56 * h, 74 * h), { t: 0.1, m: "pop", ox: 0, oy: -90 * h, d: 0.3 });
    c.cutf(c.ell(-8 * h, -94 * h, 40 * h, 58 * h), { t: 0.18, m: "pop", ox: 0, oy: -90 * h, d: 0.3 });
    for (let i = -1; i <= 1; i++) c.line(`M${K.pt([-44 * h, (-90 + i * 30) * h])}Q0 ${(-90 + i * 30 + 10) * h} ${K.pt([44 * h, (-90 + i * 30) * h])}`, 4, c.BLOCK, { t: 0.25, m: "fade" });
    c.sil(K.rect(-20 * h, -18 * h, 40 * h, 12 * h), { t: 0.05 }); c.line(`M0 ${-8 * h}L0 ${20 * h}`, 4, c.CUT, { t: 0.2 });
    if (o.glow !== false) c.burst(0, -90 * h, o.rays ?? 18, 80 * h, 80 * h, 8, { t: 0.4 });
  } };
  P.candle = { z: 8, p: { h: "n", rays: "n" }, doc: "a candle with an accent flame and carved light", draw(c, o) {
    const h = o.h ?? 150;
    c.cutf(K.rect(-20, -h, 40, h), { t: 0 }); c.line(`M-8 ${-h + 14}L-8 -12`, 5, c.BLOCK, { t: 0.1 });
    c.accf(K.smooth([[0, -h - 86], [34, -h - 44], [26, -h - 6], [0, -h - 2], [-26, -h - 6], [-34, -h - 44]], true), { t: 0.2, m: "pop", ox: 0, oy: -h, d: 0.3 });
    c.cutf(K.smooth([[0, -h - 66], [16, -h - 38], [12, -h - 10], [0, -h - 6], [-12, -h - 10], [-16, -h - 38]], true), { t: 0.28, m: "pop", ox: 0, oy: -h, d: 0.25 });
    c.burst(0, -h - 40, o.rays ?? 26, 70, 90, 8, { t: 0.4 });
  } };
  P.window = { z: 7, p: { w: "n", h: "n", lit: "b", candle: "b" }, doc: "a window set in the block with carved frame; lit: true = accent pane, candle: true adds a candle on the sill", draw(c, o) {
    const w = o.w ?? 360, h = o.h ?? 440, x = -w / 2, y = -h;
    c.fill(K.rect(x - 14, y - 14, w + 28, h + 28), c.BLOCK, { t: 0 });
    if (o.lit !== false) c.accf(K.rect(x + 22 + 7, y + 22 + 5, w - 44, h - 44), { t: 0.25, m: "pop", ox: 0, oy: y + h / 2, d: 0.35 });
    c.b(x, y, x + w, y + 4, 14, { t: 0.02 }); c.b(x, y + h - 4, x + w, y + h, 14, { t: 0.04 }); c.b(x + 4, y, x, y + h, 14, { t: 0.06 }); c.b(x + w - 4, y, x + w, y + h, 14, { t: 0.08 });
    c.b(0, y + 20, 0, y + h - 20, 10, { t: 0.1 }); c.b(x + 24, y + h * 0.42, x + w - 24, y + h * 0.42, 10, { t: 0.12 }); c.cutf(K.rect(x - 28, 0, w + 56, 26), { t: 0.3 });
    if (o.candle) { c.cutf(K.rect(-18, -140, 36, 140), { t: 0.4 }); c.accf(K.smooth([[0, -218], [30, -180], [22, -146], [0, -142], [-22, -146], [-30, -180]], true), { t: 0.5, m: "pop", ox: 0, oy: -142 }); c.burst(0, -180, 22, 60, 80, 7, { t: 0.6 }); }
  } };
  P.door = { z: 7, p: { open: "b", w: "n", h: "n" }, doc: "a plank door in a wall; open: true swings it ajar and spills a wedge of accent light across the floor (a ghost-story classic)", draw(c, o) {
    const w = o.w ?? 220, h = o.h ?? 360;
    c.sil(K.rect(-w / 2 - 36, -h - 40, w + 72, h + 40), { t: 0 });
    if (o.open) {
      c.accf(K.rect(-w / 2, -h, w, h), { t: 0.12, m: "pop", ox: 0, oy: -h / 2, d: 0.3 });
      c.sil(K.poly([[-w / 2, -h], [-w / 2 + 64, -h + 26], [-w / 2 + 64, -26], [-w / 2, 0]]), { t: 0.3 });
      for (let i = 1; i < 3; i++) c.b(-w / 2 + 12 + i * 18, -h + 40, -w / 2 + 12 + i * 18, -50, 4, { t: 0.4 });
      c.accf(K.poly([[-w / 2 + 64, 0], [w / 2, 0], [w / 2 + 240, 150], [-w / 2 - 90, 150]]), { t: 0.5, m: "grow", ox: 0, oy: 0, d: 0.45 });
    } else {
      c.cutf(K.rect(-w / 2 + 6, -h + 6, w - 12, h - 6), { t: 0.1 });
      c.fill(K.rect(-w / 2 + 16, -h + 16, w - 32, h - 16), c.BLOCK, { t: 0.14 });
      for (let i = 1; i < 4; i++) c.b(-w / 2 + 16 + i * ((w - 32) / 4), -h + 24, -w / 2 + 16 + i * ((w - 32) / 4), -10, 4, { t: 0.2 + i * 0.03 });
      c.accf(c.circ(w / 2 - 40, -h * 0.45, 9), { t: 0.4, m: "pop", ox: w / 2 - 40, oy: -h * 0.45 });
    }
    c.b(-w / 2 - 20, -h - 20, w / 2 + 20, -h - 20, 6, { t: 0.1 }); for (let i = 0; i < 5; i++) c.b(-w / 2 - 28, -h + i * 70, -w / 2 - 28, -h + i * 70 + 50, 5, { t: 0.2 + i * 0.03 });
  } };
  // ---------- people and spirits ----------
  P.person = { z: 8, p: { pose: ["stand", "walk"], hat: ["cone", "hood", "none"], lantern: "b" }, doc: "a standing figure in silhouette; hat cone / hood / none; lantern: true puts an accent lantern in the hand", draw(c, o) {
    const walk = o.pose === "walk", hat = o.hat || "cone", lg = walk ? 26 : 12;
    c.sil(K.poly([[-18, -120], [-lg - 10, 0], [-lg + 20, 0], [-4, -100], [12, 0], [lg + 14, 0], [24, -120]]), { t: 0 });                          // legs
    c.sil(K.smooth([[-34, -130], [-40, -250], [-20, -292], [20, -292], [40, -250], [38, -130], [30, -100], [-28, -100]], true), { t: 0.06 });          // robe / torso
    c.sil(c.circ(0, -314, 24), { t: 0.12 });
    if (hat === "cone") c.sil(K.poly([[-58, -322], [0, -388], [58, -322]]), { t: 0.16 }); else if (hat === "hood") c.sil(K.smooth([[-34, -300], [-30, -350], [0, -372], [30, -350], [34, -300], [0, -290]], true), { t: 0.16 });
    c.cutf(K.ell(-1, -314, 12, 7), { t: 0.22 }); c.b(-22, -240, 18, -196, 5, { t: 0.2 }); c.b(-18, -180, 22, -150, 5, { t: 0.22 });
    c.line("M30 -250L58 -190", 14, c.BLOCK, { t: 0.1 });
    if (o.lantern) { c.line("M58 -190L58 -170", 3, c.CUT, { t: 0.3 }); c.accf(c.ell(58, -148, 16, 22), { t: 0.34, m: "pop", ox: 58, oy: -148 }); c.cutf(c.ell(56, -149, 9, 14), { t: 0.38, m: "pop", ox: 58, oy: -148 }); c.burst(58, -148, 10, 34, 40, 5, { t: 0.45 }); }
  } };
  P.crowd = { z: 8, p: { n: "n", w: "n" }, doc: "a crowd of heads and shoulders, two rows (n people over w)", draw(c, o) {
    const n = o.n ?? 9, w = o.w ?? 700;
    for (let row = 0; row < 2; row++) for (let i = 0; i < n; i++) { const k = row ? 1.15 : 0.82, x = (i / Math.max(1, n - 1) - 0.5) * w + (row ? 28 : 0) + (c.R() - 0.5) * 20, y = row ? 20 : -26, t = (row * n + i) * 0.04;
      c.sil(K.smooth([[x - 44 * k, y + 60], [x - 38 * k, y - 20], [x - 18 * k, y - 40], [x + 18 * k, y - 40], [x + 38 * k, y - 20], [x + 44 * k, y + 60]], true), { t }); c.sil(c.circ(x, y - 66 * k, 24 * k), { t: t + 0.03 }); if (c.R() < 0.4) c.b(x - 20 * k, y - 10, x + 8 * k, y + 30, 4, { t: t + 0.06 }); }
  } };
  P.ghost = { z: 8, p: { eyes: ["hollow", "glow"], arms: "b" }, doc: "a sheet-like ghost, pale with hollow eyes and a ragged hem (eyes: glow prints them in the accent plate)", draw(c, o) {
    const R = c.R, body = [[-60, 0], [-54, -110], [-62, -190], [-44, -256], [0, -290], [44, -256], [62, -190], [54, -110], [60, 0]], hem = [];
    for (let i = 0; i <= 8; i++) hem.push([60 - i * 15, (i % 2 ? 22 : -4) + (R() - 0.5) * 6]);
    c.cutf(K.poly([...body.slice(0, 1), ...body.slice(1, 9), ...hem]), { t: 0, d: 0.5 });
    if (o.arms !== false) { c.cutf(K.smooth([[-56, -170], [-110, -140], [-130, -96], [-100, -110], [-70, -130]], true), { t: 0.15 }); c.cutf(K.smooth([[56, -170], [108, -150], [122, -110], [96, -122], [68, -134]], true), { t: 0.17 }); }
    const eye = o.eyes === "glow" ? c.ACC : c.BLOCK;
    c.fill(c.ell(-20, -224, 11, 20), eye, { t: 0.3, m: "pop", ox: -20, oy: -224 }); c.fill(c.ell(20, -224, 11, 20), eye, { t: 0.32, m: "pop", ox: 20, oy: -224 }); c.fill(c.ell(0, -184, 9, 14), c.BLOCK, { t: 0.34, m: "pop", ox: 0, oy: -184 });
    for (let i = 0; i < 6; i++) c.b(-40 + i * 16 + (R() - 0.5) * 6, -150 + R() * 40, -44 + i * 16, -30 - R() * 30, 3.2, { t: 0.2 + i * 0.03 }, c.BLOCK);
  } };
  P.spirit = { z: 8, p: {}, doc: "a long-haired spirit seen from behind: black hair to the hem, pale dress", draw(c) {
    const R = c.R;
    c.cutf(K.poly([[-46, -2], [-36, -150], [-30, -250], [30, -250], [36, -150], [46, -2], [30, 10], [10, -4], [-10, 8], [-30, -4]]), { t: 0 });
    c.sil(K.smooth([[-34, -264], [-52, -190], [-60, -80], [-52, 2], [-30, -70], [-24, -240]], true), { t: 0.1 }); c.sil(K.smooth([[34, -264], [52, -190], [62, -80], [54, 4], [30, -70], [24, -240]], true), { t: 0.12 });
    c.sil(c.circ(0, -290, 30), { t: 0.16 }); c.sil(K.smooth([[-30, -290], [-34, -340], [0, -352], [34, -340], [30, -290], [0, -262]], true), { t: 0.18 });
    for (let i = 0; i < 7; i++) c.b(-20 + i * 7, -100 - R() * 120, -22 + i * 7, -6, 3, { t: 0.2 + i * 0.02 }, c.BLOCK);
    for (let i = 0; i < 8; i++) c.b(-40 + R() * 80, -320 + R() * 10, -50 + R() * 100, -120 + R() * 60, 3.4, { t: 0.25 + i * 0.02 });
  } };
  P.mask = { z: 8, p: { mood: ["calm", "grim", "smile"], warm: "b" }, doc: "a large carved theatre mask: slit eyes, brows, nose line, mouth (mood calm / grim / smile; warm: true prints the accent plate on the cheeks)", draw(c, o) {
    const m = o.mood || "calm";
    c.sil(K.smooth([[-92, -250], [-98, -140], [-76, -50], [-30, 6], [0, 18], [30, 6], [76, -50], [98, -140], [92, -250], [50, -330], [0, -344], [-50, -330]], true), { t: 0, d: 0.5 });
    c.cutf(K.smooth([[-84, -246], [-88, -142], [-68, -56], [-28, -8], [0, 4], [28, -8], [68, -56], [88, -142], [84, -246], [46, -318], [0, -330], [-46, -318]], true), { t: 0.08, d: 0.4 });
    if (o.warm) { c.accf(c.ell(-52, -118, 26, 20), { t: 0.3, m: "pop", ox: -52, oy: -118 }); c.accf(c.ell(52, -118, 26, 20), { t: 0.32, m: "pop", ox: 52, oy: -118 }); }
    const ey = m === "grim" ? [[-62, -214], [-18, -196]] : [[-62, -204], [-18, -208]];
    c.fill(K.poly([[-66, -200], ey[0], ey[1], [-14, -198], [-40, -186]]), c.BLOCK, { t: 0.2 }); c.fill(K.poly([[66, -200], [-ey[0][0], ey[0][1]], [-ey[1][0], ey[1][1]], [14, -198], [40, -186]]), c.BLOCK, { t: 0.22 });
    c.b(-82, m === "grim" ? -246 : -236, -14, m === "grim" ? -222 : -240, 9, { t: 0.18 }, c.BLOCK); c.b(82, m === "grim" ? -246 : -236, 14, m === "grim" ? -222 : -240, 9, { t: 0.2 }, c.BLOCK);
    c.line("M0 -190L-6 -116Q0 -100 12 -114", 6, c.BLOCK, { t: 0.26, m: "fade" });
    c.line(m === "smile" ? "M-48 -60Q0 -22 48 -60" : m === "grim" ? "M-46 -44Q0 -66 46 -44" : "M-44 -52Q0 -40 44 -52", 7, c.BLOCK, { t: 0.3, m: "fade" });
    for (let i = 0; i < 6; i++) { c.b(-80 + i * 6, -100 + i * 4, -50 + i * 6, -70 + i * 6, 4, { t: 0.34 + i * 0.02 }, c.BLOCK); c.b(80 - i * 6, -100 + i * 4, 50 - i * 6, -70 + i * 6, 4, { t: 0.34 + i * 0.02 }, c.BLOCK); }
  } };

  // ---------- things ----------
  P.scroll = { z: 8, p: { w: "n", h: "n" }, doc: "an unrolled scroll with lines of carved writing", draw(c, o) {
    const w = o.w ?? 420, h = o.h ?? 300;
    c.sil(c.rect(-w / 2 - 26, -h, 26, h), { t: 0 }); c.sil(c.rect(w / 2, -h, 26, h), { t: 0.03 });
    c.cutf(K.rect(-w / 2, -h + 14, w, h - 28), { t: 0.08, d: 0.4 });
    for (let i = 0; i < Math.floor((h - 70) / 32); i++) c.b(-w / 2 + 30, -h + 54 + i * 32, w / 2 - 30 - c.R() * 120, -h + 54 + i * 32, 8, { t: 0.2 + i * 0.05 }, c.BLOCK);
    c.accf(K.circ(w / 2 - 66, -50, 24), { t: 0.5, m: "pop", ox: w / 2 - 66, oy: -50 });
  } };
  P.stone = { z: 8, p: { h: "n" }, doc: "a carved stone stele with inscription lines", draw(c, o) {
    const h = o.h ?? 300;
    c.sil(K.smooth([[-70, 0], [-70, -h * 0.74], [-48, -h * 0.94], [0, -h], [48, -h * 0.94], [70, -h * 0.74], [70, 0]]), { t: 0 });
    c.cutf(K.circ(0, -h * 0.76, 20), { t: 0.12, m: "pop", ox: 0, oy: -h * 0.76 });
    for (let i = 0; i < 5; i++) c.b(-44, -h * 0.58 + i * 32, 44 - c.R() * 20, -h * 0.58 + i * 32, 6, { t: 0.2 + i * 0.05 });
    c.b(-100, 6, 100, 6, 5, { t: 0.3 });
  } };

  // ---------- marks, ornaments and map parts (used by the scene types, also free to place) ----------
  P.frame = { z: 1, p: { w: "n", h: "n" }, doc: "a carved double border with corner notches (centred)", draw(c, o) {
    const w = o.w ?? 820, h = o.h ?? 900, x = -w / 2, y = -h / 2;
    for (const [i, wd] of [[0, 9], [26, 4]]) { const a = x + i, b = y + i, ww = w - 2 * i, hh = h - 2 * i;
      c.b(a, b, a + ww, b, wd, { t: i * 0.01 }); c.b(a + ww, b, a + ww, b + hh, wd, { t: 0.08 + i * 0.01 }); c.b(a + ww, b + hh, a, b + hh, wd, { t: 0.16 + i * 0.01 }); c.b(a, b + hh, a, b, wd, { t: 0.24 + i * 0.01 }); }
    for (const [cx, cy] of [[x + 54, y + 54], [x + w - 54, y + 54], [x + 54, y + h - 54], [x + w - 54, y + h - 54]]) c.accf(K.poly([[cx, cy - 16], [cx + 16, cy], [cx, cy + 16], [cx - 16, cy]]), { t: 0.4, m: "pop", ox: cx, oy: cy });
  } };
  P.rule = { z: 2, p: { w: "n" }, doc: "a carved divider line with a diamond in the middle (centred)", draw(c, o) {
    const w = o.w ?? 420;
    c.b(-w / 2, 0, -22, 0, 6, { t: 0 }); c.b(w / 2, 0, 22, 0, 6, { t: 0.05 });
    c.accf(K.poly([[0, -14], [14, 0], [0, 14], [-14, 0]]), { t: 0.2, m: "pop", ox: 0, oy: 0 });
  } };
  P.line = { z: 2, p: { dx: "n", dy: "n", w: "n", warm: "b" }, doc: "a straight carved line from the origin by (dx, dy)", draw(c, o) { c.b(0, 0, o.dx ?? 300, o.dy ?? 0, o.w ?? 8, { t: 0, d: 0.5 }, o.warm ? c.ACC : c.CUT); } };
  P.dot = { z: 4, p: { r: "n", warm: "b" }, doc: "a round marker (a node on a line, a place); warm: true = accent plate", draw(c, o) {
    const r = o.r ?? 22; c.cutf(c.circ(0, 0, r + 7), { t: 0, m: "pop", d: 0.25, ox: 0, oy: 0 }); c.fill(c.circ(0, 0, r), o.warm ? c.ACC : c.BLOCK, { t: 0.08, m: "pop", d: 0.25, ox: 0, oy: 0 });
  } };
  P.mark = { z: 4, p: { r: "n", warm: "b" }, doc: "an X mark (the place, the spot)", draw(c, o) {
    const r = o.r ?? 30, col = o.warm === false ? c.CUT : c.ACC;
    c.b(-r, -r, r, r, 12, { t: 0 }, col); c.b(r, -r, -r, r, 12, { t: 0.08 }, col);
  } };
  P.compass = { z: 4, p: { r: "n" }, doc: "a carved compass rose (N marked)", draw(c, o) {
    const r = o.r ?? 70;
    c.line(K.circ(0, 0, r), 4, c.CUT, { t: 0, m: "fade", d: 0.4 });
    c.cutf(K.poly([[0, -r * 1.25], [r * 0.2, 0], [0, r * 0.25], [-r * 0.2, 0]]), { t: 0.1 });
    c.accf(K.poly([[0, -r * 1.25], [r * 0.2, -r * 0.1], [-r * 0.2, -r * 0.1]]), { t: 0.2, m: "pop", ox: 0, oy: -r });
    c.b(-r * 0.9, 0, r * 0.9, 0, 5, { t: 0.15 }); c.b(0, r * 0.4, 0, r * 1.0, 6, { t: 0.18 });
  } };
  P.land = { z: 3, p: { shape: ["island", "coast", "river"], w: "n", h: "n" }, doc: "a carved landmass for map plates: island (a blob), coast (land along the left edge), river (a winding river across)", draw(c, o) {
    const R = c.R, w = o.w ?? 760, h = o.h ?? 800, sh = o.shape || "island";
    if (sh === "island") {
      const n = 22, pts = []; for (let i = 0; i < n; i++) { const a = (i / n) * PI * 2, k = 0.78 + 0.22 * Math.sin(a * 3 + 1) + (R() - 0.5) * 0.14; pts.push([Math.cos(a) * (w / 2) * k, Math.sin(a) * (h / 2) * k]); }
      c.cutf(K.smooth(pts, true), { t: 0, d: 0.6 }); c.fill(K.smooth(pts.map(([x, y]) => [x * 0.94, y * 0.94]), true), c.BLOCK, { t: 0.1, d: 0.5 });
      for (let i = 0; i < 26; i++) { const a = R() * PI * 2, rr = R() * 0.7, x = Math.cos(a) * w * 0.4 * rr, y = Math.sin(a) * h * 0.4 * rr; c.b(x, y, x + 50 + R() * 90, y + (R() - 0.5) * 20, 4, { t: 0.2 + i * 0.02 }); }
    } else if (sh === "coast") {
      const pts = [[-w / 2, -h / 2]]; for (let i = 0; i <= 12; i++) pts.push([-w / 2 + w * (0.38 + 0.18 * Math.sin(i * 0.9 + 2) + (R() - 0.5) * 0.08), -h / 2 + (i / 12) * h]); pts.push([-w / 2, h / 2]);
      c.cutf(K.poly(pts), { t: 0, d: 0.6 }); c.fill(K.poly(pts.map(([x, y]) => [x - 8, y])), c.BLOCK, { t: 0.1, d: 0.5 });
      for (let i = 0; i < 30; i++) { const y = -h / 2 + R() * h, x = -w / 2 + R() * w * 0.2; c.b(x, y, x + 40 + R() * 100, y + (R() - 0.5) * 12, 4, { t: 0.2 + i * 0.02 }); }
    } else {
      c.cutf(K.rect(-w / 2, -h / 2, w, h), { t: 0, d: 0.4 }); c.fill(K.rect(-w / 2 + 8, -h / 2 + 8, w - 16, h - 16), c.BLOCK, { t: 0.05, d: 0.4 });
      const pts = []; for (let i = 0; i <= 10; i++) pts.push([-w * 0.45 + (i / 10) * w * 0.9, Math.sin(i * 0.8 + 0.5) * h * 0.28]);
      c.line(K.smooth(pts), 34, c.CUT, { t: 0.2, m: "fade", d: 0.6 }); c.line(K.smooth(pts), 14, c.BLOCK, { t: 0.3, m: "fade", d: 0.5 });
    }
  } };
  P.route = { z: 5, p: { pts: "pts", warm: "b" }, doc: "a dotted route through points (frame coordinates; place it at x 0, y 0, s 1) with an arrowhead", draw(c, o) {
    const pts = o.pts || [[300, 900], [540, 700], [760, 560]], sm = K.smooth(pts), col = o.warm === false ? c.CUT : c.ACC; let n = 0;
    for (let i = 0; i < pts.length - 1; i++) { const [a, b] = [pts[i], pts[i + 1]], L = Math.hypot(b[0] - a[0], b[1] - a[1]), k = Math.floor(L / 34); for (let j = 0; j < k; j++) { const t = (j + 0.5) / k, x = a[0] + (b[0] - a[0]) * t, y = a[1] + (b[1] - a[1]) * t; c.put(`<circle cx="${c.X(x)}" cy="${c.Y(y)}" r="${6 * c.s}" fill="${col}"/>`, { t: n++ * 0.035, m: "pop", d: 0.15, ox: x, oy: y }); } }
    const e = pts[pts.length - 1], p = pts[pts.length - 2], a = Math.atan2(e[1] - p[1], e[0] - p[0]);
    c.fill(K.poly([[e[0] + Math.cos(a) * 26, e[1] + Math.sin(a) * 26], [e[0] + Math.cos(a + 2.5) * 22, e[1] + Math.sin(a + 2.5) * 22], [e[0] + Math.cos(a - 2.5) * 22, e[1] + Math.sin(a - 2.5) * 22]]), col, { t: n * 0.035 + 0.1, m: "pop", ox: e[0], oy: e[1] });
    void sm;
  } };
  P.rings = { z: 2, p: { n: "n", r0: "n", step: "n" }, doc: "concentric broken carved rings around the origin (light, ripples, sound)", draw(c, o) {
    for (let k = 0; k < (o.n ?? 5); k++) { const rad = (o.r0 ?? 90) + k * (o.step ?? 40), segs = 4 + Math.floor(c.R() * 3);
      for (let sg = 0; sg < segs; sg++) { const a0 = c.R() * PI * 2, da = 0.35 + c.R() * 0.5, wd = 3.5 + k * 0.5; c.cutf(K.poly([...K.arcPts(0, 0, rad, a0, a0 + da, 7), ...K.arcPts(0, 0, rad + wd, a0, a0 + da, 7).reverse()]), { t: k * 0.12 + c.R() * 0.2, d: 0.25, m: "pop", ox: 0, oy: 0 }); } }
  } };
  P.quotemark = { z: 4, p: { warm: "b" }, doc: "a big carved pair of opening quotation marks (centred)", draw(c, o) {
    for (const dx of [-46, 46]) { c.fill(K.smooth([[dx - 36, 20], [dx - 40, -30], [dx - 4, -66], [dx + 18, -50], [dx - 6, -26], [dx + 18, -20], [dx + 22, 24], [dx - 8, 36]], true), o.warm === false ? c.CUT : c.ACC, { t: dx > 0 ? 0.1 : 0, m: "pop", ox: dx, oy: 0, d: 0.3 }); }
  } };

  K.PIECES = P;
})((typeof window !== "undefined" ? (window.WCK = window.WCK || {}) : {}));
// genhaha:60dfda321e59
