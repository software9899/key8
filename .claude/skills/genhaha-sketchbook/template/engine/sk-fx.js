// sk-fx.js — Sketchbook effects and hand-made marks (templates/sketchbook): rain, ripples, glow, lantern, tone (night wash), scribble, rings (sound waves), mark (circle / underline / arrow / ? / ! …), text.
(function () {
  const { def, E, clamp, lerp, mulberry, el, PAL } = window.SK;

  /** Pencil rain: n slanted streaks falling forever. Options: x0,x1,y0,y1 (area), n, len, slant (px per px), speed, ramp (seconds to reach full n), color */
  def("rain", (o, H, g) => {
    const r = mulberry(o.seed ?? 17), n = o.n ?? 160, x0 = o.x0 ?? -200, x1 = o.x1 ?? H.W + 200, y0 = o.y0 ?? -60, y1 = o.y1 ?? H.H + 60, len = o.len ?? 46, sl = o.slant ?? 0.28, sp = o.speed ?? 900, ramp = o.ramp ?? 0;
    const drops = Array.from({ length: n }, () => ({ x: x0 + r() * (x1 - x0), y: r(), v: 0.75 + r() * 0.5, l: 0.6 + r() * 0.8 }));
    const p = el("path", { fill: "none", stroke: o.color || PAL.ink2, "stroke-width": o.w ?? 2.6, "stroke-linecap": "round", opacity: o.op ?? 0.62 }, g), span = y1 - y0;
    return (lt) => {
      const m = ramp > 0 ? Math.floor(n * clamp(lt / ramp) ** 1.4) : n; let d = "";
      for (let i = 0; i < m; i++) {
        const k = drops[i], yy = y0 + (((k.y * span + lt * sp * k.v) % span) + span) % span, xx = k.x - (yy - y0) * sl, L = len * k.l;
        d += `M${xx.toFixed(0)} ${yy.toFixed(0)}l${(-L * sl).toFixed(0)} ${L.toFixed(0)}`;
      }
      p.setAttribute("d", d);
    };
  }, { in: "fade", draw: 0.6 });

  /** Ripple rings on water: ellipses that grow and fade. { x, y, w, h, n, period } */
  def("ripples", (o, H, g) => {
    const r = mulberry(o.seed ?? 3), n = o.n ?? 10, items = Array.from({ length: n }, () => ({ x: (r() - 0.5) * (o.w ?? 800), y: (r() - 0.5) * (o.h ?? 120), ph: r(), per: (o.period ?? 1.6) * (0.8 + r() * 0.5), e: el("ellipse", { fill: "none", stroke: PAL.ink2, "stroke-width": 2.2 }, g) }));
    return (lt) => items.forEach((it) => { const k = (((lt / it.per + it.ph) % 1) + 1) % 1; set(it.e, { cx: it.x, cy: it.y, rx: 6 + 38 * k, ry: 2 + 11 * k, opacity: (0.75 * (1 - k)).toFixed(2) }); });
    function set(e, a) { for (const k in a) e.setAttribute(k, a[k]); }
  }, { in: "fade", draw: 0.5 });

  /** Warm light blob. { r, color, op, flicker } — the light of a lantern / window. */
  def("glow", (o, H, g) => {
    const c = o.color || PAL.glow, e = el("circle", { r: o.r ?? 140, fill: H.grad("glow" + c, "radial", { cx: 0.5, cy: 0.5, r: 0.5 }, [[0, c, 0.85], [0.45, c, 0.3], [1, c, 0]]) }, g);
    return (lt, P, abs) => { const f = o.flicker === false ? 1 : 1 + 0.07 * Math.sin(abs * 8.3 + (o.x || 0)) + 0.04 * Math.sin(abs * 17.1); e.setAttribute("opacity", ((o.op ?? 0.9) * f * P).toFixed(3)); e.setAttribute("r", ((o.r ?? 140) * (0.97 + 0.03 * f)).toFixed(1)); };
  }, { in: "fade", draw: 0.6 });

  /** Hanging paper-and-wire lantern. { s, glow } */
  def("lantern", (o, H, g) => {
    const ink = H.ink(g, o), s = o.s ?? 1, gl = o.glow ?? 120 * s;
    el("circle", { r: gl, cy: 30 * s, fill: H.grad("lt" + gl, "radial", { cx: 0.5, cy: 0.5, r: 0.5 }, [[0, "#ffd98a", 0.8], [0.5, "#ffd98a", 0.25], [1, "#ffd98a", 0]]) }, g);
    if (o.cord !== false) ink.line(0, -(o.cord ?? 60), 0, 0, { w: 2.4 });
    ink.poly([[-9 * s, 0], [9 * s, 0], [12 * s, 8 * s], [-12 * s, 8 * s]], true, { w: 2.6, fill: PAL.ink2, fop: 0.8 });
    ink.rect(-12 * s, 8 * s, 24 * s, 34 * s, { w: 2.6, fill: "#e8b45c", fop: 0.95 });
    ink.line(-4 * s, 8 * s, -4 * s, 42 * s, { w: 1.4, op: 0.6, dbl: false }); ink.line(4 * s, 8 * s, 4 * s, 42 * s, { w: 1.4, op: 0.6, dbl: false });
    ink.line(-13 * s, 43 * s, 13 * s, 43 * s, { w: 3 });
  }, { draw: 0.9 });

  /** Full-page colour wash (multiply) for dusk / night / storm. { color, op } */
  def("tone", (o, H, g) => {
    const e = el("rect", { x: -600, y: -600, width: H.W + 1200, height: H.H + 1200, fill: o.color || "#6b5233", style: `mix-blend-mode:${o.blend || "multiply"}` }, g);
    return (lt, P) => e.setAttribute("opacity", ((o.op ?? 0.5) * P).toFixed(3));
  }, { in: "fade", draw: 0.8 });

  /** Pencil scribble fill (zig-zag) inside a box: dark clouds, shadows. { w, h, gap, color } — origin = top-left */
  def("scribble", (o, H, g) => {
    const ink = H.ink(g, o), r = ink.r, w = o.w ?? 400, h = o.h ?? 160, step = o.gap ?? 8; let d = `M0 ${h / 2}`, up = true;
    for (let x = 0; x <= w; x += step) {   // a zig-zag that is only as tall as an ellipse at that x → a dark cloud / shadow of pencil shading
      const k = Math.sqrt(Math.max(0, 1 - Math.pow((x - w / 2) / (w / 2), 2))) * (0.9 + r() * 0.2), top = h / 2 - (h / 2) * k, bot = h / 2 + (h / 2) * k;
      d += `L${x.toFixed(0)} ${(up ? top : bot).toFixed(0)}`; up = !up;
    }
    ink.path(d, { w: o.lw ?? 2.4, c: o.color || PAL.ink2, op: o.op ?? 0.55, dbl: false });
  }, { draw: 1.4 });

  /** Sound waves ")))" that radiate from a point while t0…t1: { r0, r1, period, n } */
  def("rings", (o, H, g) => {
    const n = o.n ?? 3, per = o.period ?? 0.9, r0 = o.r0 ?? 20, r1 = o.r1 ?? 150, arcs = Array.from({ length: n }, () => [0, 1].map(() => el("path", { fill: "none", stroke: o.color || PAL.ink, "stroke-width": o.w ?? 3.4, "stroke-linecap": "round" }, g)));
    return (lt) => arcs.forEach((pair, i) => {
      const k = (((lt / per) - i / n) % 1 + 1) % 1, rr = lerp(r0, r1, k), a = 0.8;
      pair.forEach((p, j) => { const sg = j ? 1 : -1; p.setAttribute("d", `M${(sg * rr * Math.cos(a)).toFixed(1)} ${(-rr * Math.sin(a)).toFixed(1)}A${rr.toFixed(1)} ${rr.toFixed(1)} 0 0 ${j ? 1 : 0} ${(sg * rr * Math.cos(a)).toFixed(1)} ${(rr * Math.sin(a)).toFixed(1)}`); p.setAttribute("opacity", (0.95 * (1 - k)).toFixed(2)); });
    });
  }, { in: "fade", draw: 0.3 });

  /** Hand-made marks. kind: circle | underline | arrow | x | q | bang | spark | heart. { w, h, color } */
  def("mark", (o, H, g) => {
    const ink = H.ink(g, o), w = o.w ?? 120, h = o.h ?? w, kind = o.kind || "circle", c = o.color || PAL.accent, W = { w: o.lw ?? 4.4, c };
    if (kind === "circle") { ink.ell(0, 0, w / 2, h / 2, W); ink.ell(0, 0, w / 2 + 6, h / 2 + 4, { ...W, w: 2.6, a0: 2.2 }); }
    else if (kind === "underline") { ink.curve([[-w / 2, 0], [0, 6], [w / 2, -2]], W); ink.curve([[-w / 2 + 14, 14], [w * 0.1, 18], [w / 2 - 6, 10]], { ...W, w: 3 }); }
    else if (kind === "arrow") { ink.curve([[0, 0], [w * 0.35, -h * 0.35], [w, -h * 0.1]], W); ink.line(w, -h * 0.1, w - 26, -h * 0.1 - 18, W); ink.line(w, -h * 0.1, w - 22, -h * 0.1 + 14, W); }
    else if (kind === "x") { ink.line(-w / 2, -h / 2, w / 2, h / 2, W); ink.line(w / 2, -h / 2, -w / 2, h / 2, W); }
    else if (kind === "q") { ink.path(`M${-w * 0.28} ${-h * 0.2}C${-w * 0.28} ${-h * 0.62} ${w * 0.3} ${-h * 0.62} ${w * 0.26} ${-h * 0.2}C${w * 0.24} ${h * 0.05} ${0} ${h * 0.08} ${0} ${h * 0.3}`, W); ink.ell(0, h * 0.5, 4, 4, { ...W, w: 5, dbl: false }); }
    else if (kind === "bang") { ink.curve([[0, -h * 0.5], [3, -h * 0.1], [0, h * 0.2]], { ...W, w: 7 }); ink.ell(0, h * 0.42, 4, 4, { ...W, w: 6, dbl: false }); }
    else if (kind === "spark") { for (let i = 0; i < 8; i++) { const a = (i / 8) * 6.283 + 0.2, r0 = w * 0.3, r1 = w * (0.5 + (i % 2) * 0.14); ink.line(Math.cos(a) * r0, Math.sin(a) * r0, Math.cos(a) * r1, Math.sin(a) * r1, { ...W, dbl: false }); } }
    else if (kind === "heart") { ink.path(`M0 ${h * 0.4}C${-w * 0.7} ${-h * 0.1} ${-w * 0.3} ${-h * 0.6} 0 ${-h * 0.2}C${w * 0.3} ${-h * 0.6} ${w * 0.7} ${-h * 0.1} 0 ${h * 0.4}Z`, { ...W, }); ink.wash(`M0 ${h * 0.4}C${-w * 0.7} ${-h * 0.1} ${-w * 0.3} ${-h * 0.6} 0 ${-h * 0.2}C${w * 0.3} ${-h * 0.6} ${w * 0.7} ${-h * 0.1} 0 ${h * 0.4}Z`, c, 0.35); }
  }, { draw: 0.6 });

  /** A pen line through points (rope between houses, a river bank, a path): { pts: [[x,y],…], w, color, sag } — sag > 0 droops a rope between its first and last point. */
  def("line", (o, H, g) => {
    const ink = H.ink(g, o); let pts = o.pts;
    if (o.sag) { const a = pts[0], b = pts[pts.length - 1]; pts = [a, [(a[0] * 2 + b[0]) / 3, lerp(a[1], b[1], 0.33) + o.sag * 0.8], [(a[0] + b[0] * 2) / 3, lerp(a[1], b[1], 0.66) + o.sag * 0.8], b]; }
    ink.curve(pts, { w: o.w ?? 3, c: o.color || PAL.ink, dbl: o.dbl ?? false });
  }, { draw: 0.8 });

  /** Handwritten text that is written left → right. { text, size, color, anchor: "start|middle|end", weight } */
  def("text", (o, H, g) => {
    const size = o.size ?? 64, wt = o.weight ?? 600, tw = H.mw(o.text, size, wt), anchor = o.anchor || "middle", x0 = anchor === "middle" ? -tw / 2 : anchor === "end" ? -tw : 0;
    const id = "skc" + window.SK.uid(), cp = el("clipPath", { id }, g), cr = el("rect", { x: x0 - 20, y: -size * 1.2, height: size * 1.9, width: 0 }, cp);
    const t = el("text", { "font-family": "Mali, sans-serif", "font-weight": wt, "font-size": size, fill: o.color || PAL.ink, "text-anchor": anchor, "clip-path": `url(#${id})`, transform: `rotate(${o.tilt ?? -1.5})` }, g); t.textContent = o.text;
    return (lt, P) => cr.setAttribute("width", ((tw + 40) * P).toFixed(1));
  }, { draw: 1.0 });
})();
// genhaha:0569d641f1cf
