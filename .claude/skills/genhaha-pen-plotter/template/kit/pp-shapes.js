// pp-shapes.js — the named drawings a SCENE item can ask for: { draw: "<name>", x, y, s, rot, pen, accent, fill, label, … }.
// Each entry: { kind: "basic" | "icon" | "chart", local, params, fn(o) → parts }.
//   local: true  → fn draws around (0, 0) at about 200 px tall; the kit moves it to (x, y), scales by s, rotates by rot (deg), mirrors with flip
//   local: false → fn uses the item's own frame coordinates (x, y, w, h, r, to …)
// A part is { p: [polyline…], fill?, main?, pen?: "accent" } (fill hatches the closed polylines; the item's `fill` overrides parts marked main)
//        or { text, x, y, size, align?, fill? } (glyph outlines).
(function (K) {
  const { TAU, circle, ellipse, arc, rect, qbez, cbez, spline, close, dashed, D2R } = K;
  const norm = (p) => (typeof (p[0] && p[0][0]) === "number" ? [p] : p);   // one polyline or a list of them
  const line = (...p) => ({ p }), body = (p, fill = "hatch") => ({ p: norm(p), fill, main: true }), acc = (p, fill = null) => ({ p: norm(p), fill, pen: "accent" }), tx = (text, x, y, size, align = "center", extra = {}) => ({ text: String(text), x, y, size, align, ...extra });
  const num = (v, d) => (typeof v === "number" && isFinite(v) ? v : d);
  const fmt = (v) => (Math.abs(v) >= 1000 ? Math.round(v).toLocaleString("en-US") : String(Math.round(v * 10) / 10));
  const poly = (pts) => close(pts);
  const rot = (pts, a, cx = 0, cy = 0) => { const c = Math.cos(a), s = Math.sin(a); return pts.map(([x, y]) => [cx + (x - cx) * c - (y - cy) * s, cy + (x - cx) * s + (y - cy) * c]); };
  const move = (pts, dx, dy, k = 1) => pts.map(([x, y]) => [dx + x * k, dy + y * k]);
  const scallop = (cx, cy, rx, ry, lobes, amp, flat) => { const p = []; for (let i = 0; i <= 120; i++) { const a = (i / 120) * TAU, k = 1 + amp * Math.abs(Math.cos((lobes * a) / 2)); let y = cy + Math.sin(a) * ry * k; if (flat != null) y = Math.min(y, cy + flat); p.push([cx + Math.cos(a) * rx * k, y]); } return p; };
  const head = (tip, from, size = 26, solid = false) => { const a = Math.atan2(tip[1] - from[1], tip[0] - from[0]), l = [tip[0] - Math.cos(a - 0.45) * size, tip[1] - Math.sin(a - 0.45) * size], r = [tip[0] - Math.cos(a + 0.45) * size, tip[1] - Math.sin(a + 0.45) * size]; return solid ? body([poly([l, tip, r])], "dense") : line([l, tip, r]); };
  const personParts = (dx = 0, k = 1) => [body([circle(dx, -72 * k, 24 * k)], "dense"), body([move(spline([[-34, -38], [34, -38], [42, 30], [22, 34], [18, 100], [-18, 100], [-22, 34], [-42, 30]], true, 4), dx, 0, k)], "hatch")];
  const bird = (x, y, k) => [[x - 26 * k, y - 8 * k], [x - 10 * k, y - 2 * k], [x, y + 6 * k], [x + 10 * k, y - 2 * k], [x + 26 * k, y - 8 * k]];

  const S = {};
  const def = (name, kind, local, params, fn) => (S[name] = { kind, local, params, fn });

  // ---------- basic marks (frame coordinates) ----------
  def("line", "basic", false, "x, y → to: [x2, y2] · bend (px) · dash: true", (o) => { const a = [o.x, o.y], b = o.to || [o.x + 200, o.y], m = mid(a, b, o.bend); const p = o.bend ? qbez(a, m, b, 24) : [a, b]; return [line(...(o.dash ? dashed(p) : [p]))]; });
  def("arrow", "basic", false, "x, y → to: [x2, y2] · bend (px, curves it) · both: true · head: open|solid · dash: true", (o) => {
    const a = [o.x, o.y], b = o.to || [o.x + 200, o.y], m = mid(a, b, o.bend), p = o.bend ? qbez(a, m, b, 28) : [a, b], hs = num(o.headSize, 30) * (o.s || 1), solid = o.head === "solid";
    const out = [line(...(o.dash ? dashed(p) : [p])), head(b, p[p.length - 2], hs, solid)]; if (o.both) out.push(head(a, p[1], hs, solid)); return out;
  });
  def("box", "basic", false, "x, y (centre) · w, h · r (corner radius) · label (text inside) · fill", (o) => { const w = num(o.w, 300), h = num(o.h, 160); const out = [body([rect(o.x - w / 2, o.y - h / 2, w, h, num(o.r, 14))], null)]; if (o.label) out.push(tx(o.label, o.x, o.y, num(o.size, Math.min(64, h * 0.42)), "center", { maxW: w - 30 })); return out; });
  def("circle", "basic", false, "x, y · r · label (inside) · fill", (o) => { const r = num(o.r, 80) * (o.s || 1); const out = [body([circle(o.x, o.y, r)], null)]; if (o.label) out.push(tx(o.label, o.x, o.y, num(o.size, r * 0.55), "center", { maxW: r * 1.7 })); return out; });
  def("ellipse", "basic", false, "x, y · rx, ry · rot (deg) · fill", (o) => [body([ellipse(o.x, o.y, num(o.rx, 120), num(o.ry, 70), num(o.rot, 0) * D2R)], null)]);
  def("dot", "basic", false, "x, y · r (filled spiral)", (o) => { const r = num(o.r, 12), p = []; for (let a = 0; a < (r / 2.6) * TAU; a += 0.25) { const rr = (a / TAU) * 2.6; p.push([o.x + Math.cos(a) * rr, o.y + Math.sin(a) * rr]); } return [line(p, circle(o.x, o.y, r, 0, 28))]; });
  def("ring", "basic", false, "x, y · rx, ry — a hand-drawn loop around something (overshoots)", (o) => { const rx = num(o.rx, num(o.r, 120)), ry = num(o.ry, rx * 0.6), p = []; for (let i = 0; i <= 90; i++) { const a = -2.2 + (i / 90) * (TAU + 0.5), k = 1 + 0.06 * Math.sin(a * 1.5); p.push([o.x + Math.cos(a) * rx * k, o.y + Math.sin(a) * ry * k + i * 0.12]); } return [line(p)]; });
  def("underline", "basic", false, "x, y (centre) · w · wavy: true · double: true", (o) => { const w = num(o.w, 300), p = []; for (let x = -w / 2; x <= w / 2; x += 6) p.push([o.x + x, o.y + (o.wavy ? Math.sin(x / 14) * 6 : x * 0.012)]); const out = [line(p)]; if (o.double) out.push(line(p.map(([x, y], i) => [x, y + 12 + Math.sin(i * 0.3) * 1.5]).reverse())); return out; });
  def("measure", "basic", false, "x, y → to: [x2, y2] · label (text beside the middle) · side: 1|-1", (o) => {
    const a = [o.x, o.y], b = o.to || [o.x, o.y - 300], ang = Math.atan2(b[1] - a[1], b[0] - a[0]), nx = -Math.sin(ang) * 22, ny = Math.cos(ang) * 22;
    const out = [line([a, b]), head(b, a, 24), head(a, b, 24), line([[a[0] - nx, a[1] - ny], [a[0] + nx, a[1] + ny]]), line([[b[0] - nx, b[1] - ny], [b[0] + nx, b[1] + ny]])];
    if (o.label) { const sd = o.side || 1, vert = Math.abs(b[0] - a[0]) < Math.abs(b[1] - a[1]), sz = num(o.size, 54); out.push(vert ? tx(o.label, (a[0] + b[0]) / 2 + sd * 30, (a[1] + b[1]) / 2, sz, sd > 0 ? "left" : "right") : tx(o.label, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - sd * (sz * 0.8), sz)); }
    return out;
  });
  def("grid", "basic", false, "x, y (centre) · w, h · step", (o) => { const w = num(o.w, 600), h = num(o.h, 400), st = num(o.step, 50), x0 = o.x - w / 2, y0 = o.y - h / 2, out = []; let f = false; for (let x = x0; x <= x0 + w + 0.1; x += st) { out.push(f ? [[x, y0 + h], [x, y0]] : [[x, y0], [x, y0 + h]]); f = !f; } for (let y = y0; y <= y0 + h + 0.1; y += st) { out.push(f ? [[x0 + w, y], [x0, y]] : [[x0, y], [x0 + w, y]]); f = !f; } return [line(...out)]; });
  def("frame", "basic", false, "the sheet border + registration marks (no x/y needed) · m (margin)", (o) => { const m = num(o.m, 110), out = [line([[m, 230], [1080 - m, 230], [1080 - m, 1560], [m, 1560], [m, 230]])]; [[60, 180], [1020, 180], [60, 1610], [1020, 1610]].forEach(([x, y]) => out.push(line([[x - 24, y], [x + 24, y]], [[x, y - 24], [x, y + 24]], circle(x, y, 12, 0, 26)))); return out; });
  def("star", "basic", false, "x, y · r · points (5)", (o) => { const r = num(o.r, 80) * (o.s || 1), n = num(o.points, 5), p = []; for (let i = 0; i <= n * 2; i++) { const a = -Math.PI / 2 + (i * Math.PI) / n, rr = i % 2 ? r * 0.42 : r; p.push([o.x + Math.cos(a) * rr, o.y + Math.sin(a) * rr]); } return [body([p], null)]; });
  def("particles", "basic", false, "x, y (centre) · cols, rows (3) · gap (px between centres, 70) · r (20) · jiggle: true (motion marks) · fill", (o) => { const c = num(o.cols, 3), r0 = num(o.rows, 3), g = num(o.gap, 70), r = num(o.r, 20), out = []; for (let j = 0; j < r0; j++) for (let i = 0; i < c; i++) { const cx = o.x + (i - (c - 1) / 2) * g, cy = o.y + (j - (r0 - 1) / 2) * g; out.push(body([circle(cx, cy, r, 0, 26)], "hatch")); if (o.jiggle) { const a = (i * 2.3 + j * 1.7) % TAU; out.push(line(arc(cx, cy, r + 10, a, a + 0.9, 8)), line(arc(cx, cy, r + 10, a + Math.PI, a + Math.PI + 0.9, 8))); } } return out; });
  def("check", "icon", true, "a tick mark", () => [line([[-70, 0], [-20, 55], [80, -70]])]);
  def("cross", "icon", true, "an X mark", () => [line([[-60, -60], [60, 60]], [[60, -60], [-60, 60]])]);
  def("plus", "icon", true, "a plus sign", () => [line([[-60, 0], [60, 0]], [[0, -60], [0, 60]])]);
  def("question", "icon", true, "a question mark", () => [line(spline([[-45, -40], [-35, -80], [10, -95], [45, -65], [40, -25], [0, 0], [0, 35]], false, 6)), body([circle(0, 72, 10)], "dense")]);

  // ---------- icons (local, ~200 px; s scales) ----------
  def("house", "icon", true, "a house (roof hatched cross)", () => [body([rect(-70, -10, 140, 100)], "hatch"), { p: [poly([[-92, -4], [0, -88], [92, -4]])], fill: "cross" }, line(rect(46, -76, 18, 34)), line(rect(-18, 38, 36, 52)), line(rect(26, 12, 30, 26), [[41, 12], [41, 38]], [[26, 25], [56, 25]])]);
  def("building", "icon", true, "a tall office block · floors (6)", (o) => { const n = num(o.floors, 6), h = 190, out = [line(rect(-55, -95, 110, h))]; for (let f = 0; f < n; f++) for (let c = 0; c < 3; c++) out.push(body([rect(-42 + c * 30, -82 + f * ((h - 40) / n), 22, (h - 40) / n - 10)], "h")); out.push(line(rect(-14, 70, 28, 25))); return out; });
  def("factory", "icon", true, "a factory with a smoking chimney", () => [body([poly([[-95, 95], [-95, 0], [-55, -30], [-55, 0], [-15, -30], [-15, 0], [25, -30], [25, 0], [95, 0], [95, 95]])], "light"), body([rect(55, -95, 26, 95)], "v"), line(spline([[68, -100], [50, -120], [70, -140], [45, -160], [65, -180]], false, 6)), line(rect(-75, 30, 30, 25), rect(-25, 30, 30, 25), rect(25, 30, 30, 25))]);
  def("tree", "icon", true, "a round tree", () => [body([rect(-12, 30, 24, 68)], "v"), body([scallop(0, -32, 72, 66, 9, 0.12)], "hatch")]);
  def("pine", "icon", true, "a pine tree", () => [body([rect(-10, 70, 20, 28)], "v"), body([poly([[0, -98], [42, -30], [22, -30], [62, 30], [32, 30], [80, 72], [-80, 72], [-32, 30], [-62, 30], [-22, -30], [-42, -30]])], "hatch")]);
  def("leaf", "icon", true, "a leaf with veins", () => { const out = [body([[...qbez([-92, 45], [-20, -95], [92, -45], 22), ...qbez([92, -45], [20, 95], [-92, 45], 22).slice(1)]], null), line([[-110, 58], [92, -45]])]; for (let i = 1; i < 6; i++) { const t = i / 6, x = -92 + 184 * t, y = 45 - 90 * t; out.push(line([[x, y], [x + 18, y - 34]]), line([[x, y], [x - 6, y + 32]])); } return out; });
  def("flower", "icon", true, "a flower on a stem", () => { const out = [line(qbez([0, 5], [-15, 60], [0, 100], 14))]; for (let i = 0; i < 6; i++) out.push(body([ellipse(Math.cos((i * TAU) / 6) * 38, -45 + Math.sin((i * TAU) / 6) * 38, 30, 16, (i * TAU) / 6)], null)); out.push({ p: [circle(0, -45, 16)], fill: "dense", pen: "accent" }); out.push(line(qbez([0, 70], [30, 45], [55, 55], 10))); return out; });
  def("sun", "icon", true, "a sun: hatched disc + rays", () => { const out = [body([circle(0, 0, 46)], "hatch")]; for (let i = 0; i < 12; i++) { const a = (i * TAU) / 12; out.push(line([[Math.cos(a) * 62, Math.sin(a) * 62], [Math.cos(a) * (i % 2 ? 84 : 96), Math.sin(a) * (i % 2 ? 84 : 96)]])); } return out; });
  def("moon", "icon", true, "a crescent moon", () => { const p = [...arc(0, 0, 70, 1.01, TAU - 1.01, 40), ...arc(28, 0, 60, TAU - 1.417, 1.417, 36)]; return [body([close(p)], "hatch")]; });
  def("cloud", "icon", true, "a cloud", () => [body([scallop(0, 0, 92, 52, 7, 0.16, 38)], null)]);
  def("rain", "icon", true, "a cloud with rain", () => { const out = [body([scallop(0, -35, 88, 48, 7, 0.16, 34)], null)]; for (let i = 0; i < 5; i++) out.push(acc([[-56 + i * 28, 20 + (i % 2) * 14], [-66 + i * 28, 52 + (i % 2) * 14]])); return out; });
  def("snowflake", "icon", true, "a snowflake", () => { const out = []; for (let i = 0; i < 6; i++) { const a = (i * TAU) / 6, c = Math.cos(a), s = Math.sin(a), P = (r, d) => [c * r - s * d, s * r + c * d]; out.push(line([P(0, 0), P(92, 0)]), line([P(40, -22), P(56, 0), P(40, 22)]), line([P(66, -18), P(80, 0), P(66, 18)])); } return out; });
  def("drop", "icon", true, "a water drop", () => [body([close([...arc(0, 25, 50, -0.45, 3.59, 40), [0, -90]])], "h")]);
  def("flame", "icon", true, "a flame (inner flame in the accent pen)", () => [body([spline([[0, -100], [26, -56], [52, -18], [56, 24], [40, 62], [0, 88], [-40, 62], [-56, 24], [-42, -14], [-24, -30], [-14, -62]], true, 6)], null), acc([spline([[0, -30], [22, 10], [24, 44], [0, 70], [-24, 44], [-18, 12]], true, 6)], "hatch")]);
  def("bolt", "icon", true, "a lightning bolt", () => [body([poly([[22, -100], [-52, 12], [-6, 12], [-28, 100], [56, -22], [8, -22], [34, -100]])], "dense")]);
  def("wave", "icon", true, "three wavy lines (water, sound)", () => { const out = []; for (let r = 0; r < 3; r++) { const p = []; for (let x = -95; x <= 95; x += 5) p.push([x, -40 + r * 40 + Math.sin(x / 16 + r) * 12]); out.push(line(r % 2 ? p.reverse() : p)); } return out; });
  def("mountain", "icon", true, "two mountains with a snow line", () => [body([poly([[-100, 80], [-30, -60], [20, 20], [50, -20], [100, 80]])], "light"), line([[-55, -12], [-42, -22], [-30, -10], [-18, -24], [-6, -14]])]);
  def("globe", "icon", true, "a globe (meridians + parallels)", () => { const r = 85, out = [line(circle(0, 0, r)), line(ellipse(0, 0, 38, r, 0, -Math.PI / 2)), line(ellipse(0, 0, 70, r, 0, -Math.PI / 2)), line([[0, -r], [0, r]])]; [-45, 0, 45].forEach((y) => { const x = Math.sqrt(r * r - y * y); out.push(line([[-x, y], [x, y]])); }); return out; });
  def("planet", "icon", true, "a ringed planet", () => [body([circle(0, 0, 56)], "hatch"), line(ellipse(0, 0, 104, 24, -0.25))]);
  def("heart", "icon", true, "a heart", () => { const p = []; for (let i = 0; i <= 80; i++) { const t = (i / 80) * TAU; p.push([16 * Math.sin(t) ** 3 * 5.6, -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) * 5.6 - 8]); } return [body([p], "hatch")]; });
  def("bulb", "icon", true, "a light bulb (accent filament)", () => [line(close([...arc(0, -25, 60, 2.17, 7.25, 50), [25, 55], [-25, 55]])), body([rect(-25, 55, 50, 34, 6)], "h"), acc([[-14, 52], [-14, 10], [-7, -2], [0, 10], [7, -2], [14, 10], [14, 52]])]);
  def("clock", "icon", true, "a clock · h, m (the time shown, default 10:10)", (o) => { const h = num(o.h, 10), m = num(o.m, 10), out = [line(circle(0, 0, 88)), line(circle(0, 0, 78, 0, 60))]; for (let i = 0; i < 12; i++) { const a = (i * TAU) / 12; out.push(line([[Math.cos(a) * 64, Math.sin(a) * 64], [Math.cos(a) * 74, Math.sin(a) * 74]])); } const ah = ((h % 12) + m / 60) * (TAU / 12) - Math.PI / 2, am = (m / 60) * TAU - Math.PI / 2; out.push(line([[0, 0], [Math.cos(ah) * 40, Math.sin(ah) * 40]]), acc([[0, 0], [Math.cos(am) * 60, Math.sin(am) * 60]]), body([circle(0, 0, 6, 0, 14)], "dense")); return out; });
  def("hourglass", "icon", true, "an hourglass with sand", () => [line([[-60, -95], [60, -95]], [[-60, 95], [60, 95]]), line(poly([[-48, -88], [48, -88], [6, 0], [48, 88], [-48, 88], [-6, 0]])), body([poly([[-36, 86], [36, 86], [0, 50]])], "dense"), body([poly([[-26, -40], [26, -40], [4, -6], [-4, -6]])], "dense")]);
  def("person", "icon", true, "a pictogram person", () => personParts());
  def("people", "icon", true, "three people (a group)", () => [...personParts(-80, 0.78), ...personParts(80, 0.78), ...personParts(0, 1)]);
  def("eye", "icon", true, "an eye", () => [line(close([...qbez([-95, 0], [0, -62], [95, 0], 24), ...qbez([95, 0], [0, 62], [-95, 0], 24).slice(1)])), body([circle(0, 0, 32)], "hatch"), body([circle(0, 0, 12, 0, 20)], "dense")]);
  def("car", "icon", true, "a car (side view)", () => [body([close([[-98, 40], [-98, 5], [-60, 0], [-36, -40], [40, -40], [64, 0], [98, 8], [98, 40]])], "light"), line(poly([[-28, -32], [-2, -32], [-2, -4], [-46, -4]]), poly([[8, -32], [36, -32], [52, -4], [8, -4]])), body([circle(-55, 44, 22)], "cross"), body([circle(55, 44, 22)], "cross")]);
  def("rocket", "icon", true, "a rocket (accent exhaust)", () => [body([spline([[0, -100], [30, -50], [32, 30], [22, 60], [-22, 60], [-32, 30], [-30, -50]], true, 6)], "light"), line(circle(0, -20, 14)), body([poly([[-30, 20], [-58, 70], [-24, 56]])], "dense"), body([poly([[30, 20], [58, 70], [24, 56]])], "dense"), acc([spline([[-14, 64], [0, 104], [14, 64]], false, 6)], null)]);
  def("plane", "icon", true, "an aeroplane (top view)", () => [body([ellipse(0, 0, 14, 98, 0, -Math.PI / 2)], "h"), body([poly([[-98, 12], [0, -26], [98, 12], [98, 28], [0, 6], [-98, 28]])], "light"), line(poly([[-36, 84], [0, 70], [36, 84], [36, 94], [-36, 94]]))]);
  def("ship", "icon", true, "a ship on water", () => { const out = [body([poly([[-95, 10], [95, 10], [70, 55], [-75, 55]])], "hatch"), line(rect(-45, -30, 80, 40), rect(-10, -70, 22, 40))]; const p = []; for (let x = -100; x <= 100; x += 5) p.push([x, 72 + Math.sin(x / 12) * 5]); out.push(line(p)); return out; });
  def("bike", "icon", true, "a bicycle", () => [line(circle(-58, 40, 40), circle(58, 40, 40)), line([[-58, 40], [-12, -20], [40, -20], [58, 40]], [[-12, -20], [0, 40], [-58, 40]], [[0, 40], [40, -20]], [[-20, -36], [0, -36]], [[40, -20], [34, -48], [52, -50]])]);
  def("phone", "icon", true, "a phone", () => [line(rect(-46, -92, 92, 184, 14)), body([rect(-36, -74, 72, 136)], "light"), line(circle(0, 76, 7, 0, 14))]);
  def("laptop", "icon", true, "a laptop", () => [line(rect(-70, -70, 140, 95, 6)), body([rect(-60, -60, 120, 75)], "light"), line(poly([[-90, 30], [90, 30], [100, 50], [-100, 50]]))]);
  def("coin", "icon", true, "a coin · sym (default ฿)", (o) => [line(circle(0, 0, 80)), body([circle(0, 0, 66)], null), tx(o.sym || "฿", 0, 0, 90)]);
  def("money", "icon", true, "a banknote · sym (default ฿)", (o) => [line(rect(-98, -52, 196, 104, 6), rect(-84, -40, 168, 80, 4)), body([circle(0, 0, 30)], "light"), tx(o.sym || "฿", -62, -20, 30), tx(o.sym || "฿", 62, 20, 30)]);
  def("book", "icon", true, "an open book", () => { const out = [line(close([...qbez([0, -50], [-50, -80], [-98, -60], 12), [-98, 70], ...qbez([-98, 70], [-50, 50], [0, 80], 12).slice(1)])), line(close([...qbez([0, -50], [50, -80], [98, -60], 12), [98, 70], ...qbez([98, 70], [50, 50], [0, 80], 12).slice(1)]))]; for (let i = 0; i < 4; i++) { out.push(line(qbez([-82, -40 + i * 26], [-45, -55 + i * 26], [-14, -32 + i * 26], 8)), line(qbez([14, -32 + i * 26], [45, -55 + i * 26], [82, -40 + i * 26], 8))); } return out; });
  def("flask", "icon", true, "a lab flask with liquid (accent) · level 0–1", (o) => { const lv = K.clamp(num(o.level, 0.45)), y = 95 - lv * 120, xw = 30 + ((y + 25) / 120) * 62, out = [line(poly([[-18, -95], [18, -95], [18, -25], [92, 95], [-92, 95], [-18, -25]])), line([[-28, -95], [28, -95]])]; out.push(acc([poly([[-xw, y], [xw, y], [92, 95], [-92, 95]])], "hatch")); out.push(line(circle(-10, y - 30, 8, 0, 16), circle(14, y - 55, 6, 0, 14))); return out; });
  def("atom", "icon", true, "an atom", () => [line(ellipse(0, 0, 95, 32, 0)), line(ellipse(0, 0, 95, 32, Math.PI / 3)), line(ellipse(0, 0, 95, 32, -Math.PI / 3)), acc([circle(0, 0, 16)], "dense")]);
  def("molecule", "icon", true, "three joined balls (a molecule)", () => [line([[-55, 30], [0, -30]], [[0, -30], [60, 30]]), body([circle(0, -30, 38)], "hatch"), body([circle(-60, 36, 26)], "light"), body([circle(64, 36, 26)], "light")]);
  def("dna", "icon", true, "a DNA double helix", () => { const a = [], b = [], rungs = []; for (let y = -98; y <= 98; y += 4) { a.push([Math.sin(y / 22) * 40, y]); b.push([-Math.sin(y / 22) * 40, y]); } for (let y = -90; y <= 90; y += 15) rungs.push([[Math.sin(y / 22) * 40, y], [-Math.sin(y / 22) * 40, y]]); return [line(a), acc([b]), line(...rungs)]; });
  def("virus", "icon", true, "a virus particle", () => { const out = [body([circle(0, 0, 56)], "light")]; for (let i = 0; i < 10; i++) { const a = (i * TAU) / 10, c = Math.cos(a), s = Math.sin(a); out.push(line([[c * 56, s * 56], [c * 82, s * 82]]), body([circle(c * 88, s * 88, 8, 0, 14)], "dense")); } return out; });
  def("cell", "icon", true, "a cell with a nucleus", () => [line(scallop(0, 0, 95, 70, 5, 0.05)), body([circle(10, -6, 30)], "hatch"), line(circle(-45, 25, 9, 0, 16), circle(50, 30, 7, 0, 14), circle(-30, -38, 6, 0, 14))]);
  def("magnet", "icon", true, "a horseshoe magnet (accent tips)", () => [line(close([...arc(0, -10, 80, Math.PI, TAU, 30), [80, 60], [44, 60], ...arc(0, -10, 44, TAU, Math.PI, 24), [-44, 60], [-80, 60]])), acc([rect(-80, 60, 36, 34)], "dense"), acc([rect(44, 60, 36, 34)], "dense")]);
  def("gear", "icon", true, "a gear", () => { const p = []; for (let i = 0; i < 10; i++) { const a = (i * TAU) / 10, w = TAU / 40; [[a - w * 1.5, 70], [a - w, 92], [a + w, 92], [a + w * 1.5, 70]].forEach(([b, r]) => p.push([Math.cos(b) * r, Math.sin(b) * r])); } return [body([close(p), circle(0, 0, 24, 0, 30)], "hatch")]; });
  def("battery", "icon", true, "a battery · level 0–1", (o) => { const lv = K.clamp(num(o.level, 0.6)); return [line(rect(-95, -45, 180, 90, 8), rect(85, -18, 14, 36)), body([rect(-83, -33, 156 * lv, 66)], "hatch")]; });
  def("thermometer", "icon", true, "a thermometer · level 0–1 (accent liquid)", (o) => { const lv = K.clamp(num(o.level, 0.6)), top = 52 - lv * 140, out = [line(close([...arc(0, 70, 32, -1.2, Math.PI + 1.2, 30), [-12, -86], ...arc(0, -86, 12, Math.PI, TAU, 10), [12, 40]]))]; out.push(acc([circle(0, 70, 22)], "dense"), acc([rect(-5, top, 10, 62 - top + 6)], "v")); for (let i = 0; i < 7; i++) out.push(line([[20, 40 - i * 20], [i % 2 ? 30 : 40, 40 - i * 20]])); return out; });
  def("key", "icon", true, "a key", () => [line(circle(-58, 0, 32), circle(-58, 0, 12, 0, 18)), line([[-26, -6], [95, -6], [95, 6], [-26, 6]]), line([[60, 6], [60, 30], [74, 30], [74, 6]], [[82, 6], [82, 22], [92, 22]])]);
  def("lock", "icon", true, "a padlock", () => [line(close([...arc(0, -18, 40, Math.PI, TAU, 24), [40, 0], [28, 0], ...arc(0, -18, 28, TAU, Math.PI, 18), [-28, 0]])), body([rect(-58, 0, 116, 96, 10)], "hatch"), line(circle(0, 36, 12, 0, 18), [[0, 48], [0, 72]])]);
  def("target", "icon", true, "a target", () => [line(circle(0, 0, 92), circle(0, 0, 62)), acc([circle(0, 0, 32)], "hatch"), body([circle(0, 0, 9, 0, 16)], "dense")]);
  def("magnifier", "icon", true, "a magnifying glass", () => [line(circle(-22, -22, 58), circle(-22, -22, 48, 0, 50)), body([rot(rect(-14, 0, 28, 80, 8), -Math.PI / 4).map(([x, y]) => [x + 22, y + 22])], "dense")]);
  def("cup", "icon", true, "a hot cup", () => [body([poly([[-60, -20], [50, -20], [42, 90], [-52, 90]])], "light"), line(arc(56, 30, 26, -Math.PI / 2, Math.PI / 2, 16)), line(spline([[-25, -35], [-38, -60], [-22, -80], [-34, -100]], false, 6), spline([[10, -35], [-3, -60], [13, -80], [1, -100]], false, 6))]);
  def("apple", "icon", true, "an apple", () => [body([spline([[0, -50], [40, -70], [80, -30], [70, 40], [30, 85], [0, 70], [-30, 85], [-70, 40], [-80, -30], [-40, -70]], true, 6)], "hatch"), line([[0, -50], [6, -96]]), acc([close([...qbez([6, -80], [30, -110], [56, -88], 10), ...qbez([56, -88], [30, -66], [6, -80], 10).slice(1)])], "dense")]);
  def("fish", "icon", true, "a fish", () => [body([close([...qbez([-70, 0], [0, -70], [62, 0], 20), ...qbez([62, 0], [0, 70], [-70, 0], 20).slice(1)])], "cross"), line(poly([[-70, 0], [-100, -32], [-100, 32]])), body([circle(34, -10, 7, 0, 14)], "dense")]);
  def("bird", "icon", true, "one flying bird", () => [line(bird(0, 0, 3.4))]);
  def("birds", "icon", true, "three flying birds", () => [line(bird(-50, 10, 1.9)), line(bird(10, -20, 1.6)), line(bird(60, 25, 1.3))]);
  def("tower", "icon", true, "a lattice iron tower (Eiffel-like); antenna on top", () => {
    const wy = (y) => 6 + 86 * Math.pow((y + 92) / 192, 2.3), Y = [], out = [];
    for (let y = -92; y <= 100.1; y += 4) Y.push(y);
    const L = Y.map((y) => [-wy(y), y]), Rr = Y.map((y) => [wy(y), y]);
    out.push(line(L, Rr), line([[-6, -92], [6, -92]], [[0, -92], [0, -108]]));
    [-20, 34].forEach((y) => out.push(body([rect(-wy(y) - 6, y - 5, 2 * wy(y) + 12, 10)], "h")));
    const aw = wy(100) * 0.62; out.push(line(arc(0, 100, aw, Math.PI, TAU, 26)));
    let f = false; for (let y = -88; y < 30; y += 10) { const a = wy(y), b = wy(y + 10); out.push(line(f ? [[a, y], [-b, y + 10]] : [[-a, y], [b, y + 10]])); f = !f; }
    const inner = (y) => Math.max(wy(y) * 0.62, wy(y) - 30), IY = []; for (let y = 40; y <= 100.1; y += 4) IY.push(y);
    out.push(line(IY.map((y) => [-inner(y), y]), IY.map((y) => [inner(y), y])));
    let g = false; for (let y = 40; y < 98; y += 10) { const a = wy(y), b = wy(Math.min(100, y + 10)), ia = inner(y), ib = inner(Math.min(100, y + 10)); out.push(line(g ? [[-a, y], [-ib, y + 10]] : [[-ia, y], [-b, y + 10]], g ? [[a, y], [ib, y + 10]] : [[ia, y], [b, y + 10]])); g = !g; }
    return out;
  });
  def("bridge", "icon", true, "an arch bridge · gap: true (expansion joint in the deck, accent)", (o) => { const g = o.gap ? 6 : 0, ay = (x) => 84 - 62 * (1 - (x * x) / 8100), out = [line([[-100, 0], [-g, 0]], [[g, 0], [100, 0]], [[-100, 12], [-g, 12]], [[g, 12], [100, 12]])]; const a = []; for (let x = -90; x <= 90; x += 6) a.push([x, ay(x)]); out.push(line(a)); for (let x = -72; x <= 72; x += 24) if (!(g && x === 0)) out.push(line([[x, 12], [x, ay(x)]])); out.push(body([rect(-100, 12, 12, 82)], "v"), body([rect(88, 12, 12, 82)], "v")); if (o.gap) out.push(acc([[-g, -10], [-g, 22]], [[g, -10], [g, 22]])); return out; });
  def("tooth", "icon", true, "a tooth", () => [body([spline([[-60, -70], [0, -55], [60, -70], [72, -20], [50, 30], [40, 95], [12, 60], [0, 30], [-12, 60], [-40, 95], [-50, 30], [-72, -20]], true, 6)], "light")]);
  def("pill", "icon", true, "a capsule pill (accent half)", () => [line(rot(rect(-95, -32, 190, 64, 32), -0.5)), acc([rot(close([...arc(-63, 0, 32, Math.PI / 2, Math.PI * 1.5, 14), [0, -32], [0, 32]]), -0.5)], "hatch")]);
  def("cat", "icon", true, "a sitting cat (side)", () => [body([spline([[-30, 95], [-50, 40], [-35, -10], [-28, -55], [-45, -95], [-15, -70], [10, -72], [30, -98], [30, -55], [35, -20], [60, 30], [55, 95]], true, 6)], "light"), line(spline([[55, 90], [95, 70], [90, 20]], false, 6)), body([circle(10, -45, 5, 0, 12)], "dense")]);
  def("dog", "icon", true, "a standing dog (side)", () => [body([close([[-70, -10], [40, -10], [45, -40], [62, -60], [90, -50], [95, -30], [70, -26], [62, 0], [62, 70], [50, 70], [46, 20], [-50, 20], [-52, 70], [-64, 70], [-66, 10], [-90, -30]])], "light"), body([circle(72, -46, 4, 0, 10)], "dense")]);

  // ---------- charts (frame coordinates; x, y = centre of the chart box) ----------
  const axes = (o, w, h, out) => { const x0 = o.x - w / 2, y0 = o.y + h / 2; out.push(line([[x0, y0], [x0 + w + 20, y0]]), head([x0 + w + 20, y0], [x0, y0], 20), line([[x0, y0], [x0, y0 - h - 20]]), head([x0, y0 - h - 20], [x0, y0], 20)); if (o.xLabel) out.push(tx(o.xLabel, x0 + w, y0 + 50, num(o.size, 36) * 0.9, "right")); if (o.yLabel) out.push(tx(o.yLabel, x0 + 14, y0 - h - 44, num(o.size, 36) * 0.9, "left")); return [x0, y0]; };
  def("axes", "chart", false, "x, y, w, h · xLabel, yLabel", (o) => { const out = []; axes(o, num(o.w, 700), num(o.h, 460), out); return out; });
  def("bars", "chart", false, "x, y, w, h · values: [..] · labels: [..] · max · unit · pens: [..] · fill (per bar alternates angles) · size", (o) => {
    const w = num(o.w, 720), h = num(o.h, 480), V = (o.values || []).map((v) => num(+v, 0)), n = Math.max(1, V.length), mx = num(o.max, Math.max(...V, 1)), sz = num(o.size, 40), out = [], [x0, y0] = axes(o, w, h, out), slot = w / n, bw = slot * 0.56;
    V.forEach((v, i) => { const bh = Math.max(2, (v / mx) * (h - 40)), cx = x0 + slot * (i + 0.5), f = o.fill === "none" ? null : o.fill ? o.fill : { ang: [45, -45, 0, 90][i % 4], gap: 10 }; out.push({ p: [rect(cx - bw / 2, y0 - bh, bw, bh)], fill: f, pen: (o.pens || [])[i] }); if (o.valueLabels !== false) out.push(tx(fmt(v) + (o.unit ? " " + o.unit : ""), cx, y0 - bh - sz * 0.9, sz, "center", { maxW: slot * 0.98, pen: (o.pens || [])[i] })); if ((o.labels || [])[i] != null) out.push(tx(o.labels[i], cx, y0 + sz * 1.05, sz, "center", { maxW: slot * 0.98 })); });
    return out;
  });
  def("linechart", "chart", false, "x, y, w, h · values: [..] · labels: [..] (under the points) · max, min · unit · dots: true", (o) => {
    const w = num(o.w, 720), h = num(o.h, 460), V = (o.values || []).map((v) => num(+v, 0)), n = V.length, mx = num(o.max, Math.max(...V, 1)), mn = num(o.min, Math.min(0, ...V)), sz = num(o.size, 36), out = [], [x0, y0] = axes(o, w, h, out);
    const P = V.map((v, i) => [x0 + (n > 1 ? (i / (n - 1)) * (w - 40) + 20 : w / 2), y0 - ((v - mn) / (mx - mn || 1)) * (h - 40)]);
    if (P.length > 1) out.push({ p: [P], pen: "accent" });
    P.forEach(([x, y], i) => { if (o.dots !== false) out.push(body([circle(x, y, 9, 0, 16)], "dense")); if ((o.labels || [])[i] != null) out.push(tx(o.labels[i], x, y0 + sz * 1.05, sz, "center", { maxW: w / Math.max(1, n) })); if (o.valueLabels) out.push(tx(fmt(V[i]) + (o.unit ? " " + o.unit : ""), x, y - sz * 0.95, sz)); });
    return out;
  });
  def("pie", "chart", false, "x, y · r · values: [..] · labels: [..] · pens: [..]", (o) => {
    const r = num(o.r, 220), V = (o.values || []).map((v) => Math.max(0, num(+v, 0))), tot = V.reduce((a, b) => a + b, 0) || 1, sz = num(o.size, 38), out = []; let a = -Math.PI / 2;
    V.forEach((v, i) => { const da = (v / tot) * TAU, p = [[o.x, o.y], ...arc(o.x, o.y, r, a, a + da, Math.max(4, Math.round(da * 30)))]; out.push({ p: [close(p)], fill: { ang: [45, -45, 0, 90, 20][i % 5], gap: [9, 12, 15, 8, 18][i % 5] }, pen: (o.pens || [])[i] }); const m = a + da / 2; if ((o.labels || [])[i] != null) out.push(tx(o.labels[i], o.x + Math.cos(m) * (r + sz * 1.6), o.y + Math.sin(m) * (r + sz * 1.0), sz, "center", { maxW: 300 })); a += da; });
    return out;
  });
  def("timeline", "chart", false, "x, y (centre), w · marks: [{ at: 0–1, label, sub }] (labels alternate above / below)", (o) => {
    const w = num(o.w, 860), x0 = o.x - w / 2, sz = num(o.size, 38), out = [line([[x0, o.y], [x0 + w, o.y]]), head([x0 + w, o.y], [x0, o.y], 22)];
    (o.marks || []).forEach((m, i) => { const x = x0 + K.clamp(num(m.at, i / Math.max(1, (o.marks.length - 1)))) * (w - 30), up = i % 2 === 0; out.push(body([circle(x, o.y, 10, 0, 18)], "dense")); if (m.label != null) out.push(tx(m.label, x, o.y + (up ? -1 : 1) * sz * 1.25, sz, "center", { maxW: 320 })); if (m.sub != null) out.push(tx(m.sub, x, o.y + (up ? -1 : 1) * sz * 2.35, sz * 0.72, "center", { maxW: 320 })); });
    return out;
  });
  function mid(a, b, bend) { const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2; if (!bend) return [mx, my]; const d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [mx - ((b[1] - a[1]) / d) * bend * 2, my + ((b[0] - a[0]) / d) * bend * 2]; }

  K.SHAPES = S;
})((typeof window !== "undefined" ? (window.PPK = window.PPK || {}) : {}));
// genhaha:8a088b49e74b
