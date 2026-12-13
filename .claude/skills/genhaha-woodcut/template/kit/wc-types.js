// wc-types.js — scene types (layouts) of the woodcut kit, usable from data only: shot = { type: "<name>", …type params, pieces: [ … ] }.
// A type turns a few parameters into a list of items (pieces and carved text) that the engine draws; the shot's own `pieces` are added after them.
// K.TYPES[name] = { p: { param: "n" | "s" | "b" | [enum] | "list" }, doc, plan(shot) -> items }. Pure functions, no DOM.
(function (K) {
  const T = {}, lines = (t) => String(t || "").split("\n");

  T.free = { p: {}, doc: "no preset: only the shot's own `pieces` (full control)", plan: () => [] };

  T.landscape = { p: { sky: ["none", "moon", "crescent", "sun", "stars"], ground: ["none", "hills", "sea", "city"], horizon: "n", warm: "b", lines: "b", sx: "n", sy: "n", amp: "n" },
    doc: "establishing wide shot: carved sky strokes, an optional moon / sun / stars, and a ground band (hills, sea or city) at `horizon` (default y 1000); add trees, houses, boats in `pieces`",
    plan(sh) {
      const hz = sh.horizon ?? 1000, out = [];
      if (sh.lines !== false) out.push({ draw: "sky", x: 540, y: hz - 400, w: 940, h: 760, n: 36 });
      const sk = sh.sky || "none";
      if (sk === "stars" || sk === "moon" || sk === "crescent") out.push({ draw: "stars", x: 540, y: 420, w: 880, h: 360, n: sk === "stars" ? 46 : 20 });
      if (sk === "moon" || sk === "crescent") out.push({ draw: "moon", x: sh.sx ?? 760, y: sh.sy ?? 470, r: 118, phase: sk === "crescent" ? "crescent" : "full", warm: !!sh.warm });
      if (sk === "sun") out.push({ draw: "sun", x: sh.sx ?? 740, y: sh.sy ?? 620, r: 118, warm: sh.warm !== false });
      const g = sh.ground || "none";
      if (g === "hills") out.push({ draw: "hills", x: 540, y: hz, amp: sh.amp ?? 70, h: 480 });
      if (g === "sea") out.push({ draw: "sea", x: 540, y: hz, glow: !!sh.warm });
      if (g === "city") out.push({ draw: "city", x: 540, y: hz + 120, w: 1100, seed: 4 });
      return out;
    } };

  T.portrait = { p: { hero: "piece", light: ["rays", "rings", "none"], mood: ["calm", "grim", "smile"], warm: "b", s: "n", y: "n" },
    doc: "close portrait: ONE big piece (hero: mask, ghost, spirit, person, crowd, lantern, ...) at the centre with carved light behind it (rays or rings)",
    plan(sh) {
      const hero = sh.hero || "mask", s = sh.s ?? 2.5, y = sh.y ?? 1090, out = [];
      const ly = y - 360 * (s / 2.5);
      if (sh.light === "rings") out.push({ draw: "rings", x: 540, y: ly, n: 6, r0: 230 * (s / 2.5), step: 56, z: 2 });
      else if (sh.light !== "none") out.push({ draw: "rays", x: 540, y: ly, n: 90, len: 460, r0: 200 * (s / 2.5), warm: sh.warm ? 0.2 : 0, z: 2 });
      out.push({ draw: hero, x: 540, y, s, mood: sh.mood, warm: sh.warm, z: 8 });
      return out;
    } };

  T.burst = { p: { hero: "piece", s: "n", y: "n", n: "n", warm: "n" },
    doc: "reveal: a smaller hero (lantern, candle, door, window, fire, ghost, ...) in the lower middle with a huge burst of carved light cuts filling the plate",
    plan(sh) {
      const y = sh.y ?? 900, s = sh.s ?? 1.5;
      return [{ draw: "rays", x: 540, y: y - 150 * s, n: sh.n ?? 120, len: 900, r0: 70, core: 40, warm: sh.warm ?? 0.35, z: 2 }, { draw: sh.hero || "lantern", x: 540, y, s, lit: true, open: true, z: 9 }];
    } };

  T.plate = { p: { text: "s", sub: "s", ornament: ["frame", "rule", "none"], size: "n", color: ["cut", "accent"] },
    doc: "big caption plate: 1-3 lines of huge carved text (use \\n), an optional small line under it, inside a carved frame",
    plan(sh) {
      const ls = lines(sh.text), size = sh.size ?? (ls.length > 2 ? 120 : ls.length > 1 ? 150 : 190), n = ls.length, lh = size * 1.18, y0 = 700 - ((n - 1) * lh) / 2 - (sh.sub ? 50 : 0), out = [];
      if (sh.ornament !== "none" && sh.ornament !== "rule") out.push({ draw: "frame", x: 540, y: 720, w: 840, h: 940 });
      ls.forEach((l, i) => out.push({ text: l, x: 540, y: y0 + i * lh, size, color: sh.color || "cut", reg: true }));
      if (sh.sub) { const ys = y0 + n * lh + 20; out.push({ draw: "rule", x: 540, y: ys, w: 380 }); lines(sh.sub).forEach((l, i) => out.push({ text: l, x: 540, y: ys + 70 + i * 64, size: 52, color: "accent", weight: 600 })); }
      return out;
    } };

  T.timeline = { p: { marks: "marks", axis: "b" },
    doc: "vertical timeline: 2-5 marks { label, sub?, draw? (a piece shown small at the right), warm? } along a carved line; the last mark is in the accent plate",
    plan(sh) {
      const m = (sh.marks || []).slice(0, 5), n = Math.max(1, m.length), y0 = 400, y1 = 1130, gap = n > 1 ? (y1 - y0) / (n - 1) : 0, out = [];
      out.push({ draw: "line", x: 250, y: y0 - 70, dx: 0, dy: y1 - y0 + 140, w: 10 });
      m.forEach((k, i) => {
        const y = y0 + i * gap, last = i === n - 1;
        out.push({ draw: "dot", x: 250, y, r: 22, warm: last });
        out.push({ text: String(k.label ?? ""), x: 320, y: y - (k.sub ? 12 : 0), size: 86, align: "left", color: last ? "accent" : "cut" });
        if (k.sub) out.push({ text: String(k.sub), x: 322, y: y + 56, size: 44, align: "left", weight: 600, color: "cut" });
        if (k.draw) out.push({ draw: k.draw, x: 840, y: y + 70, s: k.s ?? 0.5, z: 8 });
      });
      return out;
    } };

  T.map = { p: { land: ["island", "coast", "river"], route: "pts", marks: "marks", compass: "b" },
    doc: "map-style plate: a carved landmass (island / coast / river), an optional dotted route [[x,y], …] and X marks { x, y, label? } with names, optionally a compass",
    plan(sh) {
      const out = [{ draw: "land", x: 540, y: 740, shape: sh.land || "island", w: 780, h: 820 }];
      if (sh.route) out.push({ draw: "route", x: 0, y: 0, pts: sh.route });
      (sh.marks || []).forEach((k) => { out.push({ draw: "mark", x: k.x, y: k.y, r: 26 }); if (k.label) out.push({ text: String(k.label), x: Math.min(k.x, 780), y: k.y + 64, size: 52, color: "cut", weight: 600 }); });
      if (sh.compass !== false) out.push({ draw: "compass", x: 190, y: 330, r: 56 });
      return out;
    } };

  T.quote = { p: { text: "s", by: "s", size: "n" },
    doc: "quote card: a big carved opening quotation mark, the quote in carved letters (break lines with \\n), the speaker or source in the accent plate under a rule",
    plan(sh) {
      const ls = lines(sh.text), size = sh.size ?? (ls.length > 4 ? 66 : ls.length > 2 ? 76 : 92), lh = size * 1.32, y0 = 640 - ((ls.length - 1) * lh) / 2 + 60, out = [{ draw: "quotemark", x: 540, y: y0 - size * 2.1 - 20 }];
      ls.forEach((l, i) => out.push({ text: l, x: 540, y: y0 + i * lh, size, color: "cut" }));
      if (sh.by) { const yb = y0 + ls.length * lh + 30; out.push({ draw: "rule", x: 540, y: yb, w: 300 }); out.push({ text: String(sh.by), x: 540, y: yb + 64, size: 52, weight: 600, color: "accent" }); }
      return out;
    } };

  T.split = { p: { a: "obj", b: "obj", vs: "s" },
    doc: "two pieces stacked, top and bottom, with a carved dividing line and a word between (a: { draw, label?, … } and b: { draw, label?, … }); good for before / after, two sides, two places",
    plan(sh) {
      const out = [], side = (o, base, lab) => { if (!o) return; const { label, ...r } = o; out.push({ s: 1.3, ...r, draw: o.draw, x: o.x ?? 540, y: o.y ?? base }); if (label) out.push({ text: String(label), x: 540, y: lab, size: 54, color: "cut", weight: 600 }); };
      side(sh.a, 640, 748); side(sh.b, 1170, 1262);
      out.push({ draw: "line", x: 120, y: 810, dx: 840, dy: 0, w: 8 });
      if (sh.vs) out.push({ text: String(sh.vs), x: 540, y: 830, size: 60, color: "accent" });
      return out;
    } };

  K.TYPES = T;
})((typeof window !== "undefined" ? (window.WCK = window.WCK || {}) : {}));
// genhaha:60dfda321e59
