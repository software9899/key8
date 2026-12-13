// fs-world.js — field-story sets. An env = depth layers { p (parallax 0…1.4), blur, draw(ctx, th, o, R) } painted ONCE per shot into a cached
// canvas (blur baked in) and moved by the camera each frame. x runs −PAD…W+PAD so pans never show an edge. Layers with p > 1 are foreground
// (drawn after the actors). Every colour goes through the light theme (FSK.THEMES) so one set reads as dawn, noon, dusk or night.
(function (K) {
  const { W, H, TAU, clamp, lerp, mix, rgba, shade, rrect, circle, ellipse, poly, fill, seg, vgrad, text, softShadow, glow, tint } = K;
  const PAD = 380;

  // ---- sky (not cached: cheap, and the sun glow sits on it) ----
  function sky(ctx, th, o = {}) {
    ctx.fillStyle = vgrad(ctx, 0, o.horizon || 1180, th.sky); ctx.fillRect(-PAD, 0, W + PAD * 2, H);
    if (th.sun && o.sun !== false) { const [sx, sy, sc] = th.sun; const x = sx * W, y = sy * H; glow(ctx, x, y, 620, sc, 0.55); glow(ctx, x, y, 170, "#ffffff", 0.75); circle(ctx, x, y, 46); fill(ctx, rgba("#fffaf0", 0.95)); }
    if (th.moon) { const x = th.moon[0] * W, y = th.moon[1] * H; glow(ctx, x, y, 260, "#cfd8ff", 0.25); circle(ctx, x, y, 34); fill(ctx, "#eef0ff"); }
    if (th.night) { const R = K.rng(77); for (let i = 0; i < 70; i++) { circle(ctx, R() * W, R() * 900, 1 + R() * 2); fill(ctx, rgba("#ffffff", 0.3 + R() * 0.5)); } }
    if (!th.night && o.clouds !== false) { const R = K.rng(o.seed || 3); for (let i = 0; i < 4; i++) { const x = -200 + R() * (W + 400), y = 200 + R() * 520, s = 120 + R() * 160; ctx.globalAlpha = 0.35; ellipse(ctx, x, y, s * 1.6, s * 0.22); fill(ctx, mix(th.sky[3], "#ffffff", 0.5)); ellipse(ctx, x + s * 0.5, y - s * 0.12, s * 0.8, s * 0.18); fill(ctx, mix(th.sky[3], "#ffffff", 0.6)); ctx.globalAlpha = 1; } }
  }
  const haze = (ctx, th, a, y0 = 0, y1 = H) => { ctx.fillStyle = rgba(th.haze, a); ctx.fillRect(-PAD, y0, W + PAD * 2, y1 - y0); };

  // ---- shared pieces ----
  function wire(ctx, x1, y1, x2, y2, sag, w = 3, c = "#26232a") { ctx.beginPath(); ctx.moveTo(x1, y1); ctx.quadraticCurveTo((x1 + x2) / 2, Math.max(y1, y2) + sag, x2, y2); ctx.lineWidth = w; ctx.strokeStyle = c; ctx.stroke(); }
  function pole(ctx, x, top, base, th) {
    const c = tint("#8c8a86", th);
    rrect(ctx, x - 13, top, 26, base - top, 6); fill(ctx, vgrad(ctx, top, base, [shade(c, 0.1), c, shade(c, -0.25)]));
    ctx.fillStyle = rgba("#000", 0.18); ctx.fillRect(x + 3, top, 10, base - top);
    [[top + 40, 120], [top + 100, 90]].forEach(([y, w]) => { rrect(ctx, x - w / 2, y, w, 12, 4); fill(ctx, shade(c, -0.35)); });
    rrect(ctx, x + 14, top + 150, 34, 50, 6); fill(ctx, shade(c, -0.15));   // transformer box
  }
  function tree(ctx, x, y, s, th, R, col = "#5f8a4f") {
    const c = tint(col, th);
    seg(ctx, x, y, x + 6 * s, y - 120 * s, 18 * s, tint("#5a4636", th));
    for (let i = 0; i < 7; i++) { const a = (i / 7) * TAU, r = 70 * s * (0.8 + R() * 0.4); circle(ctx, x + Math.cos(a) * 60 * s, y - 170 * s + Math.sin(a) * 45 * s, r); fill(ctx, shade(c, -0.12 + R() * 0.12)); }
    circle(ctx, x - 20 * s, y - 200 * s, 70 * s); fill(ctx, shade(c, 0.12));
  }
  function plant(ctx, x, y, s, th, R, col = "#4f7d45") {   // potted plant (fg + props)
    const c = tint(col, th);
    for (let i = 0; i < 9; i++) { const a = -Math.PI / 2 + (i - 4) * 0.28 + (R() - 0.5) * 0.2, L = (150 + R() * 90) * s; ctx.save(); ctx.translate(x, y - 40 * s); ctx.rotate(a + Math.PI / 2); ellipse(ctx, 0, -L / 2, 22 * s, L / 2); fill(ctx, shade(c, -0.15 + R() * 0.3)); ctx.restore(); }
    rrect(ctx, x - 60 * s, y - 60 * s, 120 * s, 70 * s, 12 * s); fill(ctx, tint("#b0573a", th));
  }

  // ---- SOI: Thai side street — skyline, shophouses, power poles + sagging wires, sidewalk, road ----
  function shophouse(ctx, x, w, floors, col, th, R, sign) {
    const fh = 175, base = 1180, top = base - floors * fh - 40, c = tint(col, th);
    ctx.fillStyle = vgrad(ctx, top, base, [shade(c, 0.08), c, shade(c, -0.12)]); ctx.fillRect(x, top, w, base - top);
    ctx.fillStyle = shade(c, -0.2); ctx.fillRect(x, top, w, 14); ctx.fillRect(x + w - 8, top, 8, base - top);   // parapet + party wall
    for (let f = 1; f < floors; f++) {                       // upper floors: windows + balcony rail
      const y = base - (f + 1) * fh + 30;
      for (let k = 0; k < 2; k++) { const wx = x + 34 + k * (w / 2), ww = w / 2 - 68; rrect(ctx, wx, y, ww, 104, 4); fill(ctx, th.night ? (R() > 0.5 ? "#ffd58a" : "#2a2f45") : vgrad(ctx, y, y + 104, [shade(th.sky[1], 0.2), shade(th.sky[2], -0.2)])); ctx.fillStyle = shade(c, -0.3); ctx.fillRect(wx + ww / 2 - 3, y, 6, 104); ctx.fillRect(wx, y + 50, ww, 5); }
      ctx.fillStyle = shade(c, -0.3); ctx.fillRect(x + 12, y + 118, w - 24, 8); for (let r = x + 20; r < x + w - 16; r += 22) ctx.fillRect(r, y + 126, 4, 34);
      if (R() > 0.5) { rrect(ctx, x + w - 92, y + 66, 64, 40, 4); fill(ctx, tint("#d9d6cf", th)); }   // AC unit
    }
    const sy = base - fh + 6;                                 // ground floor: sign + shutter
    rrect(ctx, x + 14, sy, w - 28, 40, 4); fill(ctx, tint(sign?.color || "#c94b3c", th));
    if (sign?.text) text(ctx, sign.text, x + w / 2, sy + 21, 26, "#fff6e8", 700);
    const shTop = sy + 48, shH = base - shTop; ctx.fillStyle = tint("#a7a8a6", th); ctx.fillRect(x + 22, shTop, w - 44, shH);
    ctx.fillStyle = rgba("#000", 0.12); for (let y = shTop + 8; y < base; y += 14) ctx.fillRect(x + 22, y, w - 44, 3);
    if (sign?.open) { ctx.fillStyle = th.night ? "#ffcf86" : shade(c, -0.55); ctx.fillRect(x + 22, shTop + shH * 0.35, w - 44, shH * 0.65); }
  }
  const SOI = {
    floor: 1290, horizon: 1180,
    layers: [
      { p: 0.12, blur: 7, draw(ctx, th, o, R) {
        const c = mix(th.haze, th.sky[1], 0.45);
        for (let x = -PAD; x < W + PAD; x += 70 + R() * 90) { const h = 140 + R() * 420, w = 60 + R() * 120; ctx.fillStyle = shade(c, -0.05 - R() * 0.08); ctx.fillRect(x, 1180 - h, w, h); if (th.night) for (let k = 0; k < 6; k++) { ctx.fillStyle = rgba("#ffd58a", 0.6); ctx.fillRect(x + 8 + R() * (w - 16), 1180 - h + 12 + R() * (h - 30), 6, 8); } }
        haze(ctx, th, 0.35, 600, 1180);
      } },
      { p: 0.6, blur: 1.4, draw(ctx, th, o, R) {
        const cols = o.colors || ["#d8c2a2", "#c5d0bd", "#e3b79c", "#b8c6cf", "#e2d3a6", "#cdb7c7"], signs = o.signs || [{ text: "ร้านข้าวแกง", color: "#c94b3c", open: true }, { color: "#2f6aa3" }, { text: "ร้านซ่อม", color: "#3c8a5a" }, { color: "#d29a2c", open: true }, { color: "#8b4fa0" }];
        let x = -PAD, i = 0; while (x < W + PAD) { const w = 250 + R() * 80; shophouse(ctx, x, w, 2 + (R() > 0.55 ? 1 : 0), cols[i % cols.length], th, R, signs[i % signs.length]); x += w; i++; }
        const poles = []; for (let px = -PAD + 160; px < W + PAD; px += 540) { pole(ctx, px, 520, 1200, th); poles.push(px); }
        for (let k = 0; k < poles.length - 1; k++) for (let wv = 0; wv < 5; wv++) wire(ctx, poles[k], 560 + wv * 22, poles[k + 1], 560 + wv * 22, 40 + wv * 12 + R() * 20, 2.6, rgba("#1d1b22", 0.85));
        for (let wv = 0; wv < 3; wv++) wire(ctx, -PAD, 470 + wv * 30, W + PAD, 520 + wv * 26, 110, 2.2, rgba("#1d1b22", 0.7));   // long drop wires
        haze(ctx, th, 0.08, 300, 1180);
      } },
      { p: 1, blur: 0, draw(ctx, th, o, R) {
        const sw = tint("#bdb3a4", th);
        ctx.fillStyle = vgrad(ctx, 1180, 1300, [shade(sw, -0.1), sw]); ctx.fillRect(-PAD, 1180, W + PAD * 2, 120);
        ctx.fillStyle = rgba("#000", 0.08); for (let x = -PAD; x < W + PAD; x += 96) ctx.fillRect(x, 1180, 3, 120);
        ctx.fillStyle = tint("#e9e3d6", th); ctx.fillRect(-PAD, 1296, W + PAD * 2, 18);    // curb
        for (let x = -PAD; x < W + PAD; x += 120) { ctx.fillStyle = tint((Math.floor((x + PAD) / 120) % 2) ? "#d9443a" : "#f2efe8", th); ctx.fillRect(x, 1300, 120, 12); }   // red-white kerb paint
        const road = tint("#57565c", th); ctx.fillStyle = vgrad(ctx, 1312, H, [shade(road, 0.08), road, shade(road, -0.2)]); ctx.fillRect(-PAD, 1312, W + PAD * 2, H - 1312);
        ctx.fillStyle = rgba("#ffffff", 0.06); for (let i = 0; i < 260; i++) { ctx.fillRect(-PAD + R() * (W + 2 * PAD), 1320 + R() * 600, 3 + R() * 6, 2); }
        ctx.fillStyle = tint("#e9e1c8", th); for (let x = -PAD; x < W + PAD; x += 220) ctx.fillRect(x, 1640, 120, 12);
      } },
    ],
    fg: { plant: (ctx, th, R) => { plant(ctx, -40, 1960, 2.4, th, R); }, plantR: (ctx, th, R) => { plant(ctx, 1120, 1960, 2.4, th, R); }, pole: (ctx, th) => { pole(ctx, 1010, -100, 1960, th); } },
  };

  // ---- FIELD: paddock / countryside — karst hills, trees, fence, grass ----
  function karst(ctx, x, base, w, h, c, R) { ctx.beginPath(); ctx.moveTo(x, base); const n = 6; for (let i = 0; i <= n; i++) { const t = i / n, bump = Math.sin(t * Math.PI) * h * (0.75 + R() * 0.35); ctx.lineTo(x + t * w, base - bump - (i % 2 ? 30 : 0)); } ctx.lineTo(x + w, base); ctx.closePath(); fill(ctx, c); }
  function fence(ctx, y, th, x0 = -PAD, x1 = W + PAD, gap = 260) {
    const c = tint("#8a6a4a", th);
    for (let x = x0; x < x1; x += gap) { rrect(ctx, x, y - 170, 22, 190, 4); fill(ctx, vgrad(ctx, y - 170, y + 20, [shade(c, 0.1), shade(c, -0.25)])); }
    [y - 150, y - 80].forEach((ry) => { ctx.fillStyle = vgrad(ctx, ry, ry + 22, [shade(c, 0.18), shade(c, -0.15)]); ctx.fillRect(x0, ry, x1 - x0, 22); ctx.fillStyle = rgba("#000", 0.15); ctx.fillRect(x0, ry + 18, x1 - x0, 4); });
  }
  function grass(ctx, y0, y1, th, R, n = 900, h = 26, col) {
    const c = tint(col || th.ground, th);
    for (let i = 0; i < n; i++) { const x = -PAD + R() * (W + PAD * 2), y = y0 + Math.pow(R(), 0.8) * (y1 - y0), k = (y - y0) / (y1 - y0), hh = h * (0.5 + k * 1.6) * (0.6 + R() * 0.8); seg(ctx, x, y, x + (R() - 0.5) * hh * 0.6, y - hh, 2 + k * 3, shade(c, -0.2 + R() * 0.35)); }
  }
  const FIELD = {
    floor: 1420, horizon: 1150,
    layers: [
      { p: 0.1, blur: 8, draw(ctx, th, o, R) { const c = mix(th.haze, th.sky[1], 0.35); for (let x = -PAD; x < W + PAD; x += 260 + R() * 200) karst(ctx, x, 1160, 300 + R() * 240, 260 + R() * 280, shade(c, -0.05 - R() * 0.1), R); haze(ctx, th, 0.3, 700, 1160); } },
      { p: 0.4, blur: 3, draw(ctx, th, o, R) { const c = tint(th.ground, th); ctx.fillStyle = shade(c, -0.08); ctx.beginPath(); ctx.moveTo(-PAD, 1160); for (let x = -PAD; x <= W + PAD; x += 60) ctx.lineTo(x, 1140 - Math.sin(x / 260) * 26); ctx.lineTo(W + PAD, 1200); ctx.lineTo(-PAD, 1200); fill(ctx, shade(c, -0.08)); for (let x = -PAD + 80; x < W + PAD; x += 300 + R() * 260) tree(ctx, x, 1170, 0.7 + R() * 0.5, th, R, o.treeColor); haze(ctx, th, 0.12, 900, 1200); } },
      { p: 1, blur: 0, draw(ctx, th, o, R) { const c = tint(th.ground, th); ctx.fillStyle = vgrad(ctx, 1150, H, [shade(c, 0.12), c, shade(c, -0.18)]); ctx.fillRect(-PAD, 1150, W + 2 * PAD, H - 1150); grass(ctx, 1160, H, th, R, 1300, 22); if (o.fence !== false) fence(ctx, o.fenceY || 1330, th); } },
    ],
    fg: { grass: (ctx, th, R) => { grass(ctx, 1760, 2000, th, R, 260, 120); }, fence: (ctx, th) => { const c = tint("#8a6a4a", th); ctx.fillStyle = shade(c, -0.1); ctx.fillRect(-PAD, 1700, W + 2 * PAD, 60); ctx.fillRect(-PAD, 1820, W + 2 * PAD, 60); ctx.fillRect(60, 1600, 60, 400); } },
  };

  // ---- ROOM: interior — wall, window with the theme's sky, floor, skirting ----
  const ROOM = {
    floor: 1500, horizon: 1380, sky: false,
    layers: [
      { p: 0.7, blur: 1.2, draw(ctx, th, o, R) {
        const wall = tint(o.wall || "#d9cbb5", th);
        ctx.fillStyle = vgrad(ctx, 0, 1380, [shade(wall, -0.18), wall, shade(wall, -0.06)]); ctx.fillRect(-PAD, 0, W + PAD * 2, 1380);
        const wx = o.windowX ?? 620, wy = 420, ww = 380, wh = 520;
        rrect(ctx, wx - 20, wy - 20, ww + 40, wh + 40, 8); fill(ctx, shade(wall, 0.25));
        ctx.save(); rrect(ctx, wx, wy, ww, wh, 4); ctx.clip(); ctx.fillStyle = vgrad(ctx, wy, wy + wh, th.sky); ctx.fillRect(wx, wy, ww, wh); if (th.sun) glow(ctx, wx + ww * 0.7, wy + wh * 0.6, 260, th.sun[2], 0.6); ctx.restore();
        ctx.fillStyle = shade(wall, 0.3); ctx.fillRect(wx + ww / 2 - 6, wy, 12, wh); ctx.fillRect(wx, wy + wh / 2 - 6, ww, 12);
        if (!th.night) { ctx.save(); ctx.globalCompositeOperation = "screen"; ctx.globalAlpha = 0.18; poly(ctx, [[wx, wy + wh], [wx + ww, wy + wh], [wx + ww - 260, 1380 + 300], [wx - 420, 1380 + 300]]); fill(ctx, th.light[0]); ctx.restore(); }
        if (o.tiles) { const tc = tint(o.tiles === true ? "#e8e2d6" : o.tiles, th); ctx.fillStyle = tc; ctx.fillRect(-PAD, 860, W + PAD * 2, 520); ctx.fillStyle = rgba("#000", 0.08); for (let ty = 860; ty < 1380; ty += 64) ctx.fillRect(-PAD, ty, W + PAD * 2, 3); for (let tx = -PAD; tx < W + PAD; tx += 64) ctx.fillRect(tx, 860, 3, 520); }
        if (o.clock !== false) { const cx = o.clockX ?? 900, cy = o.clockY ?? 520; circle(ctx, cx, cy, 64); fill(ctx, "#f6f1e7"); ctx.lineWidth = 8; ctx.strokeStyle = shade(wall, -0.5); ctx.stroke(); seg(ctx, cx, cy, cx, cy - 46, 6, "#333"); seg(ctx, cx, cy, cx + 32, cy + 10, 6, "#333"); }
      } },
      { p: 1, blur: 0, draw(ctx, th, o, R) {
        const fl = tint(o.floorColor || "#a27b57", th);
        ctx.fillStyle = shade(tint(o.wall || "#d9cbb5", th), -0.3); ctx.fillRect(-PAD, 1360, W + PAD * 2, 24);
        ctx.fillStyle = vgrad(ctx, 1384, H, [shade(fl, 0.05), fl, shade(fl, -0.25)]); ctx.fillRect(-PAD, 1384, W + PAD * 2, H - 1384);
        ctx.fillStyle = rgba("#000", 0.08); for (let y = 1420; y < H; y += 70 + (y - 1384) * 0.2) ctx.fillRect(-PAD, y, W + PAD * 2, 3);
      } },
    ],
    fg: { plant: (ctx, th, R) => { plant(ctx, -30, 1960, 2.4, th, R); } },
  };

  // ---- CLOSEUP: macro surface (skin / wood / paper / metal) with bokeh behind ----
  const SURF = { skin: ["#d9a07a", "#c78963"], wood: ["#a47a52", "#8a6342"], paper: ["#efe7d6", "#ddd2bc"], metal: ["#9aa1a8", "#6f767d"], fabric: ["#3d5a80", "#2f4866"] };
  const CLOSEUP = {
    floor: 1500, horizon: 0, sky: false,
    layers: [
      { p: 0.3, blur: 18, draw(ctx, th, o, R) { ctx.fillStyle = vgrad(ctx, 0, H, th.sky); ctx.fillRect(-PAD, 0, W + PAD * 2, H); for (let i = 0; i < 18; i++) { circle(ctx, -PAD + R() * (W + PAD * 2), R() * 1100, 30 + R() * 90); fill(ctx, rgba(i % 3 ? "#ffffff" : th.light[0], 0.08 + R() * 0.18)); } } },
      { p: 1, blur: 0, draw(ctx, th, o, R) {
        const [a, b] = SURF[o.surface || "skin"] || SURF.skin, y0 = o.top ?? 700;
        ctx.save(); ctx.beginPath(); ctx.moveTo(-PAD, y0 + 120); ctx.bezierCurveTo(200, y0 - 40, 800, y0 + 20, W + PAD, y0 - 60); ctx.lineTo(W + PAD, H); ctx.lineTo(-PAD, H); ctx.closePath();
        ctx.fillStyle = vgrad(ctx, y0 - 60, H, [shade(tint(a, th), 0.12), tint(a, th), tint(b, th)]); ctx.fill(); ctx.clip();
        for (let i = 0; i < 500; i++) { ctx.fillStyle = rgba(i % 2 ? "#ffffff" : "#5a3a2a", 0.03 + R() * 0.04); ctx.fillRect(-PAD + R() * (W + 2 * PAD), y0 - 60 + R() * (H - y0), 2 + R() * 3, 2 + R() * 3); }
        ctx.fillStyle = vgrad(ctx, y0 - 60, y0 + 240, [rgba("#ffffff", 0.22), rgba("#ffffff", 0)]); ctx.fillRect(-PAD, y0 - 60, W + PAD * 2, 300);
        ctx.restore();
      } },
    ],
    fg: {},
  };

  // ---- DARK: card backdrop (facts, morals, outro) ----
  const DARK = { floor: 1500, horizon: 0, sky: false, layers: [{ p: 0.2, blur: 0, draw(ctx, th, o) { ctx.fillStyle = vgrad(ctx, 0, H, ["#202026", "#17171c", "#111114"]); ctx.fillRect(-PAD, 0, W + PAD * 2, H); glow(ctx, 540, 820, 900, o.glow || "#3a3a48", 0.5); } }], fg: {} };

  const ENVS = { soi: SOI, field: FIELD, room: ROOM, closeup: CLOSEUP, dark: DARK };

  // bake an env's layers for one shot → [{ p, cv, fg }]
  function bakeEnv(name, th, o = {}, seed = 1) {
    const E = ENVS[name] || SOI, out = [];
    const mk = (draw, p, blur, fg) => {
      const cv = document.createElement("canvas"); cv.width = W + PAD * 2; cv.height = H; const c = cv.getContext("2d");
      c.translate(PAD, 0); if (blur) c.filter = `blur(${blur}px)`;
      if (blur) { const tmp = document.createElement("canvas"); tmp.width = cv.width; tmp.height = H; const t2 = tmp.getContext("2d"); t2.translate(PAD, 0); draw(t2); c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(tmp, 0, 0); }
      else draw(c);
      out.push({ p, cv, fg });
    };
    E.layers.forEach((L, i) => mk((c) => L.draw(c, th, o, K.rng(seed * 31 + i * 7 + 1)), L.p, o.blur?.[i] ?? L.blur, false));
    [].concat(o.fg || []).forEach((f, i) => { const fn = E.fg[f]; if (fn) mk((c) => fn(c, th, K.rng(seed * 13 + i + 5)), 1.35, 12, true); });
    return out;
  }

  Object.assign(K, { PAD, ENVS, sky, bakeEnv, plant, tree, pole, fence, grass, wire });
})(window.FSK = window.FSK || {});
// genhaha:35fbd1a5dda6
