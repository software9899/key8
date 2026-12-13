// sm-pieces.js — the cut-out piece library: every preset is { size, group, desc, params: { name: default }, draw(ctx, o, E) }.
// draw() paints in LOCAL coordinates centred on the piece (the kit has already moved/rotated/scaled it and added the hand jitter).
// E = { I pose index, lt local time, seed (stable per piece), lift (shadow distance), side "front"|"back", ink (set ink colour), nudge(ctx, k, J, R) }.
// Colours accept hex or a palette name (SMK.PAL: cream red tomato orange gold yellow lemon green mint teal sky blue navy purple lilac pink rose peach brown kraft grey black ink).
(function (K) {
  const { TAU, clamp, lerp, easeOut, backOut, h01, rng, col, shade, font, textW, text, fitText, wrap, jag, rectPts, ellPts, path, paper, flat, splitPin } = K;
  const P = {};
  const def = (name, group, size, desc, params, draw, extra = {}) => { P[name] = { group, size, desc, params, draw, ...extra }; };
  const pp = (ctx, pts, fill, E, opt = {}) => paper(ctx, pts, fill, { lift: E.lift, ...opt });
  const J = (pts, E, k = 0, amp = 2.4, step = 22) => jag(pts, E.seed + k * 101, amp, step);
  const ink = "#2a1f18";
  const fam = (o) => (o.font === "sans" ? "sans" : "hand");
  const label = (ctx, o, E, y = 0, max = 0) => { if (o.text == null || o.text === "") return; const s = String(E.side === "back" && o.back != null ? o.back : o.text); const size = o.size || 46; if (max) fitText(ctx, s, 0, y, size, max, col(o.fg, ink), 700, fam(o)); else text(ctx, s, 0, y, size, col(o.fg, ink), 700, fam(o)); };
  const numFmt = (n, o) => { const dp = o.dp ?? 0, v = Number(n) || 0; const s = v.toFixed(dp); if (o.sep === false) return s; const [a, b] = s.split("."); return a.replace(/\B(?=(\d{3})+(?!\d))/g, ",") + (b ? "." + b : ""); };
  const withN = (s, o) => (o.n != null ? String(s ?? "{n}").replace("{n}", numFmt(o.n, o)) : s);

  // ================= shapes =================
  def("rect", "shape", 300, "paper rectangle, optional centred text", { w: 300, h: 200, col: "cream", text: "", size: 46, fg: null, font: "hand" }, (ctx, o, E) => { pp(ctx, J(rectPts(o.w, o.h), E, 0, 2.4, 24), col(o.col, "#fbf3df"), E); label(ctx, o, E, 0, o.w - 30); });
  def("circle", "shape", 240, "paper disc, optional text", { r: 120, col: "gold", text: "", size: 46, fg: null, font: "hand" }, (ctx, o, E) => { pp(ctx, J(ellPts(o.r, o.r, Math.max(28, Math.round(o.r / 4))), E, 0, 1.8, 18), col(o.col, "#f3c35a"), E); label(ctx, o, E, 0, o.r * 1.7); });
  def("triangle", "shape", 260, "paper triangle (point up)", { w: 260, h: 230, col: "tomato", text: "", size: 40, fg: null, font: "hand" }, (ctx, o, E) => { pp(ctx, J([[0, -o.h / 2], [o.w / 2, o.h / 2], [-o.w / 2, o.h / 2]], E), col(o.col, "#ef7a5a"), E); label(ctx, o, E, o.h * 0.18, o.w * 0.5); });
  def("star", "shape", 220, "paper star", { r: 110, points: 5, col: "yellow", text: "", size: 36, fg: null, font: "hand" }, (ctx, o, E) => { const n = Math.max(3, Math.round(o.points)), pts = []; for (let a = 0; a < n * 2; a++) { const ang = (a / (n * 2)) * TAU - Math.PI / 2, rr = a % 2 ? o.r * 0.47 : o.r; pts.push([Math.cos(ang) * rr, Math.sin(ang) * rr]); } pp(ctx, J(pts, E, 0, 1.6, 20), col(o.col, "#f7d55c"), E); label(ctx, o, E, 4, o.r); });
  def("heart", "shape", 220, "paper heart", { r: 110, col: "red", text: "", size: 36, fg: "#fff8ee", font: "hand" }, (ctx, o, E) => { const k = o.r / 17, pts = []; for (let i = 0; i < 48; i++) { const t = (i / 48) * TAU; pts.push([16 * Math.pow(Math.sin(t), 3) * k, -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) * k]); } pp(ctx, J(pts, E, 0, 1.5, 18), col(o.col, "#e0574a"), E); label(ctx, { ...o, fg: o.fg ?? "#fff8ee" }, E, -o.r * 0.1, o.r * 1.3); });
  def("blob", "shape", 260, "organic torn-paper blob", { r: 130, col: "mint", text: "", size: 40, fg: null, font: "hand" }, (ctx, o, E) => { const R = rng(E.seed), ph = R() * TAU, ph2 = R() * TAU, pts = []; for (let i = 0; i < 40; i++) { const a = (i / 40) * TAU, rr = o.r * (1 + 0.14 * Math.sin(3 * a + ph) + 0.08 * Math.sin(5 * a + ph2)); pts.push([Math.cos(a) * rr, Math.sin(a) * rr]); } pp(ctx, J(pts, E, 0, 3.5, 16), col(o.col, "#cfe8c8"), E); label(ctx, o, E, 0, o.r * 1.6); });
  def("tape", "shape", 150, "a strip of masking tape (pin things down, decorate corners)", { w: 150, h: 44, col: "rgba(240,228,196,0.82)" }, (ctx, o, E) => { const R = rng(E.seed), pts = [[-o.w / 2, -o.h / 2]]; for (let i = 1; i < 6; i++) pts.push([o.w / 2 + (R() - 0.5) * 8, -o.h / 2 + (o.h * i) / 6]); pts.push([o.w / 2, o.h / 2]); for (let i = 5; i > 0; i--) pts.push([-o.w / 2 + (R() - 0.5) * 8, -o.h / 2 + (o.h * i) / 6]); pp(ctx, pts, col(o.col), E, { edge: 0, tex: 0.25, shadowA: 0.15, blur: 4 }); });

  // ================= arrows & lines =================
  def("arrow", "line", 300, "paper arrow pointing right (rot turns it; bend curves it); k 0…1 = how much is drawn", { len: 300, w: 64, col: "red", bend: 0, k: 1 }, (ctx, o, E) => {
    const L = o.len, hw = o.w * 0.26, hl = o.w * 0.95, hwh = o.w * 0.62, k = clamp(o.k ?? 1); if (k <= 0.02) return;
    const N = 16, pt = (t) => { const x = -L / 2 + L * t, y = -o.bend * 4 * t * (1 - t); return [x, y]; };
    const tip = Math.max(hl / L + 0.02, k), sEnd = tip - hl / L, left = [], right = [];
    for (let i = 0; i <= N; i++) { const t = (sEnd * i) / N, [x, y] = pt(t), [x2, y2] = pt(Math.min(1, t + 0.01)), a = Math.atan2(y2 - y, x2 - x); left.push([x + Math.sin(a) * hw, y - Math.cos(a) * hw]); right.push([x - Math.sin(a) * hw, y + Math.cos(a) * hw]); }
    const [bx, by] = pt(sEnd), [tx, ty] = pt(tip), a = Math.atan2(ty - by, tx - bx);
    const head = [[bx + Math.sin(a) * hwh, by - Math.cos(a) * hwh], [tx, ty], [bx - Math.sin(a) * hwh, by + Math.cos(a) * hwh]];
    pp(ctx, J([...left, head[0], head[1], head[2], ...right.reverse()], E, 0, 1.4, 20), col(o.col, "#e0574a"), E);
  });
  def("trail", "line", 300, "dashed marker route through pts (local coords around x, y); k 0…1 = drawn part", { pts: [[-200, 0], [0, -80], [200, 0]], col: "ink", w: 7, dash: 22, k: 1 }, (ctx, o, E) => {
    const pts = Array.isArray(o.pts) && o.pts.length > 1 ? o.pts : [[-200, 0], [200, 0]], segs = []; let tot = 0;
    for (let i = 1; i < pts.length; i++) { const d = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); segs.push(d); tot += d; }
    let left = tot * clamp(o.k ?? 1); if (left <= 1) return;
    ctx.save(); ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length && left > 0; i++) { const d = segs[i - 1], f = Math.min(1, left / d); ctx.lineTo(lerp(pts[i - 1][0], pts[i][0], f), lerp(pts[i - 1][1], pts[i][1], f)); left -= d; }
    ctx.setLineDash([o.dash, o.dash * 0.7]); ctx.lineCap = "round"; ctx.lineJoin = "round"; ctx.lineWidth = o.w; ctx.strokeStyle = col(o.col, ink); ctx.globalAlpha *= 0.85; ctx.stroke(); ctx.restore();
  });

  // ================= labels & cards =================
  def("tag", "label", 300, "cut-paper tag with a Thai label and optional small English line; back + flipAt turns it over", { text: "ป้าย", en: "", col: "cream", fg: null, size: 54, font: "hand", back: null, backCol: null }, (ctx, o, E) => {
    const back = E.side === "back", s = String(back && o.back != null ? o.back : o.text ?? ""), en = back ? "" : o.en || "", size = o.size;
    const tw = textW(ctx, s, size, 700, fam(o)), ew = en ? textW(ctx, en, size * 0.42, 600, "sans") : 0, w = Math.min(980, Math.max(tw, ew) + size * 1.0), h = size * (en ? 1.95 : 1.45);
    pp(ctx, J([[-w / 2, -h / 2], [w / 2, -h / 2 - 3], [w / 2 + 3, h / 2], [-w / 2 - 2, h / 2 + 2]], E, 0, 2.4, 26), col(back && o.backCol ? o.backCol : o.col, "#fbf3df"), E);
    fitText(ctx, s, 0, en ? -size * 0.25 : size * 0.04, size, w - size * 0.6, col(o.fg, ink), 700, fam(o));
    if (en) fitText(ctx, en, 0, size * 0.56, size * 0.42, w - size * 0.5, o.fg ? col(o.fg) : "#6a5a4c", 600, "sans");
  }, { text: true });
  def("card", "label", 360, "big number card (text; {n} is replaced by n, which can count); header band; back + flipAt flips it", { text: "42", sub: "", n: null, dp: 0, sep: true, w: 340, h: 420, col: "cream", band: "gold", fg: null, size: 0, font: "hand", back: null, backSub: null, backCol: null }, (ctx, o, E) => {
    const back = E.side === "back", w = o.w, h = o.h;
    pp(ctx, J(rectPts(w, h), E, 0, 2.6, 30), col(back && o.backCol ? o.backCol : o.col, "#fbf3df"), E);
    ctx.save(); path(ctx, J(rectPts(w, h), E, 0, 2.6, 30)); ctx.clip(); ctx.fillStyle = col(o.band, "#f3c35a"); ctx.fillRect(-w, -h / 2, w * 2, h * 0.16); ctx.restore();
    const main = String(back && o.back != null ? o.back : withN(o.text, o)), sub = back ? (o.backSub ?? "") : o.sub || "", size = o.size || h * 0.3;
    fitText(ctx, main, 0, sub ? -h * 0.02 : h * 0.06, size, w - 40, col(o.fg, ink), 700, fam(o));
    if (sub) fitText(ctx, sub, 0, h * 0.3, Math.min(size * 0.36, 44), w - 40, "#5a4a3c", 600, fam(o));
  }, { text: true });
  def("note", "label", 330, "square sticky note with taped top, wrapped text", { text: "โน้ต", w: 330, col: "yellow", fg: null, size: 44, font: "hand", back: null, backCol: null }, (ctx, o, E) => {
    const w = o.w, back = E.side === "back";
    pp(ctx, J([[-w / 2, -w / 2], [w / 2, -w / 2], [w / 2 + 2, w / 2 - 8], [w / 2 - 14, w / 2 + 2], [-w / 2, w / 2]], E, 0, 1.4, 30), col(back && o.backCol ? o.backCol : o.col, "#f7d55c"), E, { tex: 0.1 });
    const s = String(back && o.back != null ? o.back : o.text ?? ""), lines = wrap(ctx, s, o.size, w - 50, 700, fam(o)), lh = o.size * 1.25;
    lines.slice(0, 5).forEach((l, i) => fitText(ctx, l, 0, (i - (Math.min(5, lines.length) - 1) / 2) * lh + 6, o.size, w - 40, col(o.fg, ink), 700, fam(o)));
    ctx.save(); ctx.rotate(-0.06); paper(ctx, rectPts(w * 0.42, 40).map(([x, y]) => [x, y - w / 2]), "rgba(240,228,196,0.85)", { lift: 0.3, edge: 0, tex: 0.25, shadowA: 0.12, blur: 3 }); ctx.restore();
  }, { text: true });
  def("ink", "label", 300, "text written straight on the set (chalk on the chalk set, marker elsewhere) — no paper", { text: "ข้อความ", size: 64, col: null, font: "hand", align: "center" }, (ctx, o, E) => {
    const c = col(o.col, E.ink || ink); font(ctx, o.size, 700, fam(o)); ctx.textAlign = o.align === "left" ? "left" : "center"; ctx.textBaseline = "middle";
    if (E.ink) { ctx.globalAlpha *= 0.92; ctx.shadowColor = "rgba(255,255,255,.25)"; ctx.shadowBlur = 3; }
    ctx.fillStyle = c; ctx.fillText(String(o.text ?? ""), 0, 0);
  }, { text: true, still: true });
  def("check", "label", 160, "paper tick mark", { size: 140, col: "green" }, (ctx, o, E) => { const z = o.size / 140; ctx.save(); ctx.scale(z, z); ctx.save(); ctx.translate(-30, 28); ctx.rotate(0.8); pp(ctx, J(rectPts(80, 30), E, 0, 1.4, 16), col(o.col, "#6fae6a"), E); ctx.restore(); ctx.save(); ctx.translate(22, -10); ctx.rotate(-0.95); pp(ctx, J(rectPts(150, 30), E, 1, 1.4, 16), col(o.col, "#6fae6a"), E); ctx.restore(); ctx.restore(); });
  def("cross", "label", 160, "paper X mark", { size: 140, col: "red" }, (ctx, o, E) => { const z = o.size / 140; ctx.save(); ctx.scale(z, z); [0.78, -0.78].forEach((a, i) => { ctx.save(); ctx.rotate(a); pp(ctx, J(rectPts(170, 32), E, i, 1.4, 16), col(o.col, "#e0574a"), E); ctx.restore(); }); ctx.restore(); });

  // ================= charts =================
  def("bars", "chart", 760, "paper bar chart: rows [{ label, value, col, text }]; bars slide out of a slot as grow goes 0→1 (in: \"draw\" does it)", { rows: [{ label: "A", value: 3 }, { label: "B", value: 5 }], max: 0, dir: "v", w: 760, h: 560, grow: 1, size: 38, font: "hand", fg: null }, (ctx, o, E) => {
    const rows = Array.isArray(o.rows) ? o.rows : [], n = Math.max(1, rows.length), max = o.max || Math.max(1e-9, ...rows.map((r) => +r.value || 0)) * 1.08, g = clamp(o.grow ?? 1), stg = n > 1 ? 0.35 / (n - 1) : 0;
    const fg = col(o.fg, E.ink || ink), C = ["#e0574a", "#4a8fd6", "#f3c35a", "#6fae6a", "#9a7cc2", "#f29e4c"];
    const kOf = (i) => easeOut(clamp((g - i * stg) / (1 - 0.35 * (n > 1 ? 1 : 0) || 1)));
    if (o.dir === "h") {
      const x0 = -o.w / 2, rowH = o.h / n, bh = Math.min(86, rowH * 0.42), bw = o.w;
      pp(ctx, J([[x0 - 14, -o.h / 2], [x0 + 6, -o.h / 2], [x0 + 6, o.h / 2], [x0 - 14, o.h / 2]], E, 9, 1.2, 30), "#5a4636", E, { lift: 0.4 });
      rows.forEach((r, i) => {
        const yc = -o.h / 2 + rowH * (i + 0.62), len = Math.max(8, (bw * (+r.value || 0)) / max), k = kOf(i);
        text(ctx, String(r.label ?? ""), x0 + 20, yc - bh / 2 - o.size * 0.62, o.size, fg, 700, fam(o), "left");
        if (k > 0.01) { ctx.save(); ctx.beginPath(); ctx.rect(x0 + 6, yc - bh, bw + 60, bh * 2); ctx.clip(); ctx.translate(-(1 - k) * len, 0); pp(ctx, J([[x0, yc - bh / 2], [x0 + len, yc - bh / 2], [x0 + len, yc + bh / 2], [x0, yc + bh / 2]], E, 20 + i, 1.8, 26), col(r.col, C[i % C.length]), E, { lift: 0.7 }); ctx.restore(); }
        if (k > 0.85 && r.text != null) { const inside = x0 + len + 18 + textW(ctx, String(r.text), o.size * 0.95, 700, fam(o)) > o.w / 2 + 40; text(ctx, String(r.text), inside ? x0 + len - 18 : x0 + len + 18, yc + 2, o.size * 0.95, inside ? ink : fg, 700, fam(o), inside ? "right" : "left"); }
      });
    } else {
      const base = o.h / 2 - o.size * 1.3, top = -o.h / 2 + o.size * 1.4, slot = o.w / n, bw = Math.min(170, slot * 0.6), hmax = base - top;
      rows.forEach((r, i) => {
        const xc = -o.w / 2 + slot * (i + 0.5), bh = Math.max(8, (hmax * (+r.value || 0)) / max), k = kOf(i);
        if (k > 0.01) { ctx.save(); ctx.beginPath(); ctx.rect(xc - bw, top - 200, bw * 2, base - top + 200); ctx.clip(); ctx.translate(0, (1 - k) * bh); pp(ctx, J([[xc - bw / 2, base - bh], [xc + bw / 2, base - bh], [xc + bw / 2, base], [xc - bw / 2, base]], E, 20 + i, 1.8, 26), col(r.col, C[i % C.length]), E, { lift: 0.7 }); ctx.restore(); }
        if (k > 0.85 && r.text != null) fitText(ctx, String(r.text), xc, base - bh - o.size * 0.75, o.size, slot - 10, fg, 700, fam(o));
        fitText(ctx, String(r.label ?? ""), xc, base + o.size * 1.25, o.size * 0.9, slot - 10, fg, 700, fam(o));
      });
      pp(ctx, J([[-o.w / 2 - 20, base - 4], [o.w / 2 + 20, base - 4], [o.w / 2 + 20, base + 14], [-o.w / 2 - 20, base + 14]], E, 9, 1.2, 30), "#5a4636", E, { lift: 0.4 });
    }
  }, { text: true });

  // ================= people & animals =================
  const POSES = { stand: [12, 12], wave: [12, 150], point: [12, 92], cheer: [150, 150], shrug: [62, 62], think: [12, 145], hold: [55, 55] };
  def("person", "people", 440, "paper-doll person with split-pin joints; pose stand|wave|point|cheer|shrug|think|hold (or armL/armR degrees, 0 = down); face 1 right / -1 left", { col: "blue", skin: "#f2c9a0", hair: "#3a2a1a", pants: "navy", pose: "stand", face: 1, armL: null, armR: null, smile: true }, (ctx, o, E) => {
    const pz = POSES[o.pose] || POSES.stand; let aL = o.armL ?? pz[0], aR = o.armR ?? pz[1];
    if (o.pose === "wave" && o.armR == null) aR += Math.sin(E.I * 1.3) * 18;
    if (o.face < 0) ctx.scale(-1, 1);
    const skin = col(o.skin, "#f2c9a0"), shirt = col(o.col, "#4a8fd6"), pants = col(o.pants, "#2f4a7a");
    [[-26, 1], [26, 2]].forEach(([x, k]) => pp(ctx, J([[x - 19, 50], [x + 19, 50], [x + 17, 196], [x - 17, 196]], E, k, 1.4, 20), pants, E));
    [[-24, 3], [28, 4]].forEach(([x, k]) => pp(ctx, J(ellPts(26, 13, 18, x + 6, 200), E, k, 1, 14), "#3a2a22", E, { edge: 2 }));
    const arm = (sx, ang, k, flip) => { ctx.save(); ctx.translate(sx, -86); ctx.rotate(((flip ? -1 : 1) * ang * Math.PI) / 180); pp(ctx, J([[-15, -6], [15, -6], [13, 118], [-13, 118]], E, k, 1.2, 18), shirt, E); pp(ctx, J(ellPts(17, 17, 16, 0, 128), E, k + 9, 1, 12), skin, E, { edge: 2 }); splitPin(ctx, 0, 4, 6); ctx.restore(); };
    arm(-60, aL, 5, false);
    pp(ctx, J([[-56, -104], [56, -104], [66, 62], [-66, 62]], E, 6, 1.8, 22), shirt, E);
    flat(ctx, J([[-14, -104], [14, -104], [0, -78]], E, 7, 1, 12), shade(shirt, 0.35), 0);
    splitPin(ctx, -26, 50, 6); splitPin(ctx, 26, 50, 6);
    pp(ctx, J(ellPts(14, 16, 12, 0, -112), E, 8, 1, 12), skin, E, { edge: 2 });
    pp(ctx, J(ellPts(52, 54, 34, 0, -164), E, 10, 1.4, 16), skin, E);
    const hair = []; for (let i = 0; i <= 14; i++) { const a = Math.PI + (Math.PI * i) / 14; hair.push([Math.cos(a) * 57, -166 + Math.sin(a) * 58]); }
    flat(ctx, J([...hair, [54, -156], [30, -180], [6, -172], [-20, -184], [-50, -158]], E, 11, 1.6, 14), col(o.hair, "#3a2a1a"), 0);
    ctx.fillStyle = ink; [[-17, -160], [21, -160]].forEach(([x, y]) => { ctx.beginPath(); ctx.arc(x + 6, y, 5.5, 0, TAU); ctx.fill(); });
    if (o.smile) { ctx.beginPath(); ctx.arc(8, -142, 15, 0.25, Math.PI - 0.25); ctx.lineWidth = 4; ctx.strokeStyle = ink; ctx.lineCap = "round"; ctx.stroke(); }
    ctx.fillStyle = "rgba(230,120,110,.35)"; [[-26, -146], [40, -146]].forEach(([x, y]) => { ctx.beginPath(); ctx.ellipse(x, y, 9, 6, 0, 0, TAU); ctx.fill(); });
    arm(60, aR, 12, true);
  });
  def("cat", "animal", 300, "sitting paper cat (faces right; face -1 flips)", { col: "orange", face: 1 }, (ctx, o, E) => {
    if (o.face < 0) ctx.scale(-1, 1); const c = col(o.col, "#f29e4c"), d = shade(c, -0.25);
    const tail = []; for (let i = 0; i <= 12; i++) { const t = i / 12, a = -0.4 + t * 2.2 + Math.sin(E.I * 0.4) * 0.08 * t; tail.push([-70 - Math.cos(a) * 60 * t - t * 30, 90 - Math.sin(a) * 90 * t]); }
    const tw = tail.map(([x, y], i) => [x - 10, y]).concat(tail.slice().reverse().map(([x, y]) => [x + 10, y + 4])); pp(ctx, J(tw, E, 1, 1.2, 16), d, E);
    pp(ctx, J([[-80, 120], [-70, 10], [-30, -40], [40, -40], [70, 20], [80, 120]], E, 2, 2, 20), c, E);
    [[-36, 3], [36, 4]].forEach(([x, k]) => flat(ctx, J(rectPts(30, 60).map(([a, b]) => [a + x, b + 95]), E, k, 1, 14), shade(c, 0.2), 0));
    pp(ctx, J([[-70, -70], [-62, -150], [-26, -112], [26, -112], [62, -150], [70, -70], [55, -20], [-55, -20]], E, 5, 1.6, 18), c, E);
    ctx.fillStyle = "#2f6b3a"; [[-26, -78], [26, -78]].forEach(([x, y]) => { ctx.beginPath(); ctx.ellipse(x + 6, y, 9, 12, 0, 0, TAU); ctx.fill(); });
    ctx.fillStyle = "#e88a8a"; ctx.beginPath(); ctx.moveTo(0, -58); ctx.lineTo(-9, -66); ctx.lineTo(9, -66); ctx.fill();
    ctx.strokeStyle = ink; ctx.lineWidth = 2; [[-1, -50], [1, -50]].forEach(([s, y]) => { for (let j = -1; j <= 1; j++) { ctx.beginPath(); ctx.moveTo(s * 20, y + j * 6); ctx.lineTo(s * 70, y + j * 12); ctx.stroke(); } });
  });
  def("dog", "animal", 340, "standing paper dog (faces right; face -1 flips)", { col: "brown", face: 1 }, (ctx, o, E) => {
    if (o.face < 0) ctx.scale(-1, 1); const c = col(o.col, "#9a6a43"), d = shade(c, -0.25), wag = Math.sin(E.I * 1.9) * 0.35;
    ctx.save(); ctx.translate(-120, -30); ctx.rotate(-0.9 + wag); pp(ctx, J([[-8, 0], [8, 0], [5, -70], [-5, -70]], E, 1, 1, 14), c, E); ctx.restore();
    [[-95, 2], [-55, 3], [55, 4], [95, 5]].forEach(([x, k]) => pp(ctx, J([[x - 14, 0], [x + 14, 0], [x + 12, 110], [x - 12, 110]], E, k, 1.2, 16), k % 2 ? c : d, E));
    pp(ctx, J([[-135, -60], [110, -64], [130, 30], [-130, 34]], E, 6, 2, 22), c, E);
    pp(ctx, J([[90, -150], [170, -150], [205, -95], [200, -60], [120, -45], [90, -80]], E, 7, 1.6, 18), c, E);
    flat(ctx, J([[92, -150], [120, -150], [110, -60], [80, -80]], E, 8, 1, 14), d, 0);
    ctx.fillStyle = ink; ctx.beginPath(); ctx.arc(150, -115, 6, 0, TAU); ctx.fill(); ctx.beginPath(); ctx.ellipse(202, -90, 10, 8, 0, 0, TAU); ctx.fill();
  });
  def("bird", "animal", 220, "paper bird, wings flap every pose (flap 0 = still)", { col: "sky", face: 1, flap: 1 }, (ctx, o, E) => {
    if (o.face < 0) ctx.scale(-1, 1); const c = col(o.col, "#9fd0e6"), wa = (o.flap ? Math.sin(E.I * 2.1) : 0) * 0.7;
    pp(ctx, J([[-100, -10], [-150, -40], [-140, 10]], E, 1, 1, 14), shade(c, -0.2), E);
    pp(ctx, J(ellPts(90, 58, 30), E, 2, 1.4, 16), c, E);
    pp(ctx, J([[70, -12], [118, 0], [70, 14]], E, 3, 0.8, 12), "#f29e4c", E, { edge: 2 });
    ctx.fillStyle = ink; ctx.beginPath(); ctx.arc(50, -16, 6, 0, TAU); ctx.fill();
    ctx.save(); ctx.translate(-10, -20); ctx.rotate(-wa); pp(ctx, J([[-50, 0], [40, 0], [-20, -90]], E, 4, 1, 14), shade(c, 0.25), E, { lift: 1.4 }); ctx.restore();
  });
  def("fish", "animal", 260, "paper fish, tail swishes every pose", { col: "orange", face: 1 }, (ctx, o, E) => {
    if (o.face < 0) ctx.scale(-1, 1); const c = col(o.col, "#f29e4c"), sw = Math.sin(E.I * 1.6) * 0.3;
    ctx.save(); ctx.translate(-95, 0); ctx.rotate(sw); pp(ctx, J([[10, 0], [-60, -50], [-50, 0], [-60, 50]], E, 1, 1.2, 14), shade(c, -0.2), E); ctx.restore();
    pp(ctx, J(ellPts(110, 62, 32), E, 2, 1.4, 16), c, E);
    flat(ctx, J([[-10, -50], [30, -95], [50, -48]], E, 3, 1, 12), shade(c, -0.15), 0);
    ctx.strokeStyle = shade(c, -0.3); ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(30, 0, 50, -1, 1); ctx.stroke();
    ctx.fillStyle = "#fbf8f0"; ctx.beginPath(); ctx.arc(66, -14, 12, 0, TAU); ctx.fill(); ctx.fillStyle = ink; ctx.beginPath(); ctx.arc(69, -14, 6, 0, TAU); ctx.fill();
  });
  def("bee", "animal", 200, "honeybee: striped paper body, wings flutter every pose", { face: 1, flap: 1 }, (ctx, o, E) => {
    if (o.face < 0) ctx.scale(-1, 1); const wa = o.flap ? (E.I % 2 ? 0.45 : -0.15) : 0.2;
    pp(ctx, J([[-82, 0], [-112, -8], [-82, 10]], E, 1, 0.6, 10), "#3a2a22", E, { edge: 1.5 });
    const body = J(ellPts(84, 52, 32), E, 2, 1.2, 14); pp(ctx, body, "#f7c948", E);
    ctx.save(); path(ctx, body); ctx.clip(); ctx.fillStyle = "#2f2520"; [-44, -6, 32].forEach((x) => ctx.fillRect(x, -60, 22, 120)); ctx.restore();
    pp(ctx, J(ellPts(36, 36, 20, 82, -6), E, 3, 1, 12), "#2f2520", E, { edge: 2 });
    ctx.fillStyle = "#fbf8f0"; ctx.beginPath(); ctx.arc(94, -14, 9, 0, TAU); ctx.fill(); ctx.fillStyle = ink; ctx.beginPath(); ctx.arc(97, -14, 4.5, 0, TAU); ctx.fill();
    ctx.strokeStyle = "#2f2520"; ctx.lineWidth = 4; ctx.lineCap = "round"; [[86, -40, 100, -78], [96, -38, 124, -66]].forEach(([a, b, c2, d]) => { ctx.beginPath(); ctx.moveTo(a, b); ctx.quadraticCurveTo(c2 - 18, d + 4, c2, d); ctx.stroke(); });
    [[-6, -36, 0], [22, -34, 1]].forEach(([x, y, k]) => { ctx.save(); ctx.translate(x, y); ctx.rotate(-0.5 - wa - k * 0.25); paper(ctx, J(ellPts(54, 30, 24, -10, -34), E, 4 + k, 1, 12), "rgba(236,246,252,0.82)", { lift: 1.6 * E.lift, tex: 0.08, shadowA: 0.2, edge: 2.5 }); ctx.restore(); });
  });

  // ================= nature & sky =================
  def("flower", "nature", 360, "paper flower on a stem with leaves", { col: "pink", center: "gold", stem: "green" }, (ctx, o, E) => {
    const st = col(o.stem, "#6fae6a"); pp(ctx, J([[-7, -100], [7, -100], [9, 170], [-9, 170]], E, 1, 1, 16), st, E);
    [[-1, 60, 2], [1, 20, 3]].forEach(([s, y, k]) => pp(ctx, J([[0, y], [s * 70, y - 40], [s * 92, y - 4], [s * 40, y + 20]], E, k, 1.2, 14), shade(st, -0.1), E));
    const pc = col(o.col, "#f4b6c2"); for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU; pp(ctx, J(ellPts(36, 52, 18, Math.cos(a) * 50, -110 + Math.sin(a) * 50).map(([x, y]) => [x, y]), E, 4 + i, 1, 12), i % 2 ? pc : shade(pc, -0.08), E, { edge: 2.5 }); }
    pp(ctx, J(ellPts(34, 34, 20, 0, -110), E, 11, 1, 12), col(o.center, "#f3c35a"), E);
  });
  def("tree", "nature", 420, "paper tree: trunk + leafy canopy", { col: "green", trunk: "brown" }, (ctx, o, E) => {
    pp(ctx, J([[-28, -20], [28, -20], [40, 210], [-40, 210]], E, 1, 1.6, 20), col(o.trunk, "#9a6a43"), E);
    const c = col(o.col, "#6fae6a"); [[-80, -60, 100, 2], [80, -70, 100, 3], [0, -150, 130, 4], [0, -40, 110, 5]].forEach(([x, y, r, k]) => { const R = rng(E.seed + k), pts = []; for (let i = 0; i < 26; i++) { const a = (i / 26) * TAU, rr = r * (1 + 0.1 * Math.sin(5 * a + R() * 6)); pts.push([x + Math.cos(a) * rr, y + Math.sin(a) * rr * 0.9]); } pp(ctx, J(pts, E, k, 2.4, 16), k % 2 ? c : shade(c, -0.1), E); });
  });
  def("sun", "nature", 260, "paper sun with zigzag rays (face: true draws a smile)", { col: "gold", face: true }, (ctx, o, E) => {
    const rays = []; for (let a = 0; a < 24; a++) { const ang = (a / 24) * TAU, r = a % 2 ? 92 : 128; rays.push([Math.cos(ang) * r, Math.sin(ang) * r]); }
    pp(ctx, J(rays, E, 1, 1.6, 20), "#f6b23c", E); pp(ctx, J(ellPts(84, 84, 30), E, 2, 1.4, 16), col(o.col, "#f9d24a"), E, { lift: 0.5 * 1 });
    if (o.face) { ctx.fillStyle = "#3a2a1a"; ctx.beginPath(); ctx.arc(-26, -12, 7, 0, TAU); ctx.arc(26, -12, 7, 0, TAU); ctx.fill(); ctx.lineWidth = 5; ctx.strokeStyle = "#3a2a1a"; ctx.lineCap = "round"; ctx.beginPath(); ctx.arc(0, 8, 24, 0.25, Math.PI - 0.25); ctx.stroke(); }
  });
  def("moon", "nature", 220, "paper crescent moon", { r: 110, col: "lemon" }, (ctx, o, E) => {
    const R = o.r, d = R * 0.9, t1 = Math.acos(d / (2 * R)), pts = [];
    for (let i = 0; i <= 30; i++) { const a = t1 + ((TAU - 2 * t1) * i) / 30; pts.push([Math.cos(a) * R, Math.sin(a) * R]); }
    for (let i = 0; i <= 24; i++) { const a = Math.PI + t1 - ((2 * t1) * i) / 24; pts.push([d + Math.cos(a) * R, Math.sin(a) * R]); }
    pp(ctx, J(pts, E, 1, 1.2, 16), col(o.col, "#fbe7b8"), E);
  });
  def("cloud", "nature", 280, "puffy paper cloud", { col: "white" }, (ctx, o, E) => { const R = rng(E.seed), ph = R() * 2, pts = []; for (let a = 0; a < 80; a++) { const ang = (a / 80) * TAU; let r = 62 * (1 + 0.22 * Math.abs(Math.sin(ang * 4 + ph))); let x = Math.cos(ang) * r * 2.0, y = Math.sin(ang) * r * 0.95; if (y > 28) y = 28 + (y - 28) * 0.15; pts.push([x, y]); } pp(ctx, J(pts, E, 1, 1.4, 16), col(o.col, "#fbf8f0"), E); });
  def("drop", "nature", 160, "water drop", { col: "blue" }, (ctx, o, E) => { const pts = []; for (let i = 0; i <= 30; i++) { const t = (i / 30) * TAU, x = Math.sin(t) * 60 * Math.sin(t / 2), y = -Math.cos(t) * 80; pts.push([x * 1.3, y]); } pp(ctx, J(pts, E, 1, 1, 14), col(o.col, "#4a8fd6"), E); ctx.fillStyle = "rgba(255,255,255,.55)"; ctx.beginPath(); ctx.ellipse(-20, 20, 10, 18, -0.4, 0, TAU); ctx.fill(); });
  def("bolt", "nature", 220, "lightning bolt", { col: "yellow" }, (ctx, o, E) => pp(ctx, J([[20, -120], [-60, 10], [-6, 10], [-30, 120], [60, -20], [6, -20]], E, 1, 1.2, 18), col(o.col, "#f7d55c"), E));
  def("globe", "nature", 300, "paper Earth: blue disc + green continents", { r: 150 }, (ctx, o, E) => {
    const r = o.r, disc = J(ellPts(r, r, 40), E, 1, 1.4, 18); pp(ctx, disc, "#4a8fd6", E);
    ctx.save(); path(ctx, disc); ctx.clip(); const R = rng(77); [[-0.35, -0.3, 0.42], [0.35, 0.05, 0.5], [-0.15, 0.5, 0.3], [0.5, -0.55, 0.22]].forEach(([x, y, s], k) => { const pts = []; for (let i = 0; i < 22; i++) { const a = (i / 22) * TAU, rr = r * s * (0.7 + R() * 0.5); pts.push([x * r + Math.cos(a) * rr, y * r + Math.sin(a) * rr * 0.8]); } flat(ctx, J(pts, E, 2 + k, 2, 14), "#6fae6a", 2); }); ctx.restore();
    ctx.fillStyle = "rgba(255,255,255,.18)"; ctx.beginPath(); ctx.ellipse(-r * 0.4, -r * 0.45, r * 0.32, r * 0.18, -0.6, 0, TAU); ctx.fill();
  });
  def("planet", "nature", 300, "paper planet, optional ring", { r: 120, col: "orange", ring: true }, (ctx, o, E) => {
    const r = o.r, ringPts = (rx, ry) => ellPts(rx, ry, 40); const back = () => { if (!o.ring) return; ctx.save(); ctx.rotate(-0.3); ctx.beginPath(); ctx.ellipse(0, 0, r * 1.75, r * 0.42, 0, Math.PI, TAU); ctx.lineWidth = r * 0.16; ctx.strokeStyle = "#e8d3a8"; ctx.stroke(); ctx.restore(); };
    back(); pp(ctx, J(ellPts(r, r, 36), E, 1, 1.4, 18), col(o.col, "#f29e4c"), E);
    ctx.save(); path(ctx, J(ellPts(r, r, 36), E, 1, 1.4, 18)); ctx.clip(); ctx.fillStyle = "rgba(255,255,255,.18)"; [-0.4, 0.1, 0.5].forEach((y) => ctx.fillRect(-r, y * r, r * 2, r * 0.14)); ctx.restore();
    if (o.ring) { ctx.save(); ctx.rotate(-0.3); ctx.beginPath(); ctx.ellipse(0, 0, r * 1.75, r * 0.42, 0, 0, Math.PI); ctx.lineWidth = r * 0.16; ctx.strokeStyle = "#f1e2c0"; ctx.shadowColor = "rgba(30,15,5,.35)"; ctx.shadowBlur = 8; ctx.shadowOffsetX = 5; ctx.shadowOffsetY = 7; ctx.stroke(); ctx.restore(); }
    void ringPts;
  });

  // ================= objects =================
  def("house", "object", 360, "paper house: box, roof, door, window", { col: "tomato", roof: "brown", w: 300, h: 240 }, (ctx, o, E) => {
    const w = o.w, h = o.h; pp(ctx, J([[-w / 2, -h * 0.2], [w / 2, -h * 0.2], [w / 2, h * 0.6], [-w / 2, h * 0.6]], E, 1, 2, 22), col(o.col, "#ef7a5a"), E);
    pp(ctx, J([[-w * 0.62, -h * 0.16], [0, -h * 0.72], [w * 0.62, -h * 0.16]], E, 2, 2, 22), col(o.roof, "#9a6a43"), E);
    flat(ctx, J(rectPts(w * 0.22, h * 0.42).map(([x, y]) => [x - w * 0.18, y + h * 0.39]), E, 3, 1, 14), "#5a3c2a", 2);
    flat(ctx, J(rectPts(w * 0.24, w * 0.24).map(([x, y]) => [x + w * 0.2, y + h * 0.15]), E, 4, 1, 14), "#fbe7b8", 3);
  });
  def("building", "object", 420, "tall paper building with a window grid", { w: 220, h: 480, col: "teal", win: "lemon" }, (ctx, o, E) => {
    const w = o.w, h = o.h; pp(ctx, J(rectPts(w, h), E, 1, 2, 24), col(o.col, "#3f9c8f"), E);
    const wc = col(o.win, "#fbe7b8"); for (let y = -h / 2 + 40; y < h / 2 - 90; y += 78) for (let x = -w / 2 + 28; x < w / 2 - 50; x += 66) { ctx.fillStyle = wc; ctx.fillRect(x, y, 42, 50); ctx.strokeStyle = "rgba(40,30,20,.3)"; ctx.lineWidth = 3; ctx.strokeRect(x, y, 42, 50); }
    ctx.fillStyle = "rgba(40,30,20,.45)"; ctx.fillRect(-w * 0.18, h / 2 - 80, w * 0.36, 80);
  });
  def("car", "object", 380, "side-view paper car (faces right), wheels spin by pose", { col: "red", face: 1 }, (ctx, o, E) => {
    if (o.face < 0) ctx.scale(-1, 1); const c = col(o.col, "#e0574a");
    pp(ctx, J([[-90, -40], [-50, -100], [60, -100], [100, -40]], E, 1, 1.4, 18), shade(c, -0.1), E);
    flat(ctx, J([[-62, -45], [-38, -88], [0, -88], [0, -45]], E, 2, 1, 12), "#d9eef7", 2); flat(ctx, J([[12, -45], [12, -88], [52, -88], [82, -45]], E, 3, 1, 12), "#d9eef7", 2);
    pp(ctx, J([[-170, -40], [160, -44], [178, 20], [-176, 24]], E, 4, 1.8, 22), c, E);
    ctx.fillStyle = "#fff4c2"; ctx.beginPath(); ctx.arc(166, -18, 12, 0, TAU); ctx.fill();
    [-105, 105].forEach((x, k) => { ctx.save(); ctx.translate(x, 28); ctx.rotate(E.I * 0.9); pp(ctx, J(ellPts(38, 38, 14), E, 5 + k, 1, 12), "#2f2a28", E); ctx.fillStyle = "#c9c4bc"; ctx.beginPath(); ctx.arc(0, 0, 14, 0, TAU); ctx.fill(); ctx.fillRect(-3, -30, 6, 16); ctx.restore(); });
  });
  def("rocket", "object", 380, "paper rocket pointing up; fire: true adds a flickering flame", { col: "white", fire: true }, (ctx, o, E) => {
    if (o.fire) { const f = 0.8 + h01(E.I, E.seed + 5) * 0.5; pp(ctx, J([[-34, 120], [0, 120 + 120 * f], [34, 120]], E, 1 + (E.I % 3), 3, 12), "#f29e4c", E, { lift: 0.6 }); flat(ctx, [[-18, 120], [0, 120 + 70 * f], [18, 120]], "#f7d55c", 0); }
    [[-1, 2], [1, 3]].forEach(([s, k]) => pp(ctx, J([[s * 40, 40], [s * 92, 130], [s * 40, 110]], E, k, 1.2, 14), "#e0574a", E));
    pp(ctx, J([[-48, 120], [-52, -60], [0, -170], [52, -60], [48, 120]], E, 4, 1.6, 20), col(o.col, "#fbf8f0"), E);
    pp(ctx, J(ellPts(26, 26, 18, 0, -30), E, 5, 1, 12), "#4a8fd6", E, { edge: 4 });
  });
  def("jar", "object", 320, "glass jar; fill 0…1 = how full (col = what is inside), label on a paper tag", { fill: 0.6, col: "#e8a23a", label: "", lid: "red" }, (ctx, o, E) => {
    const body = J([[-100, -100], [100, -100], [112, -70], [112, 140], [96, 160], [-96, 160], [-112, 140], [-112, -70]], E, 1, 1.2, 20);
    paper(ctx, body, "rgba(235,245,248,0.5)", { lift: E.lift, tex: 0.04, shadowA: 0.25, edge: 4, core: "rgba(255,255,255,0.85)" });
    const f = clamp(o.fill ?? 0), top = 150 - 290 * f; if (f > 0.01) { ctx.save(); path(ctx, body); ctx.clip(); ctx.fillStyle = col(o.col, "#e8a23a"); ctx.fillRect(-120, top, 240, 200); ctx.fillStyle = "rgba(255,255,255,.18)"; ctx.fillRect(-120, top, 240, 10); ctx.restore(); }
    ctx.fillStyle = "rgba(255,255,255,.4)"; ctx.fillRect(-84, -60, 14, 180);
    pp(ctx, J(rectPts(220, 52).map(([x, y]) => [x, y - 126]), E, 2, 1.4, 20), col(o.lid, "#e0574a"), E);
    if (o.label) { pp(ctx, J(rectPts(170, 70).map(([x, y]) => [x, y + 40]), E, 3, 1.4, 20), "#fbf3df", E, { lift: 0.4 }); fitText(ctx, String(o.label), 0, 42, 36, 150, ink, 700, "hand"); }
  });
  def("spoon", "object", 300, "teaspoon (lies across); fill 0…1 = honey in the bowl", { fill: 0, col: "#e8a23a" }, (ctx, o, E) => {
    pp(ctx, J([[-150, -9], [20, -12], [20, 12], [-150, 9]], E, 1, 1, 18), "#c9cdd2", E);
    const bowl = J(ellPts(62, 40, 26, 80, 0), E, 2, 1, 14); pp(ctx, bowl, "#dde1e5", E);
    const f = clamp(o.fill ?? 0); if (f > 0.01) { ctx.save(); path(ctx, bowl); ctx.clip(); ctx.fillStyle = col(o.col, "#e8a23a"); ctx.beginPath(); ctx.ellipse(80, 4, 52 * Math.sqrt(f), 32 * Math.sqrt(f), 0, 0, TAU); ctx.fill(); ctx.restore(); }
    ctx.fillStyle = "rgba(255,255,255,.55)"; ctx.beginPath(); ctx.ellipse(66, -14, 18, 7, -0.2, 0, TAU); ctx.fill();
  });
  def("calendar", "object", 340, "desk calendar page: red header, big text, sub", { text: "6", sub: "สัปดาห์", w: 300, h: 340, band: "red", back: null, backSub: null }, (ctx, o, E) => {
    const w = o.w, h = o.h, back = E.side === "back"; pp(ctx, J(rectPts(w, h), E, 1, 2, 26), "#fbf8f0", E);
    ctx.save(); path(ctx, J(rectPts(w, h), E, 1, 2, 26)); ctx.clip(); ctx.fillStyle = col(o.band, "#e0574a"); ctx.fillRect(-w, -h / 2, w * 2, h * 0.24); ctx.restore();
    for (let x = -w / 2 + 40; x < w / 2 - 20; x += 46) { ctx.fillStyle = "#3a3a3a"; ctx.beginPath(); ctx.arc(x, -h / 2 + 8, 7, 0, TAU); ctx.fill(); }
    fitText(ctx, String(back && o.back != null ? o.back : o.text ?? ""), 0, h * 0.06, h * 0.36, w - 40, ink, 700, "hand");
    const sub = back ? o.backSub ?? "" : o.sub; if (sub) fitText(ctx, String(sub), 0, h * 0.34, h * 0.12, w - 30, "#5a4a3c", 700, "hand");
  }, { text: true });
  def("clock", "object", 300, "paper wall clock; h and m set the hands (animate them)", { h: 3, m: 0, col: "cream", rim: "red" }, (ctx, o, E) => {
    pp(ctx, J(ellPts(150, 150, 40), E, 1, 1.4, 18), col(o.rim, "#e0574a"), E); flat(ctx, J(ellPts(124, 124, 36), E, 2, 1, 16), col(o.col, "#fbf3df"), 0);
    ctx.fillStyle = ink; for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU; ctx.beginPath(); ctx.arc(Math.cos(a) * 104, Math.sin(a) * 104, i % 3 ? 4 : 8, 0, TAU); ctx.fill(); }
    const hand = (a, l, w) => { ctx.save(); ctx.rotate(a); paper(ctx, [[-w / 2, 12], [w / 2, 12], [w / 4, -l], [-w / 4, -l]], ink, { lift: 0.4, edge: 0, tex: 0 }); ctx.restore(); };
    const m = +o.m || 0, h = (+o.h || 0) + m / 60; hand((h / 12) * TAU, 62, 16); hand((m / 60) * TAU, 96, 11); splitPin(ctx, 0, 0, 9);
  });
  def("bulb", "object", 300, "light bulb; on: true glows", { on: true }, (ctx, o, E) => {
    if (o.on) { const g = ctx.createRadialGradient(0, -40, 10, 0, -40, 220); g.addColorStop(0, "rgba(255,236,150,.55)"); g.addColorStop(1, "rgba(255,236,150,0)"); ctx.fillStyle = g; ctx.fillRect(-240, -280, 480, 480); }
    pp(ctx, J([[-38, 60], [-44, 30], [-90, -40], [-80, -110], [-40, -150], [40, -150], [80, -110], [90, -40], [44, 30], [38, 60]], E, 1, 1.4, 16), o.on ? "#fbe48a" : "#e8ecef", E);
    pp(ctx, J(rectPts(84, 70).map(([x, y]) => [x, y + 96]), E, 2, 1, 14), "#9aa0a6", E); ctx.strokeStyle = "rgba(60,60,60,.5)"; ctx.lineWidth = 4; [80, 96, 112].forEach((y) => { ctx.beginPath(); ctx.moveTo(-40, y); ctx.lineTo(40, y); ctx.stroke(); });
    ctx.strokeStyle = o.on ? "#d9822b" : "#8a8a8a"; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(-18, 40); ctx.lineTo(-18, -40); ctx.lineTo(0, -60); ctx.lineTo(18, -40); ctx.lineTo(18, 40); ctx.stroke();
  });
  def("coin", "object", 220, "gold coin with text", { text: "฿", r: 100, col: "gold", size: 0, back: null }, (ctx, o, E) => { pp(ctx, J(ellPts(o.r, o.r, 34), E, 1, 1.2, 16), col(o.col, "#f3c35a"), E); ctx.strokeStyle = "rgba(120,80,20,.45)"; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(0, 0, o.r * 0.78, 0, TAU); ctx.stroke(); fitText(ctx, String(E.side === "back" && o.back != null ? o.back : o.text ?? ""), 0, 4, o.size || o.r * 0.9, o.r * 1.3, "#7a5212", 700, "hand"); }, { text: true });

  // ================= biology (felt cells, clay chromosomes, pins + threads) =================
  function cellPts(r, h, half) { const rr = r / Math.SQRT2, cx = half * h, pts = []; const f = (x, y) => (rr * rr) / ((x + h) ** 2 + y * y + 1e-3) + (rr * rr) / ((x - h) ** 2 + y * y + 1e-3); for (let a = 0; a < 96; a++) { const ang = (a / 96) * TAU, dx = Math.cos(ang), dy = Math.sin(ang); let rho = 4; while (rho < r * 2.2 && f(cx + dx * rho, dy * rho) >= 1) rho += 3; pts.push([cx + dx * rho, dy * rho]); } return pts; }
  const CELLS = new Map();
  const cellCached = (r, h, half) => { const k = `${Math.round(r)}|${Math.round(h)}|${half}`; if (!CELLS.has(k)) { if (CELLS.size > 600) CELLS.clear(); CELLS.set(k, cellPts(r, h, half)); } return CELLS.get(k); };
  function nucleusAt(ctx, x, y, r, a) { if (a <= 0.02) return; ctx.save(); ctx.globalAlpha *= a; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fillStyle = "rgba(255,236,214,.55)"; ctx.fill(); ctx.setLineDash([14, 10]); ctx.lineWidth = 5; ctx.strokeStyle = "#a8564a"; ctx.stroke(); ctx.setLineDash([]); ctx.restore(); }
  def("cell", "biology", 400, "felt cell; split 0→1 pinches it into two (axis h|v); nuc = nucleus size (0…0.7 of r, 0 = none), nucA = its stitched envelope", { r: 200, split: 0, axis: "h", col: "peach", nuc: 0.5, nucA: 1 }, (ctx, o, E) => {
    const c = col(o.col, "#f2b8a2"), h = clamp(o.split ?? 0) * o.r * 1.05; if (o.axis === "v") ctx.rotate(Math.PI / 2);
    const halves = h < 1 ? [0] : [-1, 1], fib = K.fibre(ctx);
    for (const pass of ["shadow", "fill", "fuzz"]) for (const hf of halves) {
      const pts = hf === 0 ? cellCached(o.r, 0, 1) : cellCached(o.r, h, hf); ctx.save();
      if (hf !== 0) { ctx.beginPath(); ctx.rect(hf < 0 ? -2000 : -1, -2000, 2001, 4000); ctx.clip(); }
      if (pass === "shadow") { if (!K.NO_SHADOW) { ctx.shadowColor = "rgba(15,30,20,.5)"; ctx.shadowBlur = 22; ctx.shadowOffsetX = 14 * E.lift; ctx.shadowOffsetY = 18 * E.lift; } path(ctx, pts); ctx.fillStyle = c; ctx.fill(); }
      if (pass === "fill") { path(ctx, pts); ctx.clip(); const cx = hf * h, g = ctx.createRadialGradient(cx - o.r * 0.25, -o.r * 0.3, o.r * 0.1, cx, 0, o.r * 1.1); g.addColorStop(0, shade(c, 0.22)); g.addColorStop(1, shade(c, -0.12)); ctx.fillStyle = g; ctx.fillRect(-2000, -2000, 4000, 4000); ctx.globalAlpha *= 0.22; ctx.fillStyle = fib; ctx.fillRect(-2000, -2000, 4000, 4000); }
      if (pass === "fuzz") { const R = rng(E.seed * 31 + (hf + 2)); ctx.strokeStyle = shade(c, 0.3); ctx.lineWidth = 2.2; ctx.globalAlpha *= 0.6; ctx.beginPath(); pts.forEach(([px, py]) => { if (hf !== 0 && Math.abs(px) < 6) return; const cx = hf * h, a = Math.atan2(py, px - cx) + (R() - 0.5) * 0.6, l = 4 + R() * 7; ctx.moveTo(px - Math.cos(a) * 3, py - Math.sin(a) * 3); ctx.lineTo(px + Math.cos(a) * l, py + Math.sin(a) * l); }); ctx.stroke(); }
      ctx.restore();
    }
    if (o.nuc > 0) { if (h < 1) nucleusAt(ctx, 0, 0, o.r * o.nuc, o.nucA ?? 1); else { nucleusAt(ctx, -h, 0, o.r * o.nuc * 0.8, o.nucA ?? 1); nucleusAt(ctx, h, 0, o.r * o.nuc * 0.8, o.nucA ?? 1); } }
  });
  def("nucleus", "biology", 300, "a nucleus on its own: paper disc with a stitched envelope (a = envelope alpha)", { r: 150, a: 1 }, (ctx, o) => nucleusAt(ctx, 0, 0, o.r, o.a ?? 1));
  function chromatid(ctx, L, w, side, c, tip) {
    const top = [side * 0.2 * L, -L / 2], bot = [side * 0.2 * L, L / 2], cc = [-side * 0.16 * L, 0], N = 18, pts = [];
    for (let j = 0; j <= N; j++) { const t = j / N, a = (1 - t) * (1 - t), b = 2 * (1 - t) * t, d = t * t; pts.push([a * top[0] + b * cc[0] + d * bot[0], a * top[1] + b * cc[1] + d * bot[1]]); }
    const run = (from, to, colr, pass) => { ctx.beginPath(); ctx.moveTo(pts[from][0], pts[from][1]); for (let j = from + 1; j <= to; j++) ctx.lineTo(pts[j][0], pts[j][1]); if (pass === 0) { ctx.lineWidth = w + 7; ctx.strokeStyle = shade(colr, -0.45); } else if (pass === 1) { ctx.lineWidth = w; ctx.strokeStyle = colr; } else { ctx.lineWidth = w * 0.26; ctx.strokeStyle = shade(colr, 0.45); } ctx.lineCap = "round"; ctx.lineJoin = "round"; ctx.stroke(); };
    const cut = tip ? Math.round(N * (1 - (tip.frac ?? 0.38))) : N;
    for (const pass of [0, 1, 2]) { ctx.save(); if (pass === 2) ctx.translate(-w * 0.18, -w * 0.12); run(0, cut, c, pass); if (tip) run(cut, N, col(tip.col, "#4a8fd6"), pass); ctx.restore(); }
  }
  def("chromosome", "biology", 160, "clay chromosome: kind X (two sister chromatids, sep pulls them apart) or I (one chromatid, side bows it); tip/tipL/tipR { col, frac } recolour an end (crossing over)", { L: 120, w: 0, col: "red", kind: "X", sep: 0, side: 0.25, tip: null, tipL: null, tipR: null }, (ctx, o, E) => {
    const L = o.L, w = o.w || (L > 120 ? 26 : 23), c = col(o.col, "#e0574a");
    if (!K.NO_SHADOW) { ctx.shadowColor = "rgba(10,20,10,.4)"; ctx.shadowBlur = 8; ctx.shadowOffsetX = 6 * E.lift; ctx.shadowOffsetY = 8 * E.lift; }
    if (o.kind === "I") { chromatid(ctx, L, w, o.side ?? 0.25, c, o.tip); return; }
    const sep = o.sep || 0;
    ctx.save(); ctx.translate(-w * 0.42 - sep / 2, 0); chromatid(ctx, L, w, -1, c, o.tipL); ctx.restore();
    ctx.save(); ctx.translate(w * 0.42 + sep / 2, 0); chromatid(ctx, L, w, 1, c, o.tipR); ctx.restore();
    if (sep < 6) { ctx.shadowColor = "transparent"; ctx.beginPath(); ctx.ellipse(0, 0, w * 0.55, w * 0.42, 0, 0, TAU); ctx.fillStyle = shade(c, -0.25); ctx.fill(); }
  });
  def("chromatin", "biology", 160, "loose clay thread (DNA before it coils); len = number of wiggles; form = shape seed (same form = same shape, e.g. a copy)", { len: 16, col: "red", wob: 1, form: null }, (ctx, o, E) => {
    const R = rng((o.form != null ? +o.form : E.seed) * 7 + 1); ctx.beginPath(); let px = 0, py = 0, ang = R() * TAU; ctx.moveTo(px, py);
    for (let j = 0; j < o.len; j++) { ang += (R() - 0.5) * 1.3 * (o.wob ?? 1); px += Math.cos(ang) * 9; py += Math.sin(ang) * 9; ctx.lineTo(px, py); }
    ctx.lineWidth = 7; ctx.lineCap = "round"; ctx.lineJoin = "round"; ctx.strokeStyle = shade(col(o.col, "#e0574a"), -0.35); ctx.stroke(); ctx.lineWidth = 4.5; ctx.strokeStyle = col(o.col, "#e0574a"); ctx.stroke();
  });
  def("pin", "biology", 60, "push pin seen from above (centrosome / map pin)", { col: "gold", r: 22 }, (ctx, o, E) => { if (!K.NO_SHADOW) { ctx.shadowColor = "rgba(10,20,10,.5)"; ctx.shadowBlur = 8; ctx.shadowOffsetX = 7 * E.lift; ctx.shadowOffsetY = 9 * E.lift; } ctx.beginPath(); ctx.arc(0, 0, o.r, 0, TAU); ctx.fillStyle = col(o.col, "#f2c14e"); ctx.fill(); ctx.shadowColor = "transparent"; ctx.beginPath(); ctx.arc(-o.r * 0.27, -o.r * 0.32, o.r * 0.32, 0, TAU); ctx.fillStyle = "rgba(255,255,255,.65)"; ctx.fill(); });
  def("fibre", "biology", 300, "white cotton thread from (x, y) to `to` [x, y] (screen coords); k 0…1 = how far it reaches", { to: [700, 900], k: 1, col: "#fbf7ee", w: 2.6 }, (ctx, o) => {
    const k = clamp(o.k ?? 1); if (k <= 0.02) return; const to = Array.isArray(o.to) ? o.to : [0, 0], dx = (to[0] - o.x) * k, dy = (to[1] - o.y) * k;
    ctx.globalAlpha *= 0.85; ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(dx / 2 + dy * 0.04, dy / 2 - dx * 0.04, dx, dy); ctx.lineWidth = o.w; ctx.strokeStyle = col(o.col, "#fbf7ee"); ctx.stroke();
  }, { world: true });
  def("egg", "biology", 300, "paper egg cell with a stitched nucleus", { r: 150 }, (ctx, o, E) => {
    const r = o.r; pp(ctx, J(ellPts(r * 1.18, r * 1.18, 40), E, 1, 1.4, 18), "#f6e7c4", E); flat(ctx, J(ellPts(r, r, 40), E, 2, 1.2, 16), "#f7cfa6", 0, 0.2);
    ctx.beginPath(); ctx.arc(-r * 0.15, -r * 0.1, r * 0.33, 0, TAU); ctx.fillStyle = "rgba(255,236,214,.8)"; ctx.fill(); ctx.setLineDash([10, 8]); ctx.lineWidth = 4; ctx.strokeStyle = "#a8564a"; ctx.stroke(); ctx.setLineDash([]);
  });
  def("sperm", "biology", 300, "paper sperm cell, tail wiggles every pose (head on the left, swims left)", { col: "#cfe3f2" }, (ctx, o, E) => {
    const ph = E.I * 0.9; ctx.beginPath(); ctx.moveTo(30, 0); for (let j = 1; j <= 24; j++) ctx.lineTo(30 + j * 9, Math.sin(j * 0.55 + ph) * 12 * (j / 24)); ctx.lineWidth = 7; ctx.lineCap = "round"; ctx.strokeStyle = "#fbf6ea"; if (!K.NO_SHADOW) { ctx.shadowColor = "rgba(10,20,10,.45)"; ctx.shadowBlur = 10; ctx.shadowOffsetX = 8 * E.lift; ctx.shadowOffsetY = 10 * E.lift; } ctx.stroke();
    ctx.beginPath(); ctx.ellipse(0, 0, 40, 28, 0, 0, TAU); ctx.fillStyle = col(o.col, "#cfe3f2"); ctx.fill();
  });

  // ================= many: n copies of another piece in a grid =================
  def("many", "meta", 900, "n copies of piece `of` packed into a w×h grid (n can count or step: 1, 2, 4 …); the grid is laid out for cap copies (default: the largest n in the keyframes; cap 0 = refit as n grows); pal: [colours] cycles col; text \"{i}\" numbers them; other params pass through", { of: "circle", n: 4, cap: null, w: 900, h: 900, gap: 0.82, pal: null }, (ctx, o, E) => {
    const pc = P[o.of]; if (!pc || o.of === "many") return; const n = Math.max(0, Math.floor(o.n ?? 1)); if (!n) return;
    const N = Math.max(n, Math.floor(+o.cap || 0)), cols = Math.max(1, Math.round(Math.sqrt((N * o.w) / o.h))), rows = Math.ceil(N / cols), cw = o.w / cols, ch = o.h / rows, sc = (Math.min(cw, ch) * (o.gap ?? 0.82)) / pc.size;
    const sub = { ...pc.params, ...o }; delete sub.n; delete sub.cap; delete sub.pal; delete sub.of; delete sub.w; delete sub.h;
    for (let k = 0; k < n; k++) {
      const r = Math.floor(k / cols), cIn = Math.min(cols, n - r * cols), cx = -o.w / 2 + cw * ((k - r * cols) + 0.5) + (cols - cIn) * cw / 2, cy = -o.h / 2 + ch * (r + 0.5);
      ctx.save(); ctx.translate(cx, cy); E.nudge(ctx, E.seed + 1000 + k * 17, 3, 1.4); ctx.scale(sc, sc);
      pc.draw(ctx, { ...sub, ...(typeof sub.text === "string" && sub.text.includes("{i}") ? { text: sub.text.replace("{i}", String(k + 1)) } : {}), ...(Array.isArray(o.pal) && o.pal.length ? { col: o.pal[k % o.pal.length] } : {}) }, { ...E, seed: E.seed + 1000 + k * 17 }); ctx.restore();
    }
  });

  K.PIECES = P;
})(window.SMK = window.SMK || {});
// genhaha:46f49f85f614
