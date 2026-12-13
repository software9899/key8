/* riso-parts.js — drawable catalogue for the risograph kit: people (5 kinds × 9 poses), vehicles (tuk-tuk, motorbike, bus, bicycle), market stall, shophouses, trees, cat, sky, road, fruit.
   Every part is a function returning an ARRAY of riso shapes (see riso-kit.js) drawn in LOCAL coordinates — origin = ground contact, +y down, parts rise to negative y — and placed with
   { x, y, s, flip, g, in } (g = animation group name, in = pop-in time spec). Plate letters: y yellow · r red · p pink · t teal · b blue (RISO.use(...) can remap the colours).
   Mixed colours for ink-on-ink come from M("pb") (pre-multiplied). Facing = right; flip:true faces left. No Math.random — everything is data. */
const RISOP = (() => {
  const M = (l) => RISO.mix(l);
  const d2r = Math.PI / 180, f = (n) => Math.round(n * 10) / 10;
  const vec = (ang, len) => [f(len * Math.sin(ang * d2r)), f(len * Math.cos(ang * d2r))];     // 0° = straight down, + = towards the facing side
  const place = (shapes, o = {}) => {
    const { x = 0, y = 0, s = 1, flip = false, g, rot } = o;
    const tf = `translate(${x} ${y})${rot ? ` rotate(${rot})` : ""} scale(${flip ? -s : s} ${s})`;
    return shapes.map((sh) => ({ ...sh, tf: sh.tf ? tf + " " + sh.tf : tf, ...(g && !sh.g ? { g } : {}), ...(o.in != null && sh.in == null ? { in: o.in } : {}) }));
  };
  const wheel = (cx, cy, r, o = {}) => [
    { k: "circle", cx, cy, r, s: o.sw ?? 11, p: o.p || "b" }, { k: "circle", cx, cy, r: r * 0.18, p: o.hub || "r" },
    ...(o.dps === 0 ? [] : [0, 60, 120].map((a) => ({ k: "line", x1: cx - (r - 7) * Math.cos(a * d2r), y1: cy - (r - 7) * Math.sin(a * d2r), x2: cx + (r - 7) * Math.cos(a * d2r), y2: cy + (r - 7) * Math.sin(a * d2r), s: 4, p: o.p || "b", spin: { cx, cy, dps: o.dps ?? 420 } }))),
  ];

  // ================= people =================
  const POSES = {                                   // [front arm, back arm, front leg, back leg] — degrees from straight down, + = forward
    stand: [8, -8, 5, -5], walk: [26, -26, 20, -20], run: [64, -58, 46, -40], wave: [8, 150, 5, -5], point: [88, -8, 5, -5],
    shock: [150, -150, 12, -12], carry: [72, 62, 6, -6], sit: [28, -18, 88, 72], ride: [52, 42, 40, 14],
    cheer: [168, -168, 14, -14], jump: [152, -152, 38, -38], shrug: [62, -62, 6, -6], hold: [96, 80, 5, -5],
  };
  const KINDS = {                                   // sc: whole-body scale · head radius · plates for skin / hair / top / trousers
    kid:     { sc: 0.78, head: 60, skin: "y", hair: "b", top: "p", bot: "b" },
    vendor:  { sc: 1, head: 50, skin: "y", hair: "b", top: "t", bot: "b" },              // แม่ค้า: bun + apron
    uncle:   { sc: 1.06, head: 52, skin: "y", hair: "b", top: "r", bot: "b" },           // ลุง: cap + moustache
    girl:    { sc: 0.96, head: 50, skin: "y", hair: "b", top: "p", bot: "t" },           // long hair
    man:     { sc: 1.02, head: 50, skin: "y", hair: "b", top: "b", bot: "b" },
  };
  function person(o = {}) {
    const k = KINDS[o.kind || "man"], base = POSES[o.pose || "stand"], hr = k.head, sk = o.skin || k.skin, hair = o.hair || k.hair, top = o.top || k.top, bot = o.bot || k.bot;
    const walking = !!o.walk, run = o.pose === "run", amp = o.amp ?? (run ? 44 : 26), cyc = o.cyc ?? (run ? 0.2 : 0.34);
    const [fa, ba, fl, bl] = walking ? [0, 0, 0, 0] : base, hip = -152, shy = -262, hy = -262 - hr - 6;
    const sw = (px, py, ph) => (walking ? { swing: { cx: px, cy: py, amp, cyc, ph } } : {});
    const sleeve = M(top + sk);                                                   // arm = top ink over skin ink → reads against the torso
    const arm = (px, ang, ph) => { const [dx, dy] = vec(ang, 98); return [
      { k: "line", x1: px, y1: shy + 6, x2: px + dx, y2: shy + 6 + dy, s: 26, p: top, col: sleeve, ...sw(px, shy + 6, ph) },
      { k: "circle", cx: px + dx, cy: shy + 6 + dy, r: 15, p: sk, ...sw(px, shy + 6, ph) }]; };
    const leg = (px, ang, ph) => { const [dx, dy] = vec(ang, 152); return [
      { k: "line", x1: px, y1: hip, x2: px + dx, y2: hip + dy, s: 36, p: bot, ...sw(px, hip, ph) },
      { k: "ellipse", cx: px + dx + 14, cy: hip + dy - 6, rx: 28, ry: 15, p: "r", ...sw(px, hip, ph) }]; };
    const out = [...arm(-30, ba, -1), ...leg(-9, bl, 1)];
    // hair behind the head
    if (o.kind === "girl") out.push({ k: "ellipse", cx: -14, cy: hy + 14, rx: hr + 4, ry: hr + 10, p: hair });
    if (o.kind === "kid") out.push({ k: "circle", cx: -hr * 0.95, cy: hy + 22, r: 20, p: hair }, { k: "circle", cx: hr * 0.2, cy: hy + 30, r: 0.01, p: hair });
    out.push({ k: "line", x1: 0, y1: hip + 2, x2: 0, y2: shy, s: 76, p: top });                                   // torso
    if (o.kind === "vendor") out.push({ k: "poly", pts: [[-30, shy + 8], [32, shy + 8], [40, hip + 6], [-38, hip + 6]], p: "p", col: M(top + "p") });                  // apron
    if (o.kind === "man" || o.kind === "uncle") out.push({ k: "rect", x: 8, y: shy + 30, w: 24, h: 26, rx: 4, p: "y", col: M(top + "y") });                              // shirt pocket
    out.push(...leg(9, fl, -1));
    out.push({ k: "circle", cx: 0, cy: hy, r: hr, p: sk });                                                         // head
    out.push({ k: "circle", cx: hr * 0.55, cy: hy + hr * 0.38, r: hr * 0.2, p: "p", col: M(sk + "p") });             // cheek
    out.push({ k: "circle", cx: hr * 0.2, cy: hy - 4, r: 5.5, p: "b" }, { k: "circle", cx: hr * 0.62, cy: hy - 4, r: 5.5, p: "b" });  // eyes
    const mood = o.mood || "smile";
    if (mood === "smile") out.push({ k: "path", d: `M${hr * 0.22} ${hy + hr * 0.42} Q${hr * 0.42} ${hy + hr * 0.62} ${hr * 0.66} ${hy + hr * 0.4}`, s: 5, p: "b" });
    else if (mood === "shock") out.push({ k: "ellipse", cx: hr * 0.44, cy: hy + hr * 0.5, rx: 9, ry: 12, p: "b" }, { k: "line", x1: hr * 0.1, y1: hy - 22, x2: hr * 0.34, y2: hy - 28, s: 4, p: "b" }, { k: "line", x1: hr * 0.52, y1: hy - 28, x2: hr * 0.76, y2: hy - 22, s: 4, p: "b" });
    else out.push({ k: "line", x1: hr * 0.25, y1: hy + hr * 0.5, x2: hr * 0.62, y2: hy + hr * 0.5, s: 5, p: "b" });
    // hair / hats in front
    const cap = (col, brim) => [{ k: "path", d: `M${-hr - 4} ${hy - 4} A${hr + 4} ${hr + 4} 0 0 1 ${hr + 4} ${hy - 4} Z`, p: col }, ...(brim ? [{ k: "poly", pts: [[hr * 0.2, hy - 12], [hr + 36, hy - 2], [hr * 0.2, hy + 4]], p: col }] : [])];
    if (o.kind === "uncle") out.push(...cap(o.cap || "r", true), { k: "path", d: `M${hr * 0.3} ${hy + hr * 0.36} Q${hr * 0.55} ${hy + hr * 0.3} ${hr * 0.85} ${hy + hr * 0.4}`, s: 7, p: "b" });
    else if (o.kind === "vendor") out.push(...cap(hair, false), { k: "circle", cx: -hr * 0.55, cy: hy - hr - 14, r: 24, p: hair });
    else if (o.kind === "girl") out.push(...cap(hair, false), { k: "path", d: `M${-hr - 4} ${hy - 4} Q${-hr - 28} ${hy + 40} ${-hr - 14} ${hy + 76}`, s: 18, p: hair });
    else if (o.kind === "kid") out.push(...cap(hair, false), { k: "circle", cx: -hr * 0.2, cy: hy - hr - 6, r: 14, p: "r" });
    else out.push(...cap(hair, false));
    out.push(...arm(30, fa, 1));
    return place(out, { ...o, s: (o.s ?? 1) * k.sc });
  }

  // ================= vehicles =================
  function tuktuk(o = {}) {
    const dps = o.still ? 0 : (o.dps ?? 420), L = [
      { k: "rect", x: -198, y: -112, w: 418, h: 46, rx: 12, p: "p" },                                                   // floor / body
      { k: "path", d: "M18 -112 L18 -176 Q82 -204 140 -160 L222 -112 Z", p: "p" },                                      // hood
      { k: "rect", x: -176, y: -154, w: 150, h: 38, rx: 10, p: "y" },                                                  // seat
      { k: "line", x1: -190, y1: -208, x2: -190, y2: -112, s: 9, p: "b" }, { k: "line", x1: 30, y1: -208, x2: 30, y2: -112, s: 9, p: "b" },
      { k: "path", d: "M-214 -208 Q-92 -272 46 -208 L46 -194 L-214 -194 Z", p: "r" },                                  // canopy
      ...[-170, -110, -50, 10].map((x) => ({ k: "line", x1: x, y1: -216, x2: x + 4, y2: -198, s: 14, p: "y", col: M("ry") })),
      { k: "circle", cx: 214, cy: -98, r: 15, p: "y", col: M("py") }, { k: "line", x1: 120, y1: -170, x2: 96, y2: -204, s: 8, p: "b" },
      ...wheel(-122, -46, 46, { dps }), ...wheel(142, -40, 40, { dps }),
    ];
    return place(L, o);
  }
  function moto(o = {}) {
    const dps = o.still ? 0 : (o.dps ?? 480);
    return place([
      ...wheel(-98, -52, 52, { dps }), ...wheel(98, -52, 52, { dps }),
      { k: "path", d: "M-100 -110 L-30 -158 L50 -150 L96 -108 L40 -84 L-60 -84 Z", p: "r" },                             // body + tank
      { k: "rect", x: -96, y: -176, w: 120, h: 28, rx: 14, p: "b" },                                                   // seat
      { k: "line", x1: 94, y1: -112, x2: 98, y2: -52, s: 11, p: "b" }, { k: "line", x1: 72, y1: -170, x2: 112, y2: -176, s: 9, p: "b" },
      { k: "line", x1: 72, y1: -170, x2: 94, y2: -112, s: 11, p: "b" }, { k: "circle", cx: 116, cy: -150, r: 14, p: "y", col: M("ry") },
      { k: "line", x1: -110, y1: -84, x2: -150, y2: -70, s: 12, p: "b" },
      ...(o.rider ? person({ kind: "man", pose: "ride", s: 0.8, x: -40, y: -48, ...o.rider }) : []),
    ], o);
  }
  function bus(o = {}) {
    const dps = o.still ? 0 : (o.dps ?? 400), PAPER = RISO.PAPER;
    return place([
      { k: "rect", x: -290, y: -262, w: 580, h: 200, rx: 30, p: "r" },
      { k: "rect", x: -290, y: -142, w: 580, h: 34, p: "y", col: M("ry") },
      ...Array.from({ length: 5 }, (_, i) => ({ k: "rect", x: -258 + i * 98, y: -236, w: 80, h: 72, rx: 10, p: "b", col: PAPER })),
      { k: "rect", x: 196, y: -236, w: 74, h: 128, rx: 8, p: "b", col: PAPER }, { k: "rect", x: -270, y: -296, w: 130, h: 40, rx: 8, p: "b" },
      { k: "circle", cx: 268, cy: -92, r: 13, p: "y" },
      ...wheel(-160, -48, 48, { dps }), ...wheel(160, -48, 48, { dps }),
    ], o);
  }
  function bicycle(o = {}) {            // with a rider (o.rider = person opts) — spokes spin; pedal position is the origin of the rider
    const dps = o.still ? 0 : (o.dps ?? 420), out = [
      ...wheel(-150, -95, 95, { dps, sw: 12 }), ...wheel(150, -95, 95, { dps, sw: 12 }),
      { k: "path", d: "M-150 -95 L-10 -95 L-50 -245 Z M-10 -95 L110 -235 M110 -235 L150 -95 M-50 -245 L110 -235 M110 -235 L135 -267", s: 12, p: "b" },
      { k: "rect", x: 150, y: -285, w: 100, h: 74, rx: 10, p: "y", col: M("yb") }, { k: "circle", cx: 200, cy: -297, r: 34, p: "p" },     // front basket + fruit
    ];
    if (o.rider !== false) out.push(...person({ kind: "kid", pose: "ride", s: 1.15, x: -12, y: -95, ...(o.rider || {}) }));
    return place(out, o);
  }

  // ================= places =================
  function stall(o = {}) {
    const a = o.a || "p", b = o.b || "y", out = [];
    for (let i = 0; i < 8; i++) { out.push({ k: "rect", x: -280 + i * 70, y: -340, w: 70, h: 72, p: i % 2 ? b : a }, { k: "circle", cx: -245 + i * 70, cy: -268, r: 35, p: i % 2 ? b : a }); }
    out.push({ k: "line", x1: -270, y1: -270, x2: -270, y2: 0, s: 10, p: "b" }, { k: "line", x1: 270, y1: -270, x2: 270, y2: 0, s: 10, p: "b" },
      { k: "rect", x: -280, y: -130, w: 560, h: 130, rx: 8, p: "b" }, { k: "dots", x: -280, y: -80, w: 560, h: 80, step: 24, r0: 0, r1: 10, ang: 90, p: "p", col: M("pb") });
    const fr = [["melon", -200], ["lemon", -110], ["leaf", -20], ["lemon", 70], ["melon", 170], ["leaf", 240]];
    fr.forEach(([kind, x], i) => out.push(...fruit(kind, { x, y: -168 + (i % 2) * 6, r: 38 + (i % 3) * 5, in: o.fruitIn != null ? (typeof o.fruitIn === "number" ? o.fruitIn + i * 0.12 : o.fruitIn) : undefined })));
    if (o.sign) out.push({ k: "rect", x: -110, y: -360, w: 220, h: 44, rx: 10, p: "r" });                                 // optional blank price board above the awning
    return place(out, o);
  }
  function shophouse(o = {}) {
    const c = o.c || "p", c2 = o.c2 || "y", w = o.w || 220, h = o.h || 300, x = -w / 2;
    return place([
      { k: "rect", x, y: -h, w, h, p: c }, { k: "rect", x: x - 8, y: -h - 22, w: w + 16, h: 28, rx: 6, p: "b" },
      ...[0, 1].flatMap((r) => [0, 1].map((cx) => ({ k: "rect", x: x + 26 + cx * (w / 2 - 6), y: -h + 40 + r * 100, w: w / 2 - 46, h: 70, rx: 6, p: "b", col: M(c + "b") }))),
      { k: "rect", x: x + 24, y: -92, w: w - 48, h: 92, rx: 6, p: c2, col: M(c + c2) }, { k: "rect", x: x + 40, y: -76, w: 56, h: 76, p: "b", col: M(c + c2 + "b") },
    ], o);
  }
  function tree(o = {}) {
    if (o.kind === "palm") {
      const fr = [-150, -105, -60, 60, 105, 150].map((a) => { const [dx, dy] = vec(a, 130); return { k: "path", d: `M-10 -300 Q${f(-10 + dx * 0.55)} ${f(-300 + dy * 0.2 - 50)} ${f(-10 + dx)} ${f(-300 - dy * 0.5 + 40)}`, s: 20, p: "t", ...(o.sway ? { swing: { cx: -10, cy: -300, amp: o.sway, cyc: 1.1, ph: Math.sign(a) } } : {}) }; });
      return place([{ k: "path", d: "M0 0 Q26 -150 -10 -300", s: 28, p: "b" }, ...fr, { k: "circle", cx: -4, cy: -290, r: 16, p: "r" }, { k: "circle", cx: 14, cy: -280, r: 14, p: "r" }], o);
    }
    return place([
      { k: "path", d: "M-16 0 L-10 -190 L12 -190 L18 0 Z", p: "b" },
      { k: "circle", cx: 0, cy: -280, r: 126, p: "t" }, { k: "circle", cx: -92, cy: -222, r: 88, p: "t" }, { k: "circle", cx: 96, cy: -226, r: 90, p: "t" },
      { k: "dots", cx: 0, cy: -280, r: 126, step: 22, r0: 0, r1: 8, ang: 30, p: "y", col: M("ty") },
      ...[[-60, -300], [40, -250], [90, -310], [-110, -220]].map(([x, y]) => ({ k: "circle", cx: x, cy: y, r: 13, p: "y", col: M("ty") })),
    ], o);
  }
  function cat(o = {}) {
    const walk = o.pose === "walk", L = [];
    if (walk) {
      const leg = (x, ph) => ({ k: "line", x1: x, y1: -62, x2: x, y2: -6, s: 15, p: "r", swing: { cx: x, cy: -62, amp: 30, cyc: o.cyc ?? 0.18, ph } });
      L.push(leg(-46, 1), leg(46, 1), { k: "ellipse", cx: 0, cy: -84, rx: 78, ry: 40, p: "r" }, leg(-26, -1), leg(66, -1),
        { k: "circle", cx: 82, cy: -112, r: 36, p: "r" }, { k: "poly", pts: [[62, -140], [66, -176], [88, -146]], p: "r" }, { k: "poly", pts: [[90, -144], [108, -172], [112, -134]], p: "r" },
        { k: "path", d: "M-76 -92 Q-130 -100 -120 -160", s: 15, p: "r", swing: { cx: -76, cy: -92, amp: 14, cyc: 0.3, ph: 1 } },
        { k: "circle", cx: 92, cy: -118, r: 5, p: "b" }, { k: "circle", cx: 108, cy: -114, r: 5, p: "b" }, ...[-30, 0, 30].map((x) => ({ k: "line", x1: x, y1: -122, x2: x + 6, y2: -98, s: 7, p: "b", col: M("rb") })));
    } else {
      L.push({ k: "ellipse", cx: 0, cy: -58, rx: 52, ry: 60, p: "r" }, { k: "circle", cx: 34, cy: -134, r: 38, p: "r" },
        { k: "poly", pts: [[10, -158], [14, -196], [38, -164]], p: "r" }, { k: "poly", pts: [[42, -164], [62, -192], [66, -150]], p: "r" },
        { k: "path", d: "M-46 -24 Q-108 -34 -98 -112", s: 17, p: "r", swing: { cx: -46, cy: -24, amp: 16, cyc: 0.8, ph: 1 } },
        { k: "circle", cx: 42, cy: -140, r: 5, p: "b" }, { k: "circle", cx: 58, cy: -136, r: 5, p: "b" }, { k: "circle", cx: 66, cy: -122, r: 5, p: "p" },
        ...[-14, 8, 30].map((x) => ({ k: "line", x1: x, y1: -100, x2: x + 4, y2: -76, s: 7, p: "b", col: M("rb") })), { k: "ellipse", cx: 28, cy: -4, rx: 30, ry: 12, p: "r" });
    }
    return place(L, o);
  }

  // ================= sky / ground / small things =================
  const sun = (o = {}) => place([
    { k: "circle", cx: 0, cy: 0, r: o.r || 220, p: o.ink || "y" }, { k: "dots", cx: 0, cy: 0, r: o.r || 220, step: 22, r0: 0, r1: 10, ang: o.ang ?? 60, p: o.dot || "p", col: M((o.ink || "y") + (o.dot || "p")) },
    ...(o.rays ? Array.from({ length: 12 }, (_, i) => { const a = i * 30; return { k: "line", x1: Math.cos(a * d2r) * (o.r + 26), y1: Math.sin(a * d2r) * (o.r + 26), x2: Math.cos(a * d2r) * (o.r + 74), y2: Math.sin(a * d2r) * (o.r + 74), s: 12, p: "y", spin: { cx: 0, cy: 0, dps: o.spin ?? 12 } }; }) : []),
  ], o);
  const cloud = (o = {}) => place([-80, 0, 84].map((x, i) => ({ k: "circle", cx: x, cy: [0, -34, -4][i], r: [52, 72, 56][i], p: o.ink || "b", op: o.op ?? 0.28 }))
    .concat([{ k: "rect", x: -130, y: -6, w: 270, h: 50, rx: 25, p: o.ink || "b", op: o.op ?? 0.28 }]), o);
  function bunting(o = {}) {            // a sagging string of triangular flags (origin = left end of the string); w = width, sag = droop
    const n = o.n ?? 9, w = o.w ?? 1200, sag = o.sag ?? 90, cols = o.cols || ["p", "y", "t", "r"];
    const out = [{ k: "path", d: `M0 0 Q${w / 2} ${sag} ${w} 0`, s: 6, p: "b" }];
    for (let i = 0; i < n; i++) { const t = (i + 0.5) / n, x = w * t, y = 2 * t * (1 - t) * sag; out.push({ k: "poly", pts: [[f(x - 36), f(y)], [f(x + 36), f(y + 6)], [f(x), f(y + 86)]], p: cols[i % cols.length] }); }
    return place(out, o);
  }
  function basket(o = {}) {             // woven basket, 740 wide × 380 tall (fruit goes on top: P.fruit(...) in scene.js)
    return place([{ k: "path", d: "M-370 -380 L370 -380 L310 0 L-310 0 Z", p: "y" },
      ...Array.from({ length: 7 }, (_, i) => ({ k: "line", x1: -300 + i * 100, y1: -366, x2: -262 + i * 88, y2: -12, s: 14, p: "p", col: M("yp") }))], o);
  }
  const birds = (o = {}) => place([{ k: "path", d: "M0 0 q30 -40 60 0 q30 -40 60 0 M150 -50 q24 -32 48 0 q24 -32 48 0", s: 8, p: "b" }], o);
  function fruit(kind, o = {}) {
    const r = o.r || 60, L = kind === "melon" ? [{ k: "circle", cx: 0, cy: 0, r, p: "p" }, { k: "path", d: `M${-r} 0 A${r} ${r} 0 0 0 ${r} 0`, s: 12, p: "t", col: M("pt") }]
      : kind === "lemon" ? [{ k: "circle", cx: 0, cy: 0, r, p: "y" }, { k: "circle", cx: r * 0.3, cy: -r * 0.3, r: r * 0.18, p: "p", col: M("yp") }]
      : [{ k: "circle", cx: 0, cy: 0, r, p: "t" }, { k: "path", d: `M0 ${r} L0 ${-r * 0.2}`, s: 8, p: "b", col: M("tb") }];
    return place(L, { x: o.x, y: o.y, in: o.in, g: o.g });
  }
  function melon(o = {}) {              // a green striped melon that rolls (stripes spin)
    const r = o.r || 130;
    return place([{ k: "circle", cx: 0, cy: -r, r, p: "t" }, ...[0, 50, 100, 150].map((a) => ({ k: "path", d: `M${-r * Math.cos(a * d2r)} ${-r - r * Math.sin(a * d2r)} Q 0 ${-r} ${r * Math.cos(a * d2r)} ${-r + r * Math.sin(a * d2r)}`, s: 14, p: "b", col: M("tb"), spin: { cx: 0, cy: -r, dps: o.dps ?? 540 } }))], o);
  }
  function road(o = {}) {               // ground band + dash group "dash" (scroll it with anims.dash)
    const W = RISO.W, H = RISO.H, y = o.y ?? Math.round(H * 0.74), kerb = Math.round(H * 0.057), bot = Math.max(2, H + 20 - (y + kerb));
    const out = [{ k: "rect", x: -20, y, w: W + 40, h: kerb, p: "y" }, { k: "rect", x: -20, y: y + kerb, w: W + 40, h: bot, p: "p" }, { k: "dots", x: -20, y: y + kerb, w: W + 40, h: bot, step: 30, r0: 0, r1: 12, ang: 90, p: "y", col: M("yp") }];
    if (o.dash !== false) out.push({ k: "path", d: Array.from({ length: Math.ceil(W / 200) + 5 }, (_, i) => `M${-200 + i * 200} ${y + kerb / 2} L${-90 + i * 200} ${y + kerb / 2}`).join(" "), s: 14, p: "p", g: "dash" });
    return out;
  }
  const skyline = (o = {}) => Array.from({ length: o.n ?? Math.ceil((RISO.W + 500) / (o.gap ?? 300)) }, (_, i) => shophouse({ x: (o.x0 ?? -200) + i * (o.gap ?? 300), y: o.y ?? Math.round(RISO.H * 0.74), c: ["p", "y", "t", "p", "y", "t", "p"][i % 7], c2: ["y", "p", "y", "y", "p", "p", "t"][i % 7], s: (o.s ?? 0.95) * (1 + (i % 3) * 0.06), g: o.g || "bg" })).flat();
  // ---- added in the MCP port: sky wash (fills the empty top), rolling hill, speech bubble, confetti ----
  function sky(o = {}) {                // a tinted band + halftone that fades towards the horizon: P.sky({ h: 760, ink: "y" }) at the top of the frame
    const h = o.h ?? Math.round(RISO.H * 0.4), ink = o.ink || "y", dot = o.dot || ink;
    return [{ k: "rect", x: -20, y: -20, w: RISO.W + 40, h: h + 20, p: ink, op: o.op ?? 0.3 }, { k: "dots", x: -20, y: -20, w: RISO.W + 40, h: h + 20, step: o.step ?? 34, r0: 0, r1: o.r1 ?? 14, ang: 270, p: dot, col: M(ink + dot) }];
  }
  function hill(o = {}) {               // a wavy ground band from y to the bottom with a halftone: P.hill({ y: 1250, p: "p" })
    const y = o.y ?? Math.round(RISO.H * 0.65), W = RISO.W, H = RISO.H, p = o.p || "p", dot = o.dot || "y";
    return [{ k: "path", d: `M0 ${y} Q${W / 4} ${y - 180} ${W / 2} ${y - 40} T${W} ${y - 100} L${W} ${H + 10} L0 ${H + 10} Z`, p }, { k: "dots", x: 0, y: y + 250, w: W, h: Math.max(10, H + 10 - (y + 250)), step: 30, r0: 0, r1: 12, ang: 90, p: dot, col: M(p + dot) }];
  }
  function bubble(o = {}) {             // speech bubble: rect + tail pointing down at tail (x)
    const x = o.x ?? 0, y = o.y ?? 0, w = o.w ?? 420, h = o.h ?? 200, tx = o.tail ?? x + w / 2, p = o.p || "y";
    return [{ k: "rect", x, y, w, h, rx: 46, p, ...(o.in != null ? { in: o.in } : {}), ...(o.g ? { g: o.g } : {}) }, { k: "poly", pts: [[tx - 36, y + h - 4], [tx + 36, y + h - 4], [tx, y + h + 74]], p, ...(o.in != null ? { in: o.in } : {}), ...(o.g ? { g: o.g } : {}) }];
  }
  function confetti(o = {}) {           // n seeded dots in the box x0..x1, y0..y1 that pop in one after another from time `in`
    const n = Math.min(o.n ?? 24, 60), x0 = o.x0 ?? 40, x1 = o.x1 ?? RISO.W - 40, y0 = o.y0 ?? 300, y1 = o.y1 ?? Math.round(RISO.H * 0.55), cols = o.cols || ["y", "p", "b", "t"];
    return Array.from({ length: n }, (_, i) => ({ k: "circle", cx: x0 + ((i * 389) % Math.max(1, x1 - x0)), cy: y0 + ((i * 521) % Math.max(1, y1 - y0)), r: 9 + (i % 4) * 5, p: cols[i % cols.length],
      ...(o.in != null ? { in: typeof o.in === "number" ? o.in + (i % 7) * 0.08 : o.in } : {}) }));
  }
  return { sky, hill, bubble, confetti, place, person, tuktuk, moto, bus, bicycle, stall, shophouse, tree, cat, sun, cloud, birds, bunting, basket, fruit, melon, road, skyline, wheel, POSES, KINDS };
})();
// genhaha:ae6fb57172bc
