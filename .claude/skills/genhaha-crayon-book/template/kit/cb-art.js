// cb-art.js — crayon-book parts library: every piece is drawn by code as crayon OPS (no images, no emoji, no brands, no real people).
//   A part draws with a pen in LOCAL coords: origin = bottom-centre (where it stands), y grows DOWN, so up is negative; ~200 px tall at s = 1.
//   pen.shape(poly, colour)  = keep the paper white behind it (knock-out) + scribble fill + outline  ·  pen.fill(poly, colour)  ·  pen.line(pts, w)  ·  pen.dot(x, y, r)
//   Colours are crayon SLOTS of the palette (red orange yellow green leaf sky blue purple pink brown tan peach gray white, "line" = outline crayon).
//   Every part takes { c, c2, pose }: c = main colour, c2 = second colour (defaults below; the validator lists them).
// CB.PARTS[name] = { g: group, h: nominal height, sky: lives in the sky, draw(pen, o) } · CB.GROUNDS[name](pen, R, o) · CB.BORDERS[name](pen, box)
(function (K) {
  "use strict";
  const { ell, arcPts, rect, rrect, star, blob, tube, TAU } = K;

  function pen() {
    const ops = []; let ord = 0, seed = 1;
    return {
      ops,
      shape(poly, col, o = {}) {
        const id = ord++;
        ops.push({ k: "K", poly, ord: id });
        if (col) ops.push({ k: "F", poly, col, p: o.p ?? 0.9, gap: o.gap ?? 7, ang: o.ang ?? 0.6, cross: o.cross, over: o.over ?? 5, lw: o.lw, ord: id, seed: seed++ });
        if (o.line !== false) ops.push({ k: "L", pts: poly, col: o.lc || "line", w: o.w ?? 9, closed: true, p: o.lp, ord: id, seed: seed++ });
      },
      fill(poly, col, o = {}) { ops.push({ k: "F", poly, col, p: o.p ?? 0.85, gap: o.gap ?? 6, ang: o.ang ?? 0.3, cross: o.cross, over: o.over ?? 2, lw: o.lw, ord: ord++, seed: seed++ }); },
      line(pts, w = 6, col = "line", o = {}) { ops.push({ k: "L", pts, col, w, closed: !!o.closed, p: o.p, ord: ord++, seed: seed++ }); },
      dot(x, y, r, col = "line") { const c = ell(x, y, r, r, 12), id = ord++; ops.push({ k: "F", poly: c, col, p: 1, gap: Math.max(2, r * 0.55), over: 0, lw: 1, ord: id, seed: seed++ }); ops.push({ k: "L", pts: c, col, w: Math.max(3, r * 0.7), closed: true, ord: id, seed: seed++ }); },
      text(str, x, y, size, col = "line", o = {}) { ops.push({ k: "T", str, x, y, size, col, align: o.align || "center", font: o.font, ord: ord++, seed: seed++ }); },
    };
  }
  const face = (P, x, y, s = 1, o = {}) => { // dot eyes + smile (+ cheeks) — simple and generic, never a real person
    if (o.sleep) { P.line([[x - 17 * s, y], [x - 12 * s, y + 3 * s], [x - 7 * s, y]], 4.5 * s); P.line([[x + 7 * s, y], [x + 12 * s, y + 3 * s], [x + 17 * s, y]], 4.5 * s); }
    else { P.dot(x - 12 * s, y, 4.6 * s); P.dot(x + 12 * s, y, 4.6 * s); }
    P.line(arcPts(x, y + 9 * s, 8 * s, 6 * s, 0.4, Math.PI - 0.4, 8), 4 * s);
    if (o.cheeks !== false) { P.fill(ell(x - 22 * s, y + 9 * s, 7 * s, 5 * s, 10), "pink", { gap: 4, p: 0.8 }); P.fill(ell(x + 22 * s, y + 9 * s, 7 * s, 5 * s, 10), "pink", { gap: 4, p: 0.8 }); }
  };

  const PARTS = {
    // ---------------- animals
    rabbit: { g: "animals", h: 250, c: "tan", draw(P, o) {
      const c = o.c || "tan";
      P.shape(tube([[-18, -170], [-26, -215], [-30, -250]], 30), c, { gap: 6 }); P.fill(tube([[-19, -180], [-26, -215], [-29, -240]], 10), "pink", { gap: 4 });
      P.shape(tube([[18, -170], [26, -215], [32, -250]], 30), c, { gap: 6 }); P.fill(tube([[19, -180], [26, -215], [31, -240]], 10), "pink", { gap: 4 });
      P.shape(ell(-50, -55, 16, 16, 14), "white", { w: 7 });
      P.shape(ell(0, -62, 54, 60), c, { cross: true });
      P.fill(ell(0, -52, 30, 38), "white", { p: 0.7 });
      P.shape(ell(-30, -8, 28, 11, 18), c, { w: 7 }); P.shape(ell(30, -8, 28, 11, 18), c, { w: 7 });
      P.shape(ell(0, -145, 46, 40), c, { cross: true });
      face(P, 0, -150, 1, { sleep: o.pose === "sleep" }); P.dot(0, -141, 4, "pink");
    } },
    cat: { g: "animals", h: 230, c: "orange", draw(P, o) {
      const c = o.c || "orange";
      P.shape(tube([[40, -20], [80, -40], [86, -96], [70, -120]], 18), c, { gap: 5 });
      P.shape(ell(0, -58, 50, 56), c, { cross: true });
      P.shape([[-40, -160], [-36, -212], [-6, -176]], c, { w: 8 }); P.shape([[40, -160], [36, -212], [6, -176]], c, { w: 8 });
      P.shape(ell(0, -145, 48, 42), c, { cross: true });
      for (const sx of [-1, 1]) for (const dy of [-4, 6]) P.line([[sx * 18, -136 + dy * 0.4], [sx * 58, -140 + dy * 1.6]], 3, "line", { p: 0.7 });
      face(P, 0, -150, 1, { sleep: o.pose === "sleep", cheeks: false }); P.dot(0, -139, 4, "pink");
      P.line([[-26, -50], [-12, -54]], 5, "brown"); P.line([[18, -78], [34, -74]], 5, "brown");
      P.shape(ell(-24, -6, 18, 9, 14), c, { w: 6 }); P.shape(ell(24, -6, 18, 9, 14), c, { w: 6 });
    } },
    dog: { g: "animals", h: 220, c: "tan", c2: "brown", draw(P, o) {
      const c = o.c || "tan", c2 = o.c2 || "brown";
      P.shape(tube([[-46, -70], [-78, -100], [-84, -128]], 16), c, { gap: 5 });
      P.shape(ell(-4, -60, 58, 48), c, { cross: true });
      P.shape(ell(-38, -6, 16, 10, 14), c, { w: 6 }); P.shape(ell(30, -6, 16, 10, 14), c, { w: 6 });
      P.shape(ell(14, -132, 46, 42), c, { cross: true });
      P.shape(ell(-30, -120, 16, 34, 18, 0.3), c2, { w: 7 }); P.shape(ell(58, -120, 16, 34, 18, -0.3), c2, { w: 7 });
      P.fill(ell(-14, -74, 22, 18, 16), c2, { p: 0.75 });
      face(P, 14, -140, 1, { sleep: o.pose === "sleep", cheeks: false }); P.dot(14, -128, 6);
    } },
    bear: { g: "animals", h: 250, c: "brown", c2: "tan", draw(P, o) {
      const c = o.c || "brown", c2 = o.c2 || "tan";
      P.shape(ell(-40, -200, 18, 18, 16), c); P.shape(ell(40, -200, 18, 18, 16), c);
      P.fill(ell(-40, -200, 8, 8, 10), c2); P.fill(ell(40, -200, 8, 8, 10), c2);
      P.shape(ell(0, -72, 62, 70), c, { cross: true });
      P.fill(ell(0, -62, 36, 42), c2, { p: 0.75 });
      P.shape(tube([[-52, -110], [-70, -70], [-62, -48]], 26), c, { gap: 5 }); P.shape(tube([[52, -110], [70, -70], [62, -48]], 26), c, { gap: 5 });
      P.shape(ell(-30, -8, 26, 12, 16), c, { w: 7 }); P.shape(ell(30, -8, 26, 12, 16), c, { w: 7 });
      P.shape(ell(0, -165, 52, 46), c, { cross: true });
      P.shape(ell(0, -150, 22, 16, 16), c2, { w: 6 });
      face(P, 0, -172, 1, { sleep: o.pose === "sleep" }); P.dot(0, -156, 5);
    } },
    duck: { g: "animals", h: 160, c: "yellow", draw(P, o) {
      const c = o.c || "yellow";
      P.shape([[-70, -64], [-90, -86], [-60, -50]], c, { w: 7 });
      P.shape(ell(-6, -46, 64, 42), c, { cross: true });
      P.line(arcPts(-10, -50, 30, 18, 0.2, Math.PI - 0.3, 10), 6);
      P.shape([[54, -118], [86, -112], [56, -100]], "orange", { w: 6 });
      P.shape(ell(34, -110, 28, 28, 20), c);
      P.dot(40, -116, 4.5);
      P.line([[-20, -6], [-20, 2]], 6, "orange"); P.line([[12, -6], [12, 2]], 6, "orange");
    } },
    bird: { g: "animals", h: 110, c: "sky", draw(P, o) {
      const c = o.c || "sky";
      P.shape([[-46, -46], [-74, -60], [-70, -36]], c, { w: 6 });
      P.shape(ell(-6, -40, 40, 30), c, { cross: true });
      P.shape(ell(26, -76, 22, 20, 18), c);
      P.shape([[44, -80], [62, -74], [44, -68]], "orange", { w: 5 });
      P.dot(32, -80, 3.6);
      P.line(arcPts(-10, -44, 22, 12, 0.1, Math.PI - 0.2, 8), 5);
      P.line([[-10, -10], [-12, 0]], 4, "orange"); P.line([[6, -10], [8, 0]], 4, "orange");
    } },
    fish: { g: "animals", h: 110, c: "orange", draw(P, o) {
      const c = o.c || "orange";
      P.shape([[-56, -50], [-96, -84], [-96, -16]], c, { w: 7 });
      P.shape(ell(0, -50, 64, 38), c, { cross: true });
      P.line([[-10, -86], [-4, -16]], 5, o.c2 || "yellow"); P.line([[16, -84], [20, -18]], 5, o.c2 || "yellow");
      P.dot(36, -58, 5); P.line(arcPts(52, -42, 8, 5, 0.3, Math.PI - 0.3, 6), 4);
    } },
    turtle: { g: "animals", h: 120, c: "green", c2: "leaf", draw(P, o) {
      const c = o.c || "green", c2 = o.c2 || "leaf";
      P.shape(ell(70, -50, 26, 22, 16), "tan");
      P.dot(78, -56, 3.6);
      P.shape(ell(-46, -8, 16, 10, 12), "tan", { w: 6 }); P.shape(ell(40, -8, 16, 10, 12), "tan", { w: 6 });
      const shell = arcPts(0, -14, 76, 80, Math.PI, TAU, 24); shell.push([76, -14]);
      P.shape(shell, c, { cross: true });
      P.line([[-40, -50], [0, -72], [40, -50]], 5, c2); P.line([[-40, -50], [-36, -16]], 5, c2); P.line([[40, -50], [36, -16]], 5, c2); P.line([[0, -72], [0, -86]], 5, c2);
    } },
    owl: { g: "animals", h: 190, c: "brown", c2: "tan", draw(P, o) {
      const c = o.c || "brown", c2 = o.c2 || "tan";
      P.shape([[-44, -150], [-48, -196], [-14, -160]], c, { w: 7 }); P.shape([[44, -150], [48, -196], [14, -160]], c, { w: 7 });
      P.shape(ell(0, -88, 52, 88), c, { cross: true });
      P.fill(ell(0, -58, 32, 44), c2, { p: 0.7 });
      for (const [x, y] of [[-12, -72], [12, -72], [0, -54], [-14, -38], [14, -38]]) P.line([[x - 6, y - 4], [x, y + 3], [x + 6, y - 4]], 3.5);
      const sl = o.pose === "sleep";
      for (const sx of [-1, 1]) { P.shape(ell(sx * 22, -132, 20, 20, 18), "white", { w: 7 }); if (sl) P.line([[sx * 22 - 11, -132], [sx * 22, -127], [sx * 22 + 11, -132]], 4.5); else P.dot(sx * 22, -132, 7); }
      P.shape([[-8, -116], [8, -116], [0, -100]], "orange", { w: 5 });
      P.line([[-14, 0], [-14, 6]], 5, "orange"); P.line([[14, 0], [14, 6]], 5, "orange");
    } },
    elephant: { g: "animals", h: 210, c: "gray", draw(P, o) {
      const c = o.c || "gray";
      P.shape(rrect(-82, -64, 30, 64, 10), c, { w: 7 }); P.shape(rrect(-26, -64, 30, 64, 10), c, { w: 7 }); P.shape(rrect(26, -64, 30, 64, 10), c, { w: 7 });
      P.shape(ell(-14, -96, 84, 62), c, { cross: true });
      P.shape(tube([[96, -120], [118, -80], [114, -40], [128, -28]], 26), c, { gap: 5 });
      P.shape(ell(74, -140, 44, 42), c);
      P.shape(ell(46, -134, 30, 40, 20, 0.2), "pink", { w: 7 });
      P.dot(90, -150, 4.6); P.fill(ell(100, -132, 7, 5, 10), "pink", { gap: 4 });
      P.line([[-96, -110], [-110, -88]], 5);
    } },
    // ---------------- children (simple round-headed figures, dot eyes, no likeness of anyone)
    kid: { g: "people", h: 230, c: "red", c2: "brown", draw(P, o) {
      const c = o.c || "red", hair = o.c2 || "brown", pose = o.pose || "stand";
      P.shape(tube([[-14, -80], [-16, -40], [-18, -4]], 22), "blue", { gap: 5 }); P.shape(tube([[14, -80], [16, -40], [18, -4]], 22), "blue", { gap: 5 });
      P.shape(ell(-22, -4, 16, 8, 12), "brown", { w: 6 }); P.shape(ell(22, -4, 16, 8, 12), "brown", { w: 6 });
      const armL = pose === "up" || pose === "wave2" ? [[-28, -128], [-58, -160], [-66, -196]] : [[-28, -128], [-50, -100], [-54, -72]];
      const armR = pose === "up" || pose === "wave" ? [[28, -128], [58, -160], [66, -196]] : pose === "wave2" ? [[28, -128], [62, -146], [80, -170]] : [[28, -128], [50, -100], [54, -72]];
      P.shape(tube(armL, 18), c, { gap: 5 }); P.shape(tube(armR, 18), c, { gap: 5 });
      P.shape(ell(armL[2][0], armL[2][1], 11, 11, 12), "peach", { w: 6 }); P.shape(ell(armR[2][0], armR[2][1], 11, 11, 12), "peach", { w: 6 });
      P.shape([[-30, -136], [30, -136], [40, -76], [-40, -76]], c, { cross: true });
      P.shape(ell(0, -180, 42, 42), "peach");
      P.fill(arcPts(0, -184, 44, 40, Math.PI * 1.02, TAU * 0.99, 14).concat([[30, -200], [10, -196], [-12, -204], [-34, -196]]), hair, { p: 0.95, gap: 5 });
      P.line(arcPts(0, -184, 44, 40, Math.PI * 1.02, TAU * 0.99, 14), 8);
      face(P, 0, -176, 0.95, { sleep: o.pose === "sleep" });
    } },
    kid2: { g: "people", h: 230, c: "purple", c2: "brown", draw(P, o) {
      const c = o.c || "purple", hair = o.c2 || "brown", pose = o.pose || "stand";
      P.line([[-12, -70], [-14, -4]], 12, "peach"); P.line([[12, -70], [14, -4]], 12, "peach");
      P.shape(ell(-18, -4, 14, 7, 12), "red", { w: 6 }); P.shape(ell(18, -4, 14, 7, 12), "red", { w: 6 });
      const armL = pose === "up" || pose === "wave2" ? [[-24, -126], [-54, -156], [-62, -190]] : [[-24, -126], [-46, -98], [-50, -74]];
      const armR = pose === "up" || pose === "wave" ? [[24, -126], [54, -156], [62, -190]] : pose === "wave2" ? [[24, -126], [58, -142], [76, -166]] : [[24, -126], [46, -98], [50, -74]];
      P.shape(tube(armL, 15), "peach", { gap: 5 }); P.shape(tube(armR, 15), "peach", { gap: 5 });
      P.shape([[-24, -134], [24, -134], [56, -62], [-56, -62]], c, { cross: true });
      P.shape(ell(-44, -196, 18, 18, 14), hair); P.shape(ell(44, -196, 18, 18, 14), hair);
      P.shape(ell(0, -178, 40, 40), "peach");
      P.fill(arcPts(0, -182, 42, 38, Math.PI * 1.02, TAU * 0.99, 14).concat([[24, -196], [0, -190], [-24, -196]]), hair, { p: 0.95, gap: 5 });
      P.line(arcPts(0, -182, 42, 38, Math.PI * 1.02, TAU * 0.99, 14), 8);
      face(P, 0, -174, 0.9, { sleep: o.pose === "sleep" });
    } },
    // ---------------- nature + sky
    tree: { g: "nature", h: 400, c: "green", c2: "red", draw(P, o) {
      P.shape([[-24, 0], [-16, -170], [16, -170], [26, 0]], "brown", { ang: 1.4 });
      P.shape(blob(0, -260, 130, 120, 8, 0.16, 2), o.c || "green", { cross: true, gap: 8 });
      if (o.c2 !== "none") for (const [x, y] of [[-60, -270], [40, -300], [70, -220], [-20, -210], [0, -330]]) P.dot(x, y, 9, o.c2 || "red");
    } },
    pine: { g: "nature", h: 380, c: "leaf", draw(P, o) {
      const c = o.c || "leaf";
      P.shape(rect(-16, -60, 32, 60), "brown", { ang: 1.4 });
      P.shape([[-120, -60], [0, -200], [120, -60]], c, { cross: true });
      P.shape([[-96, -150], [0, -290], [96, -150]], c, { cross: true });
      P.shape([[-70, -240], [0, -370], [70, -240]], c, { cross: true });
    } },
    flower: { g: "nature", h: 170, c: "pink", draw(P, o) {
      P.line([[0, 0], [4, -60], [0, -120]], 8, "green");
      P.shape(ell(-22, -54, 22, 10, 14, -0.5), "green", { w: 6 }); P.shape(ell(24, -76, 22, 10, 14, 0.5), "green", { w: 6 });
      for (let i = 0; i < 6; i++) { const a = (TAU * i) / 6; P.shape(ell(Math.cos(a) * 30, -140 + Math.sin(a) * 30, 22, 16, 14, a), o.c || "pink", { w: 6, gap: 5 }); }
      P.shape(ell(0, -140, 18, 18, 14), "yellow", { w: 6 });
    } },
    bush: { g: "nature", h: 120, c: "green", draw(P, o) { const b = blob(0, -60, 110, 64, 6, 0.18, 4).map(([x, y]) => [x, Math.min(y, 0)]); P.shape(b, o.c || "green", { cross: true }); if (o.c2) for (const [x, y] of [[-50, -70], [10, -90], [60, -56]]) P.dot(x, y, 8, o.c2); } },
    mushroom: { g: "nature", h: 150, c: "red", draw(P, o) {
      P.shape([[-20, 0], [-16, -80], [16, -80], [22, 0]], "white", { w: 7 });
      const cap = arcPts(0, -76, 72, 72, Math.PI, TAU, 20); cap.push([72, -76]);
      P.shape(cap, o.c || "red", { cross: true });
      for (const [x, y, r] of [[-34, -104, 10], [8, -124, 12], [40, -96, 8]]) P.shape(ell(x, y, r, r, 12), "white", { w: 4 });
    } },
    sun: { g: "sky", h: 220, sky: true, c: "yellow", draw(P, o) {
      for (let i = 0; i < 12; i++) { const a = (TAU * i) / 12; P.line([[Math.cos(a) * 78, -110 + Math.sin(a) * 78], [Math.cos(a) * 108, -110 + Math.sin(a) * 108]], 9, o.c2 || "orange"); }
      P.shape(ell(0, -110, 62, 62), o.c || "yellow", { cross: true, lc: "orange" });
      if (o.pose !== "plain") face(P, 0, -112, 1.1);
    } },
    moon: { g: "sky", h: 200, sky: true, c: "yellow", draw(P, o) {
      const R = 90, outer = arcPts(0, -100, R, R, -Math.PI / 2 - 0.55, Math.PI / 2 + 0.55, 26), inner = arcPts(-46, -112, R * 0.82, R * 0.86, Math.PI / 2 + 0.2, -Math.PI / 2 - 0.2, 22);
      P.shape(outer.concat(inner), o.c || "yellow", { cross: true });
      if (o.pose === "face") { P.line([[30, -118], [40, -114], [50, -118]], 4.5); P.fill(ell(44, -96, 8, 5, 10), "pink", { gap: 4 }); }
    } },
    cloud: { g: "sky", h: 130, sky: true, c: "white", draw(P, o) { const b = blob(0, -66, 120, 56, 5, 0.22, 1); P.shape(b, o.c || "white", { lc: o.c2 || "sky", w: 8 }); P.fill(b.map(([x, y]) => [x * 0.9, Math.max(y, -50)]), "sky", { p: 0.35, gap: 9 }); } },
    star: { g: "sky", h: 90, sky: true, c: "yellow", draw(P, o) { P.shape(star(0, -45, 46, 20), o.c || "yellow", { lc: o.c2 || "orange", w: 7, cross: true }); } },
    rainbow: { g: "sky", h: 230, c: "red", draw(P) {
      ["red", "orange", "yellow", "green", "sky", "purple"].forEach((c, i) => P.line(arcPts(0, 0, 210 - i * 20, 210 - i * 20, Math.PI, TAU, 28), 22, c, { p: 0.95 }));
      P.shape(blob(-190, -10, 60, 26, 5, 0.2, 2), "white", { lc: "sky", w: 7 }); P.shape(blob(190, -10, 60, 26, 5, 0.2, 3), "white", { lc: "sky", w: 7 });
    } },
    // ---------------- buildings
    house: { g: "buildings", h: 330, c: "yellow", c2: "red", draw(P, o) {
      const c = o.c || "yellow", roof = o.c2 || "red";
      P.shape([[90, -170], [170, -200], [170, -30], [90, 0]], c, { p: 0.6 });                          // child perspective: slanted side wall
      P.shape(rect(-110, -170, 200, 170), c, { cross: true });
      P.shape([[-130, -166], [-10, -300], [110, -166]], roof, { cross: true });
      P.shape([[110, -166], [-10, -300], [80, -320], [190, -196]], roof, { p: 0.65 });
      P.shape(rect(40, -300, 30, 60), "brown");
      P.shape(rrect(-30, -100, 56, 100, 26), "brown"); P.dot(14, -50, 4, "yellow");
      P.shape(rect(-92, -140, 50, 50), "sky", { w: 7 }); P.line([[-67, -140], [-67, -90]], 5); P.line([[-92, -115], [-42, -115]], 5);
    } },
    tent: { g: "buildings", h: 230, c: "orange", c2: "yellow", draw(P, o) {
      P.shape([[-140, 0], [0, -230], [140, 0]], o.c || "orange", { cross: true });
      P.fill([[-46, -76], [0, -150], [46, -76]], o.c2 || "yellow", { p: 0.8 });
      P.shape([[-40, 0], [0, -110], [40, 0]], "brown");
      P.line([[0, -230], [0, -280]], 6); P.shape([[0, -280], [44, -266], [0, -252]], "red", { w: 6 });
    } },
    // ---------------- vehicles + things that fly
    car: { g: "vehicles", h: 170, c: "red", draw(P, o) {
      const c = o.c || "red";
      P.shape([[-140, -40], [-136, -96], [-70, -100], [-40, -150], [60, -150], [96, -100], [140, -92], [144, -40]], c, { cross: true });
      P.shape([[-30, -104], [-14, -138], [16, -138], [16, -104]], "sky", { w: 6 }); P.shape([[30, -104], [30, -138], [52, -138], [76, -104]], "sky", { w: 6 });
      for (const x of [-80, 84]) { P.shape(ell(x, -36, 34, 34, 20), "gray", { lc: "line" }); P.dot(x, -36, 9, "white"); }
      P.dot(134, -80, 7, "yellow");
    } },
    bus: { g: "vehicles", h: 200, c: "yellow", draw(P, o) {
      P.shape(rrect(-170, -190, 340, 156, 24), o.c || "yellow", { cross: true });
      for (const x of [-148, -88, -28, 32]) P.shape(rrect(x, -170, 48, 50, 8), "sky", { w: 6 });
      P.shape(rrect(96, -170, 52, 120, 8), "sky", { w: 6 });
      P.line([[-170, -100], [96, -100]], 6, o.c2 || "red");
      for (const x of [-100, 100]) { P.shape(ell(x, -32, 32, 32, 20), "gray"); P.dot(x, -32, 8, "white"); }
    } },
    boat: { g: "vehicles", h: 280, c: "red", c2: "white", draw(P, o) {
      P.line([[0, -60], [0, -280]], 7, "brown");
      P.shape([[8, -270], [8, -76], [120, -76]], o.c2 || "white", { lc: "sky", w: 7 }); P.shape([[-8, -230], [-8, -80], [-90, -80]], "yellow", { w: 7 });
      P.shape([[-150, -64], [150, -64], [110, 0], [-110, 0]], o.c || "red", { cross: true });
      P.line([[-120, -34], [120, -34]], 6, "white");
    } },
    kite: { g: "vehicles", h: 300, sky: true, c: "pink", draw(P, o) {
      const tail = [[0, -160], [-20, -120], [10, -80], [-14, -40], [6, 0]];
      P.line(tail, 4);
      for (const [x, y] of tail.slice(1, 4)) P.shape([[x - 14, y - 8], [x + 14, y + 8], [x + 14, y - 8], [x - 14, y + 8]], "yellow", { w: 4 });
      P.shape([[0, -300], [70, -230], [0, -160], [-70, -230]], o.c || "pink", { cross: true });
      P.line([[0, -300], [0, -160]], 5); P.line([[-70, -230], [70, -230]], 5);
    } },
    balloon: { g: "vehicles", h: 300, sky: true, c: "red", draw(P, o) {
      P.line([[0, -150], [10, -90], [-6, -40], [4, 0]], 4);
      P.shape([[-10, -146], [10, -146], [0, -160]], o.c || "red", { w: 5 });
      P.shape(ell(0, -230, 64, 78), o.c || "red", { cross: true });
      P.line(arcPts(-20, -250, 22, 30, Math.PI * 1.1, Math.PI * 1.45, 6), 7, "white");
    } },
    // ---------------- food
    apple: { g: "food", h: 120, c: "red", draw(P, o) { P.line([[0, -98], [6, -124]], 7, "brown"); P.shape(ell(20, -114, 18, 9, 12, -0.4), "green", { w: 5 }); P.shape(blob(0, -54, 54, 52, 2, 0.1, 0), o.c || "red", { cross: true }); P.line(arcPts(-20, -70, 12, 16, Math.PI * 1.1, Math.PI * 1.5, 5), 6, "white"); } },
    carrot: { g: "food", h: 200, c: "orange", draw(P, o) {
      for (const [a, b] of [[-0.3, 0], [0, -6], [0.3, 0]]) P.shape(ell(Math.sin(a) * 30, -168 + b, 12, 34, 12, a), "green", { w: 6 });
      P.shape([[-34, -140], [34, -140], [4, 0]], o.c || "orange", { cross: true });
      for (const y of [-110, -76, -44]) P.line([[-14, y], [6, y + 4]], 4);
    } },
    cake: { g: "food", h: 200, c: "pink", c2: "peach", draw(P, o) {
      P.shape(rrect(-100, -100, 200, 100, 12), o.c2 || "peach", { cross: true });
      P.shape(rrect(-100, -130, 200, 40, 16), o.c || "pink", { w: 8 });
      for (const x of [-70, -30, 10, 50]) P.fill(ell(x + 12, -96, 14, 12, 12), o.c || "pink", { p: 0.9, gap: 4 });
      for (const x of [-60, 0, 60]) P.dot(x, -56, 7, "red");
      P.shape(rect(-7, -180, 14, 50), "sky", { w: 5 }); P.shape(ell(0, -194, 9, 14, 12), "yellow", { lc: "orange", w: 5 });
    } },
    cup: { g: "food", h: 140, c: "sky", draw(P, o) {
      P.line(arcPts(64, -70, 26, 30, -Math.PI / 2, Math.PI / 2, 12), 12, o.c || "sky");
      P.shape([[-60, -130], [60, -130], [52, 0], [-52, 0]], "white", { lc: o.c || "sky", w: 10 });
      P.fill(rect(-50, -100, 100, 46), o.c || "sky", { p: 0.5, gap: 8 });
      P.line([[-14, -150], [-6, -170], [-14, -190]], 4, "gray", { p: 0.6 }); P.line([[14, -150], [22, -170], [14, -190]], 4, "gray", { p: 0.6 });
    } },
    // ---------------- objects
    book: { g: "objects", h: 150, c: "blue", draw(P, o) {
      P.shape([[-130, -20], [0, 0], [130, -20], [130, -130], [0, -110], [-130, -130]], o.c || "blue", { w: 9 });
      P.shape([[-118, -36], [0, -16], [0, -120], [-118, -140]], "white", { w: 6 }); P.shape([[118, -36], [0, -16], [0, -120], [118, -140]], "white", { w: 6 });
      for (const y of [-110, -90, -70, -50]) { P.line([[-100, y - 14], [-22, y]], 3.5, "gray", { p: 0.7 }); P.line([[22, y], [100, y - 14]], 3.5, "gray", { p: 0.7 }); }
    } },
    ball: { g: "objects", h: 130, c: "red", draw(P, o) {
      const cx = 0, cy = -64, r = 62, cols = [o.c || "red", "yellow", "sky", "white", "green", "yellow"];
      P.shape(ell(cx, cy, r, r, 30), null);
      for (let i = 0; i < 6; i++) { const a0 = (TAU * i) / 6, a1 = (TAU * (i + 1)) / 6; P.fill([[cx, cy], ...arcPts(cx, cy, r, r, a0, a1, 6)], cols[i], { p: 0.9, gap: 6 }); }
      P.line(ell(cx, cy, r, r, 30), 9, "line", { closed: true }); P.dot(cx, cy, 8, "white");
    } },
    bed: { g: "objects", h: 200, c: "sky", c2: "brown", draw(P, o) {
      const wood = o.c2 || "brown";
      P.shape(rrect(-190, -200, 34, 200, 10), wood); P.shape(rrect(160, -140, 30, 140, 10), wood);
      P.shape(rrect(-170, -110, 350, 56, 10), wood);
      P.shape(rrect(-150, -158, 90, 50, 22), "white", { w: 7 });
      P.shape([[-64, -150], [176, -150], [176, -76], [-64, -76]], o.c || "sky", { cross: true });
      P.line([[-20, -150], [-20, -76]], 4, "white"); P.line([[60, -150], [60, -76]], 4, "white"); P.line([[140, -150], [140, -76]], 4, "white");
    } },
    umbrella: { g: "objects", h: 260, c: "red", draw(P, o) {
      P.line([[0, -180], [0, -24], [-4, -6], [-22, -4], [-28, -18]], 8, "brown");
      const top = arcPts(0, -170, 130, 100, Math.PI, TAU, 22), edge = [];
      for (let i = 0; i <= 4; i++) { const x0 = 130 - i * 65; edge.push(...arcPts(x0 - 32.5, -170, 32.5, 20, 0, Math.PI, 6)); }
      P.shape(top.concat(edge), o.c || "red", { cross: true });
      P.line([[0, -270], [0, -290]], 7);
    } },
    toothbrush: { g: "objects", h: 120, c: "sky", draw(P, o) {
      P.shape(rrect(-150, -48, 230, 28, 14), o.c || "sky", { cross: true });
      P.shape(rect(64, -92, 70, 44), "white", { w: 6 });
      for (const x of [76, 92, 108, 122]) P.line([[x, -90], [x, -52]], 3, "sky", { p: 0.8 });
      P.shape(blob(98, -110, 40, 18, 4, 0.2, 2), "white", { lc: "green", w: 6 });
    } },
    gift: { g: "objects", h: 200, c: "red", c2: "yellow", draw(P, o) {
      P.shape(rect(-90, -130, 180, 130), o.c || "red", { cross: true });
      P.shape(rect(-104, -160, 208, 36), o.c || "red", { w: 8 });
      P.fill(rect(-14, -160, 28, 160), o.c2 || "yellow", { p: 1, gap: 5 });
      P.shape(ell(-30, -178, 30, 18, 14, 0.4), o.c2 || "yellow", { w: 6 }); P.shape(ell(30, -178, 30, 18, 14, -0.4), o.c2 || "yellow", { w: 6 });
    } },
    heart: { g: "objects", h: 140, sky: true, c: "red", draw(P, o) {
      const h = []; for (let i = 0; i < 36; i++) { const t = (TAU * i) / 36; h.push([3.6 * 16 * Math.pow(Math.sin(t), 3), -70 - 3.6 * (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t))]); }
      P.shape(h, o.c || "red", { cross: true, lc: o.c2 || "line" });
    } },
  };

  // ---------------- grounds: pen + picture rect R {x0,y0,x1,y1}; draws to the page bottom unless o.clip; returns the ground line y
  const wav = (x0, x1, y, amp, n, ph = 0) => { const o = []; for (let i = 0; i <= n; i++) { const x = x0 + ((x1 - x0) * i) / n; o.push([x, y + Math.sin(i * 1.3 + ph) * amp + Math.sin(i * 0.5 + ph * 2) * amp * 0.6]); } return o; };
  function skyStrip(P, R, c = "sky", h = 0.1) {
    const y = R.y0 + (R.y1 - R.y0) * h, top = [[R.x0, R.y0], [R.x1, R.y0]], low = wav(R.x1, R.x0, y, 8, 12, 1);
    P.fill(top.concat(low), c, { p: 0.5, gap: 9, ang: 0.15, over: 0 });
  }
  const posies = (P, R, gy, bot, k0 = 0) => { for (let i = 0; i < 6; i++) { const x = R.x0 + 70 + ((R.x1 - R.x0 - 140) * ((i * 0.37 + k0 * 0.21) % 1)), y = gy + 120 + ((i * 131 + k0 * 57) % Math.max(60, bot - gy - 200)); if (y > bot - 40) continue; for (let j = 0; j < 5; j++) { const a = (TAU * j) / 5; P.fill(ell(x + Math.cos(a) * 19, y + Math.sin(a) * 19, 15, 11, 10, a), ["pink", "yellow", "white", "red"][(i + k0) % 4], { gap: 3, p: 0.95, over: 0 }); } P.dot(x, y, 8, "orange"); } };
  const GROUNDS = {
    plain(P, R) { const gy = R.y0 + (R.y1 - R.y0) * 0.82; for (let i = 0; i < 7; i++) { const x = R.x0 + 60 + ((R.x1 - R.x0 - 120) * i) / 6; P.line([[x - 10, gy + 4], [x - 4, gy - 16], [x, gy + 4], [x + 6, gy - 14], [x + 10, gy + 4]], 4, "green", { p: 0.8 }); } return gy; },
    meadow(P, R, o) {
      const gy = R.y0 + (R.y1 - R.y0) * 0.7, bot = o.clip ? R.y1 : 1920; skyStrip(P, R);
      const hill = wav(R.x0 - 10, R.x1 + 10, gy - 40, 10, 10, 0.5); P.fill(hill.concat([[R.x1 + 10, bot], [R.x0 - 10, bot]]), "green", { p: 0.8, gap: 8, ang: 0.2 }); P.line(hill, 9);
      for (let i = 0; i < 9; i++) { const x = R.x0 + 50 + ((R.x1 - R.x0 - 100) * i) / 8, y = gy + 40 + (i % 3) * 60; if (y < bot - 20) P.line([[x - 8, y], [x - 2, y - 18], [x + 2, y], [x + 8, y - 14]], 4, "leaf", { p: 0.8 }); }
      if (!o.clip) posies(P, R, gy, bot, 1);
      return gy;
    },
    hills(P, R, o) {
      const gy = R.y0 + (R.y1 - R.y0) * 0.72, bot = o.clip ? R.y1 : 1920; skyStrip(P, R);
      const back = arcPts((R.x0 + R.x1) * 0.7, gy - 30, (R.x1 - R.x0) * 0.55, 180, Math.PI, TAU, 20); P.fill(back.concat([[back[back.length - 1][0], gy]]), "leaf", { p: 0.75, gap: 8 }); P.line(back, 8);
      const front = wav(R.x0 - 10, R.x1 + 10, gy - 20, 12, 10, 2); P.fill(front.concat([[R.x1 + 10, bot], [R.x0 - 10, bot]]), "green", { p: 0.8, gap: 8, ang: -0.2 }); P.line(front, 9);
      if (!o.clip) posies(P, R, gy, bot, 2);
      return gy;
    },
    room(P, R, o) {
      const gy = R.y0 + (R.y1 - R.y0) * 0.74, bot = o.clip ? R.y1 : 1920;
      P.fill(rect(R.x0, R.y0, R.x1 - R.x0, gy - R.y0), o.wall || "peach", { p: 0.45, gap: 10, ang: 1.2, over: 0 });
      P.fill(rect(R.x0, gy, R.x1 - R.x0, bot - gy), "tan", { p: 0.75, gap: 8, ang: 0.05, over: 0 }); P.line([[R.x0 - 5, gy], [R.x1 + 5, gy]], 9);
      for (let x = R.x0 + 90; x < R.x1; x += 170) P.line([[x, gy + 8], [x - 40, Math.min(bot, gy + 400)]], 4, "brown", { p: 0.6 });
      const wx = R.x0 + (R.x1 - R.x0) * 0.62, wy = R.y0 + (R.y1 - R.y0) * 0.1, ww = (R.x1 - R.x0) * 0.3, wh = (gy - R.y0) * 0.42;
      P.shape(rect(wx, wy, ww, wh), o.night ? "blue" : "sky", { w: 9, p: 0.8 }); P.line([[wx + ww / 2, wy], [wx + ww / 2, wy + wh]], 7); P.line([[wx, wy + wh / 2], [wx + ww, wy + wh / 2]], 7);
      P.shape([[wx - 30, wy - 10], [wx + 30, wy - 10], [wx + 6, wy + wh + 20], [wx - 34, wy + wh + 20]], "pink", { p: 0.8, w: 7 });
      P.shape([[wx + ww - 30, wy - 10], [wx + ww + 30, wy - 10], [wx + ww + 34, wy + wh + 20], [wx + ww - 6, wy + wh + 20]], "pink", { p: 0.8, w: 7 });
      return gy;
    },
    sea(P, R, o) {
      const gy = R.y0 + (R.y1 - R.y0) * 0.8, sy = R.y0 + (R.y1 - R.y0) * 0.38, bot = o.clip ? R.y1 : 1920; skyStrip(P, R);
      const top = wav(R.x0 - 10, R.x1 + 10, sy, 8, 14), shore = wav(R.x1 + 10, R.x0 - 10, gy - 30, 10, 12, 1);
      P.fill(top.concat(shore), "blue", { p: 0.6, gap: 9, ang: 0.05 }); P.line(top, 8);
      for (let k = 1; k < 4; k++) P.line(wav(R.x0 + 30, R.x1 - 30, sy + k * (gy - 30 - sy) / 4, 8, 12, k), 5, "sky");
      const sand = wav(R.x0 - 10, R.x1 + 10, gy - 30, 10, 12, 1); P.fill(sand.concat([[R.x1 + 10, bot], [R.x0 - 10, bot]]), "yellow", { p: 0.7, gap: 8 }); P.line(sand, 8);
      return gy;
    },
    night(P, R, o) {
      const gy = R.y0 + (R.y1 - R.y0) * 0.74, bot = o.clip ? R.y1 : 1920;
      const hill = wav(R.x0 - 10, R.x1 + 10, gy - 30, 14, 9, 3); P.fill(hill.concat([[R.x1 + 10, bot], [R.x0 - 10, bot]]), "leaf", { p: 0.85, gap: 8, ang: 0.25, cross: true }); P.line(hill, 9);
      return gy;
    },
    snow(P, R, o) {
      const gy = R.y0 + (R.y1 - R.y0) * 0.72, bot = o.clip ? R.y1 : 1920; skyStrip(P, R, "sky", 0.14);
      const hill = wav(R.x0 - 10, R.x1 + 10, gy - 30, 12, 8, 4); P.line(hill, 9);
      for (let k = 0; k < 4; k++) { const y = gy + 30 + k * 90; if (y < bot) P.line(wav(R.x0 + 40 + k * 60, R.x0 + 300 + k * 160, y, 4, 6, k), 7, "sky", { p: 0.7 }); }
      return gy;
    },
    town(P, R, o) {
      const gy = R.y0 + (R.y1 - R.y0) * 0.7, bot = o.clip ? R.y1 : 1920; skyStrip(P, R);
      for (let i = 0; i < 5; i++) { const x = R.x0 + 20 + i * ((R.x1 - R.x0) / 5), w = (R.x1 - R.x0) / 5 - 30, h = 90 + ((i * 37) % 70); P.shape(rect(x, gy - 40 - h, w, h), ["peach", "pink", "sky", "tan", "yellow"][i], { p: 0.45, w: 6, gap: 9 }); P.shape([[x - 6, gy - 40 - h], [x + w / 2, gy - 90 - h], [x + w + 6, gy - 40 - h]], "red", { p: 0.5, w: 6 }); }
      P.fill(rect(R.x0 - 10, gy - 40, R.x1 - R.x0 + 20, 40), "gray", { p: 0.5, gap: 8 }); P.line([[R.x0 - 10, gy - 40], [R.x1 + 10, gy - 40]], 6);
      P.fill(rect(R.x0 - 10, gy, R.x1 - R.x0 + 20, Math.min(170, bot - gy)), "gray", { p: 0.75, gap: 8, ang: 0.05 }); P.line([[R.x0 - 10, gy], [R.x1 + 10, gy]], 8);
      for (let x = R.x0 + 40; x < R.x1; x += 150) P.line([[x, gy + 80], [x + 70, gy + 80]], 9, "white");
      if (bot > gy + 170) P.fill(rect(R.x0 - 10, gy + 170, R.x1 - R.x0 + 20, bot - gy - 170), "green", { p: 0.7, gap: 8 });
      return gy + 110;
    },
  };

  // ---------------- page borders (decor in the page margin, drawn with the ground)
  const BORDERS = {
    none() {},
    dash(P, b) { const seg = (a, c, n) => { for (let i = 0; i < n; i += 2) P.line([[a[0] + ((c[0] - a[0]) * i) / n, a[1] + ((c[1] - a[1]) * i) / n], [a[0] + ((c[0] - a[0]) * (i + 1)) / n, a[1] + ((c[1] - a[1]) * (i + 1)) / n]], 8, "accent"); }; seg([b.x0, b.y0], [b.x1, b.y0], 19); seg([b.x1, b.y0], [b.x1, b.y1], 35); seg([b.x1, b.y1], [b.x0, b.y1], 19); seg([b.x0, b.y1], [b.x0, b.y0], 35); },
    scallop(P, b) { const run = (a, c, n, out) => { const pts = []; for (let i = 0; i < n; i++) { const x0 = a[0] + ((c[0] - a[0]) * i) / n, y0 = a[1] + ((c[1] - a[1]) * i) / n, x1 = a[0] + ((c[0] - a[0]) * (i + 1)) / n, y1 = a[1] + ((c[1] - a[1]) * (i + 1)) / n, mx = (x0 + x1) / 2, my = (y0 + y1) / 2, r = Math.hypot(x1 - x0, y1 - y0) / 2, ang = Math.atan2(y1 - y0, x1 - x0); pts.push(...arcPts(mx, my, r, r, ang + Math.PI, ang + Math.PI + (out ? -Math.PI : Math.PI), 6).map(([x, y]) => [x, y])); } P.line(pts, 8, "accent"); }; run([b.x0, b.y0], [b.x1, b.y0], 12, true); run([b.x1, b.y0], [b.x1, b.y1], 22, true); run([b.x1, b.y1], [b.x0, b.y1], 12, true); run([b.x0, b.y1], [b.x0, b.y0], 22, true); },
    stars(P, b) { const pts = []; for (let i = 0; i <= 8; i++) { pts.push([b.x0 + ((b.x1 - b.x0) * i) / 8, b.y0], [b.x0 + ((b.x1 - b.x0) * i) / 8, b.y1]); } for (let i = 1; i < 14; i++) { pts.push([b.x0, b.y0 + ((b.y1 - b.y0) * i) / 14], [b.x1, b.y0 + ((b.y1 - b.y0) * i) / 14]); } pts.forEach(([x, y], i) => P.shape(star(x, y, 20, 9, 5, -Math.PI / 2 + i * 0.3), i % 2 ? "yellow" : "accent", { w: 5, gap: 4 })); },
    flowers(P, b) { const at = [[b.x0, b.y0], [b.x1, b.y0], [b.x0, b.y1], [b.x1, b.y1], [(b.x0 + b.x1) / 2, b.y0], [(b.x0 + b.x1) / 2, b.y1], [b.x0, (b.y0 + b.y1) / 2], [b.x1, (b.y0 + b.y1) / 2]]; P.line([[b.x0, b.y0], [b.x1, b.y0], [b.x1, b.y1], [b.x0, b.y1]], 6, "green", { closed: true, p: 0.7 }); at.forEach(([x, y], i) => { for (let k = 0; k < 5; k++) { const a = (TAU * k) / 5 + i; P.shape(ell(x + Math.cos(a) * 14, y + Math.sin(a) * 14, 12, 9, 10, a), i % 2 ? "pink" : "accent", { w: 4, gap: 4 }); } P.dot(x, y, 7, "yellow"); }); },
    zigzag(P, b) { const run = (a, c, n) => { const pts = []; for (let i = 0; i <= n; i++) { const t = i / n, nx = -(c[1] - a[1]), ny = c[0] - a[0], l = Math.hypot(nx, ny) || 1, k = i % 2 ? 12 : -12; pts.push([a[0] + (c[0] - a[0]) * t + (nx / l) * k, a[1] + (c[1] - a[1]) * t + (ny / l) * k]); } P.line(pts, 7, "accent"); }; run([b.x0, b.y0], [b.x1, b.y0], 40); run([b.x1, b.y0], [b.x1, b.y1], 72); run([b.x1, b.y1], [b.x0, b.y1], 40); run([b.x0, b.y1], [b.x0, b.y0], 72); },
  };

  Object.assign(K, { pen, PARTS, GROUNDS, BORDERS, face });
})(typeof window !== "undefined" ? (window.CB = window.CB || {}) : (globalThis.CB = globalThis.CB || {}));
// genhaha:9c69e6c2aece
