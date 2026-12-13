// fs-ui.js — field-story on-screen graphics, the heart of the look: a HUD clock racing a deadline, a checklist that ticks as the story
// goes, cream "fact" cards with a green tag + source line, icon-row stats, bar compares, white pill labels, chips, phone alerts,
// the moral card with a struck-out word, and the outro. Screen space (1080×1920) unless an item says anchor:"world".
//   UI[name](ctx, o, a, lt, th, env)   a = appear 0…1 (already eased in/out by the kit), lt = seconds into the shot
(function (K) {
  const { W, H, TAU, clamp, lerp, mix, rgba, shade, rrect, circle, ellipse, poly, fill, seg, vgrad, text, textW, font, glow, backOut, easeOut } = K;
  const C = { card: "#f7f2e8", ink: "#24222a", sub: "#5d5a63", faint: "#8d8a92", green: "#2f7d4f", red: "#d63c3c", yellow: "#f2c84b", gold: "#f3c35a", hud: "rgba(32,30,38,0.84)", line: "rgba(0,0,0,0.08)" };
  const seg_ = typeof Intl !== "undefined" && Intl.Segmenter ? new Intl.Segmenter("th", { granularity: "word" }) : null;
  function wrap(ctx, str, maxW, size, weight = 500) {
    font(ctx, size, weight); const out = []; let cur = "";
    for (const para of String(str).split("\n")) {
      const words = seg_ ? [...seg_.segment(para)].map((s) => s.segment) : [...para];
      for (const w of words) { const t = cur + w; if (ctx.measureText(t).width > maxW && cur.trim()) { out.push(cur.trim()); cur = w.trimStart(); } else cur = t; }
      out.push(cur.trim()); cur = "";
    }
    return out.filter((l, i, a) => l || i < a.length - 1);
  }
  function card(ctx, x, y, w, h, a, col = C.card, r = 26) {
    ctx.save(); ctx.shadowColor = "rgba(10,8,20,0.35)"; ctx.shadowBlur = 40; ctx.shadowOffsetY = 14; rrect(ctx, x, y, w, h, r); fill(ctx, col); ctx.restore();
    rrect(ctx, x, y, w, h, r); ctx.lineWidth = 2; ctx.strokeStyle = C.line; ctx.stroke();
    // paper grain inside the card
    ctx.save(); rrect(ctx, x, y, w, h, r); ctx.clip(); const R = K.rng(Math.round(x + y)); ctx.fillStyle = "rgba(90,70,40,0.05)"; for (let i = 0; i < (w * h) / 900; i++) ctx.fillRect(x + R() * w, y + R() * h, 2, 2); ctx.restore();
  }
  function tag(ctx, str, x, y, col = C.green, size = 26, fg = "#ffffff") { const w = textW(ctx, str, size, 700) + size * 1.1; rrect(ctx, x, y, w, size * 1.55, size * 0.78); fill(ctx, col); text(ctx, str, x + w / 2, y + size * 0.8, size, fg, 700); return w; }
  function popT(ctx, a, cx, cy) { const k = 0.86 + 0.14 * backOut(clamp(a)); ctx.globalAlpha *= clamp(a * 1.6); ctx.translate(cx, cy); ctx.scale(k, k); ctx.translate(-cx, -cy + (1 - clamp(a)) * 24); }
  function check(ctx, x, y, s, col = C.green, k = 1) { ctx.beginPath(); ctx.moveTo(x - s * 0.5, y); ctx.lineTo(x - s * 0.5 + s * 0.35 * Math.min(1, k * 2), y + s * 0.35 * Math.min(1, k * 2)); if (k > 0.5) ctx.lineTo(x - s * 0.15 + s * 0.65 * (k - 0.5) * 2, y + s * 0.35 - s * 0.75 * (k - 0.5) * 2); ctx.lineWidth = s * 0.2; ctx.lineCap = "round"; ctx.lineJoin = "round"; ctx.strokeStyle = col; ctx.stroke(); }
  function cross(ctx, x, y, s, col = C.red) { seg(ctx, x - s / 2, y - s / 2, x + s / 2, y + s / 2, s * 0.2, col); seg(ctx, x + s / 2, y - s / 2, x - s / 2, y + s / 2, s * 0.2, col); }
  const ICONS = {
    house(ctx, x, y, s, c) { poly(ctx, [[x - s / 2, y], [x - s / 2, y - s * 0.55], [x, y - s], [x + s / 2, y - s * 0.55], [x + s / 2, y]]); fill(ctx, c); },
    building(ctx, x, y, s, c) { rrect(ctx, x - s * 0.36, y - s, s * 0.72, s, 3); fill(ctx, c); ctx.fillStyle = "rgba(255,255,255,.55)"; for (let r = 0; r < 3; r++) for (let q = 0; q < 2; q++) ctx.fillRect(x - s * 0.24 + q * s * 0.28, y - s * 0.85 + r * s * 0.28, s * 0.16, s * 0.14); },
    person(ctx, x, y, s, c) { circle(ctx, x, y - s * 0.8, s * 0.18); fill(ctx, c); rrect(ctx, x - s * 0.24, y - s * 0.58, s * 0.48, s * 0.58, s * 0.2); fill(ctx, c); },
    dog(ctx, x, y, s, c) { ellipse(ctx, x - s * 0.05, y - s * 0.45, s * 0.36, s * 0.18); fill(ctx, c); circle(ctx, x + s * 0.32, y - s * 0.62, s * 0.15); fill(ctx, c); [-0.3, -0.1, 0.12, 0.25].forEach((dx) => seg(ctx, x + dx * s, y - s * 0.4, x + dx * s, y, s * 0.09, c)); },
    dot(ctx, x, y, s, c) { circle(ctx, x, y - s / 2, s * 0.42); fill(ctx, c); },
    drop(ctx, x, y, s, c) { ctx.beginPath(); ctx.moveTo(x, y - s); ctx.quadraticCurveTo(x + s * 0.45, y - s * 0.35, x, y); ctx.quadraticCurveTo(x - s * 0.45, y - s * 0.35, x, y - s); fill(ctx, c); },
    syringe(ctx, x, y, s, c) { ctx.save(); ctx.translate(x, y - s / 2); ctx.rotate(-0.8); rrect(ctx, -s * 0.12, -s * 0.4, s * 0.24, s * 0.62, 4); fill(ctx, c); seg(ctx, 0, s * 0.22, 0, s * 0.5, s * 0.05, c); seg(ctx, -s * 0.18, -s * 0.42, s * 0.18, -s * 0.42, s * 0.07, c); ctx.restore(); },
  };

  const UI = {
    // white pill label (world-anchored by default): { text, x, y, color, fg, size, tail: "down"|"up"|null }
    pill(ctx, o, a) {
      const size = o.size || 38, w = textW(ctx, o.text, size, 600) + size * 1.2, h = size * 1.7, x = o.x - w / 2, y = o.y - h / 2;
      ctx.save(); popT(ctx, a, o.x, o.y);
      ctx.save(); ctx.shadowColor = "rgba(0,0,0,.28)"; ctx.shadowBlur = 18; ctx.shadowOffsetY = 6; rrect(ctx, x, y, w, h, h / 2); fill(ctx, o.color || "#fbf8f2"); ctx.restore();
      if (o.tail) { const ty = o.tail === "up" ? y : y + h; poly(ctx, [[o.x - 14, ty], [o.x + 14, ty], [o.x, ty + (o.tail === "up" ? -18 : 18)]]); fill(ctx, o.color || "#fbf8f2"); }
      text(ctx, o.text, o.x, o.y + 2, size, o.fg || C.ink, 600); ctx.restore();
    },
    // yellow / red / green chip: { text, x, y, kind: "yellow"|"red"|"green"|"dark" }
    chip(ctx, o, a) {
      const k = { yellow: [C.yellow, C.ink], red: [C.red, "#fff"], green: [C.green, "#fff"], dark: ["#2a2830", "#fff"] }[o.kind || "yellow"] || [o.kind, "#fff"];
      const size = o.size || 40, w = textW(ctx, o.text, size, 700) + size * 1.1, h = size * 1.6;
      ctx.save(); popT(ctx, a, o.x, o.y); ctx.shadowColor = "rgba(0,0,0,.3)"; ctx.shadowBlur = 16; ctx.shadowOffsetY = 6; rrect(ctx, o.x - w / 2, o.y - h / 2, w, h, h * 0.32); fill(ctx, k[0]); ctx.shadowColor = "transparent";
      text(ctx, o.text, o.x, o.y + 2, size, k[1], 700); if (o.icon === "x") cross(ctx, o.x + w / 2 + 34, o.y, 34); if (o.icon === "check") check(ctx, o.x + w / 2 + 40, o.y - 6, 44); ctx.restore();
    },
    // cream fact card: { tag, title, body, src, x, y, w, accent }
    fact(ctx, o, a) {
      const x = o.x ?? 70, y = o.y ?? 300, w = o.w ?? 940, pad = 40, ts = o.titleSize || 52, bs = o.bodySize || 34;
      const tl = o.title ? wrap(ctx, o.title, w - pad * 2, ts, 700) : [], bl = o.body ? wrap(ctx, o.body, w - pad * 2, bs, 500) : [];
      const h = pad + (o.tag ? 58 : 0) + tl.length * ts * 1.3 + (bl.length ? 14 + bl.length * bs * 1.45 : 0) + (o.src ? 52 : 0) + pad - 8;
      ctx.save(); popT(ctx, a, x + w / 2, y + h / 2); card(ctx, x, y, w, h, a);
      let cy = y + pad; if (o.tag) { tag(ctx, o.tag, x + pad, cy, o.accent || C.green); cy += 58; }
      tl.forEach((l) => { text(ctx, l, x + pad, cy + ts * 0.62, ts, o.titleColor || C.ink, 700, "left"); cy += ts * 1.3; });
      if (bl.length) { cy += 14; bl.forEach((l) => { text(ctx, l, x + pad, cy + bs * 0.66, bs, C.sub, 500, "left"); cy += bs * 1.45; }); }
      if (o.src) text(ctx, o.src, x + pad, cy + 30, 24, C.faint, 500, "left");
      ctx.restore();
    },
    // icon rows: { title, rows:[{label, n, of:10, icon, color, value, valueColor}], src, x, y, w }
    stat(ctx, o, a, lt) {
      const x = o.x ?? 70, y = o.y ?? 280, w = o.w ?? 940, pad = 40, rows = o.rows || [];
      const h = pad + (o.title ? 64 : 0) + rows.length * 210 + (o.src ? 40 : 0) + pad - 20;
      ctx.save(); popT(ctx, a, x + w / 2, y + h / 2); card(ctx, x, y, w, h, a);
      let cy = y + pad; if (o.title) { text(ctx, o.title, x + pad, cy + 24, 34, C.sub, 600, "left"); cy += 64; }
      rows.forEach((r, ri) => {
        text(ctx, r.label, x + pad, cy + 18, 34, C.ink, 700, "left");
        const of = r.of || 10, n = r.n || 0, ic = ICONS[r.icon || "house"] || ICONS.dot, sz = Math.min(70, (w - pad * 2) / of - 14), step = (w - pad * 2) / of;
        for (let i = 0; i < of; i++) { const on = i < n, k = clamp((lt - (o.lt0 || 0) - 0.35 - ri * 0.5 - i * 0.06) / 0.2); const cx = x + pad + step * (i + 0.5); ic(ctx, cx, cy + 110, sz * (on ? 0.85 + 0.15 * backOut(k) : 1), on && k > 0 ? (r.color || C.red) : "#b9b4ab"); }
        if (r.value) text(ctx, r.value, x + pad, cy + 170, 62, r.valueColor || r.color || C.red, 800, "left");
        cy += 210;
      });
      if (o.src) text(ctx, o.src, x + pad, cy + 6, 24, C.faint, 500, "left");
      ctx.restore();
    },
    // bar compare: { title, rows:[{label, value, max, unit, color}], src, x, y, w }
    bars(ctx, o, a, lt) {
      const x = o.x ?? 70, y = o.y ?? 300, w = o.w ?? 940, pad = 40, rows = o.rows || [], mx = o.max || Math.max(...rows.map((r) => r.value));
      const h = pad + (o.title ? 64 : 0) + rows.length * 130 + (o.src ? 40 : 0) + pad - 10;
      ctx.save(); popT(ctx, a, x + w / 2, y + h / 2); card(ctx, x, y, w, h, a);
      let cy = y + pad; if (o.title) { text(ctx, o.title, x + pad, cy + 24, 34, C.sub, 600, "left"); cy += 64; }
      rows.forEach((r, i) => {
        const k = easeOut(clamp((lt - (o.lt0 || 0) - 0.3 - i * 0.45) / 0.9)), bw = (w - pad * 2) * (r.value / mx) * k;
        text(ctx, r.label, x + pad, cy + 18, 34, C.ink, 600, "left");
        rrect(ctx, x + pad, cy + 46, w - pad * 2, 40, 20); fill(ctx, "#e6e0d4"); if (bw > 4) { rrect(ctx, x + pad, cy + 46, bw, 40, 20); fill(ctx, r.color || C.red); }
        const val = `${o.approx ? "≈ " : ""}${Math.round(r.value * k)}${r.unit ? " " + r.unit : ""}`; text(ctx, val, x + w - pad, cy + 18, 34, r.color || C.red, 800, "right");
        cy += 130;
      });
      if (o.src) text(ctx, o.src, x + pad, cy + 6, 24, C.faint, 500, "left");
      ctx.restore();
    },
    // phone notification: { app, title, body, time, x, y, w }
    notif(ctx, o, a) {
      const x = o.x ?? 60, y = o.y ?? 260, w = o.w ?? 960, bl = o.body ? wrap(ctx, o.body, w - 200, 32, 500) : [], h = 150 + bl.length * 44;
      ctx.save(); ctx.globalAlpha *= clamp(a * 1.5); ctx.translate(0, -(1 - easeOut(clamp(a))) * 160);
      ctx.save(); ctx.shadowColor = "rgba(0,0,0,.35)"; ctx.shadowBlur = 40; ctx.shadowOffsetY = 12; rrect(ctx, x, y, w, h, 36); fill(ctx, "rgba(250,248,245,0.96)"); ctx.restore();
      rrect(ctx, x + 32, y + 34, 84, 84, 22); fill(ctx, o.color || C.red); text(ctx, o.icon || "!", x + 74, y + 78, 52, "#fff", 800);
      text(ctx, (o.app || "แจ้งเตือน").toUpperCase(), x + 146, y + 52, 26, C.faint, 600, "left"); if (o.time) text(ctx, o.time, x + w - 36, y + 52, 26, C.faint, 500, "right");
      text(ctx, o.title || "", x + 146, y + 96, 40, C.ink, 700, "left"); bl.forEach((l, i) => text(ctx, l, x + 146, y + 142 + i * 44, 32, C.sub, 500, "left"));
      ctx.restore();
    },
    // big number: { from, to, value, unit, label, x, y, color, size, dur }
    big(ctx, o, a, lt) {
      const k = clamp((lt - (o.lt0 || 0)) / (o.dur || 1.2)), v = o.to != null ? lerp(o.from || 0, o.to, easeOut(k)) : null, str = `${o.prefix || ""}${v != null ? Math.round(v).toLocaleString("en-US") : o.value}${o.suffix || ""}`;
      const x = o.x ?? 540, y = o.y ?? 760, sz = o.size || 220;
      ctx.save(); popT(ctx, a, x, y);
      if (o.plate) { const pw = Math.max(textW(ctx, str, sz, 800), o.label ? textW(ctx, o.label, 40, 600) : 0) + 120, top = y - sz * 0.72 - (o.label ? 70 : 20), bot = y + sz * 0.62 + (o.unit ? sz * 0.3 : 0) + (o.src ? 90 : 40); ctx.save(); ctx.shadowColor = "rgba(0,0,0,.4)"; ctx.shadowBlur = 40; rrect(ctx, x - pw / 2, top, pw, bot - top, 34); fill(ctx, "rgba(24,22,30,0.86)"); ctx.restore(); }
      ctx.shadowColor = "rgba(0,0,0,.35)"; ctx.shadowBlur = 30; text(ctx, str, x, y, sz, o.color || C.gold, 800); ctx.shadowColor = "transparent";
      if (o.unit) text(ctx, o.unit, x, y + sz * 0.62, sz * 0.26, "#f4efe6", 600); if (o.label) text(ctx, o.label, x, y - sz * 0.72, 40, "#e9e3d8", 600);
      if (o.src) text(ctx, o.src, x, y + sz * 0.62 + sz * 0.26 + 50, 26, "#8d8a92", 500); ctx.restore();
    },
    // dashed sight line between two points with a ✗ / ✓ in the middle: { from:[x,y], to:[x,y], mark:"x"|"check", color }
    eyeline(ctx, o, a) {
      const [x1, y1] = o.from, [x2, y2] = o.to, k = easeOut(clamp(a));
      ctx.save(); ctx.setLineDash([18, 14]); ctx.lineDashOffset = 0; seg(ctx, x1, y1, lerp(x1, x2, k), lerp(y1, y2, k), 6, o.color || "#ffffff"); ctx.restore();
      if (k > 0.8 && o.mark) { const mx = (x1 + x2) / 2, my = (y1 + y2) / 2, s = 1 + 0.2 * (1 - clamp((k - 0.8) / 0.2)); circle(ctx, mx, my, 34 * s); fill(ctx, "#ffffff"); o.mark === "x" ? cross(ctx, mx, my, 30 * s) : check(ctx, mx, my - 2, 34 * s); }
    },
    // dimension / measure line: { from:[x,y], to:[x,y], text }
    measure(ctx, o, a) {
      const [x1, y1] = o.from, [x2, y2] = o.to, k = easeOut(clamp(a));
      ctx.save(); ctx.setLineDash([12, 10]); seg(ctx, x1, y1, lerp(x1, x2, k), lerp(y1, y2, k), 5, o.color || "#ffffff"); ctx.restore();
      circle(ctx, x1, y1, 9); fill(ctx, "#fff"); if (k > 0.95) { circle(ctx, x2, y2, 9); fill(ctx, "#fff"); }
      if (o.text && k > 0.6) UI.chip(ctx, { text: o.text, x: (x1 + x2) / 2, y: (y1 + y2) / 2 - 50, kind: o.kind || "yellow", size: 34 }, (k - 0.6) / 0.4);
    },
    // curved arrow: { from:[x,y], to:[x,y], bend, color }
    arrow(ctx, o, a) {
      const [x1, y1] = o.from, [x2, y2] = o.to, b = o.bend ?? 0.25, mx = (x1 + x2) / 2 - (y2 - y1) * b, my = (y1 + y2) / 2 + (x2 - x1) * b, k = easeOut(clamp(a)), n = 24;
      ctx.beginPath(); for (let i = 0; i <= n * k; i++) { const t = i / n, px = (1 - t) * (1 - t) * x1 + 2 * (1 - t) * t * mx + t * t * x2, py = (1 - t) * (1 - t) * y1 + 2 * (1 - t) * t * my + t * t * y2; i ? ctx.lineTo(px, py) : ctx.moveTo(px, py); }
      ctx.lineWidth = 9; ctx.lineCap = "round"; ctx.strokeStyle = o.color || "#ffffff"; ctx.stroke();
      if (k > 0.95) { const ang = Math.atan2(y2 - my, x2 - mx); poly(ctx, [[x2 + Math.cos(ang) * 10, y2 + Math.sin(ang) * 10], [x2 - Math.cos(ang - 0.5) * 34, y2 - Math.sin(ang - 0.5) * 34], [x2 - Math.cos(ang + 0.5) * 34, y2 - Math.sin(ang + 0.5) * 34]]); fill(ctx, o.color || "#ffffff"); }
    },
    // round stopwatch: { x, y, from, to (seconds), label }
    timer(ctx, o, a, lt) {
      const x = o.x ?? 540, y = o.y ?? 560, r = o.r || 120, k = clamp((lt - (o.lt0 || 0)) / (o.dur || 3));
      ctx.save(); popT(ctx, a, x, y); circle(ctx, x, y, r + 16); fill(ctx, "rgba(30,28,36,.85)"); circle(ctx, x, y, r); fill(ctx, "#f6f1e6");
      ctx.beginPath(); ctx.moveTo(x, y); ctx.arc(x, y, r - 10, -Math.PI / 2, -Math.PI / 2 + TAU * k); ctx.closePath(); fill(ctx, rgba(o.color || "#3aa0d8", 0.85));
      text(ctx, o.text || "", x, y + 4, r * 0.5, C.ink, 800); if (o.label) text(ctx, o.label, x, y + r + 60, 36, "#ffffff", 600); ctx.restore();
    },
    // the moral, full screen: { lines:["อย่าวัดแผลจาก"], strike:"เลือด", word:"สิ่งที่ข่วน", en, strikeAt, wordAt (shot-local s) }
    moral(ctx, o, a, lt) {
      ctx.save(); ctx.globalAlpha *= clamp(a * 1.5);
      let y = o.y ?? 820; (o.lines || []).forEach((l) => { text(ctx, l, 540, y, 64, "#f2eee6", 600); y += 96; });
      if (o.strike) { const sw = textW(ctx, o.strike, 64, 600), ks = clamp((lt - (o.strikeAt ?? 1)) / 0.35), kw = clamp((lt - (o.wordAt ?? 1.5)) / 0.3);
        const xs = o.word ? 540 - (sw + 30 + textW(ctx, o.word, 72, 800)) / 2 + sw / 2 : 540;
        text(ctx, o.strike, xs, y, 64, ks > 0 ? "#8a8690" : "#f2eee6", 600); if (ks > 0) seg(ctx, xs - sw / 2 - 6, y + 2, xs - sw / 2 - 6 + (sw + 12) * ks, y + 2, 7, C.red);
        if (o.word && kw > 0) { ctx.save(); ctx.globalAlpha *= kw; text(ctx, o.word, xs + sw / 2 + 30 + textW(ctx, o.word, 72, 800) / 2, y - (1 - kw) * 20, 72, C.gold, 800); ctx.restore(); }
        y += 110; }
      if (o.en) text(ctx, o.en, 540, y + 10, 30, "#a9a5ad", 500);
      ctx.restore();
    },
    // outro badge: { name, line, handle, color }
    outro(ctx, o, a) {
      ctx.save(); ctx.globalAlpha *= clamp(a * 1.4); const y = o.y ?? 900, col = o.color || "#b8f15a", k = 0.9 + 0.1 * backOut(clamp(a));
      ctx.translate(540, y); ctx.scale(k, k); ctx.translate(-540, -y);
      rrect(ctx, 470, y - 190, 140, 120, 30); ctx.lineWidth = 12; ctx.strokeStyle = col; ctx.stroke(); poly(ctx, [[505, y - 74], [505, y - 40], [540, y - 72]]); fill(ctx, col);
      const st = (cx, cy, r) => { ctx.beginPath(); ctx.moveTo(cx, cy - r); ctx.quadraticCurveTo(cx, cy, cx + r, cy); ctx.quadraticCurveTo(cx, cy, cx, cy + r); ctx.quadraticCurveTo(cx, cy, cx - r, cy); ctx.quadraticCurveTo(cx, cy, cx, cy - r); fill(ctx, col); };
      st(540, y - 132, 30); st(572, y - 160, 11);
      if (o.name) { text(ctx, o.name, 540, y + 20, 72, "#ffffff", 800); seg(ctx, 510, y + 84, 570, y + 84, 5, col); }
      if (o.line) text(ctx, o.line, 540, y + 130, 30, "#d9d6dd", 500); if (o.handle) { const hw = textW(ctx, o.handle, 26, 700) + 40; rrect(ctx, 540 - hw / 2, y + 168, hw, 44, 22); fill(ctx, col); text(ctx, o.handle, 540, y + 191, 26, "#16161a", 700); }
      ctx.restore();
    },
  };

  // ---- HUD (scene-level, persists across shots): clock pill + checklist ----
  function hudClock(ctx, o, a, shown, prev, k) {
    const x = o.x ?? 44, y = o.y ?? 260, cur = String(shown), w = 120 + textW(ctx, cur, 66, 700) + (o.label ? textW(ctx, o.label, 30, 700) + 34 : 0) + 30, h = 112;
    ctx.save(); ctx.globalAlpha *= clamp(a * 1.5); ctx.translate(0, -(1 - easeOut(clamp(a))) * 40);
    ctx.save(); ctx.shadowColor = "rgba(0,0,0,.3)"; ctx.shadowBlur = 24; ctx.shadowOffsetY = 8; rrect(ctx, x, y, w, h, 28); fill(ctx, C.hud); ctx.restore();
    const cx = x + 62, cy = y + h / 2; circle(ctx, cx, cy, 30); fill(ctx, "#f6efd9"); const [hh, mm] = cur.split(":").map(Number); const ma = ((mm || 0) / 60) * TAU, ha = (((hh || 0) % 12) / 12) * TAU + ma / 12;
    seg(ctx, cx, cy, cx + Math.sin(ha) * 15, cy - Math.cos(ha) * 15, 5, "#2a2830"); seg(ctx, cx, cy, cx + Math.sin(ma) * 22, cy - Math.cos(ma) * 22, 4, "#2a2830");
    const tx = x + 108; ctx.save(); if (k < 1 && prev != null) { ctx.globalAlpha *= 1; } text(ctx, cur, tx, cy + 4, 66, "#ffffff", 700, "left"); ctx.restore();
    if (o.label) text(ctx, o.label, tx + textW(ctx, cur, 66, 700) + 22, cy + 6, 30, C.gold, 700, "left");
    ctx.restore();
  }
  function hudList(ctx, o, a, ticked, tickK, focus) {
    const x = o.x ?? 44, y = o.y ?? 290, items = o.items || [], w = o.w ?? 360, rh = 54, h = 86 + items.length * rh + 14;
    ctx.save(); ctx.globalAlpha *= clamp(a * 1.5); ctx.translate(-(1 - easeOut(clamp(a))) * 60, 0);
    card(ctx, x, y, w, h, a); tag(ctx, o.title || "เช็กลิสต์", x + 24, y + 22, C.green, 24);
    items.forEach((it, i) => {
      const iy = y + 86 + i * rh, on = i < ticked, k = i === ticked - 1 ? tickK : 1;
      if (i === focus) { rrect(ctx, x + 12, iy - 4, w - 24, rh - 4, 12); fill(ctx, rgba(C.yellow, 0.45)); }
      rrect(ctx, x + 24, iy + 8, 32, 32, 7); ctx.lineWidth = 3; ctx.strokeStyle = on ? C.green : "#8d8a92"; ctx.stroke(); if (on) { rrect(ctx, x + 24, iy + 8, 32, 32, 7); fill(ctx, rgba(C.green, 0.12)); check(ctx, x + 42, iy + 22, 28, C.green, k); }
      text(ctx, it, x + 72, iy + 25, 28, on ? C.ink : "#58555e", on ? 700 : 500, "left");
    });
    ctx.restore();
  }

  Object.assign(K, { UI, UIC: C, wrap, card, tag, check, cross, ICONS, hudClock, hudList });
})(window.FSK = window.FSK || {});
// genhaha:35fbd1a5dda6
