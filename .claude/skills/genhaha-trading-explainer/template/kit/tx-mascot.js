// tm-mascot.js — "Tiko", an original order-ticket mascot drawn as inline SVG (front-facing, never turns or rotates its body).
// Moves only: breathing (body scaleY from the feet), head tilt, eyes (gaze, blink, squint/lids), brows, mouth (lip-sync), arms (two-bone
// IK with a bent elbow), and a dashed guide + ring from the pointing finger to the target. Pure function of time: update(t, anchors).
//   POSES:  idle | present | point | think | cheer | steady     (point = right arm aims at `target`, a named anchor or {x, y})
//   EXPRS:  neutral | explaining | happy | calm | thinking
// Data lives in scene.js (mascot.at, mascot.cues[], mascot.mouth = {fps, levels: "0123…9" one digit per video frame}).
// Colours: ticket green, paper white, ink (+ amber guide, a hint of red for the tongue/blush) — matches the terminal accents.
(function (G) {
  const NS = "http://www.w3.org/2000/svg";
  const INK = "#13202a", GREEN = "#2ebd85", GREEN_D = "#1b8a5f", PAPER = "#eef2f6", AMBER = "#f0b44c", RED = "#f6465d";
  let BG = "#0f1216"; // side notches of the ticket torso take the frame background (set from the theme in create())
  const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v), lerp = (a, b, k) => a + (b - a) * k;
  const ease = (k) => { k = clamp(k); return k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2; };
  const hash = (a, b = 0) => { let h = (Math.imul(a | 0, 374761393) + Math.imul(b | 0, 668265263)) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); h ^= h >>> 16; return (h >>> 0) / 4294967296; };

  // ---- data tables (names checked by tm-validate.js) ----
  // brow: [left dy, left tilt°, right dy, right tilt°] (tilt > 0 = inner end up = soft / concerned); smile -1..1; squint/lid 0..1; gaze [dx, dy] -1..1
  const EXPRS = {
    neutral:    { brow: [0, 0, 0, 0],      smile: 0.25, squint: 0,    lid: 0.05, blush: 0.15, gaze: null },
    explaining: { brow: [-7, -3, -7, -3],  smile: 0.4,  squint: 0,    lid: 0,    blush: 0.2,  gaze: null },
    happy:      { brow: [-11, -2, -11, -2], smile: 1,   squint: 0.5,  lid: 0,    blush: 0.65, gaze: null },
    calm:       { brow: [-3, 12, -3, 12],  smile: 0.12, squint: 0.15, lid: 0.32, blush: 0.15, gaze: null },
    thinking:   { brow: [-10, -6, 2, 8],   smile: -0.15, squint: 0.1, lid: 0.1,  blush: 0.1,  gaze: [-0.7, -0.8], side: 9 },
  };
  // hands relative to their shoulder (screen px at scale 1). R = the arm on screen-right (the pointing arm), L = screen-left.
  const POSES = {
    idle:    { R: [22, 128], L: [-22, 128] },
    present: { R: [112, -36], L: [-40, -64] },
    point:   { R: null, L: [-22, 126] },
    think:   { R: [24, 126], L: [84, -62] },
    cheer:   { R: [58, -124], L: [-46, -120] },
    steady:  { R: [-36, 104], L: [36, 104] },
  };
  const TARGETS = ["entry", "sl", "tp", "price", "plan", "plan.entry", "plan.sl", "plan.tp", "plan.rr", "plan.size", "pnl", "book", "book.bid", "book.ask", "book.mine", "tape", "depth", "checklist", "tool", "zone.risk", "zone.reward", "marker", "chart", "focus",
    // chart drawings (by kind; the newest of that kind on screen)
    "fib", "box", "gap", "arrow", "callout", "liq", "trend", "level",
    // lesson cards (tx-lesson.js)
    "lesson", "row", "meter", "bars", "contract", "ticket.buy", "ticket.sell", "compare.long", "compare.short", "compare.a", "compare.b",
    "term", "def", "diagram", "result", "quiz.q", "quiz.answer", "quiz.explain", "option.0", "option.1", "option.2", "option.3", "timer", "warning", "pause",
    // images (tx-media.js / image, news, wipe cards)
    "image", "mark", "news", "headline", "wipe"];
  const GEO = { shoulderY: -235, shoulderX: 100, upper: 80, fore: 72, headCx: 0, headCy: -385, neckY: -282 };

  const el = (tag, attrs = {}, parent) => { const e = document.createElementNS(NS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); if (parent) parent.appendChild(e); return e; };
  const set = (e, attrs) => { for (const k in attrs) e.setAttribute(k, typeof attrs[k] === "number" ? +attrs[k].toFixed(2) : attrs[k]); };

  function build(host) {
    const svg = el("svg", { width: 1080, height: 1920, viewBox: "0 0 1080 1920", style: "position:absolute;left:0;top:0;overflow:visible;pointer-events:none" }, host);
    const guide = el("g", {}, svg);
    const gLine = el("line", { stroke: AMBER, "stroke-width": 3.5, "stroke-dasharray": "10 9", "stroke-linecap": "round", opacity: 0 }, guide);
    const gRing = el("circle", { r: 28, fill: "none", stroke: AMBER, "stroke-width": 4, opacity: 0 }, guide);
    const gDot = el("circle", { r: 6, fill: AMBER, opacity: 0 }, guide);
    const gBox = el("rect", { fill: "none", stroke: AMBER, "stroke-width": 4, rx: 9, opacity: 0 }, guide);
    const root = el("g", {}, svg);
    el("ellipse", { cx: 0, cy: 6, rx: 125, ry: 16, fill: "#000", opacity: 0.45 }, root); // shadow
    const body = el("g", {}, root);
    // legs + feet
    for (const sx of [-1, 1]) { el("rect", { x: sx * 40 - 16, y: -78, width: 32, height: 74, rx: 14, fill: GREEN_D }, body); el("ellipse", { cx: sx * 46, cy: -8, rx: 32, ry: 15, fill: INK }, body); }
    // ticket torso: rounded rect + side notches (bg-coloured) + perforation + barcode stripes (no text)
    el("rect", { x: -108, y: -272, width: 216, height: 206, rx: 34, fill: GREEN }, body);
    el("rect", { x: -108, y: -272, width: 216, height: 40, rx: 20, fill: GREEN_D, opacity: 0.55 }, body);
    for (const sx of [-1, 1]) el("circle", { cx: sx * 108, cy: -150, r: 15, fill: BG }, body);
    el("line", { x1: -86, y1: -150, x2: 86, y2: -150, stroke: PAPER, "stroke-width": 4, "stroke-dasharray": "9 8", "stroke-linecap": "round", opacity: 0.85 }, body);
    const bars = [6, 3, 8, 3, 4, 9, 3, 6, 3, 8, 4, 3, 7]; let bx = -62; for (const w of bars) { el("rect", { x: bx, y: -128, width: w * 0.9, height: 40, fill: INK, opacity: 0.55 }, body); bx += w + 4.2; }
    el("circle", { cx: 72, cy: -108, r: 13, fill: AMBER }, body); // little "stamp" dot
    // arms (drawn after torso, before head so a raised hand can pass beside the face)
    const arm = () => { const g = el("g", {}, root);
      return { g, up: el("line", { stroke: GREEN_D, "stroke-width": 24, "stroke-linecap": "round" }, g), fore: el("line", { stroke: GREEN_D, "stroke-width": 22, "stroke-linecap": "round" }, g),
        finger: el("line", { stroke: PAPER, "stroke-width": 12, "stroke-linecap": "round" }, g), hand: el("circle", { r: 18, fill: PAPER, stroke: GREEN_D, "stroke-width": 4 }, g),
        thumb: el("circle", { r: 7, fill: PAPER, stroke: GREEN_D, "stroke-width": 3 }, g) }; };
    const armL = arm(), armR = arm();
    // head (tilts around the neck)
    const head = el("g", {}, root);
    el("rect", { x: -138, y: -500, width: 276, height: 222, rx: 92, fill: PAPER }, head);
    const capClip = el("clipPath", { id: "tm-cap" }, svg); el("rect", { x: -138, y: -500, width: 276, height: 222, rx: 92 }, capClip);
    el("rect", { x: -150, y: -510, width: 300, height: 58, fill: GREEN, "clip-path": "url(#tm-cap)" }, head);
    el("circle", { cx: 0, cy: -516, r: 13, fill: "none", stroke: AMBER, "stroke-width": 6 }, head); // tag loop
    el("rect", { x: -138, y: -500, width: 276, height: 222, rx: 92, fill: "none", stroke: GREEN_D, "stroke-width": 5 }, head);
    const eyes = [-1, 1].map((sx) => { const g = el("g", {}, head);
      return { sx, g, ball: el("ellipse", { cx: sx * 50, cy: -392, rx: 27, ry: 33, fill: INK }, g), hi: el("circle", { cx: sx * 50 + 9, cy: -404, r: 8, fill: "#ffffff" }, g),
        hi2: el("circle", { cx: sx * 50 - 8, cy: -380, r: 3.5, fill: "#ffffff", opacity: 0.8 }, g),
        lower: el("ellipse", { cx: sx * 50, cy: -340, rx: 40, ry: 30, fill: PAPER }, g), upper: el("rect", { x: sx * 50 - 40, y: -440, width: 80, height: 10, fill: PAPER }, g) }; });
    const blush = [-1, 1].map((sx) => el("ellipse", { cx: sx * 86, cy: -338, rx: 22, ry: 12, fill: RED, opacity: 0.2 }, head));
    const brows = [-1, 1].map(() => el("line", { stroke: INK, "stroke-width": 9, "stroke-linecap": "round" }, head));
    const mouth = el("path", { fill: INK, stroke: INK, "stroke-width": 5, "stroke-linejoin": "round", "stroke-linecap": "round" }, head);
    const tongue = el("ellipse", { fill: RED, opacity: 0.9 }, head);
    return { svg, root, body, head, armL, armR, eyes, brows, mouth, tongue, blush, gLine, gRing, gDot, gBox };
  }

  // two-bone IK: elbow on the side that scores higher (outward + downward)
  function ik(S, H, l1, l2, out) {
    let dx = H[0] - S[0], dy = H[1] - S[1], d = Math.hypot(dx, dy); const max = l1 + l2 - 2; if (d > max) { dx *= max / d; dy *= max / d; d = max; } d = Math.max(d, Math.abs(l1 - l2) + 4);
    const a = Math.atan2(dy, dx), A = Math.acos(clamp((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1));
    const e1 = [S[0] + l1 * Math.cos(a + A), S[1] + l1 * Math.sin(a + A)], e2 = [S[0] + l1 * Math.cos(a - A), S[1] + l1 * Math.sin(a - A)];
    const sc = (e) => out * (e[0] - S[0]) + 0.6 * (e[1] - S[1]); const E = sc(e1) >= sc(e2) ? e1 : e2;
    return { E, H: [S[0] + dx, S[1] + dy] };
  }

  function create(host, D, timeOf, TOTAL, opt = {}) {
    if (opt.bg) BG = opt.bg;
    const at0 = D.at || { x: 124, y: 1652, scale: 0.5 }; let at = { ...at0 }, s = at.scale || 1; const P = build(host);
    const cues = (D.cues || []).map((c, i) => ({ ...c, i, t: timeOf(c.at) })).sort((a, b) => a.t - b.t || a.i - b.i);
    const fps = (D.mouth && D.mouth.fps) || 30, lv = (D.mouth && D.mouth.levels) || "";
    // lip-sync: mascot.mouth (digits 0-9 per frame) or, when absent, the voice envelope in timing.js
    const env = !lv && G.TTS_TIMING && G.TTS_TIMING.envelope, er = (env && env.rate) || 30;
    const mouthAt = lv ? (t) => { const f = t * fps, i = Math.floor(f), a = lv.charCodeAt(i) - 48, b = lv.charCodeAt(i + 1) - 48; const va = a >= 0 && a <= 9 ? a / 9 : 0, vb = b >= 0 && b <= 9 ? b / 9 : 0; return lerp(va, vb, f - i); }
      : env ? (t) => { const f = t * er, i = Math.floor(f); return lerp(env[i] || 0, env[i + 1] || 0, f - i); } : () => 0;
    // blink schedule (deterministic): every 2.4–4.4 s, sometimes a double blink
    const blinks = []; for (let tb = 0.9, i = 0; tb < TOTAL + 2; i++) { blinks.push(tb); if (hash(i, 7) < 0.22) blinks.push(tb + 0.3); tb += 2.4 + 2.0 * hash(i, 3); }
    const blinkAt = (t) => { let c = 0; for (const b of blinks) { const k = 1 - Math.abs(t - b) / 0.075; if (k > c) c = k; } return clamp(c); };
    const toWorld = (x, y) => [at.x + x * s, at.y + y * s], toLocal = (p) => [(p.x - at.x) / s, (p.y - at.y) / s];
    const SH = { R: [GEO.shoulderX, GEO.shoulderY], L: [-GEO.shoulderX, GEO.shoulderY] };

    const resolveTarget = (c, A) => { if (!c || c.pose !== "point") return null; const tg = c.target; if (tg && typeof tg === "object") return tg; return A[tg] || null; };
    // hand targets for one cue at time t (local coords, relative to the shoulder)
    function handsFor(c, t, A) {
      const p = POSES[(c && c.pose) || "idle"] || POSES.idle, out = { R: p.R ? p.R.slice() : null, L: p.L.slice(), aim: null };
      if (c && c.pose === "point") { const tg = resolveTarget(c, A);
        if (tg) { const T = toLocal(tg), S = SH.R; let dx = T[0] - S[0], dy = T[1] - S[1]; const d = Math.hypot(dx, dy) || 1; dx /= d; dy /= d;
          const R = (c.reach ?? 118); let hx = dx * R, hy = dy * R;
          if (hy < 0 && hx < 56) { hx = 56; hy = -Math.sqrt(Math.max(0, R * R - hx * hx)); } // keep the raised hand beside the head, not over the face
          out.R = [hx, hy]; out.aim = T; }
        else out.R = POSES.idle.R.slice(); }
      return out;
    }
    const exprOf = (c) => EXPRS[(c && c.expr) || "neutral"] || EXPRS.neutral;

    // place: { x, y, scale, alpha } from tx-kit (mascot modes corner / small / hidden / none, blended over time)
    function update(t, A, place) {
      if (place) { at = { x: place.x, y: place.y, scale: place.scale }; s = place.scale; P.svg.style.opacity = String(+place.alpha.toFixed(3)); P.svg.style.display = place.alpha <= 0.001 ? "none" : "block"; }
      let ci = -1; for (let i = 0; i < cues.length; i++) if (cues[i].t <= t) ci = i; const c = cues[ci], pc = cues[ci - 1];
      const bk = c ? ease((t - c.t) / (c.blend ?? 0.45)) : 1;
      const h1 = handsFor(c, t, A), h0 = pc ? handsFor(pc, t, A) : h1;
      const e1 = exprOf(c), e0 = pc ? exprOf(pc) : e1, ek = c ? ease((t - c.t) / 0.3) : 1;
      const E = {}; for (const k of ["smile", "squint", "lid", "blush"]) E[k] = lerp(e0[k], e1[k], ek); E.brow = e1.brow.map((v, i) => lerp(e0.brow[i], v, ek)); E.side = lerp(e0.side || 0, e1.side || 0, ek);
      const talk = mouthAt(t), br = Math.sin((2 * Math.PI * t) / 3.4);
      // body breathing (scaleY from the feet) + head follows the top of the torso
      const sy = 1 + 0.013 * br; set(P.root, { transform: `translate(${at.x} ${at.y}) scale(${s})` }); set(P.body, { transform: `scale(1 ${sy.toFixed(4)})` });
      const lift = 272 * (sy - 1);
      // head tilt toward the pointing target, a little nod while talking, a sway when happy
      const aim = h1.aim || h0.aim; let tilt = aim ? clamp((aim[0] - 0) / 90, -3, 3) * (h1.aim ? bk : 1 - bk) : 0;
      if (c && c.expr === "thinking") tilt += 6 * ek; if (c && c.expr === "happy") tilt += 2.5 * Math.sin(t * 4.2) * ek;
      tilt += c && c.tilt != null ? c.tilt : 0;
      const nod = -3 * talk;
      set(P.head, { transform: `translate(0 ${(-lift + nod).toFixed(2)}) rotate(${tilt.toFixed(2)} 0 ${GEO.neckY})` });
      // arms
      const hand = (side) => { const a = h0[side] || POSES.idle[side], b = h1[side] || POSES.idle[side]; let hx = lerp(a[0], b[0], bk), hy = lerp(a[1], b[1], bk);
        const pose = c && c.pose; const sway = Math.sin(t * 1.7 + (side === "R" ? 0 : 1.3));
        if (pose === "point" && side === "R") { hx += 2 * sway; hy += 2 * Math.cos(t * 2.1); }
        else if (pose === "cheer") { hy += 6 * Math.sin(t * 6 + (side === "R" ? 0 : 1)); }
        else { hx += 2.5 * sway; hy += 2 * br + (c && c.expr === "explaining" && side === "L" && pose !== "think" ? -16 * talk : 0); }
        return [hx, hy]; };
      for (const side of ["L", "R"]) { const S = [SH[side][0], SH[side][1] - lift], hp = hand(side), H = [S[0] + hp[0], S[1] + hp[1]], k = ik(S, H, GEO.upper, GEO.fore, side === "R" ? 1 : -1), a = side === "R" ? P.armR : P.armL;
        set(a.up, { x1: S[0], y1: S[1], x2: k.E[0], y2: k.E[1] }); set(a.fore, { x1: k.E[0], y1: k.E[1], x2: k.H[0], y2: k.H[1] }); set(a.hand, { cx: k.H[0], cy: k.H[1] });
        // finger: toward the target when pointing, else continues the forearm (short = closed hand)
        let fd = [k.H[0] - k.E[0], k.H[1] - k.E[1]], fl = 9; const pointing = side === "R" && (h1.aim || h0.aim);
        const T = side === "R" ? (h1.aim ? h1.aim : h0.aim) : null; const fk = side === "R" ? (h1.aim ? bk : 1 - bk) : 0;
        if (pointing && T) { const td = [T[0] - k.H[0], T[1] - k.H[1]]; const n1 = Math.hypot(...td) || 1, n0 = Math.hypot(...fd) || 1; fd = [lerp(fd[0] / n0, td[0] / n1, fk), lerp(fd[1] / n0, td[1] / n1, fk)]; fl = lerp(9, 30, fk); }
        const fn = Math.hypot(...fd) || 1; fd = [fd[0] / fn, fd[1] / fn];
        set(a.finger, { x1: k.H[0], y1: k.H[1], x2: k.H[0] + fd[0] * (14 + fl), y2: k.H[1] + fd[1] * (14 + fl) });
        set(a.thumb, { cx: k.H[0] - fd[1] * 13 * (side === "R" ? 1 : -1) + fd[0] * 2, cy: k.H[1] + fd[0] * 13 * (side === "R" ? 1 : -1) + fd[1] * 2 });
        a.tip = [k.H[0] + fd[0] * (14 + fl), k.H[1] + fd[1] * (14 + fl)]; }
      // eyes: gaze toward the target (or expression gaze), blink, squint (lower lid), upper lid
      const gz = aim ? (() => { const hx = 0, hy = GEO.headCy; const dx = aim[0] - hx, dy = aim[1] - hy, n = Math.hypot(dx, dy) || 1; return [dx / n, dy / n]; })() : e1.gaze || [0, 0.1];
      const blink = blinkAt(t), open = 1 - blink;
      P.eyes.forEach((ey) => { const cx = ey.sx * 50 + gz[0] * 7, cy = -392 + gz[1] * 6, ry = 33 * Math.max(0.08, open);
        set(ey.ball, { cx, cy, ry }); set(ey.hi, { cx: cx + 9, cy: cy - 12 * open, opacity: open > 0.4 ? 1 : 0 }); set(ey.hi2, { cx: cx - 8, cy: cy + 12 * open, opacity: open > 0.4 ? 0.8 : 0 });
        set(ey.lower, { cy: -392 + 33 + 30 - E.squint * 34 }); set(ey.upper, { y: -440, height: Math.max(0, 15 + E.lid * 40) }); });
      // brows
      P.brows.forEach((b, i) => { const sx = i ? 1 : -1, dy = E.brow[i ? 2 : 0], tl = (E.brow[i ? 3 : 1] * Math.PI) / 180, cx = sx * 50, cy = -444 + dy - 4 * talk * (c && c.expr === "explaining" ? 1 : 0);
        const hw = 22, ix = cx - sx * hw, ox = cx + sx * hw; set(b, { x1: ix, y1: cy - Math.sin(tl) * hw, x2: ox, y2: cy + Math.sin(tl) * hw }); });
      // mouth: closed curve or open shape from the voice envelope; width/roundness vary per syllable
      const o = clamp(talk * 1.05), syl = hash(Math.floor(t * fps / 3), 11), round = o > 0.3 ? syl * 0.5 : 0, sm = E.smile;
      const w = 50 + 18 * Math.max(0, sm) - 22 * round, mx = E.side, my = -322, cyc = sm * 7;
      if (o < 0.06) { set(P.mouth, { d: `M ${mx - w / 2} ${my - cyc} Q ${mx} ${my + sm * 16} ${mx + w / 2} ${my - cyc}`, fill: "none" }); set(P.tongue, { rx: 0, ry: 0 }); }
      else { const top = my - cyc - o * 4 + sm * 3, bot = my + o * 40 + sm * 12;
        set(P.mouth, { d: `M ${mx - w / 2} ${my - cyc} Q ${mx} ${top} ${mx + w / 2} ${my - cyc} Q ${mx} ${bot} ${mx - w / 2} ${my - cyc} Z`, fill: INK });
        set(P.tongue, { cx: mx, cy: my + o * 13 + sm * 4, rx: o > 0.35 ? w * 0.2 : 0, ry: o > 0.35 ? o * 6 : 0 }); }
      P.blush.forEach((b) => set(b, { opacity: 0.12 + 0.35 * E.blush }));
      // guide from the finger tip to the target (world coords)
      const showG = c && c.pose === "point" && h1.aim && c.guide !== false, gk = showG ? ease((t - c.t - 0.15) / 0.35) : 0;
      if (gk > 0) { const tip = toWorld(...P.armR.tip), tg = resolveTarget(c, A), pr = 1 - ((t - c.t) % 1.2) / 1.2; let ex = tg.x, ey = tg.y;
        if (tg.box) { const b = { x: tg.box.x - 5, y: tg.box.y - 5, w: tg.box.w + 10, h: tg.box.h + 10 }, dx = tg.x - tip[0], dy = tg.y - tip[1];
          // where the line from the finger tip to the box centre enters the box
          let k = 1; if (Math.abs(dx) > 1e-6) for (const bxe of [b.x, b.x + b.w]) { const kk = (bxe - tip[0]) / dx, yy = tip[1] + dy * kk; if (kk > 0 && kk < k && yy >= b.y && yy <= b.y + b.h) k = kk; }
          if (Math.abs(dy) > 1e-6) for (const bye of [b.y, b.y + b.h]) { const kk = (bye - tip[1]) / dy, xx = tip[0] + dx * kk; if (kk > 0 && kk < k && xx >= b.x && xx <= b.x + b.w) k = kk; }
          ex = tip[0] + dx * k; ey = tip[1] + dy * k;
          set(P.gBox, { x: b.x, y: b.y, width: b.w, height: b.h, opacity: gk * (0.65 + 0.35 * pr) }); set(P.gRing, { opacity: 0 }); }
        else { set(P.gRing, { cx: tg.x, cy: tg.y, r: 24 + 8 * pr, opacity: gk * (0.55 + 0.45 * pr) }); set(P.gBox, { opacity: 0 }); const dx = tg.x - tip[0], dy = tg.y - tip[1], n = Math.hypot(dx, dy) || 1; ex = tg.x - (dx / n) * 34; ey = tg.y - (dy / n) * 34; }
        const dx = ex - tip[0], dy = ey - tip[1], n = Math.hypot(dx, dy) || 1, s0 = Math.min(10, n);
        set(P.gLine, { x1: tip[0] + (dx / n) * s0, y1: tip[1] + (dy / n) * s0, x2: tip[0] + dx * lerp(s0 / n, 1, gk), y2: tip[1] + dy * lerp(s0 / n, 1, gk), opacity: D.guideLine === false ? 0 : 0.75 * gk }); set(P.gDot, { opacity: 0 }); }
      else { set(P.gLine, { opacity: 0 }); set(P.gRing, { opacity: 0 }); set(P.gDot, { opacity: 0 }); set(P.gBox, { opacity: 0 }); }
      return { cue: c, tip: toWorld(...P.armR.tip), target: c && c.pose === "point" ? resolveTarget(c, A) : null, mouth: o };
    }
    return { update, cues };
  }

  G.TXM = { create, EXPRS, POSES, TARGETS, GEO };
})(typeof window !== "undefined" ? window : globalThis);
// genhaha:9a081f76eea2
