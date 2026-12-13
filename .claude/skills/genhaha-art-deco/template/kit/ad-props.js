// ad-props.js — the prop kit: 30 drawable pieces (skyline, tube-light sign, ornament fan, clock, elevator doors, zeppelin, ticker, ...). Every prop draws around its own origin (0,0)
// in local coordinates; the engine places it with x, y, s (scale), rot and reveals it (in: pop|draw|fade|drop|rise|none). A prop may animate: make() returns { html, anim(root, X) → (tt) => void }.
// X = { TT(spec) → absolute seconds, t (the prop's start, absolute), o (its data) }. Everything is a pure function of time.
(function (K) {
  const D = K.D, f = D.f, G = (d, o) => D.gline(d, o), A = (d, c, o) => D.air(d, c, o), P = () => D.state.P, hash = D.hash;
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), lerp = (a, b, k) => a + (b - a) * k;
  const E = {
    lin: (p) => p, out: (p) => 1 - Math.pow(1 - p, 3), inout: (p) => (p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2),
    mech: (p) => { const c1 = 0.9, c3 = c1 + 1; return 1 + c3 * Math.pow(p - 1, 3) + c1 * Math.pow(p - 1, 2); },
    back: (p) => { const c1 = 1.9, c3 = c1 + 1; return 1 + c3 * Math.pow(p - 1, 3) + c1 * Math.pow(p - 1, 2); },
  };
  K.E = E;
  const rectD = (x, y, w, h) => `M${f(x)},${f(y)}h${f(w)}v${f(h)}h${f(-w)}Z`;
  // window grids: one path for lit windows, one for dark ones (cheap: 2 nodes per tower)
  const windows = (cx, base, w, h, cols, rows, seed) => {
    const ww = Math.min(22, (w * 0.8) / cols * 0.55), gx = (w * 0.74) / Math.max(1, cols), top = base - h * 0.88, gy = (h * 0.74) / Math.max(1, rows);
    let lit = "", dark = "";
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) { const x = cx - (cols - 1) * gx / 2 + c * gx - ww / 2, y = top + r * gy, on = hash(seed * 97 + r * 13 + c * 7) > 0.34; (on ? (lit += rectD(x, y, ww, gy * 0.5)) : (dark += rectD(x, y, ww, gy * 0.5))); }
    return `<path d="${dark}" fill="${P().bg}" fill-opacity=".7"/><path d="${lit}" fill="${P().ivory}" fill-opacity=".62"/>`;
  };
  const tower = (cx, base, w, h, steps, o = {}) => {  // (also exported as K.towerSvg)
    const d = D.zigg(cx, base, w, h, steps);
    let s = A(d, o.fill ?? P().bg3, { rimW: 1.6 }) + G(d, { sw: o.sw ?? 3.4, draw: false });
    if (o.win) s += windows(cx, base, w * 0.8, h, o.win[0], o.win[1], o.seed ?? 0);
    if (o.spire) s += G(`M${f(cx)},${f(base - h)}V${f(base - h - o.spire)}`, { sw: 3.4, draw: false }) + `<path d="${D.sparkle(cx, base - h - o.spire - 12, 20)}" fill="${P().m[2]}"/>`;
    return s;
  };
  const framePath = (w, h) => D.steppedRect(-w / 2, -h / 2, w, h, 9);

  const PROPS = {
    // ---------- architecture ----------
    skyline: { doc: "self-building skyline: stepped towers rise one by one (outside in), lit windows, a spire sparkle", anchor: "center", params: { w: 880, h: 520, n: 7, seed: 1, rise: "[t0, t1] time specs of the build" },
      make(o) {
        const w = o.w ?? 880, h = o.h ?? 520, n = Math.max(3, Math.min(11, o.n ?? 7)), mid = (n - 1) / 2, tw = (w / n) * 1.22, base = h / 2, R = D.rng(o.seed ?? 1);
        const hs = [], ht = []; for (let i = 0; i <= mid; i++) { ht[i] = h * (0.34 + 0.58 * Math.pow(Math.max(0, 1 - (mid - i) / (mid + 0.001)), 1.25) * (0.88 + 0.12 * R())) ; }
        for (let i = 0; i < n; i++) hs[i] = ht[Math.min(i, n - 1 - i)];
        const order = [...Array(n).keys()].sort((a, b) => Math.abs(b - mid) - Math.abs(a - mid) || a - b);
        let html = ""; order.forEach((i) => { const cx = -w / 2 + tw / 2 + (i * (w - tw)) / (n - 1), c = Math.abs(i - mid) < 0.6; html += `<g class="tw" data-i="${i}" data-o="${order.indexOf(i)}">${tower(cx, base, tw, hs[i], 3 + (i % 3), { win: [3, Math.max(3, Math.round(hs[i] / 70))], seed: i + (o.seed ?? 1), spire: c ? h * 0.12 : 0, fill: i % 2 ? P().bg3 : P().bg2 })}<g data-cx="${f(cx)}"></g></g>`; });
        html += G(`M${-w / 2 - 30},${base}H${w / 2 + 30}`, { sw: 4, draw: false });
        return { html,
          anim(root, X) {
            const gs = [...root.querySelectorAll(".tw")], r = o.rise || [0.2, 2.6], a = X.TT(r[0]), b = X.TT(r[1]), per = (b - a) / (n + 1);
            return (tt) => { gs.forEach((g) => { const idx = +g.dataset.o, p = o.build === false ? 1 : E.mech(clamp((tt - a - idx * per * 0.8) / (per * 1.6))), cx = +g.lastChild.dataset.cx; const tr = p >= 0.999 ? "" : `translate(${cx} ${base}) scale(1 ${f(Math.max(0.001, p) * 1000) / 1000}) translate(${-cx} ${-base})`; if (g.__tr !== tr) { g.__tr = tr; tr ? g.setAttribute("transform", tr) : g.removeAttribute("transform"); g.setAttribute("opacity", p > 0.001 ? 1 : 0); } }); };
          } };
      } },
    tower: { doc: "one stepped (ziggurat) tower with lit windows and a spire", anchor: "center", params: { w: 260, h: 640, steps: 4, spire: 90 },
      make(o) { const w = o.w ?? 260, h = o.h ?? 640; return { html: tower(0, h / 2, w, h, o.steps ?? 4, { win: [3, 7], seed: 3, spire: o.spire ?? 90 }) }; } },
    arch: { doc: "stepped nested arches (a doorway / niche)", anchor: "center", params: { w: 500, h: 620, n: 3, gap: 24 },
      make(o) { const w = o.w ?? 500, h = o.h ?? 620; return { html: `<path d="${D.arch(0, h / 2, w, h)}Z" fill="${P().bg2}" fill-opacity=".88"/>` + D.stepArch(0, h / 2, w, h, o.n ?? 3, o.gap ?? 24).map((d, i) => G(d, { sw: 6 - i * 1.5 })).join("") }; } },
    fishscale: { doc: "fish-scale panel (rows of gold half-circles)", anchor: "center", params: { w: 560, h: 360, r: 34 },
      make(o) { const w = o.w ?? 560, h = o.h ?? 360; return { html: D.fishRows(-w / 2, -h / 2, w, h, o.r ?? 34, { fill: P().bg3, a: 0.6 }) + G(`M${-w / 2},${-h / 2}H${w / 2}`, { sw: 3, draw: false }) }; } },
    chevrons: { doc: "band of stacked chevrons", anchor: "center", params: { w: 360, h: 40, n: 4, gap: 34 },
      make(o) { return { html: G(D.chev(0, -((o.n ?? 4) - 1) * (o.gap ?? 34) / 2 - (o.h ?? 40) / 2, o.w ?? 360, o.h ?? 40, o.n ?? 4, o.gap ?? 34), { sw: 4 }) }; } },
    column: { doc: "fluted pilaster with stepped capital and base", anchor: "center", params: { w: 120, h: 700 },
      make(o) { const w = o.w ?? 120, h = o.h ?? 700, top = -h / 2, bot = h / 2; let fl = ""; for (let i = -2; i <= 2; i++) fl += `M${f(i * w * 0.17)},${f(top + 70)}V${f(bot - 60)}`;
        return { html: A(`M${-w / 2 + 10},${top + 60}H${w / 2 - 10}V${bot - 50}H${-w / 2 + 10}Z`, P().bg3) + G(fl, { sw: 2.2 }) + G(`M${-w / 2},${top}H${w / 2}V${top + 22}H${w / 2 - 12}V${top + 60}H${-w / 2 + 12}V${top + 22}H${-w / 2}Z`, { sw: 3.4 }) + G(`M${-w / 2},${bot}H${w / 2}V${bot - 22}H${w / 2 - 12}V${bot - 50}H${-w / 2 + 12}V${bot - 22}H${-w / 2}Z`, { sw: 3.4 }) }; } },
    spire: { doc: "crown spire: nested sunburst arches, triangular windows, needle, sparkle", anchor: "center", params: { w: 360, h: 520 },
      make(o) { const w = o.w ?? 360, h = o.h ?? 520, base = h / 2; let s = "";
        for (let i = 0; i < 5; i++) { const ww = w * (1 - i * 0.18), hh = h * (0.5 - i * 0.07); s += A(D.arch(0, base - i * h * 0.1, ww, hh * 1.4) + "Z", i % 2 ? P().bg3 : P().bg2, { rimW: 1.2 }) + G(D.arch(0, base - i * h * 0.1, ww, hh * 1.4), { sw: 3.4 - i * 0.4 }); let tri = ""; for (let k = -3; k <= 3; k++) tri += `M${f(k * ww * 0.12)},${f(base - i * h * 0.1 - hh * 0.55)}l${f(ww * 0.04)},${f(hh * 0.28)}h${f(-ww * 0.08)}Z`; s += `<path d="${tri}" fill="${P().ivory}" fill-opacity=".55"/>`; }
        s += G(`M0,${f(base - h * 0.5)}V${f(-h / 2 - 20)}`, { sw: 4 }) + `<path d="${D.sparkle(0, -h / 2 - 34, 28)}" fill="${P().m[2]}"/>`; return { html: s }; } },
    elevator: { doc: "elevator doors that slide open, with a floor-indicator arc and needle", anchor: "center", params: { w: 480, h: 700, open: "time spec (default +0.5 s)", floor: "0..1 where the needle ends (0.8)" },
      make(o) { const w = o.w ?? 480, h = o.h ?? 700, dw = (w - 36) / 2, dy0 = -h / 2 + 90, dh = h - 90 - 10, P_ = P();
        const panel = (sx) => `<g class="dr" data-s="${sx}">${A(`M${sx < 0 ? -dw : 0},${dy0}h${dw}v${dh}h${-dw}Z`, P_.bg3)}${G(`M${f(sx < 0 ? -dw * 0.5 : dw * 0.5)},${dy0 + 14}V${dy0 + dh - 14}`, { sw: 2.2, draw: false })}${G(D.chev(sx < 0 ? -dw / 2 : dw / 2, dy0 + dh * 0.3, dw * 0.55, 34, 4, 38), { sw: 2.4, draw: false })}${G(`M${sx < 0 ? 0 : dw},${dy0}V${dy0 + dh}`, { sw: 5, draw: false })}</g>`;
        const ang = (p) => lerp(-60, 60, p), ia = (p, r) => [Math.sin((ang(p) * Math.PI) / 180) * r, -h / 2 + 58 - Math.cos((ang(p) * Math.PI) / 180) * r + 30];
        let ticks = ""; for (let i = 0; i <= 8; i++) { const [x0, y0] = ia(i / 8, 56), [x1, y1] = ia(i / 8, 70); ticks += `M${f(x0)},${f(y0)}L${f(x1)},${f(y1)}`; }
        const html = `<path d="${D.arch(0, h / 2, w, h)}Z" fill="${P_.bg2}"/>` + `<rect x="${-dw}" y="${dy0}" width="${dw * 2}" height="${dh}" fill="${P_.ivory}" fill-opacity=".22"/>` + panel(-1) + panel(1) + D.stepArch(0, h / 2, w, h, 2, 16).map((d, i) => G(d, { sw: 6 - i * 2 })).join("") + G(ticks, { sw: 2.4 }) + G(D.arc ? "" : `M${f(ia(0, 63)[0])},${f(ia(0, 63)[1])}A63,63 0 0 1 ${f(ia(1, 63)[0])},${f(ia(1, 63)[1])}`, { sw: 3 }) + `<g class="nd">${D.hand(52, 6)}</g>`;
        return { html: html.replace('<g class="nd">', `<g class="nd" transform="translate(0 ${f(-h / 2 + 88)})">`),
          anim(root, X) { const drs = [...root.querySelectorAll(".dr")], nd = root.querySelector(".nd"), t0 = o.open != null ? X.TT(o.open) : X.t + 0.5, end = o.floor ?? 0.8; const cy = -h / 2 + 88;
            return (tt) => { const p = E.inout(clamp((tt - t0) / 1.1)); drs.forEach((g) => { const v = `translate(${f(+g.dataset.s * p * (dw - 8))} 0)`; if (g.__v !== v) { g.__v = v; g.setAttribute("transform", v); } }); const a = lerp(-60, 60, clamp((tt - (X.t)) / Math.max(0.5, t0 - X.t + 0.3)) * end); nd.setAttribute("transform", `translate(0 ${f(cy)}) rotate(${f(a)})`); }; } }; } },
    // ---------- sky / vehicles ----------
    zeppelin: { doc: "airship: banded envelope, tail fins, gondola, drifting across the frame", anchor: "center", params: { w: 520, drift: 160, dur: 6 },
      make(o) { const w = o.w ?? 520, ry = w * 0.17, P_ = P(); let bands = ""; for (let i = -3; i <= 3; i++) { const x = (i * w) / 8.4, k = Math.sqrt(Math.max(0, 1 - Math.pow((2 * x) / w, 2))); bands += `M${f(x)},${f(-ry * k)}Q${f(x + 10)},0 ${f(x)},${f(ry * k)}`; }
        const body = `M${-w / 2},0C${-w / 2},${-ry * 1.3} ${-w * 0.2},${-ry} 0,${-ry}C${w * 0.2},${-ry} ${w / 2},${-ry * 1.3} ${w / 2},0C${w / 2},${ry * 1.3} ${w * 0.2},${ry} 0,${ry}C${-w * 0.2},${ry} ${-w / 2},${ry * 1.3} ${-w / 2},0Z`;
        let html = `<g class="mv">` + A(`M${-w / 2 + 20},-6L${-w / 2 - 36},${-ry * 1.25}L${-w / 2 - 36},${ry * 1.25}L${-w / 2 + 20},6Z`, P_.bg3) + A(body, P_.bg3) + G(body, { sw: 3.4 }) + G(bands, { sw: 2 }) + G(`M${-w / 2 + 40},0H${w / 2 - 40}`, { sw: 2.4 });
        html += A(`M${-34},${ry - 6}h68v26l-10,10h-48l-10,-10Z`, P_.panel) + G(`M-34,${ry - 6}h68`, { sw: 3 }) + `<path d="M${-24},${ry + 12}h48" stroke="${P_.ivory}" stroke-opacity=".7" stroke-width="6" stroke-dasharray="6 6"/>` + `</g>`;
        return { html, anim(root, X) { const mv = root.querySelector(".mv"), a = X.t, b = a + (o.dur ?? 6), dr = o.drift ?? 160; return (tt) => { const p = clamp((tt - a) / (b - a)); mv.setAttribute("transform", `translate(${f(lerp(-dr / 2, dr / 2, p))} ${f(Math.sin(tt * 1.6) * 5)})`); }; } }; } },
    car: { doc: "streamlined 1930s roadster in side view, rolling across", anchor: "center", params: { w: 460, drift: 200, dur: 4 },
      make(o) { const w = o.w ?? 460, P_ = P(), h = w * 0.3; const body = `M${-w / 2},${h * 0.2}C${-w / 2},${-h * 0.2} ${-w * 0.3},${-h * 0.15} ${-w * 0.15},${-h * 0.3}C${w * 0.05},${-h * 0.62} ${w * 0.2},${-h * 0.5} ${w * 0.26},${-h * 0.26}C${w * 0.4},${-h * 0.2} ${w / 2},${-h * 0.1} ${w / 2},${h * 0.2}Z`;
        const wheel = (x) => `<circle cx="${f(x)}" cy="${f(h * 0.24)}" r="${f(h * 0.3)}" fill="${P_.panel}"/>` + G(D.circ(x, h * 0.24, h * 0.3), { sw: 4 }) + G(D.ray(x, h * 0.24, h * 0.06, h * 0.22, 8), { sw: 1.8 });
        return { html: `<g class="mv">` + G(D.speed(-w / 2 - 20, 0, 120, 4, 24), { sw: 2.6 }) + A(body, P_.acc, { rimW: 2.4 }) + G(body, { sw: 3 }) + G(`M${-w * 0.1},${-h * 0.28}L${-w * 0.02},${h * 0.1}H${w * 0.24}`, { sw: 2.4 }) + wheel(-w * 0.3) + wheel(w * 0.3) + `</g>`,
          anim(root, X) { const mv = root.querySelector(".mv"), a = X.t, dr = o.drift ?? 200, d = o.dur ?? 4; return (tt) => { const p = E.out(clamp((tt - a) / d)); mv.setAttribute("transform", `translate(${f(lerp(-dr / 2, dr / 2, p))} ${f(Math.sin(tt * 18) * 1.4)})`); }; } }; } },
    plane: { doc: "propeller plane in front view of its wings: fuselage, wings, tail and a spinning propeller", anchor: "center", params: { w: 420, drift: 220, dur: 5 },
      make(o) { const w = o.w ?? 420, P_ = P(), h = w * 0.2;
        return { html: `<g class="mv">` + A(`M${-w * 0.1},${-h * 0.1}L${w * 0.15},${-h * 1.4}H${w * 0.3}L${w * 0.12},${h * 0.1}Z`, P_.bg3) + A(`M${-w / 2},0C${-w / 2},${-h * 0.35} ${-w * 0.35},${-h * 0.4} ${-w * 0.2},${-h * 0.36}L${w * 0.4},${-h * 0.16}L${w / 2},${-h * 0.5}V${h * 0.1}L${w * 0.4},${h * 0.08}L${-w * 0.2},${h * 0.36}C${-w * 0.35},${h * 0.4} ${-w / 2},${h * 0.35} ${-w / 2},0Z`, P_.acc, { rimW: 2.4 }) + G(`M${-w * 0.45},0H${w * 0.38}`, { sw: 2.4 }) + A(`M${-w * 0.06},${h * 0.1}L${w * 0.14},${h * 1.5}H${w * 0.3}L${w * 0.12},${h * 0.06}Z`, P_.bg3) + `<g class="pr" transform="translate(${-w / 2 - 6} 0)">` + G(`M0,${-h * 1.0}V${h * 1.0}`, { sw: 5 }) + `</g></g>`,
          anim(root, X) { const mv = root.querySelector(".mv"), pr = root.querySelector(".pr"), a = X.t, d = o.dur ?? 5, dr = o.drift ?? 220; return (tt) => { const p = clamp((tt - a) / d); mv.setAttribute("transform", `translate(${f(lerp(-dr / 2, dr / 2, p))} ${f(Math.sin(tt * 1.3) * 6)})`); pr.setAttribute("transform", `translate(${f(-w / 2 - 6)} 0) scale(1 ${f(Math.cos(tt * 40))})`); }; } }; } },
    // ---------- light & signs ----------
    sign: { doc: "tube-light sign: bulbs ignite one by one around a plaque, words light up on the spoken beat", anchor: "center", params: { words: "[[text, time, row], ...]", w: 900, h: 170, size: 70, bulbs: 22, chase: "time to start chasing" },
      make(o) { const words = o.words || [], w = o.w ?? 900, h = o.h ?? 170, size = o.size ?? 70, nb = o.bulbs ?? 22, per = 2 * (w + h), P_ = P();
        const rowsN = Math.max(0, ...words.map((wd) => wd[2] ?? 0)) + 1, gap = 26, rowTot = Array.from({ length: rowsN }, (_, r) => words.filter((wd) => (wd[2] ?? 0) === r).reduce((a, wd, i) => a + D.estW(wd[0], size) + (i ? gap : 0), 0)), cur = rowTot.map((tw) => -tw / 2);
        let html = A(D.steppedRect(-w / 2, -h / 2, w, h, 10), P_.panel, { rimW: 0.1 }) + G(D.steppedRect(-w / 2, -h / 2, w, h, 10), { sw: 3 });
        words.forEach((wd, i) => { const r = wd[2] ?? 0, ew = D.estW(wd[0], size), ex = cur[r] + ew / 2; cur[r] += ew + gap; const ry = (r - (rowsN - 1) / 2) * size * 1.25 + size * 0.34; html += `<g class="wd" data-i="${i}" opacity="0">${D.goldText(wd[0], ex, ry, size, { w: 700 })}</g>`; });
        const bx = (k) => { let d = (k / nb) * per; if (d < w) return [-w / 2 + d, -h / 2]; d -= w; if (d < h) return [w / 2, -h / 2 + d]; d -= h; if (d < w) return [w / 2 - d, h / 2]; d -= w; return [-w / 2, h / 2 - d]; };
        for (let k = 0; k < nb; k++) { const [px, py] = bx(k); html += `<g class="bu" data-x="${f(px)}" data-y="${f(py)}" opacity="0">${D.glowDot(px, py, 9)}</g>`; }
        return { html, anim(root, X) { const wds = [...root.querySelectorAll(".wd")], bus = [...root.querySelectorAll(".bu")], wt = words.map((wd, i) => (wd[1] == null ? X.t + 0.5 + i * 0.5 : X.TT(wd[1]))), b0 = X.t, b1 = X.t + (o.lightT ?? 0.9), chase = o.chase != null ? X.TT(o.chase) : null;
          return (tt) => { bus.forEach((b, k) => { const bt = lerp(b0, b1, k / nb), p = clamp((tt - bt) / 0.18); let op = tt < bt ? 0 : 1; const sc = tt < bt ? 1 : lerp(1.6, 1, E.out(p)); if (chase != null && tt > chase) op = 0.55 + 0.45 * (Math.floor((tt - chase) * 12 + k) % 3 === 0 ? 1 : 0); const v = op + "|" + f(sc * 10); if (b.__v !== v) { b.__v = v; b.setAttribute("opacity", op); b.setAttribute("transform", `translate(${b.dataset.x} ${b.dataset.y}) scale(${f(sc * 100) / 100}) translate(${-b.dataset.x} ${-b.dataset.y})`); } });
            wds.forEach((e, i) => { const p = clamp((tt - wt[i]) / 0.22), sc = tt < wt[i] ? 1 : lerp(1.18, 1, E.out(p)), v = (tt < wt[i] ? 0 : 1) + "|" + f(sc * 100); if (e.__v !== v) { e.__v = v; e.setAttribute("opacity", tt < wt[i] ? 0 : 1); e.setAttribute("transform", `scale(${f(sc * 1000) / 1000})`); } }); }; } }; } },
    lamp: { doc: "wall sconce: stepped backplate, fan shade and a flickering glow", anchor: "center", params: { h: 300 },
      make(o) { const h = o.h ?? 300, P_ = P(); return { html: `<g class="gl">${D.glowDot(0, -h * 0.1, 40)}</g>` + A(D.steppedRect(-22, -h / 2, 44, h * 0.7, 6), P_.bg3) + G(D.steppedRect(-22, -h / 2, 44, h * 0.7, 6), { sw: 2.6 }) + G(D.fan(0, h * 0.16, h * 0.3, 7, 2.4), { sw: 2.6 }) + `<circle cx="0" cy="${-h * 0.1}" r="16" fill="${P_.m[2]}"/>`,
        anim(root) { const gl = root.querySelector(".gl"); return (tt) => gl.setAttribute("opacity", f(0.78 + 0.22 * Math.sin(tt * 7.3) * Math.sin(tt * 3.1))); } }; } },
    // ---------- instruments ----------
    clock: { doc: "clock: second hand ticks, hands run from -> to (\"23:50:00\" -> \"24:00:04\" crosses midnight)", anchor: "center", params: { r: 120, from: "11:50:00", to: "12:00:00", t0: 0, t1: "end" },
      make(o) { const r = o.r ?? 120; return { html: D.clockFace(0, 0, r) + `<g class="hh">${D.hand(r * 0.5, r * 0.07)}</g><g class="mh">${D.hand(r * 0.78, r * 0.05)}</g><g class="sh"><path d="M0,${f(r * 0.16)}L0,${f(-r * 0.86)}" stroke="${P().acc}" stroke-width="2.6"/></g><circle r="${f(r * 0.07)}" fill="url(#${D.gid("gold")})"/>`,
        anim(root, X) { const [h0, m0, s0] = String(o.from ?? "11:50:00").split(":").map(Number), [h1, m1, s1] = String(o.to ?? o.from ?? "12:00:00").split(":").map(Number), a0 = h0 * 3600 + m0 * 60 + (s0 || 0), a1 = h1 * 3600 + m1 * 60 + (s1 || 0), c0 = X.TT(o.t0 ?? 0), c1 = X.TT(o.t1 ?? "end"), hh = root.querySelector(".hh"), mh = root.querySelector(".mh"), sc = root.querySelector(".sh");
          return (tt) => { const sec = lerp(a0, a1, clamp((tt - c0) / Math.max(0.01, c1 - c0))), qs = Math.floor(sec), sa = (qs % 60) * 6 + 3 * Math.exp(-((sec - qs) * 9)); hh.setAttribute("transform", `rotate(${f(((sec / 3600) % 12) * 30)})`); mh.setAttribute("transform", `rotate(${f(((sec / 60) % 60) * 6)})`); sc.setAttribute("transform", `rotate(${f(sa)})`); }; } }; } },
    dial: { doc: "gauge: needle sweeps v0 -> v1 (0..1) into the red zone, trembling near the end", anchor: "center", params: { r: 130, v0: 0, v1: 0.9, t0: 0, t1: "end", label: "" },
      make(o) { const r = o.r ?? 130, a0 = -125, a1 = 125, pt = (a, rr) => [Math.sin((a * Math.PI) / 180) * rr, -Math.cos((a * Math.PI) / 180) * rr]; let ticks = ""; for (let i = 0; i <= 20; i++) { const a = lerp(a0, a1, i / 20), p0 = pt(a, r * (i % 5 ? 0.86 : 0.78)), p1 = pt(a, r * 0.94); ticks += `M${f(p0[0])},${f(p0[1])}L${f(p1[0])},${f(p1[1])}`; }
        const [ax0, ay0] = pt(a0, r), [ax1, ay1] = pt(a1, r), [zx0, zy0] = pt(lerp(a0, a1, 0.8), r * 1.02);
        return { html: `<circle r="${r}" fill="${P().panel}"/>` + G(`M${f(ax0)},${f(ay0)}A${r},${r} 0 1 1 ${f(ax1)},${f(ay1)}`, { sw: 6 }) + G(`M${f(zx0)},${f(zy0)}A${r * 1.02},${r * 1.02} 0 0 1 ${f(ax1)},${f(ay1)}`, { sw: 10, glow: true }) + G(ticks, { sw: 2.2 }) + `<g class="nd">${D.hand(r * 0.82, r * 0.06)}</g><circle r="${f(r * 0.08)}" fill="url(#${D.gid("gold")})"/>` + (o.label ? D.text(o.label, 0, r * 0.62, r * 0.2, { font: "Poiret One, Kanit", w: 400, ls: 3 }) : ""),
          anim(root, X) { const nd = root.querySelector(".nd"), c0 = X.TT(o.t0 ?? 0), c1 = X.TT(o.t1 ?? "end"), v0 = o.v0 ?? 0, v1 = o.v1 ?? 0.9; return (tt) => { const p = clamp((tt - c0) / Math.max(0.01, c1 - c0)), v = lerp(v0, v1, E.inout(p)), tr = p > 0.6 && p < 1 ? (hash(Math.floor(tt * 24)) - 0.5) * 0.06 : 0; nd.setAttribute("transform", `rotate(${f(lerp(a0, a1, clamp(v + tr)))})`); }; } }; } },
    ticker: { doc: "stock-ticker strip: items scroll left and fade at the strip ends", anchor: "center", params: { w: 860, h: 90, items: ["text", "..."], speed: 120, size: 40 },
      make(o) { const w = o.w ?? 860, h = o.h ?? 90, items = o.items && o.items.length ? o.items : ["1,250", "BAHT", "+4.2"], size = o.size ?? 40, P_ = P(); let html = A(D.steppedRect(-w / 2, -h / 2, w, h, 8), P_.panel, { rimW: 0.1 }) + D.dbl(-w / 2, -h / 2, w, h, { c: 6 });
        items.forEach((s, i) => { html += `<g class="ti" data-i="${i}" opacity="0">${D.text(s, 0, size * 0.34, size, { font: "Poiret One, Kanit", w: 700, fill: i % 2 ? P_.ivory : P_.m[2] })}<g transform="translate(${f(D.estW(s, size) / 2 + 40)} 0)">${G(`M0,0l12,-12l12,12l-12,12Z`, { sw: 2, draw: false })}</g></g>`; });
        return { html, anim(root, X) { const els = [...root.querySelectorAll(".ti")], gap = Math.max(330, (w + 200) / items.length), tot = gap * items.length, sp = o.speed ?? 120; return (tt) => els.forEach((e, i) => { let x = (((i * gap - sp * (tt - X.t)) % tot) + tot) % tot - tot / 2; const op = clamp((w / 2 - 80 - Math.abs(x)) / 90); const v = f(x) + "|" + f(op * 10); if (e.__v !== v) { e.__v = v; e.setAttribute("opacity", f(op * 100) / 100); e.setAttribute("transform", `translate(${f(x)} 0)`); } }); } }; } },
    // ---------- ornament ----------
    fan: { doc: "ornament fan: radiating gold lines over a half-circle arc (anchor = apex, opens upward)", anchor: "apex", params: { r: 300, n: 11, span: 1.9 },
      make(o) { const r = o.r ?? 300; return { html: `<g opacity=".95">${D.wedges(0, 0, r, (o.n ?? 11) * 2, -Math.PI / 2 - (o.span ?? 1.9) / 2, `rgba(${P().rgb},.10)`)}</g>` + G(D.fan(0, 0, r, o.n ?? 11, o.span ?? 1.9), { sw: 2.4, glow: true }) + G(D.fan(0, 0, r * 0.62, o.n ?? 11, o.span ?? 1.9).replace(/M0,0L[^M]*/g, ""), { sw: 1.8 }) }; } },
    sunburst: { doc: "full sunburst: translucent wedges + gold rays, slowly rotating", anchor: "center", params: { r: 700, n: 32, spin: 2 },
      make(o) { const r = o.r ?? 700, n = o.n ?? 32; return { html: `<g class="sp">${D.wedges(0, 0, r, n, 0)}${G(D.ray(0, 0, r * 0.12, r, n), { sw: 1.4, draw: false })}</g>`, anim(root) { const sp = root.querySelector(".sp"); return (tt) => sp.setAttribute("transform", `rotate(${f(tt * (o.spin ?? 2))})`); } }; } },
    sparkle: { doc: "four-point star that twinkles", anchor: "center", params: { r: 40 },
      make(o) { const r = o.r ?? 40; return { html: `<g class="sk"><path d="${D.sparkle(0, 0, r)}" fill="${P().m[2]}"/></g>`, anim(root) { const e = root.querySelector(".sk"); return (tt) => e.setAttribute("transform", `scale(${f(0.8 + 0.25 * Math.sin(tt * 5))})`); } }; } },
    stars: { doc: "field of twinkling four-point stars (deterministic)", anchor: "center", params: { w: 900, h: 500, n: 14, seed: 4 },
      make(o) { const w = o.w ?? 900, h = o.h ?? 500, n = o.n ?? 14, R = D.rng(o.seed ?? 4); let html = ""; for (let i = 0; i < n; i++) html += `<g class="tw" data-i="${i}"><path d="${D.sparkle((R() - 0.5) * w, (R() - 0.5) * h, 8 + R() * 10)}" fill="${P().m[2]}" fill-opacity=".85"/></g>`;
        return { html, anim(root) { const es = [...root.querySelectorAll(".tw")]; return (tt) => es.forEach((e, i) => e.setAttribute("opacity", f(0.4 + 0.6 * Math.abs(Math.sin(tt * 2.2 + i * 1.7))))); } }; } },
    medallion: { doc: "floor medallion in perspective: squashed rings + a fan of rays + four-point star", anchor: "center", params: { rx: 400, ry: 105 },
      make(o) { const rx = o.rx ?? 400, ry = o.ry ?? 105; let d = ""; for (let i = 0; i < 24; i++) { const a = (i * Math.PI) / 12; d += `M${f(Math.cos(a) * rx * 0.28)},${f(Math.sin(a) * ry * 0.28)}L${f(Math.cos(a) * rx)},${f(Math.sin(a) * ry)}`; }
        const el = (k) => `M${f(-rx * k)},0A${f(rx * k)},${f(ry * k)} 0 1 1 ${f(rx * k)},0A${f(rx * k)},${f(ry * k)} 0 1 1 ${f(-rx * k)},0Z`; return { html: G(el(1), { sw: 4 }) + G(el(0.72), { sw: 2 }) + G(el(0.3), { sw: 3 }) + G(d, { sw: 1.6 }) + `<path d="${D.sparkle(0, 0, ry * 0.7)}" fill="${P().m[2]}" fill-opacity=".8"/>` }; } },
    rings: { doc: "concentric rings with ticks (a target / halo)", anchor: "center", params: { r: 200, n: 4 },
      make(o) { const r = o.r ?? 200, n = o.n ?? 4; let s = ""; for (let i = 0; i < n; i++) s += G(D.circ(0, 0, r * (1 - i / (n + 0.5))), { sw: 3.4 - i * 0.5 }); return { html: s + G(D.ray(0, 0, r * 1.04, r * 1.14, 36), { sw: 2 }) }; } },
    laurel: { doc: "laurel wreath open at the top", anchor: "center", params: { r: 220, n: 12 },
      make(o) { const r = o.r ?? 220, n = o.n ?? 12; let s = ""; for (const sd of [-1, 1]) for (let i = 0; i < n; i++) { const a = Math.PI / 2 + sd * (0.25 + (i / (n - 1)) * 2.55), x = Math.cos(a) * r, y = Math.sin(a) * r, rot = (a * 180) / Math.PI + (sd < 0 ? 90 : -90), len = 34 - i * 0.7; s += `<g transform="translate(${f(x)} ${f(y)}) rotate(${f(rot)})">${A(`M0,0Q${f(len * 0.5)},${f(-len * 0.4)} 0,${f(-len)}Q${f(-len * 0.5)},${f(-len * 0.4)} 0,0Z`, i % 2 ? P().cool : P().coolDk, { rimW: 1.2 })}</g>`; } return { html: s + G(`M${f(Math.cos(Math.PI / 2 + 0.2) * r)},${f(Math.sin(Math.PI / 2 + 0.2) * r)}A${r},${r} 0 1 1 ${f(Math.cos(Math.PI / 2 - 0.2) * r)},${f(Math.sin(Math.PI / 2 - 0.2) * r)}`, { sw: 2 }) }; } },
    frame: { doc: "double stepped border (a plaque / page frame)", anchor: "center", params: { w: 800, h: 500 },
      make(o) { return { html: D.dbl(-(o.w ?? 800) / 2, -(o.h ?? 500) / 2, o.w ?? 800, o.h ?? 500) }; } },
    divider: { doc: "ornamental rule: line, centre diamond with side diamonds", anchor: "center", params: { w: 520 },
      make(o) { const w = o.w ?? 520, dm = (x, r) => `M${x - r},0L${x},${-r}L${x + r},0L${x},${r}Z`; return { html: G(`M${-w / 2},0H${-34}M34,0H${w / 2}`, { sw: 2.6 }) + G(dm(0, 18), { sw: 3, fill: P().bg }) + G(dm(-w * 0.14, 7) + dm(w * 0.14, 7), { sw: 2.4 }) }; } },
    // ---------- objects ----------
    gem: { doc: "faceted diamond with a twinkle", anchor: "center", params: { r: 90 },
      make(o) { const r = o.r ?? 90, P_ = P(), pts = [[-r, -r * 0.2], [-r * 0.55, -r * 0.7], [r * 0.55, -r * 0.7], [r, -r * 0.2], [0, r * 0.95]]; return { html: A("M" + pts.map((p) => p.join(",")).join("L") + "Z", P_.acc, { rimW: 2.4 }) + G("M" + pts.map((p) => p.join(",")).join("L") + "Z", { sw: 3 }) + G(`M${-r},${-r * 0.2}H${r}M${-r * 0.55},${-r * 0.7}L${-r * 0.2},${-r * 0.2}L0,${r * 0.95}M${r * 0.55},${-r * 0.7}L${r * 0.2},${-r * 0.2}L0,${r * 0.95}`, { sw: 1.8 }) + `<g class="sk"><path d="${D.sparkle(-r * 0.45, -r * 0.5, r * 0.3)}" fill="${P_.m[2]}"/></g>`, anim(root) { const e = root.querySelector(".sk"); return (tt) => e.setAttribute("opacity", f(0.5 + 0.5 * Math.sin(tt * 4))); } }; } },
    key: { doc: "ornate key (ring bow, shaft, stepped bit)", anchor: "center", params: { w: 360 },
      make(o) { const w = o.w ?? 360, x0 = -w / 2; return { html: G(D.circ(x0 + 46, 0, 46), { sw: 5 }) + G(D.circ(x0 + 46, 0, 22), { sw: 2.6 }) + G(`M${x0 + 92},0H${w / 2}M${w / 2 - 20},0V50H${w / 2 - 44}V0M${w / 2 - 70},0V36H${w / 2 - 90}V0`, { sw: 5 }) }; } },
    // ---------- text pieces ----------
    plaque: { doc: "stepped double-keyline plaque with 1-3 lines of text", anchor: "center", params: { text: "string | [lines]", size: 46, w: "auto", h: "auto" },
      make(o) { const lines = Array.isArray(o.text) ? o.text : [o.text ?? ""], size = o.size ?? 46, w = o.w ?? Math.max(...lines.map((l) => D.estW(l, size))) + 110, h = o.h ?? lines.length * size * 1.3 + 50;
        return { html: A(D.steppedRect(-w / 2, -h / 2, w, h, 8), P().panel, { rimW: 0.1 }) + D.dbl(-w / 2, -h / 2, w, h) + lines.map((l, i) => D.text(l, 0, -h / 2 + 30 + size * 1.3 * (i + 0.72), size, { fill: o.fill ?? P().ivory, w: 700 })).join("") }; } },
    badge: { doc: "round medal with a number or word (Limelight) and a small caption", anchor: "center", params: { text: "string", sub: "string", r: 90, size: 56 },
      make(o) { const r = o.r ?? 90, size = o.size ?? 56; return { html: `<circle r="${r}" fill="${P().panel}"/>` + G(D.circ(0, 0, r), { sw: 5, glow: !!o.glow }) + G(D.circ(0, 0, r - 12), { sw: 1.8 }) + D.text(o.text ?? "", 0, size * 0.32, size, { font: "Limelight, Kanit", w: 400, fill: P().ivory }) + (o.sub ? D.text(o.sub, 0, r * 0.62, r * 0.2, { w: 500, fill: P().m[1] }) : "") }; } },
    stamp: { doc: "round stamp that slams down (rotated)", anchor: "center", params: { text: "A", r: 150, rot: -10 },
      make(o) { const r = o.r ?? 150; return { html: `<g transform="rotate(${o.rot ?? -10})"><circle r="${r}" fill="${P().accDk}" stroke="${P().m[1]}" stroke-width="7"/>${G(D.circ(0, 0, r - 18), { sw: 3 })}${D.text(o.text ?? "A", 0, r * 0.36, r * 1.1, { font: "Limelight", w: 400, fill: P().ivory })}</g>` }; } },
  };
  K.PROPS = PROPS; K.towerSvg = tower; K.windows = windows;
})(window.AD);
// genhaha:a56843e0cdf2
