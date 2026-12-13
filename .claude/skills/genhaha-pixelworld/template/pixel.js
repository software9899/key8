// pixel.js — tiny pixel-art canvas kit for HyperFrames (pixel-video plugin).
// Draw on a low-res canvas (default 180×320) that CSS scales ×6 with image-rendering: pixelated → every shape is crisp pixels.
// Everything is a pure function of time: Pixel.clock(tl, TOTAL, draw) tweens a clock object and calls draw(t) from its setter,
// so seeking / rendering any frame gives the same picture.
//
//   const P = Pixel("#px");                 // canvas element (width/height attributes = logical pixels)
//   Pixel.clock(tl, TOTAL, (t) => { P.clear(); P.stars(t); ... });
//   P.disc(90, 120, 14, P.C.black); P.ring(90, 120, 16, P.C.amber); P.dots(90, 120, 40, P.C.dim, 6);
//   P.sprite(P.SPR.astronaut, x, y, { sx: 1, sy: 3 }); P.clockFace(x, y, r, angle);
//   P.dither(u)                             // pixel dissolve from black (u 0 → 1)
(function () {
  const C = {
    bg: "#0a0f24", bg2: "#121b3d", star: "#e9e2cc", dim: "#465181", cream: "#efe4c8", white: "#fbf7ec",
    orange: "#f08a2c", amber: "#ffc65a", red: "#d9482b", deep: "#6e2418", blue: "#3e6fd8", sky: "#79a8ff",
    green: "#4f9e5f", leaf: "#7cc46a", gray: "#8b90a3", dark: "#262c45", black: "#000000", skin: "#e8b48a", teal: "#3fb6a8",
    // story palette: daylight Earth, Mars rust, indoor navy
    grass: "#437846", grassD: "#2d5232", grassL: "#5a9e4b", skyD: "#8ac4e8", skyL: "#d2ebf9", rust: "#c85a32", rustD: "#823324", soil: "#bd5c38",
    navy: "#26306a", navyD: "#1b2250", navyL: "#34408a", heartR: "#d9383a", suit: "#e8ecef",
  };
  // sprites: rows of palette keys (one char each; "." = transparent)
  const KEYS = { k: "black", w: "white", c: "cream", o: "orange", a: "amber", r: "red", d: "deep", b: "blue", s: "sky",
    g: "gray", n: "dark", e: "green", l: "leaf", y: "skin", m: "dim", t: "teal" };
  const SPR = {
    astronaut: [
      "..wwww..",
      ".wwwwww.",
      ".wssssw.",
      ".wssssw.",
      "..wwww..",
      ".owwwwo.",
      "wwwwwwww",
      "w.wwww.w",
      "w.wggw.w",
      "..wwww..",
      "..w..w..",
      "..w..w..",
      ".ww..ww.",
    ],
    person: [
      "...kkkk...",
      "..kkkkkk..",
      "..kyyyyk..",
      "..yyyyyy..",
      "..ykyyky..",
      "..yyyyyy..",
      "...yyyy...",
      "..oooooo..",
      ".oooooooo.",
      "oooooooooo",
      "yo.oooo.oy",
      "yo.oooo.oy",
      "y..oooo..y",
      "...oooo...",
      "...bbbb...",
      "...bbbb...",
      "...bbbb...",
      "...b..b...",
      "...b..b...",
      "...b..b...",
      "...b..b...",
      "..kk..kk..",
    ],
    satellite: [
      "ss.....ss",
      "ss.....ss",
      "ss.ggg.ss",
      "sswgggwss",
      "ss.ggg.ss",
      "ss..a..ss",
      "ss.....ss",
    ],
    ship: [
      "....w....",
      "...wsw...",
      "..wwsww..",
      ".wwwwwww.",
      "wwgwwwgww",
      "o.o...o.o",
    ],
  };

  function Pixel(sel) {
    const cv = typeof sel === "string" ? document.querySelector(sel) : sel;
    const W = cv.width, H = cv.height, ctx = cv.getContext("2d");
    ctx.imageSmoothingEnabled = false;
    const col = (c) => C[c] || c;
    const px = (x, y, c) => { ctx.fillStyle = col(c); ctx.fillRect(Math.round(x), Math.round(y), 1, 1); };
    const rect = (x, y, w, h, c) => { ctx.fillStyle = col(c); ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };
    const clear = (c = "bg") => rect(0, 0, W, H, c);
    const disc = (cx, cy, r, c) => { ctx.fillStyle = col(c); const rr = r * r;
      for (let y = -Math.ceil(r); y <= Math.ceil(r); y++) { const h = Math.floor(Math.sqrt(Math.max(0, rr - y * y) + 0.25)); if (rr - y * y < -r) continue;
        ctx.fillRect(Math.round(cx - h), Math.round(cy + y), 2 * h + 1, 1); } };
    // ring: pixels whose distance from the centre is within [r - th/2, r + th/2]; optional arc [a0, a1] (radians, 0 = right, y down)
    const ring = (cx, cy, r, c, th = 1, a0 = -Math.PI, a1 = Math.PI, ry = r) => { ctx.fillStyle = col(c);
      const R = Math.ceil(Math.max(r, ry) + th);
      for (let y = -R; y <= R; y++) for (let x = -R; x <= R; x++) {
        const d = Math.hypot(x / r, y / ry) * r; if (Math.abs(d - r) > th / 2) continue;
        let a = Math.atan2(y / ry, x / r); if (a0 <= a1 ? (a < a0 || a > a1) : (a < a0 && a > a1)) continue;
        ctx.fillRect(Math.round(cx + x), Math.round(cy + y), 1, 1); } };
    const dots = (cx, cy, r, c, step = 6, ry = r, phase = 0) => { const n = Math.max(8, Math.round((2 * Math.PI * Math.max(r, ry)) / step));
      for (let i = 0; i < n; i++) { const a = (i / n) * 2 * Math.PI + phase; px(cx + Math.cos(a) * r, cy + Math.sin(a) * ry, c); } };
    const line = (x0, y0, x1, y1, c, dash = 0) => { x0 = Math.round(x0); y0 = Math.round(y0); x1 = Math.round(x1); y1 = Math.round(y1);
      const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1; let err = dx + dy, i = 0;
      for (;;) { if (!dash || Math.floor(i / dash) % 2 === 0) px(x0, y0, c); i++;
        if (x0 === x1 && y0 === y1) break; const e2 = 2 * err; if (e2 >= dy) { err += dy; x0 += sx; } if (e2 <= dx) { err += dx; y0 += sy; } } };
    const sprite = (rows, x, y, { sx = 1, sy = 1, alpha = 1, tint = null, center = true } = {}) => {
      const h = rows.length, w = rows[0].length, ox = center ? x - (w * sx) / 2 : x, oy = center ? y - (h * sy) / 2 : y;
      ctx.globalAlpha = alpha;
      rows.forEach((row, j) => [...row].forEach((ch, i) => { if (ch === ".") return;
        ctx.fillStyle = tint || C[KEYS[ch]];
        const x0 = Math.round(ox + i * sx), y0 = Math.round(oy + j * sy), x1 = Math.round(ox + (i + 1) * sx), y1 = Math.round(oy + (j + 1) * sy);
        ctx.fillRect(x0, y0, Math.max(1, x1 - x0), Math.max(1, y1 - y0)); }));
      ctx.globalAlpha = 1; };
    // seeded stars that twinkle (two brightness levels)
    const STARS = (() => { let s = 7; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
      return Array.from({ length: 90 }, () => ({ x: Math.floor(r() * W), y: Math.floor(r() * H), f: 0.6 + r() * 2.2, p: r() * 6.3, big: r() > 0.9 })); })();
    const stars = (t, { zoom = 1, cx = W / 2, cy = H / 2 } = {}) => STARS.forEach((s) => {
      const x = cx + (s.x - cx) * zoom, y = cy + (s.y - cy) * zoom; if (x < 0 || y < 0 || x >= W || y >= H) return;
      const on = Math.sin(t * s.f + s.p) > -0.3; px(x, y, on ? "star" : "dim"); if (s.big && on) { px(x + 1, y, "dim"); px(x - 1, y, "dim"); px(x, y + 1, "dim"); px(x, y - 1, "dim"); } });
    const clockFace = (cx, cy, r, ang, { face = "dark", rim = "cream", hand = "amber" } = {}) => {
      disc(cx, cy, r, face); ring(cx, cy, r, rim, 1.2);
      for (let k = 0; k < 4; k++) px(cx + Math.cos((k * Math.PI) / 2) * (r - 2), cy + Math.sin((k * Math.PI) / 2) * (r - 2), rim);
      line(cx, cy, cx + Math.cos(ang - Math.PI / 2) * (r - 2), cy + Math.sin(ang - Math.PI / 2) * (r - 2), hand); px(cx, cy, "white"); };
    // 4×4 Bayer dissolve: black everywhere u hasn't reached yet
    const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
    const dither = (u, c = "bg") => { if (u >= 1) return; ctx.fillStyle = col(c);
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (BAYER[(y & 3) * 4 + (x & 3)] / 16 >= u) ctx.fillRect(x, y, 1, 1); };
    // ---------- mascot kit (same look in every clip) ----------
    // mascot: our own little astronaut (white helmet, dark visor with cream eyes, teal suit, antenna light).
    //   eyes: open | blink | wide | happy | look | closed · talk: true → antenna light blinks (pass talking(t) from captions)
    //   arm: wave the right arm · sx/sy: squash/stretch · alpha/tint: fade or recolour (e.g. falling into a black hole)
    const BODY = [
      ".....a.....", ".....o.....", "...wwwww...", "..wwwwwww..", ".wwnnnnnww.", ".wnnnnnnnw.", ".wnnnnnnnw.", ".wwnnnnnww.",
      "..wwwwwww..", "...ttttt...", "..tttottt..", ".tttttttttt", "t..ttttt..t", "...tt.tt...", "..kk...kk..",
    ];
    const EYES = { open: [[5, 3], [6, 3], [5, 7], [6, 7]], blink: [[6, 2], [6, 3], [6, 7], [6, 8]], closed: [[6, 2], [6, 3], [6, 7], [6, 8]],
      wide: [[5, 2], [5, 3], [6, 2], [6, 3], [5, 7], [5, 8], [6, 7], [6, 8]], happy: [[5, 3], [6, 2], [6, 4], [5, 7], [6, 6], [6, 8]], look: [[5, 4], [6, 4], [5, 8], [6, 8]] };
    const mascot = (x, y, s, t, { eyes = (t % 3.1) < 0.12 ? "blink" : "open", talk = false, arm = false, bob = true, sx = s, sy = s, alpha = 1, tint = null } = {}) => {
      const rows = BODY.map((r) => [...r]);
      (EYES[eyes] || EYES.open).forEach(([j, i]) => (rows[j][i] = "c"));
      rows[0][5] = talk && Math.floor(t * 8) % 2 ? "a" : talk ? "o" : "d";
      if (arm && Math.floor(t * 4) % 2) { rows[12][10] = "."; rows[10][10] = "t"; rows[9][10] = "t"; }
      sprite(rows.map((r) => r.join("")), x, y + (bob ? Math.round(Math.sin(t * 2.4)) : 0), { sx, sy, alpha, tint });
    };
    // Gargantua-style black hole: filled disk band (back half, shadow, lensed arc, photon ring, front half) + hot clumps
    const blackHole = (cx, cy, r, t, { disk = 3.2, tilt = 0.17, spin = 1 } = {}) => {
      const rx = r * disk, ry = r * disk * tilt, rin = r * 1.35;
      const band = (front) => { const R = Math.ceil(rx);
        for (let y = -Math.ceil(ry); y <= Math.ceil(ry); y++) { if (front ? y < 0 : y >= 0) continue;
          for (let x = -R; x <= R; x++) { if (Math.hypot(x / rx, y / ry) > 1) continue; const d = Math.hypot(x, y / tilt); if (d < rin) continue;
            const f = (d - rin) / (rx - rin), n = Math.sin(d * 1.7 - t * spin * 3) * 0.12;
            px(cx + x, cy + y, f + n < 0.25 ? "amber" : f + n < 0.55 ? "orange" : f + n < 0.82 ? "red" : "deep"); } } };
      band(false);
      ring(cx, cy, r * 1.32, "orange", r * 0.22, -Math.PI, 0, r * 1.22);
      ring(cx, cy, r * 1.16, "amber", Math.max(1.2, r * 0.1), -Math.PI, 0, r * 1.1);
      ring(cx, cy, r * 1.14, "orange", 1, 0.15, Math.PI - 0.15, r * 1.08);
      disc(cx, cy, r, "black"); ring(cx, cy, r + 0.6, "amber", 1);
      band(true);
      for (let i = 0; i < 8; i++) { const a = i * 0.79 + t * spin * (1.2 + (i % 3) * 0.3), k = 0.55 + (i % 3) * 0.15;
        const x = cx + Math.cos(a) * rx * k, y = cy + Math.sin(a) * ry * k;
        if (Math.sin(a) > 0 || Math.hypot(x - cx, (y - cy) / 0.9) > r * 1.1) px(x, y, "white"); }
    };
    // Earth: ocean disc, procedural continents that rotate with `rot` (radians), polar ice, atmosphere rim
    const earth = (cx, cy, R, rot = 0, { ice = true } = {}) => {
      disc(cx, cy, R + 1, "dark"); disc(cx, cy, R, "blue");
      for (let y = -R; y <= R; y++) for (let x = -R; x <= R; x++) { if (x * x + y * y > R * R) continue;
        const lon = Math.asin(Math.max(-1, Math.min(1, x / Math.sqrt(Math.max(1, R * R - y * y))))) + rot, lat = y / R;
        const n = Math.sin(lon * 3.1) + Math.sin(lon * 1.7 + lat * 4) + Math.cos(lat * 6.2 + lon);
        if (n > 1.1) px(cx + x, cy + y, n > 1.9 ? "leaf" : "green"); if (ice && Math.abs(lat) > 0.88) px(cx + x, cy + y, "white"); }
      ring(cx, cy, R, "sky", 1, -2.6, -0.4);
    };
    // horizontal pixel bar (comparisons): icon sprite optional, value 0–1 of maxW
    const bar = (x, y, v, maxW, c = "orange", h = 5) => { rect(x, y, Math.max(1, Math.round(v * maxW)), h, c); rect(x, y + h, Math.max(1, Math.round(v * maxW)), 1, "deep"); };
    // ---------- full-bleed scene helpers (fill the frame, outlines, dither shading) ----------
    const bay = (x, y) => BAYER[(y & 3) * 4 + (x & 3)] / 16;
    // checker / dither fill: c over the rect where bayer < level (0 = nothing, 0.5 = checkerboard, 1 = solid)
    const checker = (x, y, w, h, c, level = 0.5) => { ctx.fillStyle = col(c);
      for (let j = Math.round(y); j < Math.round(y + h); j++) for (let i = Math.round(x); i < Math.round(x + w); i++) if (bay(i, j) < level) ctx.fillRect(i, j, 1, 1); };
    // vertical gradient through colour stops [[y, c], …] with a dithered 6-px seam between bands (sky, sea, nebula glow)
    const gradient = (stops, x = 0, w = W) => { for (let k = 0; k < stops.length; k++) { const [y0, c] = stops[k], y1 = k + 1 < stops.length ? stops[k + 1][0] : H;
      rect(x, y0, w, y1 - y0, c); if (k + 1 < stops.length) { checker(x, y1 - 6, w, 3, stops[k + 1][1], 0.25); checker(x, y1 - 3, w, 3, stops[k + 1][1], 0.6); } } };
    // outlined disc / ring (1-px dark outline like hand-made pixel art)
    const odisc = (cx, cy, r, c, outline = "black") => { disc(cx, cy, r + 1, outline); disc(cx, cy, r, c); };
    const shade = (cx, cy, r, c, dark = "deep", light = null, ang = -0.8) => {   // sphere: base + dithered dark side + optional highlight
      disc(cx, cy, r, c);
      for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) { if (x * x + y * y > r * r) continue;
        const d = (x * Math.cos(ang) + y * Math.sin(ang)) / r;   // −1 lit side … +1 dark side
        if (d > 0.35 && bay(cx + x, cy + y) < (d - 0.35) * 1.6) px(cx + x, cy + y, dark);
        if (light && d < -0.55 && bay(cx + x, cy + y) < (-d - 0.55) * 2) px(cx + x, cy + y, light); } };
    // speckle texture (soil, regolith, rock): seeded so it doesn't flicker
    const speckle = (x, y, w, h, colors, density = 0.08, seed = 1) => { let s = seed * 9301 + 49297;
      const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
      const n = Math.round(w * h * density); for (let k = 0; k < n; k++) px(x + Math.floor(r() * w), y + Math.floor(r() * h), colors[Math.floor(r() * colors.length)]); };
    const cloud = (x, y, w = 24, c = "cream", c2 = "gray") => { const h = Math.max(4, Math.round(w / 4));
      rect(x, y + h * 0.4, w, h * 0.6, c); disc(x + w * 0.3, y + h * 0.45, h * 0.45, c); disc(x + w * 0.62, y + h * 0.3, h * 0.6, c); rect(x + 2, y + h, w - 4, 1, c2); };
    // rounded panel (diagram box) with outline
    const panel = (x, y, w, h, fill = "bg2", edge = "sky") => { rect(x + 2, y, w - 4, h, fill); rect(x, y + 2, w, h - 4, fill);
      line(x + 2, y, x + w - 3, y, edge); line(x + 2, y + h - 1, x + w - 3, y + h - 1, edge); line(x, y + 2, x, y + h - 3, edge); line(x + w - 1, y + 2, x + w - 1, y + h - 3, edge);
      px(x + 1, y + 1, edge); px(x + w - 2, y + 1, edge); px(x + 1, y + h - 2, edge); px(x + w - 2, y + h - 2, edge); };
    // subtitle guard: darken the band behind burned-in subtitles when it is bright or busy (call at the end of each draw)
    const subGuard = (y0 = 236, h = 40) => { const d = ctx.getImageData(0, y0, W, h).data; let s = 0, s2 = 0, n = 0;
      for (let i = 0; i < d.length; i += 8) { const l = (0.3 * d[i] + 0.59 * d[i + 1] + 0.11 * d[i + 2]) / 255; s += l; s2 += l * l; n++; }
      const m = s / n, sd = Math.sqrt(Math.max(0, s2 / n - m * m));
      if (m > 0.42 || sd > 0.24) { checker(0, y0 - 6, W, 6, "bg", 0.25); checker(0, y0, W, h, "bg", m > 0.6 || sd > 0.3 ? 0.75 : 0.55); } };
    // ---------- v4 story kit (2026-10-18): fine 180×320 canvas for planets/props + chunky characters (s = 2), 4–5 hue-shifted tones per object ----------
    // hue-shifted tone ramp from one colour: highlight leans warm/yellow, shadows lean cool/blue (classic pixel-art shading)
    const hex2hsl = (h) => { h = col(h); const r = parseInt(h.slice(1, 3), 16) / 255, g = parseInt(h.slice(3, 5), 16) / 255, b = parseInt(h.slice(5, 7), 16) / 255;
      const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2; let hh = 0, s = 0;
      if (mx !== mn) { const d = mx - mn; s = l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn); hh = mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; hh *= 60; }
      return [hh, s, l]; };
    const hsl2hex = (h, s, l) => { h = ((h % 360) + 360) % 360; s = Math.max(0, Math.min(1, s)); l = Math.max(0, Math.min(1, l));
      const f = (n) => { const k = (n + h / 30) % 12, a = s * Math.min(l, 1 - l); return Math.round(255 * (l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1)))).toString(16).padStart(2, "0"); };
      return `#${f(0)}${f(8)}${f(4)}`; };
    const towards = (h, target, amt) => { let d = ((target - h + 540) % 360) - 180; return h + d * amt; };
    const TONES = {};
    const tones = (c) => { const k = col(c); if (TONES[k]) return TONES[k]; const [h, s, l] = hex2hsl(k);
      return (TONES[k] = { hi: hsl2hex(towards(h, 55, 0.1), s * 0.92, l + 0.12), base: k, sh: hsl2hex(towards(h, 235, 0.06), s * 0.9, l - 0.12),
        deep: hsl2hex(towards(h, 240, 0.12), s * 0.85, l - 0.24), line: hsl2hex(towards(h, 245, 0.18), s * 0.8, Math.max(0.06, l - 0.36)) }); };
    // smooth periodic-free value noise (for planet surfaces, clouds)
    const vnoise = (() => { const hsh = (x, y, s) => { const n = Math.sin(x * 127.1 + y * 311.7 + s * 74.7) * 43758.5453; return n - Math.floor(n); };
      return (x, y, s = 1) => { const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi, u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
        const a = hsh(xi, yi, s), b = hsh(xi + 1, yi, s), c = hsh(xi, yi + 1, s), d = hsh(xi + 1, yi + 1, s); return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v; }; })();
    // shaded sphere: 4 tones from the light direction, dithered terminators, optional surface texture, rim light and outline
    //   surf(lon, lat) → colour or null (land, craters, clouds); rim: colour of the atmosphere / rim light on the shadow edge
    const ball = (cx, cy, r, base, { light = [-0.55, -0.6], surf = null, rim = null, outline = true, rot = 0 } = {}) => {
      const L = [light[0], light[1], 0.6], ln = Math.hypot(...L); L[0] /= ln; L[1] /= ln; L[2] /= ln; const R = Math.ceil(r);
      for (let y = -R; y <= R; y++) for (let x = -R; x <= R; x++) { const nx = (x + 0.5) / r, ny = (y + 0.5) / r, q = nx * nx + ny * ny; if (q > 1) continue;
        const nz = Math.sqrt(1 - q), d = nx * L[0] + ny * L[1] + nz * L[2];
        const lon = Math.atan2(nx, nz) + rot, lat = Math.asin(Math.max(-1, Math.min(1, ny)));
        const c = (surf && surf(lon, lat, nx, ny)) || base, T = tones(c), b = bay(cx + x, cy + y);
        let tone = d > 0.78 ? "hi" : d > 0.42 ? "base" : d > 0.08 ? "sh" : "deep";
        if (tone === "base" && d > 0.7 && b < (d - 0.7) * 10) tone = "hi"; else if (tone === "sh" && d > 0.34 && b < (d - 0.34) * 10) tone = "base"; else if (tone === "deep" && d > 0.0 && b < (d) * 10) tone = "sh";
        px(cx + x, cy + y, T[tone]);
        if (rim && q > 0.82 && d < 0.25) px(cx + x, cy + y, rim); }
      if (outline) ring(cx, cy, r + 0.5, tones(base).line, 1); };
    const EARTH_SURF = (t = 0) => (lon, lat) => { if (Math.abs(lat) > 1.25) return "#eef4f6";
      const n = vnoise(lon * 2.2 + 10, lat * 2.6 + 3, 2) * 0.65 + vnoise(lon * 5, lat * 5, 3) * 0.35;
      const cl = vnoise(lon * 3 + t * 0.15, lat * 3.5, 9); if (cl > 0.8) return "#f2f6f8";
      return n > 0.6 ? (n > 0.7 ? "#7ea85a" : "#5f9450") : n > 0.56 ? "#c9b77a" : "#3f78c8"; };
    const MARS_SURF = (lon, lat) => { if (lat < -1.2) return "#f3e6d6";
      const n = vnoise(lon * 2.4 + 4, lat * 2.4, 5); const cr = [[0.5, 0.2, 0.22], [-0.6, -0.3, 0.16], [1.6, 0.45, 0.18], [2.6, -0.1, 0.2], [-1.8, 0.5, 0.14]];
      for (const [a, b, k] of cr) { const d = Math.hypot(((lon - a + 9.42) % 6.28) - 3.14, lat - b); if (d < k) return d > k * 0.7 ? "#e08a5a" : "#9c4428"; }
      return n > 0.62 ? "#a9502e" : n < 0.35 ? "#d9764a" : "#c4603a"; };
    const planet = (cx, cy, r, kind = "mars", t = 0) => kind === "earth"
      ? ball(cx, cy, r, "#3f78c8", { surf: EARTH_SURF(t), rot: t * 0.25, rim: "#9fd0ff" })
      : kind === "moon" ? ball(cx, cy, r, "#a9a9b3", { surf: (lo, la) => (vnoise(lo * 3, la * 3, 7) > 0.66 ? "#8a8a96" : null), rot: t * 0.1 })
      : kind === "sun" ? (ball(cx, cy, r, "#ffc44a", { light: [0, 0], outline: false }), ring(cx, cy, r + 1.5, "#ff9a2e", 1.2))
      : ball(cx, cy, r, "#c4603a", { surf: MARS_SURF, rot: t * 0.2 });
    // draw rows of symbolic chars with a colour map; s = pixel scale (2 = chunky characters on the fine canvas)
    const drawRows = (rows, map, x0, y0, s = 1, c2d = ctx) => rows.forEach((row, j) => [...row].forEach((ch, i) => { const c = map[ch]; if (!c) return; c2d.fillStyle = col(c); c2d.fillRect(Math.round(x0) + i * s, Math.round(y0) + j * s, s, s); }));
    // person / mascot kid (shaded): 9 cells wide, ~20 tall, drawn at scale s (default 2). Feet centre at (x, y).
    //   helmet (mascot) · eyes: open|blink|closed|wide|dizzy|up|look · pose: stand|walk(phase)|hold|armsUp · angle (fall = −π/2) · tall (extra leg cells)
    //   colours: shirt, pants, hair, skin, boots, badge · mono: one colour silhouette (body diagrams)
    const person = (x, y, t, o = {}) => {
      const q = { helmet: false, eyes: (t % 3.3) < 0.12 ? "blink" : "open", pose: "stand", phase: 0, angle: 0, tall: 0, flip: false, talk: false, s: 2,
        shirt: "teal", pants: "#2d3a5a", hair: "#4a3226", skin: "#f0bf93", boots: "#2a2a35", badge: "orange", mono: null, alpha: 1, ...o };
      const head = q.helmet
        ? ["....A....", "....N....", "..WWWWW..", ".WWWWWWw.", "WWVVVVLww", "WVVVVVVVw", "WVVVVVVVw", "WWVVVVVww", ".WWWWWWw."]
        : ["..HHHHH..", ".HHHHHHh.", ".HYHHHHh.", ".YYYYYYz.", ".YYYYYYz.", ".YYYYYYz.", "..YYYYz..", "...zz...."];
      const er = q.helmet ? 5 : 4, ec = q.helmet ? [3, 5] : [2, 5];
      const H0 = head.map((r) => [...r]); const sE = (j, i) => { if (H0[j] && H0[j][i] !== undefined && H0[j][i] !== ".") H0[j][i] = "E"; };
      const E = q.eyes;
      if (E === "open" || E === "look") ec.forEach((i) => { sE(er, i + (E === "look" ? 1 : 0)); if (q.helmet) sE(er + 1, i + (E === "look" ? 1 : 0)); });
      else if (E === "wide") ec.forEach((i) => { sE(er - 1, i); sE(er, i); if (q.helmet) sE(er + 1, i); });
      else if (E === "up") ec.forEach((i) => sE(er - 1, i));
      else if (E === "dizzy") { sE(er - 1, ec[0] - 1); sE(er, ec[0]); sE(er - 1, ec[0] + 1); sE(er - 1, ec[1] - 1); sE(er, ec[1]); sE(er - 1, ec[1] + 1); }
      else ec.forEach((i) => { sE(er + (q.helmet ? 1 : 0), i); sE(er + (q.helmet ? 1 : 0), i + 1); });
      const body = [".SSSSSs..", "SSSSDSssS", "SSSSSSssS", "SSSSSSssS", "M.SSSSs.M", "..PPPPp.."].map((r) => r.replace(/\.\.$/, ".."));
      body[0] = ".SSSSSss."; body[1] = "SSSSSDssS"; body[2] = "SSSSSSssS"; body[3] = "SSSSSSssS"; body[4] = "M.SSSSs.M"; body[5] = "..PPPPp..";
      const armsUp = q.pose === "armsUp" || q.pose === "hold";
      const B = body.map((r) => [...r]); if (armsUp) B.forEach((r, j) => { if (j >= 1) { r[0] = "."; r[8] = "."; } });
      const legs = 5 + q.tall, stride = q.pose === "walk" ? Math.floor(q.phase) % 2 : -1, L = [];
      for (let k = 0; k < legs; k++) L.push(stride === -1 || k < legs - 2 ? "..PP.Pp.." : stride ? ".PP...Pp." : "...PPp...");
      L.push(stride === 1 ? ".Bb...Bb." : stride === 0 ? "...BBb..." : "..Bb.Bb..");
      let rows = [...H0.map((r) => r.join("")), ...B.map((r) => r.join("")), ...L];
      if (armsUp) { const hj = q.pose === "hold" ? 2 : 0, hn = q.helmet ? 9 : 8; rows = rows.map((r, j) => { const a = [...r];
        if (j >= hj && j < hj + hn) { if (a[0] === ".") a[0] = j === hj ? "M" : "S"; if (a[8] === ".") a[8] = j === hj ? "M" : "s"; } return a.join(""); }); }
      if (q.flip) rows = rows.map((r) => [...r].reverse().join(""));
      const tS = tones(q.shirt), tP = tones(q.pants), tH = tones(q.hair), tY = tones(q.skin), tB = tones(q.boots);
      let map = { A: q.talk && Math.floor(t * 8) % 2 ? "amber" : q.talk ? "orange" : "deep", N: "gray", W: "#f4f2ec", w: "#c9ccd6", V: "#1d2440", L: "#5a6aa8",
        E: q.helmet ? "cream" : "#1a1420", H: tH.base, h: tH.sh, Y: tY.base, z: tY.sh, S: tS.base, s: tS.sh, D: q.badge, P: tP.base, p: tP.sh,
        M: q.helmet ? "#f4f2ec" : tY.base, B: tB.base, b: tB.hi };
      if (q.mono) { const tm = tones(q.mono); map = Object.fromEntries(Object.keys(map).map((k) => [k, "hspzwbh".includes(k) ? tm.sh : tm.base])); map.E = tm.base; map.A = null; map.N = null; map.L = tm.base; map.V = tm.base; }
      const s = q.s, w = 9 * s, h = rows.length * s;
      ctx.globalAlpha = q.alpha;
      if (!q.angle) drawRows(rows, map, x - Math.floor(w / 2), y - h, s);
      else { const off = document.createElement("canvas"); off.width = w; off.height = h; drawRows(rows, map, 0, 0, s, off.getContext("2d"));
        ctx.save(); ctx.translate(Math.round(x), Math.round(y)); ctx.rotate(q.angle); ctx.drawImage(off, -Math.floor(w / 2), -h); ctx.restore(); }
      ctx.globalAlpha = 1; return h; };
    const kid = (x, y, t, o = {}) => person(x, y, t, { helmet: true, shirt: "teal", pants: "teal", badge: "orange", ...o });
    // thick chevrons (2 px), colour ramp light → c, a bright pulse travels down
    const chevrons = (cx, y, n, t, c = "sky", { dir = 1, w = 11, th = 2, gap = 5, speed = 4 } = {}) => { const T = tones(c), lit = (t * speed) % (n + 2);
      for (let k = 0; k < n; k++) { const yy = y + (dir > 0 ? k : n - 1 - k) * gap, cc = Math.abs(k - lit) < 0.6 ? "#ffffff" : k / n < 0.34 ? T.hi : k / n < 0.67 ? T.base : T.sh, hw = Math.floor(w / 2);
        for (let i = 0; i <= hw; i++) { const yo = dir > 0 ? i : hw - i; for (let tt = 0; tt < th; tt++) { px(cx - hw + i, yy + yo + tt, cc); px(cx + hw - i, yy + yo + tt, cc); } } } };
    // segmented bar cells (outlined, top highlight); filled = number of lit cells from the bottom
    const cells = (x, yBottom, n, filled, c = "sky", { w = 16, h = 7, gap = 3, empty = "#2a3570" } = {}) => { const T = tones(c), E = tones(empty);
      for (let k = 0; k < n; k++) { const y = yBottom - (k + 1) * (h + gap), on = k < filled, X = on ? T : E;
        rect(x, y, w, h, X.line); rect(x + 1, y + 1, w - 2, h - 2, X.base); if (on) rect(x + 1, y + 1, w - 2, 1, X.hi); } };
    // orbit: dim dotted ring + a solid fading trail behind the planet at angle a
    const orbit = (cx, cy, r, a, c = "sky", { ry = r, trail = 1.8, dimC = "#2e3a72" } = {}) => { const T = tones(c), n = Math.round(2 * Math.PI * r / 3);
      for (let k = 0; k < n; k++) { const b = (k / n) * 2 * Math.PI; px(cx + Math.cos(b) * r, cy + Math.sin(b) * ry, dimC); }
      const m = Math.round(trail * r * 1.2); for (let k = 0; k < m; k++) { const b = a - (k / m) * trail; px(cx + Math.cos(b) * r, cy + Math.sin(b) * ry, k < m * 0.45 ? T.hi : k < m * 0.8 ? T.base : T.sh); } };
    // detailed rocket (shaded cylinder, nose, window ring, fins, flame); angle in radians around its base
    const rocket = (x, yb, t, { flame = false, s = 1, angle = 0 } = {}) => {
      const rows = ["...rr...", "..rRRq..", "..RRRq..", ".cCCCCk.", ".cCCCCk.", ".cCggCk.", ".cgbbgk.", ".cgbBgk.", ".cCggCk.", ".cCCCCk.", ".cCCCCk.", ".cCCCCk.", "fcCCCCkf", "fFCCCCkF", "fF.gg.kF", "f..gg..F"];
      const fl = ["...aa...", "..aooa..", "...oo...", "...o...."];
      const map = { r: "#e2574a", R: "#c43c33", q: "#8e2a2a", c: "#fffaf0", C: "#efe6d2", k: "#b8ae9a", g: "#8b90a3", b: "#3f78c8", B: "#9fd0ff", f: "#e2574a", F: "#a8332c", a: "#ffd46a", o: "#ff8a2e" };
      const all = flame ? [...rows, ...fl.slice(0, 2 + (Math.floor(t * 12) % 2) * 2)] : rows; const w = 8 * s, h = all.length * s, hb = rows.length * s;
      const off = document.createElement("canvas"); off.width = w; off.height = h; drawRows(all, map, 0, 0, s, off.getContext("2d"));
      ctx.save(); ctx.translate(Math.round(x), Math.round(yb)); ctx.rotate(angle); ctx.drawImage(off, -Math.floor(w / 2), -hb); ctx.restore(); };
    // clip drawing to a circle (portholes, thought bubbles); a frame ring drawn after hides the soft edge
    const clipCircle = (cx, cy, r, fn) => { ctx.save(); ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.clip(); fn(); ctx.restore(); };
    const clipRect = (x, y, w, h, fn) => { ctx.save(); ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip(); fn(); ctx.restore(); };
    // 1-px dotted line
    const dotted = (x0, y0, x1, y1, c = "cream", gap = 3) => { const n = Math.max(1, Math.round(Math.hypot(x1 - x0, y1 - y0) / gap)); for (let k = 0; k <= n; k++) px(x0 + ((x1 - x0) * k) / n, y0 + ((y1 - y0) * k) / n, c); };
    // ground: hill silhouette + base + 2-px noise clusters in 3 tones of c
    const ground = (yTop, { c = "#4a8a4c", seed = 3, amp = 4, hill = null } = {}) => { const T = tones(c);
      for (let x = 0; x < W; x++) { const hy = Math.round(yTop - 1 - amp * (1 + Math.sin(x * 0.055 + seed) * 0.6 + Math.sin(x * 0.14 + seed * 2) * 0.4)); rect(x, hy, 1, yTop - hy, hill || T.sh); }
      rect(0, yTop, W, H - yTop, T.base); rect(0, yTop, W, 1, T.hi);
      let s = seed * 9301 + 7; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
      const n = Math.round(W * (H - yTop) * 0.05); for (let k = 0; k < n; k++) { const x = Math.floor(r() * W), y = yTop + 2 + Math.floor(r() * (H - yTop)), cc = r() < 0.7 ? T.sh : T.hi; rect(x, y, r() < 0.5 ? 2 : 1, 1, cc); } };
    // cloud (flat bottom, stepped top, cool shadow row)
    const cloud2 = (x, y, w = 40, c = "#fbf7ec") => { const T = tones(c), h = Math.round(w / 4);
      rect(x, y + h * 0.45, w, h * 0.55, T.base); disc(x + w * 0.3, y + h * 0.5, h * 0.45, T.base); disc(x + w * 0.6, y + h * 0.35, h * 0.62, T.base); rect(x + 1, y + h - 1, w - 2, 2, T.sh); rect(x + w * 0.45, y + 1, w * 0.25, 1, T.hi); };
    // icons
    const bone = (cx, cy, len, c = "#f3ead6", th = 4) => { const T = tones(c); rect(cx - len / 2, cy - th / 2, len, th, T.base); rect(cx - len / 2, cy + th / 2 - 1, len, 1, T.sh);
      for (const sg of [-1, 1]) { const ex = cx + sg * len / 2; disc(ex, cy - th / 2, th * 0.55, T.base); disc(ex, cy + th / 2, th * 0.55, T.base); px(ex, cy + th / 2 + 1, T.sh); } };
    const HEART = [".rr.rr.", "rhrrrrr", "rrrrrrd", ".rrrrd.", "..rrd..", "...d..."];
    const heart = (cx, cy, s = 2, c = "#e04848") => { const T = tones(c); drawRows(HEART, { r: T.base, h: T.hi, d: T.sh }, cx - 3.5 * s, cy - 3 * s, s); };
    const spine = (cx, yBottom, n, gap = 2, c = "#f3ead6", w = 14) => { const T = tones(c); for (let k = 0; k < n; k++) { const y = yBottom - (k + 1) * (4 + gap);
      rect(cx - w / 2, y, w, 4, T.line); rect(cx - w / 2 + 1, y, w - 2, 3, T.base); rect(cx - w / 2 + 1, y, w - 2, 1, T.hi); rect(cx - w / 2 - 2, y + 1, 2, 2, T.sh); rect(cx + w / 2, y + 1, 2, 2, T.sh); } };
    const dome = (cx, yb, r, { glass = "#d2ebf9", frame = "#f4f2ec" } = {}) => { checker(cx - r, yb - r, 2 * r, r, glass, 0.18); ring(cx, yb, r, frame, 1.4, -Math.PI, 0);
      for (const a of [-2.3, -1.57, -0.85]) line(cx, yb, cx + Math.cos(a) * r, yb + Math.sin(a) * r, tones(frame).sh); rect(cx - r - 2, yb, 2 * r + 5, 3, "gray"); rect(cx - r - 2, yb + 2, 2 * r + 5, 1, tones("gray").sh); };
    const bubble = (x, y, w, h, fill = "#fbf7ec", edge = "#8b90a3") => { panel(x, y, w, h, fill, edge); disc(x + 6, y + h + 3, 2, fill); disc(x + 3, y + h + 8, 1, fill); };
    const drops = (t, { n = 70, c = "#cfe6f7", speed = 160, seed = 5 } = {}) => { let s = seed; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
      for (let k = 0; k < n; k++) { const x = Math.floor(r() * W), y0 = r() * H, y = (y0 + t * speed * (0.8 + r() * 0.4)) % H; rect(x, y, 1, 3, c); } };
    const iris = (f, cx = W / 2, cy = H / 2, c = "black") => { if (f >= 1) return; const R = f * Math.hypot(W, H) * 0.6;
      for (let y = 0; y < H; y++) { const dy = y - cy, hw = dy * dy < R * R ? Math.sqrt(R * R - dy * dy) : -1; if (hw < 0) rect(0, y, W, 1, c); else { rect(0, y, Math.max(0, cx - hw), 1, c); rect(cx + hw, y, W, 1, c); } } };
    const tilt = (deg = 0, zoom = 1) => { cv.style.transform = deg || zoom !== 1 ? `rotate(${deg}deg) scale(${zoom})` : ""; };
    return { cv, ctx, W, H, C, SPR, col, subGuard, px, rect, clear, disc, ring, dots, line, sprite, stars, clockFace, dither, mascot, blackHole, earth, bar,
      bay, checker, gradient, odisc, shade, speckle, cloud, panel,
      tones, vnoise, ball, planet, drawRows, person, kid, chevrons, cells, orbit, rocket, clipCircle, clipRect, dotted, ground, cloud2, bone, heart, spine, dome, bubble, drops, iris, tilt };
  }
  Pixel.clock = (tl, total, draw) => {
    const clock = { _t: -1, get t() { return this._t; }, set t(v) { this._t = v; draw(v); } };
    tl.to(clock, { t: total, duration: total, ease: "none" }, 0);
    clock.t = 0;
    return clock;
  };
  Pixel.C = C; Pixel.SPR = SPR;
  window.Pixel = Pixel;
})();
// genhaha:54f65d2889b8
