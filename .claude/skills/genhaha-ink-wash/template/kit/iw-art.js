// iw-art.js — the ink-wash PARTS library: 38 named pieces painted with the brush engine (iw-ink.js), no images, no fonts.
//   IWART.PARTS[name] = { g: group, z: default depth (0 far · 1 mid · 2 near), anim: moves with time, draw(L, x, y, s, o) }
//   (x, y) = the anchor in world pixels (bottom centre of the piece, or its centre for sky pieces), s = scale (1 ≈ the nominal size below),
//   o = { k: ink depth 0..1 (from z when absent), seed, flip: mirror, t: seconds (animated pieces), red: the one vermilion accent (sun, plum, lotus, figure) }
//   L = { wet, dry, acc, count, limit }: two ink layers (wet bleeds in the compositor, dry keeps bristle tracks) + an untinted accent layer for red.
// Special names handled by the player, not drawn here: "mist" (paper-tone band), "seal" (vermilion seal overlay).
(function () {
  "use strict";
  const { rng, clamp, lerp, brush, mass, dot, ellipse, inkCol, rgba, VERMILION, noise1 } = window.IWINK;
  const LD = window.IWLAND, CR = window.IWCREAT;
  const map = (x, y, s, f) => (p) => [x + p[0] * s * f, y + p[1] * s];
  const B = (L, pts, o) => brush(L, pts, Object.assign({ tin: 0.08, tout: 0.4, tipEnd: 0.1, ref: 300 }, o));
  const red = (L, fn) => { if (L.acc) { L.acc.save(); fn(L.acc); L.acc.restore(); } };
  const arcPts = (cx, cy, rx, ry, a0, a1, n = 24) => { const p = []; for (let i = 0; i <= n; i++) { const a = a0 + ((a1 - a0) * i) / n; p.push([cx + Math.cos(a) * rx, cy + Math.sin(a) * ry]); } return p; };

  // --- one bamboo culm: segments are loaded strokes with a gap at each node, a dark node tick, "个"-pattern leaves on the upper nodes
  function culm(L, P, s, h, lean, k, seed, leaves = true) {
    const r = rng(seed * 7 + 3), segs = 6 + Math.floor(r() * 3), at = (u) => [lean * u * u, -h * u];
    for (let j = 0; j < segs; j++) {
      const u0 = j / segs + 0.012, u1 = (j + 1) / segs - 0.012, w = 26 * (1 - j * 0.045);
      B(L, [P(at(u0)), P(at((u0 + u1) / 2)), P(at(u1))], { w: w * s, a: 0.42 + 0.45 * k, dry: 0.22, load: 0.85, side: j % 2 ? 1 : -1, n: 12, seed: seed * 31 + j, tin: 0.02, tout: 0.05, tipEnd: 0.85, blunt: true, wet: 0.3 });
      if (j < segs - 1) { const q = at(u1 + 0.012); B(L, [P([q[0] - 16, q[1] + 2]), P([q[0], q[1] - 3]), P([q[0] + 16, q[1] + 1])], { w: 7 * s, a: 0.9, dry: 0.3, n: 4, seed: seed * 37 + j, tin: 0.1, tout: 0.3, body: false }); }
      if (leaves && j >= Math.floor(segs * 0.45) && r() < 0.85) {
        const q = at(u1 + 0.012), dir = r() < 0.5 ? -1 : 1, tw = [q[0] + dir * (60 + 50 * r()), q[1] - 40 - 30 * r()];
        B(L, [P(q), P([(q[0] + tw[0]) / 2, (q[1] + tw[1]) / 2 + 4]), P(tw)], { w: 5 * s, a: 0.8, dry: 0.35, n: 4, seed: seed * 41 + j, tin: 0.05, tout: 0.4, body: false });
        const nl = 3 + Math.floor(r() * 2);
        for (let i = 0; i < nl; i++) {
          const an = -0.3 + 0.85 * (i / Math.max(1, nl - 1)) + (r() - 0.5) * 0.25, len = 160 + 80 * r();
          const tip = [tw[0] + dir * Math.cos(an) * len, tw[1] + Math.sin(an) * len * 0.7 + 14];
          const mid = [(tw[0] + tip[0]) / 2, (tw[1] + tip[1]) / 2 - 8];
          B(L, [P(tw), P(mid), P(tip)], { w: 19 * s, a: 0.62 + 0.3 * k, dry: 0.18, load: 0.55, side: 1, n: 9, seed: seed * 53 + j * 7 + i, tin: 0.3, tout: 0.62, tipEnd: 0.02, wet: 0.3, press: (u) => 0.55 + 0.45 * Math.sin(Math.PI * Math.min(1, u * 1.15)) });
        }
      }
    }
  }
  // a standing / walking xieyi figure: pale robe mass + two loaded strokes, burnt-ink limbs, a hat. u = walk phase (null = still)
  function person(L, P, s, k, seed, u, kind) {
    const sw = u == null ? 0 : Math.sin(u * Math.PI * 2), bob = u == null ? 0 : Math.abs(Math.cos(u * Math.PI * 2)) * 4;
    const hip = [0, -95 - bob];
    B(L, [P(hip), P([-10 + 26 * sw, -48]), P([-6 + 40 * sw, -2])], { w: 8 * s, a: 0.88 * k + 0.1, dry: 0.25, n: 4, seed: seed + 1, tin: 0.1, tout: 0.2, tipEnd: 0.4, body: false });
    B(L, [P(hip), P([10 - 26 * sw, -48]), P([6 - 40 * sw, -2])], { w: 8 * s, a: 0.7 * k + 0.1, dry: 0.3, n: 4, seed: seed + 2, tin: 0.1, tout: 0.2, tipEnd: 0.4, body: false });
    const sh = [4, -205 - bob], robe = [[sh[0] - 26, sh[1]], [sh[0] + 24, sh[1] + 2], [36 - 8 * sw, -58 - bob], [-36 - 8 * sw, -58 - bob]];
    mass(L, robe.map(P), { a: 0.32 * k + 0.05, a2: 0.18 * k, soft: 3, jit: 2.5, seed: seed + 3, col: inkCol(0.5) });
    B(L, [P([sh[0] - 24, sh[1] + 4]), P([-28, -120 - bob]), P([-36 - 8 * sw, -58 - bob])], { w: 10 * s, a: 0.85 * k + 0.1, dry: 0.3, load: 0.8, side: 1, n: 8, seed: seed + 4, tin: 0.06, tout: 0.2, tipEnd: 0.3, wet: 0.3 });
    B(L, [P([sh[0] + 22, sh[1] + 4]), P([28, -120 - bob]), P([36 - 8 * sw, -58 - bob])], { w: 8 * s, a: 0.6 * k + 0.1, dry: 0.4, load: 0.8, side: -1, n: 7, seed: seed + 5, tin: 0.06, tout: 0.2, tipEnd: 0.3, wet: 0.3 });
    const hd = [8, -222 - bob];
    mass(L, ellipse(...P(hd), 12 * s, 13 * s, 0, 12), { a: 0.14 * k + 0.04, soft: 1.5, jit: 1, seed: seed + 6, col: inkCol(0.4) });
    if (kind !== "bare") {
      const hat = [[hd[0] + 2, hd[1] - 46], [hd[0] - 44, hd[1] - 4], [hd[0] + 46, hd[1] - 3]];
      mass(L, hat.map(P), { a: 0.55 * k + 0.1, a2: 0.32 * k, soft: 2, jit: 1.5, seed: seed + 7, col: inkCol(0.7) });
      B(L, [P([hd[0] - 46, hd[1] - 4]), P([hd[0], hd[1] - 9]), P([hd[0] + 48, hd[1] - 3])], { w: 6 * s, a: 0.9, dry: 0.3, load: 0.7, side: 1, n: 4, seed: seed + 8, tin: 0.05, tout: 0.15, tipEnd: 0.3, blunt: true });
    }
    // arm + staff (the staff swings a little with the walk)
    const hand = [34 + 6 * sw, -132 - bob];
    B(L, [P([sh[0] + 14, sh[1] + 12]), P([30, -165 - bob]), P(hand)], { w: 6 * s, a: 0.85 * k + 0.1, dry: 0.2, n: 4, seed: seed + 9, tin: 0.1, tout: 0.2, tipEnd: 0.5, body: false });
    if (kind !== "bare") B(L, [P([hand[0] - 4, hand[1] - 70]), P([hand[0] + 6 + 10 * sw, -60]), P([hand[0] + 14 + 22 * sw, 0])], { w: 6 * s, a: 0.85, dry: 0.25, load: 0.6, side: 1, n: 4, seed: seed + 10, tin: 0.04, tout: 0.1, tipEnd: 0.6 });
  }
  function roof(L, P, s, w, y, k, seed) {
    mass(L, [[-w * 0.92, y], [-w * 0.55, y - 46], [w * 0.55, y - 46], [w * 0.92, y]].map(P), { a: 0.4 * k + 0.08, a2: 0.2 * k, soft: 2, jit: 2, seed, col: inkCol(0.6) });
    B(L, [P([-w * 1.08, y - 22]), P([-w * 0.9, y + 2]), P([0, y + 6]), P([w * 0.9, y + 2]), P([w * 1.08, y - 22])], { w: 11 * s, a: 0.85 * k + 0.12, dry: 0.3, load: 0.8, side: 1, n: 9, seed: seed + 1, tin: 0.04, tout: 0.25, tipEnd: 0.15 });
    B(L, [P([-w * 0.55, y - 46]), P([0, y - 50]), P([w * 0.55, y - 46])], { w: 8 * s, a: 0.8 * k + 0.12, dry: 0.35, n: 6, seed: seed + 2, tin: 0.05, tout: 0.2, blunt: true });
  }
  function birdShape(L, P, s, k, seed, t) {
    const ph = Math.sin(t * Math.PI * 2 * 2.2 + seed), up = -26 * ph;
    B(L, [P([-6, 0]), P([-40, -12 + up * 0.6]), P([-86, 6 + up])], { w: 9 * s, a: 0.85 * k + 0.1, dry: 0.25, load: 0.6, side: 1, n: 5, seed: seed + 1, tin: 0.05, tout: 0.6, tipEnd: 0.05 });
    B(L, [P([6, 0]), P([40, -12 + up * 0.6]), P([84, 4 + up])], { w: 9 * s, a: 0.85 * k + 0.1, dry: 0.25, load: 0.6, side: -1, n: 5, seed: seed + 2, tin: 0.05, tout: 0.6, tipEnd: 0.05 });
    B(L, [P([-14, 2]), P([4, 4]), P([22, 0])], { w: 10 * s, a: 0.9, dry: 0.2, n: 4, seed: seed + 3, tin: 0.2, tout: 0.3, tipEnd: 0.4 });
  }

  const PARTS = {
    // ---------- land & water
    peak: { g: "land", depth: 0, draw(L, x, y, s, o) { LD.peak(L, { cx: x, top: y - 720 * s, base: y, hw: 250 * s * (o.wide || 1), lean: 30 * s * (o.flip ? -1 : 1), k: o.k, seed: o.seed, cun: Math.round(3 + 7 * o.k), moss: o.k > 0.4 ? 8 : 0, sh: o.flip ? -1 : 1, p: 1.1 }); } },
    range: { g: "land", depth: 0, draw(L, x, y, s, o) {
      const r = rng(o.seed * 5 + 1), pts = [], n = 18, w = 520 * s * (o.wide || 1);
      for (let i = 0; i <= n; i++) { const u = i / n; pts.push([x - w + 2 * w * u, y - s * (60 + 170 * Math.sin(Math.PI * u) * (0.55 + 0.45 * noise1(o.seed, u * 5)) + 30 * r())]); }
      mass(L, pts.concat([[x + w, y + 30 * s], [x - w, y + 30 * s]]), { a: 0.22 * o.k + 0.06, a2: 0, g: [0, y - 240 * s, 0, y + 30 * s], soft: 6, jit: 3, seed: o.seed + 2, col: inkCol(0.3 + 0.4 * o.k) });
      B(L, pts.slice(2, n - 1), { w: 7 * s, a: 0.2 + 0.5 * o.k, dry: 0.45, load: 0.7, side: 1, n: 8, seed: o.seed + 3, tin: 0.05, tout: 0.4, ref: 600, wet: 0.2 });
    } },
    rock: { g: "land", depth: 2, draw(L, x, y, s, o) { LD.rock(L, { x, y, w: 300 * s * (o.wide || 1), h: 110 * s, k: o.k, seed: o.seed }); } },
    cliff: { g: "land", depth: 2, draw(L, x, y, s, o) {
      const f = o.flip ? -1 : 1, P = map(x, y, s, f), r = rng(o.seed);
      const edge = [[-40, 0], [-60, -160], [-20, -330], [-70, -520], [-10, -700], [60, -760]];
      const back = [[300, -700], [200, -520], [290, -340], [180, -160], [260, 0]], pe = P([-40, 0]), pb = P([300, 0]);
      mass(L, edge.concat(back).map(P), { a: 0.32 * o.k + 0.06, a2: 0.0, g: [pe[0], 0, pb[0], 0], soft: 8, jit: 6, seed: o.seed + 1, col: inkCol(0.6) });
      B(L, edge.map(P), { w: 16 * s, a: 0.5 + 0.4 * o.k, dry: 0.35, load: 0.85, side: f, n: 14, seed: o.seed + 2, tin: 0.04, tout: 0.3, ref: 600 });
      for (let i = 0; i < 9; i++) { const yy = -60 - 640 * r(), xx = 10 + 180 * r(); B(L, [P([xx, yy]), P([xx + 30, yy + 70 + 60 * r()])], { w: 7 * s, a: 0.5 * o.k + 0.1, dry: 0.75, n: 6, seed: o.seed * 9 + i, body: false }); }
      for (let i = 0; i < 10; i++) dot(L, ...P([-20 + 60 * r(), -700 * r()]), (2 + 2.5 * r()) * s, { a: 0.9, seed: o.seed * 3 + i, layer: "wet" });
    } },
    water: { g: "land", depth: 1, draw(L, x, y, s, o) { LD.streaks(L, x - 460 * s, x + 460 * s, y - 40 * s, y + 40 * s, 7, o.seed, 0.1 + 0.18 * o.k); } },
    ripple: { g: "land", depth: 2, draw(L, x, y, s, o) { LD.ring(L, x, y, 90 * s, 0.3 + 0.2 * o.k, o.seed); LD.ring(L, x, y, 150 * s, 0.18 + 0.1 * o.k, o.seed + 1); } },
    waterfall: { g: "land", depth: 1, draw(L, x, y, s, o) {
      const P = map(x, y, s, 1), r = rng(o.seed);
      for (let i = 0; i < 16; i++) { const xx = -60 + 120 * r(); B(L, [P([xx, -700]), P([xx + (r() - 0.5) * 10, -350]), P([xx + (r() - 0.5) * 16, -20])], { w: (4 + 4 * r()) * s, a: 0.25 + 0.25 * o.k, dry: 0.85, n: 5, seed: o.seed * 7 + i, tin: 0.1, tout: 0.3, ref: 800, body: false }); }
      for (const sd of [-1, 1]) { const ed = [[sd * 80, -720], [sd * 100, -520], [sd * 76, -300], [sd * 104, -120], [sd * 90, 0]];
        mass(L, ed.concat([[sd * 300, 0], [sd * 260, -400], [sd * 300, -720]]).map(P), { a: 0.3 * o.k + 0.06, a2: 0, g: [x + sd * 80 * s, 0, x + sd * 300 * s, 0], soft: 6, jit: 5, seed: o.seed + 3 + sd, col: inkCol(0.6) });
        B(L, ed.map(P), { w: 13 * s, a: 0.45 + 0.4 * o.k, dry: 0.35, load: 0.85, side: -sd, n: 12, seed: o.seed + 5 + sd, tin: 0.04, tout: 0.3, ref: 600 }); }
      LD.rock(L, { x: x - 40 * s, y: y + 10 * s, w: 180 * s, h: 60 * s, k: o.k, seed: o.seed + 9 });
      for (let i = 0; i < 14; i++) dot(L, ...P([-90 + 180 * r(), -10 - 40 * r()]), (2 + 3 * r()) * s, { a: 0.25, seed: o.seed + 20 + i });
    } },
    path: { g: "land", depth: 2, draw(L, x, y, s, o) {
      const f = o.flip ? -1 : 1, P = map(x, y, s, f), c = (u) => [Math.sin(u * 3.2) * 160 * (1 - u * 0.6), -900 * u], wd = (u) => 150 * (1 - u * 0.85);
      for (const side of [-1, 1]) { const pts = []; for (let i = 0; i <= 10; i++) { const u = i / 10, q = c(u); pts.push(P([q[0] + side * wd(u), q[1]])); } B(L, pts, { w: 9 * s, a: 0.35 + 0.3 * o.k, dry: 0.7, n: 7, seed: o.seed + (side > 0 ? 1 : 2), tin: 0.05, tout: 0.6, ref: 800, body: false }); }
    } },
    // ---------- plants
    bamboo: { g: "plants", depth: 2, draw(L, x, y, s, o) {
      const r = rng(o.seed * 3 + 7), n = o.n || 3;
      for (let i = 0; i < n; i++) { const bx = x + (i - (n - 1) / 2) * 74 * s + (r() - 0.5) * 30 * s, P = map(bx, y, s, o.flip ? -1 : 1); culm(L, P, s, 900 * (0.72 + 0.4 * r()), (r() - 0.5) * 120, o.k, o.seed * 11 + i); }
    } },
    shoot: { g: "plants", depth: 2, draw(L, x, y, s, o) {
      const P = map(x, y, s, 1), r = rng(o.seed), h = 190 * (o.tall || 1);
      mass(L, [[-44, 0], [-30, -h * 0.5], [6, -h], [30, -h * 0.5], [44, 0]].map(P), { a: 0.14 * o.k + 0.05, a2: 0.08, soft: 3, jit: 2, seed: o.seed, col: inkCol(0.4) });
      for (let i = 0; i < 6; i++) { const sd = i % 2 ? 1 : -1, y0 = -h * (0.02 + i * 0.15), wd = 44 * (1 - i * 0.15); B(L, [P([sd * wd, y0 + 6]), P([sd * wd * 0.35, y0 - 30]), P([sd * -wd * 0.15 + 4 * i, y0 - 58 - 6 * r()])], { w: 12 * s * (1 - i * 0.1), a: 0.55 + 0.35 * o.k, dry: 0.35, load: 0.85, side: sd, n: 8, seed: o.seed * 5 + i, tin: 0.06, tout: 0.7, tipEnd: 0.03 }); }
      B(L, [P([4, -h * 0.86]), P([10, -h * 0.97]), P([18, -h * 1.06])], { w: 7 * s, a: 0.85, dry: 0.3, n: 4, seed: o.seed + 8, tin: 0.1, tout: 0.7, tipEnd: 0.02 });
      B(L, [P([-70, 4]), P([0, 0]), P([70, 5])], { w: 8 * s, a: 0.5, dry: 0.6, n: 6, seed: o.seed + 9, body: false });
    } },
    pine: { g: "plants", depth: 2, draw(L, x, y, s, o) {
      const f = o.flip ? -1 : 1, P = map(x, y, s, f), r = rng(o.seed * 5 + 2), tr = [[0, 0], [-20, -160], [30, -330], [10, -470], [60, -580]];
      B(L, tr.map(P), { w: 34 * s, a: 0.55 + 0.35 * o.k, dry: 0.45, load: 0.85, side: 1, n: 16, seed: o.seed + 1, tin: 0.02, tout: 0.3, tipEnd: 0.3, blunt: true, ref: 600, wet: 0.3 });
      for (let i = 0; i < 7; i++) { const q = tr[1 + Math.floor(r() * 4)]; B(L, [P([q[0] - 8, q[1] + 10 * r()]), P([q[0] + 12, q[1] + 12])], { w: 8 * s, a: 0.7, dry: 0.5, n: 5, seed: o.seed * 7 + i, body: false }); }
      const br = [[tr[2], -230, -20], [tr[2], 200, -40], [tr[3], -190, -60], [tr[3], 220, -30], [tr[4], 120, -60]];
      br.forEach(([q, dx, dy], i) => {
        const tip = [q[0] + dx, q[1] + dy];
        B(L, [P(q), P([q[0] + dx * 0.5, q[1] + dy * 0.2 - 18]), P(tip)], { w: 12 * s, a: 0.75 * o.k + 0.15, dry: 0.4, load: 0.7, side: 1, n: 7, seed: o.seed * 13 + i, tin: 0.05, tout: 0.5 });
        for (const c of [tip, [q[0] + dx * 0.55, q[1] + dy * 0.5 - 14]]) {
          mass(L, ellipse(...P([c[0], c[1] + 10]), 105 * s, 34 * s, 0, 18), { a: 0.18 * o.k + 0.05, a2: 0.04, soft: 5, jit: 4, seed: o.seed * 17 + i, col: inkCol(0.5) });
          for (let j = 0; j < 17; j++) { const an = Math.PI * (1.05 + 0.9 * j / 16), len = 52 + 26 * r(); B(L, [P(c), P([c[0] + Math.cos(an) * len, c[1] + Math.sin(an) * len * 0.62])], { w: 4.2 * s, a: 0.65 + 0.3 * o.k, dry: 0.3, n: 3, seed: o.seed * 19 + i * 31 + j, tin: 0.1, tout: 0.5, tipEnd: 0.05, body: false }); }
        }
      });
    } },
    plum: { g: "plants", depth: 2, draw(L, x, y, s, o) {
      const f = o.flip ? -1 : 1, P = map(x, y, s, f), r = rng(o.seed * 9 + 1), br = [[0, 0], [60, -120], [30, -240], [150, -330], [210, -470]];
      B(L, br.map(P), { w: 26 * s, a: 0.6 + 0.35 * o.k, dry: 0.55, load: 0.85, side: 1, n: 14, seed: o.seed + 1, tin: 0.03, tout: 0.45, tipEnd: 0.2, ref: 600 });
      const tw = [[br[2], -120, -60], [br[3], 120, -40], [br[1], -110, -80]], buds = [];
      tw.forEach(([q, dx, dy], i) => { B(L, [P(q), P([q[0] + dx * 0.5, q[1] + dy * 0.3]), P([q[0] + dx, q[1] + dy])], { w: 8 * s, a: 0.85, dry: 0.4, n: 5, seed: o.seed * 3 + i, tin: 0.05, tout: 0.6, body: false }); buds.push([q[0] + dx, q[1] + dy], [q[0] + dx * 0.5, q[1] + dy * 0.3 - 14]); });
      buds.push(br[4], br[3]);
      buds.forEach((c, i) => {
        const [cx, cy] = P(c);
        if (o.red && L.acc) red(L, (g) => { g.fillStyle = rgba(VERMILION, 0.82); for (let j = 0; j < 5; j++) { const a = j * 1.2566 + i; g.beginPath(); g.arc(cx + Math.cos(a) * 9 * s, cy + Math.sin(a) * 9 * s, 7.5 * s, 0, 7); g.fill(); } });
        else for (let j = 0; j < 5; j++) { const a = j * 1.2566 + i; LD.ring(L, cx + Math.cos(a) * 9 * s, cy + Math.sin(a) * 9 * s, 7 * s, 0.7, o.seed * 40 + i * 5 + j, 7 * s); }
        dot(L, cx, cy, 2.6 * s, { a: 0.95, seed: o.seed + i, layer: "wet" });
      });
    } },
    willow: { g: "plants", depth: 2, draw(L, x, y, s, o) {
      const P = map(x, y, s, o.flip ? -1 : 1), r = rng(o.seed * 2 + 5);
      B(L, [P([0, 0]), P([-14, -150]), P([10, -320])], { w: 36 * s, a: 0.6 + 0.3 * o.k, dry: 0.5, load: 0.85, side: 1, n: 14, seed: o.seed, tin: 0.02, tout: 0.3, blunt: true });
      for (let i = 0; i < 20; i++) { const a = Math.PI * (1.1 + 0.8 * i / 19), cx = 10 + Math.cos(a) * 180, cy = -320 + Math.sin(a) * 90, len = 260 + 220 * r(), sw = (r() - 0.5) * 50;
        B(L, [P([10, -330]), P([cx, cy]), P([cx + sw * 0.4, cy + len * 0.5]), P([cx + sw, cy + len])], { w: 4 * s, a: 0.35 + 0.35 * o.k, dry: 0.35, n: 3, seed: o.seed * 23 + i, tin: 0.05, tout: 0.6, tipEnd: 0.04, ref: 700, body: false }); }
    } },
    lotus: { g: "plants", depth: 2, draw(L, x, y, s, o) {
      const P = map(x, y, s, o.flip ? -1 : 1), r = rng(o.seed);
      B(L, [P([20, 0]), P([10, -80]), P([-40, -140])], { w: 6 * s, a: 0.7, dry: 0.4, n: 4, seed: o.seed + 1, body: false });
      const pc = P([-40, -150]);
      mass(L, ellipse(pc[0], pc[1], 160 * s, 46 * s, 0, 26), { a: 0.38 * o.k + 0.12, a2: 0.2 * o.k + 0.05, soft: 3, jit: 4, seed: o.seed + 2, col: inkCol(0.6) });
      B(L, arcPts(pc[0], pc[1], 160 * s, 46 * s, Math.PI * 0.95, Math.PI * 2.05, 18), { w: 10 * s, a: 0.75, dry: 0.35, load: 0.8, side: 1, n: 8, seed: o.seed + 3, tin: 0.05, tout: 0.3 });
      for (let j = 0; j < 7; j++) { const a = Math.PI * (1.05 + 0.9 * j / 6); B(L, [pc, [pc[0] + Math.cos(a) * 140 * s, pc[1] + Math.sin(a) * 38 * s]], { w: 3.5 * s, a: 0.5, dry: 0.6, n: 3, seed: o.seed * 7 + j, body: false }); }
      B(L, [P([30, 0]), P([50, -200]), P([40, -400])], { w: 6 * s, a: 0.75, dry: 0.35, n: 4, seed: o.seed + 4, body: false });
      const bd = P([40, -400]);
      for (let j = 0; j < 4; j++) { const a = -Math.PI / 2 + (j - 1.5) * 0.42; const tip = [bd[0] + Math.cos(a) * 95 * s, bd[1] + Math.sin(a) * 110 * s];
        B(L, [bd, [(bd[0] + tip[0]) / 2 + Math.cos(a + 1.6) * 20 * s, (bd[1] + tip[1]) / 2], tip], { w: 26 * s, a: 0.5 + 0.2 * o.k, dry: 0.3, load: 0.85, side: j < 2 ? 1 : -1, n: 9, seed: o.seed * 11 + j, tin: 0.1, tout: 0.7, tipEnd: 0.05, wet: 0.4 }); }
      if (o.red) red(L, (g) => { g.fillStyle = rgba(VERMILION, 0.5); g.beginPath(); g.ellipse(bd[0], bd[1] - 70 * s, 26 * s, 44 * s, 0, 0, 7); g.fill(); });
    } },
    grass: { g: "plants", depth: 2, draw(L, x, y, s, o) {
      const r = rng(o.seed * 3 + 2);
      for (let c = 0; c < 3; c++) { const cx = x + (c - 1) * 120 * s + (r() - 0.5) * 40 * s; for (let i = 0; i < 7; i++) { const an = -Math.PI / 2 + (r() - 0.5) * 1.3, l = (60 + 90 * r()) * s; B(L, [[cx, y], [cx + Math.cos(an) * l * 0.5, y + Math.sin(an) * l * 0.5], [cx + Math.cos(an) * l + (r() - 0.5) * 20 * s, y + Math.sin(an) * l]], { w: 5 * s, a: 0.5 + 0.4 * o.k, dry: 0.3, n: 3, seed: o.seed * 9 + c * 11 + i, tin: 0.05, tout: 0.7, tipEnd: 0.03, body: false }); } }
    } },
    reeds: { g: "plants", depth: 2, draw(L, x, y, s, o) { LD.reeds(L, x, y, o.n || 10, 260 * s, o.seed, 0.3 + 0.5 * o.k); } },
    blossom: { g: "plants", depth: 2, draw(L, x, y, s, o) { // bamboo in flower: drooping strands of florets
      const P = map(x, y, s, o.flip ? -1 : 1), r = rng(o.seed * 4 + 1);
      culm(L, P, s * 0.9, 700, -60, o.k * 0.7, o.seed + 3, false); culm(L, map(x + 70 * s, y, s, o.flip ? -1 : 1), s * 0.75, 560, 70, o.k * 0.6, o.seed + 4, false);
      for (let i = 0; i < 9; i++) { const sx = -150 + 300 * r(), sy = -620 + 260 * r(), len = 120 + 90 * r(), sw = (r() - 0.5) * 50;
        B(L, [P([sx, sy]), P([sx + sw * 0.5, sy + len * 0.5]), P([sx + sw, sy + len])], { w: 3 * s, a: 0.7, dry: 0.4, n: 3, seed: o.seed * 13 + i, tin: 0.05, tout: 0.4, body: false });
        for (let j = 1; j <= 6; j++) { const u = j / 6; dot(L, ...P([sx + sw * u + (r() - 0.5) * 8, sy + len * u]), (3.4 + 2 * r()) * s, { a: 0.55 + 0.3 * o.k, sx: 0.7, sy: 1.3, seed: o.seed * 17 + i * 7 + j }); }
      }
      if (o.red) red(L, (g) => { g.fillStyle = rgba(VERMILION, 0.75); for (let i = 0; i < 6; i++) { const q = P([-120 + 240 * r(), -150 - 150 * r()]); g.beginPath(); g.arc(q[0], q[1], 5 * s, 0, 7); g.fill(); } });
    } },
    seeds: { g: "plants", depth: 2, draw(L, x, y, s, o) {
      const r = rng(o.seed * 6 + 1);
      for (let i = 0; i < 26; i++) dot(L, x + (r() - 0.5) * 380 * s, y - r() * 26 * s, (2.5 + 2.5 * r()) * s, { a: 0.75, sx: 1.4, sy: 0.8, seed: o.seed * 11 + i });
      for (let i = 0; i < 5; i++) { const bx = x + (r() - 0.5) * 320 * s; B(L, [[bx, y], [bx + 6 * s, y - 30 * s], [bx + (r() - 0.5) * 30 * s, y - 60 * s]], { w: 6 * s, a: 0.8, dry: 0.2, n: 3, seed: o.seed * 7 + i, tout: 0.7, tipEnd: 0.05 }); }
      LD.streaks(L, x - 220 * s, x + 220 * s, y + 4, y + 16 * s, 3, o.seed + 5, 0.25);
    } },
    // ---------- creatures (animated: they are redrawn on twos when they move)
    crane: { g: "creatures", depth: 2, anim: true, draw(L, x, y, s, o) {
      const fly = !!o.fly, t = o.t || 0, ph = t * 2 * Math.PI * 1.6, w = Math.sin(ph);
      CR.crane(L, { x, y: y - (fly ? 0 : 255 * 0.6 * s), s: 0.6 * s, face: o.flip ? -1 : 1, neck: fly ? 1 : 0, legs: fly ? 1 : 0, spread: fly ? 1 : 0, flap: fly ? lerp(-1.6, 0.85, (1 + w) / 2) : 0.5, vel: fly ? -Math.cos(ph) : 0, pitch: fly ? -0.12 : 0, look: fly ? 0 : 0.4 * Math.sin(t * 0.8), k: 0.6 + 0.4 * o.k, seed: o.seed });
    } },
    bird: { g: "creatures", depth: 1, anim: true, draw(L, x, y, s, o) { birdShape(L, map(x, y, s, o.flip ? -1 : 1), s, o.k, o.seed, o.t || 0); } },
    geese: { g: "creatures", depth: 1, anim: true, draw(L, x, y, s, o) {
      const f = o.flip ? -1 : 1;
      for (let i = -3; i <= 3; i++) { const bx = x - Math.abs(i) * 64 * s * f, by = y + i * 40 * s; birdShape(L, map(bx, by, s * 0.45, f), s * 0.45, o.k, o.seed + (i + 3) * 5, (o.t || 0) + i * 0.13); }
    } },
    fish: { g: "creatures", depth: 2, anim: true, draw(L, x, y, s, o) {
      const f = o.flip ? -1 : 1, P = map(x, y, s, f), wag = Math.sin((o.t || 0) * 5 + o.seed) * 14;
      B(L, [P([-90, wag * 0.6]), P([-40, -6 + wag * 0.2]), P([20, -10]), P([70, 0])], { w: 46 * s, a: 0.55 + 0.35 * o.k, dry: 0.25, load: 0.85, side: 1, n: 14, seed: o.seed, tin: 0.4, tout: 0.25, tipEnd: 0.3, wet: 0.4 });
      B(L, [P([-90, wag * 0.6]), P([-140, -24 + wag])], { w: 26 * s, a: 0.8, dry: 0.5, n: 8, seed: o.seed + 1, tin: 0.05, tout: 0.7, tipEnd: 0.05 });
      B(L, [P([-90, wag * 0.6]), P([-138, 26 + wag])], { w: 26 * s, a: 0.8, dry: 0.5, n: 8, seed: o.seed + 2, tin: 0.05, tout: 0.7, tipEnd: 0.05 });
      B(L, [P([0, -24]), P([-26, -46])], { w: 12 * s, a: 0.7, dry: 0.4, n: 5, seed: o.seed + 3, tout: 0.7, tipEnd: 0.05 });
      dot(L, ...P([48, -8]), 3.4 * s, { a: 0.95, seed: o.seed + 4, layer: "wet" });
    } },
    // ---------- sky
    moon: { g: "sky", depth: 0, draw(L, x, y, s, o) {
      mass(L, ellipse(x, y, 118 * s, 118 * s, 0, 40), { a: 0.05, a2: 0.03, soft: 8, jit: 2, seed: o.seed, col: inkCol(0.2) });
      LD.ring(L, x, y, 120 * s, 0.28 + 0.2 * o.k, o.seed + 1, 120 * s);
    } },
    sun: { g: "sky", depth: 0, draw(L, x, y, s, o) {
      if (o.red && L.acc) red(L, (g) => { g.fillStyle = rgba(VERMILION, 0.78); g.beginPath(); for (let i = 0; i <= 48; i++) { const a = (i / 48) * Math.PI * 2, rr = 100 * s * (1 + 0.03 * (noise1(o.seed, i * 0.4) - 0.5)); g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } g.fill(); });
      else mass(L, ellipse(x, y, 100 * s, 100 * s, 0, 36), { a: 0.16, a2: 0.1, soft: 3, jit: 2, seed: o.seed, col: inkCol(0.3) });
    } },
    cloud: { g: "sky", depth: 0, draw(L, x, y, s, o) {
      const f = o.flip ? -1 : 1;
      [[-90, 0, 46], [0, -20, 60], [100, 4, 40]].forEach(([dx, dy, rr], i) => { const cx = x + dx * s * f, cy = y + dy * s; B(L, arcPts(cx, cy, rr * s, rr * s * 0.8, Math.PI * 0.9, Math.PI * 2.6, 20), { w: 7 * s, a: 0.3 + 0.25 * o.k, dry: 0.45, n: 4, seed: o.seed + i, tin: 0.1, tout: 0.5 }); });
      B(L, [[x - 160 * s * f, y + 30 * s], [x, y + 46 * s], [x + 220 * s * f, y + 34 * s]], { w: 7 * s, a: 0.25 + 0.2 * o.k, dry: 0.6, n: 4, seed: o.seed + 9, tin: 0.1, tout: 0.6, body: false });
    } },
    rain: { g: "sky", depth: 1, draw(L, x, y, s, o) {
      const r = rng(o.seed);
      for (let i = 0; i < 70; i++) { const xx = x + (r() - 0.5) * 1000 * s, yy = y - r() * 1400 * s, l = (60 + 80 * r()) * s; B(L, [[xx, yy], [xx - l * 0.25, yy + l]], { w: 2.4 * s, a: 0.16 + 0.16 * o.k, dry: 0.5, n: 2, seed: o.seed * 3 + i, tin: 0.2, tout: 0.6, body: false }); }
    } },
    // ---------- people & boats
    figure: { g: "people", depth: 2, anim: true, draw(L, x, y, s, o) {
      const P = map(x, y, s, o.flip ? -1 : 1);
      person(L, P, s, o.k * 0.5 + 0.5, o.seed, o.walk ? (o.t || 0) * 1.3 : null, o.bare ? "bare" : "");
      if (o.red) red(L, (g) => { const q = P([-10, -150]); g.fillStyle = rgba(VERMILION, 0.85); g.beginPath(); g.ellipse(q[0], q[1], 11 * s, 16 * s, 0.3, 0, 7); g.fill(); }); // a small red bundle
    } },
    sitter: { g: "people", depth: 2, draw(L, x, y, s, o) {
      const P = map(x, y, s, o.flip ? -1 : 1), k = o.k * 0.5 + 0.5;
      mass(L, [[-80, 0], [-50, -80], [-24, -130], [24, -130], [50, -80], [86, 0]].map(P), { a: 0.32 * k, a2: 0.2 * k, soft: 3, jit: 3, seed: o.seed, col: inkCol(0.5) });
      B(L, [P([-24, -128]), P([-56, -70]), P([-88, 0])], { w: 11 * s, a: 0.85 * k, dry: 0.3, load: 0.8, side: 1, n: 8, seed: o.seed + 1, tin: 0.05, tout: 0.2 });
      B(L, [P([24, -128]), P([54, -70]), P([88, 0])], { w: 9 * s, a: 0.6 * k, dry: 0.4, load: 0.8, side: -1, n: 7, seed: o.seed + 2, tin: 0.05, tout: 0.2 });
      B(L, [P([-90, 2]), P([0, -10]), P([92, 2])], { w: 12 * s, a: 0.75 * k, dry: 0.35, load: 0.7, side: 1, n: 8, seed: o.seed + 3, tin: 0.05, tout: 0.2 });
      mass(L, ellipse(...P([0, -150]), 16 * s, 18 * s, 0, 14), { a: 0.14 * k, soft: 1.5, jit: 1, seed: o.seed + 4, col: inkCol(0.4) });
      B(L, [P([-18, -160]), P([0, -172]), P([18, -160])], { w: 8 * s, a: 0.9, dry: 0.3, n: 4, seed: o.seed + 5, tin: 0.1, tout: 0.2 });
    } },
    boat: { g: "people", depth: 2, anim: true, draw(L, x, y, s, o) {
      const bob = Math.sin((o.t || 0) * 1.7 + o.seed) * 4, P = map(x, y + bob * s, s, o.flip ? -1 : 1);
      mass(L, [[-170, -30], [170, -40], [120, 6], [-120, 8]].map(P), { a: 0.38 * o.k + 0.1, a2: 0.2 * o.k, soft: 2, jit: 2, seed: o.seed, col: inkCol(0.6) });
      B(L, [P([-190, -44]), P([-120, 6]), P([0, 12]), P([120, 4]), P([196, -54])], { w: 16 * s, a: 0.85 * o.k + 0.12, dry: 0.3, load: 0.85, side: -1, n: 10, seed: o.seed + 1, tin: 0.04, tout: 0.2, tipEnd: 0.2 });
      mass(L, arcPts(-10, -40, 80, 70, Math.PI, Math.PI * 2, 14).map(P), { a: 0.35 * o.k + 0.08, a2: 0.2, soft: 2, jit: 2, seed: o.seed + 2, col: inkCol(0.6) });
      B(L, arcPts(-10, -40, 84, 74, Math.PI * 1.02, Math.PI * 1.98, 14).map(P), { w: 9 * s, a: 0.8, dry: 0.4, load: 0.7, side: 1, n: 7, seed: o.seed + 3 });
      person(L, map(...P([110, -36]), s * 0.42, o.flip ? -1 : 1), s * 0.42, o.k * 0.5 + 0.5, o.seed + 10, null, "");
      LD.streaks(L, x - 230 * s, x + 230 * s, y + 18 * s, y + 40 * s, 3, o.seed + 5, 0.22);
    } },
    raft: { g: "people", depth: 2, anim: true, draw(L, x, y, s, o) { CR.boatman(L, { x, y, s: 1.1 * s, u: 0.1 + (o.t || 0) * 0.62, seed: o.seed, k: 0.6 + 0.4 * o.k }); } },
    // ---------- buildings
    pavilion: { g: "buildings", depth: 2, draw(L, x, y, s, o) {
      const P = map(x, y, s, 1), k = o.k;
      B(L, [P([-200, 0]), P([0, 4]), P([200, 0])], { w: 12 * s, a: 0.7 * k + 0.2, dry: 0.4, load: 0.7, side: 1, n: 8, seed: o.seed, tin: 0.04, tout: 0.2, blunt: true });
      for (const px of [-150, -50, 50, 150]) B(L, [P([px, -4]), P([px, -110]), P([px, -196])], { w: 7 * s, a: 0.75 * k + 0.15, dry: 0.3, n: 4, seed: o.seed + px, tin: 0.05, tout: 0.05, tipEnd: 0.9, blunt: true, body: false });
      B(L, [P([-160, -60]), P([0, -60]), P([160, -60])], { w: 5 * s, a: 0.5, dry: 0.6, n: 4, seed: o.seed + 7, body: false });
      roof(L, P, s, 210, -196, k, o.seed + 10);
      B(L, [P([0, -246]), P([0, -290])], { w: 7 * s, a: 0.85, dry: 0.3, n: 4, seed: o.seed + 20, tout: 0.6, tipEnd: 0.1 });
    } },
    pagoda: { g: "buildings", depth: 1, draw(L, x, y, s, o) {
      const P = map(x, y, s, 1);
      for (let i = 0; i < 5; i++) { const yb = -i * 120, w = 150 - i * 20; mass(L, [[-w * 0.5, yb], [-w * 0.5, yb - 80], [w * 0.5, yb - 80], [w * 0.5, yb]].map(P), { a: 0.12 * o.k + 0.04, soft: 2, jit: 1.5, seed: o.seed + i, col: inkCol(0.4) }); roof(L, P, s * (1 - i * 0.05), w * 0.95, yb - 72, o.k, o.seed + 30 * i); }
      B(L, [P([0, -640]), P([0, -720])], { w: 8 * s, a: 0.85, dry: 0.3, n: 4, seed: o.seed + 99, tout: 0.6, tipEnd: 0.1 });
    } },
    bridge: { g: "buildings", depth: 2, draw(L, x, y, s, o) {
      const P = map(x, y, s, 1), arc = arcPts(0, 0, 260, 130, Math.PI, Math.PI * 2, 22).map(P), rail = arcPts(0, -40, 270, 150, Math.PI * 1.04, Math.PI * 1.96, 18).map(P);
      B(L, arc, { w: 16 * s, a: 0.7 * o.k + 0.2, dry: 0.3, load: 0.85, side: 1, n: 10, seed: o.seed, tin: 0.04, tout: 0.1 });
      B(L, rail, { w: 7 * s, a: 0.65, dry: 0.4, n: 5, seed: o.seed + 1, tin: 0.05, tout: 0.1, body: false });
      for (let i = 1; i < 8; i++) { const q = rail[Math.round((i * (rail.length - 1)) / 8)]; B(L, [q, [q[0], q[1] + 36 * s]], { w: 5 * s, a: 0.7, dry: 0.3, n: 3, seed: o.seed + 10 + i, body: false }); }
      B(L, arcPts(0, 0, 250, 90, 0.08, Math.PI - 0.08, 16).map(P), { w: 6 * s, a: 0.2, dry: 0.8, n: 5, seed: o.seed + 3, body: false });
    } },
    hut: { g: "buildings", depth: 2, draw(L, x, y, s, o) {
      const P = map(x, y, s, o.flip ? -1 : 1), r = rng(o.seed);
      mass(L, [[-130, -90], [0, -200], [140, -90]].map(P), { a: 0.42 * o.k + 0.12, a2: 0.24, soft: 2, jit: 3, seed: o.seed, col: inkCol(0.6) });
      for (let i = 0; i < 9; i++) { const u = i / 8; B(L, [P([lerp(-20, 20, u), -192]), P([lerp(-150, 160, u), -86 + 6 * r()])], { w: 6 * s, a: 0.55, dry: 0.7, n: 4, seed: o.seed * 7 + i, body: false }); }
      for (const px of [-110, 116]) B(L, [P([px, -92]), P([px, 0])], { w: 8 * s, a: 0.8, dry: 0.3, n: 4, seed: o.seed + px, tout: 0.05, tipEnd: 0.9, blunt: true, body: false });
      mass(L, [[-20, 0], [-20, -66], [22, -66], [22, 0]].map(P), { a: 0.6 * o.k + 0.2, soft: 1, jit: 1, seed: o.seed + 3, col: inkCol(0.8) });
      B(L, [P([-180, 4]), P([0, 0]), P([190, 6])], { w: 9 * s, a: 0.5, dry: 0.6, n: 6, seed: o.seed + 4, body: false });
    } },
    village: { g: "buildings", depth: 1, draw(L, x, y, s, o) {
      PARTS.hut.draw(L, x - 160 * s, y, s * 0.7, Object.assign({}, o, { seed: o.seed + 1 }));
      PARTS.hut.draw(L, x + 120 * s, y + 14 * s, s * 0.85, Object.assign({}, o, { seed: o.seed + 2, flip: true }));
      PARTS.hut.draw(L, x + 330 * s, y - 20 * s, s * 0.5, Object.assign({}, o, { seed: o.seed + 3 }));
      const r = rng(o.seed + 9); for (let i = 0; i < 26; i++) dot(L, x - 360 * s + r() * 120 * s, y - 60 * s - r() * 160 * s, (5 + 6 * r()) * s, { a: 0.4 + 0.3 * o.k, seed: o.seed * 5 + i });
    } },
    // ---------- calligraphy marks
    enso: { g: "marks", depth: 1, draw(L, x, y, s, o) { const a0 = -1.9 + (o.seed % 7) * 0.05; B(L, arcPts(x, y, 270 * s, 270 * s, a0, a0 + Math.PI * 1.86, 46), { w: 48 * s, a: 0.82 + 0.15 * o.k, dry: 0.55, load: 0.35, side: 1, n: 30, seed: o.seed, tin: 0.06, tout: 0.45, tipEnd: 0.08, ref: 1400, wet: 0.35 }); } },
    stroke: { g: "marks", depth: 1, draw(L, x, y, s, o) { B(L, [[x - 400 * s, y + 6 * s], [x - 120 * s, y - 8 * s], [x + 180 * s, y - 2 * s], [x + 400 * s, y - 14 * s]], { w: 74 * s, a: 0.8 + 0.15 * o.k, dry: 0.62, load: 0.4, side: 1, n: 40, seed: o.seed, tin: 0.06, tout: 0.4, tipEnd: 0.1, ref: 1000, wet: 0.3 }); } },
    splash: { g: "marks", depth: 1, draw(L, x, y, s, o) { const r = rng(o.seed); dot(L, x, y, 46 * s, { a: 0.85, soft: 3, seed: o.seed, layer: "wet" }); for (let i = 0; i < 24; i++) { const a = r() * 6.28, d = (60 + 160 * r()) * s; dot(L, x + Math.cos(a) * d, y + Math.sin(a) * d, (2 + 9 * r() * (1 - d / (240 * s))) * s, { a: 0.85, seed: o.seed + i, layer: "wet" }); } } },
    mist: { g: "sky", depth: 1, special: true, draw() {} },
    seal: { g: "marks", depth: 2, special: true, draw() {} },
  };
  const GROUPS = {}; for (const [n, p] of Object.entries(PARTS)) (GROUPS[p.g] ||= []).push(n);
  window.IWART = { PARTS, GROUPS };
})();
// genhaha:a2da8ea518bc
