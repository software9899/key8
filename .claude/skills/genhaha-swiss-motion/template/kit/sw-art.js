// sw-art.js — the shape / diagram library: 32 geometric pieces drawn in code (no images). Every piece fills a box { x, y, w, h } in frame pixels.
//   SHAPES[name] = { kind, params, draw(g, b, p, k, C) }   g = canvas 2D context · b = box · p = the item's data · k = growth 0..1 · C = { col(name) → colour, T = tau }
// Pure drawing: the same inputs always paint the same pixels. The scene data picks a piece with { shape: "<name>", box: [col, row, cols, rows], col: "accent", … }.
(function (K) {
  const { clamp, lerp, FAM, lsOf } = K, TAU = Math.PI * 2;
  const S = {};
  const def = (name, kind, params, draw) => { S[name] = { kind, params, draw }; };
  const num = (v, d) => (typeof v === "number" && isFinite(v) ? v : d);
  const seg = (v, d = 1) => clamp(num(v, d));
  const cx = (b) => b.x + b.w / 2, cy = (b) => b.y + b.h / 2;
  const fillR = (g, c, x, y, w, h) => { if (w > 0.2 && h > 0.2) { g.fillStyle = c; g.fillRect(x, y, w, h); } };
  const line = (g, c, th, x1, y1, x2, y2, cap = "butt") => { g.strokeStyle = c; g.lineWidth = th; g.lineCap = cap; g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke(); };
  function text(g, str, x, y, size, weight, fam, color, align = "left") {
    g.font = `${weight} ${size}px ${FAM[fam] || FAM.text}`; g.letterSpacing = lsOf(str, size) + "px"; g.fillStyle = color; g.textAlign = align; g.textBaseline = "alphabetic"; g.fillText(str, x, y);
  }
  const cyc = (p, C, def) => (Array.isArray(p.cols) && p.cols.length ? p.cols : def).map((n) => C.col(n));

  def("bar", "bar", "value 0-1 (share of the box width) · track: true draws the faint full-length track · col", (g, b, p, k, C) => {
    if (p.track) fillR(g, C.col("faint"), b.x, b.y, b.w, b.h);
    fillR(g, C.col(p.col || "ink"), b.x, b.y, b.w * seg(p.value) * k, b.h);
  });
  def("column", "bar", "value 0-1 (share of the box height, grows up from the bottom) · track · col", (g, b, p, k, C) => {
    if (p.track) fillR(g, C.col("faint"), b.x, b.y, b.w, b.h);
    const h = b.h * seg(p.value) * k; fillR(g, C.col(p.col || "ink"), b.x, b.y + b.h - h, b.w, h);
  });
  def("block", "solid", "a filled rectangle · dir right|left|up|down (the side it grows from) · col", (g, b, p, k, C) => {
    const d = p.dir || "right", c = C.col(p.col || "accent");
    if (d === "left") fillR(g, c, b.x + b.w * (1 - k), b.y, b.w * k, b.h); else if (d === "up") fillR(g, c, b.x, b.y + b.h * (1 - k), b.w, b.h * k); else if (d === "down") fillR(g, c, b.x, b.y, b.w, b.h * k); else fillR(g, c, b.x, b.y, b.w * k, b.h);
  });
  def("box", "outline", "an outlined rectangle drawn around its edge · th 2-16 (4) · col", (g, b, p, k, C) => {
    const th = num(p.th, 4), per = 2 * (b.w + b.h); g.save(); g.strokeStyle = C.col(p.col || "ink"); g.lineWidth = th; g.lineJoin = "miter"; g.setLineDash([per * k, per]); g.strokeRect(b.x + th / 2, b.y + th / 2, b.w - th, b.h - th); g.restore();
  });
  def("disc", "solid", "a filled circle (the smaller side of the box) · col", (g, b, p, k, C) => { const r = (Math.min(b.w, b.h) / 2) * k; if (r > 0.3) { g.fillStyle = C.col(p.col || "accent"); g.beginPath(); g.arc(cx(b), cy(b), r, 0, TAU); g.fill(); } });
  def("ring", "round", "value 0-1 (share of the circle, from 12 o'clock) · th (box/7) · track: true · col", (g, b, p, k, C) => {
    const r0 = Math.min(b.w, b.h) / 2, th = num(p.th, r0 * 0.28), r = r0 - th / 2;
    if (p.track !== false) { g.strokeStyle = C.col("faint"); g.lineWidth = th; g.beginPath(); g.arc(cx(b), cy(b), r, 0, TAU); g.stroke(); }
    const a = TAU * seg(p.value) * k; if (a > 0.01) { g.strokeStyle = C.col(p.col || "accent"); g.lineWidth = th; g.lineCap = "butt"; g.beginPath(); g.arc(cx(b), cy(b), r, -Math.PI / 2, -Math.PI / 2 + a); g.stroke(); }
  });
  function dots(g, b, p, k, C, square, dc, dr) {
    const cols = Math.max(1, Math.round(num(p.cols, dc))), rows = Math.max(1, Math.round(num(p.rows, dr))), n = cols * rows, on = clamp(Math.round(num(p.on, 0)), 0, n), s = Math.min(b.w / cols, b.h / rows), ox = b.x, oy = b.y;
    const shown = Math.ceil(n * k), hi = C.col(p.col || "accent"), lo = C.col(p.dim ? p.dim : "faint");
    for (let i = 0; i < Math.min(n, shown); i++) {
      const c = i % cols, r = Math.floor(i / cols), x = ox + c * s, y = oy + r * s; g.fillStyle = i < on ? hi : lo;
      if (square) g.fillRect(x + s * 0.08, y + s * 0.08, s * 0.84, s * 0.84); else { g.beginPath(); g.arc(x + s / 2, y + s / 2, s * 0.36, 0, TAU); g.fill(); }
    }
  }
  def("dotgrid", "grid", "cols (8) · rows (6) · on = how many dots are highlighted (counted row by row) · col · dim", (g, b, p, k, C) => dots(g, b, p, k, C, false, 8, 6));
  def("waffle", "grid", "10x10 squares, on = how many are filled (a share out of 100) · cols · rows · col · dim", (g, b, p, k, C) => dots(g, b, p, k, C, true, 10, 10));
  def("arrow", "line", "dir right|left|up|down · th (7) · col", (g, b, p, k, C) => {
    const d = p.dir || "right", th = num(p.th, 7), c = C.col(p.col || "ink"), hv = d === "right" || d === "left", L = hv ? b.w : b.h, hl = Math.min(L * 0.4, th * 4.5), sgn = d === "right" || d === "down" ? 1 : -1;
    const x0 = hv ? (sgn > 0 ? b.x : b.x + b.w) : cx(b), y0 = hv ? cy(b) : (sgn > 0 ? b.y : b.y + b.h), len = L * k, x1 = hv ? x0 + sgn * len : x0, y1 = hv ? y0 : y0 + sgn * len;
    line(g, c, th, x0, y0, hv ? x1 - sgn * Math.min(len, hl * 0.6) : x1, hv ? y1 : y1 - sgn * Math.min(len, hl * 0.6));
    if (len > hl) { g.fillStyle = c; g.beginPath(); if (hv) { g.moveTo(x1, y1); g.lineTo(x1 - sgn * hl, y1 - hl * 0.6); g.lineTo(x1 - sgn * hl, y1 + hl * 0.6); } else { g.moveTo(x1, y1); g.lineTo(x1 - hl * 0.6, y1 - sgn * hl); g.lineTo(x1 + hl * 0.6, y1 - sgn * hl); } g.closePath(); g.fill(); }
  });
  def("rule", "line", "a straight line across the box · dir h|v (h) · th (3) · col", (g, b, p, k, C) => {
    const th = num(p.th, 3), c = C.col(p.col || "ink");
    if (p.dir === "v") line(g, c, th, cx(b), b.y, cx(b), b.y + b.h * k); else line(g, c, th, b.x, cy(b), b.x + b.w * k, cy(b));
  });
  def("cross", "solid", "a plus sign (x: true turns it into a multiplication cross) · th (a quarter of the size) · col", (g, b, p, k, C) => {
    const s = Math.min(b.w, b.h) * k, th = num(p.th, s * 0.26); g.save(); g.translate(cx(b), cy(b)); if (p.x) g.rotate(Math.PI / 4); fillR(g, C.col(p.col || "accent"), -s / 2, -th / 2, s, th); fillR(g, C.col(p.col || "accent"), -th / 2, -s / 2, th, s); g.restore();
  });
  const tri = (g, pts, c) => { g.fillStyle = c; g.beginPath(); g.moveTo(...pts[0]); g.lineTo(...pts[1]); g.lineTo(...pts[2]); g.closePath(); g.fill(); };
  def("triangle", "solid", "a filled triangle pointing dir up|down|left|right (up) · col", (g, b, p, k, C) => {
    const d = p.dir || "up", c = C.col(p.col || "accent"), s = k, x = cx(b), y = cy(b), hw = (b.w / 2) * s, hh = (b.h / 2) * s;
    tri(g, d === "down" ? [[x - hw, y - hh], [x + hw, y - hh], [x, y + hh]] : d === "left" ? [[x + hw, y - hh], [x + hw, y + hh], [x - hw, y]] : d === "right" ? [[x - hw, y - hh], [x - hw, y + hh], [x + hw, y]] : [[x - hw, y + hh], [x + hw, y + hh], [x, y - hh]], c);
  });
  def("halfdisc", "solid", "a semicircle on the box edge, dir up|down|left|right = the way it bulges (up) · col", (g, b, p, k, C) => {
    const d = p.dir || "up", c = C.col(p.col || "accent"); g.fillStyle = c; g.beginPath();
    const R = d === "up" || d === "down" ? Math.min(b.w / 2, b.h) : Math.min(b.h / 2, b.w), r = R * k;
    if (d === "up") { g.moveTo(cx(b) - r, b.y + b.h); g.arc(cx(b), b.y + b.h, r, Math.PI, TAU); } else if (d === "down") { g.moveTo(cx(b) - r, b.y); g.arc(cx(b), b.y, r, 0, Math.PI); } else if (d === "left") { g.moveTo(b.x + b.w, cy(b) - r); g.arc(b.x + b.w, cy(b), r, Math.PI / 2, (3 * Math.PI) / 2); } else { g.moveTo(b.x, cy(b) - r); g.arc(b.x, cy(b), r, -Math.PI / 2, Math.PI / 2); }
    g.closePath(); g.fill();
  });
  def("quarter", "solid", "a quarter disc in a corner: corner tl|tr|bl|br (bl) · col", (g, b, p, k, C) => {
    const c = p.corner || "bl", r = Math.min(b.w, b.h) * k, x = c[1] === "l" ? b.x : b.x + b.w, y = c[0] === "t" ? b.y : b.y + b.h, a0 = { bl: -Math.PI / 2, br: Math.PI, tl: 0, tr: Math.PI / 2 }[c] ?? -Math.PI / 2;
    g.fillStyle = C.col(p.col || "accent"); g.beginPath(); g.moveTo(x, y); g.arc(x, y, r, a0, a0 + Math.PI / 2); g.closePath(); g.fill();
  });
  def("stripes", "pattern", "diagonal stripes clipped to the box · gap (22) · th (6) · col", (g, b, p, k, C) => {
    const gap = Math.max(8, num(p.gap, 22)), th = num(p.th, 6); g.save(); g.beginPath(); g.rect(b.x, b.y, b.w * k, b.h); g.clip(); g.strokeStyle = C.col(p.col || "ink"); g.lineWidth = th;
    for (let o = -b.h; o < b.w; o += gap) { g.beginPath(); g.moveTo(b.x + o, b.y + b.h); g.lineTo(b.x + o + b.h, b.y); g.stroke(); } g.restore();
  });
  def("stack", "chart", "values [..] shown as one 100% bar split into segments · cols [colour names] · gap", (g, b, p, k, C) => {
    const v = (Array.isArray(p.values) && p.values.length ? p.values : [60, 25, 15]).map((n) => Math.max(0, num(n, 0))), tot = v.reduce((a, c) => a + c, 0) || 1, cs = cyc(p, C, ["accent", "ink", "mute", "faint"]), gp = num(p.gap, 4);
    let x = b.x; v.forEach((n, i) => { const w = (b.w * n) / tot; fillR(g, cs[i % cs.length], x, b.y, Math.max(0, Math.min(w - gp, b.x + b.w * k - x)), b.h); x += w; });
  });
  def("ticks", "scale", "a ruler: count ticks (21), every 5th is long · col", (g, b, p, k, C) => {
    const n = Math.max(2, Math.round(num(p.count, 21))), c = C.col(p.col || "ink"), sh = Math.round(n * k);
    for (let i = 0; i < sh; i++) { const x = b.x + (b.w * i) / (n - 1), major = i % 5 === 0; line(g, c, major ? 4 : 2.5, x, b.y + b.h, x, b.y + b.h - b.h * (major ? 1 : 0.5)); }
    line(g, c, 3, b.x, b.y + b.h, b.x + b.w * k, b.y + b.h);
  });
  def("gauge", "round", "a half-ring dial: value 0-1 · th · col (the needle is the ink colour)", (g, b, p, k, C) => {
    const R = Math.min(b.w / 2, b.h), th = num(p.th, R * 0.22), r = R - th / 2, x = cx(b), y = b.y + b.h;
    g.lineWidth = th; g.lineCap = "butt"; g.strokeStyle = C.col("faint"); g.beginPath(); g.arc(x, y, r, Math.PI, TAU); g.stroke();
    const a = Math.PI * seg(p.value) * k; g.strokeStyle = C.col(p.col || "accent"); g.beginPath(); g.arc(x, y, r, Math.PI, Math.PI + a); g.stroke();
    line(g, C.col("ink"), 6, x, y, x + Math.cos(Math.PI + a) * (R - th * 1.2), y + Math.sin(Math.PI + a) * (R - th * 1.2), "round"); g.fillStyle = C.col("ink"); g.beginPath(); g.arc(x, y, 12, 0, TAU); g.fill();
  });
  def("steps", "chart", "a staircase of columns: values [..] (1 2 3 4 5) · hi = index drawn in the accent (last) · col", (g, b, p, k, C) => {
    const v = (Array.isArray(p.values) && p.values.length ? p.values : [1, 2, 3, 4, 5]).map((n) => Math.max(0, num(n, 0))), mx = Math.max(...v, 1e-9), hi = num(p.hi, v.length - 1), gp = 10, w = (b.w - gp * (v.length - 1)) / v.length;
    v.forEach((n, i) => { const kk = clamp(k * v.length - i * 0.6, 0, 1), h = (b.h * n * kk) / mx; fillR(g, i === hi ? C.col(p.col || "accent") : C.col("ink"), b.x + i * (w + gp), b.y + b.h - h, w, h); });
  });
  def("target", "round", "concentric rings: count (4) · the centre disc is the accent · col", (g, b, p, k, C) => {
    const n = Math.max(1, Math.round(num(p.count, 4))), R = (Math.min(b.w, b.h) / 2) * k, th = Math.max(3, R / (n * 2.6));
    for (let i = 0; i < n; i++) { const r = R * (1 - i / (n + 0.2)) - th / 2; if (r > 1) { g.strokeStyle = C.col("ink"); g.lineWidth = th * 0.7; g.beginPath(); g.arc(cx(b), cy(b), r, 0, TAU); g.stroke(); } }
    g.fillStyle = C.col(p.col || "accent"); g.beginPath(); g.arc(cx(b), cy(b), Math.max(0, (R / (n + 0.2)) * 0.8), 0, TAU); g.fill();
  });
  def("pie", "chart", "values [..] as wedges from 12 o'clock · cols [colour names]", (g, b, p, k, C) => {
    const v = (Array.isArray(p.values) && p.values.length ? p.values : [60, 25, 15]).map((n) => Math.max(0, num(n, 0))), tot = v.reduce((a, c) => a + c, 0) || 1, cs = cyc(p, C, ["accent", "ink", "mute", "faint"]), r = Math.min(b.w, b.h) / 2;
    let a = -Math.PI / 2; const end = a + TAU * k;
    v.forEach((n, i) => { const w = (TAU * n) / tot, a1 = Math.min(a + w, end); if (a1 > a) { g.fillStyle = cs[i % cs.length]; g.beginPath(); g.moveTo(cx(b), cy(b)); g.arc(cx(b), cy(b), r, a, a1); g.closePath(); g.fill(); g.strokeStyle = C.col("bg"); g.lineWidth = 4; g.stroke(); } a += w; });
  });
  def("spark", "chart", "a line chart: values [..] · th (7) · the last point is a disc · col", (g, b, p, k, C) => {
    const v = (Array.isArray(p.values) && p.values.length > 1 ? p.values : [3, 5, 4, 8, 7, 12]).map((n) => num(n, 0)), mn = Math.min(...v), mx = Math.max(...v), rg = mx - mn || 1, pts = v.map((n, i) => [b.x + (b.w * i) / (v.length - 1), b.y + b.h - ((n - mn) / rg) * b.h]);
    const total = pts.length - 1, upto = total * k; g.strokeStyle = C.col(p.col || "accent"); g.lineWidth = num(p.th, 7); g.lineJoin = "round"; g.lineCap = "round"; g.beginPath(); g.moveTo(...pts[0]);
    let last = pts[0]; for (let i = 1; i <= total; i++) { const f = clamp(upto - (i - 1)); if (f <= 0) break; last = [lerp(pts[i - 1][0], pts[i][0], f), lerp(pts[i - 1][1], pts[i][1], f)]; g.lineTo(...last); } g.stroke();
    g.fillStyle = C.col(p.col || "accent"); g.beginPath(); g.arc(last[0], last[1], 13 * Math.min(1, k * 3), 0, TAU); g.fill();
  });
  def("numblock", "solid", "a filled block with a number or short word inside: text · size (auto) · col (block) · the text uses the 'on' colour", (g, b, p, k, C) => {
    fillR(g, C.col(p.col || "accent"), b.x, b.y, b.w * k, b.h);
    if (k > 0.55 && p.text != null) { const s0 = num(p.size, Math.min(b.h * 0.62, b.w * 0.8)), s = Math.min(s0, s0 * ((b.w - 24) / Math.max(1, K.measure(String(p.text), s0, 800, "disp")))); g.save(); g.beginPath(); g.rect(b.x, b.y, b.w * k, b.h); g.clip(); text(g, String(p.text), b.x + b.w / 2, b.y + b.h / 2 + s * 0.36, s, 800, "disp", C.col("on"), "center"); g.restore(); }
  });
  def("bracket", "line", "a dimension line with end ticks and an optional label: dir h|v (h) · label · col", (g, b, p, k, C) => {
    const c = C.col(p.col || "ink"), v = p.dir === "v";
    if (v) { const x = cx(b), y1 = b.y + b.h * k; line(g, c, 4, x, b.y, x, y1); line(g, c, 4, x - 18, b.y, x + 18, b.y); if (k > 0.98) line(g, c, 4, x - 18, b.y + b.h, x + 18, b.y + b.h); }
    else { const y = cy(b), x1 = b.x + b.w * k; line(g, c, 4, b.x, y, x1, y); line(g, c, 4, b.x, y - 18, b.x, y + 18); if (k > 0.98) line(g, c, 4, b.x + b.w, y - 18, b.x + b.w, y + 18); }
    if (p.label != null && k > 0.6) { if (v) text(g, String(p.label), cx(b) + 30, cy(b) + 14, num(p.size, 40), 700, "text", c, "left"); else text(g, String(p.label), cx(b), cy(b) - 28, num(p.size, 40), 700, "text", c, "center"); }
  });
  def("checker", "pattern", "a checkerboard: cols (8) · rows (6) · col", (g, b, p, k, C) => {
    const cols = Math.max(1, Math.round(num(p.cols, 8))), rows = Math.max(1, Math.round(num(p.rows, 6))), n = cols * rows, s = Math.min(b.w / cols, b.h / rows);
    for (let i = 0; i < Math.ceil(n * k); i++) { const c = i % cols, r = Math.floor(i / cols); if ((c + r) % 2 === 0) fillR(g, C.col(p.col || "ink"), b.x + c * s, b.y + r * s, s, s); }
  });
  def("orbit", "round", "a thin circle with a disc travelling on it: value 0-1 (the angle) · col", (g, b, p, k, C) => {
    const r = Math.min(b.w, b.h) / 2 - 14, a = -Math.PI / 2 + TAU * seg(p.value, 0.25) * k; g.strokeStyle = C.col("ink"); g.lineWidth = 4; g.beginPath(); g.arc(cx(b), cy(b), r, 0, TAU * k); g.stroke();
    g.fillStyle = C.col(p.col || "accent"); g.beginPath(); g.arc(cx(b) + Math.cos(a) * r, cy(b) + Math.sin(a) * r, 16, 0, TAU); g.fill();
  });
  def("lines", "pattern", "parallel lines: count (12) · dir h|v (h) · th (4) · col", (g, b, p, k, C) => {
    const n = Math.max(2, Math.round(num(p.count, 12))), th = num(p.th, 4), c = C.col(p.col || "ink");
    for (let i = 0; i < Math.ceil(n * k); i++) { if (p.dir === "v") { const x = b.x + ((b.w - th) * i) / (n - 1); fillR(g, c, x, b.y, th, b.h); } else { const y = b.y + ((b.h - th) * i) / (n - 1); fillR(g, c, b.x, y, b.w, th); } }
  });
  def("node", "label", "a flow box with a label inside: text · fill: true makes it solid · th (4) · col · size (auto)", (g, b, p, k, C) => {
    const th = num(p.th, 4), c = C.col(p.col || "ink"), per = 2 * (b.w + b.h);
    if (p.fill) fillR(g, c, b.x, b.y, b.w * k, b.h); else { g.save(); g.strokeStyle = c; g.lineWidth = th; g.setLineDash([per * k, per]); g.strokeRect(b.x + th / 2, b.y + th / 2, b.w - th, b.h - th); g.restore(); }
    if (k > 0.6 && p.text != null) { const lines = String(p.text).split("\n"), s0 = num(p.size, Math.min(b.h * 0.34, 54)), wid = Math.max(...lines.map((l) => K.measure(l, s0, 700, "text")), 1), s = Math.min(s0, s0 * ((b.w - 28) / wid)), lh = s * 1.2, y0 = cy(b) - ((lines.length - 1) * lh) / 2 + s * 0.35; lines.forEach((l, i) => text(g, l, cx(b), y0 + i * lh, s, 700, "text", p.fill ? C.col("on") : C.col("ink"), "center")); }
  });
  def("qmark", "solid", "a big geometric quotation mark (two squares with tails) · col", (g, b, p, k, C) => {
    const q = Math.min(b.w / 2.7, b.h / 1.9) * k; g.fillStyle = C.col(p.col || "accent");
    for (let i = 0; i < 2; i++) { const x = b.x + i * q * 1.45, y = b.y; g.fillRect(x, y, q, q); g.beginPath(); g.moveTo(x, y + q); g.lineTo(x + q * 0.55, y + q); g.lineTo(x, y + q * 1.85); g.closePath(); g.fill(); }
  });
  def("wave", "line", "a sine wave: cycles (3) · th (6) · col", (g, b, p, k, C) => {
    const n = num(p.cycles, 3), th = num(p.th, 6); g.strokeStyle = C.col(p.col || "ink"); g.lineWidth = th; g.lineCap = "round"; g.lineJoin = "round"; g.beginPath();
    const N = 90, M = Math.max(1, Math.round(N * k)); for (let i = 0; i <= M; i++) { const t = i / N, x = b.x + b.w * t, y = cy(b) + Math.sin(t * TAU * n) * (b.h / 2 - th); if (i === 0) g.moveTo(x, y); else g.lineTo(x, y); } g.stroke();
  });
  def("mesh", "pattern", "a fine grid of lines: cols (6) · rows (4) · col (faint)", (g, b, p, k, C) => {
    const cols = Math.max(1, Math.round(num(p.cols, 6))), rows = Math.max(1, Math.round(num(p.rows, 4))), c = C.col(p.col || "mute"); g.save(); g.beginPath(); g.rect(b.x, b.y, b.w * k, b.h + 2); g.clip();
    for (let i = 0; i <= cols; i++) line(g, c, 2, b.x + (b.w * i) / cols, b.y, b.x + (b.w * i) / cols, b.y + b.h); for (let j = 0; j <= rows; j++) line(g, c, 2, b.x, b.y + (b.h * j) / rows, b.x + b.w, b.y + (b.h * j) / rows); g.restore();
  });
  def("text", "text", "a line of text in a box: text · size (60) · weight 500-800 (700) · align left|center|right · col · display: true uses the tight display face", null);   // drawn by sw-kit (it wraps and fits)

  Object.assign(K, { SHAPES: S, text });
})((typeof window !== "undefined" ? (window.SWK = window.SWK || {}) : {}));
// genhaha:f20b33ea5eae
