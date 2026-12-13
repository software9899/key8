// tele-kit.js — telestrator kit (classic script; SVG + GSAP + Motion only: no images, no WebGL).
// Sports-broadcast analysis look: your scene (top-down SVG) + hand-drawn neon marks drawn ON it as the narrator speaks.
// Everything is a pure function of the GSAP timeline: hand-drawn wobble comes from a seeded PRNG (no Math.random / Date), reveals are stroke-dashoffset tweens.
//
//   load order: gsap.min.js → timing.js → captions.js → motion.js → tele-kit.js, then look.css + tele.css; <div id="stage"> must exist (the kit builds an <svg> in it)
//   const T = Tele(tl, M, { total: TOTAL, cuts: [0, 4.2, 9] });          // cuts = shot start times → keyframe ticks on the scrubber
//   T.scene                          // <g> in world space: draw your top-down scene here (T.add(T.scene, svgString))
//   T.ov                             // <g> in world space ABOVE the scene: the kit puts all marks here, so they follow the camera
//
// Marks (t = start time in s, d = draw time; all return the element):
//   T.mark(cx, cy, rx, ry, t, { color, w, d, seed })        hand-drawn circle / ellipse (overshoots a little, like a real marker)
//   T.arrow([[x,y],…], t, { color, w, d, head })            curved arrow through the points, dash-reveal then the head pops
//   T.dots([[x,y],…], t, { color, gap, d, r })              dotted trajectory (dots pop one by one along the path); returns the dot group
//   T.cone(ox, oy, tx, ty, spreadDeg, t, { color, d })      line-of-sight cone from (ox,oy) to the target
//   T.ruler(x1, y1, x2, y2, label, t, { color, d, side })   distance ruler with end ticks and a label pill
//   T.pin(n, x, y, t, { color })                             numbered pin (drops in with a bounce)
//   T.label(text, x, y, t, d, { color, anchor })            callout tag (text on a dark pill) · d = how long it stays
//   T.pulse(cx, cy, r, t, { n, color })                      expanding rings ("this one!")
//   T.spot(cx, cy, r, t0, t1, { dim })                       spotlight: dims everything except a circle (world space)
//   T.hide(el, t) / T.show(el, t)                            remove a mark (opacity)
//   T.scl(el, t, d, from, to, cx, cy, ease, yoyo)            scale an element about (cx, cy) — use it (and T.pop) instead of GSAP scale/svgOrigin on SVG groups
// Screen-space effects:
//   T.cam(t, fx, fy, z, d, ease)                             camera: focus point (world) + zoom
//   T.freeze(t0, t1, label)                                  freeze-frame: cyan tint + "FREEZE" tag instead of the REPLAY bug
//   T.flicker(t0, t1, pattern)                               lights flicker (black overlay steps); returns nothing — hide things at a time inside the dark
//   T.stamp(text, t, { x, y, rot, color })                   big rubber stamp slammed on the screen, with a shake
//   T.shake(t, amp, n) · T.flash(t, a)
// opts.anchorY (default 760 portrait / 450 landscape) = screen y of the camera focus point. Frame size comes from #root (1080x1920, or 1920x1080 for a 16:9 project): T.W, T.H, T.wide, T.AY tell the scene code which one it is.
// Broadcast chrome is built in: scanlines, vignette, tracking band, "REPLAY ▶ 0.25×" bug (top-left: y 276 portrait / y 84 landscape), scrubber (y 1470 portrait / y 1036 landscape, under the subtitle) with the playhead moving over the whole clip.
(function () {
  window.Tele = function (tl, M, opts = {}) {
    const NS = "http://www.w3.org/2000/svg";
    const C = Object.assign({ yellow: "#ffe600", cyan: "#19e3ff", red: "#ff3b4f", floor: "#1d3a42", bug: "REPLAY", speed: "0.25×" }, opts.palette || {});
    const TOTAL = opts.total ?? M.TOTAL ?? 30, CUTS = opts.cuts || [];
    // frame size: read from #root (1080x1920 portrait by default, 1920x1080 for a 16:9 project); WIDE re-flows the chrome (bug top-left, scrubber under the subtitle) and the camera anchor
    const rootEl = document.querySelector("#root"), W = opts.W ?? (+(rootEl && rootEl.dataset.width) || 1080), H = opts.H ?? (+(rootEl && rootEl.dataset.height) || 1920), WIDE = W > H;
    if (WIDE) document.body.classList.add("wide");
    const BX = WIDE ? 96 : 52, BY = WIDE ? 84 : 276, BFS = WIDE ? 40 : 36, BH = WIDE ? 68 : 62, BW = WIDE ? 440 : 408;   // REPLAY / FREEZE chip
    const SX = WIDE ? 100 : 60, SW = WIDE ? W - 200 : 960, SY = WIDE ? 1036 : 1470;                                       // scrubber: x start, width, centre y
    const r2 = (n) => Math.round(n * 100) / 100;
    let uid = 0;
    // seeded PRNG (mulberry32) — wobble is a function of the seed only
    const rng = (seed) => { let a = (seed >>> 0) || 1; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };

    // ---------- svg scaffold ----------
    const stage = document.querySelector("#stage");
    const svg = document.createElementNS(NS, "svg");
    svg.setAttribute("viewBox", `0 0 ${W} ${H}`); svg.setAttribute("width", String(W)); svg.setAttribute("height", String(H)); svg.id = "tk";
    svg.innerHTML = `<defs>
      <filter id="neon" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur in="SourceGraphic" stdDeviation="5" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
      <filter id="soft" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="10"/></filter>
      <filter id="soft4" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="3.5"/></filter>
      <radialGradient id="vig" cx="50%" cy="48%" r="74%"><stop offset="0.5" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity="0.55"/></radialGradient>
      <pattern id="scan" width="4" height="4" patternUnits="userSpaceOnUse"><rect width="4" height="2" fill="#000"/></pattern>
      <linearGradient id="coneg" x1="0" x2="1" y1="0" y2="0"><stop offset="0" stop-color="#ffe600" stop-opacity="0.55"/><stop offset="1" stop-color="#ffe600" stop-opacity="0.12"/></linearGradient>
    </defs>
    <g id="shk" data-layout-allow-overflow><g id="world"><g id="scene"></g><g id="ov"></g></g></g>
    <g id="hud" pointer-events="none" data-layout-allow-overflow>
      <rect id="tint" width="${W}" height="${H}" fill="#7fe9ff" opacity="0"/>
      <rect width="${W}" height="${H}" fill="url(#scan)" opacity="0.13"/>
      <rect id="band" x="0" y="-160" width="${W}" height="120" fill="#fff" opacity="0.045" filter="url(#soft)"/>
      <rect width="${W}" height="${H}" fill="url(#vig)"/>
      <g id="bug"><rect x="${BX}" y="${BY}" width="${BW}" height="${BH}" rx="10" fill="#0b0f14" opacity="0.85"/><rect x="${BX}" y="${BY}" width="14" height="${BH}" rx="4" fill="${C.red}"/>
        <text id="bugtxt" x="${BX + 34}" y="${BY + BH - 18 + (WIDE ? 2 : 0)}" font-family="Kanit, sans-serif" font-weight="800" font-size="${BFS}" fill="#fff" letter-spacing="2">${opts.bug || C.bug} <tspan fill="${C.yellow}">▶ ${opts.speed || C.speed}</tspan></text></g>
      <g id="frz" opacity="0"><rect x="${BX}" y="${BY}" width="${BW}" height="${BH}" rx="10" fill="${C.red}"/><text id="frztxt" x="${BX + 34}" y="${BY + BH - 18 + (WIDE ? 2 : 0)}" font-family="Kanit, sans-serif" font-weight="800" font-size="${BFS}" fill="#fff" letter-spacing="2">❚❚ FREEZE</text></g>
      <g id="scrub"><rect x="${SX}" y="${SY - 4}" width="${SW}" height="8" rx="4" fill="#fff" opacity="0.25"/><rect id="prog" x="${SX}" y="${SY - 4}" width="${SW}" height="8" rx="4" fill="${C.red}"/><circle id="head" cx="${SX}" cy="${SY}" r="13" fill="#fff"/></g>
    </g>
    <g id="fx" data-layout-allow-overflow><rect id="dark" width="${W}" height="${H}" fill="#000" opacity="0"/><rect id="flash" width="${W}" height="${H}" fill="#fff" opacity="0"/></g>`;
    stage.appendChild(svg);
    const q = (s) => svg.querySelector(s);
    const shk = q("#shk"), world = q("#world"), scene = q("#scene"), ov = q("#ov"), fx = q("#fx"), hud = q("#hud");
    const O = (x, y) => ({ svgOrigin: `${x} ${y}` });
    const add = (parent, html, attrs) => { const g = document.createElementNS(NS, "g"); g.innerHTML = html; if (attrs) for (const k in attrs) g.setAttribute(k, attrs[k]); parent.appendChild(g); return g; };
    // camera = a proxy tweened by GSAP and written to the world's matrix (GSAP's own svgOrigin maths drifts by hundreds of px at zoom ≥ 2 on a big <g>)
    const CAM = { x: 0, y: 0, z: 1 }, applyCam = () => world.setAttribute("transform", `matrix(${r2(CAM.z * 1000) / 1000} 0 0 ${r2(CAM.z * 1000) / 1000} ${r2(CAM.x)} ${r2(CAM.y)})`);
    applyCam();

    // chrome motion: scrubber playhead over the whole clip, tracking band, keyframe ticks
    const prog = q("#prog"), head = q("#head");
    gsap.set(prog, { scaleX: 0, ...O(SX, SY) });
    tl.fromTo(prog, { scaleX: 0 }, { scaleX: 1, duration: TOTAL, ease: "none" }, 0);
    tl.fromTo(head, { x: 0 }, { x: SW, duration: TOTAL, ease: "none" }, 0);
    for (const c of CUTS.slice(1)) add(q("#scrub"), `<rect x="${r2(SX + (c / TOTAL) * SW - 2)}" y="${SY - 12}" width="4" height="24" rx="2" fill="#fff" opacity="0.8"/>`);
    const band = q("#band");
    for (let t = 0.7; t < TOTAL; t += 4.1) tl.fromTo(band, { y: 0 }, { y: H + 180, duration: 2.6, ease: "none" }, t);

    // ---------- helpers ----------
    // sampled polyline through points (Catmull-Rom) → smooth hand-drawn curves and evenly spaced dots
    const curve = (pts, per = 14) => {
      const P = [pts[0], ...pts, pts[pts.length - 1]], out = [];
      for (let i = 1; i < P.length - 2; i++) for (let k = 0; k < per; k++) {
        const t = k / per, t2 = t * t, t3 = t2 * t, a = P[i - 1], b = P[i], c = P[i + 1], d = P[i + 2];
        out.push([0.5 * (2 * b[0] + (-a[0] + c[0]) * t + (2 * a[0] - 5 * b[0] + 4 * c[0] - d[0]) * t2 + (-a[0] + 3 * b[0] - 3 * c[0] + d[0]) * t3),
                  0.5 * (2 * b[1] + (-a[1] + c[1]) * t + (2 * a[1] - 5 * b[1] + 4 * c[1] - d[1]) * t2 + (-a[1] + 3 * b[1] - 3 * c[1] + d[1]) * t3)]);
      }
      out.push(pts[pts.length - 1]); return out;
    };
    const dpath = (pts) => "M" + pts.map((p) => `${r2(p[0])} ${r2(p[1])}`).join(" L");
    const strokeAttrs = (c, w) => `fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" filter="url(#neon)"`;
    // dash-reveal of a path element (pathLength = 1)
    const reveal = (g, t, d, ease = "power1.inOut") => {
      const p = g.querySelector("path"); p.setAttribute("pathLength", "1"); p.setAttribute("stroke-dasharray", "1 1.02");
      gsap.set(g, { opacity: 0 }); gsap.set(p, { attr: { "stroke-dashoffset": 1.02 } });
      tl.set(g, { opacity: 1 }, t); tl.fromTo(p, { attr: { "stroke-dashoffset": 1.02 } }, { attr: { "stroke-dashoffset": 0 }, duration: d, ease }, t);
    };
    // scale about (cx, cy) by tweening a proxy and writing the transform attribute (GSAP's svgOrigin maths drifts on big / translated groups, so the kit never uses it)
    const scl = (el, t, d, from, to, cx, cy, ease = "none", yoyo = false) => {
      const P = { s: from }, ap = () => el.setAttribute("transform", `translate(${cx} ${cy}) scale(${r2(P.s * 1000) / 1000}) translate(${-cx} ${-cy})`);
      ap(); tl.fromTo(P, { s: from }, Object.assign({ s: to, duration: d, ease, onUpdate: ap }, yoyo ? { yoyo: true, repeat: 1 } : {}), t);
    };
    // pop-in: fade in while scaling from 0.1 with an overshoot (el must not carry GSAP x/y: position it with an outer wrapper)
    const pop = (el, t, cx, cy, d = 0.3, from = 0.1) => { gsap.set(el, { opacity: 0 }); tl.fromTo(el, { opacity: 0 }, { opacity: 1, duration: 0.05 }, t); scl(el, t, d, from, 1, cx, cy, "back.out(2.4)"); };

    // ---------- marks ----------
    const mark = (cx, cy, rx, ry, t, o = {}) => {
      const rnd = rng(o.seed ?? ++uid * 977), N = 28, pts = [], a0 = (rnd() - 0.5) * 1.2;
      for (let i = 0; i <= N; i++) { const a = a0 + (i / N) * Math.PI * 2 * 1.1, k = 1 + (rnd() - 0.5) * 0.07 + 0.05 * (i / N); pts.push([cx + Math.cos(a) * rx * k, cy + Math.sin(a) * ry * k]); }
      const g = add(ov, `<path d="${dpath(curve(pts, 3))}" ${strokeAttrs(o.color || C.yellow, o.w ?? 9)}/>`);
      reveal(g, t, o.d ?? 0.5); return g;
    };
    const arrow = (pts, t, o = {}) => {
      const cv = curve(pts, 14), n = cv.length, e = cv[n - 1], p = cv[Math.max(0, n - 4)], ang = Math.atan2(e[1] - p[1], e[0] - p[0]) * 180 / Math.PI, col = o.color || C.yellow, w = o.w ?? 10, d = o.d ?? 0.6, h = o.head ?? 34;
      const g = add(ov, `<path d="${dpath(cv)}" ${strokeAttrs(col, w)}/>`); reveal(g, t, d, "power2.out");
      const hd = add(ov, `<path d="M${-h} ${-h * 0.62} L0 0 L${-h} ${h * 0.62}" ${strokeAttrs(col, w)}/>`);
      gsap.set(hd, { x: e[0], y: e[1], rotation: ang, opacity: 0, ...O(0, 0) }); tl.set(hd, { opacity: 1 }, t + d * 0.92);
      const grp = add(ov, ""); grp.appendChild(g); grp.appendChild(hd); return grp;
    };
    const dots = (pts, t, o = {}) => {
      const cv = curve(pts, 16), gap = o.gap ?? 34, r = o.r ?? 7, col = o.color || C.cyan, d = o.d ?? 0.8, grp = add(ov, "");
      let acc = 0, last = cv[0]; const spots = [cv[0]];
      for (let i = 1; i < cv.length; i++) { acc += Math.hypot(cv[i][0] - last[0], cv[i][1] - last[1]); last = cv[i]; if (acc >= gap) { spots.push(cv[i]); acc = 0; } }
      spots.forEach((s, i) => { const c = add(grp, `<circle cx="${r2(s[0])}" cy="${r2(s[1])}" r="${r}" fill="${col}" filter="url(#neon)"/>`); pop(c, t + (i / Math.max(1, spots.length - 1)) * d, s[0], s[1], 0.14, 0.2); });
      grp.spots = spots; return grp;
    };
    const cone = (ox, oy, tx, ty, spread, t, o = {}) => {
      const len = Math.hypot(tx - ox, ty - oy), a = Math.atan2(ty - oy, tx - ox), s = spread * Math.PI / 360, col = o.color || C.yellow;
      const ax = ox + Math.cos(a - s) * len, ay = oy + Math.sin(a - s) * len, bx = ox + Math.cos(a + s) * len, by = oy + Math.sin(a + s) * len;
      const g = add(ov, `<path d="M${ox} ${oy} L${r2(ax)} ${r2(ay)} A${r2(len)} ${r2(len)} 0 0 1 ${r2(bx)} ${r2(by)} Z" fill="url(#coneg)" transform="rotate(0)" opacity="0.9"/><path d="M${r2(ax)} ${r2(ay)} L${ox} ${oy} L${r2(bx)} ${r2(by)}" ${strokeAttrs(col, 6)}/>`);
      // gradient runs along x: rotate the fill so it fades toward the target
      g.firstChild.setAttribute("fill", "none"); const fillP = g.firstChild; fillP.setAttribute("fill", col); fillP.setAttribute("fill-opacity", "0.22");
      gsap.set(g, { opacity: 0 }); tl.fromTo(g, { opacity: 0 }, { opacity: 1, duration: 0.05 }, t); scl(g, t, o.d ?? 0.55, 0.05, 1, ox, oy, "power3.out");
      return g;
    };
    const label = (text, x, y, t, d = 99, o = {}) => {
      const w = Math.round(text.length * (WIDE ? 29 : 25) + 44), lh = WIDE ? 72 : 64, lfs = WIDE ? 44 : 38, col = o.color || C.yellow, anchor = o.anchor || "middle", x0 = anchor === "middle" ? -w / 2 : anchor === "end" ? -w : 0;
      const outer = add(ov, ""); outer.setAttribute("transform", `translate(${r2(x)} ${r2(y)})`);
      const g = add(outer, `<rect x="${x0}" y="${-lh / 2 - 2}" width="${w}" height="${lh}" rx="12" fill="#0b0f14" fill-opacity="0.9" stroke="${col}" stroke-width="4"/><text x="${x0 + w / 2}" y="${WIDE ? 14 : 12}" text-anchor="middle" font-family="Kanit, sans-serif" font-weight="700" font-size="${lfs}" fill="${col}">${text}</text>`);
      pop(g, t, 0, 0, 0.28); gsap.set(outer, { opacity: 1 }); if (d < 90) tl.set(outer, { opacity: 0 }, t + d); return outer;
    };
    const ruler = (x1, y1, x2, y2, text, t, o = {}) => {
      const col = o.color || C.cyan, L = Math.hypot(x2 - x1, y2 - y1), ang = Math.atan2(y2 - y1, x2 - x1) * 180 / Math.PI, d = o.d ?? 0.6, side = o.side ?? -1;
      const g = add(ov, `<path d="M0 0 L${r2(L)} 0" ${strokeAttrs(col, 7)}/>`); gsap.set(g, { x: x1, y: y1, rotation: ang, ...O(0, 0) });
      const tk = (xx) => `<path d="M${xx} -22 L${xx} 22" ${strokeAttrs(col, 7)}/>`;
      const t1 = add(g, tk(0)), t2 = add(g, tk(r2(L)));
      reveal(g, t, d, "power2.out"); // reveal() animates the first <path>
      gsap.set([t1, t2], { opacity: 0 }); tl.set(t1, { opacity: 1 }, t); tl.set(t2, { opacity: 1 }, t + d * 0.9);
      const mx = (x1 + x2) / 2, my = (y1 + y2) / 2, nx = -(y2 - y1) / L * side, ny = (x2 - x1) / L * side;
      const lab = label(text, mx + nx * 62, my + ny * 62, t + d * 0.8, 99, { color: col });
      return { line: g, label: lab };
    };
    const pin = (n, x, y, t, o = {}) => {
      const col = o.color || C.yellow;
      const g = add(ov, `<path d="M0 0 L0 -20" stroke="${col}" stroke-width="6" stroke-linecap="round"/><circle cx="0" cy="-46" r="30" fill="${col}" stroke="#0b0f14" stroke-width="5"/><text x="0" y="-33" text-anchor="middle" font-family="Kanit, sans-serif" font-weight="800" font-size="40" fill="#0b0f14">${n}</text>`);
      gsap.set(g, { x, y }); gsap.set(g, { opacity: 0 });
      tl.fromTo(g, { opacity: 0, y: y - 90 }, { opacity: 1, y, duration: 0.34, ease: "bounce.out" }, t); return g;
    };
    const pulse = (cx, cy, r, t, o = {}) => {
      const n = o.n ?? 3, col = o.color || C.red, grp = add(ov, "");
      for (let i = 0; i < n; i++) { const c = add(grp, `<circle cx="${cx}" cy="${cy}" r="${r}" ${strokeAttrs(col, 8)}/>`), t0 = t + i * 0.26; gsap.set(c, { opacity: 0 });
        // opacity 0 in the "from" state: a fromTo that starts visible would show before t when the timeline is seeked back
        tl.fromTo(c, { opacity: 0 }, { opacity: 0.95, duration: 0.08, ease: "none" }, t0); tl.to(c, { opacity: 0, duration: 0.72, ease: "power1.out" }, t0 + 0.08);
        scl(c, t0, 0.8, 0.5, 1.9, cx, cy, "power1.out"); }
      return grp;
    };
    // spotlight: a huge dark rect with a circular hole (mask), in world space so it follows the camera
    const spot = (cx, cy, r, t0, t1, o = {}) => {
      const id = "spm" + ++uid, dim = o.dim ?? 0.62;
      const defs = svg.querySelector("defs"); const m = document.createElementNS(NS, "mask"); m.id = id; m.setAttribute("maskUnits", "userSpaceOnUse"); m.setAttribute("x", "-2000"); m.setAttribute("y", "-2000"); m.setAttribute("width", "6000"); m.setAttribute("height", "6000");
      m.innerHTML = `<rect x="-2000" y="-2000" width="6000" height="6000" fill="#fff"/><circle id="${id}c" cx="${cx}" cy="${cy}" r="${r}" fill="#000" filter="url(#soft4)"/>`; defs.appendChild(m);
      const g = add(ov, `<rect x="-2000" y="-2000" width="6000" height="6000" fill="#000" mask="url(#${id})"/>`); gsap.set(g, { opacity: 0 });
      tl.fromTo(g, { opacity: 0 }, { opacity: dim, duration: 0.3 }, t0); tl.to(g, { opacity: 0, duration: 0.3 }, t1);
      const c = m.querySelector("circle"); tl.fromTo(c, { attr: { r: r * 2.4 } }, { attr: { r }, duration: 0.45, ease: "power3.out" }, t0);
      return g;
    };
    const hide = (el, t) => tl.set(el, { opacity: 0 }, t), show = (el, t) => tl.set(el, { opacity: 1 }, t);

    // ---------- screen-space effects ----------
    const AY = opts.anchorY ?? (WIDE ? 450 : 760);                       // screen y where the camera focus point lands (above the subtitles, below the y 250 safe line)
    const cam = (t, fx0, fy0, z = 1, d = 0.7, ease = "power2.inOut") => tl.to(CAM, { x: W / 2 - fx0 * z, y: AY - fy0 * z, z, duration: d, ease, onUpdate: applyCam }, t);
    const freeze = (t0, t1, text = "❚❚ FREEZE") => {
      q("#frztxt").textContent = text;
      tl.set(q("#tint"), { opacity: 0.16 }, t0); tl.set(q("#tint"), { opacity: 0 }, t1);
      tl.set(q("#frz"), { opacity: 1 }, t0); tl.set(q("#bug"), { opacity: 0 }, t0); tl.set(q("#frz"), { opacity: 0 }, t1); tl.set(q("#bug"), { opacity: 1 }, t1);
      tl.fromTo(q("#flash"), { opacity: 0.5 }, { opacity: 0, duration: 0.2 }, t0);
    };
    const flicker = (t0, t1, pattern) => {
      const dk = q("#dark"), P = pattern || [0.9, 0.1, 0.95, 0.25, 1, 0.5, 1, 1, 1, 0.35, 0.9, 0.05], n = P.length, step = (t1 - t0) / n;
      P.forEach((v, i) => tl.set(dk, { opacity: v }, t0 + i * step)); tl.set(dk, { opacity: 0 }, t1);
    };
    const flash = (t, a = 0.8) => { const f = q("#flash"); tl.set(f, { opacity: a }, t); tl.to(f, { opacity: 0, duration: 0.25 }, t + 0.02); };
    const shake = (t, amp = 16, n = 7) => { for (let i = 0; i < n; i++) tl.to(shk, { x: (i % 2 ? -1 : 1) * amp * (1 - i / n), y: (i % 2 ? 1 : -1) * amp * 0.45 * (1 - i / n), duration: 0.045 }, t + i * 0.045); tl.to(shk, { x: 0, y: 0, duration: 0.04 }, t + n * 0.045); };
    const stamp = (text, t, o = {}) => {
      const col = o.color || C.red, x = o.x ?? W / 2, y = o.y ?? (WIDE ? 420 : 720), rot = o.rot ?? -9, w = Math.round(text.length * 92 + 90);
      const outer = add(fx, ""); outer.setAttribute("transform", `translate(${x} ${y})`);
      const g = add(outer, `<g transform="rotate(${rot})"><rect x="${-w / 2}" y="-100" width="${w}" height="190" rx="22" fill="none" stroke="${col}" stroke-width="16"/><rect x="${-w / 2 + 14}" y="-86" width="${w - 28}" height="162" rx="14" fill="none" stroke="${col}" stroke-width="5"/><text x="0" y="46" text-anchor="middle" font-family="Kanit, sans-serif" font-weight="900" font-size="150" fill="${col}">${text}</text></g>`);
      gsap.set(g, { opacity: 0 });
      tl.fromTo(g, { opacity: 0 }, { opacity: 0.96, duration: 0.12 }, t); scl(g, t, 0.2, 1.3, 1, 0, 0, "power4.in");
      shake(t + 0.2, 18); flash(t + 0.2, 0.35); return outer;
    };

    return { W, H, wide: WIDE, AY, svg, world, scene, ov, fx, hud, add, O, C, mark, arrow, dots, cone, ruler, pin, label, pulse, spot, hide, show, scl, pop, cam, freeze, flicker, flash, shake, stamp, curve, rng };
  };
})();
// genhaha:825b7c875374
