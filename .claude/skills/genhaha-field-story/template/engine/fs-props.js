// fs-props.js — field-story world props (they live in the set, move with the camera, get the theme's tint).
//   PROPS[name](ctx, o, th, lt)   o = { x, y (base), s, …props-specific, plus animatable numbers already resolved }
(function (K) {
  const { TAU, clamp, lerp, mix, rgba, shade, rrect, circle, ellipse, poly, fill, seg, vgrad, text, softShadow, glow, tint, plant, tree } = K;
  function flame(ctx, x, y, w, h, t, seed = 1) {   // layered flickering tongues + glow (deterministic in t)
    if (h <= 1) return;
    glow(ctx, x, y - h * 0.35, Math.max(w, h) * 1.3, "#ff8a2a", 0.45);
    [["#d8361e", 1], ["#ff7a1c", 0.78], ["#ffc23a", 0.52], ["#fff2b0", 0.28]].forEach(([c, k], li) => {
      for (let i = 0; i < 5; i++) { const ph = t * (7 + i * 1.3) + seed * 3 + i * 2.1 + li, fx = x + (i - 2) * w * 0.32 * k, fh = h * k * (0.7 + 0.3 * Math.sin(ph) + (i === 2 ? 0.25 : 0)), fw = w * 0.34 * k * (0.9 + 0.1 * Math.sin(ph * 1.7));
        ctx.beginPath(); ctx.moveTo(fx - fw, y); ctx.bezierCurveTo(fx - fw, y - fh * 0.5, fx + Math.sin(ph) * fw * 0.6, y - fh * 0.8, fx + Math.sin(ph * 1.3) * fw * 0.5, y - fh); ctx.bezierCurveTo(fx + fw * 0.4, y - fh * 0.6, fx + fw, y - fh * 0.4, fx + fw, y); ctx.closePath(); fill(ctx, c); }
    });
  }
  const PROPS = {
    tap(ctx, o, th, lt) {   // concrete post with a wall tap + a plastic bucket; water when o.on > 0
      const s = o.s, x = o.x, y = o.y, c = tint("#a9b0b6", th), post = tint("#cfc8bb", th);
      softShadow(ctx, x + 60 * s, y, 200 * s, 22 * s, 0.3);
      ctx.fillStyle = vgrad(ctx, y - 560 * s, y, [shade(post, 0.08), post, shade(post, -0.15)]); ctx.fillRect(x - 46 * s, y - 560 * s, 92 * s, 560 * s); ctx.fillStyle = rgba("#000", 0.12); ctx.fillRect(x + 22 * s, y - 560 * s, 24 * s, 560 * s);
      rrect(ctx, x + 30 * s, y - 470 * s, 90 * s, 24 * s, 10 * s); fill(ctx, shade(c, 0.1)); rrect(ctx, x + 100 * s, y - 470 * s, 22 * s, 46 * s, 6 * s); fill(ctx, shade(c, -0.1)); circle(ctx, x + 60 * s, y - 488 * s, 18 * s); fill(ctx, tint("#d14a3a", th));
      const on = clamp(o.on ?? 0), bx = x + 112 * s;
      if (on > 0) { const top = y - 424 * s, bot = y - 190 * s; ctx.save(); ctx.globalAlpha = 0.85 * on; const g = ctx.createLinearGradient(bx - 9 * s, 0, bx + 9 * s, 0); g.addColorStop(0, "#cfe9ff"); g.addColorStop(0.5, "#ffffff"); g.addColorStop(1, "#9fd0f5"); ctx.fillStyle = g; ctx.fillRect(bx - 9 * s, top, 18 * s, (bot - top) * on); for (let i = 0; i < 8; i++) { const a = lt * 9 + i * 1.7; circle(ctx, bx + Math.sin(a) * 36 * s, bot - Math.abs(Math.cos(a)) * 26 * s, 5 * s); fill(ctx, "#e6f4ff"); } ctx.restore(); }
      const bc = tint("#3f84b8", th); poly(ctx, [[bx - 120 * s, y - 200 * s], [bx + 120 * s, y - 200 * s], [bx + 98 * s, y], [bx - 98 * s, y]]); fill(ctx, vgrad(ctx, y - 200 * s, y, [shade(bc, 0.1), shade(bc, -0.2)]));
      ellipse(ctx, bx, y - 200 * s, 120 * s, 22 * s); fill(ctx, shade(bc, 0.2)); ellipse(ctx, bx, y - 198 * s, 104 * s, 16 * s); fill(ctx, rgba("#cfeaff", 0.9));
    },
    calf(ctx, o, th) {   // big lower leg for a wound close-up: shorts hem, calf, sock, shoe — o.rot tilts it
      const s = o.s, sk = tint(o.skin || "#d9a27c", th);
      ctx.save(); ctx.translate(o.x, o.y); ctx.rotate(o.rot ?? -0.28); ctx.scale(s, s);
      ctx.save(); ctx.shadowColor = "rgba(0,0,0,.35)"; ctx.shadowBlur = 50; ctx.shadowOffsetX = 20;
      ctx.beginPath(); ctx.moveTo(-150, -900); ctx.bezierCurveTo(-200, -500, -210, -250, -150, 50); ctx.bezierCurveTo(-110, 300, -90, 420, -85, 520); ctx.lineTo(85, 520); ctx.bezierCurveTo(95, 380, 140, 150, 170, -100); ctx.bezierCurveTo(195, -400, 170, -700, 150, -900); ctx.closePath();
      const g = ctx.createLinearGradient(-210, 0, 200, 0); g.addColorStop(0, shade(sk, -0.28)); g.addColorStop(0.45, sk); g.addColorStop(0.75, shade(sk, 0.1)); g.addColorStop(1, shade(sk, -0.12)); ctx.fillStyle = g; ctx.fill(); ctx.restore();
      ctx.fillStyle = rgba("#fff", 0.12); ellipse(ctx, 60, -260, 45, 260, 0.05); ctx.fill();
      rrect(ctx, -110, 470, 220, 170, 30); fill(ctx, tint("#f2f2ef", th)); ctx.fillStyle = rgba("#000", 0.08); ctx.fillRect(-110, 500, 220, 10);
      ctx.beginPath(); ctx.moveTo(-120, 610); ctx.bezierCurveTo(-130, 760, 40, 790, 330, 760); ctx.bezierCurveTo(380, 740, 360, 660, 300, 640); ctx.lineTo(120, 590); ctx.closePath(); fill(ctx, tint(o.shoe || "#f4f4f2", th));
      ctx.fillStyle = tint("#e07a3f", th); ctx.fillRect(-130, 720, 470, 40);
      rrect(ctx, -230, -1100, 460, 260, 40); fill(ctx, tint(o.shorts || "#2f3a4f", th));
      ctx.restore();
    },
    counter(ctx, o, th) {   // kitchen counter: worktop at o.y − 350·s, cabinets to the floor; o.w width
      const s = o.s, w = (o.w || 700) * s, x0 = o.x - w / 2, top = o.y - 350 * s, c = tint(o.color || "#7b8f86", th);
      softShadow(ctx, o.x, o.y, w * 0.55, 20 * s, 0.35);
      ctx.fillStyle = vgrad(ctx, top, o.y, [shade(c, 0.05), shade(c, -0.2)]); ctx.fillRect(x0, top + 30 * s, w, o.y - top - 30 * s);
      for (let i = 0; i < Math.round(w / (230 * s)); i++) { const dx = x0 + 16 * s + i * 230 * s; rrect(ctx, dx, top + 60 * s, 200 * s, o.y - top - 90 * s, 8 * s); ctx.lineWidth = 4 * s; ctx.strokeStyle = shade(c, -0.25); ctx.stroke(); rrect(ctx, dx + 160 * s, top + 110 * s, 12 * s, 60 * s, 6 * s); fill(ctx, tint("#d9d6cf", th)); }
      rrect(ctx, x0 - 14 * s, top, w + 28 * s, 36 * s, 6 * s); fill(ctx, vgrad(ctx, top, top + 36 * s, [tint("#efe9df", th), tint("#cfc7ba", th)]));
    },
    stove(ctx, o, th) {   // gas hob sitting on a worktop at o.y; knob turns with o.gas (1 on, 0 off)
      const s = o.s, c = tint("#2d2f35", th);
      rrect(ctx, o.x - 200 * s, o.y - 34 * s, 400 * s, 34 * s, 8 * s); fill(ctx, c);
      [-100, 100].forEach((dx) => { ellipse(ctx, o.x + dx * s, o.y - 36 * s, 70 * s, 12 * s); fill(ctx, tint("#45474e", th)); });
      const kx = o.x + 160 * s, ky = o.y - 17 * s, g = clamp(o.gas ?? 1); circle(ctx, kx, ky, 14 * s); fill(ctx, tint("#c9c4bb", th)); seg(ctx, kx, ky, kx + Math.cos(-Math.PI / 2 + g * 1.4) * 12 * s, ky + Math.sin(-Math.PI / 2 + g * 1.4) * 12 * s, 4 * s, "#222");
      if (g > 0.05 && !o.fire) { ctx.save(); ctx.globalAlpha = g; for (let i = 0; i < 9; i++) { const fx = o.x - 140 * s + i * 10 * s; poly(ctx, [[fx, o.y - 40 * s], [fx + 5 * s, o.y - 58 * s], [fx + 10 * s, o.y - 40 * s]]); fill(ctx, "#5aa8ff"); } ctx.restore(); }
    },
    pan(ctx, o, th, lt) {   // frying pan with oil; o.fire 0…3 = flame height, o.lid 0…1 = lid sliding on, o.smoke 0…1
      const s = o.s, x = o.x, y = o.y, fire = Math.max(0, o.fire ?? 0), lid = clamp(o.lid ?? 0);
      seg(ctx, x - 150 * s, y - 20 * s, x - (o.handle ?? 250) * s, y - 34 * s, 22 * s, tint("#2a2a2e", th));
      ctx.beginPath(); ctx.moveTo(x - 160 * s, y - 40 * s); ctx.lineTo(x + 160 * s, y - 40 * s); ctx.lineTo(x + 130 * s, y); ctx.lineTo(x - 130 * s, y); ctx.closePath(); fill(ctx, tint("#34353b", th));
      ellipse(ctx, x, y - 40 * s, 160 * s, 22 * s); fill(ctx, tint("#c9962e", th));
      if (fire > 0.02) flame(ctx, x, y - 44 * s, 150 * s * Math.min(1.4, 0.6 + fire * 0.25), 220 * s * fire, lt, o.seed || 1);
      if (o.smoke) for (let i = 0; i < 6; i++) { const ph = (lt * 0.35 + i / 6) % 1; circle(ctx, x + Math.sin(ph * 6 + i) * 40 * s, y - 80 * s - ph * 520 * s, (30 + ph * 90) * s); fill(ctx, rgba("#d8d4d0", (1 - ph) * 0.35 * o.smoke)); }
      if (lid > 0) { const lx = lerp(x - 520 * s, x, K.easeOut(lid)), ly = lerp(y - 380 * s, y - 52 * s, K.easeOut(lid)); ctx.beginPath(); ctx.ellipse(lx, ly, 172 * s, 60 * s, 0, Math.PI, TAU); fill(ctx, tint("#b9bec4", th)); ellipse(ctx, lx, ly, 172 * s, 12 * s); fill(ctx, tint("#8f959b", th)); rrect(ctx, lx - 30 * s, ly - 78 * s, 60 * s, 22 * s, 10 * s); fill(ctx, tint("#2a2a2e", th)); ellipse(ctx, lx - 60 * s, ly - 40 * s, 60 * s, 12 * s, -0.2); fill(ctx, rgba("#ffffff", 0.35)); }
    },
    flame(ctx, o, th, lt) { flame(ctx, o.x, o.y, (o.w || 160) * o.s, (o.h || 260) * o.s * (o.size ?? 1), lt, o.seed || 2); },
    soap(ctx, o, th) { const s = o.s; rrect(ctx, o.x - 50 * s, o.y - 34 * s, 100 * s, 34 * s, 14 * s); fill(ctx, tint("#f2c4d2", th)); ellipse(ctx, o.x - 10 * s, o.y - 26 * s, 26 * s, 6 * s); fill(ctx, rgba("#ffffff", 0.6)); },
    bin(ctx, o, th) { const s = o.s, c = tint(o.color || "#2f7d59", th); softShadow(ctx, o.x, o.y, 90 * s, 14 * s); poly(ctx, [[o.x - 70 * s, o.y - 210 * s], [o.x + 70 * s, o.y - 210 * s], [o.x + 58 * s, o.y], [o.x - 58 * s, o.y]]); fill(ctx, vgrad(ctx, o.y - 210 * s, o.y, [shade(c, 0.1), shade(c, -0.2)])); rrect(ctx, o.x - 80 * s, o.y - 236 * s, 160 * s, 30 * s, 8 * s); fill(ctx, shade(c, -0.1)); },
    sign(ctx, o, th) { const s = o.s, c = tint(o.color || "#f2efe6", th); seg(ctx, o.x, o.y, o.x, o.y - 380 * s, 14 * s, tint("#6a6a6a", th)); rrect(ctx, o.x - 130 * s, o.y - 520 * s, 260 * s, 150 * s, 12 * s); fill(ctx, c); ctx.lineWidth = 6 * s; ctx.strokeStyle = tint("#c94b3c", th); ctx.stroke(); if (o.text) text(ctx, o.text, o.x, o.y - 445 * s, 44 * s, "#2a2a2a", 700); },
    gate(ctx, o, th) { const s = o.s, c = tint(o.color || "#3a3d44", th), w = (o.w || 520) * s, h = 300 * s; for (let i = 0; i <= 12; i++) seg(ctx, o.x - w / 2 + (i * w) / 12, o.y, o.x - w / 2 + (i * w) / 12, o.y - h, 8 * s, c); seg(ctx, o.x - w / 2, o.y - h * 0.9, o.x + w / 2, o.y - h * 0.9, 12 * s, c); seg(ctx, o.x - w / 2, o.y - h * 0.15, o.x + w / 2, o.y - h * 0.15, 12 * s, c); },
    plant(ctx, o, th) { plant(ctx, o.x, o.y, o.s, th, K.rng(o.seed || 4)); },
    tree(ctx, o, th) { tree(ctx, o.x, o.y, o.s * 1.6, th, K.rng(o.seed || 5)); },
    stool(ctx, o, th) { const s = o.s, c = tint(o.color || "#d6403a", th); rrect(ctx, o.x - 60 * s, o.y - 150 * s, 120 * s, 24 * s, 10 * s); fill(ctx, c); poly(ctx, [[o.x - 52 * s, o.y - 130 * s], [o.x + 52 * s, o.y - 130 * s], [o.x + 64 * s, o.y], [o.x - 64 * s, o.y]]); fill(ctx, shade(c, -0.15)); poly(ctx, [[o.x - 30 * s, o.y - 100 * s], [o.x + 30 * s, o.y - 100 * s], [o.x + 38 * s, o.y - 10 * s], [o.x - 38 * s, o.y - 10 * s]]); fill(ctx, shade(c, -0.4)); },
    scratch(ctx, o, th, lt) {   // three thin scratch lines drawn on (closeup env), o.draw 0…1, o.red 0…1 (pinkish, no blood by default)
      const s = o.s, d = clamp(o.draw ?? 1), red = o.red ?? 0.35;
      for (let i = 0; i < 3; i++) { const x0 = o.x - 160 * s + i * 60 * s, y0 = o.y - 60 * s + i * 30 * s, x1 = x0 + 300 * s, y1 = y0 + 90 * s; const k = clamp(d * 1.4 - i * 0.2); if (k <= 0) continue;
        seg(ctx, x0, y0, lerp(x0, x1, k), lerp(y0, y1, k), 14 * s, rgba(mix("#e8a090", "#c2404a", red), 0.55)); seg(ctx, x0, y0, lerp(x0, x1, k), lerp(y0, y1, k), 5 * s, rgba("#fff1ea", 0.5)); }
    },
    shoe(ctx, o, th) { const s = o.s; ellipse(ctx, o.x, o.y - 40 * s, 170 * s, 60 * s); fill(ctx, tint(o.color || "#f2f2f2", th)); rrect(ctx, o.x - 170 * s, o.y - 20 * s, 340 * s, 26 * s, 12 * s); fill(ctx, tint("#e07a3f", th)); for (let i = 0; i < 4; i++) seg(ctx, o.x - 60 * s + i * 30 * s, o.y - 86 * s, o.x - 40 * s + i * 30 * s, o.y - 62 * s, 6 * s, "#bbb"); },
    house(ctx, o, th) { const s = o.s, c = tint(o.color || "#e6d6b8", th), w = 520 * s, h = 420 * s; ctx.fillStyle = vgrad(ctx, o.y - h, o.y, [shade(c, 0.05), shade(c, -0.12)]); ctx.fillRect(o.x - w / 2, o.y - h, w, h); poly(ctx, [[o.x - w / 2 - 40 * s, o.y - h], [o.x, o.y - h - 200 * s], [o.x + w / 2 + 40 * s, o.y - h]]); fill(ctx, tint(o.roof || "#a5483c", th)); rrect(ctx, o.x - 60 * s, o.y - 230 * s, 120 * s, 230 * s, 6 * s); fill(ctx, tint("#7a5038", th)); rrect(ctx, o.x + 110 * s, o.y - 300 * s, 120 * s, 110 * s, 6 * s); fill(ctx, th.night ? "#ffd58a" : tint("#9cc3d9", th)); },
    clinic(ctx, o, th) { const s = o.s, c = tint("#eef0f0", th), w = 720 * s, h = 560 * s; ctx.fillStyle = vgrad(ctx, o.y - h, o.y, [c, shade(c, -0.12)]); ctx.fillRect(o.x - w / 2, o.y - h, w, h); rrect(ctx, o.x - w / 2 + 30 * s, o.y - h + 30 * s, w - 60 * s, 90 * s, 10 * s); fill(ctx, tint("#2f8f6f", th)); text(ctx, o.text || "โรงพยาบาล", o.x, o.y - h + 76 * s, 54 * s, "#ffffff", 700); ctx.fillStyle = tint("#d64545", th); ctx.fillRect(o.x - 20 * s, o.y - h - 110 * s, 40 * s, 110 * s); ctx.fillRect(o.x - 55 * s, o.y - h - 75 * s, 110 * s, 40 * s); for (let i = 0; i < 3; i++) { rrect(ctx, o.x - w / 2 + 60 * s + i * 220 * s, o.y - h + 170 * s, 160 * s, 130 * s, 6 * s); fill(ctx, tint("#9cc3d9", th)); } rrect(ctx, o.x - 90 * s, o.y - 220 * s, 180 * s, 220 * s, 6 * s); fill(ctx, tint("#7fb2cf", th)); },
  };
  Object.assign(K, { PROPS });
})(window.FSK = window.FSK || {});
// genhaha:35fbd1a5dda6
