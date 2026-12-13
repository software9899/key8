// hl-core.js — "hairline" template core (docs/52): themes · metaphor recipes · scene spec · compile + self-correcting checks.
// Pure geometry, no DOM: runs in the browser (window.HL, used by hl-kit.js) and in node (tools/hairline-sync.mjs loads it with vm).
// Extension point: HL.recipe("name", { about, use, dot, payoff, hop?, dotSize?, max?, params: { p: {enum|num|bool|list, def, about} }, build(N, P, B, D, rnd) })
//   build returns { els: [element], st: [[x, y] dot centre per station], seg?: [polyline the dot rolls along into station k], pay?: [x, y] }
//   element: { k: station (-1 = drawn in the intro), shape: line|path|rect|circle|text, pts | a, closed?, mode: draw|grow|drop|pop|fade,
//              soft?, fill?, dash?, sync? (draws with the dot's travel), gone? (station that erases it), iv? (intro order), op?, w?, morph?(s) }
(function () {
  const HL = (window.HL = window.HL || {});
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), lerp = (a, b, k) => a + (b - a) * k;
  const smooth = (u) => u * u * (3 - 2 * u);
  // deterministic noise; every recipe gets rnd(i) = noise(i + seed·97) so scene.seed re-rolls the small details
  const noise = (i) => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
  HL.noise = noise;

  // ---------------------------------------------------------------- themes
  const THEMES = {
    ink:    { bg: "#000000", fg: "#f4f4f4", soft: "#767676", acc: "#ffffff", use: "default; black, white hairlines (the original look) — quotes, motivation, essays" },
    white:  { bg: "#ffffff", fg: "#141414", soft: "#a6a6a6", acc: "#141414", use: "clean daytime/editorial; how-to lists, product thinking" },
    paper:  { bg: "#f2ece0", fg: "#2d2722", soft: "#a89e8f", acc: "#2d2722", use: "warm, bookish; history, habits, reflective essays" },
    night:  { bg: "#0b1222", fg: "#dce4f2", soft: "#55627d", acc: "#ffb547", use: "navy + ONE amber accent (dot, payoff, [bracketed] words); dreams, space, hope" },
    slate:  { bg: "#17191d", fg: "#ebe7df", soft: "#6a6d74", acc: "#7fd6c8", use: "graphite + mint accent; tech, data, calm science" },
    invert: { bg: "#000000", fg: "#f4f4f4", soft: "#767676", acc: "#ffffff", to: { bg: "#f6f6f2", fg: "#111111", soft: "#9a9a9a", acc: "#111111" }, use: "starts black, flips to white at the payoff; 'then everything changed' endings" },
  };
  HL.THEMES = THEMES;

  // ---------------------------------------------------------------- spec (the source of schema.json — tools/hairline-sync.mjs --schema writes it)
  const SPEC = {
    top: {
      theme: { type: "theme", def: "ink", about: "theme name, or { base, bg, fg, soft, acc } to override colours" },
      recipe: { type: "recipe", def: "stairs", about: "metaphor recipe name (or { name, ...params })", required: true },
      params: { type: "object", about: "recipe params (see recipes[].params)" },
      seed: { num: [0, 9999], def: 1, about: "re-rolls small details (jitter, wobble, star field, spark angles); same seed = same video" },
      line: { num: [1.2, 6], def: 2.6, about: "hairline stroke width px" },
      bg: { enum: ["plain", "dots", "grid"], def: "plain", about: "background texture (very faint)" },
      dot: { type: "object", keys: { size: { num: [12, 60], about: "dot radius px (recipe default)" }, hop: { num: [30, 260], about: "hop height px" }, idle: { enum: ["ripple", "breathe", "none"], def: "ripple", about: "what the dot does while a line is spoken" } } },
      text: { type: "object", keys: { pos: { enum: ["top", "bottom"], def: "top", about: "where the one line of text sits (graphics take the other part)" }, align: { enum: ["center", "left"], def: "center" }, size: { num: [40, 68], def: 54 } } },
      camera: { type: "object", keys: { drift: { enum: ["none", "in", "out", "up", "down"], def: "in" }, amt: { num: [0, 0.2], def: 0.04 }, follow: { num: [0, 0.6], def: 0, about: "how much the view follows the dot" } } },
      payoff: { type: "object", keys: { kind: { enum: ["orbit", "burst", "fade", "loop", "none"], about: "ending on the last beat (recipe default)" }, at: { type: "time", about: "default: when the dot lands on the last beat" }, radius: { num: [60, 220], def: 130 }, sparks: { num: [0, 48], def: 22 }, dim: { num: [0, 1], about: "how much the rest dims (orbit/burst 0.32)" } } },
      subtitles: { type: "bool", def: false, about: "karaoke subtitles as well (normally off: the beat line IS the text)" },
      beats: { type: "beats", required: true, about: "one beat per spoken line (captions.js key)" },
    },
    beat: {
      key: { type: "string", required: true, about: "captions.js line key (one SHOT per line)" },
      line: { type: "string", about: "on-screen text (default: the spoken text). \\n = line break, [word] = accent" },
      at: { type: "time", about: "when the dot LANDS (default \"@key\" = the line start). \"@key:word\", \"@key.end\", \"+0.3\" suffix" },
      dot: { enum: ["appear", "hop", "roll", "slide", "drop", "stay"], about: "how the dot gets to its station (recipe default; first beat = appear)" },
      step: { num: [0, 30], about: "station index (default: previous + 1, or the same for dot \"stay\")" },
      draw: { enum: ["next", "none", "all"], def: "next", about: "which station graphics appear on this beat" },
      textPos: { enum: ["top", "bottom", "center", "dot"], about: "override the text position for this beat" },
      label: { type: "string", about: "tiny soft label at the station (year, number, word) — max ~14 chars" },
      hop: { num: [20, 300], about: "hop height for this beat" },
      dur: { num: [0.2, 2.5], about: "travel time s" },
      cam: { type: "object", keys: { zoom: { num: [0.8, 1.35] }, follow: { num: [0, 0.6] }, dx: { num: [-300, 300] }, dy: { num: [-300, 300] } } },
    },
    limits: { beats: [2, 14], lineChars: 30, lines: 3, beatSeconds: [2.5, 6], textBox: 820, textBoxWide: 1360 },
  };
  HL.SPEC = SPEC;

  // ---------------------------------------------------------------- geometry helpers
  function catmull(P, per = 14) {
    if (P.length < 3) return P.slice();
    const out = [];
    for (let i = 0; i < P.length - 1; i++) {
      const p0 = P[Math.max(0, i - 1)], p1 = P[i], p2 = P[i + 1], p3 = P[Math.min(P.length - 1, i + 2)];
      for (let j = 0; j < per; j++) {
        const t = j / per, t2 = t * t, t3 = t2 * t, c = (a, b, cc, d) => 0.5 * (2 * b + (-a + cc) * t + (2 * a - 5 * b + 4 * cc - d) * t2 + (-a + 3 * b - 3 * cc + d) * t3);
        out.push([c(p0[0], p1[0], p2[0], p3[0]), c(p0[1], p1[1], p2[1], p3[1])]);
      }
    }
    out.push(P[P.length - 1]);
    return out;
  }
  const cum = (P) => { const c = [0]; for (let i = 1; i < P.length; i++) c.push(c[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1])); return c; };
  function pointAt(P, C, d) {
    d = clamp(d, 0, C[C.length - 1]);
    let i = 1; while (i < C.length - 1 && C[i] < d) i++;
    const seg = C[i] - C[i - 1] || 1, u = (d - C[i - 1]) / seg, a = P[i - 1], b = P[i];
    return { x: lerp(a[0], b[0], u), y: lerp(a[1], b[1], u), tx: (b[0] - a[0]) / seg, ty: (b[1] - a[1]) / seg };
  }
  function subPoly(P, C, d0, d1) {
    const a = pointAt(P, C, d0), b = pointAt(P, C, d1), out = [[a.x, a.y]];
    for (let i = 0; i < P.length; i++) if (C[i] > d0 + 0.01 && C[i] < d1 - 0.01) out.push(P[i]);
    out.push([b.x, b.y]); return out;
  }
  const lift = (q, D) => { let nx = q.ty, ny = -q.tx; if (ny > 0) { nx = -nx; ny = -ny; } return [q.x + nx * D, q.y + ny * D]; };
  const liftedSeg = (P, C, d0, d1, D, n = 28) => Array.from({ length: n + 1 }, (_, j) => lift(pointAt(P, C, lerp(d0, d1, j / n)), D));
  HL.geo = { catmull, cum, pointAt, subPoly, lift };
  const RISE = { linear: (u) => u, ease: (u) => 1 - (1 - u) * (1 - u), late: (u) => Math.pow(u, 1.7) };

  // ---------------------------------------------------------------- recipes (metaphor presets)
  const RECIPES = {};
  HL.RECIPES = RECIPES;
  HL.recipe = (name, def) => { RECIPES[name] = def; };

  HL.recipe("stairs", {
    about: "บันได — เสาเส้นบางสูงขึ้นทีละขั้น จุดกระโดดขึ้นทีละก้าว", use: "progress, small steps, compounding effort (the original POC)",
    dot: "hop", payoff: "orbit", max: 14,
    params: { style: { enum: ["columns", "outline"], def: "columns", about: "outlined columns | one staircase profile line" },
      rise: { enum: ["linear", "ease", "late"], def: "linear", about: "even | big gains early | gains late (compounding)" },
      width: { num: [40, 160], def: 116, about: "column width px" } },
    build(N, P, B, D) {
      const base = B.y1, top = B.y0 + 190, xL = B.x0 + 10, xR = B.x1 - 170, f = RISE[P.rise];
      const w = Math.min(B.wide ? P.width * 1.3 : P.width, ((xR - xL) / N) * 0.77), pitch = N > 1 ? (xR - xL - w) / (N - 1) : 0;
      const els = [{ k: -1, shape: "line", pts: [[B.x0 - 20, base], [B.x1 - 110, base]], soft: true, mode: "draw" }], st = [];
      let prevY = base;
      for (let k = 0; k < N; k++) {
        const cx = xL + w / 2 + k * pitch, y = base - 70 - (base - 70 - top) * (N > 1 ? f(k / (N - 1)) : 1);
        if (P.style === "outline") {
          const p = Math.max(pitch, w), pts = [[cx - p / 2, prevY], [cx - p / 2, y], [cx + p / 2, y]];
          if (k === N - 1) pts.push([cx + p / 2, base]);
          els.push({ k, shape: "path", pts, mode: "draw" });
        } else els.push({ k, shape: "rect", a: { x: cx - w / 2, y, w, h: base - y }, mode: "grow" });
        st.push([cx, y - D]); prevY = y;
      }
      return { els, st };
    },
  });

  HL.recipe("path", {
    about: "ทางขึ้นเขา — เส้นโค้งไต่ขึ้น จุดกลิ้งไปตามทาง", use: "a journey, learning curve, slow climb; 'the road is long but you're on it'",
    dot: "roll", payoff: "orbit", max: 12,
    params: { shape: { enum: ["hill", "wave", "switchback"], def: "hill", about: "smooth S-hill | rising with dips | zig-zag mountain trail" },
      ghost: { bool: true, def: true, about: "faint dashed road ahead" }, ticks: { bool: true, def: true, about: "small ticks at each station" } },
    build(N, P, B, D) {
      const X0 = B.x0 + 20, X1 = B.x1 - 170, Yb = B.y1 - (B.wide ? 100 : 30), Yt = B.y0 + (B.wide ? 120 : 190), map = ([u, v]) => [lerp(X0, X1, u), lerp(Yt, Yb, v)];
      let way;
      if (P.shape === "switchback") way = [[0.04, 1], [0.92, 0.8], [0.1, 0.56], [0.9, 0.31], [0.42, 0.02]];
      else if (P.shape === "wave") way = Array.from({ length: 11 }, (_, i) => { const u = i / 10; return [u, clamp(1 - u + 0.11 * Math.sin(u * Math.PI * 3.2) * (1 - u * 0.6), 0, 1)]; });
      else way = Array.from({ length: 9 }, (_, i) => { const u = i / 8; return [u, 1 - smooth(u)]; });
      const curve = catmull(way.map(map), 16), C = cum(curve), L = C[C.length - 1];
      const ds = Array.from({ length: N }, (_, k) => (N > 1 ? (L * k) / (N - 1) : L)), R = D + 1.5;
      const els = [], st = [], seg = [];
      if (P.ghost) els.push({ k: -1, shape: "path", pts: curve, soft: true, dash: "3 13", mode: "fade", op: 0.6 });
      for (let k = 0; k < N; k++) {
        const q = pointAt(curve, C, ds[k]);
        st.push(lift(q, R));
        if (P.ticks) { const n = lift(q, 1); const nx = n[0] - q.x, ny = n[1] - q.y; els.push({ k, shape: "line", pts: [[q.x - nx * 8, q.y - ny * 8], [q.x - nx * 30, q.y - ny * 30]], soft: true, mode: "pop" }); }
        if (k) { els.push({ k, shape: "path", pts: subPoly(curve, C, ds[k - 1], ds[k]), mode: "draw", sync: true }); seg[k] = liftedSeg(curve, C, ds[k - 1], ds[k], R); }
      }
      return { els, st, seg };
    },
  });

  HL.recipe("bridge", {
    about: "สะพานข้ามเหว — สร้างทีละช่วง จุดข้ามจากหน้าผาหนึ่งไปอีกฝั่ง", use: "crossing a gap: a hard transition, from problem to solution, from A to B",
    dot: "roll", payoff: "orbit", max: 12,
    params: { style: { enum: ["arch", "sag", "flat"], def: "arch", about: "stone arch | rope bridge sagging | flat deck on pillars" }, depth: { num: [0, 220], def: 110, about: "arch height / sag px" } },
    build(N, P, B, D) {
      const Q = B.wide ? 0.74 : 1, q = Q, ym = (B.y0 + B.y1) / 2 + (B.wide ? -40 : 90), cL = B.x0 + 150, cR = B.x1 - 240, amp = P.style === "flat" ? 0 : (P.style === "sag" ? -1 : 1) * P.depth;
      const deck = Array.from({ length: 41 }, (_, i) => { const u = i / 40; return [lerp(cL, cR, u), ym - amp * Math.sin(Math.PI * u)]; });
      const route = [[cL - 80, ym], ...deck, [cR + 80, ym]], C = cum(route), L = C[C.length - 1], dL = cum(deck), deckLen = dL[dL.length - 1];
      const ds = Array.from({ length: N }, (_, k) => (k === 0 ? 0 : k === N - 1 ? L : 80 + (deckLen * k) / (N - 1))), R = D + 1.5;
      const els = [
        { k: -1, shape: "path", pts: [[B.x0 - 40, ym], [cL, ym], [cL + 16, ym + 70 * q], [cL - 8, ym + 150 * q], [cL + 10, ym + 250 * q], [cL - 4, ym + 330 * q]], mode: "draw" },
        { k: -1, shape: "path", pts: [[B.x1 + 10, ym], [cR, ym], [cR - 14, ym + 80 * q], [cR + 8, ym + 170 * q], [cR - 10, ym + 270 * q], [cR + 4, ym + 330 * q]], mode: "draw", iv: 1 },
        { k: -1, shape: "line", pts: [[(cL + cR) / 2 - 70, ym + 310 * q], [(cL + cR) / 2 - 20, ym + 310 * q]], soft: true, mode: "fade", iv: 3 },
        { k: -1, shape: "line", pts: [[(cL + cR) / 2 + 5, ym + 334 * q], [(cL + cR) / 2 + 75, ym + 334 * q]], soft: true, mode: "fade", iv: 4 },
      ];
      const st = [], seg = [];
      for (let k = 0; k < N; k++) {
        st.push(lift(pointAt(route, C, ds[k]), R));
        if (!k) continue;
        const sp = subPoly(route, C, ds[k - 1], ds[k]);
        els.push({ k, shape: "path", pts: sp, mode: "draw", sync: true });
        const under = sp.filter((p) => p[0] >= cL - 1 && p[0] <= cR + 1).map((p) => [p[0], p[1] + 24]);
        if (under.length > 1) els.push({ k, shape: "path", pts: under, soft: true, mode: "draw", sync: true });
        seg[k] = liftedSeg(route, C, ds[k - 1], ds[k], R);
        if (k < N - 1) { const q = pointAt(route, C, ds[k]);
          if (P.style === "arch") els.push({ k, shape: "line", pts: [[q.x, q.y + 26], [q.x, ym + 50]], soft: true, mode: "draw" });
          if (P.style === "flat") els.push({ k, shape: "line", pts: [[q.x, q.y + 26], [q.x, ym + 220 * Q]], soft: true, mode: "draw" }); }
      }
      return { els, st, seg };
    },
  });

  HL.recipe("rings", {
    about: "วงปีต้นไม้ — เพิ่มวงทีละชั้น จุดขยับออกไปขอบนอก", use: "growth over time, years, patience, layers of experience",
    dot: "hop", payoff: "burst", hop: 70, max: 12,
    params: { wobble: { num: [0, 0.1], def: 0.025, about: "how hand-made the rings look" }, angle: { num: [-180, 180], def: -90, about: "where the dot sits (deg, -90 = top)" },
      turn: { num: [-90, 90], def: 0, about: "deg the dot moves round per beat (spiral walk)" }, grow: { enum: ["even", "fast-first", "slow-first"], def: "even" }, core: { num: [10, 120], def: 44 } },
    build(N, P, B, D, rnd) {
      const cx = (B.x0 + B.x1) / 2 - 20, cy = (B.y0 + B.y1) / 2 + 50, maxR = Math.min((B.x1 - B.x0) / 2 - 60, (B.y1 - B.y0) / 2 - 120);
      const f = P.grow === "fast-first" ? RISE.ease : P.grow === "slow-first" ? RISE.late : RISE.linear, ph = rnd(5) * 6.28;
      const els = [{ k: -1, shape: "circle", a: { cx, cy, r: 5 }, soft: true, fill: true, mode: "fade" }], st = [];
      for (let k = 0; k < N; k++) {
        const r = P.core + (maxR - P.core) * (N > 1 ? f(k / (N - 1)) : 1), a0 = ((P.angle + P.turn * k) * Math.PI) / 180;
        const rr = (th) => r * (1 + P.wobble * Math.sin(3 * th + k * 1.7 + ph) + P.wobble * 0.6 * Math.sin(5 * th + k * 0.9 + ph));
        const pts = Array.from({ length: 97 }, (_, i) => { const th = a0 + (i / 96) * Math.PI * 2; return [cx + rr(th) * Math.cos(th), cy + rr(th) * Math.sin(th)]; });
        els.push({ k, shape: "path", pts, mode: "draw" });
        st.push([cx + (rr(a0) + D + 3) * Math.cos(a0), cy + (rr(a0) + D + 3) * Math.sin(a0)]);
      }
      return { els, st };
    },
  });

  HL.recipe("bars", {
    about: "กราฟแท่ง — ตกลงก่อนแล้วฟื้นกลับ จุดกระโดดบนยอดแท่ง", use: "a dip then recovery, before/after numbers, a comeback, any small series (≤ 12 values)",
    dot: "hop", payoff: "orbit", max: 12,
    params: { values: { list: "number", about: "one value per station (default: falls then recovers)" }, labels: { list: "string", about: "tiny labels under bars (years…), ≤ 6 chars" },
      trend: { bool: true, def: true, about: "faint dashed line through the tops" }, width: { num: [30, 160], def: 96 } },
    build(N, P, B, D) {
      const hasLab = !!(P.labels && P.labels.length), base = B.y1 - (hasLab ? 60 : 0), top = B.y0 + 190, xL = B.x0 + 10, xR = B.x1 - 170;
      const def = (u) => (u < 0.4 ? 0.55 - 0.37 * (u / 0.4) : 0.18 + 0.82 * Math.pow((u - 0.4) / 0.6, 1.3));
      const vals = P.values && P.values.length >= N ? P.values.slice(0, N).map(Number) : Array.from({ length: N }, (_, k) => def(N > 1 ? k / (N - 1) : 1));
      const mx = Math.max(...vals), mn = Math.min(0, ...vals);
      const w = Math.min(B.wide ? P.width * 1.3 : P.width, ((xR - xL) / N) * 0.72), pitch = N > 1 ? (xR - xL - w) / (N - 1) : 0;
      const els = [{ k: -1, shape: "line", pts: [[B.x0 - 20, base], [B.x1 - 110, base]], soft: true, mode: "draw" }], st = [];
      for (let k = 0; k < N; k++) {
        const cx = xL + w / 2 + k * pitch, h = Math.max(0.04, (vals[k] - mn) / (mx - mn || 1)), y = base - 30 - (base - 30 - top) * h;
        els.push({ k, shape: "rect", a: { x: cx - w / 2, y, w, h: base - y }, mode: "grow" });
        if (P.trend && k) els.push({ k, shape: "line", pts: [st[k - 1].slice(0, 1).concat(st[k - 1][1] + D), [cx, y]], soft: true, dash: "2 11", mode: "fade" });
        if (hasLab && P.labels[k] != null) els.push({ k, shape: "text", a: { x: cx, y: base + 46, s: String(P.labels[k]), size: 30 }, soft: true, mode: "fade" });
        st.push([cx, y - D]);
      }
      return { els, st };
    },
  });

  HL.recipe("tally", {
    about: "ขีดนับ — ขีดเพิ่มทีละเส้น (หรือนับถอยหลังลบทีละเส้น)", use: "counting days/attempts/reasons, a countdown, lists ('5 things…'), streaks",
    dot: "hop", payoff: "burst", hop: 90, max: 15,
    params: { mode: { enum: ["up", "down"], def: "up", about: "add a mark per beat | start full and erase one per beat (countdown)" }, height: { num: [120, 340], def: 290 } },
    build(N, P, B, D, rnd) {
      const H = P.height, gap = 70, gw = 3 * gap + 52 + 80, groups = Math.ceil(N / 5), perRow = B.wide ? 4 : 2, rows = Math.ceil(groups / perRow), rowH = H + 110, cy = (B.y0 + B.y1) / 2 + 70;
      const marks = [];
      for (let i = 0; i < N; i++) {
        const g = Math.floor(i / 5), j = i % 5, row = Math.floor(g / perRow), gi = g % perRow, inRow = Math.min(perRow, groups - row * perRow);
        const X0 = (B.x0 + B.x1 - 80) / 2 - (inRow * gw - 80) / 2 + 26, gx = X0 + gi * gw, yb = cy + (row - (rows - 1) / 2) * rowH + H / 2, yt = yb - H;
        if (j < 4) { const x = gx + j * gap; marks.push([[x + (rnd(i * 3) - 0.5) * 10, yb + rnd(i * 5) * 8], [x + (rnd(i * 7) - 0.5) * 12, yt + rnd(i * 11) * 16]]); }
        else marks.push([[gx - 26, yb - 36], [gx + 3 * gap + 26, yt + 44]]);
      }
      const top = (m) => [m[1][0] + 2, m[1][1] - D - 6], els = [], st = [];
      if (P.mode === "down") {
        marks.forEach((m, i) => els.push({ k: -1, iv: i, shape: "line", pts: m, mode: "draw", gone: i ? N - i : undefined }));
        for (let k = 0; k < N; k++) st.push(top(marks[N - 1 - k]));
      } else marks.forEach((m, i) => { els.push({ k: i, shape: "line", pts: m, mode: "draw" }); st.push(top(m)); });
      return { els, st };
    },
  });

  HL.recipe("blocks", {
    about: "ต่อบล็อก — กล่องเส้นบางหล่นมาวางซ้อน จุดกระโดดขึ้นไปบนก้อนใหม่", use: "building something piece by piece: skills, savings, a team, a habit stack",
    dot: "hop", payoff: "orbit", max: 15,
    params: { layout: { enum: ["auto", "tower", "wall", "pyramid"], def: "auto", about: "auto = tower ≤ 5, pyramid for 3/6/10, else wall" }, size: { num: [50, 220], def: 150 }, jitter: { num: [0, 1], def: 0.5 } },
    build(N, P, B, D, rnd) {
      const base = B.wide ? B.y1 - 120 : B.y1, topLim = B.y0 + (B.wide ? 100 : 200), cx = (B.x0 + B.x1 - 170) / 2, usableW = B.x1 - B.x0 - 200;
      const lay = P.layout === "auto" ? (B.wide ? "wall" : N <= 5 ? "tower" : [6, 10].includes(N) ? "pyramid" : "wall") : P.layout, R = [];
      if (lay === "tower") { const s = Math.min(P.size, (base - topLim) / N); for (let k = 0; k < N; k++) R.push([cx - s / 2 + (k ? (rnd(k * 13) - 0.5) * s * 0.3 * P.jitter : 0), base - (k + 1) * s, s, s]); }
      else if (lay === "pyramid") {
        const b = Math.ceil((Math.sqrt(8 * N + 1) - 1) / 2), s = Math.min(P.size, usableW / b, (base - topLim) / b);
        for (let r = 0, k = 0; k < N; r++) for (let c = 0; c < b - r && k < N; c++, k++) R.push([cx - ((b - r) * s) / 2 + c * s, base - (r + 1) * s, s, s]);
      } else {
        const Cn = B.wide ? (N <= 6 ? N : N <= 12 ? Math.ceil(N / 2) : Math.ceil(N / 3)) : N <= 6 ? 2 : N <= 12 ? 3 : 4, rows = Math.ceil(N / Cn), bw = Math.min(P.size, usableW / (Cn + 0.5)), bh = Math.min(bw * 0.62, (base - topLim) / rows), X0 = cx - (Cn * bw + bw * 0.5) / 2;
        for (let k = 0; k < N; k++) { const r = Math.floor(k / Cn), c = k % Cn; R.push([X0 + c * bw + (r % 2) * bw * 0.5 + (rnd(k * 7) - 0.5) * 8 * P.jitter, base - (r + 1) * bh, bw, bh]); }
      }
      const els = [{ k: -1, shape: "line", pts: [[B.x0 - 20, base], [B.x1 - 110, base]], soft: true, mode: "draw" }], st = [];
      R.forEach(([x, y, w, h], k) => { els.push({ k, shape: "rect", a: { x: x + 3, y: y + 3, w: w - 6, h: h - 6 }, mode: "drop" }); st.push([x + w / 2, y + 3 - D]); });
      return { els, st };
    },
  });

  HL.recipe("constellation", {
    about: "กลุ่มดาว — ลากเส้นเชื่อมดาวทีละดวง จนเห็นรูปทั้งหมด", use: "connecting the dots, ideas that add up, a list that forms a picture; best with theme night",
    dot: "slide", payoff: "burst", dotSize: 22, max: 12,
    params: { shape: { enum: ["zigzag", "arc", "dipper", "spiral", "scatter"], def: "zigzag", about: "dipper = Big Dipper (7 stars)" }, points: { list: "points", about: "your own stars [[u,v],…] 0–1 inside the graphics box" }, stars: { num: [0, 80], def: 36, about: "faint background stars" } },
    build(N, P, B, D, rnd) {
      const X0 = B.x0 + 40, X1 = B.x1 - 170, Y0 = B.y0 + (B.wide ? 100 : 170), Y1 = B.y1 - 40, map = ([u, v]) => [lerp(X0, X1, u), lerp(Y0, Y1, v)];
      const dip = [[0.02, 0.38], [0.24, 0.3], [0.42, 0.4], [0.58, 0.52], [0.6, 0.82], [0.95, 0.88], [0.98, 0.56]];
      let U;
      if (P.points && P.points.length >= N) U = P.points.slice(0, N);
      else if (P.shape === "dipper" && N <= 7) U = dip.slice(0, N);
      else U = Array.from({ length: N }, (_, k) => {
        const u = N > 1 ? k / (N - 1) : 1;
        if (P.shape === "arc") return [0.5 - 0.48 * Math.cos(Math.PI * u), 0.92 - 0.8 * Math.sin(Math.PI * u * 0.92)];
        if (P.shape === "spiral") { const r = 0.12 + 0.38 * u, a = k * 1.15 + rnd(2) * 3; return [0.5 + r * Math.cos(a), 0.5 + r * Math.sin(a) * 0.9]; }
        if (P.shape === "scatter") return [clamp(u + (rnd(k * 17) - 0.5) * 0.18, 0, 1), 0.15 + rnd(k * 29) * 0.75];
        return [u, 0.85 - 0.6 * u + (k % 2 ? -0.16 : 0.16)];
      });
      const st = U.map(map), els = [];
      for (let i = 0; i < P.stars; i++) els.push({ k: -1, shape: "circle", a: { cx: lerp(B.x0 - 60, B.x1 + 60, rnd(i * 31 + 1)), cy: lerp(B.y0 - 20, B.y1 + 20, rnd(i * 37 + 2)), r: 1.4 + rnd(i * 41) * 2.2 }, soft: true, fill: true, mode: "fade", op: 0.35 + rnd(i * 43) * 0.5 });
      st.forEach(([x, y], k) => {
        els.push({ k: -1, shape: "circle", a: { cx: x, cy: y, r: 7 }, soft: true, fill: true, mode: "fade", iv: 2 });
        els.push({ k, shape: "circle", a: { cx: x, cy: y, r: D + 12 }, soft: true, mode: "pop" });
        if (k) { const [px, py] = st[k - 1], L = Math.hypot(x - px, y - py) || 1, ux = (x - px) / L, uy = (y - py) / L, g = D + 16;
          els.push({ k, shape: "line", pts: [[px + ux * g, py + uy * g], [x - ux * g, y - uy * g]], mode: "draw", sync: true }); }
      });
      return { els, st };
    },
  });

  HL.recipe("ladder", {
    about: "บันไดลิง — ขั้นใหม่ถูกวาดทีละขั้น จุดปีนขึ้นทีละขั้น", use: "climbing: a career, levels of skill, a ranked list from bottom to top",
    dot: "hop", payoff: "orbit", hop: 80, max: 14,
    params: { width: { num: [120, 360], def: 230 }, lean: { num: [-14, 14], def: 0, about: "tilt deg" }, rails: { enum: ["full", "grow"], def: "full", about: "whole ladder visible | rails grow with each rung" } },
    build(N, P, B, D) {
      const bot = B.y1, topY = B.y0 + (B.wide ? 60 : 150), cx = (B.x0 + B.x1) / 2 - 70, hw = P.width / 2, tn = Math.tan((P.lean * Math.PI) / 180), X = (x, y) => x + (bot - y) * tn;
      const pitch = (bot - 90 - (topY + 110)) / Math.max(1, N - 1), ys = Array.from({ length: N }, (_, k) => bot - 90 - k * pitch);
      const els = [{ k: -1, shape: "line", pts: [[B.x0 - 20, bot], [B.x1 - 110, bot]], soft: true, mode: "draw" }], st = [];
      const rail = (x, y0, y1) => [[X(x, y0), y0], [X(x, y1), y1]];
      if (P.rails === "full") { els.push({ k: -1, shape: "line", pts: rail(cx - hw, bot, topY), mode: "draw", iv: 1 }, { k: -1, shape: "line", pts: rail(cx + hw, bot, topY), mode: "draw", iv: 2 }); }
      ys.forEach((y, k) => {
        if (P.rails === "grow") { const y0 = k ? ys[k - 1] - 40 : bot, y1 = k === N - 1 ? topY : y - 40; els.push({ k, shape: "line", pts: rail(cx - hw, y0, y1), mode: "draw" }, { k, shape: "line", pts: rail(cx + hw, y0, y1), mode: "draw" }); }
        els.push({ k, shape: "line", pts: [[X(cx - hw, y), y], [X(cx + hw, y), y]], mode: "draw" });
        st.push([X(cx, y), y - D - 2]);
      });
      return { els, st };
    },
  });

  HL.recipe("door", {
    about: "ประตู — จุดเดินเข้าหาประตูที่ค่อยๆ เปิด แสงลอดออกมา", use: "a threshold: a decision, a new chapter, an opportunity, 'one day you walk through'",
    dot: "slide", payoff: "burst", max: 12,
    params: { side: { enum: ["right", "center"], def: "right" }, light: { bool: true, def: true, about: "light lines inside the doorway + spill on the floor" } },
    build(N, P, B, D) {
      const fy = B.y1 - (B.wide ? 140 : 40), dw = 240, dh = 480, dx = P.side === "center" ? (B.x0 + B.x1) / 2 - dw / 2 - 20 : B.x0 + (B.x1 - B.x0) * 0.56, M = Math.max(1, N - 1);
      const open = (s) => clamp(s / M, 0, 1), fe = (s) => dx + 7 + (dw - 14) * Math.cos(open(s) * 1.35);
      const els = [
        { k: -1, shape: "line", pts: [[B.x0 - 20, fy], [B.x1 - 40, fy]], mode: "draw" },
        { k: -1, shape: "path", pts: [[dx, fy], [dx, fy - dh], [dx + dw, fy - dh], [dx + dw, fy]], mode: "draw", iv: 1 },
        { k: -1, shape: "path", closed: true, mode: "draw", iv: 2, morph: (s) => { const e = fe(s), sq = 26 * Math.sin(open(s) * 1.35); return { pts: [[dx + 7, fy - 2], [dx + 7, fy - dh + 7], [e, fy - dh + 7 + sq], [e, fy - 2 - sq * 0.4]] }; } },
        { k: -1, shape: "circle", a: { cx: dx + dw - 30, cy: fy - dh / 2, r: 7 }, mode: "fade", iv: 3, morph: (s) => ({ a: { cx: fe(s) - 23 * Math.cos(open(s) * 1.35), cy: fy - dh / 2 + 6 * open(s), r: 7 }, op: 1 - open(s) * 0.6 }) },
      ];
      if (P.light) {
        for (let i = 0; i < 6; i++) { const x = dx + 40 + i * ((dw - 70) / 5); els.push({ k: -1, shape: "line", pts: [[x, fy - dh + 40], [x, fy - 40]], soft: true, mode: "fade", morph: (s) => ({ op: clamp((x - fe(s) - 8) / 30, 0, 1) * open(s) }) }); }
        els.push({ k: -1, shape: "path", closed: true, soft: true, mode: "fade", morph: (s) => { const o = open(s), e = fe(s); return { pts: [[e, fy + 8], [dx + dw, fy + 8], [dx + dw + 90 * o, fy + 38], [e - 40 * o, fy + 38]], op: o }; } });
      }
      const st = [];
      for (let k = 0; k < N; k++) { const x = lerp(B.x0 + 50, dx + dw / 2, N > 1 ? k / (N - 1) : 1); st.push([x, fy - D - 1.5]); if (k < N - 1) els.push({ k, shape: "line", pts: [[x, fy + 14], [x, fy + 30]], soft: true, mode: "pop" }); }
      return { els, st };
    },
  });

  // ---------------------------------------------------------------- frames
  // HL.frame() = the drawing frame: 1080x1920 portrait (default) or 1920x1080 landscape, read from #root data-width / data-height (or HL.frame(w, h)).
  // Portrait: graphics box + text lines stay inside x 100-960, y 260-1500 (phone safe area, docs/47). Landscape: no phone UI, text and drawing inside x 160-1760, y 80-1000;
  // the wide frame is RE-FLOWED (the graphics box is 1600 wide, so stations spread left to right), not scaled.
  const mkFrame = (w, h) => (w > h
    ? { W: w, H: h, wide: true, safe: { x0: 160, x1: 1760, y1: 1000 }, tb: { top: { top: 90, h: 220 }, bottom: { top: 790, h: 220 }, center: { top: 500, h: 220 } },
        textW: 1360, textLeft: 280, textSize: 60, dotText: { w: 760, h: 200, xMin: 160, xMax: 1760, yMin: 70, yMax: 880 }, fade: { dot: [960, 390], under: [860, 1060, 770] }, label: 40, labelMax: 300,
        box: { top: { x0: 160, x1: 1760, y0: 330, y1: 1000 }, bottom: { x0: 160, x1: 1760, y0: 80, y1: 760 } }, subTop: 860, errTop: 60 }
    : { W: w, H: h, wide: false, safe: { x0: 100, x1: 960, y1: 1500 }, tb: { top: { top: 290, h: 270 }, bottom: { top: 1215, h: 270 }, center: { top: 1050, h: 240 } },
        textW: 820, textLeft: 130, textSize: 54, dotText: { w: 600, h: 200, xMin: 130, xMax: 950, yMin: 270, yMax: 1300 }, fade: { dot: [540, 930], under: [440, 640, 1312] }, label: 30, labelMax: 230,
        box: { top: { x0: 130, x1: 950, y0: 640, y1: 1460 }, bottom: { x0: 130, x1: 950, y0: 330, y1: 1150 } }, subTop: 1360, errTop: 260 });
  HL.frame = (w, h) => {
    if (w && h) HL._f = mkFrame(+w, +h);
    if (!HL._f) { const r = typeof document !== "undefined" && document.getElementById && document.getElementById("root"); HL._f = mkFrame(r && +r.dataset.width ? +r.dataset.width : 1080, r && +r.dataset.height ? +r.dataset.height : 1920); }
    return HL._f;
  };
  // box.wide / box.W / box.H tell a recipe which frame it is laid out for
  HL.boxFor = (pos) => { const F = HL.frame(); return Object.assign({ wide: F.wide, W: F.W, H: F.H }, F.box[pos === "bottom" ? "bottom" : "top"]); };

  // ---------------------------------------------------------------- text width (Kanit, rough): Thai marks above/below have no width
  HL.estW = (s, size) => { let w = 0; for (const ch of String(s)) { const c = ch.codePointAt(0); if (c === 0x0e31 || (c >= 0x0e34 && c <= 0x0e3a) || (c >= 0x0e47 && c <= 0x0e4e)) continue; w += ch === " " ? 0.28 : c >= 0x0e00 && c <= 0x0e7f ? 0.58 : /[0-9]/.test(ch) ? 0.56 : /[A-Z]/.test(ch) ? 0.64 : 0.5; } return w * size; };
  HL.plain = (s) => String(s).replace(/[\[\]]/g, "");

  // ---------------------------------------------------------------- self-correcting messages
  function lev(a, b) { const m = a.length, n = b.length, d = Array.from({ length: m + 1 }, (_, i) => [i, ...Array(n).fill(0)]); for (let j = 1; j <= n; j++) d[0][j] = j; for (let i = 1; i <= m; i++) for (let j = 1; j <= n; j++) d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); return d[m][n]; }
  const nearest = (v, list) => { let best = null, bd = 1e9; const a = String(v).toLowerCase();
    for (const x of list) { const b = String(x).toLowerCase(); let pre = 0; while (pre < a.length && a[pre] === b[pre]) pre++; const dd = lev(a, b) - pre * 0.6 + (b.startsWith(a) || a.startsWith(b) ? -1 : 0); if (dd < bd) { bd = dd; best = x; } } return best; };
  HL.nearest = nearest;
  const q = (v) => JSON.stringify(v);
  function checkField(path, v, spec, E, W) {
    if (v === undefined || v === null) return;
    if (spec.enum) { if (!spec.enum.includes(v)) { const n = nearest(v, spec.enum); E.push(`${path}: ${q(v)} is not allowed. Valid: ${spec.enum.join(", ")}. Nearest: ${q(n)}. Fix: set ${path} to ${q(n)}.`); } return; }
    if (spec.num) { if (typeof v !== "number" || !isFinite(v)) E.push(`${path}: must be a number in ${spec.num[0]}–${spec.num[1]}, got ${q(v)}. Fix: set ${path} to ${spec.def ?? spec.num[0]}.`);
      else if (v < spec.num[0] || v > spec.num[1]) E.push(`${path}: ${v} is out of range ${spec.num[0]}–${spec.num[1]}. Fix: set ${path} to ${clamp(v, spec.num[0], spec.num[1])}.`); return; }
    if (spec.bool || spec.type === "bool") { if (typeof v !== "boolean") E.push(`${path}: must be true or false, got ${q(v)}. Fix: ${path}: ${!!v}.`); return; }
    if (spec.list) { if (!Array.isArray(v)) E.push(`${path}: must be an array (${spec.list}), got ${q(v)}. Fix: ${path}: [${spec.list === "points" ? "[0.1, 0.8], [0.5, 0.4]" : spec.list === "string" ? "\"…\"" : "3, 5, 8"}].`);
      else if (spec.list === "points" && v.some((p) => !Array.isArray(p) || p.length !== 2 || p.some((x) => typeof x !== "number" || x < 0 || x > 1))) E.push(`${path}: every point must be [u, v] with numbers 0–1. Fix: e.g. [[0.1, 0.8], [0.5, 0.3]].`);
      return; }
    if (spec.type === "string" && typeof v !== "string") E.push(`${path}: must be a string, got ${q(v)}. Fix: ${path}: "${String(v)}".`);
    if (spec.type === "time" && typeof v !== "number" && !/^(@[\w-]+(\.end|:[^+]+)?|end|start)?([+-]\d*\.?\d+)?$/.test(String(v))) E.push(`${path}: bad time ${q(v)}. Valid: seconds from the beat start (0.4), "@key", "@key:word", "@key.end", optional "+0.3". Fix: ${path}: "@${"key"}".`);
    if (spec.keys) { if (typeof v !== "object" || Array.isArray(v)) { E.push(`${path}: must be an object with keys ${Object.keys(spec.keys).join(", ")}.`); return; }
      for (const [k, x] of Object.entries(v)) { if (!spec.keys[k]) { const n = nearest(k, Object.keys(spec.keys)); W.push(`${path}.${k}: unknown key (ignored). Valid: ${Object.keys(spec.keys).join(", ")}. Did you mean ${q(n)}?`); } else checkField(`${path}.${k}`, x, spec.keys[k], E, W); } }
  }

  // ---------------------------------------------------------------- compile: scene → { errors, warnings, theme, recipe, P, box, lay, beats, ... }
  // opts.caps = [{key, text, start, end}] (optional) — enables key / text checks
  HL.compile = function (S, opts = {}) {
    const E = [], W = [];
    if (!S || typeof S !== "object") return { errors: ["scene: HL_SCENE is missing. Fix: scene.js must be  window.HL_SCENE = { recipe: \"stairs\", beats: [{ key: \"b1\" }, …] };"], warnings: [] };
    for (const k of Object.keys(S)) if (!SPEC.top[k]) { const n = nearest(k, Object.keys(SPEC.top)); W.push(`${k}: unknown top-level key (ignored). Did you mean ${q(n)}? Valid: ${Object.keys(SPEC.top).join(", ")}.`); }
    // theme
    let th = null, tname = typeof S.theme === "object" && S.theme ? S.theme.base || "ink" : S.theme || "ink";
    if (!THEMES[tname]) { const n = nearest(tname, Object.keys(THEMES)); E.push(`theme: ${q(tname)} is not a theme. Valid: ${Object.keys(THEMES).join(", ")}. Nearest: ${q(n)}. Fix: theme: ${q(n)}.`); tname = n; }
    th = Object.assign({}, THEMES[tname], typeof S.theme === "object" ? S.theme : {}); th.name = tname;
    for (const c of ["bg", "fg", "soft", "acc"]) if (!/^#[0-9a-fA-F]{6}$/.test(th[c])) E.push(`theme.${c}: ${q(th[c])} must be a #rrggbb colour. Fix: theme.${c}: "${THEMES[tname][c]}".`);
    // recipe
    const ro = typeof S.recipe === "object" && S.recipe ? S.recipe : { name: S.recipe };
    let rname = ro.name || "stairs";
    if (!RECIPES[rname]) { const n = nearest(rname, Object.keys(RECIPES)); E.push(`recipe: ${q(rname)} is not a recipe. Valid: ${Object.keys(RECIPES).join(", ")}. Nearest: ${q(n)}. Fix: recipe: ${q(n)}.`); rname = n; }
    const R = RECIPES[rname], rawP = Object.assign({}, S.params || {}, ro); delete rawP.name;
    const P = {};
    for (const [k, sp] of Object.entries(R.params)) P[k] = rawP[k] !== undefined ? rawP[k] : sp.def;
    for (const [k, v] of Object.entries(rawP)) { if (!R.params[k]) { const n = nearest(k, Object.keys(R.params)); W.push(`params.${k}: recipe "${rname}" has no param ${q(k)} (ignored). Its params: ${Object.keys(R.params).join(", ")}. Did you mean ${q(n)}?`); } else checkField(`params.${k}`, v, R.params[k], E, W); }
    for (const k of ["seed", "line", "bg", "dot", "text", "camera", "payoff"]) checkField(k, S[k], SPEC.top[k], E, W);
    if (S.subtitles !== undefined) checkField("subtitles", S.subtitles, SPEC.top.subtitles, E, W);
    const F = HL.frame(), text = Object.assign({ pos: "top", align: "center", size: F.textSize }, S.text || {});
    const dotC = Object.assign({ idle: "ripple" }, S.dot || {}), D = dotC.size || R.dotSize || 31;
    const cam = Object.assign({ drift: "in", amt: 0.04, follow: 0 }, S.camera || {});
    const pay = Object.assign({ kind: R.payoff, radius: 130, sparks: 22 }, S.payoff || {});
    if (pay.dim == null) pay.dim = pay.kind === "orbit" || pay.kind === "burst" ? 0.32 : pay.kind === "fade" ? 0 : 1;
    const seed = Number(S.seed ?? 1) || 0, rnd = (i) => noise(i + seed * 97.13);
    // beats
    const beats = [];
    if (!Array.isArray(S.beats) || !S.beats.length) E.push(`beats: missing. Fix: beats: [{ key: "b1" }, { key: "b2" }, …] — one per captions.js line.`);
    else {
      const [bmin, bmax] = SPEC.limits.beats;
      if (S.beats.length < bmin || S.beats.length > bmax) E.push(`beats: ${S.beats.length} beats; allowed ${bmin}–${bmax}. Fix: merge or split lines so there are ${bmin}–${bmax}.`);
      const keys = opts.caps ? opts.caps.map((c) => c.key) : null;
      let cur = -1;
      S.beats.forEach((b, i) => {
        const p = `beats[${i}]`;
        if (!b || typeof b !== "object") { E.push(`${p}: must be an object like { key: "b${i + 1}" }.`); return; }
        for (const k of Object.keys(b)) if (!SPEC.beat[k]) { const n = nearest(k, Object.keys(SPEC.beat)); W.push(`${p}.${k}: unknown beat key (ignored). Did you mean ${q(n)}? Valid: ${Object.keys(SPEC.beat).join(", ")}.`); }
        for (const [k, sp] of Object.entries(SPEC.beat)) checkField(`${p}.${k}`, b[k], sp, E, W);
        if (typeof b.key !== "string" || !b.key) E.push(`${p}.key: missing. Fix: ${p}.key: "b${i + 1}" (the key of its line in captions.js).`);
        else if (keys && !keys.includes(b.key)) { const n = keys[i] && !S.beats.some((x) => x && x.key === keys[i]) ? keys[i] : nearest(b.key, keys); E.push(`${p}.key: ${q(b.key)} is not a key in captions.js. Keys there: ${keys.join(", ")}. Nearest: ${q(n)}. Fix: ${p}.key: ${q(n)}.`); }
        const cap = keys && opts.caps.find((c) => c.key === b.key);
        const kind = b.dot || (i === 0 ? "appear" : R.dot);
        const step = typeof b.step === "number" ? Math.round(b.step) : kind === "stay" ? Math.max(0, cur) : cur + 1;
        cur = step;
        const line = b.line != null ? String(b.line) : cap ? cap.text : "";
        beats.push(Object.assign({}, b, { i, kind, step, line }));
        // text fit: one quiet line — max 3 lines of ≤ 820 px (1360 px in the 16:9 frame)
        if (line) {
          const size = text.size, parts = line.split("\n"), maxW = HL.frame().wide ? SPEC.limits.textBoxWide : SPEC.limits.textBox;
          const nLines = parts.reduce((n, s) => n + Math.max(1, Math.ceil(HL.estW(HL.plain(s), size) / maxW)), 0);
          parts.forEach((s, j) => { if (line.includes("\n") && HL.estW(HL.plain(s), size) > maxW) W.push(`${p}.line: line ${j + 1} "${s}" is ~${Math.round(HL.estW(HL.plain(s), size))} px wide (box ${maxW}). It will wrap. Fix: move a \\n earlier or shorten it.`); });
          if (nLines > SPEC.limits.lines) E.push(`${p}.line: "${line.replace(/\n/g, "\\n")}" needs ~${nLines} lines at ${size}px (max ${SPEC.limits.lines}). Fix: shorten to ≤ ${SPEC.limits.lineChars * 2} characters, or give a shorter beats[${i}].line than the spoken text.`);
        } else W.push(`${p}.line: no text (and no captions.js line to borrow). Fix: add ${p}.line or run with the project so captions.js is read.`);
        if (b.label && HL.estW(b.label, F.label) > F.labelMax) W.push(`${p}.label: "${b.label}" is long for a station label. Fix: ≤ 12 characters.`);
      });
    }
    const N = beats.length ? Math.max(...beats.map((b) => b.step)) + 1 : 2;
    if (R.max && N > R.max) E.push(`beats: recipe "${rname}" takes at most ${R.max} stations, this scene has ${N}. Fix: use dot:"stay" on some beats (no new station) or another recipe.`);
    if (pay.kind === "loop" && beats.length && beats[0].step !== 0) W.push(`payoff.kind "loop": the first beat should be on station 0.`);
    const box = HL.boxFor(text.pos === "bottom" ? "bottom" : "top");
    if (F.wide && S.subtitles && text.pos === "bottom") W.push(`subtitles: in 16:9 the karaoke subtitles sit at y ${F.subTop}, on top of text.pos "bottom". Fix: text: { pos: "top" } or drop subtitles (the beat line is already the text).`);
    if (E.length) return { errors: E, warnings: W };
    // layout
    let lay;
    try { lay = R.build(N, P, box, D, rnd); } catch (e) { return { errors: [`recipe "${rname}" failed to lay out: ${e.message}`], warnings: W }; }
    // bounds: graphics must stay inside the frame safe zone; the payoff gets room or shrinks
    const bb = HL.bbox(lay, N);
    const SAFE = F.safe;
    if (bb.x0 < SAFE.x0 - 70 || bb.x1 > SAFE.x1 + 10 || bb.y1 > SAFE.y1 || bb.y0 < box.y0 - 120)
      W.push(`layout: graphics reach x ${Math.round(bb.x0)}–${Math.round(bb.x1)}, y ${Math.round(bb.y0)}–${Math.round(bb.y1)} (safe x ${SAFE.x0}–${SAFE.x1}, y ≤ ${SAFE.y1}). Fix: fewer stations or a smaller params.width/size/height.`);
    const focus = lay.pay || lay.st[N - 1], yTop = text.pos === "bottom" ? (F.wide ? 70 : 270) : box.y0 - 60, yBot = text.pos === "bottom" ? box.y1 + 40 : SAFE.y1 - 10;
    const room = Math.min(focus[0] - SAFE.x0, SAFE.x1 - focus[0], focus[1] - yTop, yBot - focus[1]);
    pay.fit = Math.max(40, Math.min(pay.radius, room / 1.32));
    if (["orbit", "burst"].includes(pay.kind) && pay.fit < pay.radius * 0.7) W.push(`payoff: only ${Math.round(pay.fit)} px of room around the last station (wanted ${pay.radius}); it is shrunk to stay in the safe area. Fix: payoff.radius ${Math.round(pay.fit)} or payoff.kind "fade".`);
    return { errors: [], warnings: W, theme: th, recipe: rname, R, P, D, box, lay, beats, N, text, dotC, cam, pay, seed, rnd, line: S.line || 2.6, bg: S.bg || "plain", subtitles: !!S.subtitles };
  };

  HL.bbox = function (lay, N) {
    const b = { x0: 1e9, y0: 1e9, x1: -1e9, y1: -1e9 }, add = (x, y, r = 0) => { b.x0 = Math.min(b.x0, x - r); b.x1 = Math.max(b.x1, x + r); b.y0 = Math.min(b.y0, y - r); b.y1 = Math.max(b.y1, y + r); };
    const shapeAdd = (el, g) => { if (g.pts) g.pts.forEach((p) => add(p[0], p[1])); const a = g.a; if (a) { if (el.shape === "rect") { add(a.x, a.y); add(a.x + a.w, a.y + a.h); } else if (el.shape === "circle") add(a.cx, a.cy, a.r); else if (el.shape === "text") add(a.x, a.y); } };
    for (const el of lay.els) { if (el.shape === "circle" && el.k === -1 && el.fill && (el.a.r || 0) < 5) continue; shapeAdd(el, el); if (el.morph) for (const s of [0, N - 1]) shapeAdd(el, Object.assign({}, el, el.morph(s))); }
    lay.st.forEach((p) => add(p[0], p[1], 31));
    return b;
  };

  // time spec → seconds.  lk = { at(key), atW(key, word), end(key) }; beat start t0 for plain numbers
  HL.time = function (v, t0, lk, total) {
    if (typeof v === "number") return t0 + v;
    let s = String(v), off = 0; const m = s.match(/([+-]\d*\.?\d+)$/);
    if (m && s.length > m[1].length) { off = parseFloat(m[1]); s = s.slice(0, -m[1].length); } else if (m) return t0 + parseFloat(m[1]);
    if (s === "end") return total + off; if (s === "start") return t0 + off;
    if (s[0] === "@") { s = s.slice(1); if (s.endsWith(".end")) return lk.end(s.slice(0, -4)) + off; const i = s.indexOf(":"); return (i > 0 ? lk.atW(s.slice(0, i), s.slice(i + 1)) : lk.at(s)) + off; }
    throw new Error(`bad time "${v}"`);
  };

  // machine-readable catalog (tools/hairline-sync.mjs --catalog / --schema)
  HL.catalog = () => ({
    themes: Object.fromEntries(Object.entries(THEMES).map(([k, t]) => [k, { use: t.use, bg: t.bg, fg: t.fg, soft: t.soft, acc: t.acc, ...(t.to ? { flipsTo: t.to } : {}) }])),
    recipes: Object.fromEntries(Object.entries(RECIPES).map(([k, r]) => [k, { use: r.use, about_th: r.about, dot: r.dot, payoff: r.payoff, maxStations: r.max || 14, params: r.params }])),
    payoffs: { orbit: "dashed orbit + tilted ring + sparks around the last station; the rest dims", burst: "pulse rings + short rays that settle and turn slowly", fade: "everything but the dot fades; the dot and the last line move to the centre; a hairline draws under it", loop: "the dot rewinds to the start and the first line returns (seamless loop)", none: "no ending effect" },
    dotMoves: { appear: "pop in (first beat)", hop: "arc jump with squash & stretch", roll: "glide along the drawn line", slide: "straight glide", drop: "fall from above", stay: "no move: ripple, same station" },
    spec: SPEC,
  });
})();
// genhaha:821d400e91b5
