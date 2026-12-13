// lg-kit.js — line-graph engine (templates/line-graph, docs/51): ONE hairline chart on a flat background, ONE line that draws itself
// segment by segment in sync with the voice, ONE huge counting number, an x readout, one caption at a time, a source line,
// milestone dots + halo. All topic data comes from scene.js (window.LG_SCENE) + captions.js; nothing here is topic-specific.
//   LG.build(tl, window.LG_SCENE)      (index.html does it)    load order: gsap, timing.js, captions.js, lg-core.js, lg-icons.js, lg-intros.js, scene.js, lg-kit.js
// Cheap to render: flat fills + SVG strokes only (no filter / blur / blend / mask / clip-path). One setter-driven clock calls draw(t) on
// every seek; everything is a pure function of t (cached setAttribute). No Math.random / Date.
(function () {
  const NS = "http://www.w3.org/2000/svg";
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), lerp = (a, b, k) => a + (b - a) * k;
  const E = { out: (p) => 1 - Math.pow(1 - p, 3), out2: (p) => 1 - (1 - p) * (1 - p), inout: (p) => (p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2), sine: (p) => 0.5 - 0.5 * Math.cos(Math.PI * p), back: (p) => { const c1 = 1.7, c3 = c1 + 1; return 1 + c3 * Math.pow(p - 1, 3) + c1 * Math.pow(p - 1, 2); } };
  const f1 = (n) => (Math.round(n * 10) / 10).toString();

  function build(tl, S0) {
    const C = window.LGC; C.fit(); const L = C.L, F = C.F, root = document.getElementById("root"), TOTAL = parseFloat(root.dataset.duration);
    const CAP = window.CAPTIONS || [], TT = window.TTS_TIMING || null;
    const chk = C.check(S0, CAP, TT, TOTAL, window.LG_SCHEMA || null);
    chk.warnings.forEach((w) => console.warn(`[lg] ${w.path}: ${w.msg} → ${w.fix}`));
    if (chk.errors.length) throw new Error("scene.js: " + chk.errors.map((e) => `${e.path}: ${e.msg} → ${e.fix}`).join(" | "));
    const S = chk.S, plan = chk.plan, MS = plan.filter((p) => p.i != null), TB = C.timebase(CAP, TT, TOTAL);
    const th = Object.assign({}, C.THEMES[S.theme]); if (S.accent) { th.line = S.accent; if (S.theme === "accent") th.band = S.accent; }
    document.body.style.background = th.bg; root.style.background = th.bg;
    const stage = document.getElementById("stage"); stage.innerHTML = ""; stage.style.background = th.bg;
    const div = (id, css) => { const e = document.createElement("div"); e.id = id; e.className = "lg-" + id; Object.assign(e.style, css || {}); stage.appendChild(e); return e; };
    const mk = (tag, parent, a = {}) => { const e = document.createElementNS(NS, tag); for (const k in a) e.setAttribute(k, a[k]); parent.appendChild(e); return e; };
    const set = (el, k, v) => { const c = el.__c || (el.__c = {}); v = String(v); if (c[k] !== v) { c[k] = v; el.setAttribute(k, v); } };
    const css = (el, k, v) => { const c = el.__s || (el.__s = {}); if (c[k] !== v) { c[k] = v; el.style[k] = v; } };

    // ---------- text layers ----------
    const lab = div("lab", { color: th.mute }); lab.textContent = S.title || "";
    const num = div("num", { color: th.fg }); const nPre = document.createElement("span"), nNum = document.createElement("span"), nSuf = document.createElement("span"); num.append(nPre, nNum, nSuf);
    const rd = div("rd", { color: th.mute }); const rdX = document.createElement("span"), rdC = document.createElement("span"); rdC.className = "cmp"; rdC.style.color = th.cmp; rd.append(rdX, rdC);
    const src = div("src", { color: th.mute }); src.textContent = S.source || "";
    const caps = div("caps"); const capEls = CAP.map((c) => { const e = document.createElement("div"); e.className = "cap"; e.style.color = th.cap; e.textContent = String(c.sub || c.text).replace(/[\[\]]/g, ""); caps.appendChild(e); return e; });
    caps.id = "captions";   // the platform / skill hides the on-screen captions through #captions when the user wants a clean video
    const U = C.unit(S), smallSuf = (U.suffix || "").length > 2;
    let wMax = 0; [...S.y, ...(S.compare ? S.compare.y : [])].forEach((v) => (wMax = Math.max(wMax, C.numW(S, v, L.numSize))));
    const numSize = Math.min(L.numSize, Math.floor(L.numSize * L.numW / Math.max(1, wMax)));
    num.style.fontSize = numSize + "px"; if (smallSuf) { nSuf.style.fontSize = "0.3em"; nSuf.style.fontWeight = "500"; nSuf.style.letterSpacing = "0"; nSuf.style.marginLeft = "0.25em"; }

    // ---------- geometry ----------
    const svg = mk("svg", stage, { width: L.W, height: L.H, viewBox: `0 0 ${L.W} ${L.H}` });
    const N = S.y.length, X = C.xs(S), bars = S.kind === "bars";
    const all = [...S.y, ...(S.compare ? S.compare.y : []), ...(S.refs || []).map((r) => r.y)];
    const ymin = S.ymin != null ? S.ymin : Math.min(0, ...all), ymax0 = S.ymax != null ? S.ymax : Math.max(...all), ymax = ymax0 === ymin ? ymin + 1 : ymax0;
    const px = (i) => bars ? L.X0 + ((i + 0.5) * (L.X1 - L.X0)) / N : L.X0 + (i * (L.X1 - L.X0)) / (N - 1);
    const py = (v) => L.Y0 - ((v - ymin) / (ymax - ymin)) * (L.Y0 - L.Y1);
    const vy = (y) => ymin + ((L.Y0 - y) / (L.Y0 - L.Y1)) * (ymax - ymin);
    // dense samples along a series: [{u, x, y}] — line: Catmull-Rom through every real point; step: hold then rise
    const sample = (vals) => {
      const P = vals.map((v, i) => [px(i), py(v)]), out = [], SEG = 20, tk = (S.smooth != null ? S.smooth : 0.5) / 3;
      for (let i = 0; i < N - 1; i++) {
        if (S.kind === "step") { out.push({ u: i, x: P[i][0], y: P[i][1] }, { u: i + 0.8, x: P[i + 1][0], y: P[i][1] }); continue; }
        const p0 = P[Math.max(0, i - 1)], p1 = P[i], p2 = P[i + 1], p3 = P[Math.min(N - 1, i + 2)];
        const c1 = [p1[0] + (p2[0] - p0[0]) * tk, p1[1] + (p2[1] - p0[1]) * tk], c2 = [p2[0] - (p3[0] - p1[0]) * tk, p2[1] - (p3[1] - p1[1]) * tk];
        for (let k = 0; k < SEG; k++) { const s = k / SEG, a = (1 - s) ** 3, b = 3 * (1 - s) ** 2 * s, c = 3 * (1 - s) * s * s, d = s ** 3; out.push({ u: i + s, x: a * p1[0] + b * c1[0] + c * c2[0] + d * p2[0], y: a * p1[1] + b * c1[1] + c * c2[1] + d * p2[1] }); }
      }
      out.push({ u: N - 1, x: P[N - 1][0], y: P[N - 1][1] });
      return out;
    };
    const at = (sm, u) => { let a = 0, b = sm.length - 1; if (u <= sm[0].u) return sm[0]; if (u >= sm[b].u) return sm[b]; while (b - a > 1) { const m = (a + b) >> 1; if (sm[m].u <= u) a = m; else b = m; } const k = (u - sm[a].u) / (sm[b].u - sm[a].u || 1); return { u, x: lerp(sm[a].x, sm[b].x, k), y: lerp(sm[a].y, sm[b].y, k), j: a }; };
    const partial = (sm, u) => { const e = at(sm, u); let d = `M${f1(sm[0].x)},${f1(sm[0].y)}`; for (let j = 1; j < sm.length && sm[j].u < u; j++) d += `L${f1(sm[j].x)},${f1(sm[j].y)}`; return { d: d + `L${f1(e.x)},${f1(e.y)}`, e }; };
    const SM = sample(S.y), SC = S.compare ? sample(S.compare.y) : null;

    // ---------- progress: u(t) along x, from the beats ----------
    const uAt = (t) => { let u = MS.length && MS[0].from != null ? MS[0].from : 0; for (const p of MS) { if (t < p.s) return u; if (t < p.e) return lerp(p.from, p.i, E.sine((t - p.s) / (p.e - p.s))); u = p.i; } return u; };
    const tAtU = (i) => { for (const p of MS) if (i <= p.i && i >= p.from) { if (p.i === p.from) return p.e; return p.s + (Math.acos(1 - 2 * clamp((i - p.from) / (p.i - p.from))) / Math.PI) * (p.e - p.s); } return MS.length ? MS[MS.length - 1].e : 0.5; };
    const first = MS[0], last = MS[MS.length - 1], firstShot = plan[0] ? TB.shots[plan[0].shot] : TB.video;
    const tStart = plan.length ? plan[0].t0 : 0;

    // ---------- static chart: grid, base, ticks ----------
    const plotWrap = mk("svg", svg, { x: L.plotX, y: L.Y1 - 80, width: L.plotW, height: L.Y0 - L.Y1 + 120, viewBox: `${L.plotX} ${L.Y1 - 80} ${L.plotW} ${L.Y0 - L.Y1 + 120}`, overflow: "hidden" });
    const zoom = mk("g", plotWrap);
    const NSS = { "vector-effect": "non-scaling-stroke" };
    const bandL = mk("g", zoom), refL = mk("g", zoom), gridL = mk("g", zoom), areaL = mk("g", zoom), barL = mk("g", zoom), cmpL = mk("g", zoom), lineL = mk("g", zoom), dotL = mk("g", zoom), noteL = mk("g", zoom);
    const grids = [];
    for (let j = 1; j <= (S.grid | 0); j++) grids.push({ el: mk("line", gridL, { x1: L.X0, x2: L.X0, y1: f1(L.Y0 - (j / S.grid) * (L.Y0 - L.Y1)), y2: f1(L.Y0 - (j / S.grid) * (L.Y0 - L.Y1)), stroke: th.grid, "stroke-width": 2, ...NSS }), d: 0.16 + j * 0.06 });
    const base = mk("line", gridL, { x1: L.X0, x2: L.X0, y1: L.Y0, y2: L.Y0, stroke: th.fg, "stroke-width": 2, ...NSS });
    // ticks
    let tickIdx = [];
    if (Array.isArray(S.ticks)) tickIdx = S.ticks.map((v) => C.indexOf(S, v));
    else if (S.ticks === "milestones") tickIdx = MS.map((p) => p.i);
    else if (S.ticks !== "none") {
      const fm = C.xfmt(S);
      if (fm === "year") { const span = X[N - 1] - X[0], st = [1, 2, 5, 10, 20, 25, 50, 100].find((s) => span / s <= L.maxTicks) || 100; for (let i = 0; i < N; i++) if ((X[i] - X[0]) % st === 0) tickIdx.push(i); if (tickIdx[tickIdx.length - 1] !== N - 1) { if (X[N - 1] - X[tickIdx[tickIdx.length - 1]] < st * 0.6) tickIdx.pop(); tickIdx.push(N - 1); } }
      else { const st = Math.max(1, Math.ceil(N / (fm === "month" ? 12 : 7))); for (let i = 0; i < N; i += st) tickIdx.push(i); }
    }
    const tickL = mk("g", svg), ticks = tickIdx.map((i, j) => { const x = px(i), anchor = x > L.X1 - 35 ? "end" : x < L.X0 + 30 && !bars ? "start" : "middle"; const e = mk("text", tickL, { x: anchor === "end" ? L.X1 : anchor === "start" ? L.X0 - 4 : f1(x), y: L.tickY, "text-anchor": anchor, "font-family": "Kanit", "font-size": F(28), fill: th.mute, opacity: 0 }); e.textContent = C.xLabel(S, i); return { e, i, d: 0.2 + j * 0.05 }; });

    // ---------- bands · refs · notes ----------
    const step = bars ? (L.X1 - L.X0) / N : (L.X1 - L.X0) / (N - 1);
    const bands = (S.bands || []).map((b) => { const a = C.indexOf(S, b.from), z = C.indexOf(S, b.to), x0 = Math.max(L.X0, px(Math.min(a, z)) - (a === z || bars ? step / 2 : 0)), x1 = Math.min(L.X1, px(Math.max(a, z)) + (a === z || bars ? step / 2 : 0));
      const g = mk("g", bandL, { opacity: 0 }); mk("rect", g, { x: f1(x0), y: L.Y1 - 72, width: f1(Math.max(6, x1 - x0)), height: L.Y0 - L.Y1 + 72, fill: th.band, "fill-opacity": th.bandA });
      if (b.label) { const t = mk("text", g, { x: f1(Math.min(Math.max((x0 + x1) / 2, L.X0 + C.estW(b.label, F(26)) / 2), L.X1 - C.estW(b.label, F(26)) / 2)), y: L.Y1 - 36, "text-anchor": "middle", "font-family": "Kanit", "font-weight": 500, "font-size": F(26), fill: th.mute }); t.textContent = b.label; }
      return { g, at: b.at != null ? TB.T(b.at, TB.video) : tAtU(Math.min(a, z)) - 0.3, out: b.out != null ? TB.T(b.out, TB.video) : 1e9 }; });
    const refs = (S.refs || []).map((r) => { const y = py(r.y), g = mk("g", refL, { opacity: 0 }); const ln = mk("line", g, { x1: L.X0, x2: L.X0, y1: f1(y), y2: f1(y), stroke: th.axis, "stroke-width": 2, "stroke-dasharray": "6 9", ...NSS });
      // label on the side where the main series is farther from the reference line (rising data → left, falling → right)
      const lw = C.estW(r.label || "", F(26)) + 20, gapAt = (x0, x1) => Math.min(...S.y.map((v, i) => (px(i) >= x0 && px(i) <= x1 ? Math.abs(py(v) - (y - 20)) : 1e9)));
      const right = r.side ? r.side === "right" : gapAt(L.X1 - lw, L.X1) > gapAt(L.X0, L.X0 + lw);
      if (r.label) { const t = mk("text", g, { x: right ? L.X1 : L.X0 + 4, y: f1(y - 12), "text-anchor": right ? "end" : "start", "font-family": "Kanit", "font-weight": 500, "font-size": F(26), fill: th.mute }); t.textContent = r.label; }
      return { g, ln, at: r.at != null ? TB.T(r.at, TB.video) : 0.6 }; });
    const notes = (S.notes || []).map((n) => { const i = C.indexOf(S, n.x), x = px(i), y = py(S.y[i]), cy = S.compare ? py(S.compare.y[i]) : null, up = n.side ? n.side === "up" : cy != null && cy < y && y - cy < 140 ? false : cy != null && cy > y && cy - y < 140 ? true : y > L.Y1 + 110, y2 = up ? y - F(64) : y + F(64), g = mk("g", noteL, { opacity: 0 });
      mk("line", g, { x1: f1(x), x2: f1(x), y1: f1(y + (up ? -F(16) : F(16))), y2: f1(y2), stroke: th.mute, "stroke-width": 2, ...NSS });
      const w = C.estW(n.text, F(28)), tx = Math.min(Math.max(x, L.X0 + w / 2), L.X1 - w / 2), t = mk("text", g, { x: f1(tx), y: f1(up ? y2 - F(12) : y2 + F(32)), "text-anchor": "middle", "font-family": "Kanit", "font-weight": 500, "font-size": F(28), fill: th.fg }); t.textContent = n.text;
      return { g, at: n.at != null ? TB.T(n.at, TB.video) : tAtU(i), out: n.out != null ? TB.T(n.out, TB.video) : 1e9 }; });

    // ---------- series ----------
    const lineW = S.lineWidth || 6;
    const glow = th.glow ? mk("path", lineL, { fill: "none", stroke: th.line, "stroke-width": 20, "stroke-opacity": th.glow, "stroke-linecap": "round", "stroke-linejoin": "round", ...NSS }) : null;
    const area = S.kind === "area" ? mk("path", areaL, { fill: th.line, "fill-opacity": th.glow ? 0.14 : 0.1, stroke: "none" }) : null;
    const line = bars ? null : mk("path", lineL, { fill: "none", stroke: th.line, "stroke-width": lineW, "stroke-linecap": "round", "stroke-linejoin": "round", ...NSS });
    const cmp = SC ? mk("path", cmpL, { fill: "none", stroke: th.cmp, "stroke-width": 4, "stroke-linecap": "round", "stroke-dasharray": S.compare.dash === false ? "none" : "2 12", ...NSS }) : null;
    const cmpTip = SC ? mk("circle", cmpL, { r: 7, fill: th.cmp, opacity: 0 }) : null;
    const cmpLab = SC ? mk("text", cmpL, { "font-family": "Kanit", "font-weight": 500, "font-size": F(28), fill: th.cmp, opacity: 0 }) : null; if (cmpLab) cmpLab.textContent = S.compare.name || "";
    const barEls = bars ? S.y.map((v, i) => mk("rect", barL, { x: f1(px(i) - step * 0.31), width: f1(step * 0.62), y: L.Y0, height: 0, fill: th.bar })) : [];
    const msSet = new Set(MS.map((p) => p.i));
    const dots = MS.map((p) => ({ p, el: mk("circle", dotL, { cx: f1(px(p.i)), cy: f1(py(S.y[p.i])), r: 7, fill: th.line, opacity: 0 }), halo: mk("circle", dotL, { cx: f1(px(p.i)), cy: f1(py(S.y[p.i])), r: 13, fill: th.line, opacity: 0 }) }));
    const tip = bars ? null : mk("circle", dotL, S.tip === "solid" ? { r: 12, fill: th.line, opacity: 0 } : { r: 13, fill: th.line, stroke: th.bg, "stroke-width": 5, opacity: 0 });

    // ---------- payoff ----------
    const pay = S.payoff || { mode: "none" }, payAt = pay.at != null ? TB.T(pay.at, TB.video) : (last ? last.e : TOTAL - 2) + 0.45;
    const PI = pay.x != null && C.indexOf(S, pay.x) >= 0 ? C.indexOf(S, pay.x) : last ? last.i : N - 1, PL = [px(PI), py(S.y[PI])];
    const drop = pay.mode === "drop" ? mk("line", zoom, { x1: f1(PL[0]), x2: f1(PL[0]), y1: f1(PL[1] + 22), y2: f1(PL[1] + 22), stroke: th.fg, "stroke-width": 2, "stroke-dasharray": "3 9", opacity: 0, ...NSS }) : null;
    let dropLab = null; if (drop && last) { dropLab = mk("text", svg, { x: PL[0] > L.X1 - 35 ? L.X1 : f1(PL[0]), y: L.tickY, "text-anchor": PL[0] > L.X1 - 35 ? "end" : "middle", "font-family": "Kanit", "font-weight": 600, "font-size": F(30), fill: th.fg, opacity: 0 }); dropLab.textContent = C.xLabel(S, PI); }
    let ratio = null;
    if (pay.mode === "ratio" && first && last && first !== last) {
      const va = S.y[first.i], vb = S.y[last.i], r = vb / (va || 1), A = [px(first.i), py(va)];
      const fill = (s) => String(s).replace("{ratio}", (r >= 1 ? r : 1 / r).toLocaleString("en-US", { maximumFractionDigits: (r >= 1 ? r : 1 / r) >= 10 ? 0 : 1 })).replace("{pct}", Math.round(Math.abs(1 - r) * 100)).replace("{first}", C.fmtStr(S, va)).replace("{last}", C.fmtStr(S, vb)).replace("{delta}", C.fmtStr(S, Math.abs(vb - va))).replace("{from}", C.xLabel(S, first.i)).replace("{to}", C.xLabel(S, last.i));
      const txt = fill(pay.text || (r >= 1 ? "×{ratio}" : "−{pct}%")), sub = fill(pay.sub || "{from} → {to}"), rising = vb >= va;
      const g = mk("g", svg, { opacity: 0 }), conn = mk("path", g, { d: `M${f1(A[0])},${f1(A[1])} L${f1(PL[0])},${f1(PL[1])}`, fill: "none", stroke: th.mute, "stroke-width": 2, "stroke-opacity": 0.7, pathLength: 1 });
      const lx = rising ? L.X0 + 10 : L.X1, ly = L.Y1 + F(70), an = rising ? "start" : "end";
      const tt = mk("text", g, { x: lx, y: ly, "text-anchor": an, "font-family": "Kanit", "font-weight": 600, "font-size": F(72), fill: th.line }); tt.textContent = txt;
      const ts = mk("text", g, { x: lx, y: ly + F(46), "text-anchor": an, "font-family": "Kanit", "font-weight": 400, "font-size": F(30), fill: th.mute }); ts.textContent = sub;
      ratio = { g, conn };
    }
    let zoomLab = null; if (pay.mode === "zoom" && pay.text) { zoomLab = mk("text", svg, { x: L.X0, y: L.Y1 - 10, "font-family": "Kanit", "font-weight": 600, "font-size": F(40), fill: th.line, opacity: 0 }); zoomLab.textContent = pay.text; }

    // ---------- intro recipe (lg-intros.js) ----------
    const I = S.intro || { mode: "none" }, introG = mk("g", svg, { opacity: 0 });
    const icon = (name, x, y, size, colour) => { const g = mk("g", introG, { color: colour, fill: "none", stroke: "currentColor", "stroke-width": 2, "stroke-linecap": "round", "stroke-linejoin": "round" }); g.innerHTML = (window.LG_ICONS || {})[name] || window.LG_ICONS.figure; return g; };
    const iAt = I.at != null ? TB.T(I.at, firstShot) : Math.max(0.15, tStart - 0.2);
    const iOn = I.on_at != null ? TB.T(I.on_at, firstShot) : first && first.i === 0 ? first.count : firstShot.t0 + (firstShot.said - firstShot.t0) * 0.5;
    const second = MS.find((p) => p.i !== (first && first.from)) || null;
    const iOut = I.out != null ? TB.T(I.out, firstShot) : second ? second.s - 0.55 : firstShot.said + 0.6;
    const recipe = (window.LGI[I.mode] || window.LGI.none)({ g: introG, S, I, th, L, C, mk, set, icon, times: { at: iAt, on: iOn, out: iOut, first: firstShot }, rnd: C.rnd((S.seed || 1) * 13 + 5), F, E, clamp, lerp, target: first ? first.i : 0 });

    // ---------- the clock: everything below is a pure function of t ----------
    const landT = MS.map((p) => p.e);
    function draw(t) {
      // chrome
      css(lab, "opacity", String(clamp((t - 0.1) / 0.5))); css(lab, "transform", `translateY(${(10 * (1 - E.out2(clamp((t - 0.1) / 0.5)))).toFixed(1)}px)`);
      css(num, "opacity", String(clamp((t - 0.2) / 0.4))); css(src, "opacity", String(clamp((t - 0.4) / 0.6)));
      const gx = (d) => f1(L.X0 + (L.X1 - L.X0) * E.out(clamp((t - d) / 0.5)));
      set(base, "x2", gx(0.1)); grids.forEach((g) => set(g.el, "x2", gx(g.d)));
      const zOut = pay.mode === "zoom" ? 1 - clamp((t - payAt) / 0.4) : 1;
      ticks.forEach((k) => set(k.e, "opacity", (clamp((t - k.d) / 0.3) * (dropLab && k.i === PI ? 1 - clamp((t - payAt) / 0.3) : 1) * zOut).toFixed(3)));
      bands.forEach((b) => set(b.g, "opacity", (clamp((t - b.at) / 0.5) * (1 - clamp((t - b.out) / 0.4)) * zOut).toFixed(3)));
      refs.forEach((r) => { set(r.g, "opacity", (clamp((t - r.at) / 0.3) * zOut).toFixed(3)); set(r.ln, "x2", f1(L.X0 + (L.X1 - L.X0) * E.out(clamp((t - r.at) / 0.7)))); });
      notes.forEach((n) => set(n.g, "opacity", (clamp((t - n.at) / 0.35) * (1 - clamp((t - n.out) / 0.35)) * zOut).toFixed(3)));
      // intro
      set(introG, "opacity", (clamp((t - iAt) / 0.5) * (1 - clamp((t - iOut) / 0.5))).toFixed(3)); if (t < iOut + 0.6) recipe.draw(t);
      // line
      const u = uAt(t), started = t >= tStart, lp = partial(SM, u), e = lp.e;
      if (line) { set(line, "d", lp.d); set(line, "opacity", started ? 1 : 0); if (glow) { set(glow, "d", lp.d); set(glow, "opacity", started ? 1 : 0); } }
      if (area) { set(area, "d", lp.d + `L${f1(e.x)},${L.Y0}L${f1(SM[0].x)},${L.Y0}Z`); set(area, "opacity", started ? 1 : 0); }
      if (tip) { set(tip, "cx", f1(e.x)); set(tip, "cy", f1(e.y)); set(tip, "opacity", clamp((t - tStart) / 0.2)); }
      barEls.forEach((b, i) => { const p = i === 0 ? clamp((t - tStart) / 0.4) : E.out(clamp(u - (i - 1))), h = (L.Y0 - py(S.y[i])) * p, landed = msSet.has(i) && dots.find((d) => d.p.i === i && t >= d.p.e);
        set(b, "y", f1(L.Y0 - Math.max(0, h))); set(b, "height", f1(Math.max(0, h))); set(b, "fill", landed || (u > i - 1 && u <= i + 0.02 && p > 0 && t < (last ? last.e : 1e9)) ? th.line : th.bar); });
      if (cmp) { const cp = partial(SC, u); set(cmp, "d", cp.d); set(cmpTip, "cx", f1(cp.e.x)); set(cmpTip, "cy", f1(cp.e.y)); const iv = 1 - clamp((t - iAt) / 0.3) * (1 - clamp((t - iOut) / 0.5)); set(cmp, "opacity", started ? Math.max(0.15, iv).toFixed(3) : 0); set(cmpTip, "opacity", (clamp((t - tStart) / 0.3) * iv).toFixed(3));
        const farR = cp.e.x > L.X0 + 0.7 * (L.X1 - L.X0), above = cp.e.y < e.y, lx = farR ? cp.e.x - 16 : cp.e.x + 16; set(cmpLab, "x", f1(lx)); set(cmpLab, "y", f1(above ? cp.e.y - 22 : cp.e.y + F(44))); set(cmpLab, "text-anchor", farR ? "end" : "start"); set(cmpLab, "opacity", (clamp((t - tStart - 0.3) / 0.4) * iv).toFixed(3)); }
      dots.forEach((d) => { set(d.el, "opacity", clamp((t - d.p.e) / 0.2)); const q = clamp((t - d.p.e) / 0.7); set(d.halo, "r", f1(13 + 47 * E.out2(q))); set(d.halo, "opacity", t < d.p.e || q >= 1 ? 0 : (0.2 * (1 - q)).toFixed(3)); });
      // number
      let v, exact = MS.find((p) => Math.abs(u - p.i) < 1e-6 && t >= p.e);
      const ov = recipe.num ? recipe.num(t) : null;
      if (ov != null) v = ov;
      else if (first && t < first.e && first.i === first.from) v = S.y[first.i] * E.out2(clamp((t - first.count) / Math.max(0.2, first.e - first.count)));
      else if (exact) v = S.y[exact.i];
      else if (bars) { const i = Math.floor(u), k = u - i; v = lerp(S.y[i], S.y[Math.min(N - 1, i + 1)], k); }
      else v = vy(e.y);
      const focus = pay.x != null && pay.mode !== "none" && t >= payAt; if (focus) v = S.y[PI];
      const fm = C.fmt(S, v); if (nPre.textContent !== fm.pre) nPre.textContent = fm.pre; if (nNum.textContent !== fm.num) nNum.textContent = fm.num; if (nSuf.textContent !== fm.suf) nSuf.textContent = fm.suf;
      let bump = 1; for (const lt of landT) if (t >= lt && t < lt + 0.45) bump = 1.04 - 0.04 * E.out2((t - lt) / 0.45);
      if (pay.mode === "zoom" || pay.mode === "ratio") { const q = clamp((t - payAt) / 0.6); if (q > 0) bump = Math.max(bump, 1 + 0.03 * Math.sin(Math.PI * q)); }
      css(num, "transform", `scale(${bump.toFixed(4)})`);
      // readout
      const tix = recipe.idx ? recipe.idx(t) : null, ri = Math.max(0, Math.min(N - 1, Math.round(focus ? PI : tix != null ? tix : u)));
      const rtxt = started && S.readout !== false ? (S.readout != null ? S.readout : C.xfmt(S) === "year" ? "ปี " : "") + C.xLabel(S, ri, true) : "";
      if (rdX.textContent !== rtxt) rdX.textContent = rtxt;
      const ctxt = started && SC && S.compare.readout !== false && S.compare.name ? `   ${S.compare.name} ${C.fmtStr(S, exact ? S.compare.y[exact.i] : vy(at(SC, u).y))}` : "";
      if (rdC.textContent !== ctxt) rdC.textContent = ctxt;
      // captions: one at a time
      CAP.forEach((c, k) => { const a = Math.max(0.15, c.start - 0.2), nx = CAP[k + 1] ? CAP[k + 1].start - 0.5 : 1e9, pin = E.out2(clamp((t - a) / 0.45)), pout = clamp((t - nx) / 0.35);
        css(capEls[k], "opacity", (pin * (1 - pout)).toFixed(3)); css(capEls[k], "transform", `translateY(${(12 * (1 - pin) - 8 * pout).toFixed(1)}px)`); });
      // payoff
      if (drop) { set(drop, "opacity", t >= payAt ? 1 : 0); set(drop, "y2", f1(lerp(PL[1] + 22, L.Y0, E.inout(clamp((t - payAt - 0.05) / 0.5))))); set(dropLab, "opacity", clamp((t - payAt - 0.3) / 0.3)); }
      if (pay.mode === "zoom") { const s = 1 + ((pay.scale || 1.6) - 1) * E.inout(clamp((t - payAt) / 1.3)); const kz = (s - 1) / ((pay.scale || 1.6) - 1 || 1), TX = PL[0] + (L.zx - PL[0]) * 0.4 * kz, TY = PL[1] + (L.zy - PL[1]) * 0.4 * kz; set(zoom, "transform", `translate(${f1(TX)},${f1(TY)}) scale(${s.toFixed(4)}) translate(${f1(-PL[0])},${f1(-PL[1])})`); if (zoomLab) set(zoomLab, "opacity", clamp((t - payAt - 0.8) / 0.4)); }
      if (ratio) { set(ratio.g, "opacity", clamp((t - payAt) / 0.3)); set(ratio.conn, "stroke-dasharray", `${(E.inout(clamp((t - payAt) / 0.8))).toFixed(3)} 1`); }
    }
    const clock = { t: 0 };
    draw(0);
    tl.to(clock, { t: TOTAL, duration: TOTAL, ease: "none", onUpdate: () => draw(clock.t) }, 0);
    return { draw, S, plan };
  }
  window.LG = { build };
})();
// genhaha:8a12695c43f7
