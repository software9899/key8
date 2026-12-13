// fs-lib.js — field-story core: maths, easing, seeded rng, canvas primitives, light themes. Classic script, no DOM at load time
// (tools/field-story-sync.mjs loads it in node to read the registries). Everything hangs off window.FSK.
(function (K) {
  const W = 1080, H = 1920, TAU = Math.PI * 2;
  const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const inv = (a, b, v) => (b === a ? (v >= b ? 1 : 0) : clamp((v - a) / (b - a)));
  const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  const easeOut = (t) => 1 - Math.pow(1 - t, 3);
  const easeIn = (t) => t * t * t;
  const backOut = (t) => { const c1 = 1.7, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); };
  const sine = (t) => 0.5 - Math.cos(Math.PI * t) / 2;
  const linear = (t) => t;
  const EASES = { ease, easeOut, easeIn, backOut, sine, linear, out: easeOut, in: easeIn, back: backOut, inOut: ease };
  function kf(t, keys, fn = ease) {
    if (!keys.length) return 0;
    if (t <= keys[0][0]) return keys[0][1];
    for (let i = 0; i < keys.length - 1; i++) {
      const [t0, v0] = keys[i], [t1, v1] = keys[i + 1];
      if (t <= t1) { const e = (keys[i + 1][2] || fn)(inv(t0, t1, t)); return Array.isArray(v0) ? v0.map((x, j) => lerp(x, v1[j], e)) : typeof v0 === "number" ? lerp(v0, v1, e) : (e < 1 ? v0 : v1); }
    }
    return keys[keys.length - 1][1];
  }
  function rng(seed) { let s = (seed >>> 0) || 1; return () => { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; return ((s >>> 0) % 100000) / 100000; }; }
  function hash(str) { let h = 2166136261; for (const c of String(str)) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; }
  function hex2rgb(h) { h = String(h).replace("#", ""); if (h.length === 3) h = h.split("").map((c) => c + c).join(""); const n = parseInt(h, 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }
  function mix(a, b, t) { const A = hex2rgb(a), B = hex2rgb(b); return "#" + A.map((v, i) => Math.round(lerp(v, B[i], clamp(t))).toString(16).padStart(2, "0")).join(""); }
  function rgba(h, a) { const [r, g, b] = hex2rgb(h); return `rgba(${r},${g},${b},${a})`; }
  const shade = (c, k) => (k >= 0 ? mix(c, "#ffffff", k) : mix(c, "#141018", -k));

  // ---- primitives ----
  const ST = { font: "IBM Plex Sans Thai" };
  function rrect(ctx, x, y, w, h, r) { ctx.beginPath(); ctx.roundRect(x, y, w, h, Math.min(r, w / 2, h / 2)); }
  function circle(ctx, x, y, r) { ctx.beginPath(); ctx.arc(x, y, Math.max(0.01, r), 0, TAU); }
  function ellipse(ctx, x, y, rx, ry, rot = 0) { ctx.beginPath(); ctx.ellipse(x, y, Math.max(0.01, rx), Math.max(0.01, ry), rot, 0, TAU); }
  function poly(ctx, pts, close = true) { ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]); if (close) ctx.closePath(); }
  function fill(ctx, c) { ctx.fillStyle = c; ctx.fill(); }
  function seg(ctx, x1, y1, x2, y2, w, c) { ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.lineWidth = w; ctx.strokeStyle = c; ctx.lineCap = "round"; ctx.stroke(); }
  function vgrad(ctx, y0, y1, stops) { const g = ctx.createLinearGradient(0, y0, 0, y1); stops.forEach((c, i) => g.addColorStop(Array.isArray(c) ? c[0] : i / Math.max(1, stops.length - 1), Array.isArray(c) ? c[1] : c)); return g; }
  function font(ctx, size, weight = 600) { ctx.font = `${weight} ${size}px "${ST.font}", sans-serif`; }
  function text(ctx, str, x, y, size, color = "#fff", weight = 600, align = "center", base = "middle") { font(ctx, size, weight); ctx.textAlign = align; ctx.textBaseline = base; ctx.fillStyle = color; ctx.fillText(str, x, y); }
  function textW(ctx, str, size, weight = 600) { font(ctx, size, weight); return ctx.measureText(str).width; }
  function softShadow(ctx, x, y, rx, ry, a = 0.28) { const g = ctx.createRadialGradient(x, y, 0, x, y, rx); g.addColorStop(0, `rgba(20,15,25,${a})`); g.addColorStop(1, "rgba(20,15,25,0)"); ctx.save(); ctx.translate(x, y); ctx.scale(1, ry / rx); ctx.translate(-x, -y); ctx.fillStyle = g; ctx.fillRect(x - rx, y - rx, rx * 2, rx * 2); ctx.restore(); }
  function glow(ctx, x, y, r, color, a = 0.6) { const g = ctx.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, rgba(color, a)); g.addColorStop(1, rgba(color, 0)); ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2); }

  // ---- light themes: sky stops, sun, haze (far-layer fog), amb (scene tint), light (warm leak), grade ----
  // every env reads its colours through th → the same set looks like dawn, noon, dusk or night
  const THEMES = {
    dawn:    { sky: ["#5d6aa6", "#a98fb6", "#e7b49c", "#f6d3a4"], sun: [0.78, 0.52, "#fff1c9"], haze: "#d8b4b4", amb: ["#f2b88a", 0.10], light: ["#ffcf8a", 0.30], shadow: 0.26, vig: 0.42, grain: 0.07, ground: "#7f9a63", night: false },
    morning: { sky: ["#86b4da", "#b9d4e6", "#ead9c2", "#f4e4c8"], sun: [0.22, 0.30, "#fff6dc"], haze: "#cfd8dc", amb: ["#ffe2b8", 0.06], light: ["#fff0c8", 0.22], shadow: 0.24, vig: 0.36, grain: 0.06, ground: "#86a565", night: false },
    noon:    { sky: ["#4f9bd8", "#86bfe6", "#cfe6f2", "#e9f2f2"], sun: [0.5, 0.12, "#ffffff"], haze: "#d4e3ea", amb: null, light: ["#ffffff", 0.10], shadow: 0.30, vig: 0.30, grain: 0.05, ground: "#7fa95a", night: false },
    dusk:    { sky: ["#323a73", "#7c5a8e", "#d77f78", "#f6b277"], sun: [0.25, 0.56, "#ffd39a"], haze: "#c08a8a", amb: ["#f08a6a", 0.14], light: ["#ff9a5a", 0.34], shadow: 0.22, vig: 0.48, grain: 0.07, ground: "#6f7f55", night: false },
    night:   { sky: ["#0c1226", "#18234a", "#2a3766", "#3a4475"], moon: [0.76, 0.18], haze: "#2b3560", amb: ["#24305e", 0.42], light: ["#ffd08a", 0.0], shadow: 0.18, vig: 0.55, grain: 0.08, ground: "#2f3a3c", night: true },
    indoor:  { sky: ["#c9b9a6", "#d9c8b2", "#e6d6bf", "#efe1ca"], sun: null, haze: "#d9c8b2", amb: ["#f4c48c", 0.10], light: ["#ffd9a0", 0.24], shadow: 0.30, vig: 0.44, grain: 0.07, ground: "#a07c5a", night: false },
    dark:    { sky: ["#141418", "#1b1b21", "#202027", "#24242c"], sun: null, haze: "#222", amb: null, light: ["#ffffff", 0.0], shadow: 0.3, vig: 0.5, grain: 0.07, ground: "#1d1d22", night: true },
  };
  const tint = (c, th, k = 1) => (th.amb ? mix(c, th.amb[0], th.amb[1] * k) : c);

  Object.assign(K, { W, H, TAU, clamp, lerp, inv, ease, easeOut, easeIn, backOut, sine, linear, EASES, kf, rng, hash, hex2rgb, mix, rgba, shade, ST, rrect, circle, ellipse, poly, fill, seg, vgrad, font, text, textW, softShadow, glow, THEMES, tint });
})(window.FSK = window.FSK || {});
// genhaha:35fbd1a5dda6
