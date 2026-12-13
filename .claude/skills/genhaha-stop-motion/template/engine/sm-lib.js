// sm-lib.js — stop-motion core: maths, easing, seeded hashes, paper primitives, sets (backdrops), lights and the name registries.
// Classic script, NO DOM work at load time (tools/stop-motion-sync.mjs loads it in node to read the registries). Everything hangs off window.SMK.
// Determinism: no Math.random / Date / timers. Every "random" value is a hash of (pose index, piece seed) or a seeded xorshift.
(function (K) {
  const W = 1080, H = 1920, TAU = Math.PI * 2, PAD = 40;
  const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const inv = (a, b, v) => (b === a ? (v >= b ? 1 : 0) : clamp((v - a) / (b - a)));
  const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  const easeOut = (t) => 1 - Math.pow(1 - t, 3);
  const easeIn = (t) => t * t * t;
  const backOut = (t) => { const c1 = 1.7, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); };
  const backIn = (t) => { const c1 = 1.7, c3 = c1 + 1; return c3 * t * t * t - c1 * t * t; };
  const sine = (t) => 0.5 - Math.cos(Math.PI * t) / 2;
  const linear = (t) => t;
  const EASES = { ease, easeOut, easeIn, backOut, backIn, sine, linear, out: easeOut, in: easeIn, back: backOut, inOut: ease, step: (t) => (t < 1 ? 0 : 1) };
  // keyframes [[t, v, ease?], …] (t already in seconds); numbers and [x, y] arrays tween, anything else switches
  function kf(t, keys, fn = ease) {
    if (!keys.length) return 0;
    if (t <= keys[0][0]) return keys[0][1];
    for (let i = 0; i < keys.length - 1; i++) {
      const [t0, v0] = keys[i], [t1, v1] = keys[i + 1];
      if (t <= t1) { const e = (keys[i + 1][2] || fn)(inv(t0, t1, t)); return Array.isArray(v0) && Array.isArray(v1) ? v0.map((x, j) => lerp(x, v1[j] ?? x, e)) : typeof v0 === "number" && typeof v1 === "number" ? lerp(v0, v1, e) : (e < 1 ? v0 : v1); }
    }
    return keys[keys.length - 1][1];
  }
  // integer hash → 0…1 (pose index i, piece seed k): the hand-placement noise
  const h01 = (i, k) => { let h = Math.imul((i | 0) ^ 0x9e3779b9, 0x85ebca6b) ^ Math.imul(((k | 0) + 0x632be5ab) | 0, 0xc2b2ae35); h ^= h >>> 15; h = Math.imul(h, 0x2c1b3c6d); h ^= h >>> 12; h = Math.imul(h, 0x297a2d39); h ^= h >>> 15; return (h >>> 0) / 4294967296; };
  function rng(seed) { let s = (seed >>> 0) || 1; return () => { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; return ((s >>> 0) % 100000) / 100000; }; }
  function hash(str) { let h = 2166136261; for (const c of String(str)) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; }
  function hex2rgb(h) { h = String(h).replace("#", ""); if (h.length === 3) h = h.split("").map((c) => c + c).join(""); const n = parseInt(h, 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }
  const isHex = (c) => typeof c === "string" && /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(c);
  function mix(a, b, t) { if (!isHex(a) || !isHex(b)) return a; const A = hex2rgb(a), B = hex2rgb(b); return "#" + A.map((v, i) => Math.round(lerp(v, B[i], clamp(t))).toString(16).padStart(2, "0")).join(""); }
  function rgba(h, a) { if (!isHex(h)) return h; const [r, g, b] = hex2rgb(h); return `rgba(${r},${g},${b},${a})`; }
  const shade = (c, k) => (k >= 0 ? mix(c, "#ffffff", k) : mix(c, "#1a120c", -k));

  // ---- palette: construction-paper colours (names usable anywhere a colour is asked) ----
  const PAL = {
    cream: "#fbf3df", white: "#fbf8f0", red: "#e0574a", tomato: "#ef7a5a", orange: "#f29e4c", gold: "#f3c35a", yellow: "#f7d55c", lemon: "#fbe7b8",
    green: "#6fae6a", mint: "#cfe8c8", teal: "#3f9c8f", sky: "#9fd0e6", blue: "#4a8fd6", navy: "#2f4a7a", purple: "#9a7cc2", lilac: "#d9c8ec",
    pink: "#f4b6c2", rose: "#f4c7c0", peach: "#f2b8a2", brown: "#9a6a43", kraft: "#c9a36f", grey: "#9aa0a6", black: "#2a2522", ink: "#2a1f18",
  };
  const col = (c, d) => (c == null ? d : PAL[c] || c);

  // ---- fonts: "hand" = Mali (hand-lettered tags/cards), "sans" = IBM Plex Sans Thai (crisp subtitles) ----
  const FONTS = { hand: '"Mali", "IBM Plex Sans Thai", sans-serif', sans: '"IBM Plex Sans Thai", sans-serif' };
  function font(ctx, size, weight = 600, fam = "hand") { ctx.font = `${weight} ${Math.round(size)}px ${FONTS[fam] || FONTS.hand}`; }
  function textW(ctx, s, size, weight = 600, fam = "hand") { font(ctx, size, weight, fam); return ctx.measureText(String(s)).width; }
  function text(ctx, s, x, y, size, color = "#2a1f18", weight = 600, fam = "hand", align = "center") { font(ctx, size, weight, fam); ctx.textAlign = align; ctx.textBaseline = "middle"; ctx.fillStyle = color; ctx.fillText(String(s), x, y); }
  // shrink to fit a width
  function fitText(ctx, s, x, y, size, maxW, color, weight = 600, fam = "hand") { const w = textW(ctx, s, size, weight, fam); text(ctx, s, x, y, w > maxW ? size * maxW / w : size, color, weight, fam); }
  // greedy wrap (Thai: breaks at spaces only; long lines shrink)
  function wrap(ctx, s, size, maxW, weight = 600, fam = "hand") { const out = []; let cur = ""; for (const w of String(s).split(/\s+/)) { if (!w) continue; const tryS = cur ? cur + " " + w : w; if (cur && textW(ctx, tryS, size, weight, fam) > maxW) { out.push(cur); cur = w; } else cur = tryS; } if (cur) out.push(cur); return out.length ? out : [""]; }

  // ---- paper outlines (fixed per piece: the paper never changes shape, only its placement) ----
  const JAG = new Map();
  function jag(pts, seed, amp = 2.4, step = 22) {
    const key = `${seed}|${amp}|${step}|${pts.map((p) => p[0].toFixed(1) + "," + p[1].toFixed(1)).join(";")}`;
    if (JAG.has(key)) return JAG.get(key);
    const R = rng(seed * 13 + 7), out = [];
    for (let i = 0; i < pts.length; i++) { const [x1, y1] = pts[i], [x2, y2] = pts[(i + 1) % pts.length], d = Math.hypot(x2 - x1, y2 - y1), n = Math.max(1, Math.round(d / step)); for (let j = 0; j < n; j++) { const t = j / n; out.push([lerp(x1, x2, t) + (R() - 0.5) * amp * 2, lerp(y1, y2, t) + (R() - 0.5) * amp * 2]); } }
    if (JAG.size > 4000) JAG.clear();
    JAG.set(key, out); return out;
  }
  const rectPts = (w, h) => [[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]];
  const ellPts = (rx, ry, n = 40, cx = 0, cy = 0) => Array.from({ length: n }, (_, i) => { const a = (i / n) * TAU; return [cx + Math.cos(a) * rx, cy + Math.sin(a) * ry]; });
  function path(ctx, pts, close = true) { ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]); if (close) ctx.closePath(); }

  // ---- baked textures (lazy: first call in the browser) ----
  const TEX = {};
  function noiseCanvas(w, h, seed, a, base) { const c = document.createElement("canvas"); c.width = w; c.height = h; const g = c.getContext("2d"), id = g.createImageData(w, h), R = rng(seed); for (let p = 0; p < id.data.length; p += 4) { const v = base + (R() - 0.5) * a; id.data[p] = id.data[p + 1] = id.data[p + 2] = v; id.data[p + 3] = 255; } g.putImageData(id, 0, 0); return c; }
  function fibre(ctx) { if (!TEX.fibre) TEX.fibre = noiseCanvas(256, 256, 3, 170, 128); return ctx.createPattern(TEX.fibre, "repeat"); }
  function grains() { return (TEX.grains ||= [0, 1, 2, 3].map((g) => noiseCanvas(256, 256, 11 + g, 110, 128))); }

  // a paper piece: cast shadow (light from the top-left lamp), white cut edge, fibre texture inside.
  // opt: { lift (shadow distance ×, 1 = lying on the table), edge (white rim px), tex (fibre alpha), core (rim colour), noShadow }
  function paper(ctx, pts, fill, opt = {}) {
    const lift = opt.lift ?? 1;
    ctx.save();
    if (!opt.noShadow && !K.NO_SHADOW) { ctx.shadowColor = `rgba(30,15,5,${opt.shadowA ?? 0.4})`; ctx.shadowBlur = (opt.blur ?? 12) * Math.max(0.6, lift); ctx.shadowOffsetX = 8 * lift; ctx.shadowOffsetY = 11 * lift; }
    path(ctx, pts); ctx.fillStyle = opt.core || "#fbf6ea"; ctx.fill(); ctx.restore();
    ctx.save(); path(ctx, pts); ctx.clip(); ctx.fillStyle = fill; ctx.fill();
    const tex = opt.tex ?? 0.17; if (tex > 0) { ctx.globalAlpha *= tex; ctx.fillStyle = fibre(ctx); ctx.fill(); }
    ctx.restore();
    const e = opt.edge ?? 3.5; if (e > 0) { path(ctx, pts); ctx.lineWidth = e; ctx.strokeStyle = opt.core || "rgba(255,250,238,0.92)"; ctx.stroke(); }
  }
  // flat paper (no shadow): details glued on top of a piece
  const flat = (ctx, pts, fill, edge = 0, tex = 0.12) => paper(ctx, pts, fill, { noShadow: true, edge, tex });
  // a brass split-pin (cut-out joints)
  function splitPin(ctx, x, y, r = 7) { ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fillStyle = "#c9a24a"; ctx.fill(); ctx.beginPath(); ctx.arc(x - r * 0.3, y - r * 0.3, r * 0.35, 0, TAU); ctx.fillStyle = "#f6e3a4"; ctx.fill(); }

  // ---- sets: one baked canvas (W + 2·PAD) × (H + 2·PAD) per set; the kit nudges it a hair per pose (tripod bump) ----
  // floor = a natural y for things that stand on the table edge (diorama sets); ink = default colour for `ink` pieces (chalk on chalk)
  function woodGrain(g, R, x0, y0, w, h, c0, c1, vertical = true) {
    const tg = vertical ? g.createLinearGradient(x0, y0, x0, y0 + h) : g.createLinearGradient(x0, y0, x0 + w, y0); tg.addColorStop(0, c0); tg.addColorStop(1, c1); g.fillStyle = tg; g.fillRect(x0, y0, w, h);
    for (let i = 0; i < 110; i++) { const x = x0 + R() * w; g.strokeStyle = `rgba(45,22,8,${0.05 + R() * 0.1})`; g.lineWidth = 1 + R() * 3; g.beginPath(); g.moveTo(x, y0); g.bezierCurveTo(x + (R() - 0.5) * 50, y0 + h * 0.3, x + (R() - 0.5) * 50, y0 + h * 0.7, x + (R() - 0.5) * 30, y0 + h); g.stroke(); }
    for (let i = 0; i < 5; i++) { const x = x0 + R() * w, y = y0 + R() * h; g.strokeStyle = "rgba(60,30,10,.18)"; g.lineWidth = 2; for (let r = 6; r < 40; r += 7) { g.beginPath(); g.ellipse(x, y, r * 0.6, r * 1.8, 0, 0, TAU); g.stroke(); } }
  }
  function speckle(g, R, n, x0, y0, w, h, cols, rmax = 2.5) { for (let i = 0; i < n; i++) { g.fillStyle = cols[Math.floor(R() * cols.length)]; g.beginPath(); g.arc(x0 + R() * w, y0 + R() * h, 0.6 + R() * rmax, 0, TAU); g.fill(); } }
  const SETS = {
    desk: { label: "warm wooden table top", light: "warm", floor: 1300, bake(g, R, w, h) { woodGrain(g, R, 0, 0, w, h, "#a5734a", "#6e4528"); } },
    mat: { label: "green cutting mat on a wooden table (grid + ruler ticks)", light: "warm", floor: 1300, bake(g, R, w, h) {
      woodGrain(g, R, 0, 0, w, h, "#9a6a43", "#6e4528");
      const mx = 70, my = 170, mw = w - 140, mh = 1420; g.save(); g.shadowColor = "rgba(20,10,0,.45)"; g.shadowBlur = 24; g.shadowOffsetY = 12; g.beginPath(); g.roundRect(mx, my, mw, mh, 26); g.fillStyle = "#3f7a66"; g.fill(); g.restore();
      g.save(); g.beginPath(); g.roundRect(mx, my, mw, mh, 26); g.clip();
      for (let x = mx + 50; x < mx + mw; x += 50) { g.fillStyle = (x - mx) % 250 === 0 ? "rgba(230,245,235,.30)" : "rgba(230,245,235,.13)"; g.fillRect(x, my, 2, mh); }
      for (let y = my + 50; y < my + mh; y += 50) { g.fillStyle = (y - my) % 250 === 0 ? "rgba(230,245,235,.30)" : "rgba(230,245,235,.13)"; g.fillRect(mx, y, mw, 2); }
      for (let x = mx + 10; x < mx + mw; x += 10) g.fillRect(x, my + 6, 1.5, (x - mx) % 50 === 0 ? 18 : 8);
      g.fillStyle = "rgba(255,255,255,.07)"; for (let i = 0; i < 40; i++) g.fillRect(mx + R() * mw, my + R() * mh, 30 + R() * 200, 2);
      g.restore(); } },
    chalk: { label: "black chalkboard paper with chalk dust, wooden frame", light: "dim", floor: 1300, ink: "#f4f1e8", bake(g, R, w, h) {
      woodGrain(g, R, 0, 0, w, h, "#8a5a36", "#5e3a22");
      const bx = 56, by = 150, bw = w - 112, bh = 1460;
      g.save(); g.shadowColor = "rgba(10,5,0,.5)"; g.shadowBlur = 26; g.shadowOffsetY = 12; g.fillStyle = "#26302b"; g.fillRect(bx, by, bw, bh); g.restore();
      g.save(); g.beginPath(); g.rect(bx, by, bw, bh); g.clip();
      const gg = g.createRadialGradient(w / 2, 800, 100, w / 2, 900, 1100); gg.addColorStop(0, "#334039"); gg.addColorStop(1, "#1d2521"); g.fillStyle = gg; g.fillRect(bx, by, bw, bh);
      for (let i = 0; i < 26; i++) { const x = bx + R() * bw, y = by + R() * bh, rw = 120 + R() * 380; g.save(); g.translate(x, y); g.rotate((R() - 0.5) * 0.6); const sg = g.createRadialGradient(0, 0, 0, 0, 0, rw); sg.addColorStop(0, `rgba(235,240,230,${0.04 + R() * 0.05})`); sg.addColorStop(1, "rgba(235,240,230,0)"); g.fillStyle = sg; g.scale(1, 0.35); g.fillRect(-rw, -rw, rw * 2, rw * 2); g.restore(); }
      speckle(g, R, 1800, bx, by, bw, bh, ["rgba(240,240,232,.10)", "rgba(240,240,232,.05)"], 1.6);
      g.restore(); g.lineWidth = 14; g.strokeStyle = "#b07a48"; g.strokeRect(bx - 7, by - 7, bw + 14, bh + 14); g.lineWidth = 3; g.strokeStyle = "rgba(255,230,190,.35)"; g.strokeRect(bx - 13, by - 13, bw + 26, bh + 26);
      g.fillStyle = "#c08b58"; g.fillRect(bx + 60, by + bh + 6, bw - 120, 22); g.fillStyle = "#f4f1e8"; g.fillRect(bx + 120, by + bh + 2, 90, 14); g.fillStyle = "#f3c35a"; g.fillRect(bx + 240, by + bh + 3, 70, 13); } },
    kraft: { label: "brown kraft paper sheet with fibres and folds", light: "warm", floor: 1300, bake(g, R, w, h) {
      const kg = g.createLinearGradient(0, 0, w, h); kg.addColorStop(0, "#c9a36f"); kg.addColorStop(1, "#b48c58"); g.fillStyle = kg; g.fillRect(0, 0, w, h);
      speckle(g, R, 2600, 0, 0, w, h, ["rgba(90,60,25,.16)", "rgba(250,230,190,.14)", "rgba(60,40,15,.10)"], 1.8);
      for (let i = 0; i < 260; i++) { const x = R() * w, y = R() * h, a = R() * TAU, l = 6 + R() * 22; g.strokeStyle = `rgba(80,52,20,${0.1 + R() * 0.12})`; g.lineWidth = 1; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); }
      [[0.33, 0], [0.68, 1]].forEach(([f, k]) => { const y = h * f + (R() - 0.5) * 60; const lg = g.createLinearGradient(0, y - 30, 0, y + 30); lg.addColorStop(0, "rgba(255,240,210,0)"); lg.addColorStop(0.48, "rgba(255,240,210,.22)"); lg.addColorStop(0.52, "rgba(70,45,15,.18)"); lg.addColorStop(1, "rgba(70,45,15,0)"); g.fillStyle = lg; g.fillRect(0, y - 30, w, 60); });
      const vf = w * 0.5 + (R() - 0.5) * 40, lg = g.createLinearGradient(vf - 24, 0, vf + 24, 0); lg.addColorStop(0, "rgba(255,240,210,0)"); lg.addColorStop(0.5, "rgba(70,45,15,.14)"); lg.addColorStop(1, "rgba(255,240,210,0)"); g.fillStyle = lg; g.fillRect(vf - 24, 0, 48, h); } },
    night: { label: "deep navy paper with punched paper stars", light: "cool", floor: 1300, ink: "#f4f1e8", bake(g, R, w, h) {
      const ng = g.createLinearGradient(0, 0, 0, h); ng.addColorStop(0, "#141d3d"); ng.addColorStop(1, "#24305e"); g.fillStyle = ng; g.fillRect(0, 0, w, h);
      speckle(g, R, 2200, 0, 0, w, h, ["rgba(255,255,255,.035)", "rgba(0,0,20,.12)"], 1.8);
      for (let i = 0; i < 46; i++) { const x = 40 + R() * (w - 80), y = 60 + R() * (h - 120), r = 5 + R() * 13, pts = []; for (let a = 0; a < 10; a++) { const ang = (a / 10) * TAU - Math.PI / 2, rr = a % 2 ? r * 0.45 : r; pts.push([x + Math.cos(ang) * rr, y + Math.sin(ang) * rr]); }
        g.save(); g.shadowColor = "rgba(0,0,10,.5)"; g.shadowBlur = 4; g.shadowOffsetX = 2; g.shadowOffsetY = 3; path(g, pts); g.fillStyle = R() > 0.3 ? "#f6e7a8" : "#fbf8f0"; g.fill(); g.restore(); } } },
    sky: { label: "diorama: pinned sky-blue sheet over cardboard, paper hills, table edge at y 1420", light: "day", floor: 1380, bake(g, R, w, h) {
      const cg = g.createLinearGradient(0, 0, 0, h); cg.addColorStop(0, "#c9a879"); cg.addColorStop(1, "#b48e5c"); g.fillStyle = cg; g.fillRect(0, 0, w, h);
      for (let x = 0; x < w; x += 9) { g.fillStyle = `rgba(80,50,20,${0.03 + R() * 0.04})`; g.fillRect(x, 0, 3, h); }
      const sky = jag([[70, 120], [w - 70, 104], [w - 60, 1300], [60, 1320]], 21, 4, 30);
      g.save(); g.shadowColor = "rgba(40,25,10,.35)"; g.shadowBlur = 18; g.shadowOffsetX = 10; g.shadowOffsetY = 12; path(g, sky); g.fillStyle = "#fbf6ea"; g.fill(); g.restore();
      g.save(); path(g, sky); g.clip(); const sg = g.createLinearGradient(0, 120, 0, 1300); sg.addColorStop(0, "#8ec7e2"); sg.addColorStop(1, "#cfe7ef"); g.fillStyle = sg; g.fillRect(0, 0, w, h); g.restore();
      [[110, 150], [w - 110, 136], [w - 100, 1270], [100, 1290]].forEach(([x, y]) => { g.beginPath(); g.arc(x, y, 12, 0, TAU); g.fillStyle = "#d24a3a"; g.fill(); g.beginPath(); g.arc(x - 3, y - 3, 4, 0, TAU); g.fillStyle = "#ffd0c8"; g.fill(); });
      [["#8cc084", 1180, 260, 0.9], ["#6fae6a", 1250, 200, 1.4]].forEach(([c, y0, amp, f], k) => { const pts = [[40, 1420]]; for (let x = 40; x <= w - 40; x += 40) pts.push([x, y0 - Math.abs(Math.sin(x / w * Math.PI * f + k)) * amp * 0.5 - 20]); pts.push([w - 40, 1420]); const jp = jag(pts, 30 + k, 3, 28); g.save(); g.shadowColor = "rgba(40,25,10,.3)"; g.shadowBlur = 12; g.shadowOffsetX = 6; g.shadowOffsetY = 8; path(g, jp); g.fillStyle = "#fbf6ea"; g.fill(); g.restore(); g.save(); path(g, jp); g.clip(); g.fillStyle = c; g.fillRect(0, 0, w, h); g.restore(); });
      woodGrain(g, R, 0, 1420, w, h - 1420, "#8a5a36", "#5e3a22", false); g.fillStyle = "rgba(30,15,5,.4)"; g.fillRect(0, 1414, w, 12); g.fillStyle = "rgba(255,230,190,.14)"; g.fillRect(0, 1426, w, 5); } },
  };
  const BAKED = {};
  function bakeSet(name, seed = 1) {
    const key = `${name}|${seed}`; if (BAKED[key]) return BAKED[key];
    const c = document.createElement("canvas"); c.width = W + PAD * 2; c.height = H + PAD * 2;
    const g = c.getContext("2d"); g.translate(PAD, PAD); (SETS[name] || SETS.desk).bake(g, rng(9 + seed * 31), W, H); g.translate(-PAD, -PAD);
    // extend the edges into the padding (so the tripod nudge never shows a seam)
    g.drawImage(c, PAD, PAD, W, 2, 0, 0, W + PAD * 2, PAD); g.drawImage(c, PAD, PAD + H - 2, W, 2, 0, PAD + H, W + PAD * 2, PAD);
    g.drawImage(c, PAD, 0, 2, H + PAD * 2, 0, 0, PAD, H + PAD * 2); g.drawImage(c, PAD + W - 2, 0, 2, H + PAD * 2, PAD + W, 0, PAD, H + PAD * 2);
    return (BAKED[key] = c);
  }

  // ---- lights: lamp glow position/colour, per-pose flicker, vignette, grain ----
  const LIGHTS = {
    warm: { glow: [240, 170, 1600, "255,214,150", 0.26], flicker: 0.08, vig: 0.5, grain: 0.08, tint: null },
    day: { glow: [880, 140, 1700, "255,248,225", 0.18], flicker: 0.05, vig: 0.36, grain: 0.07, tint: null },
    cool: { glow: [820, 260, 1400, "190,210,255", 0.16], flicker: 0.06, vig: 0.56, grain: 0.09, tint: "rgba(20,30,80,0.10)" },
    dim: { glow: [300, 220, 1300, "255,220,170", 0.16], flicker: 0.1, vig: 0.62, grain: 0.09, tint: "rgba(10,8,4,0.12)" },
  };

  // ---- registries the validator and the docs read ----
  const CAMS = { still: null, push: { from: { z: 1 }, to: { z: 1.06 } }, pull: { from: { z: 1.07 }, to: { z: 1 } }, "pan-l": { from: { x: 590 }, to: { x: 490 } }, "pan-r": { from: { x: 490 }, to: { x: 590 } }, "tilt-up": { from: { y: 1010 }, to: { y: 910 } }, "tilt-down": { from: { y: 910 }, to: { y: 1010 } } };
  const MOVES_IN = { pop: "scales up with a small overshoot", "slide-l": "slides in from the left edge", "slide-r": "slides in from the right edge", "slide-u": "slides down from above the frame", "slide-d": "slides up from below the frame", drop: "falls from above and settles with a wobble", flip: "card turns from edge-on to face the camera", grow: "scales up from nothing, no overshoot", draw: "trail / arrow / bars draw out from the start", none: "just appears" };
  const MOVES_OUT = { peel: "lifted off the table and carried away up-right", "slide-l": "slides off to the left", "slide-r": "slides off to the right", "slide-u": "slides off the top", "slide-d": "slides off the bottom", pop: "shrinks to nothing", flip: "turns edge-on and is gone", none: "just disappears" };
  const TRANSITIONS = { cut: "hard cut (default)", sheet: "a big paper sheet is pushed across the frame", black: "lamp off for a beat" };
  const CAPTION_STYLES = { tag: "Thai phrase on a cream paper strip, gold words on a highlighter band (fixed, never jitters)", crisp: "bold white Thai with a dark outline, gold words", none: "no subtitles" };

  Object.assign(K, { W, H, TAU, PAD, clamp, lerp, inv, ease, easeOut, easeIn, backOut, backIn, sine, linear, EASES, kf, h01, rng, hash, hex2rgb, mix, rgba, shade, PAL, col, FONTS, font, textW, text, fitText, wrap,
    jag, rectPts, ellPts, path, noiseCanvas, fibre, grains, paper, flat, splitPin, SETS, bakeSet, LIGHTS, CAMS, MOVES_IN, MOVES_OUT, TRANSITIONS, CAPTION_STYLES });
})(window.SMK = window.SMK || {});
// genhaha:46f49f85f614
