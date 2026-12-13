// iw-ink.js — ink-wash brush engine on Canvas 2D (deterministic, seeded). Part of templates/ink-wash (docs/76).
//   brush(L, pts, o)  centreline × pressure × width noise + bristles (ink load drops along the stroke, breaks on long-scale noise;
//                     `dry` 0 = wet solid stroke … 1 = flying white; `load` = loaded stroke, one side darker so it is its own contour)
//   mass(L, poly, o)  soft jittered polygon with a gradient (wet layer)      dot(L, x, y, r, o)  ink blot / moss dot
//   proc(...)         wet layer → bleed (blur) + edge pigment + granulation, then the dry layer on top with paper tooth
//   makePaper(pal)    procedural rice paper in the palette tone (mottling, fibres, flecks, grain, vignette) — baked ONCE per video
// L = { wet, dry, mask?, count, limit } : 2D contexts of the two ink layers; `limit` = paint-in (strokes appear in drawing order).
(function () {
  const W = 1080, H = 1920;
  const mk = (w = W, h = H) => { const c = document.createElement("canvas"); c.width = w; c.height = h; return c; };
  function hash2(a, b) { let h = (Math.imul(a | 0, 374761393) + Math.imul(b | 0, 668265263)) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); h ^= h >>> 16; return (h >>> 0) / 4294967296; }
  function noise1(seed, x) { const i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f); return hash2(seed, i) * (1 - u) + hash2(seed, i + 1) * u; }
  function rng(seed) { let a = (seed >>> 0) || 1; return function () { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v), lerp = (a, b, t) => a + (b - a) * t;
  const sst = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

  // five tones: colour drifts from cool grey (thin ink) to warm black (thick ink)
  const TONE = { jiao: 0.96, nong: 0.82, zhong: 0.6, dan: 0.34, qing: 0.16 };
  function inkCol(a) { const k = clamp((a - 0.12) / 0.84, 0, 1); return [Math.round(lerp(82, 19, k)), Math.round(lerp(88, 15, k)), Math.round(lerp(96, 11, k))]; }
  const rgba = (c, a) => `rgba(${c[0]},${c[1]},${c[2]},${clamp(a, 0, 1).toFixed(3)})`;
  const VERMILION = [176, 46, 34];

  // Catmull-Rom through control points, then resampled by arc length
  function curve(p) {
    if (p.length < 3) return p.slice();
    const out = [];
    for (let i = 0; i < p.length - 1; i++) {
      const p0 = p[Math.max(0, i - 1)], p1 = p[i], p2 = p[i + 1], p3 = p[Math.min(p.length - 1, i + 2)];
      const n = Math.max(2, Math.ceil(Math.hypot(p2[0] - p1[0], p2[1] - p1[1]) / 3));
      for (let k = 0; k < n; k++) {
        const t = k / n, t2 = t * t, t3 = t2 * t;
        out.push([0.5 * (2 * p1[0] + (-p0[0] + p2[0]) * t + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3),
                  0.5 * (2 * p1[1] + (-p0[1] + p2[1]) * t + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3)]);
      }
    }
    out.push(p[p.length - 1]);
    return out;
  }
  function resample(pts, step) {
    const d = curve(pts), cum = [0];
    for (let i = 1; i < d.length; i++) cum.push(cum[i - 1] + Math.hypot(d[i][0] - d[i - 1][0], d[i][1] - d[i - 1][1]));
    const len = cum[cum.length - 1] || 1e-3, n = Math.max(4, Math.ceil(len / step)) + 1;
    const xs = new Float32Array(n), ys = new Float32Array(n), nx = new Float32Array(n), ny = new Float32Array(n);
    let j = 0;
    for (let i = 0; i < n; i++) {
      const s = (len * i) / (n - 1);
      while (j < cum.length - 2 && cum[j + 1] < s) j++;
      const seg = cum[j + 1] - cum[j] || 1, f = clamp((s - cum[j]) / seg, 0, 1);
      xs[i] = lerp(d[j][0], d[Math.min(j + 1, d.length - 1)][0], f); ys[i] = lerp(d[j][1], d[Math.min(j + 1, d.length - 1)][1], f);
    }
    for (let i = 0; i < n; i++) {
      const a = Math.max(0, i - 1), b = Math.min(n - 1, i + 1); let tx = xs[b] - xs[a], ty = ys[b] - ys[a]; const l = Math.hypot(tx, ty) || 1;
      nx[i] = -ty / l; ny[i] = tx / l;
    }
    return { n, xs, ys, nx, ny, len };
  }
  const skip = (L) => { const c = L.count++; return L.limit != null && c >= L.limit; };

  // the brush. o: w width, a tone opacity, dry, load, side (+1/-1 dark side), n bristles, seed, boil, tin/tout tapers, wet halo, col
  function brush(L, pts, o) {
    if (skip(L)) return;
    const a = o.a ?? 0.8, dry = o.dry ?? 0.2, load = o.load ?? 0.4, wd = o.w ?? 8, seed = (o.seed ?? 1) | 0, boil = o.boil ?? 0;
    const S = resample(pts, clamp(wd / 4, 1.2, 4)), N = S.n, REF = o.ref ?? 320;
    const tin = o.tin ?? 0.12, tout = o.tout ?? 0.3, tipEnd = o.tipEnd ?? 0.12, side = o.side ?? -1;
    const col = o.col || inkCol(a), wv = new Float32Array(N);
    for (let i = 0; i < N; i++) {
      const s = i / (N - 1);
      const pin = (o.blunt ? 0.7 : 0.3) + (o.blunt ? 0.3 : 0.7) * sst(0, tin, s), pout = 1 - (1 - tipEnd) * sst(1 - tout, 1, s);
      const nz = 1 + 0.26 * (noise1(seed * 7 + 3, (s * REF) / 46 + boil * 0.11) - 0.5) * 2;
      wv[i] = wd * pin * pout * nz * (o.press ? o.press(s) : 1);
    }
    const g = L.dry;
    // solid body (dry layer) + wet halo (wet layer)
    if (dry < 0.78 && o.body !== false) {
      const poly = [];
      for (let i = 0; i < N; i++) { const e = 0.5 + 0.06 * (noise1(seed * 13 + 1, i * 0.21) - 0.5); poly.push([S.xs[i] + S.nx[i] * wv[i] * e, S.ys[i] + S.ny[i] * wv[i] * e]); }
      for (let i = N - 1; i >= 0; i--) { const e = 0.5 + 0.06 * (noise1(seed * 17 + 5, i * 0.21) - 0.5); poly.push([S.xs[i] - S.nx[i] * wv[i] * e, S.ys[i] - S.ny[i] * wv[i] * e]); }
      g.fillStyle = rgba(col, a * 0.6 * (1 - dry / 0.78)); fillPoly(g, poly);
      const wet = o.wet ?? 0.5;
      if (wet > 0 && L.wet) { L.wet.fillStyle = rgba(col, a * wet * 0.42); L.wet.strokeStyle = rgba(col, a * wet * 0.3); L.wet.lineWidth = Math.max(1, wd * 0.22); L.wet.lineJoin = "round"; fillPoly(L.wet, poly, true); }
    }
    // bristles
    const r = rng(seed * 131 + 17), nb = o.n ?? clamp(Math.round(wd / 2.1), 3, 46), bw = Math.max(0.7, (wd / nb) * 2.0);
    g.lineCap = "round"; g.lineJoin = "round";
    for (let b = 0; b < nb; b++) {
      const pos = -1 + (2 * (b + 0.5)) / nb + (r() - 0.5) * (0.7 / nb);
      const L0 = (0.74 + 0.26 * r()) * (r() < dry * 0.45 ? 0.55 : 1), drop = (0.22 + dry * 1.05) * (0.7 + 0.6 * r()), sc = 22 + 55 * r(), lw = bw * (0.75 + 0.5 * r());
      const q = (1 + pos * side) / 2, sf = 1 - load + load * (0.18 + 0.82 * Math.pow(q, 1.6));
      const ab = a * sf * (dry < 0.78 ? 0.36 : 0.7) * (0.82 + 0.36 * r());
      g.strokeStyle = rgba(col, ab); g.lineWidth = lw; g.beginPath();
      let on = false;
      for (let i = 0; i < N; i++) {
        const s = i / (N - 1), ld = L0 - drop * s;
        const th = ld * (0.45 + 0.9 * (1 - dry)) + (1 - dry) * 0.3;
        const v = noise1(seed * 977 + b * 31, (s * REF) / sc);
        const off = pos * wv[i] * 0.47, x = S.xs[i] + S.nx[i] * off, y = S.ys[i] + S.ny[i] * off;
        if (v < th) { if (on) g.lineTo(x, y); else { g.moveTo(x, y); on = true; } } else on = false;
      }
      g.stroke();
    }
    return S;
  }
  function fillPoly(g, p, alsoStroke) { g.beginPath(); g.moveTo(p[0][0], p[0][1]); for (let i = 1; i < p.length; i++) g.lineTo(p[i][0], p[i][1]); g.closePath(); g.fill(); if (alsoStroke) g.stroke(); }
  function jitter(poly, amp, seed, step = 7) {
    const out = []; let acc = 0;
    for (let i = 0; i < poly.length; i++) {
      const p = poly[i], q = poly[(i + 1) % poly.length], l = Math.hypot(q[0] - p[0], q[1] - p[1]), n = Math.max(1, Math.ceil(l / step));
      const nx = -(q[1] - p[1]) / (l || 1), ny = (q[0] - p[0]) / (l || 1);
      for (let k = 0; k < n; k++) { const t = k / n, d = (noise1(seed, (acc + t * l) / 26) - 0.5) * 2 * amp + (noise1(seed + 9, (acc + t * l) / 7) - 0.5) * amp * 0.5; out.push([lerp(p[0], q[0], t) + nx * d, lerp(p[1], q[1], t) + ny * d]); }
      acc += l;
    }
    return out;
  }
  // soft mass: o.a top alpha, o.a2 bottom alpha, o.g gradient [x0,y0,x1,y1], o.soft blur, o.jit edge jitter, o.layer "dry"|"wet", o.col
  function mass(L, poly, o) {
    if (skip(L)) return;
    const g = o.layer === "dry" ? L.dry : L.wet, a = o.a ?? 0.3, a2 = o.a2 ?? a, col = o.col || inkCol(Math.max(a, a2));
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity; for (const p of poly) { x0 = Math.min(x0, p[0]); y0 = Math.min(y0, p[1]); x1 = Math.max(x1, p[0]); y1 = Math.max(y1, p[1]); }
    const gl = o.g || [x0, y0, x0, y1], gr = g.createLinearGradient(gl[0], gl[1], gl[2], gl[3]);
    gr.addColorStop(0, rgba(col, a)); gr.addColorStop(1, rgba(col, a2));
    g.fillStyle = gr; if (o.soft) g.filter = `blur(${o.soft.toFixed(1)}px)`;
    fillPoly(g, jitter(poly, o.jit ?? Math.min(6, (x1 - x0 + y1 - y0) * 0.02), (o.seed ?? 3) | 0));
    g.filter = "none";
  }
  function ellipse(cx, cy, rx, ry, rot = 0, n = 28) { const p = [], c = Math.cos(rot), s = Math.sin(rot); for (let i = 0; i < n; i++) { const t = (i / n) * Math.PI * 2, x = Math.cos(t) * rx, y = Math.sin(t) * ry; p.push([cx + x * c - y * s, cy + x * s + y * c]); } return p; }
  function dot(L, x, y, r, o = {}) { mass(L, ellipse(x, y, r * (o.sx ?? 1), r * (o.sy ?? 1), o.rot || 0, 14), { a: o.a ?? 0.9, a2: o.a2 ?? (o.a ?? 0.9) * 0.8, soft: o.soft ?? Math.max(0.6, r * 0.12), jit: r * 0.18, seed: o.seed, layer: o.layer, col: o.col }); }

  // grain / paper tooth: an alpha speckle map baked once
  let GRAIN = null;
  function grain() {
    if (GRAIN) return GRAIN;
    const c = mk(), g = c.getContext("2d"), id = g.createImageData(W, H), d = id.data, r = rng(4242);
    for (let i = 0; i < W * H; i++) { const v = r(); const a = v > 0.82 ? (v - 0.82) * 5 * 200 : v < 0.08 ? 60 : 0; d[i * 4 + 3] = a; }
    g.putImageData(id, 0, 0);
    // fibre tracks (tooth along fibres)
    g.lineCap = "round";
    for (let i = 0; i < 1400; i++) { const x = r() * W, y = r() * H, l = 20 + r() * 70, an = r() * Math.PI; g.strokeStyle = `rgba(0,0,0,${(0.25 + r() * 0.4).toFixed(2)})`; g.lineWidth = 0.6 + r() * 0.8; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + Math.cos(an) * l * 0.5 + (r() - 0.5) * 10, y + Math.sin(an) * l * 0.5 + (r() - 0.5) * 10, x + Math.cos(an) * l, y + Math.sin(an) * l); g.stroke(); }
    return (GRAIN = c);
  }

  // wet + dry → ink layer. o.bleed (px), o.edge (pigment at the edge of washes), o.gran, o.tooth, o.after(ctx) e.g. mist lifting
  function proc(wet, dry, out, tmp, o = {}) {
    const g = out.getContext("2d"), t = tmp.getContext("2d"), W = wet.width, H = wet.height, gr = grain();
    const tileGrain = () => { for (let y = 0; y < H; y += gr.height) for (let x = 0; x < W; x += gr.width) g.drawImage(gr, x, y); };
    g.globalCompositeOperation = "source-over"; g.globalAlpha = 1; g.clearRect(0, 0, W, H);
    g.filter = `blur(${o.bleed ?? 2.2}px)`; g.drawImage(wet, 0, 0); g.filter = "none";
    // edge pigment accumulation: wet minus its wide blur leaves a rim at the wash edge
    t.globalCompositeOperation = "source-over"; t.clearRect(0, 0, t.canvas.width, t.canvas.height); t.drawImage(wet, 0, 0);
    t.globalCompositeOperation = "destination-out"; t.filter = `blur(${o.edgeR ?? 9}px)`; t.drawImage(wet, 0, 0); t.filter = "none"; t.globalCompositeOperation = "source-over";
    g.globalAlpha = o.edge ?? 0.75; g.filter = "blur(0.8px)"; g.drawImage(tmp, 0, 0); g.filter = "none"; g.globalAlpha = 1;
    g.globalCompositeOperation = "destination-out"; g.globalAlpha = o.gran ?? 0.2; tileGrain();
    g.globalCompositeOperation = "source-over"; g.globalAlpha = 1; g.drawImage(dry, 0, 0);
    g.globalCompositeOperation = "destination-out"; g.globalAlpha = o.tooth ?? 0.12; tileGrain(); g.globalAlpha = 1;
    g.globalCompositeOperation = "source-over";
    if (o.after) o.after(g);
  }

  function makePaper(pal) {
    pal = pal || {};
    const c = mk(), g = c.getContext("2d"), r = rng(777);
    g.fillStyle = pal.paper || "#f2ecde"; g.fillRect(0, 0, W, H);
    // cloud mottling: two octaves of low-res value noise, upscaled smoothly
    for (const [cw, ch, amp] of [[18, 32, 0.07], [72, 128, 0.04]]) {
      const s = mk(cw, ch), sg = s.getContext("2d"), id = sg.createImageData(cw, ch);
      for (let i = 0; i < cw * ch; i++) { const v = r(); id.data[i * 4] = v > 0.5 ? 255 : 150; id.data[i * 4 + 1] = v > 0.5 ? 250 : 128; id.data[i * 4 + 2] = v > 0.5 ? 236 : 96; id.data[i * 4 + 3] = Math.abs(v - 0.5) * 2 * amp * 255; }
      sg.putImageData(id, 0, 0); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = "high"; g.drawImage(s, 0, 0, W, H);
    }
    // long fibres, light and dark
    g.lineCap = "round";
    for (let i = 0; i < 1500; i++) {
      const x = r() * W, y = r() * H, l = 14 + r() * 80, an = r() * Math.PI * 2, dark = r() < 0.55;
      g.strokeStyle = dark ? `rgba(120,98,66,${(0.015 + r() * 0.035).toFixed(3)})` : `rgba(255,253,244,${(0.1 + r() * 0.18).toFixed(3)})`;
      g.lineWidth = 0.5 + r() * 1.1; g.beginPath(); g.moveTo(x, y);
      g.bezierCurveTo(x + Math.cos(an) * l * 0.3 + (r() - 0.5) * 14, y + Math.sin(an) * l * 0.3 + (r() - 0.5) * 14, x + Math.cos(an) * l * 0.7 + (r() - 0.5) * 14, y + Math.sin(an) * l * 0.7 + (r() - 0.5) * 14, x + Math.cos(an) * l, y + Math.sin(an) * l); g.stroke();
    }
    // pulp flecks
    for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(${r() < 0.7 ? "96,78,54" : "150,120,80"},${(0.08 + r() * 0.22).toFixed(3)})`; g.beginPath(); g.ellipse(r() * W, r() * H, 0.5 + r() * 1.6, 0.4 + r() * 1.0, r() * 3, 0, Math.PI * 2); g.fill(); }
    // fine grain
    const id = g.getImageData(0, 0, W, H), d = id.data;
    for (let i = 0; i < d.length; i += 4) { const n = (r() - 0.5) * 9; d[i] += n; d[i + 1] += n; d[i + 2] += n * 0.9; }
    g.putImageData(id, 0, 0);
    // light vignette
    const vg = g.createRadialGradient(W / 2, H * 0.45, H * 0.3, W / 2, H * 0.5, H * 0.78), vc = pal.vignette || "120,96,60";
    vg.addColorStop(0, `rgba(${vc},0)`); vg.addColorStop(1, `rgba(${vc},${pal.vigA ?? 0.16})`); g.fillStyle = vg; g.fillRect(0, 0, W, H);
    return c;
  }

  window.IWINK = { W, H, mk, rng, noise1, hash2, clamp, lerp, sst, TONE, inkCol, rgba, VERMILION, brush, mass, dot, ellipse, jitter, fillPoly, proc, makePaper, grain, resample };
})();
// genhaha:a2da8ea518bc
