// ad-kit.js — art-deco engine: reads the SCENE data and paints one 1080x1920 SVG as a PURE FUNCTION of time ("a 1930s poster that moves", 30 fps).
//   AD.boot(tl, SCENE, jsError)   validate (ad-validate.js) -> red error card, or build. Used by index.html (local skill) and page.html (MCP).
// Data = scene options (palette, seed, lines) + shots keyed by shot id: { type, bg, palette, cam, enter, at, props, ...type fields }.
// 8 layouts (title bignum compare timeline steps quote skyline gauge) + a free canvas, 7 backgrounds, 30 props, 6 camera moves, 4 palettes, 3 scene changes (doors / iris / fan).
// Cheap by design: flat fills, gradients and stroked paths only — no filter / blur / mix-blend / mask / clip-path / css animation. ONE setter-driven clock draws the whole frame.
(function (K) {
  const NS = "http://www.w3.org/2000/svg";
  const D = K.D, E = K.E, PROPS = K.PROPS, f = D.f, G = D.gline, A = D.air;
  const W = 1080, H = 1920, HY = 1240;                       // frame, ground line of floors
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), lerp = (a, b, k) => a + (b - a) * k;
  const P = () => D.state.P;

  // ============================================================ text helpers ============================================================
  const wrap = (s, size, maxW) => {
    const toks = String(s).split(/\n/).flatMap((ln, i, arr) => { const words = ln.split(/\s+/).filter(Boolean); return words.concat(i < arr.length - 1 ? ["\n"] : []); });
    const out = []; let cur = "";
    for (const w of toks) {
      if (w === "\n") { out.push(cur); cur = ""; continue; }
      if (D.estW(w, size) > maxW) {   // one long Thai run: break at a safe character boundary
        let piece = cur ? cur + " " : ""; for (const ch of [...w]) { if (D.estW(piece + ch, size) > maxW && !/[ะัาำิ-ฺ็-๎ๆฯ]/.test(ch) && piece.trim()) { out.push(piece.trim()); piece = ""; } piece += ch; } cur = piece; continue;
      }
      if (cur && D.estW(cur + " " + w, size) > maxW) { out.push(cur); cur = w; } else cur = cur ? cur + " " + w : w;
    }
    if (cur) out.push(cur); return out;
  };
  const fit = (s, size, maxW, min = 30) => Math.max(min, Math.min(size, (size * maxW) / Math.max(1, D.estW(s, size))));
  const parseNum = (v) => { const m = String(v).match(/^(\D*?)(-?[\d,]*\.?\d+)(\D*)$/); if (!m) return null; const raw = m[2], dec = (raw.split(".")[1] || "").length; return { pre: m[1], suf: m[3], n: parseFloat(raw.replace(/,/g, "")), dec, comma: raw.includes(",") }; };
  const fmtNum = (p, v) => { let s = v.toFixed(p.dec); if (p.comma) { const [a, b] = s.split("."); s = a.replace(/\B(?=(\d{3})+(?!\d))/g, ",") + (b ? "." + b : ""); } return p.pre + s + p.suf; };

  // ============================================================ backgrounds (frame coordinates) ============================================================
  const stars = (n, seed, y0 = 300, y1 = 900) => { const R = D.rng(seed); let s = ""; for (let i = 0; i < n; i++) s += `<g class="tw"><path d="${D.sparkle(80 + R() * 920, y0 + R() * (y1 - y0), 8 + R() * 9)}" fill="${P().m[2]}" fill-opacity=".85"/></g>`; return s; };
  const lp = (name, o, x, y) => { D.local(true); const h = PROPS[name].make(o).html; D.local(false); return `<g transform="translate(${x} ${y})">${h}</g>`; };
  const sky = () => `<rect width="${W}" height="${H}" fill="url(#${D.gid("sky")})"/>`;
  const floor = (runner) => { let d = "", d2 = "", y = HY, st = 26; for (let k = -8; k <= 8; k++) d += `M540,${HY}L${540 + k * 230},${H}`; for (let i = 0; i < 9; i++) { y += st; st *= 1.38; d2 += `M0,${f(y)}H${W}`; }
    return `<rect x="0" y="${HY}" width="${W}" height="${H - HY}" fill="url(#${D.gid("floor")})"/><g opacity=".34">${G(d, { sw: 1.8 })}${G(d2, { sw: 1.8 })}</g>` + (runner ? `<path d="M${540 - 40},${HY}L${540 + 40},${HY}L${540 + 330},${H}L${540 - 330},${H}Z" fill="${P().m[0]}" fill-opacity=".28"/>` : "") + G(`M0,${HY}H${W}`, { sw: 4 }) + lp("medallion", { rx: 400, ry: 105 }, 540, 1700); };
  const BG = {
    rays: () => sky() + `<g opacity=".5">${D.wedges(540, 880, 1700, 40)}${G(D.ray(540, 880, 150, 1700, 40), { sw: 1.4, draw: false })}</g>` + stars(8, 5, 290, 700),
    skyline: () => { let s = sky() + stars(10, 3, 290, 760) + `<g opacity=".4">${D.wedges(540, 900, 1700, 36)}${G(D.ray(540, 900, 170, 1700, 36), { sw: 1.4, draw: false })}</g>`;
      s += K.towerSvg(190, HY, 300, 420, 3, { seed: 1 }) + K.towerSvg(890, HY, 300, 420, 3, { seed: 2 }) + K.towerSvg(540, HY, 520, 700, 4, { win: [5, 6], seed: 0, spire: 110 }) + floor(true); return s; },
    hall: () => sky() + `<g opacity=".45">${D.wedges(540, 760, 1700, 32)}${G(D.ray(540, 760, 120, 1700, 32), { sw: 1.4, draw: false })}</g><path d="${D.arch(540, HY, 800, 960)}Z" fill="${P().bg2}" fill-opacity=".88"/>${D.stepArch(540, HY, 820, 960, 4, 24).map((d, i) => G(d, { sw: 6 - i, draw: false })).join("")}${[130, 950].map((x) => lp("column", { w: 120, h: 760 }, x, HY - 380)).join("")}` + floor(true),
    arches: () => `<rect width="${W}" height="${H}" fill="${P().bg}"/><rect x="150" y="300" width="780" height="${HY - 300}" fill="${P().bg2}"/>${D.fishRows(150, 650, 780, 360, 44, { fill: P().bg3, a: 0.6 })}${D.stepArch(540, HY, 900, 900, 3, 26).map((d, i) => G(d, { sw: 5 - i, draw: false })).join("")}${[340, 540, 740].map((x, i) => `${G(`M${x},260V${i === 1 ? 470 : 430}`, { sw: 2.4, draw: false })}${D.glowDot(x, i === 1 ? 495 : 455, 24)}`).join("")}` + floor(false),
    scales: () => `<rect width="${W}" height="${H}" fill="${P().bg}"/>${D.fishRows(0, 250, W, 1050, 56, { fill: P().bg2, a: 0.2 })}<rect x="0" y="0" width="${W}" height="250" fill="${P().bg}"/>${G(`M0,250H${W}`, { sw: 4, draw: false })}${G(`M0,1300H${W}`, { sw: 4, draw: false })}<rect x="0" y="1300" width="${W}" height="${H - 1300}" fill="${P().bg}"/>`,
    night: () => sky() + stars(18, 9, 280, 1150) + lp("rings", { r: 230, n: 4 }, 540, 560) + `<g opacity=".5">${D.wedges(540, 560, 1700, 48)}</g>`,
    plain: () => `<rect width="${W}" height="${H}" fill="${P().bg}"/>${D.dbl(60, 270, 960, 1040, { c: 10 })}<g opacity=".22">${G(D.chev(540, 1250, 300, 40, 2, 26), { sw: 2, draw: false })}</g>`,
  };
  K.BG = BG;

  // ============================================================ camera moves ============================================================
  const CAMS = {   // gentle on purpose: the whole picture scales about the frame centre, so text near the top / bottom must not leave the safe area (y 250-1520)
    still: { from: { s: 1, x: 540, y: 960 }, to: { s: 1, x: 540, y: 960 } },
    push: { from: { s: 1.0, x: 540, y: 960 }, to: { s: 1.05, x: 540, y: 945 } },
    pull: { from: { s: 1.06, x: 540, y: 945 }, to: { s: 1.0, x: 540, y: 960 } },
    "drift-left": { from: { s: 1.05, x: 570, y: 950 }, to: { s: 1.05, x: 510, y: 950 } },
    "drift-right": { from: { s: 1.05, x: 510, y: 950 }, to: { s: 1.05, x: 570, y: 950 } },
    rise: { from: { s: 1.05, x: 540, y: 990 }, to: { s: 1.05, x: 540, y: 935 } },
  };

  K.CAMS = CAMS;
  const ENTERS = ["doors", "iris", "fan"];

  // ============================================================ layouts (scene types) ============================================================
  // C.prop(name, o, reveal) / C.raw(html, reveal) / C.text(s, x, y, size, o, reveal) place pieces; tm(i) = time spec of the i-th piece (d.at[i] or a stagger).
  const TYPES = {
    title: (C, d) => {
      const lines = Array.isArray(d.title) ? d.title : [d.title ?? ""], tm = C.tm(0.5, 0.55), size0 = d.size ?? 84, maxW = 800, size = Math.min(size0, ...lines.map((l) => fit(l, size0, maxW, 40))), rows = lines.length, w = Math.min(980, Math.max(...lines.map((l) => D.estW(l, size))) + 150), h = rows * size * 1.25 + 70, y = d.y ?? 640;
      C.prop("fan", { x: 540, y: y - h / 2 - 22, r: 250, n: 9, span: 1.6 }, { t: 0.1, in: "draw", d: 1.0 });
      C.prop("sign", { x: 540, y, words: lines.map((l, i) => [l, tm(i), i]), w, h, size, bulbs: Math.round((w + h) / 48) * 2, chase: d.chase }, { t: 0.05, in: "none" });
      C.prop("divider", { x: 540, y: y + h / 2 + 52, w: 560 }, { t: tm(rows), in: "draw", d: 0.7 });
      if (d.sub) C.prop("plaque", { x: 540, y: y + h / 2 + 150, text: d.sub, size: fit(d.sub, 44, 780) }, { t: tm(rows + 0.5), in: "rise" });
      if (d.deco !== false) C.prop("sparkle", { x: 130, y: y - h / 2 - 60, r: 34 }, { t: tm(rows), in: "pop" }), C.prop("sparkle", { x: 950, y: y + h / 2 + 90, r: 26 }, { t: tm(rows + 0.3), in: "pop" });
    },
    bignum: (C, d) => {
      const tm = C.tm(0.3, 0.6), cy = d.y ?? 790, R = 300, val = String(d.value ?? ""), size = fit(val, d.size ?? 190, 480, 70), pn = d.count === false ? null : parseNum(val);
      if (d.laurel !== false) C.prop("laurel", { x: 540, y: cy + 10, r: R + 52 }, { t: tm(0), in: "draw", d: 1.0 });
      C.prop("badge", { x: 540, y: cy, r: R, text: "", glow: true }, { t: tm(0), in: "pop", d: 0.6 });
      const num = C.raw(D.goldText(pn ? fmtNum(pn, 0) : val, 540, cy + size * 0.34 - (d.unit ? 26 : 0), size, { font: "Limelight, Kanit, sans-serif", w: 400 }), { t: tm(1), in: "pop", d: 0.45, ax: 540, ay: cy });
      if (pn) { const t0 = C.abs(tm(1)); C.upd((tt) => { const p = E.out(clamp((tt - t0) / 1.0)), s = fmtNum(pn, pn.n * p); if (num.__s !== s) { num.__s = s; num.querySelector("text").textContent = s; } }); }
      if (d.unit) C.text(d.unit, 540, cy + size * 0.34 + 62, fit(d.unit, 54, 460), { w: 700, fill: P().ivory }, { t: tm(2), in: "rise" });
      if (d.label) C.prop("plaque", { x: 540, y: cy - R - 110, text: d.label, size: fit(d.label, 52, 780) }, { t: tm(0.4), in: "drop" });
      if (d.sub) C.prop("plaque", { x: 540, y: cy + R + 120, text: d.sub, size: fit(d.sub, 44, 780) }, { t: tm(3), in: "pop" });
      C.prop("sparkle", { x: 860, y: cy - R * 0.7, r: 34 }, { t: tm(2), in: "pop" });
    },
    compare: (C, d) => {
      const tm = C.tm(0.3, 0.34), cols = [d.a || {}, d.b || {}], xs = [290, 770], nums = cols.map((c) => parseNum(c.value ?? "")), mx = Math.max(1, ...nums.map((n) => (n ? Math.abs(n.n) : 0))), top = 460, bot = 1190;
      if (d.title) C.prop("plaque", { x: 540, y: 370, text: d.title, size: fit(d.title, 50, 820) }, { t: 0.2, in: "drop" });
      cols.forEach((c, i) => {
        const x = xs[i], win = d.win === (i ? "b" : "a"), t = tm(i * 2);
        C.prop("arch", { x, y: (top + bot) / 2 + 30, w: 380, h: bot - top + 40, n: 2, gap: 22 }, { t, in: "draw", d: 0.8 });
        if (c.label) C.text(c.label, x, top + 120, fit(c.label, 42, 300), { w: 700, fill: P().ivory }, { t: tm(i * 2 + 0.5), in: "rise" });
        const vs = String(c.value ?? ""), vsz = fit(vs, 120, 290, 56);
        C.raw(D.goldText(vs, x, 700 + vsz * 0.34, vsz, { font: "Limelight, Kanit, sans-serif", w: 400 }), { t: tm(i * 2 + 1), in: "pop", d: 0.45, ax: x, ay: 700 });
        if (d.unit) C.text(d.unit, x, 700 + vsz * 0.34 + 56, fit(d.unit, 40, 320), { w: 700, fill: P().m[1] }, { t: tm(i * 2 + 1.2), in: "rise" });
        if (nums[i]) { const bw = Math.max(16, (300 * Math.abs(nums[i].n)) / mx); C.raw(`<rect x="${f(x - 150)}" y="940" width="300" height="22" fill="${P().bg}" stroke="${P().m[1]}" stroke-opacity=".6" stroke-width="2"/><rect class="bar" data-w="${f(bw)}" x="${f(x - 150 + 3)}" y="943" width="0" height="16" fill="url(#${D.gid("gold")})"/>`, { t: tm(i * 2 + 1.4), in: "none", bar: true }); }
        if (c.note) C.text(c.note, x, 1040, fit(c.note, 38, 330), { w: 400, fill: P().ivory }, { t: tm(i * 2 + 1.6), in: "fade" });
        if (win) { C.prop("gem", { x, y: top - 22, r: 44 }, { t: tm(4.2), in: "pop" }); }
      });
      C.prop("badge", { x: 540, y: 700, r: 50, text: d.vs ?? "VS", size: 34 }, { t: tm(1.8), in: "pop", d: 0.4 });
    },
    timeline: (C, d) => {
      const marks = d.marks || [], n = Math.max(1, marks.length), tm = C.tm(0.5, 0.75), x0 = 250, y0 = n > 3 ? 540 : 580, y1 = 1110, dy = n > 1 ? Math.min(230, (y1 - y0) / (n - 1)) : 0;
      if (d.title) C.prop("plaque", { x: 540, y: 370, text: d.title, size: fit(d.title, 48, 820) }, { t: 0.2, in: "drop" });
      C.raw(G(`M${x0},${y0 - 30}V${y0 + (n - 1) * dy + 30}`, { sw: 5 }), { t: 0.3, in: "draw", d: Math.min(2.2, 0.5 + n * 0.5) });
      marks.forEach((m, i) => { const y = y0 + i * dy, t = tm(i);
        C.raw(`<g>${G(`M${x0 - 20},${y}L${x0},${y - 20}L${x0 + 20},${y}L${x0},${y + 20}Z`, { sw: 3.2, fill: P().acc })}</g>`, { t, in: "pop", d: 0.35, ax: x0, ay: y });
        C.text(m.year ?? String(i + 1), x0 - 44, y + 20, fit(String(m.year ?? i + 1), 56, 190, 30), { font: "Limelight, Kanit, sans-serif", w: 400, fill: P().m[2], a: "end" }, { t, in: "rise" });
        C.text(m.label ?? "", x0 + 50, y + (m.sub ? 0 : 16), fit(m.label ?? "", 50, 650), { w: 700, fill: P().ivory, a: "start" }, { t: tm(i + 0.2), in: "rise" });
        if (m.sub) C.text(m.sub, x0 + 50, y + 48, fit(m.sub, 36, 650), { w: 400, fill: P().m[1], a: "start" }, { t: tm(i + 0.35), in: "fade" }); });
    },
    steps: (C, d) => {
      const items = d.items || [], n = Math.max(1, items.length), tm = C.tm(0.4, 0.6), top = d.title ? 480 : 420, dy = Math.min(250, (1180 - top) / n);
      if (d.title) C.prop("plaque", { x: 540, y: 370, text: d.title, size: fit(d.title, 48, 820) }, { t: 0.2, in: "drop" });
      items.forEach((it, i) => { const y = top + i * dy + dy / 2 - 20, t = tm(i), h = Math.min(170, dy - 26), x1 = 300, w = 640;
        C.prop("badge", { x: 170, y, r: 62, text: String(i + 1), size: 64, glow: i === 0 }, { t, in: "pop", d: 0.4 });
        C.raw(A(D.steppedRect(x1, y - h / 2, w, h, 9), P().panel, { rimW: 0.1 }) + D.dbl(x1, y - h / 2, w, h, { c: 7 }), { t: tm(i + 0.15), in: "draw", d: 0.6 });
        C.text(it.title ?? "", x1 + 34, y + (it.sub ? -6 : 16), fit(it.title ?? "", 48, w - 70), { w: 700, fill: P().ivory, a: "start" }, { t: tm(i + 0.3), in: "rise" });
        if (it.sub) C.text(it.sub, x1 + 34, y + 44, fit(it.sub, 34, w - 70), { w: 400, fill: P().m[1], a: "start" }, { t: tm(i + 0.4), in: "fade" }); });
    },
    quote: (C, d) => {
      const tm = C.tm(0.3, 0.7), size = d.size ?? 58, lines = wrap(d.text ?? "", size, 780), lh = size * 1.4, y0 = 640, h = lines.length * lh + 420;
      C.prop("frame", { x: 540, y: y0 + (lines.length * lh) / 2 - 20, w: 900, h }, { t: 0.1, in: "draw", d: 1.0 });
      C.raw(D.goldText("“", 540, y0 - 120, 260, { font: "Limelight, Kanit, sans-serif", w: 400 }), { t: tm(0), in: "pop", ax: 540, ay: y0 - 200 });
      lines.forEach((ln, i) => C.text(ln, 540, y0 + i * lh + size * 0.4, size, { w: 700, fill: P().ivory }, { t: tm(1 + i * 0.5), in: "rise" }));
      const yb = y0 + lines.length * lh + 60;
      C.prop("divider", { x: 540, y: yb, w: 420 }, { t: tm(1 + lines.length * 0.5), in: "draw", d: 0.6 });
      if (d.by) C.text(d.by, 540, yb + 90, fit(d.by, 50, 760), { font: "Italiana, Kanit, sans-serif", w: 400, fill: P().m[2], ls: 2 }, { t: tm(2 + lines.length * 0.5), in: "fade" });
    },
    skyline: (C, d) => {
      const tm = C.tm(0.3, 0.6), cy = d.y ?? 800, rise = d.rise || [0.3, Math.max(1.8, C.dur * 0.62)];
      C.prop("sunburst", { x: 540, y: cy + 100, r: 900, n: 36, spin: 1.5 }, { t: 0, in: "fade", d: 1.0 });
      C.prop("zeppelin", { x: 540, y: 400, w: 400, drift: 220, dur: C.dur }, { t: 0.2, in: "fade", d: 0.8 });
      C.prop("skyline", { x: 540, y: cy, w: 940, h: 640, n: d.n ?? 7, seed: d.seed ?? 1, rise }, { t: 0, in: "none" });
      C.prop("sparkle", { x: 540, y: cy - 400, r: 46 }, { t: rise[1], in: "pop" });
      if (d.title) C.prop("plaque", { x: 540, y: 1160, text: d.title, size: fit(d.title, 56, 800) }, { t: tm(4), in: "pop" });
      if (d.label) C.text(d.label, 540, 1260, fit(d.label, 40, 800), { font: "Poiret One, Kanit, sans-serif", w: 700, fill: P().m[2], ls: 3 }, { t: tm(5), in: "fade" });
    },
    gauge: (C, d) => {
      const tm = C.tm(0.3, 0.6), cy = d.y ?? 770, kind = d.kind === "dial" ? "dial" : "clock";
      C.prop("rings", { x: 540, y: cy, r: 360, n: 2 }, { t: 0.1, in: "draw", d: 1.0 });
      if (kind === "clock") C.prop("clock", { x: 540, y: cy, r: 280, from: d.from ?? "11:50:00", to: d.to ?? "12:00:00", t0: d.t0 ?? 0, t1: d.t1 ?? "end" }, { t: tm(0), in: "pop", d: 0.6 });
      else C.prop("dial", { x: 540, y: cy, r: 280, v0: d.v0 ?? 0, v1: d.v1 ?? 0.9, t0: d.t0 ?? 0, t1: d.t1 ?? "end", label: d.unit ?? "" }, { t: tm(0), in: "pop", d: 0.6 });
      if (d.label) C.prop("plaque", { x: 540, y: cy - 390, text: d.label, size: fit(d.label, 52, 780) }, { t: tm(1), in: "drop" });
      if (d.sub) C.prop("plaque", { x: 540, y: cy + 460, text: d.sub, size: fit(d.sub, 44, 780) }, { t: tm(2), in: "pop" });
      if (d.ticker) C.prop("ticker", { x: 540, y: cy + 350, w: 800, h: 80, items: d.ticker }, { t: tm(1.5), in: "fade" });
    },
    canvas: () => {},
  };
  K.TYPES = TYPES;

  // ============================================================ build ============================================================
  function build(tl, S, shotIds) {
    const stage = document.getElementById("stage"), root = document.getElementById("root"), TOTAL = parseFloat(root.dataset.duration);
    const svg = document.createElementNS(NS, "svg"); svg.setAttribute("width", W); svg.setAttribute("height", H); svg.setAttribute("viewBox", `0 0 ${W} ${H}`); svg.setAttribute("data-layout-allow-overflow", ""); stage.appendChild(svg);
    const mk = (tag, parent, attrs = {}, html = "") => { const e = document.createElementNS(NS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); if (html) e.innerHTML = html; parent && parent.appendChild(e); return e; };
    const defsEl = mk("defs", svg); D.use(S.palette || "gold");
    { const Q = P(), rs = document.documentElement.style, rgb = [1, 3, 5].map((i) => parseInt(Q.bg.slice(i, i + 2), 16)).join(","); rs.setProperty("--bg", Q.bg); rs.setProperty("--metal", Q.m[1]); rs.setProperty("--hi", Q.m[2]); rs.setProperty("--ivory", Q.ivory); rs.setProperty("--sub-bg", `rgba(${rgb},0.9)`); }
    mk("rect", svg, { width: W, height: H, fill: P().bg });
    const shotsG = mk("g", svg), ovl = mk("g", svg), flashR = mk("rect", svg, { width: W, height: H, fill: P().ivory, opacity: 0 });
    // time lookups (captions.js + timing.js)
    const CAP = window.CAPTIONS || [], TT_ = window.TTS_TIMING || {};
    const find = (key) => { const i = CAP.findIndex((c) => c.key === key); if (i < 0) throw new Error(`no line with key "${key}"`); return i; };
    const M = {
      at: (k) => CAP[find(k)].start, end: (k) => CAP[find(k)].end,
      atW: (k, word) => { const i = find(k), c = CAP[i], plain = String(c.text || "").replace(/[\[\]]/g, ""), idx = plain.indexOf(word); if (idx < 0) return c.start; const cps = [...plain.slice(0, idx)].length, ch = (TT_.chars || [])[i]; return ch && ch.length === [...plain].length ? ch[cps] : c.start + (cps / [...plain].length) * Math.max(0.3, c.end - c.start - 0.25); },
    };
    // shot spans from <section data-shot> (platform / voice step retime them); a shot ends where the next one starts
    const secs = [];
    document.querySelectorAll("section[data-shot]").forEach((s) => { const t0 = parseFloat(s.dataset.start); secs.push({ id: s.dataset.shot, t0, t1: t0 + parseFloat(s.dataset.duration) }); });
    secs.sort((a, b) => a.t0 - b.t0); secs.forEach((s, i) => { if (secs[i + 1]) s.t1 = secs[i + 1].t0; }); if (secs.length) secs[secs.length - 1].t1 = Math.max(secs[secs.length - 1].t1, TOTAL);
    const palettesUsed = new Set([S.palette || "gold"]);
    const shots = [];
    secs.forEach((sc, si) => {
      const shot = (S.shots && S.shots[sc.id]) || {}, pal = shot.palette || S.palette || "gold"; palettesUsed.add(pal); D.use(pal);
      const sh = { id: sc.id, t0: sc.t0, t1: sc.t1, upd: [], tw: [], enter: shot.enter || (si === 0 ? "cut" : ENTERS[(si - 1) % ENTERS.length]), pal, flashes: [] }, dur = sc.t1 - sc.t0;
      const g = mk("g", shotsG, { display: "none" }); sh.g = g; const cg = mk("g", g); sh.cg = cg;
      const type = shot.type || "canvas", bgName = shot.bg || { title: "skyline", bignum: "rays", compare: "plain", timeline: "scales", steps: "plain", quote: "hall", skyline: "night", gauge: "arches", canvas: "plain" }[type] || "plain";
      D.local(false); cg.innerHTML = (BG[bgName] || BG.plain)(); sh.tw = [...cg.querySelectorAll(".tw")];
      const layer = mk("g", cg);
      // ---- time spec -> absolute seconds ----
      const TT = (v) => {
        if (v == null) return sh.t0; if (typeof v === "number") return sh.t0 + v;
        let s = String(v).trim(), off = 0; const m = s.match(/([+-]\d*\.?\d+)$/); if (m && s.length > m[1].length) { off = parseFloat(m[1]); s = s.slice(0, -m[1].length); }
        if (s === "end") return sh.t1 + off; if (s === "start") return sh.t0 + off; if (/^\d+(\.\d+)?%$/.test(s)) return sh.t0 + (parseFloat(s) / 100) * dur + off;
        if (s[0] === "@") { s = s.slice(1); try { if (s.endsWith(".end")) return M.end(s.slice(0, -4)) + off; const [key, word] = s.split(":"); return (word ? M.atW(key, word) : M.at(key)) + off; } catch (e) { console.warn(`[art-deco] shot ${sh.id}: ${e.message}`); return sh.t0 + off; } }
        const n = parseFloat(s); return isNaN(n) ? sh.t0 : sh.t0 + n + off;
      };
      // ---- placing: reveal ins pop / fade / drop / rise / draw / none ----
      const reveal = (e, o) => {
        const t = o.t == null ? sh.t0 : TT(o.t), out = o.out != null ? TT(o.out) : null, dd = o.d ?? 0.34, how = o.in || "pop", x = o.ax ?? o.x ?? 0, y = o.ay ?? o.y ?? 0;
        const dr = how === "draw" ? [...e.querySelectorAll("[pathLength]")] : []; dr.forEach((p) => p.setAttribute("stroke-dasharray", "1 1")); let last = "", done = false;
        sh.upd.push((tt) => {
          let op = 1, tr = "", off = 0;
          if (tt < t || (out != null && tt >= out)) op = 0;
          else { const p = clamp((tt - t) / dd);
            if (how === "pop") { const k = lerp(0.6, 1, E.back(p)); tr = p >= 1 ? "" : `translate(${f(x)} ${f(y)}) scale(${f(k * 1000) / 1000}) translate(${f(-x)} ${f(-y)})`; op = clamp(p * 3); }
            else if (how === "fade") op = p;
            else if (how === "drop") { tr = p >= 1 ? "" : `translate(0 ${f((1 - E.mech(p)) * -70)})`; op = clamp(p * 3); }
            else if (how === "rise") { tr = p >= 1 ? "" : `translate(0 ${f((1 - E.out(p)) * 46)})`; op = clamp(p * 2.5); }
            else if (how === "draw") { off = 1 - E.inout(p); op = clamp(p * 4); } }
          const key = op + "|" + tr + "|" + off; if (key === last) return; last = key;
          e.setAttribute("opacity", f(op * 1000) / 1000); if (tr) e.setAttribute("transform", tr); else e.removeAttribute("transform");
          if (dr.length) { if (off <= 0 && !done) { done = true; dr.forEach((p) => p.removeAttribute("stroke-dasharray")); } else if (off > 0 && done) { done = false; dr.forEach((p) => p.setAttribute("stroke-dasharray", "1 1")); } if (!done) dr.forEach((p) => p.setAttribute("stroke-dashoffset", f(off * 1000) / 1000)); }
        });
        return t;
      };
      const C = {
        dur, shot, TT, abs: (v) => TT(v),
        tm: (base, step) => (i) => { const k = Math.floor(i), fr = +(i - k).toFixed(3), a = shot.at && shot.at[k]; if (a == null) return base + i * step; if (!fr) return a; return typeof a === "number" ? a + fr * step : /[+-]\d*\.?\d+$/.test(a) ? a : a + "+" + f(fr * step); },
        upd: (fn) => sh.upd.push(fn),
        raw(html, o = {}) { D.local(false); const e = mk("g", layer, { opacity: 0 }); e.innerHTML = html; const t = reveal(e, o);
          if (o.bar) { const bars = [...e.querySelectorAll(".bar")]; sh.upd.push((tt) => bars.forEach((b) => { const w = f(+b.dataset.w * E.out(clamp((tt - TT(o.t)) / 0.9))); if (b.__w !== w) { b.__w = w; b.setAttribute("width", w); } })); } void t; return e; },
        text(s, x, y, size, o = {}, rv = {}) { return C.raw(D.text(s, x, y, size, o), rv); },
        prop(name, p = {}, rv = {}) {
          const def = PROPS[name]; if (!def) throw new Error(`unknown prop "${name}"`);
          D.local(true); const made = def.make(p), x = p.x ?? 540, y = p.y ?? 900, s = p.s ?? 1, tr0 = `translate(${f(x)} ${f(y)})${p.rot ? ` rotate(${p.rot})` : ""}${s !== 1 || p.flip ? ` scale(${p.flip ? -s : s} ${s})` : ""}`;
          const e = mk("g", layer, { opacity: 0 }), inner = mk("g", e, { transform: tr0 }); inner.innerHTML = made.html; D.local(false);
          const t = reveal(e, { ...rv, t: p.t ?? rv.t, in: p.in ?? rv.in, d: p.d ?? rv.d, out: p.out ?? rv.out, ax: x, ay: y });
          if (made.anim) { const fn = made.anim(inner, { TT, t, o: p, t0: sh.t0 }); sh.upd.push(fn); } return e;
        },
      };
      try {
        (TYPES[type] || TYPES.canvas)(C, shot);
        for (const p of shot.props || []) { if (!PROPS[p.prop]) continue; C.prop(p.prop, p, { t: p.t ?? 0.4, in: p.in ?? "pop" }); }
      } catch (e) { console.error(`[art-deco] shot ${sh.id}: ${e.message}`); mk("text", cg, { x: 540, y: 700, "text-anchor": "middle", fill: "#fff", "font-size": 30 }, e.message); }
      for (const v of shot.flash || []) sh.flashes.push([TT(v), 0.35, 0.8]);
      // camera
      const cam = typeof shot.cam === "object" && shot.cam ? shot.cam : CAMS[shot.cam] || CAMS[{ title: "push", bignum: "push", compare: "still", timeline: "rise", steps: "still", quote: "pull", skyline: "rise", gauge: "push" }[type] || "still"];
      const cf = { s: 1, x: 540, y: 960, ...(cam.from || {}) }, ct = { s: 1, x: 540, y: 960, ...(cam.to || cam.from || {}) };
      sh.cam = (tt) => { const k = E.inout(clamp((tt - sh.t0) / Math.max(0.1, dur))), s = lerp(cf.s, ct.s, k), x = lerp(cf.x, ct.x, k), y = lerp(cf.y, ct.y, k), v = `translate(540 960) scale(${f(s * 1000) / 1000}) translate(${f(-x)} ${f(-y)})`; if (sh.__cam !== v) { sh.__cam = v; cg.setAttribute("transform", v); } };
      shots.push(sh);
    });
    D.use(S.palette || "gold"); defsEl.innerHTML = D.defs() + D.grads();

    // ---- scene changes: doors / iris / fan — never a dissolve or slide ----
    D.use(S.palette || "gold"); D.local(false);
    const trs = shots.slice(1).map((s) => ({ t0: s.t0, kind: s.enter })).filter((k) => k.kind !== "cut");
    const lastShot = shots[shots.length - 1]; if (lastShot && S.outro === "doors") trs.push({ t0: lastShot.t1 - 0.45, kind: "doors", closeOnly: true });
    const leaf = (side) => { const g = mk("g", ovl, { display: "none" }), x0 = side < 0 ? 0 : 540; g.innerHTML = `<rect x="${x0}" y="0" width="540" height="${H}" fill="${P().bg}"/>${D.dbl(x0 + (side < 0 ? 14 : 4), 20, 522, H - 40)}${G(`M${x0 + (side < 0 ? 540 : 0)},0V${H}`, { sw: 8, draw: false })}${[0, 1, 2].map((i) => G(D.arch(x0 + 270, H - 160, 360 - i * 90, 560 - i * 110), { sw: 3 - i * 0.6, draw: false })).join("")}${G(D.ray(x0 + (side < 0 ? 540 : 0), 960, 60, 560, 14, side < 0 ? -Math.PI / 2 : Math.PI / 2), { sw: 1.8, draw: false })}`; return g; };
    const doorL = leaf(-1), doorR = leaf(1), fanG = mk("g", ovl, { display: "none" }), fanW = [];
    for (let i = 0; i < 12; i++) { const w = mk("g", fanG), half = 1700 * Math.tan(Math.PI / 12) * 1.02; w.innerHTML = `<path d="M0,0L1700,${-f(half)}L1700,${f(half)}Z" fill="${i % 2 ? P().bg2 : P().bg}" stroke="${P().m[1]}" stroke-width="3"/>`; fanW.push(w); }
    const irisG = mk("g", ovl, { display: "none" }); irisG.innerHTML = `<circle class="ir" cx="540" cy="960" r="1600" fill="none" stroke="${P().bg}" stroke-width="3200"/><circle class="ig" cx="540" cy="960" r="0" fill="none" stroke="url(#${D.gid("gold")})" stroke-width="9"/>`;
    const ir = irisG.querySelector(".ir"), ig = irisG.querySelector(".ig");
    const closeAmt = (tt, t0) => { const a = t0 - 0.28, b = t0 + 0.06, c = t0 + 0.5; if (tt < a || tt > c) return 0; if (tt < t0) return E.inout(clamp((tt - a) / (t0 - a))); if (tt < b) return 1; return 1 - E.inout(clamp((tt - b) / (c - b))); };
    const trAt = (tt) => { for (const k of trs) { if (k.closeOnly) { if (tt >= k.t0) return [k, E.inout(clamp((tt - k.t0) / 0.45))]; continue; } if (tt >= k.t0 - 0.28 && tt <= k.t0 + 0.5) return [k, closeAmt(tt, k.t0)]; } return null; };
    const vis = (el, v) => { if (el.__d !== v) { el.__d = v; el.setAttribute("display", v ? "inline" : "none"); } };
    const showOvl = (kind, a) => {
      vis(doorL, kind === "doors" && a > 0); vis(doorR, kind === "doors" && a > 0); vis(fanG, kind === "fan" && a > 0); vis(irisG, kind === "iris" && a > 0);
      if (kind === "doors" && a > 0) { const k = f(a * 1000) / 1000; doorL.setAttribute("transform", `scale(${k} 1)`); doorR.setAttribute("transform", `translate(${W} 0) scale(${k} 1) translate(${-W} 0)`); }
      if (kind === "fan" && a > 0) fanW.forEach((w, i) => w.setAttribute("transform", `translate(540 960) rotate(${f(i * 30 + (1 - a) * 70)}) scale(1 ${f(a * 1000) / 1000})`));
      if (kind === "iris" && a > 0) { const rho = (1 - a) * 1250; ir.setAttribute("r", f(1600 + rho)); ig.setAttribute("r", f(rho)); }
    };

    // ---- subtitles: a lacquer bar with a double keyline, ivory Thai text, [keyword] in the bright metal colour ----
    const capHost = document.getElementById("captions"), caps = [];
    if (capHost) CAP.forEach((c, i) => {
      const shown = (S.lines && S.lines[c.key] && S.lines[c.key].show) || c.text || "", el = document.createElement("div"); el.className = "cap"; el.style.display = "none";
      const line = document.createElement("div"); line.className = "line";
      String(shown).split(/(\[[^\]]*\])/).forEach((part) => { if (!part) return; if (part[0] === "[") { const sp = document.createElement("span"); sp.className = "hl"; sp.textContent = part.slice(1, -1); line.appendChild(sp); } else line.appendChild(document.createTextNode(part)); });
      el.appendChild(line); capHost.appendChild(el); const nx = CAP[i + 1]; caps.push({ el, s: Math.max(0, c.start - 0.04), e: nx ? Math.min(c.end + 0.25, nx.start) : c.end + 0.4, v: 0 });
    });
    const SUBS_OFF = () => window.__NOSUBS === true;

    // ---- one frame ----
    let curShot = null;
    const draw = (tt) => {
      let cur = null; for (const s of shots) if (tt >= s.t0 - 1e-4 && tt < s.t1) cur = s; if (!cur && shots.length) cur = tt >= shots[shots.length - 1].t1 ? shots[shots.length - 1] : shots[0]; if (!cur) return;
      if (cur !== curShot) { shots.forEach((s) => s.g.setAttribute("display", s === cur ? "inline" : "none")); curShot = cur; }
      cur.cam(tt); cur.upd.forEach((fn) => fn(tt));
      cur.tw.forEach((e, i) => e.setAttribute("opacity", f(0.45 + 0.55 * Math.abs(Math.sin(tt * 2.2 + i * 1.7)))));
      let fl = 0; for (const k of cur.flashes) if (tt >= k[0] && tt < k[0] + k[1]) fl = Math.max(fl, k[2] * (1 - (tt - k[0]) / k[1])); const fv = f(fl * 100) / 100; if (flashR.__o !== fv) { flashR.__o = fv; flashR.setAttribute("opacity", fv); }
      const tr = trAt(tt); if (tr) showOvl(tr[0].kind, tr[1]); else { showOvl("doors", 0); showOvl("fan", 0); showOvl("iris", 0); }
      for (const c of caps) { const v = !SUBS_OFF() && tt >= c.s && tt < c.e ? 1 : 0; if (c.v !== v) { c.v = v; c.el.style.display = v ? "block" : "none"; } if (v) { const o = clamp((tt - c.s) / 0.12); const ov = f(o * 100) / 100; if (c.o !== ov) { c.o = ov; c.el.style.opacity = ov; } } }
    };
    // the sheen sweep over the metal text (gradient x moves; one sweep every 3.2 s on every palette in use)
    const sheenAt = (tt) => { const k = (tt % 3.2) / 0.9; const x = k < 1 ? -500 + k * 2100 : -3000; for (const n of palettesUsed) { const gr = defsEl.querySelector(`#goldS-${n}`); if (gr && gr.__x !== x) { gr.__x = x; gr.setAttribute("x1", x); gr.setAttribute("x2", x + 380); } } };
    const clock = { _t: 0, _q: false, get t() { return this._t; }, set t(v) { this._t = v; if (!this._q) { this._q = true; queueMicrotask(() => { this._q = false; draw(this._t); sheenAt(this._t); }); } } };
    tl.fromTo(clock, { t: 0 }, { t: TOTAL, duration: TOTAL, ease: "none", immediateRender: false }, 0);
    draw(0); sheenAt(0);
    window.AD_DEBUG = { shots, draw, caps }; window.AD_READY = true;
    return { shots, TOTAL };
  }

  // validate -> red card, or build. jsError: a syntax error caught while the SCENE script ran (MCP page).
  function boot(tl, SCENE, jsError) {
    const total = +document.querySelector("#root").dataset.duration;
    const esc = (x) => String(x).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
    const card = (list) => {
      if (document.getElementById("aderr")) return;
      const shown = list.slice(0, 4).map((p) => (typeof p === "string" ? `<p>${esc(p.slice(0, 520))}</p>` : `<p>${esc(p.path)}: ${esc(p.msg)}<i>fix: ${esc(String(p.fix || "").slice(0, 400))}</i></p>`)).join("");
      const d = document.createElement("div"); d.id = "aderr"; d.innerHTML = `<b>SCENE data error (${list.length}) - fix set_scenes</b>${shown}${list.length > 4 ? `<p>... and ${list.length - 4} more</p>` : ""}`;
      (document.querySelector("#chrome") || document.querySelector("#root")).appendChild(d); tl.to({}, { duration: total }, 0);
      console.error("art-deco: " + list.map((p) => (typeof p === "string" ? p : `${p.path}: ${p.msg} (fix: ${p.fix})`)).join("\n"));
    };
    try {
      if (!SCENE || typeof SCENE !== "object") throw Object.assign(new Error("no SCENE"), { problems: ['scenes_js must be exactly one statement: const SCENE = { palette: "gold", shots: { <shotId>: { type: "bignum", value: "1,250", label: "..." } } };' + (jsError ? " JavaScript error: " + jsError : "")] });
      const caps = window.CAPTIONS || [], shotIds = [...document.querySelectorAll("section[data-shot]")].map((s) => s.dataset.shot);
      const all = K.V.validate(SCENE, caps, shotIds), errs = all.filter((p) => p.level === "error");
      all.filter((p) => p.level === "warn").forEach((p) => console.warn(`[art-deco] ${p.path}: ${p.msg} (${p.fix || ""})`));
      if (errs.length) throw Object.assign(new Error("invalid SCENE"), { problems: errs });
      return build(tl, SCENE, shotIds);
    } catch (e) { card(e.problems || ["engine error: " + (e && e.message ? e.message : e)]); return null; }
  }
  K.build = build; K.boot = boot;
})(window.AD);
// genhaha:a56843e0cdf2
