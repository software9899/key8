// sk-art.js — Sketchbook scenery, buildings and people (templates/sketchbook). Everything is ink strokes (+ a faint sepia wash) drawn by sk-kit.js.
// Origins: ground items sit on y = their baseline; houses/trees/people have (x, y) = the bottom-centre. Sizes are pixels at s = 1 (a person is ≈ 190 px tall).
(function () {
  const { def, E, clamp, lerp, mulberry, el, set, PAL } = window.SK;

  // ---------- shared drawing helpers ----------
  /** a hanging bell with rope: origin = where the rope is tied (0,0). Returns an update(lt) that swings it. */
  function drawBell(H, g, o, s, ringAt, o2 = {}) {
    const swing = H.el("g", {}, g), ink = H.ink(g, o), P = { parent: swing };
    const col = PAL.ink;
    ink.line(0, 0, 0, 26 * s, { ...P, w: 2.2 });
    ink.poly([[-4 * s, 0], [4 * s, 0], [0, -6 * s]], true, { ...P, w: 2, fill: PAL.brown });   // little knot
    ink.curve([[-18 * s, 56 * s], [-17 * s, 40 * s], [-11 * s, 29 * s], [0, 26 * s], [11 * s, 29 * s], [17 * s, 40 * s], [18 * s, 56 * s]], { ...P, w: 3.2, amp: 0.8, fill: "#c9a34a", fop: 0.75 });
    ink.line(-24 * s, 58 * s, 24 * s, 58 * s, { ...P, w: 3.2, amp: 0.8 });
    ink.line(-9 * s, 38 * s, -6 * s, 52 * s, { ...P, w: 1.6, c: PAL.ink2 });   // highlight
    ink.ell(0, 63 * s, 4.2 * s, 4.2 * s, { ...P, w: 2.4, fill: PAL.ink2, fop: 0.8 });
    if (o2.tassel !== false) { ink.line(0, 67 * s, 1.5 * s, 82 * s, { ...P, w: 3.2, c: PAL.accent, dbl: false }); ink.line(1.5 * s, 82 * s, -2 * s, 88 * s, { ...P, w: 3.2, c: PAL.accent, dbl: false }); }
    return (lt) => {
      let a = 0;
      if (ringAt != null && lt > ringAt) { const d = lt - ringAt; a = 24 * Math.exp(-d * 0.9) * Math.sin(d * 13 + (o2.phase || 0)); }
      else a = 1.2 * Math.sin(lt * 1.6 + (o2.phase || 0));
      swing.setAttribute("transform", `rotate(${a.toFixed(2)} 0 0)`);
    };
  }

  /** door opening with a leaf swung inside. (x, y) = bottom-left of the opening. */
  function drawDoor(H, g, o, x, y, w, h, openAmt, lit) {
    const ink = H.ink(g, o);
    ink.rect(x, y - h, w, h, { w: 3, fill: lit ? "#f4cb74" : "#3a2a18", fop: lit ? 0.95 : 0.92 });
    const leafP = H.el("g", {}, g);
    const leafW = ink.wash("M0 0", "#8f6a3c", 0.95, { parent: leafP, dx: 0, dy: 0 }), leaf = ink.path("M0 0", { w: 3, parent: leafP, dbl: false });
    ink.line(x - 5, y - h - 5, x + w + 5, y - h - 5, { w: 3.2 });   // lintel
    ink.line(x - 5, y - h - 5, x - 5, y, { w: 3 }); ink.line(x + w + 5, y - h - 5, x + w + 5, y, { w: 3 });
    return (open) => {
      const lw = Math.max(5, w * (1 - 0.88 * open)), sk = open * h * 0.07;   // the leaf narrows in perspective as it swings in
      const d = `M${x} ${y - h} L${(x + lw).toFixed(1)} ${(y - h + sk).toFixed(1)} L${(x + lw).toFixed(1)} ${(y - sk).toFixed(1)} L${x} ${y}Z`;
      leaf.set(d); leafW.e.setAttribute("d", d);
    };
  }

  // ---------- sky ----------
  def("sky", (o, H, g) => {
    const kind = o.kind || "day", Wd = H.W, h = o.h ?? H.H * 0.7;
    const C = { day: ["#f6e8c4", "#ecd7a6"], dusk: ["#e2a972", "#f3dcaa"], night: ["#8a7458", "#bba683"], storm: ["#83725d", "#b7a684"], dawn: ["#f1d3a0", "#f6e8c4"] }[kind];
    el("rect", { x: -400, y: -400, width: Wd + 800, height: h + 400, fill: H.grad("sky" + kind + h, "linear", { x1: 0, y1: 0, x2: 0, y2: 1 }, [[0, C[0]], [1, C[1]]]), opacity: o.op ?? 0.9 }, g);
    const ink = H.ink(g, o), r = ink.r;
    if (o.sun) ink.ell(o.sun[0], o.sun[1], o.sun[2], o.sun[2], { w: 3, fill: "#f0c36a", fop: 0.85 });
    if (o.sun) for (let i = 0; i < 12; i++) { const a = (i / 12) * 6.28 + 0.2, r0 = o.sun[2] * 1.25, r1 = o.sun[2] * (1.5 + (i % 2) * 0.3); ink.line(o.sun[0] + Math.cos(a) * r0, o.sun[1] + Math.sin(a) * r0, o.sun[0] + Math.cos(a) * r1, o.sun[1] + Math.sin(a) * r1, { w: 2.4, dbl: false }); }
    if (o.moon) { const [mx, my, mr] = o.moon; ink.ell(mx, my, mr, mr, { w: 3, fill: "#f4dca0", fop: 0.95 }); ink.ell(mx - mr * 0.3, my - mr * 0.2, mr * 0.16, mr * 0.16, { w: 1.8, dbl: false }); ink.ell(mx + mr * 0.25, my + mr * 0.3, mr * 0.22, mr * 0.2, { w: 1.8, dbl: false }); }
    const clouds = [];
    for (let i = 0; i < (o.clouds ?? 3); i++) {
      const cg = el("g", {}, g), cw = 220 + r() * 150, cx = (i + 0.4 + r() * 0.4) * (Wd / (o.clouds ?? 3)), cy = 70 + r() * h * 0.28, kk = 4, base = [];
      const ci = H.ink(cg, { ...o, seed: (o.seed ?? 3) + i * 31 }), q = cw / kk;
      let d = `M${-cw / 2} 0`; for (let j = 0; j < kk; j++) d += `A${q * (0.62 + r() * 0.22)} ${q * (0.62 + r() * 0.22)} 0 0 1 ${-cw / 2 + (j + 1) * q} ${(r() - 0.5) * 8}`;
      d += `Q${0} ${14} ${-cw / 2} 0Z`;
      ci.wash(d, kind === "storm" || kind === "night" ? "#7a6850" : "#fbf1d6", kind === "storm" ? 0.8 : 0.7); ci.path(d, { w: 2.6 });
      clouds.push({ cg, cx, cy, sp: 6 + r() * 6 });
    }
    const birds = [];
    for (let i = 0; i < (o.birds ?? 0); i++) { const bx = 300 + r() * (Wd - 600), by = 80 + r() * 180, bs = 0.8 + r() * 0.6; ink.path(`M${bx - 14 * bs} ${by}Q${bx - 7 * bs} ${by - 10 * bs} ${bx} ${by}Q${bx + 7 * bs} ${by - 10 * bs} ${bx + 14 * bs} ${by}`, { w: 2.4 }); }
    if (kind === "night") for (let i = 0; i < (o.stars ?? 24); i++) { const sx = r() * Wd, sy = r() * h * 0.6, sz = 4 + r() * 5; ink.path(`M${sx - sz} ${sy}L${sx + sz} ${sy}M${sx} ${sy - sz}L${sx} ${sy + sz}`, { w: 1.8 }); }
    return (lt) => clouds.forEach((c) => c.cg.setAttribute("transform", `translate(${(c.cx + lt * c.sp * (o.drift ?? 1)).toFixed(1)} ${c.cy})`));
  }, { draw: 1.0 });

  // ---------- hills / ground / river ----------
  def("hills", (o, H, g) => {
    const ink = H.ink(g, o), Wd = H.W, y = 0, amp = o.amp ?? 70, pts = H.wave(-300, Wd + 300, y, amp, o.seed ?? 5, 40, o.freq ?? 1);
    const d = H.pl(pts) + `L${Wd + 340} ${y + (o.h ?? 400)}L-340 ${y + (o.h ?? 400)}Z`;
    ink.wash(d, o.color || "#cdb283", o.op ?? 0.7); ink.curve(pts, { w: 3, amp: 0.8 });
    const r = ink.r; let tick = ""; for (let i = 0; i < (o.ticks ?? 26); i++) { const p = pts[Math.floor(r() * (pts.length - 2)) + 1], l = 8 + r() * 12; tick += `M${(p[0] + 14).toFixed(0)} ${(p[1] + 14 + r() * 40).toFixed(0)}l${(-l * 0.6).toFixed(0)} ${(l).toFixed(0)}`; }
    ink.path(tick, { w: 1.8, op: 0.7 });
  }, { draw: 1.1 });

  def("ground", (o, H, g) => {
    const ink = H.ink(g, o), Wd = H.W, y = 0, hh = o.h ?? 400, r = ink.r, pts = H.wave(-300, Wd + 300, y, o.amp ?? 5, o.seed ?? 9, 60, 0.8);
    ink.wash(H.pl(pts) + `L${Wd + 340} ${y + hh}L-340 ${y + hh}Z`, o.color || "#dcc490", o.op ?? 0.75); ink.curve(pts, { w: 3.2, amp: 1.4 });
    let tuf = ""; for (let i = 0; i < (o.tufts ?? 24); i++) { const x = r() * (Wd + 400) - 200, yy = y + 22 + r() * (hh - 40) * (o.spread ?? 0.5), sz = 7 + r() * 9; tuf += `M${x.toFixed(0)} ${yy.toFixed(0)}l${-sz * 0.5} ${-sz}M${x.toFixed(0)} ${yy.toFixed(0)}l${sz * 0.1} ${-sz * 1.3}M${x.toFixed(0)} ${yy.toFixed(0)}l${sz * 0.6} ${-sz * 0.9}`; }
    ink.path(tuf, { w: 2.2 });
    for (let i = 0; i < (o.stones ?? 5); i++) ink.ell(r() * Wd, y + 30 + r() * hh * 0.35, 8 + r() * 10, 5 + r() * 4, { w: 2, fill: "#b79a68", fop: 0.5 });
  }, { draw: 1.0 });

  def("river", (o, H, g) => {
    const ink = H.ink(g, o), Wd = H.W, y = 0, hh = o.h ?? 200, r = ink.r, top = H.wave(-300, Wd + 300, y, o.amp ?? 8, o.seed ?? 4, 50, 0.7), bot = H.wave(-300, Wd + 300, y + hh, o.amp ?? 8, (o.seed ?? 4) + 2, 50, 0.7);
    ink.wash(H.pl(top) + H.pl(bot.slice().reverse()).replace("M", "L") + "Z", o.color || PAL.water, 0.75);
    ink.curve(top, { w: 3, amp: 1.2 }); ink.curve(bot, { w: 3, amp: 1.2 });
    const rows = o.rows ?? 6, flows = [];
    for (let i = 0; i < rows; i++) {
      const yy = y + hh * (0.16 + (i / rows) * 0.72), pts = H.wave(-300, Wd + 300, yy, 6 + r() * 4, 40 + i, 22, 2.4);
      flows.push(el("path", { d: H.pl(pts), fill: "none", stroke: PAL.ink2, "stroke-width": 2, "stroke-linecap": "round", "stroke-dasharray": `${50 + r() * 60} ${40 + r() * 70}`, opacity: 0.55 }, g));
    }
    const sp = o.flow ?? 26;
    return (lt, P) => flows.forEach((f, i) => { f.setAttribute("stroke-dashoffset", (-(lt * sp * (0.7 + (i % 3) * 0.3))).toFixed(1)); f.setAttribute("opacity", (0.55 * P).toFixed(2)); });
  }, { draw: 1.0 });

  // ---------- buildings ----------
  /** Riverside stilt house. (x,y) = bottom-centre of the posts. Options: w,h,st (stilt height), door (0 closed … 1 wide open, or {from,to,t0,t1}), lit, bell: {ring: time} | true, window */
  def("house", (o, H, g) => {
    const ink = H.ink(g, o), w = o.w ?? 220, h = o.h ?? 130, st = o.st ?? 70, yw = -st, rh = o.roof ?? h * 0.55, ov = 26, r = ink.r;
    if (st > 0) { for (const px of [-w * 0.42, -w * 0.14, w * 0.14, w * 0.42]) ink.line(px, yw + 2, px + (r() - 0.5) * 3, 0, { w: 4 }); ink.line(-w * 0.42, -st * 0.45, w * 0.14, -st * 0.2, { w: 2.4 }); ink.line(w * 0.14, -st * 0.45, -w * 0.14, -st * 0.2, { w: 2.4 }); }
    ink.rect(-w / 2, yw - h, w, h, { w: 3.4, fill: o.wall || "#d9bd88", fop: 0.8 });
    ink.hatch(-w / 2 + 2, yw - h + 2, w - 4, h - 4, { gap: 22, op: 0.35 });
    const roofPts = [[-w / 2 - ov, yw - h + 8], [-w * 0.12, yw - h - rh], [w * 0.12, yw - h - rh], [w / 2 + ov, yw - h + 8]];
    ink.poly(roofPts, true, { w: 3.6, fill: o.roofColor || "#a98456", fop: 0.85 });
    for (let k = 1; k < 4; k++) { const f = k / 4; ink.line(lerp(roofPts[0][0], roofPts[1][0], f) + 6, lerp(roofPts[0][1], roofPts[1][1], f), lerp(roofPts[3][0], roofPts[2][0], f) - 6, lerp(roofPts[3][1], roofPts[2][1], f), { w: 1.8, op: 0.6, dbl: false }); }
    const dw = w * 0.26, dh = h * 0.78, dx = o.doorX ?? w * 0.12;
    const door = drawDoor(H, g, o, dx, yw, dw, dh, 0, o.lit);
    // window with shutter
    ink.rect(-w * 0.36, yw - h * 0.78, w * 0.2, h * 0.34, { w: 2.6, fill: o.lit ? "#e0b060" : "#4a3620", fop: o.lit ? 0.8 : 0.7 });
    ink.line(-w * 0.26, yw - h * 0.78, -w * 0.26, yw - h * 0.44, { w: 1.8 });
    if (st > 0) { ink.line(dx - 8, yw + 6, dx - 22, 0, { w: 2.4 }); ink.line(dx + dw + 8, yw + 6, dx + dw + 22, 0, { w: 2.4 }); for (let k = 1; k < 3; k++) ink.line(dx - 8 - 14 * k * 0.7, yw + k * st / 3 - 2, dx + dw + 8 + 14 * k * 0.7, yw + k * st / 3 - 2, { w: 2.2 }); }
    // bell tied under the left eave
    let bellUpd = null, ringT = null, ringG = null;
    if (o.bell) {
      ringT = o.bell === true ? null : H.T(o.bell.ring, null);
      const bg = H.el("g", { transform: `translate(${-w / 2 - ov + 22} ${yw - h + 12})` }, g);
      bellUpd = drawBell(H, bg, { ...o, seed: (o.seed ?? 1) + 77 }, o.bell.s ?? 0.62, ringT, { phase: o.bell.phase || 0 });
      if (o.bell.ring != null) ringG = el("g", { transform: `translate(${-w / 2 - ov + 22} ${yw - h + 46})` }, g);
    }
    const rings = ringG ? [0, 1, 2].map(() => [0, 1].map(() => el("path", { fill: "none", stroke: PAL.ink, "stroke-width": 3.6, "stroke-linecap": "round" }, ringG))) : null;
    const dd = typeof o.door === "object" ? o.door : { from: o.door ?? 0.18, to: o.door ?? 0.18, t0: 0, t1: 1 };
    const dT0 = H.T(dd.t0, 0), dT1 = H.T(dd.t1, 1);
    return (lt, P, abs) => {
      door(lerp(dd.from, dd.to, E.inOut(clamp((lt - dT0) / Math.max(0.01, dT1 - dT0)))));
      if (bellUpd) bellUpd(lt);
      if (rings) rings.forEach((pair, i) => {
        const d = lt - ringT - i * 0.32, k = d / 1.1;
        pair.forEach((p, j) => {
          if (ringT == null || d < 0 || k > 1) { p.setAttribute("d", ""); return; }
          const rr = 30 + 120 * k, a = 0.9, sg = j ? 1 : -1;
          p.setAttribute("d", `M${sg * rr * Math.cos(a)} ${-rr * Math.sin(a) * 0.6}A${rr} ${rr} 0 0 ${j ? 1 : 0} ${sg * rr * Math.cos(a)} ${rr * Math.sin(a) * 0.6}`);
          p.setAttribute("opacity", (1 - k).toFixed(2));
        });
      });
    };
  }, { draw: 1.5 });

  /** Standalone big bell hanging from a beam (for close-ups). */
  def("bell", (o, H, g) => {
    const ink = H.ink(g, o), s = 1;
    if (o.beam !== false) { ink.line(-120, 0, 120, 0, { w: 6 }); ink.line(-120, 0, -120, 40, { w: 4 }); ink.line(120, 0, 120, 40, { w: 4 }); }
    const upd = drawBell(H, g, o, o.size ?? 2.4, H.T(o.ring, null), {});
    return (lt) => upd(lt);
  }, { draw: 1.2 });

  /** A door (or open doorway) on its own, for close-ups: (x,y) = bottom-left of the opening. */
  def("door", (o, H, g) => {
    const w = o.w ?? 200, h = o.h ?? 330, door = drawDoor(H, g, o, 0, 0, w, h, 0, o.lit), a = o.open ?? { from: 0.1, to: 0.25, t0: 0, t1: 3 };
    const t0 = H.T(a.t0, 0), t1 = H.T(a.t1, 3);
    return (lt) => door(lerp(a.from, a.to, E.inOut(clamp((lt - t0) / Math.max(0.01, t1 - t0)))));
  }, { draw: 1.0 });

  // ---------- plants / props ----------
  def("tree", (o, H, g) => {
    const ink = H.ink(g, o), kind = o.kind || "palm", r = ink.r, hgt = o.h ?? 260, lean = o.lean ?? 24;
    if (kind === "palm") {
      ink.curve([[0, 0], [lean * 0.4, -hgt * 0.35], [lean * 0.9, -hgt * 0.7], [lean, -hgt]], { w: 6, fill: undefined });
      ink.curve([[8, 0], [lean * 0.4 + 8, -hgt * 0.35], [lean * 0.9 + 6, -hgt * 0.7], [lean + 4, -hgt + 6]], { w: 3, dbl: false });
      const tx = lean, ty = -hgt;
      for (let i = 0; i < 7; i++) {
        const a = -2.9 + i * 0.5, L = 90 + r() * 30, ex = tx + Math.cos(a) * L, ey = ty + Math.sin(a) * L * 0.6 + 28 + Math.abs(Math.cos(a)) * 30;
        ink.curve([[tx, ty], [(tx + ex) / 2, ty + Math.sin(a) * L * 0.55 - 14], [ex, ey]], { w: 3.4, fill: "#b9b57a", fop: 0.45 });
        let l = ""; for (let k = 1; k < 6; k++) { const f = k / 6, px = lerp(tx, ex, f), py = lerp(ty, ey, f) - Math.sin(f * 3.1) * 14; l += `M${px.toFixed(0)} ${py.toFixed(0)}l${(Math.cos(a) * -6).toFixed(0)} ${14}`; }
        ink.path(l, { w: 1.6, op: 0.8 });
      }
      ink.ell(tx - 4, ty + 6, 6, 6, { w: 2.4, fill: PAL.brown, fop: 0.8 }); ink.ell(tx + 8, ty + 8, 6, 6, { w: 2.4, fill: PAL.brown, fop: 0.8 });
    } else if (kind === "banana") {
      for (let i = 0; i < 5; i++) { const a = -2.7 + i * 0.55, L = hgt * (0.7 + r() * 0.3), ex = Math.cos(a) * L, ey = -hgt * 0.4 + Math.sin(a) * L * 0.7; ink.curve([[0, 0], [ex * 0.4, ey * 0.9], [ex, ey]], { w: 3, fill: "#a8b078", fop: 0.5 }); ink.line(ex * 0.15, ey * 0.2 - hgt * 0.15, ex * 0.8, ey * 0.85, { w: 1.4, op: 0.6, dbl: false }); }
    } else {   // round shade tree
      ink.curve([[-10, 0], [-6, -hgt * 0.4], [-14, -hgt * 0.62]], { w: 5 }); ink.curve([[10, 0], [8, -hgt * 0.4], [16, -hgt * 0.62]], { w: 5 });
      const rr = hgt * 0.34; let d = ""; const n = 7;
      for (let i = 0; i < n; i++) { const a0 = (i / n) * 6.283, a1 = ((i + 1) / n) * 6.283, p0 = [Math.cos(a0) * rr * (1.2), -hgt * 0.78 + Math.sin(a0) * rr * 0.8], p1 = [Math.cos(a1) * rr * 1.2, -hgt * 0.78 + Math.sin(a1) * rr * 0.8]; d += (i ? "" : `M${p0[0].toFixed(1)} ${p0[1].toFixed(1)}`) + `A${rr * 0.5} ${rr * 0.5} 0 0 1 ${p1[0].toFixed(1)} ${p1[1].toFixed(1)}`; }
      ink.wash(d + "Z", "#a9b07a", 0.45); ink.path(d + "Z", { w: 3.2 });
    }
  }, { draw: 1.2 });

  def("fence", (o, H, g) => {
    const ink = H.ink(g, o), n = o.n ?? 8, gap = o.gap ?? 46, r = ink.r;
    for (let i = 0; i < n; i++) ink.line(i * gap, 0, i * gap + (r() - 0.5) * 4, -(o.h ?? 56) - r() * 6, { w: 4 });
    ink.curve([[-8, -(o.h ?? 56) * 0.75], [n * gap * 0.5, -(o.h ?? 56) * 0.75 + 3], [n * gap, -(o.h ?? 56) * 0.75]], { w: 3 });
    ink.curve([[-8, -(o.h ?? 56) * 0.35], [n * gap * 0.5, -(o.h ?? 56) * 0.35 + 3], [n * gap, -(o.h ?? 56) * 0.35]], { w: 3 });
  }, { draw: 0.9 });

  /** Wooden river boat; bobs on the water. */
  def("boat", (o, H, g) => {
    const bob = H.el("g", {}, g), ink = H.ink(g, o), P = { parent: bob };
    ink.poly([[-110, -18], [-80, 16], [70, 16], [124, -34], [112, -36], [66, -6], [-84, -6], [-104, -18]], true, { ...P, w: 3.4, fill: "#b58a55", fop: 0.85 });
    ink.curve([[-92, -4], [0, 4], [90, -8]], { ...P, w: 1.8, op: 0.7, dbl: false });
    if (o.awning !== false) { ink.curve([[-52, -8], [-40, -62], [10, -78], [60, -62], [74, -8]], { ...P, w: 3.2, fill: "#d9c07c", fop: 0.7 }); ink.line(-52, -8, -52, -50, { ...P, w: 2.2 }); ink.line(74, -8, 74, -50, { ...P, w: 2.2 }); }
    ink.line(-100, -10, -150, -84, { ...P, w: 3.4 });   // long pole
    if (o.lantern) { ink.line(10, -78, 10, -64, { ...P, w: 2.2 }); ink.ell(10, -54, 8, 11, { ...P, w: 2.4, fill: "#e0b060", fop: 0.9 }); }
    const ph = (o.seed ?? 1) * 1.7;
    return (lt, P2, abs) => bob.setAttribute("transform", `translate(0 ${(Math.sin(abs * 1.3 + ph) * 4).toFixed(2)}) rotate(${(Math.sin(abs * 1.1 + ph) * 1.6).toFixed(2)})`);
  }, { draw: 1.2 });

  /** The inside of a house: plank wall, post frame, floor boards, a shelf of pots, a woven mat. { x0, x1, y0, floorY } */
  def("room", (o, H, g) => {
    const ink = H.ink(g, o), r = ink.r, x0 = o.x0 ?? 180, x1 = o.x1 ?? 1740, y0 = o.y0 ?? 70, fy = o.floorY ?? 880;
    ink.wash(`M${x0} ${y0}H${x1}V${fy}H${x0}Z`, o.wall || "#dcc08a", 0.85, { dx: 0, dy: 0 });
    ink.wash(`M${x0 - 90} ${fy}H${x1 + 90}V1180H${x0 - 90}Z`, "#b88f58", 0.7, { dx: 0, dy: 0 });
    for (let x = x0 + 110; x < x1; x += 110) ink.line(x, y0, x + (r() - 0.5) * 5, fy, { w: 1.8, op: 0.4, dbl: false });
    ink.line(x0, y0 - 30, x0, fy, { w: 9 }); ink.line(x1, y0 - 30, x1, fy, { w: 9 }); ink.line(x0 - 50, y0, x1 + 50, y0, { w: 8 });
    ink.line(x0 - 90, fy, x1 + 90, fy, { w: 4.5 });
    for (let k = 1; k < 5; k++) ink.line(x0 - 90 - k * 18, fy + k * 52, x1 + 90 + k * 18, fy + k * 52, { w: 2, op: 0.5, dbl: false });
    const sx = o.shelfX ?? x0 + 90, sy = o.shelfY ?? 360;
    ink.line(sx, sy, sx + 420, sy, { w: 6 }); ink.line(sx + 30, sy, sx + 30, sy + 40, { w: 4 }); ink.line(sx + 390, sy, sx + 390, sy + 40, { w: 4 });
    [[70, 34], [180, 42], [300, 30], [370, 26]].forEach(([dx, rr], i) => { ink.ell(sx + dx, sy - rr * 0.95, rr * 0.9, rr, { w: 3, fill: i % 2 ? "#b58a55" : "#c9a96a", fop: 0.85 }); ink.line(sx + dx - rr * 0.35, sy - rr * 1.9, sx + dx + rr * 0.35, sy - rr * 1.9, { w: 3 }); });
    ink.ell(o.matX ?? 960, fy + 70, 380, 52, { w: 3, fill: PAL.accent, fop: 0.28 }); ink.ell(o.matX ?? 960, fy + 70, 300, 38, { w: 2, op: 0.6, dbl: false });
  }, { draw: 1.3 });

  // ---------- people ----------
  const TUNIC = ["#c7a064", "#b88b58", "#d7bb86", "#a98a5e", "#bfa27a"];
  /** Builds one ink person into group g. acts = [[time, pose], …] (times already in seconds). Returns upd(lt, abs). */
  function makePerson(H, g, o, acts) {
    const kind = o.kind || "villager", body = H.el("g", {}, g), prop = H.el("g", { display: "none" }, body), ink = H.ink(g, o), r = ink.r, B = { parent: body }, Pp = { parent: prop };
    const tun = o.tunic || TUNIC[Math.floor(r() * TUNIC.length)], stranger = kind === "stranger", fem = kind === "villagerF" || kind === "elderF", elder = /elder/.test(kind), child = kind === "child";
    const hipY = -84, shY = -142, hc = [0, -166];
    // legs first (drawn behind the robe)
    const legs = [0, 1].map((i) => ink.path("M0 0", { ...B, w: 4.2, dbl: false }));
    let arms;
    if (stranger) {
      ink.poly([[-24, shY], [24, shY], [40, -56], [20, -42], [2, -54], [-16, -41], [-40, -52]], true, { ...B, w: 3.6, fill: "#6a4e30", fop: 0.9 });
      ink.ell(-30, -112, 15, 19, { ...B, w: 2.8, fill: PAL.accent, fop: 0.85 }); ink.line(-24, -128, 8, -140, { ...B, w: 2.4, dbl: false });   // pack on the back + strap
      ink.curve([[-6, shY + 6], [-10, -90], [-22, -56]], { ...B, w: 1.8, op: 0.7 }); ink.curve([[10, shY + 8], [16, -94], [28, -58]], { ...B, w: 1.8, op: 0.7 });
      ink.poly([[-15, shY - 4], [15, shY - 4], [17, shY + 6], [-17, shY + 6]], true, { ...B, w: 2.6, fill: PAL.accent, fop: 0.9 });
    } else if (fem) {
      ink.poly([[-17, shY], [17, shY], [20, -96], [34, -46], [-34, -46], [-20, -96]], true, { ...B, w: 3.2, fill: tun, fop: 0.85 });
      ink.line(-24, -62, 24, -62, { ...B, w: 1.8, op: 0.55, dbl: false });
    } else {
      ink.poly([[-19, shY], [19, shY], [23, hipY], [-23, hipY]], true, { ...B, w: 3.2, fill: tun, fop: 0.85 });
      ink.line(-20, hipY - 8, 20, hipY - 8, { ...B, w: 2.4, c: PAL.accent, dbl: false, op: 0.8 });   // waist sash
    }
    arms = [0, 1].map((i) => ink.path("M0 0", { ...B, w: 4, dbl: false }));   // arms are drawn over the robe
    // head + face
    const headG = H.el("g", {}, body), HD = { parent: headG };
    const head = ink.ell(hc[0], hc[1], 15, 16, { ...HD, w: 3.2, fill: stranger ? "#3a2716" : "#e3c79a", fop: stranger ? 0.75 : 0.7 });
    const eyeC = stranger ? PAL.paper : PAL.ink;
    ink.path(`M${-5} ${hc[1] - 2}h0.1M${6} ${hc[1] - 2}h0.1`, { ...HD, w: stranger ? 4 : 4.4, c: eyeC, dbl: false });
    const mouth = ink.path(`M-3 ${hc[1] + 8}Q2 ${hc[1] + 10} 7 ${hc[1] + 8}`, { ...HD, w: 2.2, c: stranger ? PAL.paper : PAL.ink, dbl: false, op: stranger ? 0.0 : 1 });
    if (stranger) {
      ink.poly([[-27, shY + 4], [-24, -170], [-12, -192], [3, -200], [20, -190], [27, -168], [26, shY + 2], [14, shY - 12], [-14, shY - 12]], true, { ...HD, w: 3.4, fill: "#6a4e30", fop: 0.55 });
      ink.ell(3, hc[1] + 2, 11, 13, { ...HD, w: 1.6, fill: "#2a1d12", fop: 0.85, dbl: false });
      ink.path(`M-1 ${hc[1] - 1}h0.1M9 ${hc[1] - 1}h0.1`, { ...HD, w: 4.4, c: "#f3e2b0", dbl: false });
    } else if (kind === "villager" || kind === "elder") {
      ink.poly([[-46, -178], [0, -214], [46, -178]], true, { ...HD, w: 3, fill: "#d9c07c", fop: 0.85 });
      ink.curve([[-47, -178], [0, -170], [47, -178]], { ...HD, w: 3 }); ink.hatch(-30, -207, 60, 26, { ...HD, gap: 11, op: 0.3 });
    } else if (fem || child) {
      ink.curve([[-15, hc[1] - 2], [-14, hc[1] - 14], [0, hc[1] - 19], [14, hc[1] - 14], [15, hc[1] - 2]], { ...HD, w: 3, fill: "#4a3420", fop: 0.8 });
      ink.ell(0, hc[1] - 25, child ? 6 : 9, child ? 6 : 8, { ...HD, w: 2.6, fill: "#4a3420", fop: 0.85 });
    }
    if (elder && !fem) ink.curve([[-8, hc[1] + 12], [0, hc[1] + 24], [8, hc[1] + 12]], { ...HD, w: 2.2, c: PAL.ink2 });
    // props (shown only in the "hold" pose)
    const hold = o.holds;
    let propUpd = null;
    if (hold === "lantern") { ink.line(0, -2, 0, 10, { ...Pp, w: 2.2 }); ink.poly([[-8, 10], [8, 10], [10, 20], [-10, 20]], true, { ...Pp, w: 2.4 }); ink.rect(-10, 20, 20, 26, { ...Pp, w: 2.6, fill: "#e8b45c", fop: 0.95 }); ink.line(-11, 47, 11, 47, { ...Pp, w: 3 }); ink.line(0, 20, 0, 46, { ...Pp, w: 1.4, op: 0.6, dbl: false }); }
    if (hold === "bowl") { ink.curve([[-18, 0], [-14, 14], [0, 18], [14, 14], [18, 0]], { ...Pp, w: 3, fill: "#c9a96a", fop: 0.9 }); ink.line(-20, 0, 20, 0, { ...Pp, w: 3 }); ink.curve([[-6, -6], [-2, -16], [-8, -24]], { ...Pp, w: 1.8, op: 0.6 }); ink.curve([[6, -6], [10, -18], [4, -26]], { ...Pp, w: 1.8, op: 0.6 }); }
    if (hold === "blanket") { ink.poly([[-34, 0], [34, -2], [38, 30], [-30, 36]], true, { ...Pp, w: 3, fill: PAL.accent, fop: 0.7 }); ink.line(-24, 8, 28, 6, { ...Pp, w: 1.6, op: 0.6, dbl: false }); ink.line(-22, 20, 30, 20, { ...Pp, w: 1.6, op: 0.6, dbl: false }); }
    if (hold === "umbrella") { ink.curve([[-62, 0], [-30, -34], [0, -40], [30, -34], [62, 0]], { ...Pp, w: 3.4, fill: "#b9b57a", fop: 0.7 }); ink.line(-62, 0, 62, 0, { ...Pp, w: 3 }); ink.line(0, -40, 0, 60, { ...Pp, w: 3 }); for (const x of [-34, 0, 34]) ink.line(x, -2, x * 0.2, -32, { ...Pp, w: 1.4, op: 0.55, dbl: false }); }
    const staff = stranger && o.staff !== false ? ink.path("M0 0", { ...B, w: 3.6 }) : null;
    
    const glow = hold === "lantern" ? H.el("circle", { r: 130, fill: H.grad("lg", "radial", { cx: 0.5, cy: 0.5, r: 0.5 }, [[0, "#ffd98a", 0.75], [0.5, "#ffd98a", 0.28], [1, "#ffd98a", 0]]), opacity: 0 }, g) : null;
    if (glow) g.insertBefore(glow, g.firstChild);

    const J = (pose, lt, ph) => {   // joint targets for a pose
      const sw = Math.sin(ph) * 20, lift = (v) => Math.max(0, v) * 9;
      const base = { lf: [-10, 0], rf: [10, 0], lh: [-26, -92], rh: [26, -92], dy: 0, tilt: 0, hd: [0, 0], hold: false, seat: false, lb: 3, rb: 3 };
      switch (pose) {
        case "walk": return { ...base, lf: [-9 + sw, -lift(Math.cos(ph))], rf: [9 - sw, -lift(-Math.cos(ph))], lh: [-12 - sw * 0.8, -98], rh: [12 + sw * 0.8, -98], dy: -Math.abs(Math.sin(ph)) * 3.5 };
        case "hunchwalk": return { ...base, lf: [-9 + sw, -lift(Math.cos(ph))], rf: [9 - sw, -lift(-Math.cos(ph))], lh: [-4, -112], rh: [8, -108], dy: -Math.abs(Math.sin(ph)) * 2.5, tilt: 7, hd: [9, 7] };
        case "hunch": return { ...base, lh: [-4, -112], rh: [8, -108], tilt: 8, hd: [10, 8] };
        case "hold": return { ...base, lh: [26, -108], rh: [40, -118], tilt: -2, hold: true };
        case "wave": return { ...base, rh: [48, -206 + Math.sin(lt * 9) * 10], rb: -14 };
        case "point": return { ...base, rh: [66, -138], rb: 0 };
        case "cheer": return { ...base, lh: [-34, -186 + Math.sin(lt * 7) * 6], rh: [34, -186 + Math.sin(lt * 7 + 1) * 6], lb: -8, rb: -8 };
        case "sit": return { ...base, dy: 46, lf: [-16, -46], rf: [32, -46], lh: [20, -60], rh: [30, -68], tilt: 12, hd: [14, 12], seat: true };
        default: return { ...base, lh: [-26 + Math.sin(lt * 1.3) * 1.5, -92], rh: [26 - Math.sin(lt * 1.3) * 1.5, -92] };
      }
    };
    const q = (a, b, bend) => { const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2, dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 1; return `M${a[0].toFixed(1)} ${a[1].toFixed(1)}Q${(mx - (dy / L) * bend).toFixed(1)} ${(my + (dx / L) * bend).toFixed(1)} ${b[0].toFixed(1)} ${b[1].toFixed(1)}`; };
    const poseAt = (lt) => { let i = 0; while (i + 1 < acts.length && lt >= acts[i + 1][0]) i++; return [i, acts[i]]; };
    const rate = o.rate ?? 8.5;
    return function upd(lt, abs) {
      const [i, a] = poseAt(lt), ph = lt * rate + (o.phase || 0);
      let j = J(a[1], lt, ph);
      if (i > 0) { const k = E.inOut(clamp((lt - a[0]) / 0.3)); if (k < 1) { const p = J(acts[i - 1][1], lt, ph); const mixv = (u, v) => [lerp(u[0], v[0], k), lerp(u[1], v[1], k)]; j = { ...j, lf: mixv(p.lf, j.lf), rf: mixv(p.rf, j.rf), lh: mixv(p.lh, j.lh), rh: mixv(p.rh, j.rh), dy: lerp(p.dy, j.dy, k), tilt: lerp(p.tilt, j.tilt, k), hd: mixv(p.hd, j.hd) }; } }
      const hipTop = fem || stranger ? -46 : hipY;
      body.setAttribute("transform", `translate(0 ${(j.dy * (j.seat ? 1 : 1)).toFixed(2)}) rotate(${j.tilt} 0 -40)`);
      legs[0].set(q([-9, hipTop], j.lf, j.seat ? -14 : 3)); legs[1].set(q([9, hipTop], j.rf, j.seat ? 14 : -3));
      arms[0].set(q([-19, shY + 4], j.lh, j.lb)); arms[1].set(q([19, shY + 4], j.rh, j.rb));
      prop.setAttribute("display", j.hold && hold ? "inline" : "none");
      if (hold === "umbrella") prop.setAttribute("transform", `translate(${j.rh[0] - 6} ${j.rh[1] - 10})`); else prop.setAttribute("transform", `translate(${j.rh[0]} ${j.rh[1]})`);
      if (glow) { glow.setAttribute("display", j.hold ? "inline" : "none"); glow.setAttribute("cx", j.rh[0]); glow.setAttribute("cy", j.rh[1] + 36 + j.dy); glow.setAttribute("opacity", (0.85 + 0.12 * Math.sin(abs * 7 + (o.phase || 0))).toFixed(3)); }
      if (staff) { staff.set(`M${(j.rh[0] + 14).toFixed(1)} ${j.seat ? -112 : -168}L${(j.rh[0] + 20).toFixed(1)} ${(-j.dy).toFixed(1)}`); }
      headG.setAttribute("transform", `translate(${j.hd[0]} ${j.hd[1]})`);
      mouth.els[0].setAttribute("d", o.mood === "worry" ? `M-3 ${hc[1] + 10}Q2 ${hc[1] + 6} 7 ${hc[1] + 10}` : o.mood === "o" ? `M0 ${hc[1] + 8}h0.1` : `M-3 ${hc[1] + 8}Q2 ${hc[1] + 12} 7 ${hc[1] + 8}`);
    };
  }
  window.SK.makePerson = makePerson;

  /** One person. Options: kind (villager | villagerF | elder | elderF | child | stranger), act: [[t, pose], …] (stand walk hunch hunchwalk hold wave point cheer sit), holds (lantern | bowl | blanket | umbrella), move, mood, flip */
  def("person", (o, H, g) => {
    const acts = (o.act || [[0, "stand"]]).map(([t, p]) => [H.T(t, 0), p]);
    const upd = makePerson(H, g, o, acts);
    return (lt, P, abs) => upd(lt, abs);
  }, { draw: 1.3 });

  /** A crowd that walks out of given doors to a spot: { from: [[x,y],…], to: [x,y], n, t0, stagger, dur, holds: [...] } */
  def("crowd", (o, H, g) => {
    const n = o.n ?? 8, from = o.from, r = H.mulberry(o.seed ?? 21), people = [], kinds = o.kinds || ["villager", "villagerF", "elder", "child", "villagerF", "villager"], holds = o.holds || ["lantern", "umbrella", "bowl", "blanket", "lantern", "umbrella"];
    for (let i = 0; i < n; i++) {
      const f = from[i % from.length], spawn = i * (o.stagger ?? 0.22), dur = o.dur ?? 2.2 + r() * 0.8, to = [o.to[0] + (i - n / 2) * (o.spread ?? 60) + (r() - 0.5) * 20, o.to[1] + (r() - 0.5) * (o.depth ?? 30)];
      const sc = (o.s ?? 0.8) * (0.9 + r() * 0.2) * (kinds[i % kinds.length] === "child" ? 0.7 : 1), pg = H.el("g", { display: "none" }, g);
      const flip = to[0] < f[0];
      const acts = [[spawn, "walk"], [spawn + dur, "hold"]];
      const upd = makePerson(H, pg, { ...o, seed: (o.seed ?? 21) * 13 + i, kind: kinds[i % kinds.length], holds: holds[i % holds.length], phase: i * 1.3, staff: false }, acts);
      people.push({ pg, spawn, dur, f, to, sc, flip, upd });
    }
    return (lt, P, abs) => people.forEach((p) => {
      if (lt < p.spawn) { p.pg.setAttribute("display", "none"); return; }
      p.pg.setAttribute("display", "inline");
      const k = E.inOut(clamp((lt - p.spawn) / p.dur)), x = lerp(p.f[0], p.to[0], k), y = lerp(p.f[1], p.to[1], k);
      p.pg.setAttribute("transform", `translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${p.flip ? -p.sc : p.sc} ${p.sc})`);
      p.pg.setAttribute("opacity", clamp((lt - p.spawn) / 0.25).toFixed(2));
      p.upd(lt, abs);
    });
  }, { draw: 0.01, in: "none" });
})();
// genhaha:0569d641f1cf
