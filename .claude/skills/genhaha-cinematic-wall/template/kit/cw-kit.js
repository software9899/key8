// cw-kit.js — cinematic-wall player: draws the plan from cw-plan.js on ONE canvas as a pure function of time.
// One continuous camera over one wall of photos, clippings, documents, stamps, numbers and maps; every hit lands on
// the spoken word. Canvas port of the cinematic-skill engine (MIT, github.com/Moh4696/cinematic-skill; Skia → Canvas2D).
//   CW.boot(tl, SCENE)   validate (cw-validate.js) → red card, or load images + fonts, plan, draw. window.__hf.buildReady.cw
// Presenter (optional): if the page has #m-wrap sprites, Motion(tl).presenter() lip-syncs it; heroes are framed away from it.
(function () {
  const P = window.CWPLAN, K = (window.CW = window.CW || {});
  const { clamp, ramp, easeOut, easeInOut, easeBack } = P;
  const rgba = (c, a = 1) => `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${clamp(a)})`;
  const col = (v, dflt) => (Array.isArray(v) ? v : typeof v === "string" && v[0] === "#" ? [parseInt(v.slice(1, 3), 16), parseInt(v.slice(3, 5), 16), parseInt(v.slice(5, 7), 16)] : P.COLORS[v] || dflt);
  const FONT = { cond: ['600', '"Oswald", "Kanit", sans-serif'], label: ['700', '"Kanit", sans-serif'], labelm: ['500', '"Kanit", sans-serif'],
    serif: ['400', '"Noto Serif Thai", Georgia, serif'], serifb: ['800', '"Noto Serif Thai", Georgia, serif'], mono: ['700', '"Courier Prime", "Kanit", monospace'], hand: ['italic 400', '"Noto Serif Thai", Georgia, serif'] };
  const font = (role, size) => { const f = FONT[role] || FONT.cond; return `${f[0]} ${Math.max(1, size)}px ${f[1]}`; };
  const mk = (w, h) => { const c = document.createElement("canvas"); c.width = Math.max(1, Math.ceil(w)); c.height = Math.max(1, Math.ceil(h)); return c; };

  // ---------------------------------------------------------------- procedural textures (no files)
  function valueNoise(size, cells, seed) {
    const r = P.rng(seed), g = new Float32Array(cells * cells).map(() => r() * 2 - 1), out = new Float32Array(size * size);
    for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
      const fx = (x / size) * cells, fy = (y / size) * cells, x0 = Math.floor(fx), y0 = Math.floor(fy), u = fx - x0, v = fy - y0;
      const s = (t) => t * t * (3 - 2 * t), a = g[(y0 % cells) * cells + (x0 % cells)], b = g[(y0 % cells) * cells + ((x0 + 1) % cells)];
      const c = g[((y0 + 1) % cells) * cells + (x0 % cells)], d = g[((y0 + 1) % cells) * cells + ((x0 + 1) % cells)];
      out[y * size + x] = (a + (b - a) * s(u)) * (1 - s(v)) + (c + (d - c) * s(u)) * s(v);
    }
    return out;
  }
  function texture(kind) {
    const N = 512, cv = mk(N, N), cx = cv.getContext("2d"), im = cx.createImageData(N, N), d = im.data;
    const n1 = valueNoise(N, 12, 1), n2 = valueNoise(N, 48, 2), n3 = valueNoise(N, 160, 3), sp = P.rng(4);
    const base = { cork: [92, 62, 38], slate: [34, 40, 46], charcoal: [30, 29, 28], paper: [232, 229, 222], studio: [222, 220, 216], night: [16, 20, 32], blueprint: [22, 52, 98],
      office: [190, 198, 206], casefile: [212, 182, 128], graphpaper: [238, 236, 224], cyanotype: [18, 92, 152], velvet: [62, 16, 26] }[kind] || [92, 62, 38];
    const amt = { cork: 0.16, slate: 0.08, charcoal: 0.12, paper: 0.035, studio: 0.025, night: 0.1, blueprint: 0.06, office: 0.045, casefile: 0.075, graphpaper: 0.02, cyanotype: 0.05, velvet: 0.09 }[kind] ?? 0.08;
    for (let i = 0; i < N * N; i++) {
      let v = (0.55 * n1[i] + 0.35 * n2[i] + 0.25 * n3[i]) * amt;
      if (kind === "cork") { const r = sp(); v += r > 0.985 ? -0.3 : r < 0.012 ? 0.17 : 0; }
      let c = base.map((b) => b * (1 + v));
      if (kind === "cork") { const l = (c[0] + c[1] + c[2]) / 3; c = c.map((q, j) => (l + (q - l) * 0.55) * 0.45 + [12, 10, 9][j] * 0.55); }
      if (kind === "blueprint") { const x = i % N, y = (i / N) | 0, g = x % 64 < 2 || y % 64 < 2 ? (x % 256 < 2 || y % 256 < 2 ? 0.5 : 0.22) : 0; c = c.map((q, j) => q + g * [120, 160, 200][j]); }
      if (kind === "cyanotype") { const x = i % N, y = (i / N) | 0, g = x % 64 < 2 || y % 64 < 2 ? (x % 256 < 3 || y % 256 < 3 ? 0.62 : 0.3) : 0; c = c.map((q, j) => q + g * [200, 215, 225][j]); }
      if (kind === "graphpaper") { const x = i % N, y = (i / N) | 0, g = x % 32 < 1 || y % 32 < 1 ? (x % 128 < 2 || y % 128 < 2 ? 0.2 : 0.09) : 0; c = [c[0] * (1 - g * 0.9), c[1] * (1 - g * 0.55), c[2] * (1 - g * 0.2)]; }
      if (kind === "casefile") { const f = n3[i] * 0.05 + (sp() > 0.985 ? -0.05 : 0); c = c.map((q) => q * (1 + f)); }
      if (kind === "velvet") { const f = n2[i] * 0.06; c = c.map((q) => q * (1 + f)); }
      d[i * 4] = c[0]; d[i * 4 + 1] = c[1]; d[i * 4 + 2] = c[2]; d[i * 4 + 3] = 255;
    }
    cx.putImageData(im, 0, 0);
    return cv;
  }
  function wearMask() {           // speckles that knock ink out of stamps and big type
    const W = 768, H = 256, cv = mk(W, H), cx = cv.getContext("2d"), im = cx.createImageData(W, H), r = P.rng(7);
    for (let i = 0; i < W * H; i++) im.data[i * 4 + 3] = Math.min(255, r() ** 7 * 255 * 1.6);
    cx.putImageData(im, 0, 0); return cv;
  }

  // ---------------------------------------------------------------- images (graded once on load)
  const TONES = { bw: [[15, 15, 16], [238, 236, 231]], sepia: [[28, 20, 14], [240, 226, 200]], duotone: [[16, 14, 52], [250, 214, 150]], cold: [[10, 16, 28], [226, 238, 248]], noir: [[3, 3, 4], [246, 245, 242]] };
  function grade(img, mode, kind) {
    const s = Math.min(1, 2048 / Math.max(img.naturalWidth, img.naturalHeight)), w = Math.round(img.naturalWidth * s), h = Math.round(img.naturalHeight * s);
    const cv = mk(w, h), cx = cv.getContext("2d"); cx.drawImage(img, 0, 0, w, h);
    if (mode === "natural" && kind !== "doc") return cv;
    const film = mode === "warm-film" && (kind === "photo" || kind === "color");   // colour film look: lifted blacks, warm cast, soft contrast
    if (mode === "warm-film" && !film) mode = "sepia";
    const im = cx.getImageData(0, 0, w, h), d = im.data;
    const tones = TONES[mode] || TONES.bw, con = mode === "noir" ? 1.38 : 1.12;
    let lo = 255, hi = 0;
    for (let i = 0; i < d.length; i += 16) { const l = d[i] * 0.3 + d[i + 1] * 0.59 + d[i + 2] * 0.11; if (l < lo) lo = l; if (l > hi) hi = l; }
    const span = Math.max(30, hi - lo);
    for (let i = 0; i < d.length; i += 4) {
      if (film) { for (let j = 0; j < 3; j++) { let v = (d[i + j] - 128) * 1.06 + 128; v = v * 0.92 + 16; d[i + j] = v * [1.06, 1.0, 0.88][j]; } continue; }
      if (kind === "color") { d[i + 1] *= 0.97; d[i + 2] *= 0.9; continue; }
      let l = (d[i] * 0.3 + d[i + 1] * 0.59 + d[i + 2] * 0.11 - lo) / span;
      if (kind === "doc") { const g = d[i] * 0.3 + d[i + 1] * 0.59 + d[i + 2] * 0.11; for (let j = 0; j < 3; j++) d[i + j] = g + (d[i + j] - g) * 0.45; continue; }
      l = kind === "paper" ? clamp(l * 0.92 + 0.06) : clamp((l - 0.5) * con + 0.5);
      for (let j = 0; j < 3; j++) d[i + j] = tones[0][j] + (tones[1][j] - tones[0][j]) * l;
    }
    cx.putImageData(im, 0, 0); return cv;
  }

  // ---------------------------------------------------------------- text helpers
  function text(cx, s, x, y, size, role, c, a, track = 0, align = "center", reveal = null) {
    cx.font = font(role, size); cx.letterSpacing = `${track * size}px`; cx.textAlign = align; cx.textBaseline = "alphabetic";
    cx.fillStyle = rgba(c, a);
    cx.fillText(reveal == null ? s : [...s].slice(0, Math.floor(reveal)).join(""), x, y);
    cx.letterSpacing = "0px";
  }
  function measure(cx, s, size, role, track = 0) { cx.font = font(role, size); cx.letterSpacing = `${track * size}px`; const w = cx.measureText(s).width; cx.letterSpacing = "0px"; return w; }

  // greedy wrap for any language: Thai has no spaces, so break on Intl.Segmenter word boundaries when the browser has it
  let SEG = null; try { SEG = new Intl.Segmenter("th", { granularity: "word" }); } catch (e) {}
  function wrapText(cx, str, size, role, maxw) {
    const out = [];
    for (const para of String(str).split("\n")) {
      const parts = SEG ? [...SEG.segment(para)].map((x) => x.segment) : para.split(/(\s+)/); let line = "";
      for (const sg of parts) { const tr = line + sg; if (line && measure(cx, tr.trim(), size, role) > maxw) { out.push(line.trim()); line = sg.trimStart(); } else line = tr; }
      out.push(line.trim());
    }
    return out.filter((l, i, a) => l || a.length === 1);
  }
  function fitLines(cx, str, size, role, maxw, maxh, lh = 1.3) {            // shrink the type until the wrapped text fits the box
    let sz = size, lines = wrapText(cx, str, sz, role, maxw);
    for (let g = 0; g < 14 && lines.length * sz * lh > maxh && sz > size * 0.45; g++) { sz *= 0.92; lines = wrapText(cx, str, sz, role, maxw); }
    return { lines, size: sz };
  }
  const roundPath = (cx, x, y, w, h, r) => { cx.beginPath(); cx.roundRect(x, y, w, h, r); };

  // static type / stamps → bitmap once (with wear), drawn scaled every frame
  const CS = 0.6;                                                    // cache px per world unit (≥ the closest zoom used)
  function typeBitmap(R, it) {
    if (it._bmp) return it._bmp;
    const m = R.mcx, size = it.size, role = it.font || "cond", track = it.track ?? 0.04;
    const tw = measure(m, it.text, size, role, track), pad = size * 0.5, W = (tw + pad * 2) * CS, H = size * 1.7 * CS;
    const cv = mk(W, H), cx = cv.getContext("2d"); cx.scale(CS, CS);
    const x = tw / 2 + pad, y = size * 1.15, c = col(it.color, R.look.ink === "dark" ? P.COLORS.ink : P.COLORS.white);
    if (it.shadow !== false && !it.bar) text(cx, it.text, x + 6, y + 14, size, role, [0, 0, 0], 0.55, track);
    text(cx, it.text, x, y, size, role, c, 1, track);
    if (it.grunge !== false) { cx.globalCompositeOperation = "destination-out"; cx.drawImage(R.wear, x - tw / 2 - 20, y - size, tw + 40, size * 1.15); }
    return (it._bmp = { cv, w: W / CS, h: H / CS, ox: x, oy: y, tw });
  }
  function stampBitmap(R, it) {
    if (it._bmp) return it._bmp;
    const m = R.mcx, size = it.size, tw = measure(m, it.text, size, "cond", 0.05), pad = size * 0.42, W = tw + 2 * pad, H = size * 1.55, sw = size * 0.09;
    const cv = mk((W + sw * 2) * CS, (H + sw * 2) * CS), cx = cv.getContext("2d"); cx.scale(CS, CS); cx.translate(W / 2 + sw, H / 2 + sw);
    const c = col(it.color, [168, 26, 22]);
    if (it.solid) { cx.fillStyle = rgba(c); cx.beginPath(); cx.roundRect(-W / 2 - sw, -H / 2 - sw, W + 2 * sw, H + 2 * sw, 22); cx.fill(); cx.strokeStyle = "rgba(250,244,230,0.85)"; cx.lineWidth = sw * 0.45; cx.beginPath(); cx.roundRect(-W / 2 + sw * 0.4, -H / 2 + sw * 0.4, W - sw * 0.8, H - sw * 0.8, 14); cx.stroke(); text(cx, it.text, 0, size * 0.36, size, "cond", [250, 244, 230], 1, 0.05); }
    else { cx.strokeStyle = rgba(c); cx.lineWidth = sw; cx.beginPath(); cx.roundRect(-W / 2, -H / 2, W, H, 18); cx.stroke();
    text(cx, it.text, 0, size * 0.36, size, "cond", c, 1, 0.05); }
    cx.globalCompositeOperation = "destination-out"; cx.drawImage(R.wear, -W / 2, -H / 2, W, H);
    return (it._bmp = { cv, w: W + sw * 2, h: H + sw * 2 });
  }

  // ---------------------------------------------------------------- shapes
  function partial(pts, u) {            // first fraction u of a polyline by length
    if (u >= 1) return pts;
    let L = 0; const seg = []; for (let i = 1; i < pts.length; i++) { const d = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); seg.push(d); L += d; }
    let want = L * clamp(u); const out = [pts[0]];
    for (let i = 1; i < pts.length && want > 0; i++) {
      if (seg[i - 1] <= want) { out.push(pts[i]); want -= seg[i - 1]; } else { const f = want / seg[i - 1]; out.push([pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * f, pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * f]); want = 0; }
    }
    return out;
  }
  const quad = (a, c, b, n = 48) => Array.from({ length: n + 1 }, (_, i) => { const t = i / n, u = 1 - t; return [u * u * a[0] + 2 * u * t * c[0] + t * t * b[0], u * u * a[1] + 2 * u * t * c[1] + t * t * b[1]]; });
  const cubic = (a, b, c, d, n = 48) => Array.from({ length: n + 1 }, (_, i) => { const t = i / n, u = 1 - t; return [0, 1].map((k) => u * u * u * a[k] + 3 * u * u * t * b[k] + 3 * u * t * t * c[k] + t * t * t * d[k]); });
  function poly(cx, pts) { cx.beginPath(); pts.forEach((p, i) => (i ? cx.lineTo(p[0], p[1]) : cx.moveTo(p[0], p[1]))); }
  function pin(cx, x, y, r, a, k) {
    cx.save(); cx.shadowColor = "rgba(0,0,0,0.45)"; cx.shadowBlur = r * 0.6 * k; cx.shadowOffsetX = r * 0.35 * k; cx.shadowOffsetY = r * 0.55 * k;
    cx.fillStyle = rgba([176, 30, 26], a); cx.beginPath(); cx.arc(x, y, r, 0, 7); cx.fill(); cx.restore();
    cx.fillStyle = rgba([255, 210, 200], 0.55 * a); cx.beginPath(); cx.arc(x - r * 0.3, y - r * 0.3, r * 0.35, 0, 7); cx.fill();
  }
  function tape(cx, x, y, w, rot, a) {
    cx.save(); cx.translate(x, y); cx.rotate((rot * Math.PI) / 180); cx.shadowColor = `rgba(0,0,0,${0.3 * a})`; cx.shadowBlur = 8; cx.shadowOffsetY = 5;
    cx.fillStyle = `rgba(232,222,184,${0.82 * a})`; cx.beginPath(); const h = w * 0.34, z = h / 6; cx.moveTo(-w / 2, -h / 2);
    for (let i = 0; i <= 6; i++) cx.lineTo(-w / 2 + (i % 2 ? z : 0), -h / 2 + (h * i) / 6); cx.lineTo(w / 2, h / 2);
    for (let i = 6; i >= 0; i--) cx.lineTo(w / 2 - (i % 2 ? z : 0), -h / 2 + (h * i) / 6); cx.closePath(); cx.fill(); cx.restore();
  }
  function clip(cx, x, y, sz, a, k) {                  // paper clip: two nested loops of steel wire
    cx.save(); cx.translate(x, y); cx.lineCap = "round"; cx.lineJoin = "round"; cx.shadowColor = `rgba(0,0,0,${0.4 * a})`; cx.shadowBlur = 8 * k; cx.shadowOffsetX = 4; cx.shadowOffsetY = 8;
    cx.strokeStyle = rgba([186, 192, 200], a); cx.lineWidth = sz * 0.075; const w = sz * 0.56, h = sz * 1.5, r = w / 2;
    cx.beginPath(); cx.moveTo(-r, h * 0.28); cx.lineTo(-r, -h / 2 + r); cx.arc(0, -h / 2 + r, r, Math.PI, 0); cx.lineTo(r, h / 2 - r); cx.arc(0, h / 2 - r, r, 0, Math.PI); cx.lineTo(-r * 0.4, h / 2 - r - h * 0.34); cx.stroke();
    cx.beginPath(); cx.moveTo(-r * 0.4, h / 2 - r - h * 0.34); cx.lineTo(-r * 0.4, -h / 2 + r * 1.8); cx.arc(0.0, -h / 2 + r * 1.8, r * 0.4, Math.PI, 0); cx.lineTo(r * 0.4, h * 0.12); cx.stroke(); cx.restore();
  }
  function shadowed(cx, k, blur, ox, oy, a, fn) { cx.save(); cx.shadowColor = `rgba(0,0,0,${0.55 * a})`; cx.shadowBlur = blur * k; cx.shadowOffsetX = ox * k; cx.shadowOffsetY = oy * k; fn(); cx.restore(); }
  function label(cx, R, s, x, y, a, size, rot, reveal, c) {
    const tw = measure(cx, s, size, "cond", 0.06), pad = size * 0.45, W = tw + 2 * pad, H = size * 1.25, u = easeOut(reveal);
    cx.save(); cx.translate(x, y); cx.rotate((rot * Math.PI) / 180);
    shadowed(cx, R.k, 10, 8, 12, a * 0.8, () => { cx.fillStyle = rgba(c, a); cx.fillRect(-W / 2, 0, W * u, H); });
    cx.beginPath(); cx.rect(-W / 2, 0, W * u, H); cx.clip();
    text(cx, s, 0, H * 0.8, size, "cond", [250, 246, 238], a, 0.06);
    cx.restore();
  }
  function tornPath(W, H, seed) {          // torn-paper outline centred on 0,0
    const r = P.rng(seed), p = new Path2D(), st = Math.max(W, H) / 70, m = Math.min(W, H);
    const edge = (x0, y0, x1, y1, nx, ny, first) => { const n = Math.max(2, (Math.hypot(x1 - x0, y1 - y0) / st) | 0); for (let i = 0; i < n; i++) { const q = i / n, d = r() * 0.011 * m + (r() < 0.06 ? (0.01 + r() * 0.01) * m : 0); const fn = first && !i ? "moveTo" : "lineTo"; p[fn](x0 + (x1 - x0) * q + nx * d, y0 + (y1 - y0) * q + ny * d); } };
    edge(-W / 2, -H / 2, W / 2, -H / 2, 0, 1, true); edge(W / 2, -H / 2, W / 2, H / 2, -1, 0); edge(W / 2, H / 2, -W / 2, H / 2, 0, -1); edge(-W / 2, H / 2, -W / 2, -H / 2, 1, 0); p.closePath(); return p;
  }
  const fade = (it, t) => (it.t_out == null ? 1 : 1 - ramp(t, it.t_out, 0.6));

  // ---------------------------------------------------------------- items
  const DRAW = {
    photo(cx, R, it, t) {
      let u = ramp(t, it.t_in, 0.5), s = 1 + 0.16 * (1 - easeOut(u)), a = ramp(t, it.t_in, 0.12), lift = 1 - easeOut(u), tx = 0, ty = 0, tr = 0;
      if (it.paper) { const v = easeBack(ramp(t, it.t_in, 0.42), 1.1); s = 1; lift = 1 - easeOut(ramp(t, it.t_in, 0.42)); tx = (1 - v) * 260; ty = (1 - v) * 900; tr = (1 - v) * 7; a = ramp(t, it.t_in, 0.08); }
      a *= fade(it, t); if (a <= 0) return;
      const img = R.img[it.ikey], w = it.iw, h = it.ih, b = it.b, bb = it.bb || 0, W = w + 2 * b, H = h + 2 * b + bb;
      cx.save(); cx.translate(it.x + tx, it.y + ty); cx.rotate(((it.rot + 3 * lift + tr) * Math.PI) / 180); cx.scale(s, s); cx.globalAlpha = a;
      const off = 18 + 70 * lift;
      if (it.paper) {
        const path = it._torn || (it._torn = (() => { const r = P.rng(P.hash(it.id)), p = new Path2D(), st = Math.max(W, H) / 70, m = Math.min(W, H);
          const edge = (x0, y0, x1, y1, nx, ny, first) => { const n = Math.max(2, (Math.hypot(x1 - x0, y1 - y0) / st) | 0); for (let i = 0; i < n; i++) { const q = i / n, d = r() * 0.011 * m + (r() < 0.06 ? (0.01 + r() * 0.01) * m : 0); const fn = first && !i ? "moveTo" : "lineTo"; p[fn](x0 + (x1 - x0) * q + nx * d, y0 + (y1 - y0) * q + ny * d); } };
          edge(-W / 2, -H / 2, W / 2, -H / 2, 0, 1, true); edge(W / 2, -H / 2, W / 2, H / 2, -1, 0); edge(W / 2, H / 2, -W / 2, H / 2, 0, -1); edge(-W / 2, H / 2, -W / 2, -H / 2, 1, 0); p.closePath(); return p; })());
        shadowed(cx, R.k, 22 + 50 * lift, off * 0.4, off, a, () => { cx.fillStyle = "rgb(240,237,230)"; cx.fill(path); });
        cx.save(); cx.clip(path); if (img) cx.drawImage(img, -w / 2, -H / 2 + b, w, h); cx.restore();
      } else {
        shadowed(cx, R.k, 22 + 50 * lift, off * 0.4, off, a, () => { cx.fillStyle = R.paperPat; cx.fillRect(-W / 2, -H / 2, W, H); });
        if (img) cx.drawImage(img, -w / 2, -H / 2 + b, w, h);
      }
      if (it.dim) { cx.fillStyle = `rgba(0,0,0,${it.dim})`; cx.fillRect(-W / 2, -H / 2, W, H); }
      if (it.frame === "polaroid" && it.caption) text(cx, it.caption, 0, H / 2 - bb * 0.32, bb * 0.36, "labelm", [52, 42, 34], a * 0.92, 0, "center");
      if (it.frame === "tape") { tape(cx, -W / 2 + W * 0.06, -H / 2 + W * 0.02, W * 0.22, -38, a); tape(cx, W / 2 - W * 0.06, -H / 2 + W * 0.02, W * 0.22, 38, a); }
      if (it.frame === "clip") clip(cx, -W * 0.28, -H / 2 + W * 0.03, W * 0.15, a, R.k);
      if (it.pin) pin(cx, it.paper ? -0.36 * W : 0, it.paper ? -H / 2 + 0.012 * H : -H / 2 + Math.max(b * 0.5, 0.03 * H), Math.max(26, 0.02 * W), a, R.k);
      cx.restore();
      if (it.label) { const la = ramp(t, it.labelAt, 0.15) * fade(it, t); if (la > 0) label(cx, R, it.label, it.x + tx, it.y + ty + (H / 2) * s + 30, la, Math.max(120, 0.068 * W), it.rot, ramp(t, it.labelAt, 0.4), col(it.labelColor, P.COLORS.red)); }
    },
    // art: a drawing (user .svg / alpha .png). No photo grade, no border, no pin unless asked: its own colours show. The vector is drawn straight from the <img> at the current zoom, so it stays crisp at any camera distance.
    art(cx, R, it, t) {
      const bh = it.behind, u = ramp(t, it.t_in, bh ? 0.7 : 0.5), s = bh ? 1 : 1 + 0.16 * (1 - easeOut(u)), lift = bh ? 0 : 1 - easeOut(u);
      const a = ramp(t, it.t_in, bh ? 0.7 : 0.12) * fade(it, t); if (a <= 0) return;
      const img = R.img[it.ikey]; if (!img) return;
      const w = it.iw, h = it.ih, b = it.b, W = it.w, H = it.h;
      cx.save(); cx.translate(it.x, it.y); cx.rotate(((it.rot + 3 * lift) * Math.PI) / 180); cx.scale(s, s); cx.globalAlpha = a; cx.imageSmoothingEnabled = true; cx.imageSmoothingQuality = "high";
      const off = 18 + 70 * lift, body = () => { if (it.frame === "paper") { cx.fillStyle = R.paperPat; cx.fillRect(-W / 2, -H / 2, W, H); } cx.drawImage(img, -w / 2, -H / 2 + b, w, h); };
      if (it.shadow || it.frame === "paper") shadowed(cx, R.k, 22 + 50 * lift, off * 0.4, off, it.shadow ? a : a * 0.8, body); else body();
      if (it.frame === "tape") { tape(cx, -W / 2 + W * 0.06, -H / 2 + W * 0.02, W * 0.18, -38, a); tape(cx, W / 2 - W * 0.06, -H / 2 + W * 0.02, W * 0.18, 38, a); }
      if (it.frame === "pin") pin(cx, 0, -H / 2 + Math.max(b * 0.5, 0.03 * H), Math.max(26, 0.02 * W), a, R.k);
      cx.restore();
      if (it.label) { const la = ramp(t, it.labelAt, 0.15) * fade(it, t); if (la > 0) label(cx, R, it.label, it.x, it.y + (H / 2) * s + 30, la, Math.max(120, 0.068 * W), it.rot, ramp(t, it.labelAt, 0.4), col(it.labelColor, P.COLORS.red)); }
    },
    note(cx, R, it, t) {
      const u = ramp(t, it.t_in, 0.45), s = 1 + 0.14 * (1 - easeOut(u)), lift = 1 - easeOut(u), a = ramp(t, it.t_in, 0.12) * fade(it, t); if (a <= 0) return;
      const W = it.w, H = it.h, f = W * 0.1, c = col(it.color, P.COLORS.yellow), c0 = c.map((q) => Math.min(255, q * 1.06 + 6)), c1 = c.map((q) => q * 0.9);
      cx.save(); cx.translate(it.x, it.y); cx.rotate(((it.rot + 3 * lift) * Math.PI) / 180); cx.scale(s, s); cx.globalAlpha = a;
      const body = () => { cx.beginPath(); cx.moveTo(-W / 2, -H / 2); cx.lineTo(W / 2, -H / 2); cx.lineTo(W / 2, H / 2 - f); cx.lineTo(W / 2 - f, H / 2); cx.lineTo(-W / 2, H / 2); cx.closePath(); };
      shadowed(cx, R.k, 26 + 40 * lift, 12, 20 + 50 * lift, a, () => { const g = cx.createLinearGradient(0, -H / 2, 0, H / 2); g.addColorStop(0, rgba(c0)); g.addColorStop(1, rgba(c1)); cx.fillStyle = g; body(); cx.fill(); });
      cx.fillStyle = rgba(c.map((q) => q * 0.72)); cx.beginPath(); cx.moveTo(W / 2, H / 2 - f); cx.lineTo(W / 2 - f, H / 2 - f * 0.9); cx.lineTo(W / 2 - f, H / 2); cx.closePath(); cx.fill();
      const sz0 = it.size || W * 0.13, role = "labelm", tc = col(it.textColor, [46, 38, 26]);
      const raw = it.lines ? it.lines.join("\n") : String(it.text || ""), fit = fitLines(R.mcx, raw, sz0, role, W * 0.8, H * (it.by ? 0.62 : 0.74), 1.3);
      let y = -H * (it.by ? 0.04 : 0) - (fit.lines.length * fit.size * 1.3) / 2 + fit.size * 1.0;
      fit.lines.forEach((ln, i) => { text(cx, ln, -W * 0.4, y + i * fit.size * 1.3, fit.size, role, tc, ramp(t, it.t_in + 0.2 + 0.16 * i, 0.25), 0, "left"); });
      if (it.by) text(cx, it.by, W * 0.4, H / 2 - H * 0.09, Math.max(40, sz0 * 0.58), role, tc.map((q) => q + 40), 0.85 * ramp(t, it.t_in + 0.5, 0.3), 0, "right");
      if (it.tape !== false) tape(cx, W * 0.02, -H / 2 + 6, W * 0.34, -2, a);
      cx.restore();
    },
    receipt(cx, R, it, t) {
      const v = easeBack(ramp(t, it.t_in, 0.42), 1.1), a = ramp(t, it.t_in, 0.1) * fade(it, t); if (a <= 0) return;
      const W = it.w, H = it.h, sz = it.size || W * 0.075, ink = [40, 38, 36], n = (it.rows || []).length;
      cx.save(); cx.translate(it.x + (1 - v) * 200, it.y + (1 - v) * 760); cx.rotate(((it.rot + (1 - v) * 6) * Math.PI) / 180); cx.globalAlpha = a;
      const path = new Path2D(), z = W / 30; path.moveTo(-W / 2, -H / 2);
      for (let i = 1; i <= 30; i++) path.lineTo(-W / 2 + i * z, -H / 2 + (i % 2 ? z * 0.6 : 0));
      path.lineTo(W / 2, H / 2); for (let i = 29; i >= 0; i--) path.lineTo(-W / 2 + i * z, H / 2 - (i % 2 ? 0 : z * 0.6)); path.closePath();
      shadowed(cx, R.k, 30, 10, 26, a, () => { cx.fillStyle = "rgb(247,245,239)"; cx.fill(path); });
      if (it.title) text(cx, it.title, 0, -H / 2 + 190, sz * 1.15, "mono", ink, 1, 0.06);
      if (it.sub) text(cx, it.sub, 0, -H / 2 + 300, sz * 0.62, "mono", ink.map((q) => q + 70), 0.9, 0.05);
      cx.strokeStyle = "rgba(60,56,52,0.55)"; cx.lineWidth = 7; cx.setLineDash([26, 18]); cx.beginPath(); cx.moveTo(-W * 0.42, -H / 2 + 400); cx.lineTo(W * 0.42, -H / 2 + 400); cx.stroke();
      (it.rows || []).forEach((rw, i) => {
        const ra = ramp(t, it.times[i], 0.22); if (ra <= 0) return; const y = -H / 2 + 560 + 170 * i, lab = String(rw[0]), val = rw[1] == null ? "" : String(rw[1]);
        let fs = sz * 0.8; while (fs > 40 && measure(R.mcx, lab, fs, "mono") + measure(R.mcx, val, fs, "mono") > W * 0.8) fs *= 0.92;
        text(cx, lab, -W * 0.42, y, fs, "mono", ink, ra, 0, "left"); text(cx, val, W * 0.42, y, fs, "mono", ink, ra, 0, "right");
      });
      if (it.total) {
        const ta = ramp(t, it.tTotal, 0.25), y = -H / 2 + 560 + 170 * n + 120; cx.setLineDash([]);
        cx.strokeStyle = `rgba(40,38,36,${0.8 * ta})`; cx.lineWidth = 9; cx.beginPath(); cx.moveTo(-W * 0.42, y - 150); cx.lineTo(W * 0.42, y - 150); cx.stroke();
        text(cx, String(it.total[0]), -W * 0.42, y + 20, sz * 1.1, "mono", [160, 24, 20], ta, 0, "left"); text(cx, String(it.total[1] ?? ""), W * 0.42, y + 20, sz * 1.1, "mono", [160, 24, 20], ta, 0, "right");
      }
      if (it.barcode !== false) { const r = P.rng(P.hash(it.id)), by = -H / 2 + 560 + 170 * n + (it.total ? 330 : 0) + 60, bh = 190; let x = -W * 0.3; cx.fillStyle = "rgba(30,28,26,0.92)"; while (x < W * 0.3) { const bw = 6 + r() * 20; cx.fillRect(x, by, bw, bh); x += bw + 6 + r() * 14; } }
      cx.restore();
    },
    headline(cx, R, it, t) {
      const v = easeBack(ramp(t, it.t_in, 0.42), 1.1), a = ramp(t, it.t_in, 0.08) * fade(it, t); if (a <= 0) return;
      const W = it.w, H = it.h, sz = it.size || 210, ink = col(it.color, [28, 24, 20]);
      cx.save(); cx.translate(it.x + (1 - v) * 300, it.y + (1 - v) * 700); cx.rotate(((it.rot + (1 - v) * 6) * Math.PI) / 180); cx.globalAlpha = a;
      const path = it._torn || (it._torn = tornPath(W, H, P.hash(it.id)));
      shadowed(cx, R.k, 24, 10, 22, a, () => { cx.fillStyle = "rgb(238,234,222)"; cx.fill(path); });
      cx.save(); cx.clip(path); cx.globalAlpha = 0.35 * a; cx.globalCompositeOperation = "multiply"; cx.fillStyle = R.paperPat; cx.fillRect(-W / 2, -H / 2, W, H); cx.restore();
      cx.strokeStyle = rgba(ink, 0.85 * a); cx.lineWidth = 8; cx.beginPath(); cx.moveTo(-W * 0.45, -H / 2 + sz * 0.62); cx.lineTo(W * 0.45, -H / 2 + sz * 0.62); cx.stroke();
      if (it.kicker) text(cx, it.kicker, 0, -H / 2 + sz * 0.46, sz * 0.26, "mono", [150, 24, 20], a, 0.16);
      const fit = fitLines(R.mcx, String(it.text), sz, "serifb", W * 0.88, H - sz * (it.sub ? 2.0 : 1.5), 1.22), body = H - sz * 0.8 - (it.sub ? sz * 0.7 : 0);
      let y = -H / 2 + sz * 0.8 + Math.max(0, (body - fit.lines.length * fit.size * 1.22) / 2) + fit.size * 0.95;
      fit.lines.forEach((ln, i) => text(cx, ln, 0, y + i * fit.size * 1.22, fit.size, "serifb", ink, a * ramp(t, it.t_in + 0.15 + 0.12 * i, 0.25), 0, "center"));
      if (it.sub) text(cx, it.sub, 0, H / 2 - sz * 0.28, sz * 0.34, "serif", ink.map((q) => q + 30), 0.9 * a * ramp(t, it.t_in + 0.5, 0.3), 0, "center");
      cx.restore();
    },
    timeline(cx, R, it, t) {
      const a = ramp(t, it.t_in, 0.2) * fade(it, t); if (a <= 0) return;
      const V = it.vertical, n = it.ticks.length, ds = it.size || (V ? 170 : 190), c = col(it.color, R.look.ink === "dark" ? P.COLORS.ink : P.COLORS.cream), L = V ? it.h : it.w, u0 = -L * 0.46, span = L * 0.92, step = span / (n - 1);
      const XY = (u, v) => (V ? [v, u] : [u, v]), stemLen = V ? 280 : 300;
      cx.save(); cx.translate(it.x, it.y); cx.globalAlpha = a;
      const gr = easeInOut(ramp(t, it.t_in, it.dur)); cx.lineCap = "round"; cx.strokeStyle = rgba(c, 0.9); cx.lineWidth = 26; cx.beginPath(); cx.moveTo(...XY(u0 - 120, 0)); cx.lineTo(...XY(u0 - 120 + (span + 240) * gr, 0)); cx.stroke();
      it.ticks.forEach((tk, i) => {
        const ta = ramp(t, it.tt[i], 0.3); if (ta <= 0) return; const u = u0 + step * i, up = i % 2 === 0, e = easeBack(ta), sg = up ? -1 : 1, Ls = stemLen * e;
        const [ax, ay] = XY(u, 0), [bx, by] = XY(u, sg * Ls);
        cx.strokeStyle = rgba(c, 0.8 * ta); cx.lineWidth = 10; cx.beginPath(); cx.moveTo(ax, ay); cx.lineTo(bx, by); cx.stroke();
        cx.fillStyle = rgba([196, 34, 28], ta); cx.beginPath(); cx.arc(ax, ay, 38 * e, 0, 7); cx.fill(); cx.strokeStyle = rgba(P.COLORS.cream, ta); cx.lineWidth = 9; cx.stroke();
        if (V) {
          const X = sg * (Ls + 50), al = sg < 0 ? "right" : "left", lf = tk[1] ? fitLines(R.mcx, String(tk[1]), ds * 0.5, "labelm", it.w / 2 - stemLen - 80, 400, 1.25) : null;
          text(cx, String(tk[0]), X, u + ds * 0.2 - (lf ? ds * 0.15 : 0), ds, "cond", c, ta, 0.03, al);
          if (lf) lf.lines.forEach((ln, j) => text(cx, ln, X, u + ds * 0.2 + ds * 0.6 + j * lf.size * 1.25, lf.size, "labelm", c, 0.9 * ta, 0, al));
        } else {
          text(cx, String(tk[0]), u, sg * (Ls + 40) + (up ? -20 : ds * 0.85), ds, "cond", c, ta, 0.03);
          if (tk[1]) { const lf = fitLines(R.mcx, String(tk[1]), ds * 0.5, "labelm", step * 0.92, 400, 1.25); lf.lines.forEach((ln, j) => text(cx, ln, u, sg * (Ls + 40) + (up ? -20 - ds * 1.2 - (lf.lines.length - 1 - j) * lf.size * 1.25 : ds * 0.85 + ds * 0.7 + j * lf.size * 1.25), lf.size, "labelm", c, 0.9 * ta, 0)); }
        }
      });
      cx.restore();
    },
    plate(cx, R, it, t) {
      const u = easeBack(ramp(t, it.t_in, 0.4), 1.3), a = ramp(t, it.t_in, 0.12) * fade(it, t); if (a <= 0) return;
      const W = it.w, H = it.h, sz = it.size, st = it.style || "dymo", c = col(it.color, st === "badge" ? [176, 28, 24] : st === "dymo" ? [26, 26, 28] : [190, 150, 70]);
      cx.save(); cx.translate(it.x, it.y); cx.rotate((it.rot * Math.PI) / 180); cx.scale(0.86 + 0.14 * u, 0.86 + 0.14 * u); cx.globalAlpha = a;
      if (st === "dymo") {
        shadowed(cx, R.k, 20, 8, 16, a, () => { roundPath(cx, -W / 2, -H / 2, W, H, sz * 0.14); cx.fillStyle = rgba(c); cx.fill(); });
        cx.strokeStyle = "rgba(255,255,255,0.16)"; cx.lineWidth = 5; roundPath(cx, -W / 2 + 8, -H / 2 + 8, W - 16, H - 16, sz * 0.11); cx.stroke();
        text(cx, it.text, 0, sz * 0.3, sz, "mono", [244, 242, 236], a, 0.08);
      } else if (st === "brass") {
        shadowed(cx, R.k, 20, 8, 16, a, () => { const g = cx.createLinearGradient(0, -H / 2, 0, H / 2); g.addColorStop(0, rgba(c.map((q) => Math.min(255, q * 1.25)))); g.addColorStop(0.5, rgba(c)); g.addColorStop(1, rgba(c.map((q) => q * 0.72))); roundPath(cx, -W / 2, -H / 2, W, H, sz * 0.08); cx.fillStyle = g; cx.fill(); });
        cx.strokeStyle = "rgba(60,40,10,0.55)"; cx.lineWidth = 6; roundPath(cx, -W / 2 + sz * 0.14, -H / 2 + sz * 0.14, W - sz * 0.28, H - sz * 0.28, sz * 0.04); cx.stroke();
        for (const [sx, sy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { cx.fillStyle = "rgba(70,50,16,0.8)"; cx.beginPath(); cx.arc(sx * (W / 2 - sz * 0.3), sy * (H / 2 - sz * 0.3), sz * 0.06, 0, 7); cx.fill(); }
        text(cx, it.text, 2, sz * 0.38 + (it.sub ? -sz * 0.2 : 0) + 3, sz, "cond", [255, 236, 190], a * 0.5, 0.06); text(cx, it.text, 0, sz * 0.38 + (it.sub ? -sz * 0.2 : 0), sz, "cond", [62, 42, 12], a, 0.06);
        if (it.sub) text(cx, it.sub, 0, sz * 0.9, sz * 0.4, "cond", [80, 56, 20], a * 0.9, 0.12);
      } else if (st === "tag") {
        const k0 = H * 0.3;
        shadowed(cx, R.k, 22, 8, 18, a, () => { cx.beginPath(); cx.moveTo(-W / 2 + k0, -H / 2); cx.lineTo(W / 2, -H / 2); cx.lineTo(W / 2, H / 2); cx.lineTo(-W / 2 + k0, H / 2); cx.lineTo(-W / 2, H / 2 - k0); cx.lineTo(-W / 2, -H / 2 + k0); cx.closePath(); cx.fillStyle = rgba(c.map((q, j) => (q + [240, 232, 206][j] * 3) / 4)); cx.fill(); });
        cx.fillStyle = "rgba(90,70,40,0.35)"; cx.beginPath(); cx.arc(-W / 2 + k0 * 0.85, 0, sz * 0.16, 0, 7); cx.fill(); cx.fillStyle = rgba([60, 50, 40], a); cx.beginPath(); cx.arc(-W / 2 + k0 * 0.85, 0, sz * 0.09, 0, 7); cx.fill();
        cx.strokeStyle = rgba([176, 26, 22], a); cx.lineWidth = 12; cx.beginPath(); cx.moveTo(-W / 2 + k0 * 0.85, 0); cx.bezierCurveTo(-W / 2 - 220, -60, -W / 2 - 360, -240, -W / 2 - 700, -200); cx.stroke();
        text(cx, it.text, k0 * 0.45, sz * 0.3 + (it.sub ? -sz * 0.25 : 0), sz, "label", [46, 36, 26], a, 0.02); if (it.sub) text(cx, it.sub, k0 * 0.45, sz * 0.85, sz * 0.42, "mono", [100, 40, 30], a, 0.08);
      } else {   // badge: name tag with a coloured header band
        shadowed(cx, R.k, 24, 8, 20, a, () => { roundPath(cx, -W / 2, -H / 2, W, H, sz * 0.12); cx.fillStyle = "rgb(250,248,242)"; cx.fill(); });
        cx.save(); roundPath(cx, -W / 2, -H / 2, W, H, sz * 0.12); cx.clip(); cx.fillStyle = rgba(c); cx.fillRect(-W / 2, -H / 2, W, H * 0.36); cx.restore();
        text(cx, it.sub || "HELLO", 0, -H / 2 + H * 0.25, sz * 0.5, "cond", [250, 244, 230], a, 0.2);
        text(cx, it.text, 0, H * 0.2 + sz * 0.3, sz, "label", [32, 28, 24], a, 0.01);
        cx.fillStyle = "rgba(40,36,32,0.18)"; roundPath(cx, -W * 0.06, -H / 2 + H * 0.045, W * 0.12, H * 0.035, 12); cx.fill();
      }
      cx.restore();
    },
    list(cx, R, it, t) {
      const u = easeBack(ramp(t, it.t_in, 0.45), 1.2), a = ramp(t, it.t_in, 0.15) * fade(it, t); if (a <= 0) return;
      const W = it.w, H = it.h, sz = it.size || Math.round(W * 0.048), pad = W * 0.07, acc = col(it.accent, P.COLORS.red), tc = col(it.textColor, [34, 32, 30]), mark = it.mark || "dot";
      cx.save(); cx.translate(it.x, it.y + (1 - u) * 120); cx.rotate((it.rot * Math.PI) / 180); cx.scale(0.92 + 0.08 * u, 0.92 + 0.08 * u); cx.globalAlpha = a;
      shadowed(cx, R.k, 40, 0, 26, a * 0.6, () => { cx.fillStyle = rgba(col(it.color, [250, 248, 244])); roundPath(cx, -W / 2, -H / 2, W, H, 36); cx.fill(); });
      cx.save(); roundPath(cx, -W / 2, -H / 2, W, H, 36); cx.clip(); cx.fillStyle = rgba(acc); cx.fillRect(-W / 2, -H / 2, W * 0.03, H); cx.restore();
      let y = -H / 2 + pad * 0.7;
      if (it.title) { y += sz * 1.15; text(cx, it.title, -W / 2 + pad, y, sz * 1.25, "label", tc, 1, 0, "left"); y += sz * 0.45; }
      (it.items || []).forEach((q, i) => {
        const str = Array.isArray(q) ? q[0] : q, ia = ramp(t, it.times[i], 0.3); y += sz * 1.75; if (ia <= 0) return;
        const x = -W / 2 + pad + sz * 0.5 + (1 - ia) * 60; cx.globalAlpha = a * ia; cx.lineCap = "round"; cx.lineJoin = "round";
        if (mark === "check") { cx.strokeStyle = rgba([54, 140, 84]); cx.lineWidth = sz * 0.16; cx.beginPath(); cx.moveTo(x - sz * 0.28, y - sz * 0.32); cx.lineTo(x - sz * 0.06, y - sz * 0.1); cx.lineTo(x + sz * 0.3, y - sz * 0.56); cx.stroke(); }
        else if (mark === "cross") { cx.strokeStyle = rgba([176, 28, 24]); cx.lineWidth = sz * 0.15; cx.beginPath(); cx.moveTo(x - sz * 0.26, y - sz * 0.54); cx.lineTo(x + sz * 0.26, y - sz * 0.06); cx.moveTo(x + sz * 0.26, y - sz * 0.54); cx.lineTo(x - sz * 0.26, y - sz * 0.06); cx.stroke(); }
        else if (mark === "number") { cx.fillStyle = rgba(acc); cx.beginPath(); cx.arc(x, y - sz * 0.3, sz * 0.42, 0, 7); cx.fill(); text(cx, String(i + 1), x, y - sz * 0.3 + sz * 0.17, sz * 0.5, "cond", [250, 246, 238], 1, 0); }
        else if (mark === "dash") { cx.strokeStyle = rgba(acc); cx.lineWidth = sz * 0.13; cx.beginPath(); cx.moveTo(x - sz * 0.3, y - sz * 0.3); cx.lineTo(x + sz * 0.3, y - sz * 0.3); cx.stroke(); }
        else { cx.fillStyle = rgba(acc); cx.beginPath(); cx.arc(x, y - sz * 0.3, sz * 0.2, 0, 7); cx.fill(); }
        let fs = sz; while (fs > 40 && measure(R.mcx, String(str), fs, "labelm") > W - 2 * pad - sz * 1.3) fs *= 0.93;
        text(cx, String(str), x + sz * 0.7, y, fs, "labelm", tc, 1, 0, "left"); cx.globalAlpha = a;
      });
      cx.restore();
    },
    redact(cx, R, it, t) {
      const u = easeOut(ramp(t, it.t_in, it.dur)), a = fade(it, t); if (u <= 0 || a <= 0) return;
      const c = col(it.color, [14, 12, 10]); cx.save(); cx.translate(it.x, it.y); cx.rotate((it.rot * Math.PI) / 180);
      cx.fillStyle = rgba(c, 0.97 * a); cx.beginPath(); cx.rect(-it.w / 2, -it.h / 2, it.w * u, it.h); cx.fill();
      if (it.label && u >= 1) text(cx, it.label, 0, it.h * 0.17, it.h * 0.5, "mono", [236, 230, 218], 0.85 * a, 0.18);
      cx.restore();
    },
    axis(cx, R, it, t) {
      const u = easeOut(ramp(t, it.t_in, 0.9)), a = fade(it, t); if (u <= 0 || a <= 0) return;
      const c = R.look.ink === "dark" ? P.COLORS.ink : P.COLORS.cream; cx.lineCap = "round"; cx.strokeStyle = rgba(c, 0.55 * a); cx.lineWidth = 16;
      cx.beginPath(); cx.moveTo(it.a[0], it.a[1]); cx.lineTo(it.a[0] + (it.b[0] - it.a[0]) * u, it.a[1] + (it.b[1] - it.a[1]) * u); cx.stroke();
      for (const [pos, t0] of it.px) { const k = ramp(t, t0, 0.3); if (k > 0) { cx.fillStyle = rgba([196, 34, 28], a * k); cx.beginPath(); cx.arc(it.vertical ? it.a[0] : pos, it.vertical ? pos : it.a[1], 34 * easeBack(k), 0, 7); cx.fill(); } }
    },
    doc(cx, R, it, t) {
      const u = ramp(t, it.t_in, 0.5), s = 1 + 0.16 * (1 - easeOut(u)), lift = 1 - easeOut(u), a = ramp(t, it.t_in, 0.12) * fade(it, t); if (a <= 0) return;
      const W = it.w, H = it.h, r = P.rng(it.seed || 21), rows = it.rows || 16;
      cx.save(); cx.translate(it.x, it.y); cx.rotate(((it.rot + 3 * lift) * Math.PI) / 180); cx.scale(s, s); cx.globalAlpha = a;
      shadowed(cx, R.k, 22 + 50 * lift, (18 + 70 * lift) * 0.4, 18 + 70 * lift, a, () => { cx.fillStyle = R.paperPat; cx.fillRect(-W / 2, -H / 2, W, H); });
      let y = -H / 2 + H * 0.09;
      for (const hd of it.header || []) { const [s0, sz, f] = Array.isArray(hd) ? hd : [hd, 110, "serif"]; text(cx, s0, 0, y + sz, sz, f, P.COLORS.ink, 1, f === "mono" ? 0.08 : 0.04); y += sz * 1.45; }
      const r0 = Math.max(0.3, (y + H / 2) / H + 0.03), gapR = (H * (0.92 - r0)) / rows, lines = it.sentence ? wrap(cx, it.sentence, it.sentenceSize || 70, W * 0.8) : [], sr = it.sentenceRow ?? 4;
      for (let i = 0; i < rows; i++) {
        const yy = -H / 2 + H * r0 + i * gapR;
        if (lines.length && i >= sr && i < sr + lines.length) { text(cx, lines[i - sr], -W * 0.4, yy + (it.sentenceSize || 70) * 0.3, it.sentenceSize || 70, "serif", P.COLORS.ink, 1, 0, "left"); continue; }
        cx.strokeStyle = "rgba(150,140,124,0.55)"; cx.lineWidth = gapR * 0.22; cx.lineCap = "round"; cx.beginPath(); cx.moveTo(-W * 0.4, yy); cx.lineTo(-W * 0.4 + W * 0.8 * (0.55 + r() * 0.42), yy); cx.stroke();
      }
      if (it.pin !== false) pin(cx, 0, -H / 2 + H * 0.035, Math.max(26, 0.02 * W), a, R.k);
      cx.restore();
    },
    card(cx, R, it, t) {
      const u = easeBack(ramp(t, it.t_in, 0.45), 1.2), a = ramp(t, it.t_in, 0.15) * fade(it, t); if (a <= 0) return;
      const W = it.w, H = it.h, sc = 0.92 + 0.08 * u, ts = it.titleSize || H * 0.16, bs = it.bodySize || H * 0.085, pad = W * 0.08;
      cx.save(); cx.translate(it.x, it.y + (1 - u) * 120); cx.rotate((it.rot * Math.PI) / 180); cx.scale(sc, sc); cx.globalAlpha = a;
      shadowed(cx, R.k, 40, 0, 26, a * 0.6, () => { cx.fillStyle = rgba(col(it.color, [250, 248, 244])); cx.beginPath(); cx.roundRect(-W / 2, -H / 2, W, H, 36); cx.fill(); });
      if (it.accent) { cx.save(); cx.beginPath(); cx.roundRect(-W / 2, -H / 2, W, H, 36); cx.clip(); cx.fillStyle = rgba(col(it.accent, P.COLORS.red)); cx.fillRect(-W / 2, -H / 2, W * 0.035, H); cx.restore(); }
      const tc = col(it.textColor, [34, 32, 30]); let y = -H / 2 + pad + ts * 0.85;
      if (it.title) { text(cx, it.title, -W / 2 + pad, y, ts, "label", tc, 1, 0, "left"); y += ts * 0.55; }
      (it.lines || []).forEach((ln, i) => { y += bs * 1.45; text(cx, ln, -W / 2 + pad, y, bs, "labelm", tc, 0.85 * ramp(t, it.t_in + 0.25 + 0.12 * i, 0.3), 0, "left"); });
      cx.restore();
    },
    text(cx, R, it, t) {
      const a = ramp(t, it.t_in, 0.5) * fade(it, t); if (a <= 0) return;
      const bm = typeBitmap(R, it);
      if (it.bar) {
        const bu = easeOut(ramp(t, it.t_in - 0.1, 0.35)), bh = it.size * (it.block === false ? 0.42 : 0.92);
        cx.fillStyle = rgba(col(it.bar, P.COLORS.yellow), 0.92 * fade(it, t)); cx.fillRect(it.x - bm.tw / 2 - it.size * 0.15, it.y + it.size * 0.063 - bh, (bm.tw + it.size * 0.3) * bu, bh);
      }
      const rev = it.type_on ? clamp((t - it.t_in) / it.type_on) : 1, x0 = it.x - bm.ox, y0 = it.y - bm.oy;
      cx.globalAlpha = a;
      if (rev >= 1) cx.drawImage(bm.cv, x0, y0, bm.w, bm.h);
      else { const vis = (bm.ox - bm.tw / 2 + bm.tw * rev) * CS; if (vis > 0) cx.drawImage(bm.cv, 0, 0, vis, bm.cv.height, x0, y0, vis / CS, bm.h); }
      cx.globalAlpha = 1;
    },
    counter(cx, R, it, t) {
      const a = ramp(t, it.t_in, 0.3) * fade(it, t); if (a <= 0) return;
      const u = easeOut(ramp(t, it.t_in, it.dur)), v = Math.round((it.from || 0) + (it.value - (it.from || 0)) * u);
      const c = col(it.color, R.look.ink === "dark" ? P.COLORS.ink : P.COLORS.white);
      text(cx, `${it.prefix || ""}${v.toLocaleString("en-US")}${it.suffix || ""}`, it.x + 6, it.y + 12, it.size, "cond", [0, 0, 0], 0.4 * a, 0.03);
      text(cx, `${it.prefix || ""}${v.toLocaleString("en-US")}${it.suffix || ""}`, it.x, it.y, it.size, "cond", c, a, 0.03);
      if (it.caption) text(cx, it.caption, it.x, it.y + it.size * 0.42, it.size * 0.24, "cond", c, 0.85 * ramp(t, it.t_in + it.dur * 0.6, 0.4) * fade(it, t), 0.12);
    },
    stamp(cx, R, it, t) {
      const u = ramp(t, it.t_in, 0.14); if (u <= 0) return;
      const a = fade(it, t) * Math.min(1, u * 3) * 0.92, s = 1.7 - 0.7 * easeOut(u), bm = stampBitmap(R, it);
      cx.save(); cx.translate(it.x, it.y); cx.rotate((it.rot * Math.PI) / 180); cx.scale(s, s); cx.globalAlpha = a;
      cx.drawImage(bm.cv, -bm.w / 2, -bm.h / 2, bm.w, bm.h); cx.restore();
    },
    pen(cx, R, it, t) {
      const u = easeOut(ramp(t, it.t_in, it.dur)), a = fade(it, t); if (u <= 0 || a <= 0) return;
      if (!it._pts) {
        const r = P.rng(it.seed || P.hash(it.id)), w = it.w, h = it.h;
        if (it.kind === "ellipse") { const a0 = -2.4 + r() * 0.6, ph = r() * 6; it._pts = Array.from({ length: 81 }, (_, i) => { const th = a0 + 2 * Math.PI * 1.12 * (i / 80), wob = 1 + 0.035 * Math.sin(3 * th + ph) + 0.03 * (i / 80); return [(Math.cos(th) * w) / 2 * wob, (Math.sin(th) * h) / 2 * wob]; }); }
        else if (it.kind === "highlight") it._pts = cubic([-w / 2, r() * 6 - 3], [-w / 6, r() * 12 - 6], [w / 6, r() * 12 - 6], [w / 2, r() * 8 - 4]);
        else if (it.kind === "arrow") it._pts = cubic([-w / 2, 0], [-w / 4, -h], [w / 4, -h], [w / 2, 0]);
        else if (it.kind === "strike") it._pts = quad([-w / 2, (h / 2) * (r() * 0.4 - 0.2)], [0, -h * 0.25], [w / 2, (h / 2) * (r() * 0.6 - 0.3)]);
        else it._pts = cubic([-w / 2, 0], [-w / 6, h * 0.25 + 4], [w / 6, -h * 0.2 - 4], [w / 2, h * 0.15 + 2]);
      }
      cx.save(); cx.translate(it.x, it.y); cx.rotate((it.rot * Math.PI) / 180);
      poly(cx, partial(it._pts, u)); cx.lineJoin = "round";
      if (it.kind === "highlight") { cx.globalCompositeOperation = "multiply"; cx.lineCap = "butt"; cx.strokeStyle = rgba(col(it.color, P.COLORS.yellow), 0.62 * a); }
      else { cx.lineCap = "round"; cx.strokeStyle = rgba(col(it.color, [160, 22, 20]), 0.9 * a); }
      cx.lineWidth = it.width; cx.stroke();
      if (it.kind === "arrow" && u > 0.92) { const kk = it.width * 3.4, th = Math.atan2(it.h, it.w / 4); for (const sg of [-1, 1]) { cx.beginPath(); cx.moveTo(it.w / 2, 0); cx.lineTo(it.w / 2 - kk * Math.cos(th + sg * 0.5), -kk * Math.sin(th + sg * 0.5)); cx.stroke(); } }
      cx.restore();
    },
    string(cx, R, it, t) {
      const u = easeInOut(ramp(t, it.t_in, it.dur)), a = fade(it, t); if (u <= 0 || a <= 0) return;
      const d = Math.hypot(it.b[0] - it.a[0], it.b[1] - it.a[1]), pts = it._p || (it._p = quad(it.a, [(it.a[0] + it.b[0]) / 2, (it.a[1] + it.b[1]) / 2 + d * it.sag], it.b));
      const seg = partial(pts, u); cx.lineCap = "round"; cx.lineJoin = "round";
      cx.save(); cx.translate(10, 22); poly(cx, seg); cx.strokeStyle = `rgba(0,0,0,${0.35 * a})`; cx.lineWidth = it.width; cx.stroke(); cx.restore();
      poly(cx, seg); cx.strokeStyle = rgba(col(it.color, [150, 24, 20]), a); cx.lineWidth = it.width; cx.stroke();
      cx.strokeStyle = rgba([210, 70, 60], 0.35 * a); cx.lineWidth = it.width * 0.35; cx.stroke();
      pin(cx, it.a[0], it.a[1], 26, a, R.k); if (u >= 0.999) pin(cx, it.b[0], it.b[1], 26, a, R.k);
    },
    route(cx, R, it, t) {
      const u = easeInOut(ramp(t, it.t_in, it.dur)), a = fade(it, t); if (u <= 0 || a <= 0) return;
      const [x0, y0] = it.a, [x1, y1] = it.b, d = Math.hypot(x1 - x0, y1 - y0), nx = -(y1 - y0) / Math.max(d, 1), ny = (x1 - x0) / Math.max(d, 1);
      const pts = it._p || (it._p = quad(it.a, [(x0 + x1) / 2 + nx * d * it.bend, (y0 + y1) / 2 + ny * d * it.bend], it.b, 64)), seg = partial(pts, u), c = col(it.color, [252, 250, 245]);
      cx.lineCap = "round"; cx.lineJoin = "round";
      cx.save(); cx.translate(6, 12); poly(cx, seg); cx.strokeStyle = `rgba(0,0,0,${0.3 * a})`; cx.lineWidth = it.width; cx.stroke(); cx.restore();
      poly(cx, seg); cx.strokeStyle = rgba(c, 0.95 * a); cx.lineWidth = it.width; cx.stroke();
      if (u < 1) { const p = seg[seg.length - 1]; cx.fillStyle = rgba(c, a); cx.beginPath(); cx.arc(p[0], p[1], it.width * 2.2, 0, 7); cx.fill(); }
    },
    marker(cx, R, it, t) {
      const u = ramp(t, it.t_in, 0.35), a = u * fade(it, t); if (a <= 0) return;
      const k = it.k, e = easeBack(u);
      cx.fillStyle = `rgba(0,0,0,${0.35 * a})`; cx.beginPath(); cx.arc(it.x + 4 * k, it.y + 8 * k, 30 * k * e, 0, 7); cx.fill();
      cx.strokeStyle = rgba([252, 250, 245], a); cx.lineWidth = 9 * k; cx.beginPath(); cx.arc(it.x, it.y, 26 * k * e, 0, 7); cx.stroke();
      cx.fillStyle = rgba([200, 28, 24], a); cx.beginPath(); cx.arc(it.x, it.y, 13 * k * e, 0, 7); cx.fill();
      if (!it.label) return;
      const sg = it.side === "left" ? -1 : 1, lu = easeOut(ramp(t, it.t_in + 0.15, 0.35)), x0 = it.x + sg * 34 * k, y0 = it.y;
      poly(cx, partial(quad([x0, y0], [x0 + sg * 70 * k, y0 - 4 * k], [x0 + sg * 150 * k, y0 - 46 * k], 20), lu)); cx.strokeStyle = rgba(col(it.color, [252, 250, 245]), 0.9 * a); cx.lineWidth = 5 * k; cx.stroke();
      const n = [...it.label].length * ramp(t, it.t_in + 0.3, 0.05 * it.label.length + 0.1) + 0.999, tx = x0 + sg * 165 * k, ty = y0 - 46 * k + it.labelSize * k * 0.36;
      text(cx, it.label, tx + 4 * k, ty + 7 * k, it.labelSize * k, "label", [0, 0, 0], 0.5 * a, 0.04, sg > 0 ? "left" : "right", n);
      text(cx, it.label, tx, ty, it.labelSize * k, "label", col(it.color, [252, 250, 245]), a, 0.04, sg > 0 ? "left" : "right", n);
    },
    pin(cx, R, it, t) {
      const u = ramp(t, it.t_in, 0.35), a = u * fade(it, t); if (a <= 0) return;
      const k = it.k / 2, ph = ((t - it.t_in) % 2.2) / 2.2;
      cx.strokeStyle = rgba(P.COLORS.red, 0.35 * (1 - ph) * a); cx.lineWidth = 6 * k; cx.beginPath(); cx.arc(it.x, it.y, 30 * k + 120 * k * ph, 0, 7); cx.stroke();
      cx.fillStyle = rgba([200, 34, 28], a); cx.beginPath(); cx.arc(it.x, it.y, 22 * k * easeBack(u), 0, 7); cx.fill();
      if (it.label) { const n = [...it.label].length * easeOut(ramp(t, it.t_in + 0.2, 0.5)) + 0.999; text(cx, it.label, it.x + (it.side === "left" ? -60 : 60) * k, it.y + it.labelSize * 0.35, it.labelSize, "mono", col(it.color, [120, 22, 18]), a, 0.14, it.side === "left" ? "right" : "left", n); }
    },
    fill(cx, R, it, t) {
      const a = easeInOut(ramp(t, it.t_in, 0.6)) * fade(it, t); if (a <= 0) return;
      let c = col(it.color, P.COLORS.rust);
      if (it.to && it.change != null) { const u = easeInOut(ramp(t, it.change, 0.7)), c2 = col(it.to, P.COLORS.mustard); c = c.map((q, i) => q + (c2[i] - q) * u); }
      const m = R.maps[it.proj.box.join()];
      cx.save(); if (m) { cx.beginPath(); cx.rect(m.inner[0], m.inner[1], m.inner[2] - m.inner[0], m.inner[3] - m.inner[1]); cx.clip(); }
      for (const n of it.regions) { const p = m && m.paths[n]; if (!p) continue; cx.fillStyle = rgba(c, it.alpha * a); cx.fill(p); cx.strokeStyle = rgba([250, 246, 238], 0.55 * a); cx.lineWidth = 6; cx.stroke(p); }
      cx.restore();
    },
    dots(cx, R, it, t) {
      const a = fade(it, t), c = col(it.color, [176, 28, 22]);
      it.pts.forEach((p, i) => { const u = ramp(t, it.times[i], 0.25); if (u <= 0) return; const r = it.r * easeBack(u);
        cx.fillStyle = rgba(c, 0.18 * a); cx.beginPath(); cx.arc(p[0], p[1], r * 2.2, 0, 7); cx.fill();
        cx.fillStyle = rgba(c, 0.95 * a); cx.beginPath(); cx.arc(p[0], p[1], r, 0, 7); cx.fill(); });
    },
    map(cx, R, it) {
      const m = R.maps[it.proj.box.join()];
      const draw = (c) => {
        const [x0, y0, x1, y1] = it.box, L = it.look, inner = m.inner;
        shadowed(c, R.k, 60, 30, 50, 1.1, () => { c.fillStyle = rgba(L.sheet); c.fillRect(x0, y0, x1 - x0, y1 - y0); });
        c.save(); c.beginPath(); c.rect(inner[0], inner[1], inner[2] - inner[0], inner[3] - inner[1]); c.clip();
        c.fillStyle = rgba(L.water); c.fillRect(inner[0], inner[1], inner[2] - inner[0], inner[3] - inner[1]);
        c.globalAlpha = 0.22; c.globalCompositeOperation = "multiply"; c.fillStyle = R.paperPat; c.fillRect(inner[0], inner[1], inner[2] - inner[0], inner[3] - inner[1]);
        c.globalAlpha = 1; c.globalCompositeOperation = "source-over";
        for (const p of Object.values(m.paths)) { c.fillStyle = rgba(L.land); c.fill(p); }
        c.strokeStyle = rgba(L.border, 0.95); c.lineWidth = 5; c.lineJoin = "round"; for (const p of Object.values(m.paths)) c.stroke(p);
        c.restore(); c.strokeStyle = rgba(L.frame, 0.5); c.lineWidth = 4; c.strokeRect(inner[0], inner[1], inner[2] - inner[0], inner[3] - inner[1]);
      };
      // cached image while far; live vectors when the camera is close
      const [x0, y0, x1, y1] = it.box, pad = 300, cs = Math.min(0.32, 4096 / (x1 - x0 + 2 * pad), 4096 / (y1 - y0 + 2 * pad));
      if (R.k > cs * 1.3) { draw(cx); return; }
      if (!m.bmp) { const cv = mk((x1 - x0 + 2 * pad) * cs, (y1 - y0 + 2 * pad) * cs), c = cv.getContext("2d"); c.scale(cs, cs); c.translate(-x0 + pad, -y0 + pad); const k0 = R.k; R.k = cs; draw(c); R.k = k0; m.bmp = cv; }
      cx.drawImage(m.bmp, x0 - pad, y0 - pad, x1 - x0 + 2 * pad, y1 - y0 + 2 * pad);
    },
  };
  function wrap(cx, s, size, maxw) { const out = []; let line = ""; for (const w of s.split(" ")) { const tr = (line + " " + w).trim(); if (measure(cx, tr, size, "serif") > maxw && line) { out.push(line); line = w; } else line = tr; } out.push(line); return out; }

  function buildMaps(R, plan) {
    R.maps = {};
    for (const it of plan.items.filter((i) => i.type === "map")) {
      const f = it.proj, [x0, y0, x1, y1] = it.box, inner = [x0 + 70, y0 + 70, x1 - 70, y1 - 70], paths = {};
      const lonA = f.lon0 + (x0 - it.x) / (f.c * f.k) - 3, lonB = f.lon0 + (x1 - it.x) / (f.c * f.k) + 3, latA = f.lat0 - (y1 - it.y) / f.k - 3, latB = f.lat0 - (y0 - it.y) / f.k + 3;
      for (const [name, rings] of Object.entries(window.CW_WORLD || {})) {
        let p = null;
        for (const r of rings) {
          let hit = false; for (let i = 0; i < r.length; i += 2) if (r[i] > lonA && r[i] < lonB && r[i + 1] > latA && r[i + 1] < latB) { hit = true; break; }
          if (!hit) continue; p = p || new Path2D();
          for (let i = 0; i < r.length; i += 2) { const [x, y] = f(r[i + 1], r[i]); i ? p.lineTo(x, y) : p.moveTo(x, y); } p.closePath();
        }
        if (p) paths[name] = p;
      }
      R.maps[f.box.join()] = { inner, paths };
    }
  }

  // ---------------------------------------------------------------- frame
  function frame(R, t) {
    // motion blur on fast moves: up to 5 sub-frames, and the shutter shrinks so sub-frames stay ≤ ~8 px apart (no double images)
    const { plan, cx, W, H } = R, sp = plan.speed(t) * plan.s, sub = Math.min(5, Math.max(1, Math.ceil(sp / 7))), shutter = 0.5 * Math.min(1, (sub * 8) / Math.max(sp, 1e-6));
    if (sub === 1) world(R, cx, t);
    else { for (let i = 0; i < sub; i++) { world(R, R.bcx, t + (i / (sub - 1) - 0.5) * (shutter / 30)); cx.globalAlpha = 1 / (i + 1); cx.drawImage(R.buf, 0, 0); cx.globalAlpha = 1; } }
    // finish: vignette, grain, fades
    cx.drawImage(R.vig, 0, 0, W, H);
    if (plan.look.grain > 0) { cx.globalCompositeOperation = "overlay"; cx.globalAlpha = Math.min(1, plan.look.grain * 9); cx.drawImage(R.grain[Math.floor(t * 15) % R.grain.length], 0, 0, W, H); cx.globalAlpha = 1; cx.globalCompositeOperation = "source-over"; }
    let f = 1; if (t < plan.fadeIn) f *= easeInOut(t / plan.fadeIn); if (t > plan.duration - plan.fadeOut) f *= 1 - easeInOut((t - (plan.duration - plan.fadeOut)) / plan.fadeOut);
    if (f < 1) { cx.fillStyle = `rgba(0,0,0,${1 - f})`; cx.fillRect(0, 0, W, H); }
  }
  function world(R, cx, t) {
    const { plan, W, H } = R, [camx, camy, z, rot] = plan.camera(t), k = (R.k = z * plan.s);
    cx.setTransform(1, 0, 0, 1, 0, 0); cx.globalAlpha = 1; cx.globalCompositeOperation = "source-over";
    cx.fillStyle = rgba(plan.look.bg); cx.fillRect(0, 0, W, H);
    cx.translate(W / 2, H / 2); cx.scale(k, k); cx.rotate((rot * Math.PI) / 180); cx.translate(-camx, -camy);
    const hw = (W / 2 / k) * 1.3, hh = (H / 2 / k) * 1.3, vx0 = camx - hw, vx1 = camx + hw, vy0 = camy - hh, vy1 = camy + hh;
    // board
    const tile = 2458 / 512; R.boardPat.setTransform(new DOMMatrix().scale(tile, tile)); cx.fillStyle = R.boardPat; cx.fillRect(vx0, vy0, vx1 - vx0, vy1 - vy0);
    for (const it of plan.items) {
      if (t < it.t_in - 0.01 || (it.t_out != null && t > it.t_out + 0.6)) continue;
      const r = it.type === "map" ? Math.max(it.box[2] - it.box[0], it.box[3] - it.box[1]) : Math.max(it.w || 0, it.h || 0, (it.size || 0) * 8, 1500) + 800;
      const ix = it.x ?? (it.a ? (it.a[0] + it.b[0]) / 2 : null), iy = it.y ?? (it.a ? (it.a[1] + it.b[1]) / 2 : null);
      if (ix != null && it.type !== "string" && it.type !== "route" && it.type !== "dots" && it.type !== "fill" && it.type !== "axis" && (ix + r < vx0 || ix - r > vx1 || iy + r < vy0 || iy - r > vy1)) continue;
      cx.save(); DRAW[it.type](cx, R, it, t); cx.restore();
    }
    // spotlight
    const [fx, fy, fr, fs] = plan.focus(t), d = plan.look.dim, g = cx.createRadialGradient(fx, fy, 0, fx, fy, Math.max(10, fr * 2.4));
    g.addColorStop(0, rgba(d, 0)); g.addColorStop(0.3, rgba(d, 0)); g.addColorStop(0.68, rgba(d, clamp(fs))); g.addColorStop(1, rgba(d, Math.min(0.92, fs + 0.25)));
    cx.fillStyle = g; cx.fillRect(vx0 - 1000, vy0 - 1000, vx1 - vx0 + 2000, vy1 - vy0 + 2000);
    cx.setTransform(1, 0, 0, 1, 0, 0);
  }

  function finishLayers(R) {
    const { W, H } = R, look = R.plan.look;
    R.vig = mk(W, H); const v = R.vig.getContext("2d"), g = v.createRadialGradient(W / 2, H / 2, Math.hypot(W, H) * 0.2, W / 2, H / 2, Math.hypot(W, H) * 0.62);
    g.addColorStop(0, "rgba(0,0,0,0)"); g.addColorStop(1, `rgba(0,0,0,${0.78 * look.vignette})`); v.fillStyle = g; v.fillRect(0, 0, W, H);
    R.grain = Array.from({ length: 8 }, (_, n) => { const c = mk(W / 2, H / 2), x = c.getContext("2d"), im = x.createImageData(c.width, c.height), r = P.rng(99 + n);
      for (let i = 0; i < im.data.length; i += 4) { const q = 128 + (r() + r() + r() - 1.5) * 90; im.data[i] = im.data[i + 1] = im.data[i + 2] = q; im.data[i + 3] = 255; } x.putImageData(im, 0, 0); return c; });
  }

  // ---------------------------------------------------------------- boot
  function errorCard(errs) {
    const d = document.createElement("div"); d.id = "cw-error";
    d.innerHTML = `<b>scene.js มีปัญหา ${errs.length} จุด</b><br>` + errs.slice(0, 14).map((e) => `• ${String(e).replace(/</g, "&lt;")}`).join("<br>");
    (document.getElementById("stage") || document.body).appendChild(d);
  }
  function hookTitle(SCENE, TL, plan, tl) {
    const h = SCENE.hook; if (!h || !h.lines) return;
    const d = document.createElement("div"); d.id = "cw-hook"; d.className = `p-${plan.presenter} ${plan.H > plan.W ? "portrait" : "landscape"}`;
    d.innerHTML = h.lines.map((l, i) => `<span class="l${i}">${String(l).replace(/</g, "&lt;").replace(/\[(.+?)\]/g, "<em>$1</em>")}</span>`).join("");
    document.getElementById("stage").appendChild(d);
    // optional placement: hook.pos (top-left | top-right | top | center | low) and hook.size (px); in 9:16 `subTop` lifts the hook with the subtitles
    const portrait = plan.H > plan.W, W = plan.W, H = plan.H, m = portrait ? 110 : 150, st = d.style;
    if (h.size) st.fontSize = h.size + "px";
    if (h.pos) {
      const fs = h.size || 96, tall = fs * 1.04 * (h.lines.length > 1 ? 2.2 : 1);
      st.left = m + "px"; st.right = m + "px"; st.textAlign = "center";
      if (h.pos === "top-left") { st.right = "auto"; st.textAlign = "left"; } else if (h.pos === "top-right") { st.left = "auto"; st.textAlign = "right"; }
      st.top = (h.pos === "center" ? (portrait ? H * 0.5 - tall / 2 - 120 : (H - tall) / 2) : h.pos === "low" ? (portrait ? (plan.subTop != null ? plan.subTop : 1300) - 260 : H * 0.62) : portrait ? 200 : 140) + "px";
    } else if (portrait && plan.subTop != null) st.top = plan.subTop - 260 + "px";
    const until = h.until != null ? P.time(h.until, TL) : (TL.lines[1] ? TL.lines[1].end : 3);
    d.querySelectorAll("span").forEach((s, i) => tl.fromTo(s, { opacity: 0, scale: 1.4, y: -20 }, { opacity: 1, scale: 1, y: 0, duration: 0.3, ease: "back.out(2.2)" }, 0.15 + i * 0.22));
    tl.to(d, { opacity: 0, y: -24, duration: 0.35, ease: "power2.in" }, Math.max(0.8, until - 0.1));
  }
  K.boot = function (tl, SCENE) {
    if (SCENE == null) SCENE = typeof window.SCENE !== "undefined" ? window.SCENE : window.CW_SCENE;
    let ready0; const done = new Promise((r) => (ready0 = r));
    // the skill's `check` / `frames` wait for __CI_READY and read __CI_VALIDATION (errors drawn on the red card)
    const ready = (errs) => { window.__CI_VALIDATION = { errors: errs || [], warnings: [] }; window.__CI_READY = true; ready0(); };
    window.__hf = window.__hf || {}; window.__hf.buildReady = Object.assign(window.__hf.buildReady || {}, { cw: done });
    const stage = document.getElementById("stage"), root = document.getElementById("root");
    const W = +root.dataset.width || 1920, H = +root.dataset.height || 1080;
    document.documentElement.dataset.resolution = H > W ? "portrait" : "landscape";   // the MCP 16:9 page rewrite swaps sizes only
    // subtitle position (optional): 9:16 `subTop` (px from the top, default 1300), 16:9 `subBottom` (px from the bottom, default 96)
    if (SCENE && SCENE.subTop != null && H > W) { document.documentElement.style.setProperty("--sub-top", SCENE.subTop + "px"); document.body.style.setProperty("--sub-top", SCENE.subTop + "px"); }
    if (SCENE && SCENE.subBottom != null && W >= H) document.documentElement.style.setProperty("--sub-bottom", SCENE.subBottom + "px");
    const TL = P.timeline(window.CAPTIONS || [], window.TTS_TIMING);
    const errs = window.CWV ? window.CWV.validate(SCENE, window.CAPTIONS || [], window.TTS_TIMING) : [];
    if (errs.length) { errorCard(errs); ready(errs); return; }
    const presenter = SCENE.presenter || (document.getElementById("m-wrap") ? (H > W ? "bottom" : "right") : "none");
    const srcs = [...new Set(P.clusters(SCENE).flatMap((c) => [...(c.items || []).filter((i) => i.type === "photo" || i.type === "art").map((i) => i.src), ...(c.backdrop && c.backdrop.src ? [c.backdrop.src] : [])]))];
    const imgs = {}, aspects = {};
    const loads = srcs.map((s) => new Promise((res) => { const im = new Image(); im.onload = () => { imgs[s] = im; if (im.naturalWidth > 0 && im.naturalHeight > 0) aspects[s] = im.naturalWidth / im.naturalHeight; else console.warn("cw: image has no size (an .svg needs width + height or a viewBox: add_svg adds them)", s); res(); }; im.onerror = () => { console.warn("cw: missing image", s); res(); }; im.src = s; }));
    const fonts = document.fonts ? Promise.all(['600 80px "Oswald"', '700 80px "Kanit"', '500 80px "Kanit"', '400 80px "Noto Serif Thai"', '800 80px "Noto Serif Thai"', '700 80px "Courier Prime"'].map((f) => document.fonts.load(f, "ทดสอบ AÉ 123").catch(() => {}))) : Promise.resolve();
    // DOM-side layers first (sync), canvas after the assets
    const cv = mk(W, H); cv.id = "cw-canvas"; stage.appendChild(cv);
    let plan;
    try { plan = P.plan(SCENE, TL, {}, { W, H, presenter }); } catch (e) { errorCard([e.message]); ready([e.message]); return; }
    hookTitle(SCENE, TL, plan, tl);
    const R = { W, H, cx: cv.getContext("2d"), img: {}, plan };
    const clock = { _t: 0, _q: false, get t() { return this._t; }, set t(v) { this._t = v; if (R.live && !this._q) { this._q = true; queueMicrotask(() => { this._q = false; frame(R, this._t); }); } } };
    tl.fromTo(clock, { t: 0 }, { t: TL.duration, duration: TL.duration, ease: "none", immediateRender: false }, 0);
    Promise.all([...loads, fonts]).then(() => {
      try { R.plan = plan = P.plan(SCENE, TL, aspects, { W, H, presenter }); } catch (e) { errorCard([e.message]); ready([e.message]); return; }
      // each photo is graded for its own look (scene grade, or photo.grade) and kind (photo / paper clipping / doc / colour); the same file can appear twice with different grades
      for (const it of plan.items) if (it.type === "photo" && imgs[it.src]) { const kind = it.tone || (it.paper ? "paper" : "photo"), g = it.grade || SCENE.grade || "sepia", k = `${it.src}|${g}|${kind}`; it.ikey = k; if (!R.img[k]) R.img[k] = grade(imgs[it.src], g, kind); }
      // art: used as it is (tone "none": the drawing's own colours, vector kept); only an explicit tone grades it like a photo
      for (const it of plan.items) if (it.type === "art" && imgs[it.src]) { const k = `${it.src}|art|${it.tone}`; it.ikey = k; if (!R.img[k]) R.img[k] = it.tone === "none" ? imgs[it.src] : grade(imgs[it.src], it.tone, "photo"); }
      R.look = plan.look; R.mcx = mk(4, 4).getContext("2d"); R.wear = wearMask();
      R.boardPat = R.cx.createPattern(texture(plan.look.board), "repeat");
      R.paperPat = R.cx.createPattern(texture("paper"), "repeat");
      R.buf = mk(W, H); R.bcx = R.buf.getContext("2d");
      buildMaps(R, plan); finishLayers(R);
      R.live = true; window.__cwPlan = plan; frame(R, clock._t); ready([]);
    });
    K.R = R;
  };
})();
// genhaha:88aa269c9c45
