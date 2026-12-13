// hl-kit.js — "hairline" engine (docs/52): one white dot hops across a hairline metaphor, one quiet line of text per beat, a payoff at the end.
// Classic script. Load after gsap, timing.js, captions.js, motion.js, hl-core.js, scene.js.   index.html calls  HL.build(tl, M, window.HL_SCENE).
// Cheap to render: flat SVG strokes only (no filter / blur / mask / clip-path / blend). ONE setter-driven clock calls draw(t) on every seek,
// so every frame is a pure function of t (no Math.random / Date). Payoff, ripples and camera are computed from t, never from state.
(function () {
  const NS = "http://www.w3.org/2000/svg";
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), lerp = (a, b, k) => a + (b - a) * k, f = (n) => Math.round(n * 100) / 100;
  const E = { lin: (p) => p, out: (p) => 1 - Math.pow(1 - p, 3), in: (p) => p * p * p, inout: (p) => (p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2),
    back: (p) => { const c1 = 2.2, c3 = c1 + 1; return 1 + c3 * Math.pow(p - 1, 3) + c1 * Math.pow(p - 1, 2); }, sine: (p) => 0.5 - 0.5 * Math.cos(Math.PI * p) };
  const win = (t, a, b) => (b <= a ? (t >= a ? 1 : 0) : clamp((t - a) / (b - a)));
  const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;");
  const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const mix = (a, b, k) => { const A = hex(a), B = hex(b); return "#" + A.map((v, i) => Math.round(lerp(v, B[i], k)).toString(16).padStart(2, "0")).join(""); };
  const dOf = (pts, closed) => pts.map((p, i) => `${i ? "L" : "M"}${f(p[0])},${f(p[1])}`).join("") + (closed ? "Z" : "");

  HL.build = function (tl, M, S) {
    const caps = M.CAP.map((c) => ({ key: c.key, text: c.text, start: c.start, end: c.end }));
    const C = HL.compile(S, { caps });
    if (C.errors.length) throw new Error("scene.js: " + C.errors.join(" | "));
    C.warnings.forEach((w) => console.warn("[hairline] " + w));
    const { theme: th, lay, beats, D, P, R, cam, pay, dotC, text, N, rnd } = C, F = HL.frame(), FW = F.W, FH = F.H;
    const root = document.getElementById("root"), TOTAL = parseFloat(root.dataset.duration), LW = C.line;
    const lk = { at: M.at, atW: M.atW, end: M.end };
    const capOf = (key) => caps.find((c) => c.key === key);

    // ---------- colours (CSS variables; the invert theme crossfades them at the payoff) ----------
    const setVars = (c) => { for (const k of ["bg", "fg", "soft", "acc"]) root.style.setProperty("--" + k, c[k]); };
    setVars(th);
    document.body.style.background = th.bg;

    // ---------- svg ----------
    const stage = document.getElementById("stage"); stage.innerHTML = "";
    const svg = document.createElementNS(NS, "svg"); svg.setAttribute("viewBox", `0 0 ${FW} ${FH}`); svg.setAttribute("width", FW); svg.setAttribute("height", FH); stage.appendChild(svg);
    const mk = (tag, parent, a = {}) => { const e = document.createElementNS(NS, tag); for (const k in a) e.setAttribute(k, a[k]); parent.appendChild(e); return e; };
    const set = (el, k, v) => { const c = el.__c || (el.__c = {}); if (c[k] !== v) { c[k] = v; el.setAttribute(k, v); } };
    mk("rect", svg, { width: FW, height: FH, class: "hl-bgr" });
    if (C.bg === "dots") { const g = mk("g", svg, { class: "hl-softf", opacity: 0.22 }); for (let y = 90; y < FH; y += 72) for (let x = 54; x < FW; x += 72) mk("circle", g, { cx: x, cy: y, r: 1.6 }); }
    if (C.bg === "grid") { const g = mk("g", svg, { class: "hl-soft", opacity: 0.16, "stroke-width": 1 }); for (let x = 0; x <= FW; x += 120) mk("line", g, { x1: x, y1: 0, x2: x, y2: FH }); for (let y = 0; y <= FH; y += 120) mk("line", g, { x1: 0, y1: y, x2: FW, y2: y }); }
    const camG = mk("g", svg), elG = mk("g", camG), payG = mk("g", camG), ripG = mk("g", camG), dotG = mk("g", camG), fixG = mk("g", svg);

    // ---------- beat timing: land time of the dot, travel window, text window ----------
    let prev = 0;
    const mot = [];
    beats.forEach((b, i) => {
      const cap = capOf(b.key), t0line = cap ? cap.start : i * 4;
      let L = HL.time(b.at != null ? b.at : `@${b.key}`, t0line, lk, TOTAL);
      if (i === 0) L = Math.max(L, 0.45);
      const from = i === 0 ? b.step : prev, to = b.step, kind = from === to && i > 0 && b.kind !== "drop" ? "stay" : b.kind;
      const seg = kind === "roll" && lay.seg && lay.seg[to] && to === from + 1 ? lay.seg[to] : null;
      const len = Math.hypot(lay.st[to][0] - lay.st[from][0], lay.st[to][1] - lay.st[from][1]);
      const dur = b.dur || (kind === "hop" ? 0.46 : kind === "roll" || kind === "slide" ? clamp(len / 620, 0.6, 1.3) : kind === "drop" ? 0.55 : kind === "appear" ? 0.5 : 0.01);
      const t0 = Math.max(0.03, L - dur);
      mot.push({ i, b, kind, from, to, t0, t1: Math.max(t0 + 0.01, L), seg, h: b.hop || dotC.hop || R.hop || 130, cap });
      prev = to;
    });
    const last = mot[mot.length - 1];
    const Tp = pay.at != null ? HL.time(pay.at, last.cap ? last.cap.start : last.t1, lk, TOTAL) : last.t1 + 0.05;

    // station reveal windows (first beat that reaches or draws it)
    const rev = Array(N).fill(null);
    mot.forEach((m) => {
      const upto = m.b.draw === "none" ? -1 : m.b.draw === "all" ? N - 1 : m.to;
      for (let s = 0; s <= upto; s++) if (!rev[s]) rev[s] = { t0: m.kind === "appear" ? Math.max(0.02, m.t0 - 0.1) : m.t0 - 0.3, m0: m.t0, m1: m.t1 };
    });
    rev.forEach((r, s) => { if (!r) rev[s] = { t0: 1e9, m0: 1e9, m1: 1e9 }; });
    const reach = Array(N).fill(1e9); mot.forEach((m) => { if (reach[m.to] > 1e8) reach[m.to] = m.t0; });

    // continuous station progress s(t) (morph elements, loop rewind)
    const loopOn = pay.kind === "loop", Tr0 = Math.max(Tp + 1.5, TOTAL - 2.2), Tr1 = TOTAL - 0.25;
    const sAt = (t) => {
      let s = mot[0].to;
      for (const m of mot) { if (t < m.t0) break; s = t < m.t1 ? lerp(m.from, m.to, E.inout(win(t, m.t0, m.t1))) : m.to; }
      if (loopOn && t > Tr0) s = lerp(last.to, 0, E.inout(win(t, Tr0, Tr1)));
      return s;
    };
    const stAt = (s) => { const a = Math.floor(clamp(s, 0, N - 1)), b = Math.min(N - 1, a + 1), u = s - a; return [lerp(lay.st[a][0], lay.st[b][0], u), lay.st[a][1] + (lay.st[b][1] - lay.st[a][1]) * u]; };

    // ---------- elements ----------
    const FD = pay.kind === "fade" ? 1.2 : 0;   // fade: let the last landing be seen first
    const dimAt = (t) => lerp(1, pay.dim, E.inout(win(t, Tp + 0.15 + FD, Tp + 1.05 + FD * 1.4)));
    // beat labels: a tiny soft word beside the station (right of the dot, or left when there is no room)
    beats.forEach((b) => { if (!b.label) return; const [x, y] = lay.st[b.step], right = x + D + 20 + HL.estW(b.label, F.label) < F.safe.x1 - 10;
      lay.els.push({ k: b.step, shape: "text", a: { x: right ? x + D + 18 : x - D - 18, y: y + (F.wide ? 14 : 10), s: b.label, size: F.label, anchor: right ? "start" : "end" }, soft: true, mode: "fade" }); });
    const els = lay.els.map((el) => {
      const cls = el.fill ? (el.soft ? "hl-softf" : "hl-fgf") : el.soft ? "hl-soft" : "hl-fg";
      let node;
      if (el.shape === "rect") node = mk("rect", elG, { x: f(el.a.x), y: f(el.a.y), width: f(el.a.w), height: f(el.a.h) });
      else if (el.shape === "circle") node = mk("circle", elG, { cx: f(el.a.cx), cy: f(el.a.cy), r: f(el.a.r) });
      else if (el.shape === "text") { node = mk("text", elG, { x: f(el.a.x), y: f(el.a.y), "text-anchor": el.a.anchor || "middle", "font-size": el.a.size || 30, class: "hl-label" }); node.textContent = el.a.s; }
      else node = mk("path", elG, { d: dOf(el.pts || (el.morph && el.morph(0).pts) || [[0, 0]], el.closed) });
      node.setAttribute("class", (node.getAttribute("class") || "") + " " + cls);
      if (!el.fill && el.shape !== "text") { node.setAttribute("stroke-width", f(LW * (el.soft ? 0.85 : 1) * (el.w || 1))); if (el.dash) node.setAttribute("stroke-dasharray", el.dash); }
      const drawMode = el.mode === "draw" && !el.dash && !el.fill && el.shape !== "text";
      if (drawMode) { node.setAttribute("pathLength", 1); node.setAttribute("stroke-dasharray", "1 1"); }
      // reveal window
      let w0, w1;
      if (el.k < 0) { w0 = 0.03 + (el.iv || 0) * 0.08; w1 = w0 + (el.mode === "fade" ? 0.9 : 0.85); }
      else { const r = rev[el.k]; if (el.sync) { w0 = r.m0; w1 = r.m1; } else { w0 = r.t0; w1 = r.t0 + (el.mode === "grow" ? 0.5 : el.mode === "drop" ? 0.5 : el.mode === "pop" ? 0.4 : 0.6); } }
      const g0 = el.gone != null ? reach[el.gone] - 0.05 : 1e9;
      let cx = FW / 2, cy = FH / 2; if (el.shape === "circle") { cx = el.a.cx; cy = el.a.cy; } else if (el.shape === "rect") { cx = el.a.x + el.a.w / 2; cy = el.a.y + el.a.h / 2; } else if (el.pts) { cx = el.pts.reduce((s, p) => s + p[0], 0) / el.pts.length; cy = el.pts.reduce((s, p) => s + p[1], 0) / el.pts.length; }
      return { el, node, drawMode, w0, w1, g0, cx, cy };
    });
    function drawEls(t, s) {
      const dim = dimAt(t);
      for (const E2 of els) {
        const { el, node } = E2;
        let p = win(t, E2.w0, E2.w1);
        if (loopOn && t > Tr0 && el.k > 0) p *= clamp(s - el.k + 1);
        const gone = win(t, E2.g0, E2.g0 + 0.45);
        let op = (el.op == null ? 1 : el.op) * (1 - gone) * dim;
        if (el.morph) {
          const m = el.morph(s);
          if (m.pts) set(node, "d", dOf(m.pts, el.closed));
          if (m.a) for (const k in m.a) set(node, k, f(m.a[k]));
          if (m.op != null) op *= m.op;
        }
        if (E2.drawMode) { const pe = el.sync ? p : E.inout(p); set(node, "stroke-dashoffset", f(1 - pe)); op *= pe > 0.002 ? 1 : 0; }
        else if (el.mode === "grow") { const pe = E.out(p), h = el.a.h * pe; set(node, "y", f(el.a.y + el.a.h - h)); set(node, "height", f(Math.max(0, h))); op *= pe > 0.002 ? 1 : 0; }
        else if (el.mode === "drop") { const pe = E.back(p); set(node, "transform", `translate(0 ${f(-(1 - pe) * 240)})`); op *= clamp(p * 2.5); }
        else if (el.mode === "pop") { const sc = E.back(p); set(node, "transform", `translate(${f(E2.cx)} ${f(E2.cy)}) scale(${f(Math.max(0.001, sc))}) translate(${f(-E2.cx)} ${f(-E2.cy)})`); op *= clamp(p * 2); }
        else op *= E.sine(p);
        set(node, "opacity", f(clamp(op, 0, 1)));
      }
    }

    // ---------- the dot ----------
    const dot = mk("circle", dotG, { cx: 0, cy: 0, r: D, class: "hl-dot" });
    const rip = Array.from({ length: 4 }, () => mk("circle", ripG, { r: D + 3, fill: "none", "stroke-width": 3, class: "hl-fg", opacity: 0 }));
    const ripples = [];
    mot.forEach((m, i) => {
      ripples.push({ t: m.t1, s: m.to, a: m.kind === "appear" ? 0.9 : 0.55, g: m.kind === "appear" ? 3.2 : 2.4 });
      if (dotC.idle === "ripple") { const nx = mot[i + 1] ? mot[i + 1].t0 - 0.4 : (pay.kind === "none" ? TOTAL - 0.4 : Tp - 0.1); for (let t = m.t1 + 1.7; t < nx; t += 2.4) ripples.push({ t, s: m.to, a: 0.28, g: 2.6 }); }
    });
    if (pay.kind === "fade" || pay.kind === "loop" || pay.kind === "none") for (let t = Tp + 2.3; t < TOTAL - 0.6; t += 2.4) ripples.push({ t, s: -1, a: 0.24, g: 2.6 });
    const fadeTarget = F.fade.dot;

    function dotPos(t) {
      // returns world x, y, sx, sy, alpha
      let x = lay.st[mot[0].to][0], y = lay.st[mot[0].to][1], sx = 1, sy = 1, a = 1, settled = -1;
      const m0 = mot[0];
      if (t < m0.t0) return { x, y, sx: 0.001, sy: 0.001, a: 0 };
      for (const m of mot) {
        if (t < m.t0 - 0.08) break;
        const [x0, y0] = lay.st[m.from], [x1, y1] = lay.st[m.to], u = win(t, m.t0, m.t1);
        if (m.kind === "appear") { const k = win(t, m.t0, m.t1); const sc = k < 0.4 ? lerp(0, 2.1, E.out(k / 0.4)) : lerp(2.1, 1, E.inout((k - 0.4) / 0.6)); x = x1; y = y1; sx = sy = sc; a = 1; settled = m.t1; continue; }
        if (t < m.t0) { if (m.kind === "hop") { sx = 1.18; sy = 0.78; } x = x0; y = y0; continue; } // crouch before take-off
        if (t < m.t1) {
          if (m.kind === "hop") { x = lerp(x0, x1, u); const h = m.h + Math.abs(y0 - y1) / 2; y = lerp(y0, y1, u) - 4 * u * (1 - u) * h; sx = 0.9; sy = 1.12; }
          else if (m.kind === "drop") { x = x1; y = lerp(y1 - 320, y1, E.in(u)); a = clamp(u * 3); sx = 0.92; sy = 1.1; }
          else if (m.seg) { const k = E.inout(u) * (m.seg.length - 1), j = Math.floor(k), r = k - j, p = m.seg[j], q = m.seg[Math.min(m.seg.length - 1, j + 1)]; x = lerp(p[0], q[0], r); y = lerp(p[1], q[1], r); }
          else if (m.kind !== "stay") { const k = E.inout(u); x = lerp(x0, x1, k); y = lerp(y0, y1, k); }
          else { x = x1; y = y1; }
          settled = -1;
        } else { x = x1; y = y1; settled = m.t1; if (m.kind === "hop" || m.kind === "drop") { const k = t - m.t1; if (k < 0.06) { sx = 1.22; sy = 0.74; } else if (k < 0.3) { const e = E.back((k - 0.06) / 0.24); sx = lerp(1.22, 1, e); sy = lerp(0.74, 1, e); } else { sx = sy = 1; } } else sx = sy = 1; }
      }
      if (settled > 0 && t > settled + 0.3 && dotC.idle !== "none") { const br = 1 + 0.03 * Math.sin(((t - settled) * Math.PI * 2) / 2.6); sx *= br; sy *= br; }
      if (loopOn && t > Tr0) { const s = sAt(t), p = stAt(s); x = p[0]; y = p[1]; }
      return { x, y, sx, sy, a };
    }

    // ---------- camera: drift + follow + per-beat keys; world → screen = Cs + (w − V)·s ----------
    const Cs = [(C.box.x0 + C.box.x1) / 2, (C.box.y0 + C.box.y1) / 2];
    const keys = [{ t: 0, zm: 1, f: cam.follow, dx: 0, dy: 0 }];
    mot.forEach((m) => { const c = m.b.cam; if (c) { const p = keys[keys.length - 1]; keys.push({ t: m.t1, zm: c.zoom ?? p.zm, f: c.follow ?? p.f, dx: c.dx ?? p.dx, dy: c.dy ?? p.dy }); } });
    const camAt = (t) => {
      let k = keys[0];
      for (let i = 1; i < keys.length; i++) { const a = keys[i - 1], b = keys[i], u = E.inout(win(t, b.t - 0.9, b.t + 0.6)); if (u <= 0) break; k = { zm: lerp(a.zm, b.zm, u), f: lerp(a.f, b.f, u), dx: lerp(a.dx, b.dx, u), dy: lerp(a.dy, b.dy, u) }; }
      const prog = t / TOTAL, amt = cam.amt;
      let s = k.zm * (cam.drift === "in" ? 1 + amt * prog : cam.drift === "out" ? 1 + amt * (1 - prog) : 1);
      const fp = stAt(sAt(t));
      const vx = lerp(Cs[0], fp[0], k.f) - k.dx, vy = lerp(Cs[1], fp[1], k.f) - k.dy + (cam.drift === "up" ? -amt * 900 * (FH / 1920) * prog : cam.drift === "down" ? amt * 900 * (FH / 1920) * prog : 0);
      return { s, vx, vy };
    };
    const toScreen = (c, x, y) => [Cs[0] + (x - c.vx) * c.s, Cs[1] + (y - c.vy) * c.s];
    const toWorld = (c, X, Y) => [c.vx + (X - Cs[0]) / c.s, c.vy + (Y - Cs[1]) / c.s];

    // ---------- payoff (in world space, sized to fit the safe area at the payoff camera) ----------
    const P0 = lay.pay || lay.st[last.to];
    const cP = camAt(TOTAL), rr = pay.fit / Math.max(cP.s, 1);
    const PO = { kind: pay.kind };
    if (pay.kind === "orbit") {
      PO.arcs = Array.from({ length: 40 }, (_, i) => { const a0 = -Math.PI / 2 + (i / 40) * Math.PI * 2, a1 = a0 + (Math.PI * 2 / 40) * 0.42; return mk("path", payG, { d: `M${f(P0[0] + rr * Math.cos(a0))},${f(P0[1] + rr * Math.sin(a0))}A${f(rr)},${f(rr)} 0 0 1 ${f(P0[0] + rr * Math.cos(a1))},${f(P0[1] + rr * Math.sin(a1))}`, class: "hl-acc", "stroke-width": 2, opacity: 0 }); });
      PO.ring = mk("ellipse", payG, { cx: f(P0[0]), cy: f(P0[1]), rx: f(rr * 1.2), ry: f(rr * 0.29), class: "hl-soft", "stroke-width": 2, pathLength: 1, "stroke-dasharray": "1 1", "stroke-dashoffset": 1, opacity: 0 });
    }
    if (pay.kind === "burst") {
      PO.pulses = [0, 1, 2].map(() => mk("circle", payG, { cx: f(P0[0]), cy: f(P0[1]), r: 10, class: "hl-acc", "stroke-width": 2.4, opacity: 0 }));
      PO.rays = Array.from({ length: 16 }, () => mk("line", payG, { class: "hl-acc", "stroke-width": 2.4, opacity: 0 }));
    }
    if (pay.kind === "orbit" || pay.kind === "burst") {
      const n = pay.sparks, ph = rnd(77) * 0.5;
      PO.sparks = Array.from({ length: n }, (_, i) => ({ a: (i / n) * Math.PI * 2 + (i % 2) * 0.12 + ph, d: rr * (0.92 + (i % 4) * 0.11), el: mk("circle", payG, { r: i % 3 ? 4 : 6, class: "hl-accf", opacity: 0 }) }));
      PO.pulse = mk("circle", payG, { cx: f(P0[0]), cy: f(P0[1]), r: D + 3, class: "hl-fg", "stroke-width": 3, opacity: 0 });
    }
    if (pay.kind === "fade") PO.under = mk("line", fixG, { x1: F.fade.under[0], y1: F.fade.under[2], x2: F.fade.under[1], y2: F.fade.under[2], class: "hl-soft", "stroke-width": 2, pathLength: 1, "stroke-dasharray": "1 1", "stroke-dashoffset": 1, opacity: 0 });
    function drawPayoff(t) {
      const k = t - Tp;
      if (PO.pulse) { const u = win(t, Tp, Tp + 0.8); set(PO.pulse, "opacity", f(u > 0 && u < 1 ? 0.9 * (1 - u) : 0)); set(PO.pulse, "r", f((D + 3) * lerp(1, 4.2, E.out(u)))); }
      if (PO.arcs) { const u = win(t, Tp + 0.05, Tp + 0.85), rot = Math.max(0, k) * 18; PO.arcs.forEach((a, i) => set(a, "opacity", u * 40 > i ? 1 : 0)); set(payG, "transform", ""); PO.arcs.forEach((a) => set(a, "transform", `rotate(${f(rot)} ${f(P0[0])} ${f(P0[1])})`));
        const v = win(t, Tp + 0.25, Tp + 1.15); set(PO.ring, "stroke-dashoffset", f(1 - E.inout(v))); set(PO.ring, "opacity", v > 0.002 ? 1 : 0); }
      if (PO.pulses) PO.pulses.forEach((c, i) => { const u = win(t, Tp + i * 0.18, Tp + i * 0.18 + 1.1); set(c, "r", f(lerp(D, rr * 1.25, E.out(u)))); set(c, "opacity", f(u > 0 && u < 1 ? 0.8 * (1 - u) : 0)); });
      if (PO.rays) PO.rays.forEach((ln, i) => { const a = (i / 16) * Math.PI * 2 + Math.max(0, k) * 0.1, out = E.out(win(t, Tp + 0.05, Tp + 0.55)), settle = E.inout(win(t, Tp + 0.6, Tp + 1.4)), r0 = lerp(rr * 0.5, rr * 0.82, settle), r1 = lerp(rr * 0.5, rr * (1 + (i % 2) * 0.12), out) - settle * rr * 0.04;
        set(ln, "x1", f(P0[0] + r0 * Math.cos(a))); set(ln, "y1", f(P0[1] + r0 * Math.sin(a))); set(ln, "x2", f(P0[0] + Math.max(r0, r1) * Math.cos(a))); set(ln, "y2", f(P0[1] + Math.max(r0, r1) * Math.sin(a))); set(ln, "opacity", f(out > 0 ? lerp(1, 0.55, settle) : 0)); });
      if (PO.sparks) PO.sparks.forEach((s, i) => { const u = E.out(win(t, Tp + 0.05, Tp + 0.75)), d = s.d * u; set(s.el, "cx", f(P0[0] + Math.cos(s.a) * d)); set(s.el, "cy", f(P0[1] + Math.sin(s.a) * d));
        const settle = win(t, Tp + 0.75, Tp + 1.45), tw = 0.85 + 0.15 * Math.sin(t * 2.1 + i); set(s.el, "opacity", f(u > 0 ? lerp(1, i % 3 ? 0.35 : 0.8, settle) * tw : 0)); });
      if (PO.under) { const u = win(t, Tp + 2.7, Tp + 3.5); set(PO.under, "stroke-dashoffset", f(1 - E.inout(u))); set(PO.under, "opacity", u > 0.002 ? 1 : 0); }
      if (th.to) { const u = E.inout(win(t, Tp + 0.1, Tp + 0.9)), key = Math.round(u * 60); if (key !== drawPayoff.k) { drawPayoff.k = key; const c = {}; for (const n of ["bg", "fg", "soft", "acc"]) c[n] = mix(th[n], th.to[n], key / 60); setVars(c); document.body.style.background = c.bg; } }
    }

    // ---------- text: one quiet line per beat, crossfading (never an empty frame) ----------
    const tbox = document.createElement("div"); tbox.id = "hl-text"; stage.appendChild(tbox);
    const lines = beats.map((b, i) => {
      const d = document.createElement("div"); d.className = `hl-line hl-${text.align}`;
      d.innerHTML = "<div>" + esc(b.line).replace(/\[([^\]]+)\]/g, '<span class="em">$1</span>').replace(/\n/g, "<br>") + "</div>";
      d.style.fontSize = text.size + "px"; tbox.appendChild(d);
      const cap = capOf(b.key), tin = i === 0 ? 0 : Math.max(0, (cap ? cap.start : mot[i].t1) - 0.3);
      return { d, pos: b.textPos || text.pos, tin, b };
    });
    lines.forEach((l, i) => { l.tout = lines[i + 1] ? lines[i + 1].tin + 0.15 : 1e9; });
    if (loopOn) lines[0].back = Tr1 - 0.5;
    function drawText(t, dp, c) {
      lines.forEach((l, i) => {
        let a = E.out(win(t, l.tin, l.tin + 0.6)) * (1 - E.inout(win(t, l.tout - 0.45, l.tout))), y = (1 - E.out(win(t, l.tin, l.tin + 0.6))) * 14 - win(t, l.tout - 0.45, l.tout) * 10;
        if (l.back) a = Math.max(a, E.out(win(t, l.back, l.back + 0.5)));
        if (loopOn && i === lines.length - 1) a *= 1 - win(t, Tr1 - 0.8, Tr1 - 0.3);
        let pos = l.pos, top, h, left = F.textLeft, w = F.textW;
        if (pos === "dot") { const [X, Y] = toScreen(c, dp.x, dp.y); const T = F.dotText; w = T.w; h = T.h; left = clamp(X - T.w / 2, T.xMin, T.xMax - T.w); const Ymin = Math.min(Y, ...lay.st.filter((p) => Math.abs(toScreen(c, p[0], p[1])[0] - X) < T.w / 2 + 40).map((p) => toScreen(c, p[0], p[1])[1])); top = clamp(Ymin - D - 70 - h, T.yMin, T.yMax); l.d.style.justifyContent = "flex-end"; }
        else { const B = F.tb[pos] || F.tb.top; top = B.top; h = B.h; l.d.style.justifyContent = ""; }
        if (pay.kind === "fade" && i === lines.length - 1 && t > Tp + 1.2) { const k = win(t, Tp + 1.2, Tp + 1.6), j = win(t, Tp + 2.3, Tp + 2.9), B = F.tb.center;
          if (k < 1 || j <= 0) a *= 1 - E.inout(k); else { a = E.out(j); top = B.top; h = B.h; y = (1 - E.out(j)) * 14; } }
        const st = l.d.style, v = `${f(left)}|${f(top)}|${w}|${f(h)}|${f(a)}|${f(y)}`;
        if (l.v !== v) { l.v = v; st.left = left + "px"; st.top = top + "px"; st.width = w + "px"; st.height = h + "px"; st.opacity = f(a); st.transform = `translateY(${f(y)}px)`; }
      });
    }

    // ---------- draw(t) ----------
    function draw(t) {
      const s = sAt(t), c = camAt(t);
      set(camG, "transform", `translate(${f(Cs[0] - c.vx * c.s)} ${f(Cs[1] - c.vy * c.s)}) scale(${f(c.s)})`);
      drawEls(t, s);
      let dp = dotPos(t);
      if (pay.kind === "fade") { const u = E.inout(win(t, Tp + 1.3, Tp + 2.5)); if (u > 0) { const w = toWorld(c, fadeTarget[0], fadeTarget[1]); dp = Object.assign({}, dp, { x: lerp(dp.x, w[0], u), y: lerp(dp.y, w[1], u) }); } }
      set(dotG, "transform", `translate(${f(dp.x)} ${f(dp.y + D)}) scale(${f(dp.sx)} ${f(dp.sy)}) translate(0 ${-D})`);
      set(dot, "opacity", f(dp.a));
      // ripples
      const act = ripples.filter((r) => t >= r.t && t < r.t + 0.8).slice(-4);
      rip.forEach((c2, i) => { const r = act[i]; if (!r) { set(c2, "opacity", 0); return; } const u = (t - r.t) / 0.8, p = r.s < 0 ? [dp.x, dp.y] : lay.st[r.s];
        set(c2, "cx", f(p[0])); set(c2, "cy", f(p[1])); set(c2, "r", f((D + 3) * lerp(1, r.g, E.out(u)))); set(c2, "opacity", f(r.a * (1 - u))); });
      drawPayoff(t);
      drawText(t, dp, c);
    }
    const clock = {}; let ct = 0;
    Object.defineProperty(clock, "t", { get: () => ct, set: (v) => { ct = v; draw(v); } });
    tl.to(clock, { t: TOTAL, duration: TOTAL, ease: "none" }, 0);
    draw(0);
    if (C.subtitles) M.subtitles({ avTop: null });
    HL.last = { C, mot, Tp, TOTAL };
    return C;
  };
})();
// genhaha:821d400e91b5
