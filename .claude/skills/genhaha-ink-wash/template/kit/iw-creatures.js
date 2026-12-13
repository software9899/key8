// iw-creatures.js — xieyi crane and the pole-boatman on a bamboo raft (rigged, posed by parameters). templates/ink-wash.
// L = { wet, dry, mask?, count, limit }.  Seeds are fixed per stroke so flying-white gaps do not crawl.
(function () {
  const { lerp, clamp, brush, mass, dot, ellipse, fillPoly, inkCol } = window.IWINK;
  const lerpP = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t)];
  const D = (a) => [Math.cos(a), Math.sin(a)];

  // P: x,y (body centre), s, face (+1 right), pitch (rad, negative = nose up), neck 0..1 (0 standing S, 1 forward flight), look (-1..1 head turn when standing),
  //    legs 0..1 (0 standing leg down + other tucked, 1 both trailing), spread 0..1, flap (angle rad, -1.75 up .. +0.95 down), vel (-1..1), k tone scale
  function crane(L, P) {
    const s = P.s, f = P.face || 1, c = Math.cos(P.pitch || 0), sn = Math.sin(P.pitch || 0), k = P.k ?? 1;
    const T = (p) => { const x = p[0] * f * s, y = p[1] * s; return [P.x + x * c - y * sn, P.y + x * sn + y * c]; };
    const TT = (a) => a.map(T);
    const ne = P.neck || 0, lg = P.legs || 0, sp = P.spread || 0, look = P.look || 0;
    const mask = (poly) => { if (L.mask) { L.mask.fillStyle = "#000"; fillPoly(L.mask, poly); } };
    const sd = P.seed || 1;
    // ---- body: pale mass (paper stays white), loaded back edge and belly
    const body = ellipse(0, 0, 100, 50, -0.1 * (1 - ne), 26);
    mass(L, TT(body), { a: 0.1 * k, a2: 0.04 * k, soft: 6, jit: 3, seed: sd + 1, col: inkCol(0.3) });
    mask(TT(body));
    brush(L, TT([[62, -40], [10, -52], [-50, -44], [-104, -14]]), { w: 11 * s, a: 0.62 * k, dry: 0.3, load: 0.85, side: 1, n: 10, seed: sd + 2, tin: 0.05, tout: 0.4, tipEnd: 0.1, ref: 300, wet: 0.3 });
    brush(L, TT([[70, 14], [20, 48], [-40, 50], [-96, 18]]), { w: 9 * s, a: 0.34 * k, dry: 0.45, load: 0.8, side: -1, n: 8, seed: sd + 3, tin: 0.1, tout: 0.4, tipEnd: 0.1, ref: 300, wet: 0.2 });
    // ---- tail skirt: black dry fan
    for (let i = 0; i < 5; i++) {
      const a0 = [-84 + i * 3, -6 + i * 7], len = lerp(70, 55, ne) + i * 8, an = lerp(0.35, 0.05, ne) + i * 0.12;
      brush(L, TT([a0, [a0[0] - len * 0.5, a0[1] + len * 0.2 * Math.sin(an + 0.4)], [a0[0] - len, a0[1] + len * Math.sin(an)]]), { w: 11 * s, a: 0.88 * k, dry: 0.5, load: 0.2, n: 7, seed: sd + 20 + i, tin: 0.06, tout: 0.5, tipEnd: 0.03, ref: 300, body: false });
    }
    // ---- neck + head: blend of standing S-curve and forward flight line
    const nS = [[66, -22], [96, -80], [56, -150], [84 + look * 12, -222]], nF = [[70, -14], [126, -26], [180, -34], [214, -34]];
    const nk = nS.map((p, i) => lerpP(p, nF[i], ne));
    const hd = nk[3];
    brush(L, TT(nk), { w: 15 * s, a: 0.9 * k, dry: 0.12, load: 0.25, side: 1, n: 9, seed: sd + 30, tin: 0.12, tout: 0.15, tipEnd: 0.6, ref: 300, wet: 0.4 });
    const beakA = lerp(0.05, -0.02, ne) + look * 0.3;
    mass(L, TT(ellipse(hd[0] + 4, hd[1] - 4, 17, 13, 0, 14)), { a: 0.08 * k, a2: 0.04 * k, soft: 2, jit: 1.5, seed: sd + 5, col: inkCol(0.3) });
    brush(L, TT([[hd[0] + 8, hd[1] - 2], [hd[0] + 40, hd[1] + 3 + beakA * 30], [hd[0] + 80, hd[1] + 6 + beakA * 70]]), { w: 6.5 * s, a: 0.62 * k, dry: 0.35, load: 0.3, n: 3, seed: sd + 31, tin: 0.05, tout: 0.6, tipEnd: 0.05, ref: 200 });
    dot(L, ...T([hd[0] + 6, hd[1] - 6]), 2.4 * s, { a: 0.95, seed: sd + 32, layer: "wet" });
    // ---- legs: standing leg + tucked leg, blending to both trailing in flight
    const hipA = [8, 44], hipB = [-14, 44];
    const footS = [14, 255], kneeS = [20, 150], tuckEnd = [-30, 128];
    const trA = [[-60, 46], [-150, 52], [-250, 40]], trB = [[-80, 52], [-170, 62], [-262, 56]];
    const legA = [hipA, lerpP(kneeS, trA[1], lg), lerpP(footS, trA[2], lg)], legB = [hipB, lerpP([-6, 105], trB[1], lg), lerpP(tuckEnd, trB[2], lg)];
    const leg = (pts, sdd, w) => brush(L, TT(pts), { w: w * s, a: 0.88 * k, dry: 0.28, load: 0.2, n: 4, seed: sd + sdd, tin: 0.08, tout: 0.25, tipEnd: 0.25, ref: 300, body: false });
    leg(legA, 40, 7); leg(legB, 41, 6);
    const ft = legA[2]; brush(L, TT([ft, [ft[0] + (lg < 0.5 ? 38 : 28), ft[1] + (lg < 0.5 ? 6 : 4)]]), { w: 6 * s, a: 0.8 * k, dry: 0.3, n: 3, seed: sd + 43, tin: 0.1, tout: 0.4, ref: 100, body: false });
    // ---- wings: near and far; folded along the body when spread = 0
    const wing = (sh, Lw, ang, bend, far, wsd) => {
      const dirA = (a) => D(a), p0 = sh;
      const aE = lerp(-3.4, ang, sp), aW = lerp(-3.4, ang + bend, sp), len = Lw * lerp(0.62, 1, sp);
      const p1 = [p0[0] + len * 0.48 * dirA(aE)[0], p0[1] + len * 0.48 * dirA(aE)[1]];
      const p2 = [p1[0] + len * 0.56 * dirA(aW)[0], p1[1] + len * 0.56 * dirA(aW)[1]];
      const drag = -bend * 0.22 * Lw * sp; // trailing edge lags
      const q2 = [p2[0] - 0.22 * len, p2[1] + drag * 0.8 + 0.04 * len], q1 = [p1[0] - 0.44 * len * lerp(0.5, 1, sp), p1[1] + drag * 0.5 + 0.06 * len], q0 = [p0[0] - 0.62 * len, p0[1] + 0.1 * len + 6];
      const poly = TT([p0, p1, p2, q2, q1, q0]);
      mass(L, poly, { a: (far ? 0.12 : 0.22) * k, a2: (far ? 0.05 : 0.1) * k, soft: 4, jit: 3, seed: sd + wsd, col: inkCol(0.3) });
      if (!far) mask(poly);
      brush(L, TT([p0, p1, p2]), { w: 13 * s, a: (far ? 0.4 : 0.68) * k, dry: 0.28, load: 0.85, side: far ? -1 : 1, n: 11, seed: sd + wsd + 1, tin: 0.05, tout: 0.2, tipEnd: 0.08, ref: 300, wet: 0.3 });
      // black flight feathers fanning out of the trailing edge of the outer wing
      const nf = far ? 4 : 6;
      for (let i = 0; i < nf; i++) {
        const t = i / (nf - 1), a = lerpP(lerpP(p1, q1, 0.25), lerpP(p2, q2, 0.1), t * 0.9);
        const dd = D(lerp(aE, aW, 0.5 + 0.5 * t)), l2 = len * (0.3 + 0.1 * Math.sin(t * 3)) * lerp(0.5, 1, sp);
        brush(L, TT([a, [a[0] + dd[0] * l2 * 0.5 - 0.06 * len, a[1] + dd[1] * l2 * 0.5 + drag * 0.2], [a[0] + dd[0] * l2 - 0.14 * len, a[1] + dd[1] * l2 + drag * 0.5]]), { w: 14 * s, a: (far ? 0.55 : 0.88) * k, dry: 0.5, load: 0.15, n: 8, seed: sd + wsd + 5 + i, tin: 0.08, tout: 0.55, tipEnd: 0.04, ref: 300, body: false });
      }
    };
    const fa = P.flap ?? 0.5, bend = clamp(-0.45 * (P.vel || 0), -0.5, 0.5);
    wing([34, -26], 340 * 0.88, fa * 0.82 + 0.1, bend * 0.9, true, 60);
    wing([22, -30], 340, fa, bend, false, 80);
  }

  // ---- the boatman on a bamboo raft. P: x,y (raft centre, waterline), s, u (pole cycle 0..1), lean
  function boatman(L, P) {
    const s = P.s, u = P.u % 1, T = (p) => [P.x + p[0] * s, P.y + p[1] * s], TT = (a) => a.map(T), sd = P.seed || 1, k = P.k ?? 1;
    // push (0..0.62): the tip stays planted in the water while the figure leans; recovery: the pole lifts and swings forward
    const push = u < 0.62 ? u / 0.62 : 1, rec = u < 0.62 ? 0 : (u - 0.62) / 0.38;
    const tip = [lerp(70, -130, push) + (u < 0.62 ? 0 : lerp(0, 0, rec)), 84];
    let tp = tip;
    if (u >= 0.62) { const e = rec * rec * (3 - 2 * rec); tp = [lerp(-130, 70, e), 84 - 70 * Math.sin(Math.PI * e)]; }
    const lean = (u < 0.62 ? -push : -1 + 2 * (rec * rec * (3 - 2 * rec)) * 0.5) * 6;
    // raft: bamboo poles, loaded
    for (let i = 0; i < 5; i++) {
      const y = -2 + i * 9;
      brush(L, TT([[-110 + i * 3, y + 2], [0, y], [112 - i * 2, y - 1]]), { w: 10 * s, a: (0.7 - i * 0.04) * k, dry: 0.3, load: 0.7, side: 1, n: 7, seed: sd + 10 + i, tin: 0.04, tout: 0.1, tipEnd: 0.55, blunt: true, ref: 300, wet: 0.2 });
    }
    brush(L, TT([[-60, 48], [-6, 52], [58, 47]]), { w: 5 * s, a: 0.25 * k, dry: 0.7, n: 4, seed: sd + 17, tin: 0.2, tout: 0.4, ref: 200, body: false });
    // legs
    const hip = [lean * 0.4 - 2, -62];
    brush(L, TT([[hip[0] - 7, hip[1]], [-12, -22], [-14, -2]]), { w: 7 * s, a: 0.85 * k, dry: 0.25, n: 4, seed: sd + 20, tin: 0.1, tout: 0.2, tipEnd: 0.4, ref: 200, body: false });
    brush(L, TT([[hip[0] + 7, hip[1]], [14, -22], [20, -2]]), { w: 7 * s, a: 0.85 * k, dry: 0.25, n: 4, seed: sd + 21, tin: 0.1, tout: 0.2, tipEnd: 0.4, ref: 200, body: false });
    // robe: pale mass + two loaded strokes
    const sh = [lean, -140], rb = [[sh[0] - 22, sh[1]], [sh[0] + 22, sh[1] + 2], [hip[0] + 30, hip[1] + 24], [hip[0] - 30, hip[1] + 24]];
    const robe = TT(rb);
    mass(L, robe, { a: 0.3 * k, a2: 0.18 * k, soft: 3, jit: 2.5, seed: sd + 2, col: inkCol(0.5) });
    if (L.mask) { L.mask.fillStyle = "#000"; fillPoly(L.mask, robe); }
    brush(L, TT([[sh[0] - 20, sh[1] + 4], [hip[0] - 24, hip[1] - 20], [hip[0] - 30, hip[1] + 24]]), { w: 9 * s, a: 0.82 * k, dry: 0.3, load: 0.8, side: 1, n: 8, seed: sd + 3, tin: 0.06, tout: 0.2, tipEnd: 0.3, ref: 200, wet: 0.3 });
    brush(L, TT([[sh[0] + 20, sh[1] + 4], [hip[0] + 24, hip[1] - 20], [hip[0] + 30, hip[1] + 24]]), { w: 8 * s, a: 0.6 * k, dry: 0.4, load: 0.8, side: -1, n: 7, seed: sd + 4, tin: 0.06, tout: 0.2, tipEnd: 0.3, ref: 200, wet: 0.3 });
    // straw rain-cape: dry strokes from the shoulders
    for (let i = 0; i < 4; i++) brush(L, TT([[sh[0] - 16 + i * 11, sh[1] + 6], [sh[0] - 20 + i * 12, sh[1] + 30], [sh[0] - 24 + i * 13, sh[1] + 52]]), { w: 6 * s, a: 0.5 * k, dry: 0.65, n: 4, seed: sd + 30 + i, tin: 0.05, tout: 0.5, ref: 150, body: false });
    // head + conical hat
    const hd = [lean * 1.2 + 2, -156];
    mass(L, TT(ellipse(hd[0], hd[1], 11, 12, 0, 12)), { a: 0.12 * k, a2: 0.1 * k, soft: 1.5, jit: 1, seed: sd + 5, col: inkCol(0.4) });
    const hat = TT([[hd[0] + 3, hd[1] - 54], [hd[0] - 40, hd[1] - 8], [hd[0] + 42, hd[1] - 7]]);
    mass(L, hat, { a: 0.55 * k, a2: 0.32 * k, soft: 2, jit: 1.5, seed: sd + 6, col: inkCol(0.7) });
    if (L.mask) { L.mask.fillStyle = "#000"; fillPoly(L.mask, hat); }
    brush(L, TT([[hd[0] - 42, hd[1] - 7], [hd[0], hd[1] - 11], [hd[0] + 44, hd[1] - 7]]), { w: 6 * s, a: 0.88 * k, dry: 0.3, load: 0.7, side: 1, n: 4, seed: sd + 7, tin: 0.05, tout: 0.15, tipEnd: 0.3, ref: 200, blunt: true });
    brush(L, TT([[hd[0] + 3, hd[1] - 54], [hd[0] - 22, hd[1] - 28], [hd[0] - 40, hd[1] - 8]]), { w: 7 * s, a: 0.82 * k, dry: 0.4, load: 0.8, side: 1, n: 5, seed: sd + 8, tin: 0.05, tout: 0.15, tipEnd: 0.3, ref: 200 });
    // pole: tip planted/lifting, passing through the grip point
    const grip = [lean + 26, -92], v = [grip[0] - tp[0], grip[1] - tp[1]], dl = Math.hypot(v[0], v[1]), dir = [v[0] / dl, v[1] / dl], top = [tp[0] + dir[0] * 330, tp[1] + dir[1] * 330];
    brush(L, TT([tp, lerpP(tp, top, 0.5), top]), { w: 7 * s, a: 0.85 * k, dry: 0.2, load: 0.7, side: 1, n: 5, seed: sd + 40, tin: 0.03, tout: 0.06, tipEnd: 0.7, ref: 400, wet: 0.3 });
    // arms to the pole
    const h2 = [grip[0] - dir[0] * 44, grip[1] - dir[1] * 44];
    brush(L, TT([[sh[0] + 12, sh[1] + 10], [lerp(sh[0] + 12, grip[0], 0.6) + 6, lerp(sh[1] + 10, grip[1], 0.5)], grip]), { w: 6 * s, a: 0.88 * k, dry: 0.2, n: 4, seed: sd + 41, tin: 0.1, tout: 0.2, tipEnd: 0.5, ref: 150, body: false });
    brush(L, TT([[sh[0] - 4, sh[1] + 14], [lerp(sh[0], h2[0], 0.5), lerp(sh[1] + 14, h2[1], 0.6) + 8], h2]), { w: 6 * s, a: 0.8 * k, dry: 0.2, n: 4, seed: sd + 42, tin: 0.1, tout: 0.2, tipEnd: 0.5, ref: 150, body: false });
  }

  window.IWCREAT = { crane, boatman };
})();
// genhaha:a2da8ea518bc
