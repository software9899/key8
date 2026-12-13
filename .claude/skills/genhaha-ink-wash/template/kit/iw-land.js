// iw-land.js — landscape primitives (karst peaks with loaded ridge edges + cun + moss dots, rocks, reeds, water streaks, ink rings, mist). templates/ink-wash.
// Every function takes L = { wet, dry, count, limit } like ink.js and draws with brush()/mass()/dot().
(function () {
  const { rng, noise1, clamp, lerp, brush, mass, dot, ellipse, jitter, mk, inkCol } = window.IWINK;

  // one karst peak. o: cx, top, base, hw (half width at base), lean, k (tone depth 0..1), seed, cun (strokes), moss, sh (shadow side +1 right/-1 left)
  function peak(L, o) {
    const { cx, top, base, hw, lean = 0, k = 0.4, seed = 1 } = o, sh = o.sh ?? 1, r = rng(seed * 7 + 1), n = 22;
    const edge = (sgn, w0) => { // ridge x offset at t (0 top .. 1 base)
      const pts = [];
      for (let i = 0; i <= n; i++) {
        const t = i / n, prof = 0.02 + 0.98 * Math.pow(t, (o.p ?? 1.25) + (sgn > 0 ? 0.2 : -0.15));
        const bump = (noise1(seed * 31 + (sgn > 0 ? 5 : 9), t * 6) - 0.5) * 0.5 * Math.sin(Math.PI * Math.min(1, t * 1.05));
        pts.push([cx + lean * (1 - t) + sgn * hw * w0 * (prof + bump * 0.7), top + (base - top) * t]);
      }
      return pts;
    };
    const L1 = edge(-1, 1), R1 = edge(1, o.wr ?? 0.92);
    const poly = L1.concat(R1.slice().reverse());
    mass(L, poly, { a: 0.38 * k + 0.05, a2: 0.0, g: [0, top, 0, base], soft: 5, jit: 3, seed: seed + 2, col: inkCol(0.34 + 0.4 * k) });
    // shadow half
    const mid = L1.map((p, i) => [(p[0] + R1[i][0]) / 2 + sh * 0.1 * hw, p[1]]);
    const half = sh > 0 ? mid.concat(R1.slice().reverse()) : L1.concat(mid.slice().reverse());
    mass(L, half, { a: 0.46 * k + 0.05, a2: 0.0, g: [0, top, 0, base], soft: 7, jit: 3, seed: seed + 4, col: inkCol(0.4 + 0.4 * k) });
    // loaded ridge strokes: dark edge is the contour
    const cut = (pts, a, side, w, sd) => brush(L, pts, { w, a, dry: 0.28, load: 0.8, side, n: 14, seed: sd, tin: 0.04, tout: 0.5, tipEnd: 0.1, ref: 700, wet: 0.2 });
    cut(L1.slice(1, 17), clamp(0.28 + 0.62 * k, 0, 0.9), 1, 10 + 8 * k, seed + 10);
    cut(R1.slice(1, 15), clamp(0.22 + 0.6 * k, 0, 0.9), -1, 9 + 8 * k, seed + 11);
    // cun: long fibre strokes down the body
    const nc = o.cun ?? Math.round(4 + 8 * k);
    for (let i = 0; i < nc; i++) {
      const t0 = 0.12 + 0.5 * r(), p0 = L1[Math.round(t0 * n)], q0 = R1[Math.round(t0 * n)];
      const x = lerp(p0[0], q0[0], 0.15 + 0.7 * r()), y = p0[1], len = (base - top) * (0.14 + 0.2 * r()), sl = (x - cx) * 0.08;
      brush(L, [[x, y], [x + sl * 0.5 + (r() - 0.5) * 14, y + len * 0.5], [x + sl + (r() - 0.5) * 16, y + len]], { w: 5 + 6 * k + 4 * r(), a: clamp(0.14 + 0.5 * k, 0, 0.7), dry: 0.74, load: 0.1, n: 7, seed: seed * 53 + i, tin: 0.1, tout: 0.5, tipEnd: 0.05, ref: 500, body: false });
    }
    if (o.moss) for (let i = 0; i < o.moss; i++) {
      const t = 0.04 + 0.4 * r(), j = Math.round(t * n), p = L1[j], q = R1[j];
      dot(L, lerp(p[0], q[0], r()) + (r() - 0.5) * 8, p[1] + (r() - 0.5) * 8, 2.2 + 2.6 * r(), { a: 0.9, seed: seed * 17 + i, layer: "wet" });
    }
  }

  // a rock: blocky outline with axe-cut strokes and a shadow wash
  function rock(L, o) {
    const { x, y, w, h, k = 0.8, seed = 1 } = o, r = rng(seed * 11 + 3);
    const P = [[x - w * 0.5, y], [x - w * 0.46, y - h * 0.5], [x - w * 0.22, y - h * 0.92], [x + w * 0.12, y - h], [x + w * 0.38, y - h * 0.7], [x + w * 0.5, y - h * 0.16], [x + w * 0.45, y]];
    mass(L, P, { a: 0.34 * k + 0.05, a2: 0.08 * k, g: [0, y - h, 0, y], soft: 3, jit: 4, seed: seed + 1, col: inkCol(0.5 + 0.4 * k) });
    mass(L, [P[3], P[4], P[5], P[6], [x + w * 0.1, y]], { a: 0.5 * k, a2: 0.12 * k, soft: 4, jit: 3, seed: seed + 2, col: inkCol(0.7) });
    brush(L, P.slice(0, 5), { w: 12 + 6 * k, a: clamp(0.9 * k + 0.1, 0, 0.92), dry: 0.3, load: 0.85, side: 1, n: 16, seed: seed + 3, tin: 0.05, tout: 0.25, tipEnd: 0.2, ref: 400 });
    brush(L, [P[4], P[5], P[6]], { w: 11, a: 0.8 * k + 0.1, dry: 0.4, load: 0.8, side: -1, n: 12, seed: seed + 4, tin: 0.05, tout: 0.4, tipEnd: 0.2, ref: 300 });
    for (let i = 0; i < 6; i++) { const sx = x - w * 0.3 + w * 0.6 * r(), sy = y - h * (0.2 + 0.6 * r()); brush(L, [[sx, sy], [sx + w * (0.06 + 0.1 * r()), sy + h * (0.14 + 0.2 * r())]], { w: 6 + 4 * r(), a: 0.5 * k, dry: 0.75, load: 0.2, n: 6, seed: seed * 19 + i, tin: 0.1, tout: 0.4, ref: 200, body: false }); }
    for (let i = 0; i < 9; i++) dot(L, x - w * 0.4 + w * 0.8 * r(), y - h * (0.7 + 0.3 * r()) + 6, 1.8 + 2.2 * r(), { a: 0.9, seed: seed * 5 + i, layer: "wet" });
  }

  function reeds(L, x, y, n, h, seed, a = 0.6) {
    const r = rng(seed * 3 + 1);
    for (let i = 0; i < n; i++) {
      const bx = x + (r() - 0.5) * n * 9, hh = h * (0.55 + 0.6 * r()), lean = (r() - 0.45) * 90, tip = (r() - 0.5) * 30;
      brush(L, [[bx, y], [bx + lean * 0.3, y - hh * 0.5], [bx + lean * 0.7 + tip, y - hh * 0.9], [bx + lean + tip * 2, y - hh * 0.97 + 30]], { w: 5 + 4 * r(), a: a * (0.6 + 0.4 * r()), dry: 0.3, load: 0.4, n: 4, seed: seed * 77 + i, tin: 0.05, tout: 0.55, tipEnd: 0.04, ref: 300, wet: 0.2 });
    }
  }

  // faint dry horizontal streaks on water
  function streaks(L, x0, x1, y0, y1, n, seed, a = 0.2) {
    const r = rng(seed * 9 + 5);
    for (let i = 0; i < n; i++) { const y = lerp(y0, y1, r()), x = lerp(x0, x1, r()), l = 70 + 190 * r(); brush(L, [[x, y], [x + l * 0.5, y + (r() - 0.5) * 3], [x + l, y + (r() - 0.5) * 3]], { w: 4 + 4 * r(), a: a * (0.5 + 0.7 * r()), dry: 0.85, load: 0, n: 5, seed: seed * 13 + i, tin: 0.2, tout: 0.5, tipEnd: 0.05, ref: 300, body: false }); }
  }

  // open ink ring (arcs with gaps) on the water, drawn into the layer L
  function ring(L, x, y, rx, a, seed, ry) {
    ry = ry ?? rx * 0.26; const r = rng(seed * 5 + 2); let ang = r() * 6;
    for (let s = 0; s < 3; s++) {
      const sweep = 1.3 + r() * 1.3, pts = [];
      for (let i = 0; i <= 12; i++) { const q = ang + (sweep * i) / 12; pts.push([x + Math.cos(q) * rx, y + Math.sin(q) * ry]); }
      brush(L, pts, { w: 3.4, a, dry: 0.3, load: 0, n: 3, seed: seed * 11 + s, tin: 0.2, tout: 0.4, tipEnd: 0.05, ref: 200, wet: 0.1 });
      ang += sweep + 0.5 + r() * 0.8;
    }
  }

  // mist canvas (width W+400, drawn destination-out over the ink): soft horizontal bands. bands: [y, ry, a, rx?]
  function mistCanvas(h, bands, seed) {
    const c = mk(1480, h), g = c.getContext("2d"), r = rng(seed);
    for (const [y, ry, a, ph] of bands) {
      for (let i = 0; i < 9; i++) {
        const cx = 80 + i * 160 + (r() - 0.5) * 140 + (ph || 0), rx = 220 + 220 * r(), cy = y + (r() - 0.5) * ry * 0.7, rr = ry * (0.6 + 0.6 * r());
        g.filter = `blur(${Math.round(ry * 0.45)}px)`; g.fillStyle = `rgba(0,0,0,${(a * (0.55 + 0.45 * r())).toFixed(3)})`;
        g.beginPath(); g.ellipse(cx, cy, rx, rr, 0, 0, 7); g.fill();
      }
    }
    g.filter = "none"; return c;
  }

  window.IWLAND = { peak, rock, reeds, streaks, ring, mistCanvas };
})();
// genhaha:a2da8ea518bc
