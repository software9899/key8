// stickman2-kit.js — "Stick Man 2" pen-doodle explainer clips: off-white paper with grain, wobbly black marker line (seeded SVG displacement that
// "boils" at 6 fps), round white heads, flat spot colours (red hoodie, green money, wood). Cast: "hoodie" (everyman) and "suit" (businessman).
// Based on the stickman kit; the sketch skin, 2 characters, 8 faces and the money/habit props are new. Optional AI picture plates: K.plate().
// Everything is drawn in code and posed ONLY from the clock t (no state) so HyperFrames can seek anywhere.
//
//   const K = StickKit("#svg");
//   const s = K.scene("hook", { bg: "cream" });                     // build every scene once; content goes into s.pop
//   const man = K.man(s.pop, { scarf: true, shirt: "white" });      // character
//   const clk = K.prop(s.pop, "clock", { x: 540, y: 760, s: 1 });   // prop
//   StickKit.clock(tl, TOTAL, (t) => {
//     const b = cuts(t); K.show(b.id, t);                           // hard cut between scenes
//     man.at(540, 1420, 1).face("happy").pose("wave", t);           // pure function of t
//     clk.pop(t, T0);                                               // pop-in with back-ease + idle wiggle
//   });
//
// Rules: build once, change attributes only in update(t); no Math.random/Date/setTimeout (K.rnd() is seeded).
(function () {
  const NS = "http://www.w3.org/2000/svg";
  const INK = "#161616", RED = "#d9202b", YEL = "#ffd23f", BLUE = "#7cc4f2", GREEN = "#7bd067", PINK = "#f7b0b8", PAPER = "#fbfaf5", GRN = "#3fae4d", GRN2 = "#8fd48a", WOOD = "#c98f52", HOOD = "#e03a2e";
  const LW = 6; // outline at 1080 px width
  const shade = (h, f) => { const m = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(h || ""); if (!m) return h; let s = m[1]; if (s.length === 3) s = s.split("").map((x) => x + x).join(""); const n = parseInt(s, 16); return "#" + [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => Math.max(0, Math.min(255, Math.round(v * f))).toString(16).padStart(2, "0")).join(""); };

  // ---------- the recurring cast: K.man(parent, "boss") · K.man(parent, { base:"boss", shirt:"#2a7" }) · K.man(parent, { ...StickKit.cast.boss, shirt:"#2a7" }) ----------
  // Keep one preset per person for a whole story → identical look in every scene. Each has its own blink phase (off).
  const CAST = {
    hoodie: { hair: "spiky", hairColor: INK, shirt: HOOD, sleeves: true, pants: "#34415f", shoes: INK, accessories: ["hoodie"], off: 0.7 },   // everyman, RED hoodie (hood down)
    suit: { hair: "fringe", hairColor: INK, shirt: "#fff", sleeves: "#fff", pants: "#2b2b33", shoes: INK, accessories: ["tie:#161616"], off: 2.1 },   // confident businessman, white shirt + BLACK tie
    hero: { scarf: true, off: 0.7 },                                                                            // the original: bald round head + red scarf
    heroine: { hair: "bob", scarf: true, shirt: "#fff", off: 1.9 },
    friend: { hair: "spiky", hairColor: "#4a2f1d", shirt: "#4aa3df", accessories: ["headphones"], off: 0.2 },
    boss: { hair: "bald-cap", hairColor: "#6d6d6d", body: "round", shirt: "#fff", pants: "#2b2b33", shoes: "#141414", accessories: ["glasses", "tie:#d9202b"], off: 2.6 },
    grandma: { hair: "bun", hairColor: "#c9c9c9", body: "old", shirt: "#b57fd0", accessories: ["glasses", "cane"], off: 1.1 },
    grandpa: { hair: "bald-cap", hairColor: "#d4d4d4", body: "old", shirt: "#7f9c6a", pants: "#6a5a4a", accessories: ["mustache", "cane"], off: 2.2 },
    kid: { hair: "fringe", body: "kid", shirt: "#ffd23f", off: 0.5 },
    "teen-girl": { hair: "pigtails", hairColor: "#6b3a2a", body: "short", shirt: "#f48fb1", accessories: ["bow:#f7b0b8"], off: 1.5 },
    student: { hair: "fringe", hairColor: "#2b2b33", shirt: "#fff", pants: "#2f4b8f", shoes: "#2b2b33", accessories: ["tie:#d9202b", "bag:#2e5fa8"], off: 2.9 },
    doctor: { hair: "fringe", hairColor: "#5b3b1e", shirt: "#5fb7c7", coat: true, pants: "#4aa3b4", accessories: ["mask", "badge", "stethoscope"], off: 0.9 },
    chef: { body: "round", shirt: "#fff", accessories: ["hat:chef", "apron:#d9202b", "mustache"], hold: { prop: "pan", s: 0.62, dx: -56, dy: 6 }, off: 1.7 },
    worker: { shirt: "#ff8a3d", stripe: "#ffe066", pants: "#4a5568", shoes: "#6a4a2a", accessories: ["hat:hardhat"], off: 2.4 },
    teacher: { hair: "ponytail", hairColor: "#5a3a22", shirt: "#7aa7e8", accessories: ["glasses"], hold: { prop: "book", s: 0.55 }, off: 0.3 },
    angel: { hair: "curly", hairColor: "#f2c94c", shirt: "#fff", accessories: ["halo", "wings"], off: 1.3 },
    devil: { hair: "fringe", hairColor: "#7a1018", skin: "#f6b5ad", shirt: "red", accessories: ["horns", "tail"], off: 2.0 },
    "cat-lady": { hair: "curly", hairColor: "#b5651d", shirt: "#f0c36d", scarf: "#e07a5f", accessories: ["glasses"], hold: { prop: "cat", s: 0.5, dx: 8, dy: -6 }, off: 0.1 },
    thief: { shirt: "#fff", stripe: "#141414", pants: "#2b2b33", accessories: ["mask:thief", "hat:beanie:#2b2b33"], hold: { prop: "moneybag", s: 0.55 }, off: 2.7 },
    king: { hair: "curly", hairColor: "#c9c9c9", body: "round", shirt: "#6a3fb5", accessories: ["hat:crown", "cape:#d9202b", "beard", "mustache"], off: 1.0 },
  };

  window.StickKit = function (sel, opts = {}) {
    const svg = document.querySelector(sel);
    const W = opts.W || 1080, H = opts.H || 1920;   // portrait 1080×1920 (default); the cast sheet uses 1920×1080
    svg.setAttribute("viewBox", `0 0 ${W} ${H}`);
    const el = (tag, a = {}, p) => { const e = document.createElementNS(NS, tag); for (const k in a) if (a[k] != null) e.setAttribute(k, a[k]); if (p) p.appendChild(e); return e; };
    const defs = el("defs", {}, svg);
    // ---------- sketch skin (deterministic): marker-line wobble that "boils" 6 times a second, a pure function of t ----------
    const SKETCH = opts.sketch !== false;
    const fil = el("filter", { id: "wob", filterUnits: "userSpaceOnUse", x: -500, y: -500, width: 2100, height: 2900 }, defs);
    const turb = el("feTurbulence", { type: "fractalNoise", baseFrequency: "0.028 0.034", numOctaves: 2, seed: 3, result: "n" }, fil);
    el("feDisplacementMap", { in: "SourceGraphic", in2: "n", scale: opts.wobble ?? 6, xChannelSelector: "R", yChannelSelector: "G" }, fil);
    const sketchTick = (t) => { if (SKETCH) turb.setAttribute("seed", String(2 + (Math.floor(t * 6) % 4))); };
    const scanPat = el("pattern", { id: "scan", width: 4, height: 4, patternUnits: "userSpaceOnUse" }, defs); el("rect", { width: 4, height: 1.4, fill: "#000", opacity: 0.05 }, scanPat);
    let seed = opts.seed || 5;
    const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };

    // ---------- primitives ----------
    const OL = (w = LW, x = {}) => ({ stroke: INK, "stroke-width": w, "stroke-linejoin": "round", "stroke-linecap": "round", ...x });
    const g = (p, a = {}) => el("g", a, p);
    const rect = (p, x, y, w, h, fill, a = {}) => el("rect", { x, y, width: w, height: h, fill, ...a }, p);
    const circle = (p, cx, cy, r, fill, a = {}) => el("circle", { cx, cy, r, fill, ...a }, p);
    const ellipse = (p, cx, cy, rx, ry, fill, a = {}) => el("ellipse", { cx, cy, rx, ry, fill, ...a }, p);
    const path = (p, d, fill = "none", a = {}) => el("path", { d, fill, ...a }, p);
    const line = (p, x1, y1, x2, y2, stroke = INK, w = LW, a = {}) => el("line", { x1, y1, x2, y2, stroke, "stroke-width": w, "stroke-linecap": "round", ...a }, p);
    const text = (p, x, y, s, a = {}) => { const e = el("text", { x, y, "font-family": "Kanit, sans-serif", "text-anchor": "middle", ...a }, p); e.textContent = s; return e; };
    // big outlined glyph (? ! numbers)
    const glyph = (p, x, y, s, size, fill) => text(p, x, y, s, { "font-size": size, "font-weight": 900, fill, stroke: INK, "stroke-width": 9, "paint-order": "stroke", "stroke-linejoin": "round" });
    const tf = (e, x = 0, y = 0, r = 0, sx = 1, sy = sx) => { e.setAttribute("transform", `translate(${x} ${y}) rotate(${r}) scale(${sx} ${sy})`); return e; };
    const set = (e, a) => { for (const k in a) e.setAttribute(k, a[k]); return e; };
    const show = (e, on) => e.setAttribute("display", on ? "inline" : "none");

    // ---------- easing ----------
    const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
    const ease = (x) => { x = clamp(x); return x * x * (3 - 2 * x); };
    const easeOut = (x) => 1 - (1 - clamp(x)) ** 3;
    const easeIn = (x) => clamp(x) ** 2;
    const backOut = (x, s = 1.9) => { x = clamp(x); return 1 + (s + 1) * (x - 1) ** 3 + s * (x - 1) ** 2; };
    const ramp = (t, a, b) => ease((t - a) / Math.max(1e-3, b - a));
    const lerp = (a, b, f) => a + (b - a) * f;
    // slide a value from `a` to `b` starting at t0 over d seconds (slide-in / slide-out)
    const slide = (a, b, t, t0, d = 0.7) => lerp(a, b, easeOut((t - t0) / d));
    const fmtTime = (mins) => { const m = ((Math.round(mins) % 1440) + 1440) % 1440; return `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`; };

    // ---------- scenes: flat colour backgrounds that swap per beat ----------
    // bg: "cream" | "sky" | "night" | "split" | "#hex"   ground: hill/floor under the character (default on for sky/night/split)
    const COLS = { paper: PAPER, cream: PAPER, sky: "#62b3e6", night: "#1d2253", split: "#232a60" };
    const GROUND = { sky: ["#86d56d", "#5db84f", "#4aa13f"], night: ["#8d6f5e", "#7b5f50", "#654d41"], split: ["#3b4896", "#34408a", "#2c3778"] };
    const scenes = {};
    const scene = (id, o = {}) => {
      const k = o.bg || "cream";
      const root = g(svg, { id: `s-${id}`, display: "none" });
      const bg = g(root), cam = g(root), back = g(cam), pop = g(cam), front = g(cam), top = g(root), over = top;   // top = fixed overlay layer (no camera, no wobble): big numbers, arrows over a plate
      rect(bg, 0, 0, W, H, COLS[k] || k);
      if (k === "paper" || k === "cream") {
        // paper grain: seeded specks + a few fibres (static, cheap)
        const gr0 = g(bg, { opacity: 0.55 });
        for (let i = 0; i < 170; i++) { const x = rnd() * W, y = rnd() * H, r = 0.7 + rnd() * 1.5; ellipse(gr0, x, y, r, r * (0.6 + rnd() * 0.6), "#8c8270", { opacity: 0.08 + rnd() * 0.12 }); }
        for (let i = 0; i < 26; i++) { const x = rnd() * W, y = rnd() * H, a = rnd() * 6.28, l = 8 + rnd() * 16; line(gr0, x, y, x + Math.cos(a) * l, y + Math.sin(a) * l, "#a39a86", 1.2, { opacity: 0.18 }); }
      }
      if (o.scan ?? opts.scan) rect(bg, 0, 0, W, H, "url(#scan)");
      const S = { id, root, bg, cam, back, pop, front, top, over, kind: k, ticks: [], horizon: o.horizon || 1300 };
      pop.__S = S;
      if (o.art) sceneArt(S, o.art);   // the user's own backdrop (assets/user/*.svg | png); ground and sky decoration are off unless asked for
      const gr = o.ground ?? (!o.art && (k === "sky" || k === "night" || k === "split"));
      if (gr && GROUND[k]) {
        const y = S.horizon, [c1, c2, c3] = GROUND[k];
        if (k === "split") {
          rect(bg, -50, y, W + 100, H, c1, OL(4));
          rect(bg, -50, y + 150, W + 100, H, c2);
        } else {
          path(bg, `M -60 ${y + 30} C 200 ${y - 30} 420 ${y - 8} 640 ${y + 10} S 980 ${y + 22} 1140 ${y - 14} V 2000 H -60 Z`, c1, OL(4));
          path(bg, `M -60 ${y + 150} C 300 ${y + 120} 700 ${y + 172} 1140 ${y + 130} V 2000 H -60 Z`, c2);
        }
        [[150, 80], [420, 230], [760, 130], [930, 300], [300, 380], [650, 330]].forEach(([x, dy]) => line(bg, x, y + 180 + dy, x + 40, y + 180 + dy, c3, 4));
      }
      if (o.deco ?? !o.art) {
        if (k === "sky") { sun(S, { x: 930, y: 340, r: 60 }); cloud(S, { x: 150, y: 720, s: 1 }); cloud(S, { x: 850, y: 960, s: 0.8, ph: 2 }); }
        if (k === "night") { stars(S, { n: 12 }); moon(S, { x: 900, y: 370, r: 64 }); }
        if (k === "split") stars(S, { n: 8 });
      }
      if (SKETCH) [back, pop, front].forEach((e) => e.setAttribute("filter", "url(#wob)"));
      // a loose pen scribble on the floor under the characters (paper scenes only)
      if ((k === "paper" || k === "cream") && (o.floor ?? !o.art)) { const y = o.floorY || 1420; path(g(pop), `M 70 ${y} Q 300 ${y - 8} 520 ${y + 2} T 1010 ${y - 3}`, "none", OL(3.5, { opacity: 0.75 })); path(g(pop), `M 220 ${y + 16} Q 400 ${y + 10} 610 ${y + 18}`, "none", OL(2.5, { opacity: 0.45 })); }
      S.tick = (t) => S.ticks.forEach((f) => f(t));
      return (scenes[id] = S);
    };
    let shown = null;
    const showScene = (id, t = 0) => { if (shown !== id) { for (const k in scenes) show(scenes[k].root, k === id); shown = id; } sketchTick(t); scenes[id].tick(t); return scenes[id]; };
    // AI picture plate (Pro path): a sketch picture (scaled to 86 % and set low so the top ~330 px stay free for chips and the number) behind the code-drawn overlays; white drops out against the paper (multiply). Falls back to draw() when there is no plate.
    // K.plateOr(S, "shot-id", () => { …code-drawn scene… })  →  window.PLATES = { "shot-id": "assets/gen/x.png" } is written by `stickman2 plate` (only for files that exist)
    const plate = (S, src, o = {}) => {
      const im = el("image", { href: src, x: o.x ?? 75, y: o.y ?? 330, width: o.w ?? 930, height: o.h ?? 1395, preserveAspectRatio: "xMidYMid meet", style: "mix-blend-mode:multiply" });
      S.cam.insertBefore(im, S.pop); S.hasPlate = true; return im;
    };
    const plateOr = (S, id, draw) => { const src = (window.PLATES || {})[id]; if (src) { plate(S, src); return true; } draw(); return false; };
    // camera: look at (x, y) with zoom z — a small push-in on emphasis
    const camera = (S, { x = W / 2, y = H / 2, z = 1, rot = 0 } = {}) => S.cam.setAttribute("transform", `translate(${W / 2} ${H / 2}) rotate(${rot}) scale(${z}) translate(${-x} ${-y})`);
    // content pops in with a soft back-ease bounce at the start of a beat (lt = seconds since the cut)
    const enter = (S, lt, d = 0.45) => { const u = backOut(lt / d, 1.3); const s = lerp(0.9, 1, u); [S.back, S.pop, S.front].forEach((e) => { e.setAttribute("transform", `translate(${W / 2} 1100) scale(${s}) translate(${-W / 2} -1100)`); e.setAttribute("opacity", clamp(lt / 0.12)); }); };
    // cuts([[0,"hook"],[5.1,"bed"],…], TOTAL) → f(t) = { id, i, t0, t1, lt }
    const cuts = (list, total) => (t) => { let i = 0; while (i + 1 < list.length && t >= list[i + 1][0]) i++; return { id: list[i][1], i, t0: list[i][0], t1: i + 1 < list.length ? list[i + 1][0] : total, lt: t - list[i][0] }; };

    // ---------- sky furniture ----------
    const host = (S) => (S && S.bg ? S.bg : S);
    const reg = (S, f) => { if (S && S.ticks) S.ticks.push(f); };
    function sun(S, { x, y, r = 60 }) { const e = g(host(S)); circle(e, 0, 0, r, "#ffd84a"); reg(S, (t) => tf(e, x, y + 4 * Math.sin(t * 0.8))); return e; }
    function cloud(S, { x, y, s = 1, ph = 0 }) {
      const e = g(host(S));
      [[0, 0, 40], [46, -16, 50], [100, 0, 40], [50, 12, 46]].forEach(([cx, cy, r]) => circle(e, cx - 50, cy, r, "#fff"));
      rect(e, -88, 0, 176, 40, "#fff", { rx: 20 });
      reg(S, (t) => tf(e, x + 14 * Math.sin(t * 0.35 + ph), y, 0, s));
      return e;
    }
    function moon(S, { x, y, r = 60 }) { const e = g(host(S)); path(e, `M0 ${-r} A ${r} ${r} 0 0 0 0 ${r} A ${r * 0.55} ${r} 0 0 1 0 ${-r} Z`, "#f6e7a1"); reg(S, (t) => tf(e, x, y + 4 * Math.sin(t * 0.7), 12)); return e; }
    function stars(S, { n = 10, y0 = 180, y1 = 1000 } = {}) {
      const r0 = seed; seed = 77;
      for (let i = 0; i < n; i++) { const x = 60 + rnd() * 960, y = y0 + rnd() * (y1 - y0), s = 7 + rnd() * 7, ph = rnd() * 6;
        const e = path(host(S), `M0 ${-s} L${s * 0.28} ${-s * 0.28} L${s} 0 L${s * 0.28} ${s * 0.28} L0 ${s} L${-s * 0.28} ${s * 0.28} L${-s} 0 L${-s * 0.28} ${-s * 0.28} Z`, "#fff6bd");
        tf(e, x, y); reg(S, (t) => e.setAttribute("opacity", 0.55 + 0.45 * Math.sin(t * 1.6 + ph))); }
      seed = r0;
    }

    // ---------- the character ----------
    // spec: a cast name ("boss") or an object — every key optional, defaults = the original look:
    //   base:"boss" (start from a preset, then override) · hair "none|fringe|bun|bob|long|ponytail|spiky|curly|bald-cap|pigtails|beard" · hairColor "#hex"
    //   skin "#fff" | "#hex" · scarf true|"#hex" · glasses · shirt "white|red|#hex" · stripe "#hex" · coat true|"#hex" · pants "#hex" · shoes "#hex"
    //   body "thin|round|tall|short|kid|old" · accessories:[ "glasses|sunglasses|scarf|tie[:#hex]|hat:hardhat|cap|beanie|chef|crown|halo[:#hex]|horns|headband[:#hex]|mask[:thief]|bag[:#hex]|apron[:#hex]|badge|stethoscope|headphones[:#hex]|bow[:#hex]|beard|mustache|cane|wings[:#hex]|cape[:#hex]|tail[:#hex]" ]
    //   hold "book" | {prop,s,dx,dy,rot,color} (held in the right hand while standing) · off (blink phase)
    // man.at(x, floorY, scale, flip) → man.face(name) → man.pose(name, t, override)   (each returns the man, so they chain)
    // poses: stand wave wave2 point point-up shrug cheeks hold scroll sit sitchair walk run jump lie think facepalm clap carry bow lean arms-cross cheer fall
    // faces: neutral happy sad worried surprised think angry tired sleep smirk shout cry sleepy blush-love sweat-smile wink laugh
    // override keys: { L:[x,y], R:[x,y], Ld, Rd, lf, rf, dy, tilt, rot, heldAt:[x,y], talk:true (open/close mouth) }
    const A1 = 62, A2 = 60, L1 = 62, L2 = 62; // limb segment lengths
    const ik = (sx, sy, tx, ty, a, b, dir) => {
      let dx = tx - sx, dy = ty - sy, d = Math.hypot(dx, dy); const m = a + b - 0.5;
      if (d > m) { dx *= m / d; dy *= m / d; d = m; }
      if (d < 8) d = 8;
      const c = clamp((a * a + d * d - b * b) / (2 * a * d), -1, 1), ang = Math.atan2(dy, dx) + dir * Math.acos(c);
      return [sx + a * Math.cos(ang), sy + a * Math.sin(ang), sx + dx, sy + dy];
    };
    const BODY = { thin: { bs: 1, hs: 1, sh: 40 }, round: { bs: 1, hs: 1, sh: 62 }, tall: { bs: 1.1, hs: 0.94, sh: 40 }, short: { bs: 0.88, hs: 1.05, sh: 40 }, kid: { bs: 0.76, hs: 1.2, sh: 36 }, old: { bs: 0.95, hs: 1, sh: 38, stoop: 1 } };
    const FRINGE = "M -97 -17 A 98 98 0 0 1 97 -17 L 90 -26 Q 62 -46 38 -58 Q 22 -34 -8 -54 Q -40 -42 -58 -64 Q -78 -36 -90 -26 Z";
    const FRINGE_EDGE = "M 90 -26 Q 62 -46 38 -58 Q 22 -34 -8 -54 Q -40 -42 -58 -64 Q -78 -36 -90 -26";
    const spikesD = () => {
      const tips = [128, 146, 134, 152, 134, 146, 128], n = tips.length, a0 = -Math.PI * 0.99, a1 = -Math.PI * 0.01; let d = "";
      for (let i = 0; i < n; i++) {
        const s = a0 + ((a1 - a0) * i) / n, e = a0 + ((a1 - a0) * (i + 1)) / n, m = (s + e) / 2;
        if (!i) d += `M ${(98 * Math.cos(s)).toFixed(1)} ${(98 * Math.sin(s)).toFixed(1)}`;
        d += ` L ${(tips[i] * Math.cos(m)).toFixed(1)} ${(tips[i] * Math.sin(m)).toFixed(1)} L ${(98 * Math.cos(e)).toFixed(1)} ${(98 * Math.sin(e)).toFixed(1)}`;
      }
      return d + " L 90 -26 Q 62 -46 38 -58 Q 22 -34 -8 -54 Q -40 -42 -58 -64 Q -78 -36 -90 -26 Z";
    };
    const heartD = (x, y, s = 1) => `M ${x} ${y + 10 * s} C ${x - 18 * s} ${y - 4 * s} ${x - 12 * s} ${y - 16 * s} ${x} ${y - 8 * s} C ${x + 12 * s} ${y - 16 * s} ${x + 18 * s} ${y - 4 * s} ${x} ${y + 10 * s} Z`;
    const bowAt = (p, x, y, col, s = 1, rot = 0) => { const e = g(p); path(e, `M 0 0 L ${-34 * s} ${-24 * s} L ${-34 * s} ${24 * s} Z`, col, OL(3.5)); path(e, `M 0 0 L ${34 * s} ${-24 * s} L ${34 * s} ${24 * s} Z`, col, OL(3.5)); circle(e, 0, 0, 8 * s, shade(col, 0.8), OL(3)); tf(e, x, y, rot); return e; };

    // hats & head gear, drawn in head space (head = circle r 96 at 0,0; crown line y ≈ -40); each may return a (t) animator
    const HATS = {
      hardhat(p, c = "#ffd23f") { path(p, "M -100 -40 C -104 -172 104 -172 100 -40 Z", c, OL(4.5)); rect(p, -11, -131, 22, 52, shade(c, 0.88), OL(3, { rx: 7 })); rect(p, -118, -48, 236, 16, c, OL(4.5, { rx: 8 })); },
      cap(p, c = RED) { path(p, "M -98 -40 C -100 -150 100 -150 98 -40 Z", c, OL(4.5)); circle(p, 0, -121, 6, shade(c, 0.8), OL(3)); path(p, "M 10 -44 Q 112 -68 154 -36 Q 104 -26 10 -34 Z", shade(c, 0.85), OL(4.5)); },
      beanie(p, c = "#3d5a99") { path(p, "M -98 -36 C -104 -150 104 -150 98 -36 Z", c, OL(4.5)); rect(p, -102, -58, 204, 26, shade(c, 0.82), OL(4.5, { rx: 10 })); for (let i = -3; i <= 3; i++) line(p, i * 28, -55, i * 28, -35, INK, 3); circle(p, 0, -134, 17, "#fff", OL(4)); },
      chef(p, c = "#fff") { const cs = [[-48, -104], [48, -104], [0, -128]]; cs.forEach(([x, y]) => circle(p, x, y, 42, c, OL(4.5))); cs.forEach(([x, y]) => circle(p, x, y, 39, c)); rect(p, -76, -88, 152, 48, c, OL(4.5, { rx: 8 })); line(p, -30, -84, -30, -48, "#dcdcdc", 3); line(p, 30, -84, 30, -48, "#dcdcdc", 3); },
      crown(p, c = "#ffcf3a") { path(p, "M -64 -42 L -74 -128 L -36 -92 L 0 -142 L 36 -92 L 74 -128 L 64 -42 Z", c, OL(4.5)); rect(p, -66, -58, 132, 20, shade(c, 0.9), OL(4, { rx: 4 })); [[-34, -48, RED], [0, -48, BLUE], [34, -48, GREEN]].forEach(([x, y, f]) => circle(p, x, y, 6.5, f, OL(2.5))); [[-74, -132], [0, -146], [74, -132]].forEach(([x, y]) => circle(p, x, y, 8, "#fff", OL(3.5))); },
      halo(p, c = YEL) { const e = g(p); ellipse(e, 0, -134, 60, 15, "none", { stroke: INK, "stroke-width": 21 }); ellipse(e, 0, -134, 60, 15, "none", { stroke: c, "stroke-width": 11 }); return (t) => tf(e, 0, 4 * Math.sin(t * 2.4)); },
      horns(p, c = RED) { [-1, 1].forEach((s) => path(p, `M ${s * 30} -88 Q ${s * 80} -108 ${s * 68} -164 Q ${s * 40} -128 ${s * 8} -98 Z`, c, OL(4.5))); },
    };

    const man = (parent, spec = {}) => {
      const given = typeof spec === "string" ? { base: spec } : spec;
      const pre = given.base ? CAST[given.base] : null;
      if (given.base && !pre) throw new Error(`stickman: no cast preset "${given.base}" (have ${Object.keys(CAST).join(", ")})`);
      const c = { scarf: false, hair: "none", hairColor: INK, glasses: false, shirt: "white", skin: "#fff", body: "thin", ...pre, ...given };
      const B = BODY[c.body] || BODY.thin, sh = B.sh, k = sh / 40, hc = c.hairColor, hairA = hc === INK ? {} : OL(3);
      const ACC = {};
      [...(c.accessories || c.acc || [])].forEach((s) => { s = String(s); const i = s.indexOf(":"); ACC[i < 0 ? s : s.slice(0, i)] = i < 0 ? true : s.slice(i + 1); });
      if (c.glasses && !ACC.glasses) ACC.glasses = true;
      const accCol = (v, d) => (v && v !== true ? v : d);
      const anims = [];

      const root = g(parent);
      const shadow = ellipse(root, 0, 0, 66, 11, "rgba(70,50,30,0.13)");
      // behind everything: wings, cape, tail
      const back = g(root);
      if (ACC.wings) { const wc = accCol(ACC.wings, "#fff"); [-1, 1].forEach((s) => { const w = g(back); path(w, "M 30 -252 Q 150 -336 176 -214 Q 156 -176 126 -186 Q 136 -146 94 -158 Q 76 -116 42 -146 Z", wc, OL(4.5)); path(w, "M 70 -226 Q 120 -250 146 -212 M 62 -190 Q 104 -204 120 -178", "none", OL(3, { stroke: "#cfd8e3" })); tf(w, 0, 0, 0, s, 1); }); }
      if (ACC.cape) path(back, "M -52 -266 L 52 -266 L 78 -36 Q 0 -10 -78 -36 Z", accCol(ACC.cape, RED), OL(LW));
      if (ACC.tail) { const tc = accCol(ACC.tail, RED); path(back, "M 12 -150 Q 96 -158 100 -96 Q 102 -64 132 -60", "none", OL(14)); path(back, "M 12 -150 Q 96 -158 100 -96 Q 102 -64 132 -60", "none", { stroke: tc, "stroke-width": 7, "stroke-linecap": "round" }); path(back, "M 132 -60 L 112 -86 L 152 -84 Z", tc, OL(4)); }
      // a plain chair for pose "sitchair" (faces +x, like the legs)
      const chairG = g(root, { display: "none" });
      rect(chairG, -66, -176, 16, 130, "#c99b62", OL(LW, { rx: 5 })); line(chairG, -58, -44, -58, 0, INK, 7); line(chairG, 22, -44, 22, 0, INK, 7); rect(chairG, -66, -62, 104, 18, "#d9ac72", OL(LW, { rx: 6 }));

      const legsO = c.pants ? [0, 1].map(() => path(root, "", "none", OL(15))) : [];
      const legs = [0, 1].map(() => path(root, "", "none", c.pants ? OL(8, { stroke: c.pants }) : OL(8)));
      const shoes = [0, 1].map(() => ellipse(root, 0, 0, 27, 13, c.shoes || INK, c.shoes ? OL(3.5) : {}));
      const body = g(root);
      const shirtFill = c.shirt === "white" ? "#fff" : c.shirt === "red" ? RED : c.shirt;
      if (c.shirt === "red") { path(body, `M ${-38 * k} -262 L ${38 * k} -262 L ${52 * k} -146 L ${-52 * k} -146 Z`, shirtFill, OL()); path(body, `M ${-45 * k} -196 L ${45 * k} -196`, "none", OL(6, { stroke: "#9c1119" })); }
      else {
        rect(body, -sh, -262, 2 * sh, c.body === "round" ? 138 : 128, shirtFill, OL(LW, { rx: 12 }));
        if (c.stripe) [-228, -198, -168].forEach((y) => line(body, -sh + 4, y, sh - 4, y, c.stripe, 9, { "stroke-linecap": "butt" }));
        path(body, "M -13 -262 L 0 -244 L 13 -262", "none", OL(3));
      }
      if (c.coat) { const cf = c.coat === true ? "#fff" : c.coat; rect(body, -sh - 8, -262, 2 * sh + 16, 178, cf, OL(LW, { rx: 10 })); path(body, "M -17 -262 L 0 -218 L 17 -262 Z", shirtFill === "#fff" ? "#dfe8ee" : shirtFill, OL(3.5)); line(body, 0, -218, 0, -86, INK, 3.5); rect(body, -sh + 2, -170, 24, 26, cf, OL(3.5, { rx: 4 })); rect(body, sh - 26, -170, 24, 26, cf, OL(3.5, { rx: 4 })); }
      if (ACC.apron) { const ac = accCol(ACC.apron, "#e8553f"); path(body, "M -28 -240 L 28 -240 L 40 -112 L -40 -112 Z", ac, OL(4.5)); path(body, "M -28 -240 L -34 -262 M 28 -240 L 34 -262", "none", OL(4)); rect(body, -20, -176, 40, 26, shade(ac, 0.85), OL(3.5, { rx: 5 })); }
      if (ACC.hoodie) {
        path(body, "M -46 -268 Q 0 -214 46 -268", shade(shirtFill, 0.82), OL(LW)); path(body, "M -14 -240 L -16 -196 M 14 -240 L 16 -196", "none", OL(4)); circle(body, -16, -192, 5, "#fff", OL(3)); circle(body, 16, -192, 5, "#fff", OL(3));
        path(body, "M -32 -196 L 32 -196 L 44 -146 L -44 -146 Z", shade(shirtFill, 0.92), OL(4)); line(body, -32, -195, -26, -172, INK, 3); line(body, 32, -195, 26, -172, INK, 3);
      }
      if (ACC.tie) { const tc = accCol(ACC.tie, RED); path(body, "M -9 -258 L 9 -258 L 7 -246 L 15 -184 L 0 -166 L -15 -184 L -7 -246 Z", tc, OL(3.5)); path(body, "M -7 -250 L 7 -250", "none", OL(3.5, { stroke: shade(tc, 0.7) })); }
      if (ACC.badge) { rect(body, -sh + 10, -226, 26, 34, "#fff", OL(3.5, { rx: 4 })); rect(body, -sh + 10, -226, 26, 11, ACC.badge === true ? "#e8553f" : ACC.badge, OL(3.5, { rx: 3 })); line(body, -sh + 16, -200, -sh + 30, -200, "#9a9a9a", 3); line(body, -sh + 16, -210, -sh + 30, -210, "#9a9a9a", 3); }
      if (ACC.stethoscope) { path(body, "M -28 -260 Q -34 -186 0 -172 Q 34 -186 28 -260", "none", OL(8)); path(body, "M -28 -260 Q -34 -186 0 -172 Q 34 -186 28 -260", "none", { stroke: "#7c8793", "stroke-width": 3.5, "stroke-linecap": "round" }); circle(body, 0, -164, 11, "#cfd6dd", OL(4)); }
      if (ACC.bag) { const bc = accCol(ACC.bag, "#2e5fa8"); path(body, `M ${-sh + 8} -262 L ${sh - 8} -150`, "none", OL(9)); path(body, `M ${-sh + 8} -262 L ${sh - 8} -150`, "none", { stroke: bc, "stroke-width": 4.5, "stroke-linecap": "round" }); rect(body, sh - 14, -190, 58, 50, bc, OL(LW, { rx: 8 })); path(body, `M ${sh - 14} -176 L ${sh + 44} -176`, "none", OL(3.5)); circle(body, sh + 15, -170, 4.5, YEL, OL(2.5)); }

      const head = g(root);
      const capHair = ["fringe", "bun", "bob", "long", "ponytail", "pigtails", "curly", "beard"].includes(c.hair);
      // behind the head
      if (ACC.horns) HATS.horns(head, accCol(ACC.horns, RED));
      if (c.hair === "bob") path(head, "M -100 -20 Q -114 70 -92 94 L 92 94 Q 114 70 100 -20 Z", hc, OL(3));
      if (c.hair === "long") path(head, "M -102 -24 Q -124 96 -104 180 Q 0 152 104 180 Q 124 96 102 -24 Z", hc, OL(3));
      if (c.hair === "ponytail") path(head, "M 78 -62 Q 158 -80 154 8 Q 152 88 106 138 Q 126 64 92 12 Z", hc, OL(3));
      if (c.hair === "pigtails") [-1, 1].forEach((s) => path(head, `M ${s * 84} -34 Q ${s * 154} -30 ${s * 148} 48 Q ${s * 142} 112 ${s * 104} 126 Q ${s * 120} 58 ${s * 90} 8 Z`, hc, OL(3)));
      if (c.hair === "bun") circle(head, 0, -112, 32, hc, hairA);
      if (c.hair === "beard" || ACC.beard) path(head, "M -100 4 Q -114 120 0 172 Q 114 120 100 4 Z", accCol(ACC.beard, hc), OL(3));
      if (ACC.hoodie) path(head, "M -74 60 Q -90 116 -56 138 L 56 138 Q 90 116 74 60 Z", shirtFill, OL(LW));
      circle(head, 0, 0, 96, c.skin, OL());
      if (capHair && c.hair !== "curly") path(head, FRINGE, hc, OL(3));
      if (c.hair === "curly") {
        const cs = []; for (let i = 0; i < 9; i++) { const a = ((-175 + i * (170 / 8)) * Math.PI) / 180; cs.push([88 * Math.cos(a), 88 * Math.sin(a)]); }
        cs.forEach(([x, y]) => circle(head, x, y, 30, INK, { stroke: INK, "stroke-width": 6 })); cs.forEach(([x, y]) => circle(head, x, y, 30, hc));
        path(head, FRINGE, hc, { stroke: "none" }); path(head, FRINGE_EDGE, "none", OL(3));
      }
      if (c.hair === "spiky") path(head, spikesD(), hc, OL(3));
      if (c.hair === "bald-cap") [-1, 1].forEach((s) => path(head, `M ${s * 95} -42 Q ${s * 112} -10 ${s * 103} 28 L ${s * 93} 22 Q ${s * 98} -6 ${s * 91} -36 Z`, hc, OL(3)));
      if (c.hair === "pigtails") [-1, 1].forEach((s) => rect(head, s * 90 - 7, -46, 14, 26, accCol(ACC.bow, RED), OL(3.5, { rx: 4 })));
      if (c.hair === "ponytail") rect(head, 80, -64, 14, 26, RED, OL(3.5, { rx: 4 }));
      if (ACC.mask === "thief" || ACC.mask === "bandit") { path(head, "M -90 -16 Q 0 -34 90 -16 L 86 32 Q 0 18 -86 32 Z", "#2b2b33", OL(4)); [-26, 26].forEach((x) => ellipse(head, x, 6, 20, 15, "#fff", OL(3.5))); }
      // faces: swappable groups in head space (eyes at ±26, 6)
      const faces = {}, eyes = {};
      const brow = (p, x1, y1, x2, y2) => line(p, x1, y1, x2, y2, INK, 4.5);
      const dots = (p, dx = 0, dy = 0, r = 6.5) => { const e = g(p); [-26, 26].forEach((x) => ellipse(e, x + dx, 6 + dy, r * 0.85, r, INK)); return e; };
      const arc = (p, d, w = 4.5) => path(p, d, "none", OL(w));
      const blush = (p, col = PINK, op = 0.95) => [-54, 54].forEach((x) => ellipse(p, x, 32, 17, 10, col, { opacity: op }));
      const face = (name, build) => { const f = g(head, { display: "none" }); eyes[name] = build(f); faces[name] = f; };
      face("neutral", (f) => { const e = dots(f); brow(f, -38, -16, -16, -17); brow(f, 16, -17, 38, -16); arc(f, "M -13 36 Q 0 45 13 36"); return e; });
      face("happy", (f) => { arc(f, "M -38 12 Q -26 -6 -14 12", 5.5); arc(f, "M 14 12 Q 26 -6 38 12", 5.5); arc(f, "M -17 30 Q 0 54 17 30", 5); blush(f); return null; });
      face("sad", (f) => { const e = dots(f, 0, 3); brow(f, -40, -8, -16, -20); brow(f, 16, -20, 40, -8); arc(f, "M -15 46 Q 0 32 15 46"); return e; });
      face("worried", (f) => { const e = dots(f, 0, 2); brow(f, -40, -6, -16, -20); brow(f, 16, -20, 40, -6); arc(f, "M -18 42 Q -9 34 0 42 T 18 42"); path(f, "M 74 -34 Q 86 -12 74 -4 Q 62 -12 74 -34 Z", BLUE, OL(3.5)); return e; });
      face("surprised", (f) => { [-26, 26].forEach((x) => { circle(f, x, 6, 12, "#fff", OL(4)); circle(f, x, 6, 4.5, INK); }); arc(f, "M -40 -26 Q -26 -38 -12 -26"); arc(f, "M 12 -26 Q 26 -38 40 -26"); ellipse(f, 0, 44, 9, 13, INK); return null; });
      face("think", (f) => { const e = dots(f, 7, -5); brow(f, -38, -18, -16, -22); brow(f, 16, -30, 38, -24); arc(f, "M -8 40 L 12 37"); return e; });
      face("angry", (f) => { const e = dots(f, 0, 2); brow(f, -42, -26, -14, -10); brow(f, 14, -10, 42, -26); arc(f, "M -15 44 Q 0 34 15 44"); blush(f, "#f28b82", 0.8); return e; });
      face("tired", (f) => { arc(f, "M -38 10 L -16 10", 5.5); arc(f, "M 16 10 L 38 10", 5.5); arc(f, "M -34 22 Q -26 26 -18 22", 3.5); arc(f, "M 18 22 Q 26 26 34 22", 3.5); brow(f, -38, -12, -16, -8); brow(f, 16, -8, 38, -12); arc(f, "M -9 42 Q 0 36 9 42"); return null; });
      face("sleep", (f) => { arc(f, "M -38 8 Q -26 18 -14 8", 5); arc(f, "M 14 8 Q 26 18 38 8", 5); ellipse(f, 0, 40, 6, 8, INK); blush(f, PINK, 0.7); return null; });
      face("smirk", (f) => { const e = dots(f); brow(f, -38, -16, -16, -17); brow(f, 16, -28, 38, -21); arc(f, "M -12 40 Q 8 46 22 31"); path(f, "M 22 31 L 27 27", "none", OL(3.5)); return e; });
      face("shout", (f) => { arc(f, "M -42 -4 L -16 8 L -42 20", 5.5); arc(f, "M 42 -4 L 16 8 L 42 20", 5.5); brow(f, -44, -24, -14, -12); brow(f, 14, -12, 44, -24); path(f, "M -27 30 Q 0 22 27 30 Q 25 76 0 80 Q -25 76 -27 30 Z", INK, OL(3.5)); ellipse(f, 0, 68, 14, 9, "#f2706a"); blush(f, "#f28b82", 0.8); return null; });
      face("cry", (f) => { arc(f, "M -40 10 Q -27 -2 -14 10", 5); arc(f, "M 14 10 Q 27 -2 40 10", 5); brow(f, -40, -8, -16, -20); brow(f, 16, -20, 40, -8); [-28, 28].forEach((x) => rect(f, x - 6, 14, 12, 52, BLUE, OL(2.5, { rx: 6 }))); path(f, "M -20 62 Q 0 36 20 62 Q 0 54 -20 62 Z", INK, OL(4)); return null; });
      face("sleepy", (f) => { [-26, 26].forEach((x) => { ellipse(f, x, 11, 7, 4.5, INK); line(f, x - 12, 6, x + 12, 6, INK, 5); }); brow(f, -38, -10, -16, -14); brow(f, 16, -14, 38, -10); ellipse(f, 0, 46, 10, 14, INK); return null; });
      face("blush-love", (f) => { [-26, 26].forEach((x) => path(f, heartD(x, 6, 1.1), RED, OL(2.5))); arc(f, "M -12 38 Q 0 50 12 38"); blush(f, "#f28b82", 0.95); return null; });
      face("sweat-smile", (f) => { const e = dots(f, 0, 1); brow(f, -40, -10, -16, -20); brow(f, 16, -20, 40, -10); arc(f, "M -17 38 Q 0 54 17 38"); path(f, "M 74 -34 Q 86 -12 74 -4 Q 62 -12 74 -34 Z", BLUE, OL(3.5)); return e; });
      face("wink", (f) => { ellipse(f, 26, 6, 5.5, 6.5, INK); arc(f, "M -38 8 Q -26 -4 -14 8", 5.5); brow(f, -38, -16, -16, -20); brow(f, 16, -17, 38, -16); arc(f, "M -17 30 Q 0 52 17 30", 5); blush(f); return null; });
      face("laugh", (f) => { arc(f, "M -38 12 Q -26 -6 -14 12", 5.5); arc(f, "M 14 12 Q 26 -6 38 12", 5.5); path(f, "M -24 28 Q 0 22 24 28 Q 22 66 0 68 Q -22 66 -24 28 Z", INK, OL(3.5)); ellipse(f, 0, 58, 12, 7, "#f2706a"); blush(f); return null; });
      face("wide", (f) => { [-26, 26].forEach((x) => { circle(f, x, 4, 15, "#fff", OL(4)); circle(f, x, 5, 5.5, INK); }); arc(f, "M -42 -26 Q -26 -40 -10 -28"); arc(f, "M 10 -28 Q 26 -40 42 -26"); arc(f, "M -12 42 Q 0 36 12 42"); return null; });
      face("confident", (f) => { ellipse(f, -26, 8, 6.5, 4.5, INK); ellipse(f, 26, 8, 6.5, 4.5, INK); line(f, -38, 3, -14, 4, INK, 4); line(f, 14, 4, 38, 3, INK, 4); brow(f, -40, -18, -14, -14); brow(f, 14, -26, 40, -32); arc(f, "M -18 36 Q 4 50 24 30", 5); return null; });
      face("excited", (f) => { [-26, 26].forEach((x) => { circle(f, x, 6, 14, "#fff", OL(4)); circle(f, x, 6, 7, INK); circle(f, x + 3, 3, 2.5, "#fff"); }); brow(f, -40, -28, -14, -34); brow(f, 14, -34, 40, -28); path(f, "M -24 28 Q 0 20 24 28 Q 22 66 0 68 Q -22 66 -24 28 Z", INK, OL(3.5)); ellipse(f, 0, 58, 12, 7, "#f2706a"); return null; });
      face("flat", (f) => { const e = dots(f); brow(f, -38, -14, -16, -14); brow(f, 16, -14, 38, -14); line(f, -13, 40, 13, 40, INK, 4.5); return e; });
      face("nervous", (f) => { [-26, 26].forEach((x) => { circle(f, x, 6, 12, "#fff", OL(4)); circle(f, x + 3, 7, 4, INK); }); brow(f, -40, -8, -16, -22); brow(f, 16, -22, 40, -8); arc(f, "M -18 44 Q -9 34 0 44 T 18 44"); path(f, "M 78 -40 Q 94 -12 78 -2 Q 62 -12 78 -40 Z", BLUE, OL(3.5)); path(f, "M -78 -20 Q -90 0 -78 8 Q -66 0 -78 -20 Z", BLUE, OL(3.5)); return null; });
      // talking mouth overlay (pose override talk:true): patches the drawn mouth and flaps open/closed
      const talkG = g(head, { display: "none" }); ellipse(talkG, 0, 40, 25, 19, c.skin); const talkM = ellipse(talkG, 0, 44, 11, 8, INK);
      if (ACC.mask && ACC.mask !== "thief" && ACC.mask !== "bandit") { const mc = accCol(ACC.mask, "#bfe6f2"); path(head, "M -66 12 Q 0 6 66 12 L 62 66 Q 0 96 -62 66 Z", mc, OL(4)); [24, 38, 52].forEach((y) => line(head, -50, y, 50, y - 4, shade(mc, 0.82), 3)); path(head, "M -66 14 L -96 26 M 66 14 L 96 26", "none", OL(3.5)); }
      if (ACC.glasses) { circle(head, -27, 6, 22, "none", OL(4)); circle(head, 27, 6, 22, "none", OL(4)); line(head, -5, 4, 5, 4, INK, 4); }
      if (ACC.sunglasses) { [-27, 27].forEach((x) => ellipse(head, x, 6, 25, 19, "#23232b", OL(4))); line(head, -2, 2, 2, 2, INK, 4); line(head, -52, 4, -92, -2, INK, 4); line(head, 52, 4, 92, -2, INK, 4); }
      if (ACC.mustache) path(head, "M -36 31 Q -18 18 0 28 Q 18 18 36 31 Q 18 40 0 32 Q -18 40 -36 31 Z", hc === INK ? "#3b3b3b" : hc, OL(3));
      if (ACC.headband) { const hb = accCol(ACC.headband, RED); path(head, "M -93 -38 Q 0 -66 93 -38 L 90 -22 Q 0 -50 -90 -22 Z", hb, OL(4)); }
      if (ACC.headphones) { const hp = accCol(ACC.headphones, "#2b2b33"); path(head, "M -106 6 A 106 106 0 0 1 106 6", "none", OL(15)); path(head, "M -106 6 A 106 106 0 0 1 106 6", "none", { stroke: hp, "stroke-width": 8, "stroke-linecap": "round" }); [-1, 1].forEach((s) => ellipse(head, s * 104, 12, 17, 31, hp, OL(4.5))); }
      if (ACC.bow) bowAt(head, 62, -82, accCol(ACC.bow, PINK), 0.9, 24);
      if (ACC.hat) { const [type, col] = String(ACC.hat).split(":"); if (!HATS[type]) throw new Error(`stickman: no hat "${type}"`); const an = HATS[type](head, col || undefined); if (an) anims.push(an); }
      if (ACC.halo) { const an = HATS.halo(head, accCol(ACC.halo, YEL)); if (an) anims.push(an); }

      const scarf = c.scarf ? g(root) : null;
      if (scarf) { const sc = c.scarf === true ? RED : c.scarf, sd = sc === RED ? "#9c1119" : shade(sc, 0.7); path(scarf, "M 14 -246 L 46 -246 L 58 -170 L 30 -164 Z", sc, OL(4)); rect(scarf, -52, -272, 104, 32, sc, OL(4.5, { rx: 16 })); path(scarf, "M -28 -262 Q 0 -250 28 -262", "none", OL(3, { stroke: sd })); }
      const armsG = g(root), sleeveC = c.sleeves === true ? (c.shirt === "red" ? RED : c.shirt) : c.sleeves, armO = sleeveC ? [0, 1].map(() => path(armsG, "", "none", OL(18))) : [], armP = [0, 1].map(() => path(armsG, "", "none", sleeveC ? OL(10, { stroke: sleeveC }) : OL(8)));
      const caneG = ACC.cane ? g(root) : null, caneO = caneG && path(caneG, "", "none", OL(13)), caneF = caneG && path(caneG, "", "none", { stroke: "#b5763c", "stroke-width": 6, "stroke-linecap": "round", "stroke-linejoin": "round" });
      const heldG = g(root);
      const hands = [0, 1].map(() => circle(root, 0, 0, 11, c.skin, OL(4)));

      const M = { root, head, held: null, x: 0, y: 0, s: 1, flip: 1, _face: "", off: c.off ?? 0.7, name: given.base || c.name || "", spec: c, _hx: 0, _hy: -355 };
      M.at = (x, y, s = 1, flip = 1) => { Object.assign(M, { x, y, s, flip }); return M; };
      M.face = (name) => { if (!faces[name]) throw new Error(`stickman: no face "${name}"`); if (name !== M._face) { for (const kk in faces) show(faces[kk], kk === name); M._face = name; } return M; };
      // attach a prop to the hand/chest: pose "hold" puts it in the right hand, "scroll" in front of the chest
      M.hold = (p, ho = {}) => { M.held = p; heldG.appendChild(p.g); show(p.g, true); p.set({ x: ho.dx || 0, y: ho.dy || 0, s: ho.s || 0.7, rot: ho.rot || 0 }); return M; };
      // where the head is on the canvas (for speech-bubble tails): {x, y, r}
      M.headAt = () => ({ x: M.x + M.flip * M.s * B.bs * M._hx, y: M.y + M.s * B.bs * M._hy, r: 96 * M.s * B.bs * B.hs });
      if (c.hold) { const h = typeof c.hold === "string" ? { prop: c.hold } : c.hold; M.hold(prop(root, h.prop, { color: h.color, label: h.label }), { dx: h.dx, dy: h.dy, s: h.s, rot: h.rot }); }

      // pose table — hand targets L/R and feet lf/rf in body space (floor = y 0, shoulders y -247), dy = body lowered, tilt = head tilt (deg), rot = whole body (deg)
      // dir: -1/+1 which way the elbow/knee bends (arms: L 1 / R -1 = elbows out; raised arms: R 1 / L -1)
      const POSES = {
        stand: () => ({ L: [-56, -126], R: [56, -126] }),
        wave: (t) => ({ L: [-56, -126], R: [102 + 14 * Math.sin(t * 11), -372], Rd: 1, tilt: 3 }),
        wave2: (t) => ({ L: [-102 - 14 * Math.sin(t * 11 + 1.3), -372], R: [102 + 14 * Math.sin(t * 11), -372], Ld: -1, Rd: 1, tilt: 2 * Math.sin(t * 5.5) }),
        point: () => ({ L: [-56, -126], R: [168, -268], Rd: -1, tilt: -3 }),
        "point-up": (t) => ({ L: [-56, -126], R: [64, -420 + 4 * Math.sin(t * 6)], Rd: 1, tilt: -4 }),
        shrug: (t) => ({ L: [-118, -214], R: [118, -214], Ld: 1, Rd: -1, up: -9 + 2 * Math.sin(t * 5), tilt: 7 }),
        cheeks: (t) => ({ L: [-90, -318], R: [90, -318], Ld: -1, Rd: 1, tilt: 4 * Math.sin(t * 2.4) }),
        hold: (t) => ({ L: [-56, -126], R: [88, -214], Rd: -1, heldAt: [88, -214] }),
        scroll: (t) => ({ L: [-44, -196], R: [46, -204 + 18 * Math.sin(t * 8)], Ld: 1, Rd: -1, heldAt: [0, -212], tilt: -4 }),
        sit: () => ({ L: [-56, -126], R: [56, -126], dy: 74, lf: [92, 0], rf: [124, 0], hd: -1 }),
        sitchair: () => ({ L: [-6, -112], R: [30, -118], Ld: 1, Rd: -1, dy: 74, lf: [92, 0], rf: [124, 0], hd: -1, chair: 1 }),
        walk: (t, p) => { const ph = t * 8.5; return { L: [-50 - 18 * Math.sin(ph), -130], R: [50 + 18 * Math.sin(ph), -130], lf: [-22 + 40 * Math.sin(ph), -20 * Math.max(0, Math.cos(ph))], rf: [22 - 40 * Math.sin(ph), -20 * Math.max(0, -Math.cos(ph))], dy: -4 * Math.abs(Math.sin(ph)), hd: -1 }; },
        run: (t) => { const ph = t * 14; return { L: [-30 - 54 * Math.sin(ph), -196 - 18 * Math.max(0, Math.sin(ph))], R: [30 + 54 * Math.sin(ph), -196 - 18 * Math.max(0, -Math.sin(ph))], lf: [-26 + 74 * Math.sin(ph), -42 * Math.max(0, Math.cos(ph))], rf: [26 - 74 * Math.sin(ph), -42 * Math.max(0, -Math.cos(ph))], dy: -10 * Math.abs(Math.sin(ph)) - 4, hd: -1, rot: 8, tilt: -4 }; },
        jump: (t) => { const u = Math.abs(Math.sin(t * 3.6)), dy = -80 * u; return { L: [-104, -392], R: [104, -392], Ld: -1, Rd: 1, dy, lf: [-26, dy * 0.92 - 8], rf: [26, dy * 0.92 - 8], hd: -1, tilt: 0 }; },
        lie: (t) => ({ L: [88, -300], R: [96, -318], Ld: 1, Rd: -1, rot: -90, ry: -44, heldAt: [150, -330], tilt: 0 }),
        think: (t) => ({ L: [20, -190], R: [44, -292], Ld: 1, Rd: -1, tilt: 6 + 2 * Math.sin(t * 1.6) }),
        facepalm: (t) => ({ L: [-56, -126], R: [14, -344], Rd: -1, tilt: -7, up: 4 }),
        clap: (t) => { const o = Math.abs(Math.sin(t * 9)); return { L: [-8 - 30 * o, -226], R: [8 + 30 * o, -226], Ld: 1, Rd: -1, tilt: 2 }; },
        carry: (t) => ({ L: [-46, -170], R: [46, -170], Ld: 1, Rd: -1, heldAt: [0, -176] }),
        bow: (t) => ({ L: [-50, -150], R: [50, -150], Ld: 1, Rd: -1, rot: 20, tilt: 14, up: 6 }),
        lean: (t) => ({ L: [-52, -136], R: [58, -138], Ld: 1, Rd: -1, rot: -9, lf: [-46, 0], rf: [26, 0], tilt: 7 }),
        "arms-cross": (t) => ({ L: [34, -194], R: [-34, -178], Ld: 1, Rd: -1, tilt: -3 }),
        cheer: (t) => { const u = Math.abs(Math.sin(t * 5)), dy = -26 * u; return { L: [-92, -404 + 10 * Math.sin(t * 10)], R: [92, -404 - 10 * Math.sin(t * 10)], Ld: -1, Rd: 1, dy, lf: [-24, dy * 0.9], rf: [24, dy * 0.9], tilt: 3 * Math.sin(t * 5) }; },
        fall: (t) => ({ L: [-118, -372 + 22 * Math.sin(t * 9)], R: [118, -372 - 22 * Math.sin(t * 9)], Ld: -1, Rd: 1, rot: -58 + 4 * Math.sin(t * 7), ry: -36, lf: [-44, -40], rf: [40, -14], hd: -1, tilt: 8 }),
      };
      M.pose = (name, t = 0, ov = {}) => {
        if (c.hold && name === "stand" && !ov.noHold) name = "hold";
        const P = { L: [-56, -126], R: [56, -126], Ld: 1, Rd: -1, lf: [-22, 0], rf: [22, 0], dy: 0, up: 0, tilt: 0, rot: 0, ry: 0, hd: -1, heldAt: null, chair: 0, talk: 0, ...(POSES[name] || POSES.stand)(t), ...ov };
        const breath = 2 * Math.sin(t * 2.2 + M.off * 5), dy = P.dy + breath * 0.4;
        tf(root, M.x, M.y + P.ry * M.s * B.bs, P.rot * M.flip, M.s * M.flip * B.bs, M.s * B.bs);
        tf(body, 0, dy);
        // head bobs a little, tilts around the neck (old = stoop forward, kid = big head)
        const hx = B.stoop ? 12 : 0, hy = -355 + dy + P.up + breath * 0.6 + (B.stoop ? 8 : 0);
        M._hx = hx; M._hy = hy + (P.ry || 0);
        head.setAttribute("transform", `translate(${hx} ${hy}) rotate(${P.tilt + (B.stoop ? 7 : 0)} 0 96)` + (B.hs !== 1 ? ` translate(0 96) scale(${B.hs}) translate(0 -96)` : ""));
        if (scarf) tf(scarf, 0, dy + P.up * 0.4);
        // blink every ~3.2 s (deterministic)
        const ph = (t + M.off * 3) % 3.2, bs = ph < 0.13 ? 1 - 0.92 * Math.sin((Math.PI * ph) / 0.13) : 1;
        for (const kk in eyes) if (eyes[kk]) eyes[kk].setAttribute("transform", `translate(0 6) scale(1 ${bs}) translate(0 -6)`);
        anims.forEach((f) => f(t));
        show(chairG, !!P.chair);
        show(talkG, !!P.talk); if (P.talk) set(talkM, { ry: 4 + 9 * Math.abs(Math.sin(t * 12.5 + M.off)), cy: 44 });
        // legs
        const hipX = c.body === "round" ? 24 : 20;
        [[-hipX, P.lf], [hipX, P.rf]].forEach(([hx2, f], i) => {
          const [kx, ky, fx, fy] = ik(hx2, -137 + dy, f[0], f[1] - 12, L1, L2, P.hd), d = `M ${hx2} ${-137 + dy} L ${kx} ${ky} L ${fx} ${fy}`;
          set(legs[i], { d }); if (legsO[i]) set(legsO[i], { d });
          tf(shoes[i], fx + (fx >= 0 ? 6 : -6), fy + 2);
        });
        // arms
        const hp = [];
        [[-sh, P.L, P.Ld], [sh, P.R, P.Rd]].forEach(([sx, h, d], i) => {
          const [ex, ey, hx2, hy2] = ik(sx, -247 + dy + P.up * 0.5, h[0], h[1] + dy, A1, A2, d);
          { const dd = `M ${sx} ${-247 + dy + P.up * 0.5} L ${ex} ${ey} L ${hx2} ${hy2}`; set(armP[i], { d: dd }); if (armO[i]) set(armO[i], { d: dd }); }
          tf(hands[i], hx2, hy2); hp.push([hx2, hy2]);
        });
        if (caneG) { const [cx, cy] = hp[0], on = cy > -200; show(caneG, on); if (on) { const d = `M ${cx} ${cy - 6} L ${cx} -2 M ${cx} ${cy - 6} Q ${cx} ${cy - 30} ${cx + 17} ${cy - 24}`; set(caneO, { d }); set(caneF, { d }); } }
        tf(shadow, 0, 0, 0, P.rot ? 0 : 1, 1); set(shadow, { opacity: P.rot ? 0 : 1 });
        if (M.held) { const h = P.heldAt; if (h) { show(heldG, true); tf(heldG, h[0], h[1] + dy); } else show(heldG, false); }
        return M;
      };
      M.pose("stand", 0);
      return M;
    };

    // ---------- props: simple outlined icons ----------
    // K.prop(parent, name, { x, y, s, rot, color }) → p.pop(t, t0, { dur, wig, out }) pops in with a back-ease, idles with a tiny wiggle
    // p.set({x,y,s,rot}) places it · p.api = per-prop animation (clock.set(h,m), phone.scroll(px), battery.level(f), cup.tick …)
    const PR = {
      clock(p, o) {
        circle(p, 0, 0, 78, "#fff", OL());
        for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; line(p, Math.sin(a) * 60, -Math.cos(a) * 60, Math.sin(a) * (i % 3 ? 68 : 64), -Math.cos(a) * (i % 3 ? 68 : 64), INK, i % 3 ? 3 : 5); }
        const hh = line(p, 0, 0, 0, -38, INK, 8), mh = line(p, 0, 0, 0, -58, INK, 5); circle(p, 0, 0, 6, RED);
        return { set(h, m) { tf(hh, 0, 0, ((h % 12) + m / 60) * 30); tf(mh, 0, 0, m * 6); } };
      },
      phone(p, o) {
        const id = `pc${Math.floor(rnd() * 1e6)}`;
        rect(p, -50, -92, 100, 184, o.body || "#2b2b33", OL(LW, { rx: 18 }));
        const cp = el("clipPath", { id }, defs); rect(cp, -42, -78, 84, 156, "#000", { rx: 8 });
        rect(p, -42, -78, 84, 156, o.screen || "#fff", { rx: 8 });
        const clip = g(p, { "clip-path": `url(#${id})` }), feed = g(clip), cols = [BLUE, "#ffb347", "#f28b82", GREEN, "#c3a6ff", YEL];
        for (let i = 0; i < 12; i++) { const y = -78 + i * 66, col = cols[i % 6]; rect(feed, -36, y + 4, 72, 34, col, OL(2.5, { rx: 6 })); rect(feed, -36, y + 38, 54, 7, "#c9c9c9", { rx: 3 }); rect(feed, -36, y + 50, 38, 7, "#dedede", { rx: 3 }); }
        line(p, -12, -84, 12, -84, "#555", 4);
        return { scroll(px) { tf(feed, 0, -(((px % 396) + 396) % 396)); } };
      },
      calendar(p, o) { rect(p, -62, -62, 124, 124, "#fff", OL(LW, { rx: 12 })); rect(p, -62, -62, 124, 36, RED, OL(LW, { rx: 12 })); rect(p, -62, -42, 124, 16, RED); line(p, -62, -26, 62, -26, INK, 3); line(p, -30, -76, -30, -50, INK, 7); line(p, 30, -76, 30, -50, INK, 7); text(p, 0, 42, o.label || "", { "font-size": 54, "font-weight": 800, fill: INK }); },
      sofa(p, o) { const c = o.color || "#8fd17a"; rect(p, -112, -70, 224, 80, c, OL(LW, { rx: 30 })); rect(p, -134, -22, 268, 56, c, OL(LW, { rx: 22 })); rect(p, -146, -40, 44, 82, c, OL(LW, { rx: 20 })); rect(p, 102, -40, 44, 82, c, OL(LW, { rx: 20 })); line(p, -90, 34, -90, 50, INK, 6); line(p, 90, 34, 90, 50, INK, 6); },
      chair(p, o) { const c = o.color || "#e2cf9e"; rect(p, -34, -110, 68, 80, c, OL(LW, { rx: 8 })); rect(p, -52, -34, 104, 26, c, OL(LW, { rx: 8 })); line(p, -42, -8, -42, 64, INK, 7); line(p, 42, -8, 42, 64, INK, 7); },
      table(p, o) { rect(p, -110, -14, 220, 24, o.color || "#d9c49a", OL(LW, { rx: 6 })); line(p, -88, 10, -88, 80, INK, 7); line(p, 88, 10, 88, 80, INK, 7); },
      desk(p, o) { rect(p, -86, -150, 172, 112, "#fff", OL(LW, { rx: 10 })); rect(p, -74, -138, 148, 88, o.screen || "#cfe9ff", OL(3, { rx: 4 })); path(p, "M -52 -64 L -22 -90 L 0 -70 L 26 -104 L 56 -66", "none", OL(4, { stroke: "#5aa0d6" })); rect(p, -12, -38, 24, 26, "#ddd", OL(4)); rect(p, -50, -14, 100, 10, "#ddd", OL(4, { rx: 4 })); rect(p, -150, 0, 300, 24, "#d8b98a", OL(LW, { rx: 6 })); line(p, -128, 24, -128, 110, INK, 7); line(p, 128, 24, 128, 110, INK, 7); },
      cup(p, o) {
        path(p, "M -44 -44 L 44 -44 L 36 34 Q 0 46 -36 34 Z", o.color || "#fff", OL());
        path(p, "M 42 -28 Q 82 -24 72 6 Q 64 24 38 20", "none", OL(6)); rect(p, -41, -30, 82, 14, "#b5763c");
        const st = [-18, 2, 22].map((x) => path(p, `M ${x} -58 q -10 -14 0 -28 q 10 -14 0 -28`, "none", OL(4, { stroke: "#9aa0a6" })));
        return { tick(t) { st.forEach((s, i) => { tf(s, 0, -((t * 14 + i * 9) % 18)); s.setAttribute("opacity", 0.55 + 0.4 * Math.sin(t * 3 + i)); }); } };
      },
      heart(p, o) { path(p, "M 0 44 C -90 -8 -52 -76 0 -30 C 52 -76 90 -8 0 44 Z", o.color || RED, OL()); },
      question(p, o) { glyph(p, 0, 54, "?", 170, o.color || YEL); },
      excl(p, o) { glyph(p, 0, 54, "!", 170, o.color || RED); },
      bed(p, o) {
        rect(p, -230, 10, 460, 34, "#b98657", OL(LW, { rx: 8 })); line(p, -214, 44, -214, 86, INK, 8); line(p, 214, 44, 214, 86, INK, 8);
        rect(p, -230, -90, 22, 100, "#b98657", OL(LW, { rx: 8 })); rect(p, 208, -40, 22, 50, "#b98657", OL(LW, { rx: 8 }));
        rect(p, -208, -22, 416, 34, "#fff", OL(LW, { rx: 10 })); rect(p, -196, -48, 100, 30, "#fff", OL(LW, { rx: 14 }));
        path(p, "M -60 -22 L 208 -22 L 208 12 L -60 12 Z", o.color || "#7aa7e8", OL(LW)); [-20, 30, 80, 130].forEach((x) => line(p, x, -22, x, 12, "#fff", 4, { opacity: 0.6 }));
      },
      moon(p, o) { path(p, "M 0 -70 A 70 70 0 0 0 0 70 A 38 70 0 0 1 0 -70 Z", "#f6e7a1", OL()); },
      bulb(p, o) { circle(p, 0, -20, 52, o.color || YEL, OL()); rect(p, -22, 26, 44, 30, "#ccc", OL(4, { rx: 6 })); path(p, "M -14 -10 L 0 14 L 14 -10", "none", OL(4)); [[-86, -52], [86, -52], [0, -104]].forEach(([x, y]) => line(p, x * 0.8, y * 0.8 - 8, x, y, INK, 4)); },
      magnifier(p, o) { circle(p, -12, -12, 48, "#e8f6ff", OL()); line(p, 22, 22, 66, 66, INK, 14); },
      check(p, o) { circle(p, 0, 0, 46, o.color || "#3fb55c", OL()); path(p, "M -22 2 L -6 18 L 24 -16", "none", OL(10, { stroke: "#fff" })); },
      cart(p, o) { path(p, "M -96 -66 L -64 -66 L -40 22 L 70 22 L 90 -40 L -56 -40", "none", OL()); rect(p, -30, -76, 38, 36, BLUE, OL(4)); rect(p, 12, -68, 36, 28, YEL, OL(4)); circle(p, -26, 52, 12, "#fff", OL(5)); circle(p, 56, 52, 12, "#fff", OL(5)); },
      doc(p, o) { path(p, "M -54 -72 L 30 -72 L 54 -48 L 54 72 L -54 72 Z", o.color || "#fff", OL()); path(p, "M 30 -72 L 30 -48 L 54 -48", "none", OL(4)); [-30, -8, 14, 36].forEach((y, i) => line(p, -34, y, i === 3 ? 4 : 34, y, i === 0 ? RED : "#999", 5)); },
      book(p, o) { rect(p, -60, -76, 120, 152, o.color || "#e8553f", OL(LW, { rx: 8 })); rect(p, -48, -76, 12, 152, "#b73b2a"); rect(p, -22, -50, 62, 30, "#fff", OL(3, { rx: 4 })); rect(p, 60, -70, 12, 140, "#fff", OL(4)); },
      brain(p, o) { path(p, "M -6 -56 C -50 -78 -92 -40 -70 -6 C -92 22 -64 62 -22 50 C -6 70 36 66 42 44 C 86 50 94 4 70 -12 C 92 -42 54 -78 20 -56 C 14 -62 0 -62 -6 -56 Z", "#f7b0c4", OL()); path(p, "M -6 -56 C -12 -20 6 -6 -4 52", "none", OL(4)); path(p, "M -46 -22 Q -28 -12 -22 -26 M 22 -8 Q 44 -14 50 6 M -48 22 Q -30 14 -18 26", "none", OL(4)); },
      battery(p, o) {
        rect(p, -72, -38, 136, 76, "#fff", OL(LW, { rx: 12 })); rect(p, 64, -16, 14, 32, INK, { rx: 4 });
        const fill = rect(p, -64, -30, 120, 60, GREEN, { rx: 6 });
        return { level(f) { f = clamp(f); set(fill, { width: Math.max(0.01, 120 * f), fill: f < 0.25 ? RED : f < 0.55 ? "#ffb347" : GREEN }); } };
      },
      plug(p, o) { rect(p, -56, -66, 112, 132, "#fff", OL(LW, { rx: 22 })); rect(p, -26, -26, 12, 30, INK, { rx: 3 }); rect(p, 14, -26, 12, 30, INK, { rx: 3 }); circle(p, 0, 40, 7, INK); },
      zzz(p, o) { [[-30, 30, 56], [10, -10, 74], [60, -60, 96]].forEach(([x, y, s]) => text(p, x, y, "Z", { "font-size": s, "font-weight": 900, fill: "#fff", stroke: INK, "stroke-width": 7, "paint-order": "stroke" })); },
      bell(p, o) { path(p, "M -40 28 Q -40 -48 0 -52 Q 40 -48 40 28 L 54 40 L -54 40 Z", YEL, OL()); circle(p, 0, 54, 10, INK); circle(p, 36, -42, 18, RED, OL(4)); },
      card(p, o) { rect(p, -44, -52, 88, 104, o.kind === "star" ? YEL : "#dedede", OL(LW, { rx: 12 })); if (o.kind === "star") path(p, "M 0 -30 L 9 -8 L 32 -8 L 14 7 L 20 30 L 0 17 L -20 30 L -14 7 L -32 -8 L -9 -8 Z", RED, OL(4)); else text(p, 0, 22, "?", { "font-size": 76, "font-weight": 800, fill: "#9a9a9a" }); },
      tv(p, o) { rect(p, -78, -56, 156, 108, "#fff", OL(LW, { rx: 14 })); rect(p, -64, -42, 128, 80, "#9fd3ff", OL(3, { rx: 6 })); path(p, "M -14 -28 L 26 -4 L -14 20 Z", RED, OL(3.5)); line(p, -30, 52, -40, 72, INK, 7); line(p, 30, 52, 40, 72, INK, 7); line(p, -10, -56, -34, -90, INK, 5); line(p, 10, -56, 34, -90, INK, 5); },
      timer(p, o) { circle(p, 0, 6, 62, "#fff", OL()); rect(p, -14, -76, 28, 16, INK, { rx: 4 }); line(p, 44, -44, 56, -56, INK, 8); path(p, "M 0 6 L 0 -34 M 0 6", "none", OL(6)); path(p, "M 0 6 L 26 20", "none", OL(6, { stroke: RED })); circle(p, 0, 6, 7, INK); },
      thought(p, o) { ellipse(p, 0, -30, 130, 86, "#fff", OL()); circle(p, -80, 74, 16, "#fff", OL(4)); circle(p, -104, 108, 9, "#fff", OL(4)); return { inner: g(p, { transform: "translate(0 -30)" }) }; },
      bars(p, o) { rect(p, -80, 20, 40, -40, "#c9c9c9", OL(4)); rect(p, -20, 20, 40, -80, BLUE, OL(4)); rect(p, 40, 20, 40, -130, RED, OL(4)); line(p, -100, 20, 100, 20, INK, 5); },
      stethoscope(p, o) { path(p, "M -40 -60 Q -46 24 0 30 Q 46 24 40 -60", "none", OL(10)); path(p, "M -40 -60 Q -46 24 0 30 Q 46 24 40 -60", "none", { stroke: "#7c8793", "stroke-width": 4, "stroke-linecap": "round" }); [-40, 40].forEach((x) => circle(p, x, -64, 9, "#cfd6dd", OL(4))); line(p, 0, 30, 0, 46, INK, 6); circle(p, 0, 58, 16, "#cfd6dd", OL(5)); circle(p, 0, 58, 6, "#8d99a5"); },
      hardhat(p, o) { HATS.hardhat(g(p, { transform: "translate(0 88)" }), o.color); },
      crown(p, o) { HATS.crown(g(p, { transform: "translate(0 96)" }), o.color); },
      halo(p, o) { HATS.halo(g(p, { transform: "translate(0 134)" }), o.color); },
      horns(p, o) { HATS.horns(g(p, { transform: "translate(0 126)" }), o.color); },
      cane(p, o) { const d = "M 0 96 L 0 -70 Q 0 -102 32 -94"; path(p, d, "none", OL(14)); path(p, d, "none", { stroke: o.color || "#b5763c", "stroke-width": 7, "stroke-linecap": "round" }); },
      briefcase(p, o) { const c = o.color || "#8a5a2e"; path(p, "M -26 -36 L -26 -56 Q -26 -66 -16 -66 L 16 -66 Q 26 -66 26 -56 L 26 -36", "none", OL(8)); rect(p, -72, -38, 144, 94, c, OL(LW, { rx: 10 })); line(p, -72, -2, 72, -2, INK, 4); rect(p, -13, -12, 26, 20, YEL, OL(3.5, { rx: 4 })); },
      pan(p, o) { rect(p, 30, -10, 110, 20, "#4a4f57", OL(LW, { rx: 8 })); circle(p, 140, 0, 6, "#9aa1a9"); ellipse(p, 0, 0, 66, 28, "#4a4f57", OL(LW)); ellipse(p, 0, -2, 54, 21, "#2f3338"); ellipse(p, -4, -2, 28, 12, "#fff", OL(3)); circle(p, -4, -2, 9, YEL, OL(2.5)); },
      mic(p, o) { path(p, "M -15 -24 L 15 -24 L 10 66 L -10 66 Z", "#3a3f47", OL(LW)); rect(p, -17, -34, 34, 14, "#9aa1a9", OL(4, { rx: 4 })); circle(p, 0, -58, 28, "#c7ccd2", OL(LW)); [-12, 0, 12].forEach((x) => line(p, x, -78, x, -38, "#8a929b", 3)); line(p, -26, -58, 26, -58, "#8a929b", 3); },
      megaphone(p, o) { const c = o.color || RED; rect(p, -76, -26, 26, 52, "#3a3f47", OL(LW, { rx: 8 })); path(p, "M -52 -24 L 52 -70 L 52 70 L -52 24 Z", c, OL()); path(p, "M 6 -48 L 6 48", "none", OL(10, { stroke: "#fff" })); rect(p, -34, 24, 18, 36, "#3a3f47", OL(4, { rx: 5 })); },
      flag(p, o) {
        const c = o.color || RED, pole = line(p, -8, -120, -8, 120, INK, 8), fl = path(p, "", c, OL());
        const tick = (t) => { const w = (x) => 7 * Math.sin(x * 0.07 - t * 4); set(fl, { d: `M -8 -116 Q 36 ${-124 + w(36)} 70 ${-116 + w(70)} T 130 ${-116 + w(130)} L 130 ${-36 + w(130)} Q 94 ${-30 + w(94)} 60 ${-36 + w(60)} T -8 -36 Z` }); };
        tick(0); circle(p, -8, -122, 8, YEL, OL(3.5)); return { tick };
      },
      signboard(p, o) { rect(p, -9, 20, 18, 100, "#9b6b3a", OL(4.5)); rect(p, -108, -88, 216, 112, o.color || "#f1d9a6", OL(LW, { rx: 10 })); text(p, 0, -18, o.label || "", { "font-size": 44, "font-weight": 800, fill: INK }); },
      mug(p, o) { path(p, "M 34 -22 Q 76 -22 70 12 Q 66 36 32 32", "none", OL(8)); path(p, "M -36 -40 L 36 -40 L 32 34 Q 0 44 -32 34 Z", o.color || "#fff", OL()); ellipse(p, 0, -40, 36, 8, "#b5763c", OL(3.5)); },
      laptop(p, o) { rect(p, -78, -76, 156, 104, "#2b2b33", OL(LW, { rx: 8 })); rect(p, -66, -64, 132, 80, o.screen || "#9fd3ff", { rx: 3 }); path(p, "M -48 -20 L -22 -40 L 0 -26 L 26 -52 L 50 -30", "none", OL(4, { stroke: "#5aa0d6" })); path(p, "M -98 30 L 98 30 L 82 52 L -82 52 Z", "#cfd6dd", OL(LW)); },
      umbrella(p, o) { const c = o.color || RED; path(p, "M 0 20 L 0 96 Q 0 120 -22 112", "none", OL(10)); path(p, "M 0 20 L 0 96 Q 0 120 -22 112", "none", { stroke: "#7a4a2a", "stroke-width": 4.5, "stroke-linecap": "round" }); path(p, "M -96 20 A 96 96 0 0 1 96 20 Q 72 4 48 20 Q 24 4 0 20 Q -24 4 -48 20 Q -72 4 -96 20 Z", c, OL()); line(p, 0, -76, 0, -92, INK, 6); [-48, 0, 48].forEach((x) => path(p, `M ${x * 0.3} -70 Q ${x * 1.2} -30 ${x} 18`, "none", OL(3, { stroke: shade(c, 0.7) }))); },
      balloon(p, o) {
        const c = o.color || RED, str = path(p, "", "none", OL(3.5));
        ellipse(p, 0, -34, 44, 56, c, OL()); ellipse(p, -16, -52, 8, 14, "#fff", { opacity: 0.55 }); path(p, "M 0 22 L -8 34 L 8 34 Z", c, OL(3.5));
        const tick = (t) => set(str, { d: `M 0 34 Q ${10 * Math.sin(t * 2)} 62 ${-6 * Math.sin(t * 2.4 + 1)} 90 T ${4 * Math.sin(t * 2.2)} 150` }); tick(0); return { tick };
      },
      gift(p, o) { const c = o.color || "#e8553f"; rect(p, -58, -30, 116, 88, c, OL(LW, { rx: 6 })); rect(p, -64, -54, 128, 28, shade(c, 0.88), OL(LW, { rx: 6 })); rect(p, -10, -54, 20, 112, YEL, OL(3.5)); ellipse(p, -22, -70, 22, 14, YEL, OL(3.5)); ellipse(p, 22, -70, 22, 14, YEL, OL(3.5)); circle(p, 0, -66, 8, YEL, OL(3.5)); },
      moneybag(p, o) { path(p, "M -30 -56 Q 0 -72 30 -56 L 20 -38 Q 72 4 60 54 Q 0 78 -60 54 Q -72 4 -20 -38 Z", o.color || "#c9a86a", OL()); path(p, "M -24 -42 Q 0 -30 24 -42", "none", OL(5, { stroke: "#8a6a3a" })); text(p, 0, 36, "฿", { "font-size": 60, "font-weight": 800, fill: INK }); },
      trophy(p, o) { const c = o.color || "#ffcf3a"; path(p, "M -50 -50 Q -86 -50 -78 -14 Q -72 6 -42 10", "none", OL(11)); path(p, "M 50 -50 Q 86 -50 78 -14 Q 72 6 42 10", "none", OL(11)); path(p, "M -50 -50 Q -86 -50 -78 -14 Q -72 6 -42 10", "none", { stroke: c, "stroke-width": 5 }); path(p, "M 50 -50 Q 86 -50 78 -14 Q 72 6 42 10", "none", { stroke: c, "stroke-width": 5 }); path(p, "M -50 -66 L 50 -66 L 40 -8 Q 30 26 0 30 Q -30 26 -40 -8 Z", c, OL()); rect(p, -9, 28, 18, 24, c, OL(4)); rect(p, -38, 50, 76, 22, "#8a5a2e", OL(LW, { rx: 4 })); path(p, "M 0 -52 L 7 -34 L 26 -34 L 11 -22 L 17 -4 L 0 -15 L -17 -4 L -11 -22 L -26 -34 L -7 -34 Z", "#fff", OL(2.5)); },
      key(p, o) { const c = o.color || "#ffcf3a"; circle(p, -48, 0, 26, "none", { stroke: INK, "stroke-width": 24 }); circle(p, -48, 0, 26, "none", { stroke: c, "stroke-width": 13 }); rect(p, -24, -7, 104, 14, c, OL(4, { rx: 4 })); rect(p, 52, 7, 13, 22, c, OL(4)); rect(p, 72, 7, 13, 14, c, OL(4)); },
      lock(p, o) { path(p, "M -28 -8 L -28 -42 A 28 28 0 0 1 28 -42 L 28 -8", "none", OL(15)); path(p, "M -28 -8 L -28 -42 A 28 28 0 0 1 28 -42 L 28 -8", "none", { stroke: "#9aa1a9", "stroke-width": 7 }); rect(p, -46, -12, 92, 72, o.color || "#e6b422", OL(LW, { rx: 10 })); circle(p, 0, 18, 9, INK); rect(p, -4, 22, 8, 22, INK, { rx: 3 }); },
      cat(p, o) { const c = o.color || "#f0a64a"; path(p, "M 40 40 Q 100 30 92 -24 Q 88 -40 74 -34", "none", OL(14)); path(p, "M 40 40 Q 100 30 92 -24 Q 88 -40 74 -34", "none", { stroke: c, "stroke-width": 8, "stroke-linecap": "round" }); ellipse(p, 0, 26, 46, 50, c, OL()); [-1, 1].forEach((s) => path(p, `M ${s * 18} -58 L ${s * 38} -92 L ${s * 46} -52 Z`, c, OL(4.5))); circle(p, 0, -32, 40, c, OL()); [-14, 14].forEach((x) => ellipse(p, x, -34, 4.5, 6, INK)); path(p, "M -5 -22 L 5 -22 L 0 -15 Z", PINK, OL(2.5)); [[-1], [1]].forEach(([s]) => { line(p, s * 12, -18, s * 44, -24, INK, 2.5); line(p, s * 12, -14, s * 44, -10, INK, 2.5); }); [-20, 0, 20].forEach((x) => line(p, x, 44, x, 64, shade(c, 0.78), 5)); },
    };
    // ----- money / habit props (flat spot colours, marker outline) -----
    Object.assign(PR, {
      jar(p, o) {   // glass jar of green banknotes; api.fill(f 0..1) shows the notes from the bottom up
        const notes = []; const N = 10;
        path(p, "M -62 -78 L 62 -78 Q 74 -78 74 -64 L 74 58 Q 74 82 50 82 L -50 82 Q -74 82 -74 58 L -74 -64 Q -74 -78 -62 -78 Z", "#eef7f7", OL());
        for (let i = 0; i < N; i++) { const r = ((i * 37) % 30) - 15, x = (((i * 53) % 60) - 30), y = 56 - i * 11; const n = g(p, { display: "none" }); tf(n, x, y, r); rect(n, -34, -12, 68, 28, GRN, OL(3.5, { rx: 4 })); circle(n, 0, 2, 8, GRN2, { stroke: INK, "stroke-width": 2.5 }); notes.push(n); }
        rect(p, -70, -104, 140, 28, "#d9a35e", OL(LW, { rx: 8 })); line(p, -50, -50, -50, 40, "#fff", 6, { opacity: 0.85 });
        return { fill(f) { const k = Math.round(clamp(f) * N); notes.forEach((n, i) => show(n, i < k)); } };
      },
      cash(p, o) { const n = o.n || 3; for (let i = 0; i < n; i++) { const y = -i * 22; rect(p, -64, y - 22, 128, 30, GRN, OL(4.5, { rx: 5 })); circle(p, 0, y - 7, 9, GRN2, { stroke: INK, "stroke-width": 3 }); line(p, -50, y - 14, -38, y - 14, INK, 3); line(p, 38, y, 50, y, INK, 3); } rect(p, -22, -(n - 1) * 22 - 26, 44, 38, "#f4e9c8", OL(3.5)); },
      coin(p, o) { circle(p, 0, 0, 44, "#f3c53b", OL()); circle(p, 0, 0, 31, "none", OL(3.5, { opacity: 0.7 })); text(p, 0, 15, "฿", { "font-size": 46, "font-weight": 800, fill: INK }); },
      piggy(p, o) {
        const c = o.color || "#f6a5b3";
        path(p, "M 70 -10 Q 96 -26 88 -52 Q 80 -62 70 -52", "none", OL(5)); rect(p, -48, 40, 26, 44, c, OL(LW, { rx: 8 })); rect(p, 22, 40, 26, 44, c, OL(LW, { rx: 8 }));
        ellipse(p, 0, 0, 86, 62, c, OL()); path(p, "M -54 -50 L -40 -86 L -16 -56 Z", c, OL(LW)); ellipse(p, -88, 8, 26, 22, shade(c, 0.95), OL(LW)); circle(p, -94, 4, 4, INK); circle(p, -82, 4, 4, INK); circle(p, -44, -18, 6, INK); line(p, -22, -60, 22, -60, INK, 6);
      },
      wallcal(p, o) {   // wall calendar; api.ticks(n) puts n ticks in the grid
        const cols = 5, rows = 4, cw = 36, ch = 34, x0 = -90, y0 = -34, ticks = [];
        path(p, "M 0 -112 L 10 -128 L -10 -128 Z", "none", OL(4)); rect(p, -100, -112, 200, 222, "#fff", OL(LW, { rx: 8 })); rect(p, -100, -112, 200, 40, RED, OL(LW, { rx: 8 })); rect(p, -100, -92, 200, 20, RED);
        for (let r = 0; r <= rows; r++) line(p, x0, y0 + r * ch, x0 + cols * cw, y0 + r * ch, "#9a9a9a", 2.2); for (let c2 = 0; c2 <= cols; c2++) line(p, x0 + c2 * cw, y0, x0 + c2 * cw, y0 + rows * ch, "#9a9a9a", 2.2);
        for (let i = 0; i < cols * rows; i++) { const cx = x0 + (i % cols) * cw + cw / 2, cy = y0 + Math.floor(i / cols) * ch + ch / 2; const tk = path(p, `M ${cx - 11} ${cy} L ${cx - 3} ${cy + 10} L ${cx + 12} ${cy - 11}`, "none", OL(5, { stroke: GRN })); show(tk, false); ticks.push(tk); }
        return { ticks(n) { const k = Math.floor(n); ticks.forEach((tk, i) => show(tk, i < k)); } };
      },
      yearchip(p, o) { const w = 250; rect(p, -w / 2, -46, w, 92, "#fff", OL(5, { rx: 22 })); rect(p, -w / 2 + 16, -30, 56, 60, "#fff", OL(4, { rx: 8 })); rect(p, -w / 2 + 16, -30, 56, 18, RED, OL(4, { rx: 6 })); [0, 1, 2].forEach((i) => line(p, -w / 2 + 26, -2 + i * 11, -w / 2 + 46, -2 + i * 11, "#9a9a9a", 3)); text(p, 28, 16, o.label || "1 YEAR", { "font-size": 46, "font-weight": 800, fill: INK }); },
      desk(p, o) {   // wooden school desk seen from the front-side: top slab, drawer box, two legs
        path(p, "M -130 -40 L 150 -40 L 120 -4 L -160 -4 Z", "#dcaa6c", OL()); rect(p, -160, -4, 280, 18, WOOD, OL(LW, { rx: 4 }));
        line(p, -130, 14, -130, 150, INK, 9); line(p, 96, 14, 96, 150, INK, 9); rect(p, 20, 14, 76, 50, "#b9824a", OL(4.5, { rx: 4 })); circle(p, 58, 40, 5, INK);
      },
      coffee(p, o) {   // takeaway cup with a card sleeve and steam
        path(p, "M -34 -52 L 34 -52 L 26 46 Q 0 54 -26 46 Z", "#fff", OL()); path(p, "M -31 -22 L 31 -22 L 28 14 L -28 14 Z", "#c98f52", OL(4)); rect(p, -42, -66, 84, 18, "#f2ece0", OL(5, { rx: 7 }));
        const st = [-14, 10].map((x) => path(p, `M ${x} -78 q -9 -12 0 -24 q 9 -12 0 -24`, "none", OL(4, { stroke: "#9aa0a6" })));
        return { tick(t) { st.forEach((s, i) => { tf(s, 0, -((t * 12 + i * 8) % 16)); s.setAttribute("opacity", 0.5 + 0.35 * Math.sin(t * 3 + i)); }); } };
      },
      snack(p, o) { path(p, "M -48 -64 L 48 -64 L 56 62 L -56 62 Z", "#f0b429", OL()); path(p, "M -48 -64 l 8 -10 l 8 10 l 8 -10 l 8 10 l 8 -10 l 8 10 l 8 -10 l 8 10 l 8 -10 l 8 10", "none", OL(5)); circle(p, 0, -2, 22, RED, OL(4)); },
      arrowdown(p, o) { path(p, "M -34 -80 L 34 -80 L 34 -6 L 70 -6 L 0 80 L -70 -6 L -34 -6 Z", RED, OL()); },
      arrowup(p, o) { path(p, "M -34 80 L 34 80 L 34 6 L 70 6 L 0 -80 L -70 6 L -34 6 Z", GRN, OL()); },
      splitline(p, o) {   // vertical divider with a red cross (left, bad) and a green tick (right, good) at the top; spans y -590..160 around its origin (origin y 1250 → line y 660–1410)
        path(p, "M 0 -590 Q 6 -300 -2 -80 T 0 160", "none", OL(5, { "stroke-dasharray": "26 18" }));
        circle(p, -150, -640, 46, "#fff", OL(5)); path(p, "M -170 -660 L -130 -620 M -130 -660 L -170 -620", "none", OL(9, { stroke: RED }));
        circle(p, 150, -640, 46, "#fff", OL(5)); path(p, "M 126 -640 L 144 -620 L 178 -664", "none", OL(9, { stroke: GRN }));
      },
    });
    // big hand-lettered number that counts up: const n = K.num(S.pop, { x:540, y:760, size:170 }); n.show(t, t0, { from:0, to:3650, dur:1.4, prefix:"$", suffix:"" })
    const num = (parent, o = {}) => {
      const outer = g(parent, { display: "none" }), inner = g(outer), tx = text(inner, 0, 0, "", { "font-size": o.size || 170, "font-weight": 900, fill: o.color || GRN, stroke: INK, "stroke-width": (o.size || 170) / 16, "paint-order": "stroke", "stroke-linejoin": "round" });
      return { g: outer, show(t, t0, a = {}) {
        const u = (t - t0) / 0.38; if (u < 0) { show(outer, false); return this; } show(outer, true);
        const v = Math.round(lerp(a.from ?? 0, a.to ?? 0, easeOut((t - t0) / (a.dur ?? 1.4))));
        tx.textContent = (a.prefix ?? o.prefix ?? "") + v.toLocaleString("en-US") + (a.suffix ?? o.suffix ?? "");
        tf(outer, o.x ?? 540, o.y ?? 800, o.rot ?? -2, backOut(u, 1.4)); return this; } };
    };
    // ---------- art: the user's OWN drawings (assets/user/<name>.svg made with add_svg, or .png from add_asset) ----------
    //   const a = K.prop(S.pop, "art", { src: "assets/user/stall.svg", x: 760, y: 1300, h: 420, depth: "back", at: atW("a1", "word"), out: end("a2") });   // an object in the world (y = its base); K.art(S.pop, {...}) is the same call
    //   upd.shot = (t) => { a.pop(t); };                          // pop(t) takes at / out from the options (or a.pop(t, t0, { out }) like any prop); a.static() = always there
    //   K.scene("shop", { bg: "sand", art: "assets/user/shop-bg.svg" })   // a whole backdrop (1080x1920), or art: { src, fit: "cover|contain", x, y, s }
    // Always drawn through <image href> (an image runs no script and loads nothing); the file is read from the project folder (same place as every other asset), sizes come
    // from the file when it has loaded. A wrong option does NOT stop the clip: a dark-red card with the sentence (and a "did you mean") is drawn over the picture, so preview_frame shows it; a missing file shows a red dashed box.
    const ART = { dims: {}, state: {}, subs: {} };
    const ART_SRC = /^assets\/user\/[a-z0-9_-]{1,40}\.(?:svg|png)$/;
    const ART_KEYS = { prop: ["src", "x", "y", "w", "h", "s", "rot", "flip", "anchor", "at", "out", "depth", "wig"], scene: ["src", "fit", "x", "y", "s"] };
    const ART_ALIAS = { width: "w", height: "h", scale: "s", size: "s", rotate: "rot", rotation: "rot", angle: "rot", mirror: "flip", file: "src", path: "src", url: "src", image: "src", name: "src", start: "at", end: "out", until: "out", layer: "depth", z: "depth", position: "anchor", pos: "anchor", cover: "fit" };
    // errors are drawn, not thrown (a thrown error leaves a blank picture and the author sees nothing): a dark-red card over the whole picture, kept until the scenes are fixed
    const artIssues = [];
    const artReport = (msg) => {
      artIssues.push(msg); if (typeof console !== "undefined") console.error("art: " + msg);
      const old = svg.querySelector("#art-err"); if (old) old.remove();
      const c = el("g", { id: "art-err" }, svg), rows = [];
      artIssues.slice(0, 5).forEach((m) => { let row = ""; m.split(" ").forEach((w) => { if ((row + " " + w).length > 44) { rows.push(row); row = w; } else row = row ? row + " " + w : w; }); rows.push(row, ""); });
      rect(c, 50, 690, W - 100, 150 + rows.length * 40, "#7a1018", { stroke: "#fff", "stroke-width": 6, rx: 18 });
      text(c, 90, 760, `art: ${artIssues.length} problem${artIssues.length > 1 ? "s" : ""}`, { "font-size": 34, "font-weight": 800, fill: "#ffd23f", "text-anchor": "start" });
      rows.forEach((r, i) => text(c, 90, 820 + i * 40, r, { "font-size": 30, "font-weight": 600, fill: "#fff", "text-anchor": "start" }));
    };
    const artDist = (a, b) => { const d = Array.from({ length: a.length + 1 }, (_, i) => [i]); for (let j = 1; j <= b.length; j++) d[0][j] = j; for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); return d[a.length][b.length]; };
    const artCheck = (kind, o, where) => {
      const bad = [], keys = ART_KEYS[kind];
      if (!o || typeof o !== "object" || Array.isArray(o)) { artReport(`${where}: give an options object, for example { src: "assets/user/name.svg" }`); return false; }
      for (const k in o) if (!keys.includes(k)) { const near = ART_ALIAS[k] && keys.includes(ART_ALIAS[k]) ? ART_ALIAS[k] : keys.filter((c) => artDist(k.toLowerCase(), c) <= 2).sort((a, b) => artDist(k, a) - artDist(k, b))[0] || (ART_ALIAS[Object.keys(ART_ALIAS).find((a) => artDist(k.toLowerCase(), a) <= 2)] || ""); bad.push(`unknown option "${k}"${near ? ` (did you mean "${near}"?)` : ""}; allowed: ${keys.join(" ")}`); }
      const src = o.src;
      if (typeof src !== "string" || !src) bad.push('src is required: "assets/user/<name>.svg" (draw it with add_svg) or .png (add_asset)');
      else if (!ART_SRC.test(src)) { const base = src.split("/").pop().replace(/\.[^.]*$/, "").toLowerCase().replace(/[^a-z0-9_-]+/g, "-").slice(0, 40) || "name"; bad.push(`src "${src}" is not allowed: only assets/user/<name>.svg or .png, name = lowercase letters, digits, - or _ (did you mean "assets/user/${base}.svg"?)`); }
      const num = (k, lo, hi) => { if (o[k] != null && !(typeof o[k] === "number" && isFinite(o[k]) && o[k] >= lo && o[k] <= hi)) bad.push(`${k} must be a number from ${lo} to ${hi} (got ${JSON.stringify(o[k])})`); };
      const one = (k, list) => { if (o[k] != null && !list.includes(o[k])) { const m = typeof o[k] === "string" && list.find((c) => artDist(o[k].toLowerCase(), c) <= 2); bad.push(`${k} must be one of ${list.join(" | ")} (got ${JSON.stringify(o[k])})${m ? ` (did you mean "${m}"?)` : ""}`); } };
      if (kind === "prop") { num("x", -600, 1700); num("y", -600, 2500); num("w", 10, 3000); num("h", 10, 3000); num("s", 0.05, 10); num("rot", -720, 720); num("at", 0, 3600); num("out", 0, 3600); one("anchor", ["feet", "center", "top"]); one("depth", ["back", "front", "over"]); if (o.at != null && o.out != null && o.out <= o.at) bad.push(`out (${o.out}) must be later than at (${o.at})`); }
      else { num("x", -1000, 1000); num("y", -1000, 1000); num("s", 0.5, 3); one("fit", ["cover", "contain"]); }
      if (bad.length) { artReport(`${where}: ${bad.join("; ")}`); return false; }
      return true;
    };
    const artLoad = (src) => {
      if (src in ART.state || typeof Image === "undefined") return;
      ART.state[src] = "loading";
      const im = new Image(), run = () => (ART.subs[src] || []).forEach((f) => f());
      im.onload = () => { ART.state[src] = "ok"; ART.dims[src] = [im.naturalWidth || 0, im.naturalHeight || 0]; run(); };
      im.onerror = () => { ART.state[src] = "bad"; run(); };
      im.src = src;
    };
    const artMiss = (p, src, w, h, x, y) => { const m = g(p, { display: "none" }); rect(m, x, y, w, h, "none", { stroke: "#d9202b", "stroke-width": 6, "stroke-dasharray": "22 14" }); text(m, x + w / 2, y + h / 2, "missing " + src, { "font-size": 30, "font-weight": 700, fill: "#d9202b" }); return m; };
    PR.art = (p, o) => {
      if (!artCheck("prop", o, "K.art")) return {};
      artLoad(o.src);
      const an = o.anchor || (o.depth === "over" ? "center" : "feet"), root = g(p, o.flip ? { transform: "scale(-1 1)" } : {}), im = el("image", { href: o.src }, root), miss = artMiss(root, o.src, 600, 600, -300, -600);
      const layout = () => {
        const d = ART.dims[o.src], ar = d && d[0] > 0 && d[1] > 0 ? d[0] / d[1] : 1;
        let w = +o.w || 0, h = +o.h || 0;
        if (w && !h) h = w / ar; else if (h && !w) w = h * ar; else if (!w && !h) { if (ar >= 1) { w = 600; h = 600 / ar; } else { h = 600; w = 600 * ar; } }
        const y = an === "feet" ? -h : an === "center" ? -h / 2 : 0;
        set(im, { x: -w / 2, y, width: w, height: h, preserveAspectRatio: `xMid${an === "feet" ? "Max" : an === "center" ? "Mid" : "Min"} meet` });
        const bad = ART.state[o.src] === "bad"; show(im, !bad); show(miss, bad);
        set(miss.firstChild, { x: -w / 2, y, width: w, height: h }); set(miss.lastChild, { x: 0, y: y + h / 2 });
      };
      (ART.subs[o.src] ||= []).push(layout); layout();
      return { layout };
    };
    const artHost = (parent, o) => { const S = parent && parent.__S; return !S ? parent : o.depth === "back" ? S.back : o.depth === "front" ? S.front : o.depth === "over" ? S.over : parent; };
    // a whole backdrop for a scene (K.scene(id, { art })): drawn over the paper colour, under the ground / characters; the camera does not move it
    const sceneArt = (S, a) => {
      const o = typeof a === "string" ? { src: a } : a;
      if (!artCheck("scene", o, `K.scene("${S.id}", { art })`)) return null;
      artLoad(o.src);
      const holder = g(S.bg, { transform: `translate(${W / 2 + (o.x || 0)} ${H / 2 + (o.y || 0)}) scale(${o.s || 1}) translate(${-W / 2} ${-H / 2})` }), im = el("image", { href: o.src, x: 0, y: 0, width: W, height: H, preserveAspectRatio: o.fit === "contain" ? "xMidYMid meet" : "xMidYMid slice" }, holder), miss = artMiss(holder, o.src, W - 120, 420, 60, 300);
      const upd = () => { const bad = ART.state[o.src] === "bad"; show(im, !bad); show(miss, bad); };
      (ART.subs[o.src] ||= []).push(upd); upd();
      return holder;
    };
    const ALIAS = { "coffee-mug": "mug", "sign-board": "signboard", "money-bag": "moneybag", "hard-hat": "hardhat", "calendar-ticks": "wallcal", "money-jar": "jar", "cash-stack": "cash", "down": "arrowdown", "up": "arrowup", "year": "yearchip" };
    const prop = (parent, name, o = {}) => {
      name = ALIAS[name] || name;
      if (!PR[name]) throw new Error(`no prop "${name}"`);
      const outer = g(name === "art" ? artHost(parent, o) : parent, { display: "none" }), inner = g(outer);
      const api = PR[name](inner, o) || {};
      const P = { g: outer, api, x: o.x || 0, y: o.y || 0, s: o.s || 1, rot: o.rot || 0 };
      P.set = (a = {}) => { Object.assign(P, a); tf(outer, P.x, P.y, P.rot, P.s); return P; };
      // pop(t, t0, { dur, wig, out, dx, dy }) — hidden before t0, scales in with back-ease, wiggles; `out` = time it pops away
      P.pop = (t, t0, po = {}) => {
        if (t0 == null) t0 = o.at ?? 0; if (po.out == null && o.out != null) po = { ...po, out: o.out };   // K.art: at / out from its options
        const dur = po.dur || 0.42, u = (t - t0) / dur;
        let on = u >= 0, k = backOut(u);
        if (po.out != null && t > po.out) { const v = (t - po.out) / 0.22; k *= 1 - easeIn(v); if (v >= 1) on = false; }
        show(outer, on);
        if (!on) return P;
        const wig = po.wig === false || (po.wig == null && name === "art" && o.wig !== true) ? 0 : 3.5 * Math.sin((t - t0) * 6) * ramp(t, t0 + dur, t0 + dur + 0.35) * (1 - ramp(t, t0 + 2.5, t0 + 4));
        tf(outer, P.x + (po.dx || 0), P.y + (po.dy || 0) + (po.bob ? po.bob * Math.sin(t * 2.4) : 0), P.rot + wig, P.s * k);
        if (api.tick) api.tick(t);
        return P;
      };
      P.on = (v = true) => { show(outer, v); return P; };   // always-visible set dressing (no pop): p.static()
      P.static = () => P.set().on();
      P.set();
      return P;
    };

    // ---------- bar chart (illustrative heights only) ----------
    // K.bars(parent, { x, y(baseline), w, h(max), values:[0..1], colors, gap }) → .grow(t, t0, dur, stagger)
    const bars = (parent, o = {}) => {
      const { x = 200, y = 1100, w = 150, h = 380, values = [0.3, 0.6, 1], colors = ["#c9c9c9", BLUE, RED], gap = 40 } = o;
      const e = g(parent), total = values.length * w + (values.length - 1) * gap, x0 = x - total / 2;
      const rs = values.map((v, i) => rect(e, x0 + i * (w + gap), y, w, 0, colors[i % colors.length], OL(LW)));
      line(e, x0 - 30, y, x0 + total + 30, y, INK, LW);
      const B = { g: e, grow(t, t0, dur = 0.8, stag = 0.35) { show(e, t >= t0 - 0.02); values.forEach((v, i) => { const f = easeOut((t - t0 - i * stag) / dur) * v, hh = h * f; set(rs[i], { y: y - hh, height: Math.max(0, hh) }); }); return B; } };
      return B;
    };

    // ---------- chips: white rounded boxes with a black outline, red key words ([like this]), top area y≈270–650 ----------
    // K.chip(layerEl, { lines:["…[red]…", …], num: 1, big: false, top: 270 }) → c.show(tl, [t0, t1, …], hideAt) — one pop-in time per line
    const chip = (layer, o = {}) => {
      const box = document.createElement("div"); box.className = "chips"; if (o.top != null) box.style.top = `${o.top}px`; layer.appendChild(box);
      const html = (s) => String(s).replace(/\[([^\]]+)\]/g, '<span class="r">$1</span>');
      const items = (o.lines || []).map((s, i) => {
        const d = document.createElement("div"); d.className = "chip" + (o.big ? " big" : "") + (o.small ? " small" : "");
        d.innerHTML = (o.num != null && i === 0 ? `<span class="no">${o.num}</span>` : "") + `<span class="tx">${html(s)}</span>`;
        box.appendChild(d); return d;
      });
      return { el: box, items, show(tl, ats, hideAt) {
        items.forEach((d, i) => tl.fromTo(d, { opacity: 0, scale: 0.7, y: -16, transformOrigin: "50% 50%" }, { opacity: 1, scale: 1, y: 0, duration: 0.34, ease: "back.out(2.2)" }, Array.isArray(ats) ? ats[i] : ats + i * 0.5));
        // landing rule (docs/22-pacing.md): a chip must stay ≥ 0.6 + 0.08 × chars seconds
        if (hideAt != null) items.forEach((d, i) => { const at0 = Array.isArray(ats) ? ats[i] : ats + i * 0.5, n = [...d.textContent.replace(/\s/g, "")].length, need = 0.6 + 0.08 * n; if (hideAt + 0.2 - at0 < need) console.warn(`[stickman] chip "${d.textContent}" stays ${(hideAt + 0.2 - at0).toFixed(2)}s, needs ${need.toFixed(2)}s`); });
        if (hideAt != null) tl.fromTo(box, { opacity: 1 }, { opacity: 0, duration: 0.18, ease: "power1.in", immediateRender: false }, hideAt);
      } };
    };

    // ---------- speech bubbles (Thai, Kanit 700; [red] key words) ----------
    // const sp = K.speech(S.pop, { text:"สวัสดี\nวันนี้ไง", x:540, y:760, tail:[tx,ty], kind:"say|think|shout", size:44 })
    // sp.pop(t, t0, { out, dur }) pops in (back-ease, tail tip is the pivot) · sp.aim(tx,ty) re-aims the tail (e.g. man.headAt()) · sp.set({x,y})
    // Create bubbles AFTER the characters so they draw on top. Keep them inside y 250–1650 and out of the subtitle band.
    const COMB = /[ัิ-ฺ็-๎]/;
    const textW = (s, size) => { let w = 0; for (const ch of s) w += COMB.test(ch) ? 0 : ch === " " ? 0.3 : /[฀-๿]/.test(ch) ? 0.54 : /[A-Z0-9]/.test(ch) ? 0.64 : 0.54; return w * size; };
    const speech = (parent, o = {}) => {
      const size = o.size || 44, lh = size * 1.32, kind = o.kind || "say", fill = o.fill || "#fff";
      const lines = String(o.text ?? "").split("\n"), tw = Math.max(...lines.map((l) => textW(l.replace(/\[([^\]]+)\]/g, "$1"), size)));
      const w = Math.max(o.minW || 150, tw + 88), h = lines.length * lh + 40;
      const outer = g(parent, { display: "none" }), inner = g(outer);
      const tailG = g(inner), shape = g(inner), txt = g(inner);
      const P = { g: outer, w, h, x: o.x ?? 540, y: o.y ?? 800, tip: [0, h / 2], on: false };
      if (kind === "think") ellipse(shape, 0, 0, w / 2 + 12, h / 2 + 8, fill, OL());
      else if (kind === "shout") { const n = 16, rx = w / 2 + 34, ry = h / 2 + 30, pts = []; for (let i = 0; i < n * 2; i++) { const a = (i / (n * 2)) * Math.PI * 2, r = i % 2 ? 0.8 : 1; pts.push(`${(Math.cos(a) * rx * r).toFixed(1)} ${(Math.sin(a) * ry * r).toFixed(1)}`); } path(shape, `M ${pts.join(" L ")} Z`, fill, OL()); }
      else rect(shape, -w / 2, -h / 2, w, h, fill, OL(LW, { rx: Math.min(34, h / 2) }));
      lines.forEach((s, i) => { const e = el("text", { x: 0, y: -h / 2 + 20 + lh * (i + 0.76), "font-family": "Kanit, sans-serif", "text-anchor": "middle", "font-size": size, "font-weight": 700, fill: INK }, txt); s.split(/(\[[^\]]+\])/).filter(Boolean).forEach((seg) => { const ts = el("tspan", seg[0] === "[" ? { fill: o.hl || RED } : {}, e); ts.textContent = seg[0] === "[" ? seg.slice(1, -1) : seg; }); });
      const tailEl = kind === "think" ? [0, 1, 2].map((i) => circle(tailG, 0, 0, 0, fill, OL(4))) : path(tailG, "", fill, OL());
      // aim the tail at a canvas point (tx, ty)
      P.aim = (tx, ty) => {
        const dx = tx - P.x, dy = ty - P.y, sgn = dy >= 0 ? 1 : -1;
        if (kind === "think") { const e = [Math.max(-w / 3, Math.min(w / 3, dx * 0.3)), sgn * (h / 2 + 6)]; tailEl.forEach((c2, i) => { const f = [0.2, 0.46, 0.72][i]; set(c2, { cx: e[0] + (dx - e[0]) * f, cy: e[1] + (dy - e[1]) * f, r: [15, 11, 7.5][i] }); }); P.tip = [dx * 0.72, dy * 0.72]; return P; }
        const bx = Math.max(-w / 2 + 62, Math.min(w / 2 - 62, dx * 0.35)), ey = sgn * (h / 2 + (kind === "shout" ? 14 : 0)), L = Math.hypot(dx - bx, dy - ey) || 1, tx2 = dx - ((dx - bx) / L) * 12, ty2 = dy - ((dy - ey) / L) * 12;
        set(tailEl, { d: `M ${bx - 26} ${ey - sgn * 12} L ${tx2} ${ty2} L ${bx + 26} ${ey - sgn * 12} Z` }); P.tip = [tx2, ty2]; return P;
      };
      P.set = (a = {}) => { Object.assign(P, a); if (P.on) tf(outer, P.x, P.y); return P; };
      P.pop = (t, t0, po = {}) => {
        const dur = po.dur || 0.38, u = (t - t0) / dur; let on = u >= 0, kk = backOut(u, 1.5);
        if (po.out != null && t > po.out) { const v = (t - po.out) / 0.18; kk *= 1 - easeIn(v); if (v >= 1) on = false; }
        show(outer, on); P.on = on; if (!on) return P;
        const [px, py] = P.tip;
        outer.setAttribute("transform", `translate(${P.x} ${P.y + (po.bob === false ? 0 : 3 * Math.sin(t * 2.1 + P.x))}) translate(${px} ${py}) scale(${kk}) translate(${-px} ${-py})`);
        return P;
      };
      if (o.tail) P.aim(o.tail[0], o.tail[1]); else P.aim(P.x, P.y + 300);
      return P;
    };

    // ---------- staging several characters: K.stage(S, [{ who, x, y?, s?, to?, flip?, pose?, face?, ov?, talk? }], t) ----------
    // who = a man · to = x the character looks toward (sets flip) · talk = true | [t0,t1] (mouth flaps while talking) · y defaults to S.floor or 1410, s to 1.05
    const stage = (S, list, t) => {
      list.forEach((e) => {
        const flip = e.to != null ? (e.to >= e.x ? 1 : -1) : e.flip ?? 1, tk = Array.isArray(e.talk) ? t >= e.talk[0] && t < e.talk[1] : !!e.talk;
        e.who.at(e.x, e.y ?? (S && S.floor) ?? 1410, e.s ?? 1.05, flip).face(e.face || "neutral").pose(e.pose || "stand", t, tk ? { ...e.ov, talk: 1 } : e.ov);
      });
      return list.map((e) => e.who.headAt());
    };

    return { svg, W, H, INK, RED, YEL, BLUE, GREEN, LW, el, g, rect, circle, ellipse, path, line, text, glyph, tf, set, OL, defs,
      clamp, ease, easeOut, easeIn, backOut, ramp, lerp, slide, fmtTime, rnd,
      scene, scenes, show: showScene, plate, plateOr, num, sketchTick, GRN, WOOD, HOOD, camera, enter, cuts, sun, cloud, moon, stars,
      man, prop, art: (parent, o) => prop(parent, "art", o), ART, props: Object.keys(PR), bars, chip, speech, stage, cast: CAST };
  };
  StickKit.cast = CAST;
  StickKit.castNames = Object.keys(CAST);
  // drive the whole picture from one GSAP clock: update(t) is called on every seek
  StickKit.clock = (tl, total, update) => {
    const clock = { _t: -1, get t() { return this._t; }, set t(v) { this._t = v; update(v); } };
    tl.to(clock, { t: total, duration: total, ease: "none" }, 0);
    clock.t = 0;
    return clock;
  };
})();
// genhaha:ba95890b09fd
