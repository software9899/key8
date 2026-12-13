// fs-chars.js — field-story cast: slim cut-out people (round head, dot eye, jointed limbs) and animals, drawn on canvas.
//   drawPerson(ctx, x, y, s, look, pose, t, face)   feet at (x,y), s=1 → 560 px tall, face 1 = facing right, −1 = left
//   drawDog(ctx, x, y, s, look, state, t, face)     feet at (x,y), s=1 → 320 px long
// Poses are absolute limb angles (0 = straight down, + = toward the facing side). poseAngles() blends two poses for smooth changes.
(function (K) {
  const { TAU, clamp, lerp, mix, rgba, shade, circle, ellipse, poly, fill, seg, softShadow } = K;
  const sin = Math.sin, cos = Math.cos;

  // ---- people ----
  const LOOKS = {
    runner:  { shirt: "#e0703f", pants: "#2f3a4f", skin: "#d9a27c", hair: "#1f1a1c", style: "short", shoes: "#f2f2f2" },
    farmer:  { shirt: "#c9b48a", pants: "#3a4a62", skin: "#c98f68", hair: "#1f1a1c", style: "cap", cap: "#3f8a57", shoes: "#3a2a22" },
    aunt:    { shirt: "#d6455a", pants: "#3b3350", skin: "#d6a07e", hair: "#2a2022", style: "bun", shoes: "#5a3a3a", apron: "#f1e6cf" },
    office:  { shirt: "#eef1f4", pants: "#2c3442", skin: "#dcab88", hair: "#1c1a1d", style: "short", shoes: "#2a2626", tie: "#2f6aa3" },
    student: { shirt: "#f4f4f2", pants: "#20314f", skin: "#e0b08e", hair: "#151215", style: "long", shoes: "#222" },
    elder:   { shirt: "#7a8f9c", pants: "#4b4a52", skin: "#c99673", hair: "#d9d6d0", style: "short", shoes: "#3a2a22" },
    doctor:  { shirt: "#f7f7f5", pants: "#3c5a78", skin: "#d8a683", hair: "#1c1a1d", style: "bun", shoes: "#eee", coat: true },
    seller:  { shirt: "#2f8f6f", pants: "#2c3442", skin: "#d2a07c", hair: "#1c1a1d", style: "short", shoes: "#2a2626" },
  };
  const P0 = { lean: 0, tF: 0.04, sF: 0.04, tB: -0.06, sB: -0.06, uF: 0.06, fF: 0.2, uB: -0.04, fB: 0.06, head: 0, bob: 0 };
  const POSES = {
    stand:  () => ({ ...P0 }),
    idle:   (t) => ({ ...P0, uF: 0.06 + sin(t * 1.6) * 0.02, bob: sin(t * 1.6) * 0.003 }),
    walk:   (t, sp = 1) => { const p = t * TAU * 0.95 * sp, a = sin(p); return { ...P0, lean: 0.04, tF: 0.42 * a, sF: 0.42 * a - 0.12 - 0.55 * Math.max(0, -cos(p)), tB: -0.42 * a, sB: -0.42 * a - 0.12 - 0.55 * Math.max(0, cos(p)), uF: -0.32 * a, fF: -0.32 * a + 0.3, uB: 0.32 * a, fB: 0.32 * a + 0.3, bob: Math.abs(a) * -0.012 }; },
    jog:    (t, sp = 1) => { const p = t * TAU * 1.35 * sp, a = sin(p); return { ...P0, lean: 0.1, tF: 0.55 * a, sF: 0.55 * a - 0.3 - 0.9 * Math.max(0, -cos(p)), tB: -0.55 * a, sB: -0.55 * a - 0.3 - 0.9 * Math.max(0, cos(p)), uF: -0.5 * a, fF: -0.5 * a + 1.3, uB: 0.5 * a, fB: 0.5 * a + 1.3, bob: Math.abs(a) * -0.02 }; },
    run:    (t, sp = 1) => { const p = t * TAU * 1.7 * sp, a = sin(p); return { ...P0, lean: 0.2, tF: 0.8 * a + 0.1, sF: 0.8 * a - 0.5 - 1.1 * Math.max(0, -cos(p)), tB: -0.8 * a + 0.1, sB: -0.8 * a - 0.5 - 1.1 * Math.max(0, cos(p)), uF: -0.75 * a, fF: -0.75 * a + 1.5, uB: 0.75 * a, fB: 0.75 * a + 1.5, bob: Math.abs(a) * -0.03 }; },
    still:  (t) => ({ ...P0, tF: 0.02, sF: 0.02, tB: -0.02, sB: -0.02, uF: 0.03, fF: 0.62, uB: 0.0, fB: 0.55, lean: -0.02, head: 0.06, bob: sin(t * 17) * 0.0012 }),
    tense:  (t) => ({ ...P0, lean: -0.08, tF: 0.12, sF: 0.1, tB: -0.16, sB: -0.14, uF: 0.9, fF: 2.1, uB: 0.7, fB: 1.9, head: -0.05, bob: sin(t * 19) * 0.0015 }),
    point:  (t) => ({ ...P0, uF: 1.5, fF: 1.56 + sin(t * 2) * 0.03 }),
    reach:  (t) => ({ ...P0, lean: 0.14, uF: 0.8, fF: 1.35 + sin(t * 6) * 0.08, uB: 0.7, fB: 1.25 + sin(t * 6 + 1.5) * 0.08, head: 0.22 }),
    crouch: (t) => ({ ...P0, lean: 0.38, tF: 1.35, sF: -0.25, tB: 1.15, sB: -0.5, uF: 0.9, fF: 1.25, uB: 0.6, fB: 1.0, head: 0.25 }),
    phone:  (t) => ({ ...P0, uF: 0.25, fF: 2.55, head: 0.18 }),
    look:   (t) => ({ ...P0, head: 0.3 }),
    lookUp: (t) => ({ ...P0, head: -0.3 }),
    wave:   (t) => ({ ...P0, uF: 2.55, fF: 2.85 + sin(t * 9) * 0.35 }),
    hold:   (t) => ({ ...P0, uF: 0.45, fF: 1.55, uB: 0.35, fB: 1.45 }),
    shrug:  (t) => ({ ...P0, uF: 0.5, fF: 2.2, uB: 0.4, fB: 2.1, head: -0.1 }),
  };
  function poseAngles(name, t, sp, blendFrom, k) {
    const a = (POSES[name] || POSES.stand)(t, sp);
    if (!blendFrom || k >= 1) return a;
    const b = (POSES[blendFrom] || POSES.stand)(t, sp), o = {};
    for (const key of Object.keys(a)) o[key] = lerp(b[key], a[key], k);
    return o;
  }
  // limb in the side plane, seen at turn k (1 = profile, 0 = facing camera: forward swing projects to nothing)
  function limb(ctx, x, y, a1, l1, a2, l2, w, c1, c2, k = 1) {
    const x1 = x + sin(a1) * l1 * k, y1 = y + cos(a1) * l1, x2 = x1 + sin(a2) * l2 * k, y2 = y1 + cos(a2) * l2;
    seg(ctx, x, y, x1, y1, w, c1); seg(ctx, x1, y1, x2, y2, w * 0.88, c2 || c1); return [x2, y2, a2];
  }
  // face: 1 = profile right, −1 = profile left, 0 = straight at camera, ±0.5 = three-quarter (any value in between turns smoothly)
  function drawPerson(ctx, x, y, s, look, P, t = 0, face = 1, opt = {}) {
    const L = { ...LOOKS.runner, ...(typeof look === "string" ? LOOKS[look] : look) };
    const Hh = 560 * s, TL = 0.24 * Hh, SL = 0.24 * Hh, UL = 0.16 * Hh, FL = 0.17 * Hh, TOR = 0.3 * Hh, HR = 0.068 * Hh;
    const sg = face < 0 ? -1 : 1, k = clamp(Math.abs(face)), fr = 1 - k;            // fr = how much we see the front
    const drop = Math.max(cos(P.tF) * TL + cos(P.sF) * SL, cos(P.tB) * TL + cos(P.sB) * SL);
    const dark = (c) => shade(c, -0.28 * (0.35 + 0.65 * k));                         // far side is darker only in profile
    if (opt.shadow !== false) softShadow(ctx, x, y, 0.16 * Hh, 0.03 * Hh, opt.shadowA ?? 0.3);
    ctx.save(); ctx.translate(x, y + P.bob * Hh); ctx.scale(sg, 1);
    const tw = 0.115 * Hh * lerp(1, 1.5, fr), hipW = 0.032 * Hh * fr, shW = (tw / 2 - 0.012 * Hh) * fr;
    const hip = [0, -drop], sh = [hip[0] + sin(P.lean) * TOR * k, hip[1] - cos(P.lean) * TOR];
    const foot = (end, c) => { ctx.save(); ctx.translate(end[0], end[1]); ellipse(ctx, 0.022 * Hh * k, -0.004 * Hh, lerp(0.022, 0.036, k) * Hh, 0.016 * Hh); fill(ctx, c); ctx.restore(); };
    // far arm + far leg
    limb(ctx, sh[0] - 0.01 * Hh * k - shW, sh[1] + 0.02 * Hh, P.uB, UL, P.fB, FL, 0.034 * Hh, dark(L.coat ? "#f0f0ee" : L.shirt), dark(L.skin), k);
    foot(limb(ctx, hip[0] - 0.01 * Hh * k - hipW, hip[1], P.tB, TL, P.sB, SL, 0.05 * Hh, dark(L.pants), null, k), dark(L.shoes));
    // torso (leans the same way as the shoulders)
    ctx.save(); ctx.translate(hip[0], hip[1]); ctx.rotate(P.lean * k);
    const g = ctx.createLinearGradient(-tw, 0, tw, 0); g.addColorStop(0, shade(L.shirt, -0.22 * k - 0.08)); g.addColorStop(0.55, L.shirt); g.addColorStop(1, shade(L.shirt, 0.1 * k - 0.06));
    ctx.beginPath(); ctx.roundRect(-tw / 2 - 0.006 * Hh, -TOR - 0.02 * Hh, tw + 0.012 * Hh, TOR + 0.06 * Hh, 0.05 * Hh); ctx.fillStyle = g; ctx.fill();
    if (L.apron) { ctx.beginPath(); ctx.roundRect(lerp(-tw * 0.32, -tw * 0.15, k), -TOR * 0.55, lerp(tw * 0.64, tw * 0.75, k), TOR * 0.62, 0.02 * Hh); fill(ctx, L.apron); }
    if (L.tie) { const tx = lerp(0, tw * 0.2, k); poly(ctx, [[tx, -TOR], [tx + tw * 0.08, -TOR * 0.5], [tx, -TOR * 0.4], [tx - tw * 0.08, -TOR * 0.5]]); fill(ctx, L.tie); }
    if (L.coat) { ctx.beginPath(); ctx.roundRect(-tw / 2 - 0.012 * Hh, -TOR - 0.02 * Hh, tw * lerp(0.42, 0.55, k), TOR + 0.1 * Hh, 0.04 * Hh); fill(ctx, "#f2f2ef"); if (fr > 0.2) { ctx.beginPath(); ctx.roundRect(tw / 2 - tw * 0.42 + 0.012 * Hh, -TOR - 0.02 * Hh, tw * 0.42, TOR + 0.1 * Hh, 0.04 * Hh); fill(ctx, "#f2f2ef"); } }
    ctx.restore();
    // near leg
    foot(limb(ctx, hip[0] + 0.012 * Hh * k + hipW, hip[1], P.tF, TL, P.sF, SL, 0.052 * Hh, L.pants, null, k), L.shoes);
    // head
    const nk = [sh[0] + sin(P.lean) * 0.04 * Hh * k, sh[1] - cos(P.lean) * 0.04 * Hh], hc = [nk[0] + sin(P.lean + P.head * 0.4) * HR * 0.9 * k, nk[1] - HR * 0.95];
    seg(ctx, sh[0], sh[1], nk[0], nk[1], 0.04 * Hh, shade(L.skin, -0.12));
    ctx.save(); ctx.translate(hc[0], hc[1]); ctx.rotate(P.head * k); if (fr > 0) ctx.translate(0, P.head * HR * 0.25 * fr);
    const H = (a, b) => lerp(a, b, k) * HR;   // a = front-view value, b = profile value
    const earC = shade(L.skin, -0.15), hairBack = L.style === "long";
    if (hairBack) { ellipse(ctx, H(0, -0.45), HR * 0.55, H(1.05, 0.75), HR * 1.25); fill(ctx, L.hair); }
    if (fr > 0.05) { ctx.save(); ctx.globalAlpha = clamp(fr * 2); ellipse(ctx, H(0.98, 1.1), HR * 0.1, HR * 0.14, HR * 0.2); fill(ctx, earC); ctx.restore(); }   // second ear (front only)
    ellipse(ctx, H(-0.98, -0.12), HR * 0.1, HR * 0.13, HR * 0.2); if (k < 0.5) fill(ctx, earC);
    circle(ctx, 0, 0, HR); const hg = ctx.createRadialGradient(H(0, 0.35), -HR * 0.3, HR * 0.1, 0, 0, HR); hg.addColorStop(0, shade(L.skin, 0.12)); hg.addColorStop(1, shade(L.skin, -0.12)); ctx.fillStyle = hg; ctx.fill();
    ctx.save(); circle(ctx, 0, 0, HR); ctx.clip();
    if (L.style !== "bald") {
      ctx.beginPath(); ctx.ellipse(H(0, -0.3), H(-0.66, -0.55), H(1.08, 1.05), H(0.62, 0.72), lerp(0, -0.25, k), 0, TAU); fill(ctx, L.hair);
      if (k > 0.05) { ctx.beginPath(); ctx.ellipse(-HR * 0.75 * k, 0, HR * 0.5 * k + 0.01, HR * 0.9, 0, 0, TAU); fill(ctx, L.hair); }
      if (fr > 0.05) [-1, 1].forEach((d) => { ctx.beginPath(); ctx.ellipse(d * HR * 0.92, -HR * 0.15, HR * 0.24 * fr + 0.01, HR * 0.55, 0, 0, TAU); fill(ctx, L.hair); });
    }
    ctx.restore();
    if (k >= 0.5) { ellipse(ctx, H(-0.98, -0.12), HR * 0.1, HR * 0.13, HR * 0.2); fill(ctx, earC); }
    if (L.style === "bun") { circle(ctx, H(0, -0.8), H(-1.02, -0.7), HR * 0.42); fill(ctx, L.hair); }
    if (L.style === "cap") { ctx.beginPath(); ctx.ellipse(H(0, -0.05), -HR * 0.45, HR * 1.04, HR * 0.62, lerp(0, -0.08, k), Math.PI, TAU); fill(ctx, L.cap); ctx.beginPath(); ctx.ellipse(H(0, 0.75), H(-0.36, -0.42), H(1.0, 0.62), H(0.22, 0.13), lerp(0, 0.06, k), 0, TAU); fill(ctx, shade(L.cap, -0.2)); }
    const eye = "#1d1a1e", ey = H(0.02, -0.02);
    circle(ctx, H(0.3, 0.55), ey, HR * 0.1); fill(ctx, eye);                                                       // near eye
    const e2 = clamp((0.72 - k) / 0.25); if (e2 > 0) { ctx.save(); ctx.globalAlpha = e2; circle(ctx, H(-0.3, 0.86), ey, HR * 0.1); fill(ctx, eye); ctx.restore(); }   // far eye
    if (opt.mouth || fr > 0.6) { const mx = H(0, 0.66), mw = H(0.16, 0.11); seg(ctx, mx - mw, HR * 0.45, mx + mw, HR * 0.43, HR * 0.07, shade(L.skin, -0.42)); }
    ctx.restore();
    // near arm
    const hand = limb(ctx, sh[0] + 0.012 * Hh * k + shW, sh[1] + 0.02 * Hh, P.uF, UL, P.fF, FL, 0.036 * Hh, L.coat ? "#f6f6f3" : L.shirt, L.skin, k);
    circle(ctx, hand[0], hand[1], 0.022 * Hh); fill(ctx, L.skin);
    ctx.restore();
    return { head: [x + hc[0] * sg, y + hc[1] + P.bob * Hh], hand: [x + hand[0] * sg, y + hand[1] + P.bob * Hh], hip: [x, y - drop], height: Hh };
  }

  // ---- animals ----
  const DOG_LOOKS = {
    stray: { coat: "#c88a4c", belly: "#ecd0a6", dark: "#7a4d2a", spots: false, ear: "perk" },
    black: { coat: "#2c2a2e", belly: "#4a464c", dark: "#151316", spots: false, ear: "perk" },
    spotty:{ coat: "#efe4d2", belly: "#fbf5ea", dark: "#3a302c", spots: true, ear: "flop" },
    tan:   { coat: "#d8ae78", belly: "#f3dfc0", dark: "#8a5f34", spots: false, ear: "flop" },
  };
  // dog gait / head state → { gait(rad/s or 0), amp, head: [dy, rot], jaw, tail: [base, wag Hz], body bob }
  const DOG_STATES = {
    idle:  (t) => ({ gait: 0, head: [0, 0], jaw: 0, tail: [0.6, 2.2], bob: sin(t * 2) * 0.004 }),
    wag:   (t) => ({ gait: 0, head: [0, -0.05], jaw: 0.15, tail: [0.9, 7], bob: sin(t * 7) * 0.004 }),
    bark:  (t) => { const ph = (t * 2.6) % 1, open = ph < 0.35 ? sin((ph / 0.35) * Math.PI) : 0; return { gait: 0, head: [-open * 0.03, -open * 0.22], jaw: open * 0.6, tail: [0.95, 3], bob: -open * 0.012, barkOpen: open, crouch: 0.04 }; },
    growl: (t) => ({ gait: 0, head: [0.05, 0.18], jaw: 0.18 + sin(t * 20) * 0.03, tail: [0.2, 0], bob: 0, crouch: 0.1, hackles: true }),
    walk:  (t) => ({ gait: 2.2, amp: 0.4, head: [0, 0.05], jaw: 0, tail: [0.55, 2.5], bob: Math.abs(sin(t * 2.2 * Math.PI)) * -0.008 }),
    trot:  (t) => ({ gait: 3.4, amp: 0.55, head: [0, 0], jaw: 0.1, tail: [0.75, 4], bob: Math.abs(sin(t * 3.4 * Math.PI)) * -0.014 }),
    run:   (t) => ({ gait: 4.6, amp: 0.85, head: [0.02, 0.12], jaw: 0.25, tail: [0.3, 0], bob: sin(t * 4.6 * TAU) * 0.018, stretch: sin(t * 4.6 * TAU) * 0.06 }),
    sniff: (t) => ({ gait: 0, head: [0.2, 0.62 + sin(t * 9) * 0.04], jaw: 0, tail: [0.7, 3], bob: 0 }),
  };
  function drawDog(ctx, x, y, s, look, state = "idle", t = 0, face = 1, opt = {}) {
    const C = { ...DOG_LOOKS.stray, ...(typeof look === "string" ? DOG_LOOKS[look] : look) }, L = 320 * s;
    const S = (DOG_STATES[state] || DOG_STATES.idle)(t), ph = t * (S.gait || 0) * TAU;
    softShadow(ctx, x, y, 0.42 * L, 0.05 * L, 0.3);
    ctx.save(); ctx.translate(x, y + S.bob * L); ctx.scale((face < 0 ? -1 : 1) * Math.max(0.12, Math.min(1, Math.abs(face))), 1);
    const cr = (S.crouch || 0) * L, bodyY = -0.47 * L + cr, legL = 0.165 * L;
    const leg = (hx, hy, a, back, near) => {
      const a2 = a + (back ? 0.5 : -0.12) + (S.gait ? Math.max(0, sin(ph + (back ? 0 : Math.PI))) * 0.55 * (back ? -1 : 1) : 0), c = near ? C.coat : shade(C.coat, -0.24);
      const kx = hx + sin(a) * legL * 1.05, ky = hy + cos(a) * legL * 1.05, a3 = a2 - (back ? 0.75 : 0), fl = legL * 1.05 - cr * 0.5, fx = kx + sin(a3) * fl, fy = ky + cos(a3) * fl;
      const w1 = (back ? 0.11 : 0.085) * L, w2 = 0.045 * L, w3 = 0.036 * L;
      const nx = (x1, y1, x2, y2) => { const d = Math.hypot(x2 - x1, y2 - y1) || 1; return [(y2 - y1) / d, -(x2 - x1) / d]; };
      const [n1x, n1y] = nx(hx, hy, kx, ky), [n2x, n2y] = nx(kx, ky, fx, fy);
      ctx.beginPath(); ctx.moveTo(hx + n1x * w1 / 2, hy + n1y * w1 / 2); ctx.lineTo(kx + n2x * w2 / 2, ky + n2y * w2 / 2); ctx.lineTo(fx + n2x * w3 / 2, fy + n2y * w3 / 2); ctx.lineTo(fx - n2x * w3 / 2, fy - n2y * w3 / 2); ctx.lineTo(kx - n2x * w2 / 2, ky - n2y * w2 / 2); ctx.lineTo(hx - n1x * w1 / 2, hy - n1y * w1 / 2); ctx.closePath(); fill(ctx, c);
      circle(ctx, kx, ky, w2 / 2); fill(ctx, c);
      ellipse(ctx, fx + 0.025 * L, fy - 0.006 * L, 0.04 * L, 0.02 * L); fill(ctx, near ? shade(C.coat, -0.12) : shade(C.coat, -0.32));
    };
    const sw = (o) => (S.gait ? sin(ph + o) * (S.amp || 0.4) : 0);
    // far legs
    leg(0.22 * L, bodyY + 0.06 * L, sw(Math.PI) * 0.9, false, false); leg(-0.24 * L, bodyY + 0.04 * L, sw(0) * 0.9, true, false);
    // tail
    const tw = S.tail[1] ? sin(t * S.tail[1] * TAU) * 0.3 : 0, ta = -0.3 - S.tail[0] + tw;
    ctx.beginPath(); ctx.moveTo(-0.32 * L, bodyY - 0.04 * L); ctx.quadraticCurveTo(-0.42 * L, bodyY - 0.04 * L + sin(ta) * 0.1 * L, -0.38 * L + cos(ta + 1.2) * 0.12 * L, bodyY - 0.06 * L - 0.18 * L * S.tail[0]); ctx.lineWidth = 0.05 * L; ctx.lineCap = "round"; ctx.strokeStyle = C.coat; ctx.stroke();
    // body
    ctx.save(); ctx.translate(0, bodyY); ctx.scale(1 + (S.stretch || 0), 1);
    const g = ctx.createLinearGradient(0, -0.14 * L, 0, 0.14 * L); g.addColorStop(0, shade(C.coat, 0.08)); g.addColorStop(0.6, C.coat); g.addColorStop(1, C.belly);
    ctx.beginPath(); ctx.ellipse(0, 0, 0.3 * L, 0.115 * L, 0, 0, TAU); ctx.ellipse(0.2 * L, -0.01 * L, 0.13 * L, 0.13 * L, 0, 0, TAU); ctx.ellipse(-0.22 * L, -0.01 * L, 0.12 * L, 0.12 * L, 0, 0, TAU); ctx.fillStyle = g; ctx.fill();
    if (C.spots) { ellipse(ctx, -0.08 * L, -0.05 * L, 0.09 * L, 0.06 * L); fill(ctx, C.dark); ellipse(ctx, 0.12 * L, -0.07 * L, 0.05 * L, 0.04 * L); fill(ctx, C.dark); }
    if (S.hackles) { ctx.beginPath(); ctx.moveTo(-0.16 * L, -0.105 * L); for (let i = 0; i <= 10; i++) ctx.lineTo(-0.16 * L + i * 0.03 * L, -0.105 * L - (i % 2 ? 0.035 : 0.012) * L); ctx.lineTo(0.14 * L, -0.1 * L); ctx.closePath(); fill(ctx, shade(C.coat, -0.18)); }
    ctx.restore();
    // near legs
    leg(0.24 * L, bodyY + 0.06 * L, sw(0), false, true); leg(-0.22 * L, bodyY + 0.04 * L, sw(Math.PI), true, true);
    // neck + head
    const hx = 0.36 * L, hy = bodyY - 0.18 * L + S.head[0] * L;
    ctx.beginPath(); ctx.moveTo(0.1 * L, bodyY - 0.1 * L); ctx.quadraticCurveTo(0.22 * L, hy - 0.02 * L, hx - 0.05 * L, hy - 0.06 * L); ctx.lineTo(hx + 0.05 * L, hy + 0.07 * L); ctx.quadraticCurveTo(0.33 * L, bodyY - 0.02 * L, 0.3 * L, bodyY + 0.08 * L); ctx.closePath(); fill(ctx, C.coat);
    ctx.save(); ctx.translate(hx, hy); ctx.rotate(S.head[1]);
    if (C.ear === "perk") { poly(ctx, [[-0.06 * L, -0.05 * L], [-0.03 * L, -0.15 * L], [0.02 * L, -0.06 * L]]); fill(ctx, shade(C.coat, -0.12)); }
    circle(ctx, 0, 0, 0.085 * L); fill(ctx, C.coat);
    const jaw = S.jaw || 0;
    ctx.save(); ctx.translate(0.06 * L, 0.035 * L); ctx.rotate(jaw * 0.6); ellipse(ctx, 0.05 * L, 0.012 * L, 0.07 * L, 0.025 * L); fill(ctx, shade(C.coat, -0.08)); if (jaw > 0.2) { ellipse(ctx, 0.06 * L, 0.0, 0.04 * L, 0.01 * L); fill(ctx, "#c2565a"); } ctx.restore();
    ctx.save(); ctx.translate(0.06 * L, 0.02 * L); ctx.rotate(-jaw * 0.25); ellipse(ctx, 0.055 * L, -0.005 * L, 0.08 * L, 0.04 * L); fill(ctx, shade(C.belly, -0.05)); circle(ctx, 0.13 * L, -0.015 * L, 0.02 * L); fill(ctx, "#1c1719"); ctx.restore();
    if (C.ear === "flop") { ellipse(ctx, -0.04 * L, -0.02 * L, 0.03 * L, 0.07 * L, 0.3); fill(ctx, C.dark); }
    circle(ctx, 0.035 * L, -0.025 * L, 0.014 * L); fill(ctx, "#141114");
    if (S.hackles || state === "growl") seg(ctx, 0.01 * L, -0.05 * L, 0.06 * L, -0.035 * L, 0.012 * L, "#141114");
    ctx.restore();
    // bark arcs
    if (S.barkOpen > 0.2 && opt.arcs !== false) { ctx.save(); ctx.translate(hx + 0.24 * L, hy - 0.02 * L); ctx.globalAlpha = S.barkOpen; for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.arc(0, 0, (0.06 + i * 0.05) * L * (0.8 + S.barkOpen * 0.4), -0.6, 0.6); ctx.lineWidth = 0.014 * L; ctx.strokeStyle = "#ffffff"; ctx.lineCap = "round"; ctx.stroke(); } ctx.restore(); }
    ctx.restore();
    return { head: [x + hx * face, y + hy], mouth: [x + (hx + 0.18 * L) * face, y + hy] };
  }

  const ACTORS = { person: { poses: POSES, looks: LOOKS }, dog: { poses: DOG_STATES, looks: DOG_LOOKS } };
  Object.assign(K, { LOOKS, POSES, poseAngles, drawPerson, DOG_LOOKS, DOG_STATES, drawDog, ACTORS });
})(window.FSK = window.FSK || {});
// genhaha:35fbd1a5dda6
