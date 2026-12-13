// svg-kit.js — cinematic flat-vector scenes (muted palette, film grain, depth-of-field blur, camera moves), drawn from the GSAP clock.
// Ported from vids-gen-good templates/story-svg (POC quake-floor20) for the vids-mcp "svg" style.
//
//   const K = SvgKit("#svg", { grain: "#grain" });     // page.html does this
//   const s = K.scene("hook", K.C.night);               // { id, root, cam, hud } — build every scene ONCE at load
//   K.sky(s.cam, [[0, "#14203a"], [1, "#3b4766"]]); K.skyline(s.cam, 1300, "#1a2133"); …
//   const SCENE = { hook(t, u) { K.camera(s, { x: 540, y: 960, z: 1 + 0.05 * u }, K.drift(t)); } };   // pose/animate per frame
//   SvgKit.clock(tl, TOTAL, (t) => { K.show(id); SCENE[id](t, u); K.fx(t); });                    // page footer does this
//
// Rules: build once, only change attributes in SCENE functions; every value is a function of t (no timers, no Math.random).
// Randomness: K.rnd() (seeded, use while BUILDING) or K.prng(seed) (a fresh generator — use this inside SCENE functions).
(function () {
  const NS = "http://www.w3.org/2000/svg";
  window.SvgKit = function (sel, opts = {}) {
    const svg = document.querySelector(sel);
    const W = opts.w || 1080, H = opts.h || 1920;
    svg.setAttribute("viewBox", `0 0 ${W} ${H}`);
    svg.setAttribute("preserveAspectRatio", "xMidYMid slice");
    const el = (tag, attrs = {}, parent) => { const e = document.createElementNS(NS, tag); for (const k in attrs) if (attrs[k] != null) e.setAttribute(k, attrs[k]); if (parent) parent.appendChild(e); return e; };
    const defs = el("defs", {}, svg);
    // fixed overlay above every scene (HUD stat cards, notes): scenes are inserted below it
    const ui = el("g", { id: "k-ui" }, svg);

    // ---------- seeded randomness ----------
    let seed = opts.seed || 11;
    const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    const reseed = (s) => { seed = Math.max(1, Math.floor(s)) % 2147483647; };
    const prng = (s = 7) => { let q = Math.max(1, Math.floor(s)) % 2147483647; return () => (q = (q * 16807) % 2147483647) / 2147483647; };

    // ---------- palette (muted, cinematic) ----------
    const C = {
      night: "#141a27", ink: "#0d1018", deep: "#0b0f18", wall: "#26303f", wall2: "#1f2735", slate: "#3a4458", steel: "#7d8796", steelD: "#565f6c", steelL: "#aeb6c2",
      floor: "#3a3431", floorD: "#2b2624", wood: "#6d4c37", woodD: "#4b3427", woodL: "#86603f", concrete: "#8a8a86", concreteD: "#5e5f5d",
      paper: "#ece4d4", cream: "#fbf7ef", red: "#c8352b", amber: "#f2c26a", yellow: "#f6c94f", lamp: "#ffd9a0", orange: "#e0803a",
      glass: "#9fc3d6", water: "#5b8db0", sea: "#2c4d6b", sky: "#1b2a44", dusk: "#a0796a", fog: "#c9cfd6",
      leaf: "#4d6b4f", leafL: "#5f8360", grass: "#3a4a3e", grassD: "#1f2822", exit: "#3fd08a", blue: "#8fb6e0", rust: "#9a463d",
    };

    // ---------- defs: blur filters + gradients ----------
    const blurs = {};
    const blur = (sd) => { if (!sd) return null; const id = `b${String(sd).replace(".", "_")}`;
      if (!blurs[id]) { const f = el("filter", { id, x: "-30%", y: "-30%", width: "160%", height: "160%" }, defs); el("feGaussianBlur", { stdDeviation: sd }, f); blurs[id] = 1; }
      return `url(#${id})`; };
    let gid = 0;
    // stops: [[offset 0..1, colour, opacity?], …]; dir: [x1, y1, x2, y2] in 0..1 (default top → bottom)
    const lin = (stops, [x1, y1, x2, y2] = [0, 0, 0, 1]) => { const id = `lg${gid++}`; const gr = el("linearGradient", { id, x1, y1, x2, y2 }, defs);
      stops.forEach(([o, c, a = 1]) => el("stop", { offset: o, "stop-color": c, "stop-opacity": a }, gr)); return `url(#${id})`; };
    const rad = (stops, { cx = 0.5, cy = 0.5, r = 0.5 } = {}) => { const id = `rg${gid++}`; const gr = el("radialGradient", { id, cx, cy, r }, defs);
      stops.forEach(([o, c, a = 1]) => el("stop", { offset: o, "stop-color": c, "stop-opacity": a }, gr)); return `url(#${id})`; };

    // ---------- primitives ----------
    const g = (parent, attrs = {}) => el("g", attrs, parent);
    const rect = (p, x, y, w, h, fill, a = {}) => el("rect", { x, y, width: w, height: h, fill, ...a }, p);
    const circle = (p, cx, cy, r, fill, a = {}) => el("circle", { cx, cy, r, fill, ...a }, p);
    const ellipse = (p, cx, cy, rx, ry, fill, a = {}) => el("ellipse", { cx, cy, rx, ry, fill, ...a }, p);
    const path = (p, d, fill, a = {}) => el("path", { d, fill, ...a }, p);
    const poly = (p, pts, fill, a = {}) => el("polygon", { points: pts.map((q) => q.join(",")).join(" "), fill, ...a }, p);
    const line = (p, x1, y1, x2, y2, stroke, w = 4, a = {}) => el("line", { x1, y1, x2, y2, stroke, "stroke-width": w, "stroke-linecap": "round", ...a }, p);
    const text = (p, x, y, s, a = {}) => { const e = el("text", { x, y, "font-family": "Kanit, sans-serif", ...a }, p); e.textContent = s; return e; };
    const tf = (e, x = 0, y = 0, r = 0, sx = 1, sy = sx) => { e.setAttribute("transform", `translate(${x} ${y}) rotate(${r}) scale(${sx} ${sy})`); return e; };
    const set = (e, a) => { for (const k in a) e.setAttribute(k, a[k]); return e; };
    const op = (e, v) => { e.setAttribute("opacity", Math.max(0, Math.min(1, v))); return e; };
    // stroke that draws on: drawOn(e) once (build), then draw(e, f) per frame with f 0..1
    const drawOn = (e) => { const L = e.getTotalLength ? e.getTotalLength() : 1000; e.dataset.len = L; e.setAttribute("stroke-dasharray", `${L} ${L}`); e.setAttribute("stroke-dashoffset", L); return e; };
    const draw = (e, f) => e.setAttribute("stroke-dashoffset", (1 - Math.max(0, Math.min(1, f))) * +e.dataset.len);

    // ---------- scenes + camera ----------
    const scenes = {};
    // root > [bg rect, cam (moved by the camera), hud (fixed: tints, flashes)]
    const scene = (id, bg = C.night) => { const root = g(svg, { id: `s-${id}`, display: "none" }); svg.insertBefore(root, ui); rect(root, -400, -400, W + 800, H + 800, bg); const cam = g(root); const hud = g(root);
      return (scenes[id] = { id, root, cam, hud }); };
    let shown = null;
    const show = (id) => { if (shown === id) return scenes[id]; for (const k in scenes) scenes[k].root.setAttribute("display", k === id ? "inline" : "none"); shown = id; return scenes[id]; };
    // camera looks at (x, y) with zoom z (1 = whole 1080×1920 frame); sh = [dx, dy, rot] from K.shake / K.drift
    const camera = (s, { x = W / 2, y = H / 2, z = 1, rot = 0 } = {}, sh = [0, 0]) =>
      s.cam.setAttribute("transform", `translate(${W / 2 + sh[0]} ${H / 2 + sh[1]}) rotate(${rot + (sh[2] || 0)}) scale(${z}) translate(${-x} ${-y})`);
    const shake = (t, amp = 0) => [amp * (Math.sin(t * 41.3) * 0.6 + Math.sin(t * 23.7 + 1.3) * 0.4), amp * (Math.sin(t * 37.1 + 0.7) * 0.5 + Math.sin(t * 19.3 + 2.1) * 0.5), amp * 0.03 * Math.sin(t * 29.9)];
    const drift = (t, a = 4) => [a * Math.sin(t * 0.9), a * Math.sin(t * 0.7 + 1)];
    const mix = (a, b) => [a[0] + b[0], a[1] + b[1], (a[2] || 0) + (b[2] || 0)];

    // ---------- easing ----------
    const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
    const ease = (x) => { x = clamp(x); return x * x * (3 - 2 * x); };
    const ramp = (t, a, b) => ease((t - a) / Math.max(1e-3, b - a));
    const lerp = (a, b, f) => a + (b - a) * f;
    const easeIn = (x) => clamp(x) ** 2, easeOut = (x) => 1 - (1 - clamp(x)) ** 2;
    const pulse = (t, period = 1) => 0.5 - 0.5 * Math.cos((t / period) * Math.PI * 2);   // 0..1..0 every `period` s

    // ---------- environments ----------
    const sky = (p, stops) => rect(p, -400, -400, W + 800, H + 800, lin(stops));
    const ground = (p, y, top = C.grass, bottom = C.grassD) => rect(p, -400, y, W + 800, H + 800, lin([[0, top], [1, bottom]]));
    const glow = (p, x, y, r, c = C.lamp, a = 0.5) => circle(p, x, y, r, rad([[0, c, a], [0.45, c, a * 0.35], [1, c, 0]]));
    const orb = (p, x, y, r, c = "#e8e2cf", a = 0.3) => { const o = g(p); glow(o, x, y, r * 4.5, c, a); circle(o, x, y, r, c); return o; };
    const cloud = (p, x, y, s = 1, c = "#d9dde3", a = 0.85) => { const o = g(p, { opacity: a }); [[-90, 10, 70], [-20, -20, 95], [70, 0, 80], [130, 20, 55]].forEach(([dx, dy, r]) => circle(o, dx, dy, r, c));
      rect(o, -150, 10, 320, 70, c, { rx: 35 }); tf(o, x, y, 0, s); return o; };
    const hills = (p, y, col, { amp = 60, n = 5, seed: sd = 3 } = {}) => { const r = prng(sd); let d = `M -400 ${y}`; const step = (W + 800) / n;
      for (let i = 0; i < n; i++) { const x0 = -400 + i * step; d += ` Q ${x0 + step / 2} ${y - amp * (0.4 + r())} ${x0 + step} ${y}`; } d += ` L ${W + 400} ${H + 400} L -400 ${H + 400} Z`; return path(p, d, col); };
    const tree = (p, x, y, s = 1, c = C.leaf) => { const o = g(p); rect(o, -9, -90, 18, 92, C.woodD, { rx: 6 }); circle(o, 0, -150, 70, c); circle(o, -45, -110, 48, c); circle(o, 45, -112, 50, c);
      circle(o, -18, -170, 34, C.leafL, { opacity: 0.6 }); tf(o, x, y, 0, s); return o; };
    // blurred city lights (depth): put behind everything
    const bokeh = (p, n, { y0 = 300, y1 = 1100, sd = 14, r = [10, 34], colors = ["#fbe6c0", C.amber, C.blue], seed: sd2 = 21 } = {}) => { const q = prng(sd2), o = g(p, { filter: blur(sd) });
      for (let i = 0; i < n; i++) circle(o, q() * W, lerp(y0, y1, q()), lerp(r[0], r[1], q()), colors[Math.floor(q() * colors.length)], { opacity: lerp(0.35, 0.9, q()) }); return o; };
    // silhouette skyline with lit windows, standing on y
    const skyline = (p, y, col, { hMin = 160, hMax = 560, lit = 0.25, win = C.amber, seed: sd = 5 } = {}) => { const q = prng(sd), o = g(p); let x = -120;
      while (x < W + 120) { const w = lerp(70, 170, q()), h = lerp(hMin, hMax, q()); rect(o, x, y - h, w, h + 60, col);
        for (let yy = y - h + 24; yy < y - 20; yy += 34) for (let xx = x + 14; xx < x + w - 18; xx += 26) if (q() < lit) rect(o, xx, yy, 12, 16, win, { opacity: lerp(0.5, 1, q()) });
        x += w + lerp(4, 30, q()); } return o; };
    // top-down city map: road grid + blocks; returns the group (add pins/routes on top)
    const cityMap = (p, { x0 = -300, y0 = -300, cols = 7, rows = 9, cell = 260, road = 46, base = "#2a2f38", block = "#3a404c", top = "#444b58", seed: sd = 9 } = {}) => { const q = prng(sd), o = g(p);
      rect(o, x0, y0, cols * cell + road, rows * cell + road, base);
      for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) { const x = x0 + road + c * cell, y = y0 + road + r * cell, s = cell - road, h = lerp(10, 34, q());
        rect(o, x, y + h, s, s, "#12151b"); rect(o, x, y, s, s, block); rect(o, x + 14, y + 14, s - 28, s - 28, top); } return o; };
    const pin = (p, x, y, c = C.red, s = 1) => { const o = g(p); path(o, "M 0 0 C -10 -30 -40 -50 -40 -80 A 40 40 0 1 1 40 -80 C 40 -50 10 -30 0 0 Z", c); circle(o, 0, -80, 15, C.cream); tf(o, x, y, 0, s); return o; };

    // ---------- subjects ----------
    // building: origin = middle of its base; draw at (x, yBase). Sway with K.sway(b, x, yBase, dx, h).
    const building = (p, x, y, w, h, { col = "#3a4458", side = null, win = C.amber, lit = 0.3, cols = null, floorH = 46, roof = true, seed: sd = 13 } = {}) => { const q = prng(sd), o = g(p), b = g(o);
      rect(b, -w / 2, -h, w, h, col); rect(b, w / 2 - w * 0.22, -h, w * 0.22, h, side || "#000", { opacity: side ? 1 : 0.22 });
      const nc = cols || Math.max(2, Math.round(w / 48)), cw = w / nc;
      for (let yy = -h + 22; yy < -floorH * 0.6; yy += floorH) for (let c = 0; c < nc; c++) { const on = q() < lit;
        rect(b, -w / 2 + c * cw + cw * 0.22, yy, cw * 0.56, floorH * 0.5, on ? win : "#10141c", { opacity: on ? lerp(0.6, 1, q()) : 0.55 }); }
      if (roof) { rect(b, -w / 2 - 8, -h - 14, w + 16, 16, side || "#2a3242"); rect(b, -w * 0.15, -h - 50, w * 0.08, 38, "#2a3242"); }
      o.body = b; tf(o, x, y); return o; };
    // bend a building (or any group drawn up from its base) so its top moves dx px: skew about the base line
    const sway = (e, x, y, dx = 0, h = 600, rot = 0) => { e.setAttribute("transform", `translate(${x} ${y}) rotate(${rot}) skewX(${(-Math.atan2(dx, h) * 180) / Math.PI})`); return e; };
    const car = (p, x, y, s = 1, col = "#7a4b3e") => { const o = g(p); path(o, "M -130 -30 L -110 -70 L -50 -100 L 50 -100 L 100 -64 L 135 -56 L 140 -20 L -130 -20 Z", col);
      path(o, "M -40 -92 L 40 -92 L 80 -64 L -95 -64 Z", "#9fc3d6", { opacity: 0.55 }); circle(o, -80, -18, 26, "#15171c"); circle(o, 85, -18, 26, "#15171c"); circle(o, -80, -18, 10, C.steel); circle(o, 85, -18, 10, C.steel);
      tf(o, x, y, 0, s); return o; };
    // airliner: plane(p, x, y, s, { view: "side" (nose → right) | "top" (nose ↑), body, belly, tail, win }) — rotate with tf on the returned group
    const plane = (p, x, y, s = 1, { view = "side", body = "#eeebe3", belly = "#c9c4b8", tail = C.alert, win = "#3d4656", eng = "#a9a59b" } = {}) => { const o = g(p);
      if (view === "top") { poly(o, [[0, -60], [320, 70], [320, 110], [0, 40], [-320, 110], [-320, 70]], belly);
        ellipse(o, 150, 60, 22, 46, eng); ellipse(o, -150, 60, 22, 46, eng); poly(o, [[0, 210], [120, 280], [120, 300], [0, 270], [-120, 300], [-120, 280]], belly);
        rect(o, -34, -330, 68, 640, body, { rx: 34 }); path(o, "M -20 -280 Q 0 -300 20 -280 L 18 -262 L -18 -262 Z", win); rect(o, -6, 230, 12, 90, tail, { rx: 6 }); }
      else { poly(o, [[-250, -30], [-322, -168], [-268, -168], [-170, -30]], tail); ellipse(o, -262, 4, 70, 14, belly);
        path(o, "M -300 -6 Q -300 -44 -250 -46 L 190 -46 Q 290 -40 322 6 Q 290 36 190 36 L -250 36 Q -300 34 -300 -6 Z", body);
        path(o, "M -296 14 Q -280 34 -250 36 L 190 36 Q 290 36 322 6 L 300 16 Q 260 22 190 22 L -250 22 Z", belly);
        for (let xx = -210; xx <= 170; xx += 24) circle(o, xx, -16, 6, win); path(o, "M 262 -30 Q 290 -24 304 -6 L 270 -6 Z", win);
        poly(o, [[-60, 14], [70, 14], [-10, 92], [-74, 92]], belly); rect(o, -40, 28, 96, 34, eng, { rx: 17 }); }
      tf(o, x, y, 0, s); return o; };
    // arrow: { g, shaft, head } — drawArrow(a, f) draws it on (f 0..1)
    const arrow = (p, x1, y1, x2, y2, c = C.yellow, w = 12) => { const o = g(p), a = Math.atan2(y2 - y1, x2 - x1), L = w * 3.2;
      const ex = x2 - Math.cos(a) * L * 0.6, ey = y2 - Math.sin(a) * L * 0.6;
      const shaft = drawOn(path(o, `M ${x1} ${y1} L ${ex} ${ey}`, "none", { stroke: c, "stroke-width": w, "stroke-linecap": "round" }));
      const head = poly(o, [[x2, y2], [x2 - Math.cos(a - 0.45) * L, y2 - Math.sin(a - 0.45) * L], [x2 - Math.cos(a + 0.45) * L, y2 - Math.sin(a + 0.45) * L]], c, { opacity: 0 });
      return { g: o, shaft, head }; };
    const drawArrow = (a, f) => { draw(a.shaft, f / 0.85); op(a.head, (f - 0.8) / 0.2); };
    // dial gauge: { g, set(v 0..1) } — needle sweeps from left to right over the upper half circle
    const gauge = (p, cx, cy, r, { track = "#2a3242", fill = C.yellow, needle = C.cream, w = 26 } = {}) => { const o = g(p);
      const arc = (f) => { const a0 = Math.PI, a1 = Math.PI + Math.PI * f; return `M ${cx + r * Math.cos(a0)} ${cy + r * Math.sin(a0)} A ${r} ${r} 0 0 1 ${cx + r * Math.cos(a1)} ${cy + r * Math.sin(a1)}`; };
      path(o, arc(1), "none", { stroke: track, "stroke-width": w, "stroke-linecap": "round" });
      const val = path(o, arc(0.001), "none", { stroke: fill, "stroke-width": w, "stroke-linecap": "round" });
      const nd = g(o); line(nd, 0, 0, -r * 0.82, 0, needle, 8); circle(nd, 0, 0, 18, needle);
      return { g: o, set(v) { v = clamp(v); val.setAttribute("d", arc(Math.max(0.001, v))); tf(nd, cx, cy, v * 180); } }; };

    // ---------- motion layers (all pure functions of t) ----------
    // wind streaks across a band: update(t, strength 0..1)
    const windLines = (p, { n = 16, x0 = -200, x1 = W + 200, y0 = 300, y1 = 1300, c = "#dfe6ee", len = [120, 320], speed = 900, w = 4, seed: sd = 31 } = {}) => { const q = prng(sd), o = g(p);
      const L = Array.from({ length: n }, () => ({ e: path(o, "", "none", { stroke: c, "stroke-width": w * lerp(0.6, 1.2, q()), "stroke-linecap": "round" }), y: lerp(y0, y1, q()), off: q(), l: lerp(len[0], len[1], q()), v: lerp(0.7, 1.3, q()) }));
      return { g: o, update(t, s = 1) { const span = x1 - x0; L.forEach((k) => { const x = x0 + (((k.off * span + t * speed * k.v) % span) + span) % span, l = k.l * (0.4 + 0.6 * s), wob = 14 * Math.sin(t * 3 + k.off * 9);
        k.e.setAttribute("d", `M ${x - l} ${k.y + wob} Q ${x - l / 2} ${k.y + wob - 12} ${x} ${k.y + wob}`); op(k.e, s * 0.75 * Math.sin(Math.PI * ((x - x0) / span))); }); } }; };
    // dust / rain / snow / bubbles that wrap inside a box: update(t, { vx, vy })
    const particles = (p, n, { x0 = 0, x1 = W, y0 = 0, y1 = H, r = [2, 6], c = "#d9d2c0", a = 0.45, shape = "dot", seed: sd = 41 } = {}) => { const q = prng(sd), o = g(p);
      const P = Array.from({ length: n }, () => ({ e: shape === "streak" ? line(o, 0, 0, 0, 22, c, lerp(r[0], r[1], q()), { opacity: a }) : circle(o, 0, 0, lerp(r[0], r[1], q()), c, { opacity: a * lerp(0.5, 1, q()) }), x: q(), y: q(), v: lerp(0.6, 1.4, q()) }));
      return { g: o, update(t, { vx = 0, vy = 40 } = {}) { const w = x1 - x0, h = y1 - y0;
        P.forEach((k) => { const x = x0 + ((((k.x * w + t * vx * k.v) % w) + w) % w), y = y0 + ((((k.y * h + t * vy * k.v) % h) + h) % h); k.e.setAttribute("transform", `translate(${x} ${y})`); }); } }; };
    // expanding rings (impact, signal, ripple): update(t, strength 0..1)
    const ripples = (p, x, y, { n = 3, c = "#e6f2f8", w = 4, r = [20, 260], ry = 1, period = 1.4 } = {}) => { const o = g(p);
      const R = Array.from({ length: n }, () => ellipse(o, x, y, 1, 1, "none", { stroke: c, "stroke-width": w, opacity: 0 }));
      return { g: o, update(t, s = 1) { R.forEach((e, i) => { const f = ((t / period + i / n) % 1 + 1) % 1, rr = lerp(r[0], r[1], f); set(e, { rx: rr, ry: rr * ry }); op(e, s * (1 - f) * 0.9); }); } }; };
    // water surface between y and the bottom: update(t, amp)
    const waves = (p, y, { c = C.sea, hi = "#4f7aa0", len = 220, amp = 14 } = {}) => { const o = g(p), body = path(o, "", c), crest = path(o, "", "none", { stroke: hi, "stroke-width": 6, opacity: 0.8 });
      return { g: o, update(t, a = amp) { let d = ""; for (let x = -400; x <= W + 400; x += 40) d += `${x === -400 ? "M" : "L"} ${x} ${(y + a * Math.sin((x / len) * Math.PI * 2 + t * 2.2) + a * 0.4 * Math.sin(x / 90 - t * 3.1)).toFixed(1)} `;
        crest.setAttribute("d", d); body.setAttribute("d", `${d} L ${W + 400} ${H + 400} L -400 ${H + 400} Z`); } }; };

    // ---------- characters (ONLY when the project was created with characters: true) ----------
    const SKIN = "#c99a78", SKIN_D = "#a97d5f";
    // side-view rig, faces right, feet at (0, 0), ~620 px tall at scale 1: rig(p, colours).at(x, floorY, scale, flip).pose(K.P.run(t * 13))
    const rig = (parent, o = {}) => {
      const c = { shirt: "#3f6f8f", shirtD: "#2c5168", pants: "#2c303b", pantsD: "#21242d", shoe: "#1a1c22", skin: SKIN, skinD: SKIN_D, hair: "#1f1a18", ...o };
      const root = g(parent);
      const limb = (p, len, w, col) => { const gg = g(p); rect(gg, -w / 2, -w / 2, w, len + w / 2, col, { rx: w / 2 }); return gg; };
      const leg = (p, dark) => { const hip = g(p); limb(hip, 150, 50, dark ? c.pantsD : c.pants); const knee = g(hip); tf(knee, 0, 150); limb(knee, 140, 44, dark ? c.pantsD : c.pants);
        rect(knee, -22, 128, 74, 30, c.shoe, { rx: 12 }); return { hip, knee }; };
      const arm = (p, dark) => { const sh = g(p); limb(sh, 125, 38, dark ? c.shirtD : c.shirt); const el2 = g(sh); tf(el2, 0, 122); limb(el2, 112, 32, dark ? c.skinD : c.skin);
        circle(el2, 0, 120, 21, dark ? c.skinD : c.skin); return { sh, el: el2 }; };
      const legF = leg(root, true);
      const torso = g(root);
      const armF = arm(torso, true);
      rect(torso, -56, -255, 112, 270, c.shirt, { rx: 44 });
      rect(torso, -56, -245, 34, 250, c.shirtD, { rx: 17, opacity: 0.85 });
      rect(torso, -14, -285, 28, 45, c.skinD);
      const head = g(torso); tf(head, 0, -280);
      ellipse(head, 6, -62, 52, 60, c.skin);
      path(head, "M -48 -60 C -52 -120 30 -140 58 -92 C 40 -100 20 -96 6 -84 C -6 -70 -14 -50 -30 -20 C -44 -24 -50 -40 -48 -60 Z", c.hair);
      ellipse(head, -10, -56, 9, 13, c.skinD);
      const legN = leg(root, false);
      const armN = arm(torso, false);
      const r = { root, torso, head, legN, legF, armN, armF, x: 0, y: 0, s: 1, flip: 1 };
      r.at = (x, y, s = 1, flip = 1) => { Object.assign(r, { x, y, s, flip }); return r; };
      r.pose = (p = {}) => {
        const q = { torso: 0, head: 0, sN: 6, eN: -12, sF: -6, eF: -12, hN: 0, kN: 0, hF: 0, kF: 0, dy: 0, ...p };
        tf(root, r.x, r.y + q.dy * r.s, 0, r.s * r.flip, r.s);
        tf(torso, 0, -300, q.torso); tf(head, 0, -280, q.head);
        tf(legN.hip, 0, -300, q.hN); tf(legN.knee, 0, 150, q.kN); tf(legF.hip, 0, -300, q.hF); tf(legF.knee, 0, 150, q.kF);
        tf(armN.sh, 4, -228, q.sN); tf(armN.el, 0, 122, q.eN); tf(armF.sh, -4, -228, q.sF); tf(armF.el, 0, 122, q.eF);
        return r;
      };
      return r.pose();
    };
    const P = {
      stand: (t = 0) => ({ torso: 1 * Math.sin(t * 1.3), head: 2 * Math.sin(t * 0.8), sN: 6, eN: -12, sF: -4, eF: -10 }),
      run: (ph) => { const s = Math.sin(ph); return { torso: 14, head: -8, hN: -38 * s, kN: 22 + 38 * Math.max(0, Math.sin(ph - 1.2)), hF: 38 * s, kF: 22 + 38 * Math.max(0, Math.sin(ph + Math.PI - 1.2)),
        sN: 42 * s, eN: -80, sF: -42 * s, eF: -80, dy: -10 * Math.abs(Math.cos(ph)) }; },
      brace: () => ({ torso: -10, head: -14, sN: -150, eN: -40, sF: -140, eF: -50, hN: -10, kN: 14, hF: 12, kF: 10, dy: 6 }),
      crouch: (t = 0) => ({ torso: 72 + 2 * Math.sin(t * 7), head: -46, hN: -112, kN: 152, hF: -104, kF: 150, sN: -58, eN: -38, sF: -100, eF: -60, dy: 210 }),
      flinch: () => ({ torso: -18, head: -20, sN: -120, eN: -100, sF: -95, eF: -110, hN: 14, kN: 10, hF: -6, kF: 16, dy: 0 }),
      sit: (t = 0) => ({ torso: -4, head: 4 * Math.sin(t), hN: -90, kN: 90, hF: -86, kF: 92, sN: -20, eN: -60, sF: -14, eF: -50, dy: 150 }),
    };
    const backView = (parent, o = {}) => {
      const c = { shirt: "#3f6f8f", shirtD: "#2c5168", hair: "#1f1a18", skin: SKIN_D, ...o };
      const root = g(parent);
      path(root, "M -330 260 C -320 60 -230 10 -120 0 L 120 0 C 230 10 320 60 330 260 Z", c.shirt);
      path(root, "M -330 260 C -320 60 -230 10 -120 0 L -60 0 C -150 30 -210 120 -220 260 Z", c.shirtD, { opacity: 0.8 });
      rect(root, -52, -70, 104, 90, c.skin, { rx: 30 });
      ellipse(root, 0, -150, 110, 125, c.hair);
      ellipse(root, -108, -130, 16, 26, c.skin);
      ellipse(root, 108, -130, 16, 26, c.skin);
      return root;
    };
    const runnerBack = (parent, col = "#2a3040") => {
      const root = g(parent);
      const lL = rect(root, -26, -150, 22, 150, col, { rx: 10 }), lR = rect(root, 4, -150, 22, 150, col, { rx: 10 });
      const aL = rect(root, -58, -300, 20, 120, col, { rx: 10 }), aR = rect(root, 38, -300, 20, 120, col, { rx: 10 });
      rect(root, -40, -310, 80, 170, col, { rx: 26 });
      circle(root, 0, -345, 34, col);
      return { root, run(ph, x, y, s) { tf(root, x, y + -8 * Math.abs(Math.sin(ph)) * s, 0, s, s); set(lL, { height: 150 - 40 * Math.max(0, Math.sin(ph)), y: -150 }); set(lR, { height: 150 - 40 * Math.max(0, -Math.sin(ph)), y: -150 });
        tf(aL, 0, 0, 14 * Math.sin(ph)); tf(aR, 0, 0, -14 * Math.sin(ph)); } };
    };

    // =====================================================================================================================
    // v2 — "reference look": muted daylight palette, atmospheric haze, blurred foreground, HUD stat cards, rule signs,
    // info pills, notes, pictogram diagrams, rulers, water lines, oblique aerial maps, comic onomatopoeia.
    // Widgets that take { tIn, tOut } animate themselves from the clock (K.fx runs every frame) — no per-frame code needed.
    // =====================================================================================================================
    Object.assign(C, {
      haze: "#dfe2d6", mist: "#ebe7da", fogD: "#b7c0b8", skyDay: "#c3d2cf", skyDayL: "#e3e5d8",
      sage: "#9db39a", sageL: "#bccbb4", sageD: "#738c70", meadow: "#8faa6e", meadowL: "#a8be88", meadowD: "#6e8b57",
      forest: "#5f7d58", forestD: "#4a6447", teal: "#7fa9a6", tealL: "#a9c7c1", tealD: "#4f7e7c",
      sand: "#d6c4a0", sandD: "#b9a37c", beige: "#e3d7bf", mud: "#8c7553", mudL: "#a99272", mudD: "#6b583e",
      clay: "#b8735a", brick: "#a95545", ochre: "#c99a32", ochreD: "#9a7220", mustard: "#efc34a", navy: "#2f3d5a", navyL: "#4a5d80",
      card: "#f1ece1", cardD: "#e3dccd", cardLine: "#3a3833", inkS: "#26272b", muted: "#7f7a70",
      pict: "#1f2227", tile: "#ece6d8", tileLine: "#d8cfbd", alert: "#cf3e36", skin: "#d9a27e",
    });
    // sky presets for K.sky(p, K.SKY.day)
    const SKY = {
      day: [[0, "#aebfbd"], [0.5, "#cfd9d2"], [1, "#e6e5d7"]], haze: [[0, "#cfd6cf"], [1, "#ecE9dc"]],
      dusk: [[0, "#5d6a82"], [0.55, "#b39a8c"], [1, "#e2c6a4"]], rain: [[0, "#7f8b8f"], [0.6, "#a7b0ae"], [1, "#c4c7bd"]],
      night: [[0, "#151c2c"], [0.6, "#2a3550"], [1, "#4b4d5c"]], paper: [[0, "#efe8d8"], [1, "#e2d8c3"]],
    };

    // --- per-frame tickers + timing helpers ---
    const tickers = [];
    const tick = (fn) => { tickers.push(fn); return fn; };
    // keyframes [[t, v], …] → eased value at t (holds the ends)
    const keyed = (keys, t) => { if (!keys || !keys.length) return 0; if (t <= keys[0][0]) return keys[0][1];
      for (let i = 1; i < keys.length; i++) if (t < keys[i][0]) { const [ta, va] = keys[i - 1], [tb, vb] = keys[i]; return lerp(va, vb, ease((t - ta) / Math.max(1e-3, tb - ta))); }
      return keys[keys.length - 1][1]; };
    // visibility envelope 0..1 for [tIn, tOut)
    const env = (t, tIn, tOut, fin = 0.3, fout = 0.22) => { if (tIn == null) return tOut != null && t >= tOut ? 0 : 1; if (t < tIn) return 0;
      let v = clamp((t - tIn) / fin); if (tOut != null) v = Math.min(v, clamp((tOut - t) / fout)); return v; };
    const backOut = (x) => { x = clamp(x); const c1 = 2.0, c3 = c1 + 1; return 1 + c3 * (x - 1) ** 3 + c1 * (x - 1) ** 2; };
    // widget = outer <g> (position) > .a <g> (animation) — appear() pops .a in/out around (ox, oy)
    const widget = (p, x, y) => { const o = g(p); tf(o, x, y); o.a = g(o); return o; };
    const appear = (w, t, tIn, tOut, { from = 0.86, dx = 0, dy = 18, ox = 0, oy = 0 } = {}) => {
      const f = env(t, tIn, tOut); if (f <= 0) { w.setAttribute("display", "none"); return 0; } w.removeAttribute("display");
      const k = tIn == null ? 1 : clamp((t - tIn) / 0.34), s = lerp(from, 1, backOut(k));
      w.a.setAttribute("transform", `translate(${ox + dx * (1 - k)} ${oy + dy * (1 - k)}) scale(${s}) translate(${-ox} ${-oy})`); op(w.a, f); return f; };
    const args = (a, b) => (a && a.nodeType ? { ...(b || {}), p: a } : { ...(a || {}) });
    // text helpers: rich("น้ำสูง [15 ซม.]") colours [bracketed] parts; tw() measures once fonts are in (fallback = estimate)
    const KAN = "Kanit, sans-serif";
    const rich = (p, x, y, s, a = {}, acc = C.ochreD) => { const e = el("text", { x, y, "font-family": KAN, ...a }, p);
      String(s).split(/(\[[^\]]*\])/).forEach((part) => { if (!part) return; const hl = part[0] === "[";
        const ts = el("tspan", hl ? { fill: acc, "font-weight": 700 } : {}, e); ts.textContent = hl ? part.slice(1, -1) : part; }); return e; };
    const est = (s, size) => [...String(s).replace(/\[|\]/g, "")].filter((ch) => !/[ัิ-ฺ็-๎]/.test(ch)).length * size * 0.56;
    const tw = (e, fb) => { try { const b = e.getBBox(), w = b.x + b.width - (+e.getAttribute("x") || 0); return w > 0 ? w : fb; } catch (_) { return fb; } };
    const fmtN = (v, dec = 0) => { const s = Math.abs(v).toFixed(dec), [i, d] = s.split("."); return (v < 0 ? "−" : "") + i.replace(/\B(?=(\d{3})+(?!\d))/g, ",") + (d ? "." + d : ""); };

    // --- icons (48-unit box centred on 0,0; stroked unless fill) ---
    const ICONS = {
      info: { c: [[0, 0, 20]], d: "M 0 -1 L 0 11", dots: [[0, -10, 3]] },
      warn: { d: "M 0 -19 L 20 16 L -20 16 Z M 0 -6 L 0 5", dots: [[0, 10.5, 2.6]] },
      x: { d: "M -10 -10 L 10 10 M 10 -10 L -10 10" }, check: { d: "M -13 0 L -4 9 L 13 -9" },
      drop: { d: "M 0 -20 C 8 -8 14 0 14 7 A 14 14 0 0 1 -14 7 C -14 0 -8 -8 0 -20 Z" },
      wave: { d: "M -19 -7 Q -13 -13 -7 -7 T 5 -7 T 17 -7 M -19 5 Q -13 -1 -7 5 T 5 5 T 17 5 M -19 15 L 19 15" },
      plane: { fill: 1, d: "M 21 0 L 5 -3 L -5 -19 L -11 -19 L -4 -3 L -14 -3 L -18 -10 L -22 -10 L -19 0 L -22 10 L -18 10 L -14 3 L -4 3 L -11 19 L -5 19 L 5 3 Z" },
      clock: { c: [[0, 0, 19]], d: "M 0 -11 L 0 0 L 8 6" }, home: { d: "M -17 0 L 0 -15 L 17 0 M -11 -5 L -11 16 L 11 16 L 11 -5 M -4 16 L -4 6 L 4 6 L 4 16" },
      user: { c: [[0, -9, 8]], d: "M -14 17 C -14 3 14 3 14 17" }, users: { c: [[-7, -8, 7], [9, -6, 6]], d: "M -19 16 C -19 4 5 4 5 16 M 8 4 C 15 4 19 9 19 15" },
      bolt: { fill: 1, d: "M 3 -21 L -12 3 L -1 3 L -4 21 L 12 -4 L 1 -4 Z" },
      pin: { d: "M 0 19 C -6 9 -14 1 -14 -6 A 14 14 0 1 1 14 -6 C 14 1 6 9 0 19 Z", c: [[0, -6, 5]] },
      eye: { d: "M -20 0 Q 0 -16 20 0 Q 0 16 -20 0 Z", c: [[0, 0, 6]] }, radar: { c: [[0, 0, 19], [0, 0, 9]], d: "M 0 0 L 13 -13" },
      shield: { d: "M 0 -19 L 15 -12 L 15 2 C 15 11 8 16 0 19 C -8 16 -15 11 -15 2 L -15 -12 Z" },
      updown: { d: "M -9 -5 L 0 -15 L 9 -5 M -9 5 L 0 15 L 9 5" }, arrow: { d: "M -15 0 L 15 0 M 6 -9 L 15 0 L 6 9" },
      building: { d: "M -13 19 L -13 -17 L 13 -17 L 13 19 Z M -6 -9 L -3 -9 M 3 -9 L 6 -9 M -6 -1 L -3 -1 M 3 -1 L 6 -1 M -6 7 L -3 7 M 3 7 L 6 7" },
      signal: { d: "M -15 -3 A 21 21 0 0 1 15 -3 M -8 5 A 11 11 0 0 1 8 5", dots: [[0, 13, 3]] },
      wind: { d: "M -19 -6 L 7 -6 A 5 5 0 1 0 2 -11 M -19 3 L 13 3 A 5 5 0 1 1 8 8 M -19 12 L -2 12" },
      thermo: { d: "M -4 5 L -4 -15 A 4 4 0 0 1 4 -15 L 4 5 A 8 8 0 1 1 -4 5 Z" },
      fish: { d: "M -17 0 Q -2 -13 12 0 Q -2 13 -17 0 Z M 12 0 L 20 -7 L 20 7 Z", dots: [[-9, -2, 2]] },
      tree: { c: [[0, -6, 12]], d: "M 0 6 L 0 19" }, phone: { d: "M -9 -18 L 9 -18 L 9 18 L -9 18 Z", dots: [[0, 12, 2.4]] },
      bell: { d: "M -12 8 L -12 -2 A 12 12 0 0 1 12 -2 L 12 8 L 15 11 L -15 11 Z", dots: [[0, 16, 3]] },
      car: { d: "M -18 7 L -18 -1 L -12 -10 L 12 -10 L 18 -1 L 18 7 Z", c: [[-9, 9, 4], [9, 9, 4]] },
      flag: { d: "M -12 19 L -12 -18 M -12 -16 L 14 -10 L -12 -3" }, fire: { fill: 1, d: "M 0 -20 C 6 -10 15 -4 13 7 A 13 13 0 0 1 -13 7 C -14 -1 -7 -4 -5 -11 C -2 -6 1 -5 2 -7 C 3 -11 1 -15 0 -20 Z" },
      people: { c: [[-9, -9, 6], [9, -9, 6]], d: "M -18 15 C -18 3 0 3 0 15 M 0 15 C 0 3 18 3 18 15" },
      ruler: { d: "M -19 -7 L 19 -7 L 19 7 L -19 7 Z M -12 -7 L -12 0 M -5 -7 L -5 -2 M 2 -7 L 2 0 M 9 -7 L 9 -2" },
      gauge: { d: "M -18 8 A 18 18 0 1 1 18 8 M 0 4 L 9 -9", dots: [[0, 4, 3]] },
    };
    const icon = (p, name, x = 0, y = 0, s = 1, c = C.inkS, w = 4) => { const o = g(p), I = ICONS[name] || ICONS.info;
      const st = { stroke: c, "stroke-width": w, "stroke-linecap": "round", "stroke-linejoin": "round" };
      if (I.d) path(o, I.d, I.fill ? c : "none", I.fill ? {} : st);
      (I.c || []).forEach(([cx, cy, r]) => circle(o, cx, cy, r, "none", st)); (I.dots || []).forEach(([cx, cy, r]) => circle(o, cx, cy, r, c));
      tf(o, x, y, 0, s); return o; };
    // round icon badge (cream disc with ring)
    const badge = (p, x, y, r, name, { bg = C.cardD, c = C.inkS, ring = "#cfc6b4" } = {}) => { const o = g(p);
      circle(o, x, y, r, bg, { stroke: ring, "stroke-width": Math.max(2, r * 0.07) }); icon(o, name, x, y, r / 34, c, 4); return o; };
    // cream card box with left accent bar, thin border and soft drop shadow; .size(w, h) re-fits it
    const cardBox = (p, w, h, { accent = C.ochre, fill = C.card, line = C.cardLine, r = 12, shadow = true } = {}) => { const o = g(p);
      const sh = shadow ? rect(o, 4, 12, w, h, "#2b241a", { rx: r, opacity: 0.32, filter: blur(10) }) : null;
      const bg = rect(o, 0, 0, w, h, fill, { rx: r }), bar = accent ? path(o, "", accent) : null, bd = rect(o, 0, 0, w, h, "none", { rx: r, stroke: line, "stroke-width": 2.5 });
      o.size = (W2, H2) => { [sh, bg, bd].forEach((e) => e && set(e, { width: W2, height: H2 })); if (bar) set(bar, { d: `M ${r} 0 L ${r} ${H2} A ${r} ${r} 0 0 1 0 ${H2 - r} L 0 ${r} A ${r} ${r} 0 0 1 ${r} 0 Z` }); o.w = W2; o.h = H2; };
      o.size(w, h); return o; };

    // --- atmosphere ---
    // haze(amount 0..1, colour, blurSd) → filter url: blends a layer toward the fog colour (+ optional blur) — far layers: g(c, { filter: K.haze(0.55, C.haze, 4) })
    const hzs = {};
    const haze = (a = 0.45, c = C.haze, sd = 0) => { const id = `k-hz${Math.round(a * 100)}-${String(c).replace(/[^0-9a-z]/gi, "")}-${String(sd).replace(".", "_")}`;
      if (!hzs[id]) { const f = el("filter", { id, x: "-20%", y: "-20%", width: "140%", height: "140%", "color-interpolation-filters": "sRGB" }, defs);
        if (sd) el("feGaussianBlur", { in: "SourceGraphic", stdDeviation: sd, result: "b" }, f);
        el("feFlood", { "flood-color": c, result: "fl" }, f); el("feComposite", { in: "fl", in2: sd ? "b" : "SourceGraphic", operator: "in", result: "fc" }, f);
        el("feComposite", { in: sd ? "b" : "SourceGraphic", in2: "fc", operator: "arithmetic", k1: 0, k2: 1 - a, k3: a, k4: 0 }, f); hzs[id] = 1; }
      return `url(#${id})`; };
    // fog band: transparent at y0 → colour (a) in the middle → fading toward y1
    const fog = (p, { y0 = 500, y1 = 1300, c = C.haze, a = 0.75, peak = 0.55 } = {}) => rect(p, -400, y0, W + 800, y1 - y0, lin([[0, c, 0], [peak, c, a], [1, c, 0]]));
    // distant tree line (round bushes) standing on y — wrap in a haze filter for depth
    const treeLine = (p, y, { c = C.sageD, n = 16, r = [40, 90], seed: sd = 17, x0 = -300, x1 = W + 300 } = {}) => { const q = prng(sd), o = g(p);
      rect(o, x0, y - 20, x1 - x0, 400, c); for (let i = 0; i < n; i++) { const x = lerp(x0, x1, (i + q() * 0.6) / n), rr = lerp(r[0], r[1], q()); circle(o, x, y - rr * 0.35, rr, c); } return o; };
    const palm = (p, x, y, s = 1, c = C.sageD) => { const o = g(p); path(o, "M -6 0 Q 4 -150 14 -300 L 22 -300 Q 12 -150 8 0 Z", c);
      [[-70, -20], [-25, -45], [25, -40], [70, -15], [0, -55]].forEach(([dx, dy]) => path(o, `M 18 -300 Q ${18 + dx * 0.6} ${-300 + dy - 30} ${18 + dx * 1.6} ${-300 - dy * -0.4 + 40}`, "none", { stroke: c, "stroke-width": 16, "stroke-linecap": "round" }));
      tf(o, x, y, 0, s); return o; };
    const fence = (p, y, { x0 = -200, x1 = W + 200, gap = 260, h = 170, c = C.wood, w = 18 } = {}) => { const o = g(p);
      rect(o, x0, y - h * 0.82, x1 - x0, w * 0.8, c); rect(o, x0, y - h * 0.42, x1 - x0, w * 0.8, c); for (let x = x0; x <= x1; x += gap) rect(o, x, y - h, w, h, c, { rx: 3 }); return o; };
    // diagram background: pale cream tiles / grid
    const tiles = (p, { x0 = -400, y0 = -400, x1 = W + 400, y1 = H + 400, cell = 120, c = C.tile, line = C.tileLine, w = 2, fine = 0 } = {}) => { const o = g(p);
      rect(o, x0, y0, x1 - x0, y1 - y0, c); let d = "";
      if (fine) for (let x = x0; x <= x1; x += cell / fine) d += `M ${x} ${y0} L ${x} ${y1} `;
      if (fine) for (let y = y0; y <= y1; y += cell / fine) d += `M ${x0} ${y} L ${x1} ${y} `;
      if (fine) path(o, d, "none", { stroke: line, "stroke-width": 1, opacity: 0.45 }); d = "";
      for (let x = x0; x <= x1; x += cell) d += `M ${x} ${y0} L ${x} ${y1} `; for (let y = y0; y <= y1; y += cell) d += `M ${x0} ${y} L ${x1} ${y} `;
      path(o, d, "none", { stroke: line, "stroke-width": w }); return o; };
    // circular "lens" window on paper: the scene's camera layer is clipped to a circle. Returns { set(r, cx, cy) }
    const lens = (s, { cx = 540, cy = 900, r = 440, bg = C.beige, ring = C.cardLine } = {}) => { s.root.firstChild.setAttribute("fill", bg);
      const id = `k-lens${gid++}`, cp = el("clipPath", { id }, defs), cc = circle(cp, cx, cy, r, "#000");
      const sh = circle(s.root, cx, cy + 14, r + 6, "#2b241a", { opacity: 0.3, filter: blur(12) }); s.root.insertBefore(sh, s.cam);
      const lg = g(s.root, { "clip-path": `url(#${id})` }); s.root.insertBefore(lg, s.hud); lg.appendChild(s.cam);
      const rg = g(s.root); s.root.insertBefore(rg, s.hud); const r1 = circle(rg, cx, cy, r, "none", { stroke: ring, "stroke-width": 5 });
      const r2 = circle(rg, cx, cy, r + 34, "none", { stroke: ring, "stroke-width": 2.5, "stroke-dasharray": "2 12", "stroke-linecap": "round", opacity: 0.45 });
      return { g: lg, set(R = r, X = cx, Y = cy) { [cc, r1].forEach((e) => set(e, { r: R, cx: X, cy: Y })); set(r2, { r: R + 34, cx: X, cy: Y }); set(sh, { r: R + 6, cx: X, cy: Y + 14 }); } }; };
    // out-of-focus foreground leaves from a frame corner ("tl" "tr" "bl" "br"); put it in s.hud. update(t, wind) rustles it
    const foliage = (p, { corner = "tl", s = 1, c = C.sageD, c2 = C.forest, sd = 12, n = 12, seed: sd2 = 5, a = 0.9 } = {}) => { const q = prng(sd2), o = g(p, { filter: blur(sd), opacity: a }), b = g(o);
      const cx = corner[1] === "l" ? -40 : W + 40, cy = corner[0] === "t" ? -40 : H + 40, dx = corner[1] === "l" ? 1 : -1, dy = corner[0] === "t" ? 0.55 : -0.45;
      path(b, `M 0 0 Q ${170 * s} ${60 * s * Math.sign(dy)} ${420 * s} ${420 * s * dy}`, "none", { stroke: C.woodD, "stroke-width": 16 * s, "stroke-linecap": "round", transform: dx < 0 ? "scale(-1 1)" : null });
      for (let i = 0; i < n; i++) { const f = (i + 0.5) / n, x = dx * lerp(30, 430, f) * s, y = dy * lerp(20, 430, f) * s + (q() - 0.5) * 60 * s, rot = (i % 2 ? 35 : -35) + dx * 20 + (q() - 0.5) * 40;
        const L = g(b), ll = lerp(70, 120, q()) * s, lw = lerp(26, 40, q()) * s; path(L, `M ${-ll} 0 Q 0 ${-lw * 1.5} ${ll} 0 Q 0 ${lw * 1.5} ${-ll} 0 Z`, i % 3 ? c : c2); tf(L, x, y, rot); }
      tf(o, cx, cy); return { g: o, update(t, wind = 1) { b.setAttribute("transform", `rotate(${wind * 1.6 * Math.sin(t * 1.3) + wind * 0.6 * Math.sin(t * 3.1)})`); } }; };
    // blurred foreground balcony railing across the bottom (or top) of the frame
    const railing = (p, { y = 1660, h = 300, c = "#2f3338", sd = 7, gap = 74, w = 18 } = {}) => { const o = g(p, { filter: blur(sd) });
      rect(o, -100, y, W + 200, 26, c); rect(o, -100, y + h - 30, W + 200, 22, c); for (let x = -40; x < W + 60; x += gap) rect(o, x, y, w, h, c); return o; };
    // slanted rain streaks: update(t, strength 0..1)
    const rain = (p, { n = 80, c = "#eef2f0", a = 0.35, angle = 12, len = [50, 120], speed = 2300, w = 2.5, seed: sd = 61, y0 = -200, y1 = H + 200 } = {}) => { const q = prng(sd), o = g(p);
      const k = Math.tan((angle * Math.PI) / 180), R = Array.from({ length: n }, () => ({ e: line(o, 0, 0, 0, 0, c, w * lerp(0.6, 1.2, q()), { opacity: a * lerp(0.4, 1, q()) }), x: q(), y: q(), l: lerp(len[0], len[1], q()), v: lerp(0.8, 1.25, q()) }));
      return { g: o, update(t, s = 1) { const hh = y1 - y0; R.forEach((r) => { const y = y0 + ((r.y * hh + t * speed * r.v) % hh), x = -200 + ((r.x * (W + 400) - (y - y0) * k) % (W + 400) + W + 400) % (W + 400);
        set(r.e, { x1: x, y1: y, x2: x + r.l * k, y2: y - r.l }); op(r.e, s * a * 1.4); }); } }; };

    // --- HUD: stat cards (count-up), chip row, stat stack, tube gauge, note ---
    // statCard({ x, y, icon, label, value, from, unit, plus, dec, tIn, tOut, t0, d }) — number counts from→value from t0 (default tIn) over d
    const statCard = (a, b) => { const o0 = args(a, b), { p = ui, x = 70, y = 300, icon: ic = "info", label = "", value = 0, from = 0, unit = "", plus = "", dec = 0, tIn, tOut, t0, d = 0.9, accent = C.ochre, keys } = o0;
      const h = 150, w = widget(p, x, y), box = cardBox(w.a, 330, h, { accent });
      badge(w.a, 78, h / 2, 44, ic); const lab = rich(w.a, 140, 52, label, { "font-size": 30, "font-weight": 500, fill: C.muted });
      const num = el("text", { x: 140, y: 126, "font-family": KAN, fill: C.inkS }, w.a), nv = el("tspan", { "font-size": 84, "font-weight": 800 }, num), nu = el("tspan", { "font-size": 32, "font-weight": 600, dx: 10 }, num);
      nu.textContent = unit; const fw = est(fmtN(value, dec) + plus, 84) + est(unit, 32) + 10;
      const card = { g: w, value: null, tIn, tOut };
      tick((t) => { if (!appear(w, t, card.tIn, card.tOut, { dx: -34, dy: 0, ox: 0, oy: h / 2 })) return;
        const v = card.value != null ? card.value : keys ? keyed(keys, t) : lerp(from, value, easeOut((t - (t0 ?? card.tIn ?? 0)) / d)); nv.textContent = fmtN(v, dec) + plus;
        const tw2 = Math.max(tw(lab, est(label, 30)), tw(num, fw)); if (Math.abs((box.w || 0) - (166 + tw2)) > 2) box.size(Math.max(300, 166 + tw2), h); });
      return card; };
    // small chip: icon + number + unit (h 64)
    const chip = (p, { icon: ic = "info", value = "", unit = "", accent = C.ochre } = {}) => { const w = widget(p, 0, 0), box = cardBox(w.a, 150, 64, { accent, r: 10 });
      badge(w.a, 38, 32, 21, ic); const tx = el("text", { x: 68, y: 45, "font-family": KAN, fill: C.inkS }, w.a); el("tspan", { "font-size": 36, "font-weight": 800 }, tx).textContent = value;
      el("tspan", { "font-size": 20, "font-weight": 600, dx: 5 }, tx).textContent = unit;
      w.fit = () => { const ww = 68 + tw(tx, est(value, 36) + est(unit, 20) + 5) + 22; if (Math.abs((box.w || 0) - ww) > 2) box.size(ww, 64); return box.w; }; w.fit(); return w; };
    // chipRow({ x, y, chips: [{ icon, value, unit, t }], tOut }) — chips appear at their t and line up left → right
    const chipRow = (a, b) => { const { p = ui, x = 70, y = 290, chips = [], tOut, gap = 14 } = args(a, b), row = g(p), cs = chips.map((c) => ({ ...c, w: chip(row, c) }));
      tick((t) => { let cx = x; cs.forEach((c) => { tf(c.w, cx, y); if (appear(c.w, t, c.t, tOut, { dx: 0, dy: -14, from: 0.8, oy: 32 })) cx += c.w.fit() + gap; }); }); return { g: row, chips: cs }; };
    // statStack({ x, y, items: [{ icon, label, value, from, unit, plus, t }], tOut }) — big card shows the newest stat, older ones collect as chips above
    const statStack = (a, b) => { const { p = ui, x = 70, y = 270, items = [], tOut, d = 0.9 } = args(a, b);
      const row = chipRow({ p, x, y, tOut, chips: items.slice(0, -1).map((it, i) => ({ icon: it.icon, value: fmtN(it.value, it.dec || 0) + (it.plus || ""), unit: it.unit, t: items[i + 1].t })) });
      const cards = items.map((it, i) => statCard({ p, x, y: y + 84, d, ...it, tIn: it.t, tOut: i < items.length - 1 ? items[i + 1].t + 0.02 : tOut })); return { row, cards }; };
    // vertical tube gauge card: tubeGauge({ x, y, label, unit, max, step, keys: [[t, v], …], icon, c, tIn, tOut })
    const tubeGauge = (a, b) => { const { p = ui, x = 70, y = 290, label = "", unit = "", max = 60, step = 15, keys = [[0, 0]], icon: ic = "wave", c = C.mudL, tIn, tOut, dec = 0, accent = C.ochre } = args(a, b);
      const h = 300, w = widget(p, x, y), box = cardBox(w.a, 360, h, { accent }), tx = 34, ty = 26, tw0 = 54, th = h - 52;
      const id = `k-tube${gid++}`, cp = el("clipPath", { id }, defs); rect(cp, tx, ty, tw0, th, "#000", { rx: tw0 / 2 });
      rect(w.a, tx, ty, tw0, th, "#e9e3d6", { rx: tw0 / 2 }); const lv = rect(w.a, tx, ty, tw0, th, c, { "clip-path": `url(#${id})` });
      rect(w.a, tx, ty, tw0, th, "none", { rx: tw0 / 2, stroke: C.cardLine, "stroke-width": 3 });
      const yv = (v) => ty + th - 18 - (th - 36) * clamp(v / max);
      for (let v = 0; v <= max + 1e-6; v += step) { line(w.a, tx + tw0 + 10, yv(v), tx + tw0 + 24, yv(v), C.cardLine, 2.5); text(w.a, tx + tw0 + 30, yv(v) + 8, String(v), { "font-size": 22, fill: C.muted, "font-weight": 500 }); }
      icon(w.a, ic, 192, 108, 0.6, C.muted, 4); const lab = rich(w.a, 214, 116, label, { "font-size": 30, "font-weight": 500, fill: C.muted });
      const num = el("text", { x: 180, y: 208, "font-family": KAN, fill: C.inkS }, w.a), nv = el("tspan", { "font-size": 92, "font-weight": 800 }, num); el("tspan", { "font-size": 34, "font-weight": 600, dx: 10 }, num).textContent = unit;
      const gg = { g: w, value: null, tIn, tOut };
      tick((t) => { if (!appear(w, t, gg.tIn, gg.tOut, { dx: -34, dy: 0, oy: h / 2 })) return; const v = gg.value != null ? gg.value : keyed(keys, t);
        nv.textContent = fmtN(v, dec); const top = yv(v); set(lv, { y: top, height: ty + th - top });
        const ww = Math.max(340, Math.max(214 + tw(lab, est(label, 30)), 180 + tw(num, 160)) + 40); if (Math.abs((box.w || 0) - ww) > 2) box.size(ww, h); });
      return gg; };
    // tooltip note card with an ⓘ badge: note({ x, y, lines: ["น้ำไหล [15 ซม.] ล้มคนได้", "…"], icon, tIn, tOut })
    const note = (a, b) => { const { p = ui, x = 420, y = 300, lines = [], icon: ic = "info", tIn, tOut, accent = C.ochre, size = 30 } = args(a, b);
      const lh = size * 1.45, h = 30 + lines.length * lh, w = widget(p, x, y), box = cardBox(w.a, 360, h, { accent, r: 10 });
      icon(w.a, ic, 46, 15 + lh * 0.5 + 2, 0.62, C.tealD, 4.5); const T = lines.map((s, i) => rich(w.a, 78, 15 + lh * (i + 0.5) + size * 0.36, s, { "font-size": size, "font-weight": 600, fill: C.inkS }));
      const o = { g: w, tIn, tOut }; tick((t) => { if (!appear(w, t, o.tIn, o.tOut, { dy: -16 })) return;
        const ww = 78 + Math.max(...T.map((e, i) => tw(e, est(lines[i], size)))) + 30; if (Math.abs((box.w || 0) - ww) > 2) box.size(ww, h); }); return o; };

    // --- signs, pills, comic text (in-scene: pass s.cam or a layer as p) ---
    // ruleSign(p, { x, y, w, no: "กฎข้อ 1", title: "อย่าใช้ลิฟต์" | ["บรรทัด 1", "บรรทัด 2"], sub, icons: ["warn", "x"], pole, tIn, tOut }) — origin = top centre
    const ruleSign = (a, b) => { const { p = ui, x = 540, y = 300, w: sw = 720, no = "กฎข้อ 1", title = "", sub = "", icons = ["warn", "x"], pole = 0, poleC = "#b9bcbd", tIn, tOut, accent = C.alert, size = 88 } = args(a, b);
      const T = [].concat(title), lh = size * 1.22; let yy = 34 + 54 + 26; const w = widget(p, x, y);
      const hgt = yy + T.length * lh + (sub ? size * 0.82 * 1.2 : 0) + 30 + (icons.length ? 70 : 0) + 30;
      if (pole) { rect(w.a, -24, hgt - 10, 48, pole, poleC); rect(w.a, 6, hgt - 10, 18, pole, "#000", { opacity: 0.12 }); }
      const box = cardBox(w.a, sw, hgt, { accent, r: 14 }); tf(box, -sw / 2, 0);
      const pill = rect(w.a, -100, 34, 200, 52, C.inkS, { rx: 26 }), shI = icon(w.a, "shield", 0, 60, 0.5, C.card, 5);
      const pt = text(w.a, 0, 71, no, { "font-size": 28, "font-weight": 600, fill: C.card });
      T.forEach((s, i) => { yy += lh * (i ? 1 : 0.86); rich(w.a, 0, yy, s, { "font-size": size, "font-weight": 800, fill: C.inkS, "text-anchor": "middle" }, accent); });
      if (sub) { yy += size * 0.82 * 1.2; text(w.a, 0, yy, sub, { "font-size": size * 0.82, "font-weight": 600, fill: C.muted, "text-anchor": "middle" }); }
      yy += 34; rect(w.a, -120, yy, 240, 6, accent, { rx: 3 }); yy += 24;
      icons.forEach((n, i) => { const cx = (i - (icons.length - 1) / 2) * 76, first = i === 0; circle(w.a, cx, yy + 24, first ? 25 : 20, first ? accent : C.cardD, { stroke: first ? "none" : "#cfc6b4", "stroke-width": 2 }); icon(w.a, n, cx, yy + 24, first ? 0.66 : 0.5, first ? "#fff" : C.muted, 5); });
      const o = { g: w, h: hgt, tIn, tOut }; tick((t) => { if (!appear(w, t, o.tIn, o.tOut, { dy: -40, from: 0.9, oy: hgt / 2 })) return;
        const ptw = tw(pt, est(no, 28)), pw = ptw + 86; set(pill, { x: -pw / 2, width: pw }); tf(shI, -pw / 2 + 32, 60, 0, 0.5); set(pt, { x: -pw / 2 + 58 }); }); return o; };
    // info pill joined to a point by a dotted leader: infoPill(p, { x, y, text: "ห้อง 307 · ชั้น 3", icon: "home", to: [x2, y2], tIn, tOut })
    const infoPill = (a, b) => { const { p = ui, x = 600, y = 400, text: s = "", icon: ic = "pin", to = null, tIn, tOut, size = 32 } = args(a, b);
      const root = g(p), ld = to ? g(root) : null; const w = widget(root, x, y), hh = size * 2, box = cardBox(w.a, 200, hh, { accent: null, r: hh / 2 });
      tf(box, 0, -hh / 2); circle(w.a, hh / 2, 0, hh * 0.36, C.ochre); icon(w.a, ic, hh / 2, 0, hh / 100, "#fff", 5);
      const tx = rich(w.a, hh * 0.98, size * 0.36, s, { "font-size": size, "font-weight": 600, fill: C.inkS });
      let L = null, dot = null; if (to) { L = line(ld, 0, 0, 0, 0, C.cardLine, 6, { "stroke-dasharray": "0.1 14", opacity: 0.85 }); dot = g(ld); circle(dot, 0, 0, 13, C.card, { stroke: C.cardLine, "stroke-width": 4 }); circle(dot, 0, 0, 5, C.cardLine); }
      const o = { g: root, tIn, tOut }; tick((t) => { const f = appear(w, t, o.tIn, o.tOut, { dy: 14, oy: 0 }); const ww = hh * 0.98 + tw(tx, est(s, size)) + size * 0.8;
        if (Math.abs((box.w || 0) - ww) > 2) box.size(ww, hh); if (!to) return; if (!f) { ld.setAttribute("display", "none"); return; } ld.removeAttribute("display");
        const k = o.tIn == null ? 1 : ramp(t, o.tIn + 0.15, o.tIn + 0.65), sx = x + ww / 2, sy = y + hh / 2 + 4, ex = lerp(sx, to[0], k), ey = lerp(sy, to[1], k);
        set(L, { x1: sx, y1: sy, x2: ex, y2: ey }); op(ld, f); tf(dot, to[0], to[1], 0, k > 0.98 ? 1 + 0.15 * Math.sin(t * 6) : 0.001); }); return o; };
    // comic sound word: onomatopoeia(p, x, y, "ปัง!", { size, rot, tIn, tOut }) — yellow, dark outline, burst strokes
    const onomatopoeia = (p, x, y, s, { size = 96, rot = -8, fill = C.mustard, stroke = "#2b2620", burst = true, tIn, tOut, seed: sd = 3 } = {}) => {
      const w = widget(p, x, y), q = prng(sd), B = [];
      if (burst) for (let i = 0; i < 10; i++) { const an = (i / 10) * Math.PI * 2 + q() * 0.3, rx = size * 1.7, ry = size * 0.95;
        B.push({ e: line(w.a, 0, 0, 0, 0, "#5a564e", 5, { opacity: 0.85 }), c: Math.cos(an), s: Math.sin(an), rx, ry, l: lerp(0.25, 0.45, q()) }); }
      const tg = g(w.a); tf(tg, 0, 0, rot); const at2 = { "font-size": size, "font-weight": 800, "text-anchor": "middle", "font-family": KAN };
      if (!defs.querySelector("#k-osh")) { const f = el("filter", { id: "k-osh", x: "-20%", y: "-30%", width: "140%", height: "160%" }, defs); el("feDropShadow", { dx: 5, dy: 7, stdDeviation: 0.5, "flood-color": "#000", "flood-opacity": 0.25 }, f); }
      el("text", { x: 0, y: size * 0.36, fill, ...at2, stroke, "stroke-width": size * 0.12, "stroke-linejoin": "round", "paint-order": "stroke", filter: "url(#k-osh)" }, tg).textContent = s;
      const o = { g: w, tIn, tOut, at(t) { const f = appear(w, t, o.tIn, o.tOut, { from: 0.4, dy: 0 }); if (!f) return; const u = o.tIn == null ? 1 : t - o.tIn;
        tf(tg, 0, 0, rot + 3 * Math.sin(u * 18) * Math.exp(-u * 3)); const k = clamp(u / 0.3);
        B.forEach((b) => set(b.e, { x1: b.c * b.rx * lerp(0.7, 0.95, k), y1: b.s * b.ry * lerp(0.7, 0.95, k), x2: b.c * b.rx * (0.95 + b.l * k), y2: b.s * b.ry * (0.95 + b.l * k) })); } };
      tick((t) => o.at(t)); return o; };

    // --- diagrams: pictogram figures (NOT characters: no face, allowed by default), ruler, water line ---
    // pictogram(p, { x, y, s, c, flip }).pose(K.PG.fall(f)) — solid dark figure ~300 px tall at s 1, feet at (x, y)
    const pictogram = (p, { x = 540, y = 1200, s = 1, c = C.pict, flip = 1 } = {}) => { const root = g(p), body = g(root);
      const limb = (w2) => line(body, 0, 0, 0, 0, c, w2); const legL = limb(32), legR = limb(32);
      rect(body, -28, -238, 56, 122, c, { rx: 24 }); circle(body, 0, -270, 29, c); const armL = limb(24), armR = limb(24);
      const L = (e, x0, y0, len, ang) => { const r2 = (ang * Math.PI) / 180; set(e, { x1: x0, y1: y0, x2: x0 - len * Math.sin(r2), y2: y0 + len * Math.cos(r2) }); };
      const o = { g: root, x, y, s, flip, at(X, Y, S = o.s, F = o.flip) { Object.assign(o, { x: X, y: Y, s: S, flip: F }); return o; },
        pose(q = {}) { q = { armL: 8, armR: -8, legL: 3, legR: -3, rot: 0, dx: 0, dy: 0, ...q }; tf(root, o.x + q.dx * o.s, o.y + q.dy * o.s, 0, o.s * o.flip, o.s);
          body.setAttribute("transform", `rotate(${q.rot})`); L(legL, -13, -132, 132, q.legL); L(legR, 13, -132, 132, q.legR); L(armL, -30, -218, 108, q.armL); L(armR, 30, -218, 108, q.armR); return o; } };
      return o.pose(); };
    const PG = {
      stand: () => ({ armL: 8, armR: -8, legL: 3, legR: -3 }),
      walk: (ph) => { const s2 = Math.sin(ph); return { armL: 10 + 18 * s2, armR: -10 + 18 * s2, legL: 16 * s2, legR: -16 * s2, dy: -6 * Math.abs(Math.cos(ph)) }; },
      spread: (t = 0) => ({ armL: 62 + 6 * Math.sin(t * 7), armR: -62 + 6 * Math.sin(t * 7 + 1), legL: 10, legR: -10 }),
      alarm: (t = 0) => ({ armL: 150 + 14 * Math.sin(t * 11), armR: -150 + 14 * Math.sin(t * 11 + 1.5), legL: 7, legR: -7 }),
      wave: (t = 0) => ({ armL: 8, armR: -150 + 22 * Math.sin(t * 9), legL: 3, legR: -3 }),
      sit: () => ({ armL: 20, armR: -20, legL: -80, legR: -95, dy: 120 }),
      // fall(f 0..1): tips backwards, arms fly up, ends lying on the ground (f = 1 → same as lie)
      fall: (f) => { const k = easeIn(clamp(f)); return { rot: -90 * k, armL: lerp(30, 165, clamp(f * 1.6)), armR: lerp(-40, 120, clamp(f * 1.4)), legL: lerp(5, 18, k), legR: lerp(-5, -28, k), dy: -28 * k }; },
      lie: () => ({ rot: -90, armL: 165, armR: 150, legL: 10, legR: -14, dy: -28 }),
      mix: (a, b, f) => { const o = {}; for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) o[k] = lerp(a[k] || 0, b[k] || 0, clamp(f)); return o; },
    };
    // ruler(p, { x, y, h, from, to, step, minor }) — yellow measuring stick, origin = bottom-left; .y(v) → screen y of a value; .mark(v) red marker + tag
    const ruler = (p, { x = 800, y = 1300, h = 600, from = 0, to = 40, step = 10, minor = 2, w = 62, c = C.mustard, unit = "" } = {}) => { const o = g(p);
      const Y = (v) => y - ((v - from) / (to - from)) * h; rect(o, x + 5, y - h - 18 + 8, w, h + 36, "#000", { opacity: 0.16, rx: 6 });
      rect(o, x, y - h - 18, w, h + 36, c, { rx: 6, stroke: "#b48f2a", "stroke-width": 2.5 });
      for (let v = from; v <= to + 1e-6; v += minor) { const maj = Math.abs((v - from) / step - Math.round((v - from) / step)) < 1e-6; line(o, x, Y(v), x + (maj ? 30 : 15), Y(v), C.inkS, maj ? 3.5 : 2.5);
        if (maj && v !== from) text(o, x + w - 6, Y(v) + 9, String(v) + unit, { "font-size": 26, "font-weight": 700, fill: C.inkS, "text-anchor": "end" }); }
      const mk = g(o), ml = line(mk, x - 26, 0, x + 20, 0, C.alert, 6), tg = g(mk); rect(tg, 0, -26, 74, 52, c, { rx: 9, stroke: C.inkS, "stroke-width": 3 });
      const tt = text(tg, 37, 11, "", { "font-size": 30, "font-weight": 800, fill: C.inkS, "text-anchor": "middle" }); tf(tg, x + w + 26, 0); op(mk, 0);
      return { g: o, y: Y, raise() { o.parentNode.appendChild(mk); tf(mk, 0, 0); return this; }, mark(v, show = 1, dec = 0) { const yy = Y(v); set(ml, { y1: yy, y2: yy }); tf(tg, x + w + 26, yy); tt.textContent = fmtN(v, dec); op(mk, show); } }; };
    // muddy / clear water with a wavy surface, flow chevrons and dashes: waterLine(p, { c, a, x0, x1 }).update(t, { y, flow, amp })
    const waterLine = (p, { x0 = -400, x1 = W + 400, c = C.mud, a = 0.78, surf = "#efe6d2", chev = true, depth = 2600, rows = 2 } = {}) => { const o = g(p);
      const body = path(o, "", c, { opacity: a }), crest = path(o, "", "none", { stroke: surf, "stroke-width": 5, opacity: 0.75, "stroke-linejoin": "round" });
      const dashes = g(o), chevs = g(o), D = [], V = [];
      for (let r = 0; r < rows; r++) for (let i = 0; i < 9; i++) { D.push({ e: line(dashes, 0, 0, 0, 0, surf, 4, { opacity: 0.45 }), r, i }); if (chev) V.push({ e: path(chevs, "M -12 -16 L 10 0 L -12 16", "none", { stroke: surf, "stroke-width": 6, "stroke-linecap": "round", "stroke-linejoin": "round", opacity: 0.6 }), r, i }); }
      return { g: o, update(t, { y = 1300, flow = 1, amp = 6 } = {}) { let d = ""; for (let xx = x0; xx <= x1; xx += 24) d += `${xx === x0 ? "M" : "L"} ${xx} ${(y + amp * Math.sin(xx / 34 + t * 5 * (0.4 + flow)) + amp * 0.5 * Math.sin(xx / 13 - t * 3)).toFixed(1)} `;
        crest.setAttribute("d", d); body.setAttribute("d", `${d} L ${x1} ${y + depth} L ${x0} ${y + depth} Z`); const sp = 190, off = (t * 150 * flow) % sp;
        D.forEach((k) => { const xx = x0 + 60 + k.i * sp * 1.6 + ((t * 210 * flow + k.r * 70) % (sp * 1.6)), yy = y + 30 + k.r * 80; set(k.e, { x1: xx, y1: yy, x2: xx + 56, y2: yy }); op(k.e, flow > 0.05 ? 0.45 : 0); });
        V.forEach((k) => { tf(k.e, x0 + 400 + k.i * sp + off + (k.r % 2) * 95 - sp, y + 68 + k.r * 80); op(k.e, flow > 0.05 ? 0.6 : 0); }); } }; };

    // --- aerial / oblique map: A = K.aerial(s.cam, { horizon, h, f }); world x (−1500…1500), z depth (0 = near … 6000 = far) ---
    const zoneObj = (gr, dPath, { c = "#f6f1e4", sd = 6 } = {}) => { const o = g(gr), red = path(o, dPath, C.alert, { opacity: 0, filter: blur(sd) }), fl = path(o, dPath, c, { opacity: 0.14 });
      const ol = path(o, dPath, "none", { stroke: c, "stroke-width": 5, "stroke-dasharray": "3 14", "stroke-linecap": "round", opacity: 0.95 });
      return { g: o, danger(f) { f = clamp(f); op(red, 0.74 * f); op(fl, 0.14 * (1 - f)); op(ol, 0.95 * (1 - f * 0.8)); return this; }, show(v) { op(o, v); return this; } }; };
    const marker = (p, x, y, ic = "pin", s = 1, { bg = C.card, c = C.inkS } = {}) => { const o = g(p); ellipse(o, 0, 30, 26, 8, "#000", { opacity: 0.18 });
      circle(o, 0, 0, 30, bg, { stroke: "#d2c9b6", "stroke-width": 3 }); circle(o, 0, 0, 36, "none", { stroke: bg, "stroke-width": 3, opacity: 0.6 }); icon(o, ic, 0, 0, 0.75, c, 4); tf(o, x, y, 0, s); return o; };
    const ellD = (cx, cy, rx, ry) => `M ${cx - rx} ${cy} A ${rx} ${ry} 0 1 0 ${cx + rx} ${cy} A ${rx} ${ry} 0 1 0 ${cx - rx} ${cy} Z`;
    const dashedZone = (p, cx, cy, rx, ry = rx * 0.55, o2 = {}) => zoneObj(p, ellD(cx, cy, rx, ry), o2);
    const dangerZone = (p, cx, cy, rx, ry = rx * 0.55, o2 = {}) => zoneObj(p, ellD(cx, cy, rx, ry), o2).danger(1);
    const aerial = (p, { horizon = 560, h = 1500, f = 1500, cx = W / 2 } = {}) => {
      const root = g(p), gnd = g(root), zg = g(root), objs = g(root), mk = g(root), order = [];
      const P = (x, z) => { const s = f / (f + Math.max(-f * 0.6, z)); return [cx + x * s, horizon + h * s, s]; };
      const pts = (L) => L.map(([x, z]) => P(x, z)).map(([a2, b2]) => `${a2.toFixed(1)},${b2.toFixed(1)}`).join(" ");
      const ring = (x, z, r, n = 48) => Array.from({ length: n }, (_, i) => [x + r * Math.cos((i / n) * Math.PI * 2), z + r * Math.sin((i / n) * Math.PI * 2)]);
      const dOf = (L) => "M " + L.map(([x, z]) => P(x, z).slice(0, 2).map((v) => v.toFixed(1)).join(" ")).join(" L ") + " Z";
      const place = (e, Y) => { let i = order.findIndex((q) => q.Y > Y); if (i < 0) { objs.appendChild(e); order.push({ Y, e }); } else { objs.insertBefore(e, order[i].e); order.splice(i, 0, { Y, e }); } return e; };
      const A = { g: root, ground: gnd, P,
        quad(x, z, w, d, fill, at = {}) { return el("polygon", { points: pts([[x - w / 2, z - d / 2], [x + w / 2, z - d / 2], [x + w / 2, z + d / 2], [x - w / 2, z + d / 2]]), fill, ...at }, gnd); },
        field(x, z, w, d, { c = C.meadowL, rowC = C.meadowD, rows = 10, along = "z" } = {}) { const o = A.quad(x, z, w, d, c); let dd = "";
          for (let i = 1; i < rows; i++) { const k = i / rows; const [a1, a2] = along === "z" ? [[x - w / 2 + w * k, z - d / 2], [x - w / 2 + w * k, z + d / 2]] : [[x - w / 2, z - d / 2 + d * k], [x + w / 2, z - d / 2 + d * k]];
            const p1 = P(...a1), p2 = P(...a2); dd += `M ${p1[0].toFixed(1)} ${p1[1].toFixed(1)} L ${p2[0].toFixed(1)} ${p2[1].toFixed(1)} `; }
          path(gnd, dd, "none", { stroke: rowC, "stroke-width": 7, opacity: 0.55, "stroke-linecap": "round" }); return o; },
        pond(x, z, r, { c = C.teal, edge = C.sand } = {}) { const o = g(gnd); path(o, dOf(ring(x, z, r * 1.12)), edge); path(o, dOf(ring(x, z, r)), c); path(o, dOf(ring(x - r * 0.2, z + r * 0.2, r * 0.45)), "#fff", { opacity: 0.12 }); return o; },
        road(x, z0, z1, w = 90, { c = C.sand, dash = null } = {}) { const o = A.quad(x, (z0 + z1) / 2, w, z1 - z0, c); if (dash) { const a1 = P(x, z0), a2 = P(x, z1); line(gnd, a1[0], a1[1], a2[0], a2[1], dash, 5, { "stroke-dasharray": "26 26", opacity: 0.7 }); } return o; },
        tree(x, z, r = 70, { c = C.forest, cD = C.forestD } = {}) { const [X, Y, s] = P(x, z), o = g(null); ellipse(o, X, Y, r * s * 0.8, r * s * 0.25, "#000", { opacity: 0.16 });
          rect(o, X - 5 * s, Y - r * s * 0.9, 10 * s, r * s * 0.9, C.woodD); circle(o, X, Y - r * s * 1.2, r * s, c); path(o, `M ${X - r * s} ${Y - r * s * 1.2} A ${r * s} ${r * s} 0 0 0 ${X + r * s} ${Y - r * s * 1.2} Z`, cD, { opacity: 0.55 }); return place(o, Y); },
        treeRows(x, z, w, d, { rows = 6, cols = 8, r = 60, c = C.forest, cD = C.forestD, jitter = 0.15, seed: sd = 23 } = {}) { const q = prng(sd);
          for (let i = 0; i < rows; i++) for (let j = 0; j < cols; j++) A.tree(x - w / 2 + (w * (j + 0.5)) / cols + (q() - 0.5) * jitter * (w / cols), z - d / 2 + (d * (i + 0.5)) / rows, r * lerp(0.85, 1.15, q()), { c, cD }); },
        house(x, z, sz = 1, { wall = "#c9b79a", roof = "#8a6a55", side = "#a8957a", stilts = true } = {}) { const [X, Y, s] = P(x, z), k = sz * s, o = g(null);
          ellipse(o, X, Y, 120 * k, 26 * k, "#000", { opacity: 0.15 }); const by = stilts ? Y - 40 * k : Y;
          if (stilts) [-90, -30, 30, 90].forEach((dx) => rect(o, X + dx * k - 4 * k, by, 8 * k, 40 * k, C.woodD));
          rect(o, X - 100 * k, by - 90 * k, 200 * k, 90 * k, wall); rect(o, X + 40 * k, by - 90 * k, 60 * k, 90 * k, side);
          poly(o, [[X - 118 * k, by - 86 * k], [X - 70 * k, by - 150 * k], [X + 70 * k, by - 150 * k], [X + 118 * k, by - 86 * k]], roof); rect(o, X - 60 * k, by - 62 * k, 34 * k, 34 * k, "#5b4a3c", { opacity: 0.7 }); return place(o, Y); },
        zone(x, z, r, o2 = {}) { return zoneObj(zg, dOf(ring(x, z, r, 64)), o2); },
        marker(x, z, ic = "pin", { lift = 70, s = 1 } = {}) { const [X, Y, sc] = P(x, z); return marker(mk, X, Y - lift * sc, ic, s * lerp(0.75, 1.1, sc)); },
      };
      return A; };

    // ---------- film look: grain canvas (HTML overlay, blend overlay) ----------
    const grainCv = opts.grain ? document.querySelector(opts.grain) : null;
    const frames = [];
    if (grainCv) {
      const gw = grainCv.width, gh = grainCv.height, q = prng(4242);
      for (let f = 0; f < 6; f++) { const cv = document.createElement("canvas"); cv.width = gw; cv.height = gh; const cx = cv.getContext("2d"); const im = cx.createImageData(gw, gh);
        for (let i = 0; i < im.data.length; i += 4) { const v = (q() * 255) | 0; im.data[i] = im.data[i + 1] = im.data[i + 2] = v; im.data[i + 3] = 255; }
        cx.putImageData(im, 0, 0); frames.push(cv); }
    }
    const fx = (t) => { for (const f of tickers) f(t); if (!grainCv) return; grainCv.getContext("2d").drawImage(frames[Math.floor(Math.max(0, t) * 24) % frames.length], 0, 0); };

    return { svg, W, H, C, el, g, rect, circle, ellipse, path, poly, line, text, tf, set, op, drawOn, draw, blur, lin, rad,
      scene, scenes, show, camera, shake, drift, mix, clamp, ease, ramp, lerp, easeIn, easeOut, pulse, rnd, reseed, prng,
      sky, ground, glow, orb, cloud, hills, tree, bokeh, skyline, cityMap, pin, building, sway, car, plane, arrow, drawArrow, gauge,
      windLines, particles, ripples, waves, rig, P, backView, runnerBack, fx,
      // v2 (reference look): palette presets, haze/fog, foreground, rain, HUD cards, signs, diagrams, aerial maps, comic text
      ui, SKY, tick, keyed, env, appear, rich, icon, badge, ICONS, haze, fog, treeLine, palm, fence, tiles, lens, foliage, railing, rain,
      statCard, chip, chipRow, statStack, tubeGauge, note, ruleSign, infoPill, pictogram, PG, ruler, waterLine,
      aerial, marker, dashedZone, dangerZone, onomatopoeia };
  };
  // drives update(t) from the GSAP timeline (the renderer seeks frames in any order)
  SvgKit.clock = (tl, total, update) => {
    const clock = { _t: -1, get t() { return this._t; }, set t(v) { this._t = v; update(v); } };
    tl.to(clock, { t: total, duration: total, ease: "none" }, 0);
    clock.t = 0;
    return clock;
  };
})();
// genhaha:5d28f9f8c6b9
