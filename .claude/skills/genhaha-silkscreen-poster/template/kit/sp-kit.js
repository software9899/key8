// sp-kit.js — silkscreen-poster player: reads SP_SCENE (data only) and paints one 1080×1920 canvas as a PURE FUNCTION of time.
//   SP.boot(tl, SCENE)  validate (sp-validate.js) → red error card, or expand + build. Used by index.html (local) and page.html (MCP).
// One shot = one poster printed on camera: background pull (stepped bands / rings / rays / halftone / stripes / plain) → art inks one
// pull each (ragged squeegee front, blade + round ink bead) → kicker + title printed into the sky → dark info band → band items left to
// right → stamp slams. Spot inks are opaque with registration slip, an overprint ghost and ink rims; the `over` ink is transparent and
// MIXES where it overlaps (multiply). Trim marks, registration targets and an ink test strip sit on the sheet margin.
// Cameras: lock slam slide drop track zoom · transitions between posters: wipe (diagonal re-ink squeegee) slide lift cut.
// Text stays inside y 250–1520 at rest (subtitle = a printed paper strip y 1398–1496, screen space); nothing is faded.
(function (K) {
  "use strict";
  const { W, H, TAU, SHEET, PRINT, ZONE, STAGE, clamp, lerp, eo, eio, back, rng, hash, mix, contrast, lite, dark, ghost, PALETTES, REG, TH,
    FONT_D, FONT_L, fitText, wrapFit, textures, halftone, PARTS } = K;
  const TD = 0.42;                    // transition length (s)
  const fmtNum = (v) => typeof v === "number" ? (Number.isInteger(v) ? String(v).replace(/\B(?=(\d{3})+(?!\d))/g, ",") : String(v)) : String(v);

  function build(tl, S) {
    const stage = document.getElementById("stage");
    const mk = () => { const c = document.createElement("canvas"); c.width = W; c.height = H; return c; };
    const cv = mk(); cv.id = "sp-canvas"; stage.appendChild(cv);
    const out = cv.getContext("2d"), ARTC = mk(), art = ARTC.getContext("2d"), BA = mk(), ga = BA.getContext("2d"), BB = mk(), gb = BB.getContext("2d"), TMP = mk(), gt = TMP.getContext("2d");
    const TAC = mk(), ta = TAC.getContext("2d");
    const TEX = textures(S.seed || 7), texPat = art.createPattern(TEX.tile, "repeat"), taPat = ta.createPattern(TEX.tile, "repeat");
    const vars = (() => { try { return window.__hyperframes?.getVariables?.() || {}; } catch { return {}; } })();
    const CAP = window.CAPTIONS || [], TT = window.TTS_TIMING || {};
    let fontsReady = false; const LAY = new Map();
    const lay = (key, fn) => { if (!LAY.has(key)) LAY.set(key, fn()); return LAY.get(key); };

    // ---- shot spans from <section data-shot> (tts.mjs / the platform retime them) ----
    const secs = {};
    document.querySelectorAll("section[data-shot]").forEach((s) => { const t0 = parseFloat(s.dataset.start); secs[s.dataset.shot] = [t0, t0 + parseFloat(s.dataset.duration)]; });
    let T0 = 0;
    const SH = S.shots.map((sh, i) => { const r = secs[sh.id], o = { ...sh, i, t0: r ? r[0] : T0, t1: r ? r[1] : T0 + (sh.dur ?? 4) }; T0 = o.t1; return o; });
    SH.forEach((sh, i) => { if (SH[i + 1]) sh.t1 = SH[i + 1].t0; sh.dur = Math.max(0.5, sh.t1 - sh.t0); });
    const TOTAL = parseFloat(document.getElementById("root").dataset.duration) || T0;
    if (SH.length) { const last = SH[SH.length - 1]; last.t1 = Math.max(last.t1, TOTAL); last.dur = last.t1 - last.t0; }

    // ---- per-shot setup: inks, tone, camera, transition, registration ----
    SH.forEach((sh, i) => {
      const pid = PALETTES[sh.palette] ? sh.palette : PALETTES[S.palette] ? S.palette : "dusk";
      sh.pid = pid; sh.P = PALETTES[pid]; sh.type = sh.type || "hook";
      sh.tone = sh.tone || S.tone || "day"; sh.night = sh.tone === "night";
      sh.bg = sh.bg || S.bg || ["bands", "sun", "burst", "halftone", "stripes", "plain"][i % 6];
      sh.camK = sh.camera || S.camera || "lock"; sh.transK = i === 0 ? "cut" : sh.transition || S.transition || "wipe";
      sh.border = sh.border || S.border || "rule";
      const P = sh.P, n = sh.night;
      // role → colour (night remaps dark part inks so they stay visible on a deep sky)
      sh.ink = (role) => P[n && role === "deep" ? "light" : role] || P.deep;
      sh.sky = n ? P.deep : P.light; sh.floor = n ? P.deep : P.mid; sh.bandC = n ? P.mid : P.deep; sh.patC = n ? P.mid : P.over; sh.patOver = !n;
      const pick = (under, list) => list.map((c) => [c, contrast(c, under)]).sort((a, b) => b[1] - a[1])[0][0];
      sh.titleC = contrast(P.accent, sh.sky) >= 3.2 ? P.accent : pick(sh.sky, [P.deep, P.paper, P.mid]);
      sh.textC = pick(sh.sky, [P.deep, P.paper]); sh.bandText = pick(sh.bandC, [P.paper, P.light]); sh.bandHi = contrast(P.accent, sh.bandC) >= 3 ? P.accent : sh.bandText;
      const r = rng((S.seed || 7) * 31 + i * 7), m = S.misreg ?? 1;
      sh.reg = {}; for (const k of Object.keys(REG)) sh.reg[k] = [(REG[k][0] + (r() - 0.5)) * m, (REG[k][1] + (r() - 0.5)) * m];
      sh.first = i === 0 || sh.transK === "cut";
      sh.A = sh.first ? 0.42 : 0.06;   // when content pulls start (reveal clock)
      sh.dirs = ["x", "xr", "y", "yd"]; sh.seedN = i * 3.7 + 1;
    });
    const roleOf = (sh, col) => Object.keys(sh.P).find((k) => sh.P[k] === col) || "deep";

    // ---------- camera (rest = identity, so text sits in the safe area once a move settles) ----------
    function cam(sh, lt) {
      const c = { x: 0, y: 0, s: 1, r: 0, fx: 540, fy: 960 }, k = sh.camK;
      if (k === "lock") { c.s = 1 + 0.004 * Math.sin(lt * 1.3); }
      else if (k === "slam") { const e = clamp(lt / 0.26); c.s = lerp(1.17, 1, e * e); c.r = lerp(0.03, 0, e * e); if (lt > 0.26) { const d = lt - 0.26; c.y = 9 * Math.exp(-d * 12) * Math.sin(d * 52); c.r = 0.004 * Math.exp(-d * 12) * Math.sin(d * 47); } }
      else if (k === "slide") { const e = eo(lt / 0.6); c.x = (1 - e) * 760; c.r = (1 - e) * 0.05; }
      else if (k === "drop") { const e = eio(clamp((lt - 0.1) / 1.0)); c.s = Math.exp(lerp(Math.log(2.3), 0, e)); c.fx = lerp(STAGE.x, 540, e); c.fy = lerp(STAGE.y, 960, e); c.x = lerp(STAGE.x - 540, 0, e); c.y = lerp(STAGE.y - 960, 0, e); }
      else if (k === "track") { const e = clamp(lt / 1.3); c.x = lerp(-90, 0, eo(e)); c.s = lerp(1.07, 1, eo(e)); c.r = lerp(-0.012, 0, eo(e)); }
      else if (k === "zoom") { const e = eo(clamp(lt / Math.max(1.5, sh.dur))); c.s = lerp(1.09, 1, e); c.fy = lerp(STAGE.y, 960, e); c.y = lerp(STAGE.y - 960, 0, e); }
      return c;
    }
    const applyCam = (c, k) => { c.translate(540 + k.x, 960 + k.y); c.rotate(k.r); c.scale(k.s, k.s); c.translate(-k.fx, -k.fy); };
    // registration slip: the slam camera starts loose and SNAPS into register as it lands
    const regK = (sh, lt) => sh.camK === "slam" ? (lt < 0.26 ? 4 : 1) : sh.camK === "slide" ? (lt < 0.6 ? 2.5 : 1) : 1;

    // ---------- ink printing ----------
    // one flat ink: overprint ghost (multiply, offset) + inner rims (light top-left, dark bottom-right) + the fill; `over` = transparent ink
    function ink(c, path, col, reg, o = {}) {
      const rule = o.rule || "nonzero", u = o.u || 1;
      c.save(); c.translate(reg[0] / u, reg[1] / u);
      if (o.over) { c.globalCompositeOperation = "multiply"; c.globalAlpha = o.alpha ?? 0.9; c.fillStyle = col; c.fill(path, rule); c.restore(); return; }
      c.save(); c.globalCompositeOperation = "multiply"; c.globalAlpha = 0.3; c.translate(2.2 / u, 2.4 / u); c.fillStyle = ghost(col); c.fill(path, rule); c.restore();
      if (o.flat) { c.fillStyle = col; c.fill(path, rule); c.restore(); return; }
      c.save(); c.clip(path, rule); c.fillStyle = lite(col); c.fillRect(-4000, -4000, 8000, 8000);
      c.save(); c.translate(1.5 / u, 1.5 / u); c.clip(path, rule); c.fillStyle = dark(col); c.fillRect(-4000, -4000, 8000, 8000);
      c.save(); c.translate(-3 / u, -3 / u); c.clip(path, rule); c.fillStyle = col; c.fillRect(-4000, -4000, 8000, 8000);
      c.restore(); c.restore(); c.restore(); c.restore();
    }
    // a part (stack of ink layers) at (x, y), size px (the 100-unit box), rotation a; layers=[from, to) for one-ink-per-pull printing
    function part(c, sh, name, x, y, size, a = 0, lt = 9, layerIdx = null) {
      const p = PARTS[name]; if (!p) return;
      const u = size / 100;
      c.save(); c.translate(x, y); c.rotate(a); c.scale(u, u);
      if (p.tex === "halftone") { c.beginPath(); c.rect(-50, -50, 100, 100); c.clip(); c.fillStyle = halftone(c, sh.ink("mid"), 9, 0.34); c.fillRect(-50, -50, 100, 100); }
      p.layers.forEach((L, j) => { if (layerIdx != null && j !== layerIdx) return; const col = sh.ink(L.ink); ink(c, L.path, col, sh.reg[L.ink] || [0, 0], { rule: L.rule, u, over: L.ink === "over" }); });
      c.restore();
    }
    // printed text: overprint ghost + slight registration; front = right edge of the print so far (world x)
    function ptext(c, s, x, y, font, col, o = {}) {
      c.save(); c.font = font; c.textAlign = o.align || "left"; c.textBaseline = "middle";
      try { c.letterSpacing = (o.sp || 0) + "px"; } catch (e) {}
      const reg = o.reg || [0.6, 0.5];
      c.save(); c.globalCompositeOperation = "multiply"; c.globalAlpha = 0.28; c.fillStyle = ghost(col); c.fillText(s, x + 2.4 + reg[0], y + 2.4 + reg[1]); c.restore();
      c.fillStyle = col; c.fillText(s, x + reg[0], y + reg[1]);
      try { c.letterSpacing = "0px"; } catch (e) {}
      c.restore();
    }
    const tw = (c, s, font, sp = 0) => { c.save(); c.font = font; try { c.letterSpacing = sp + "px"; } catch (e) {} const w = c.measureText(s).width; c.restore(); return w; };

    // ragged squeegee front as a clip over a world box, direction x (→) xr (←) y (↑) yd (↓)
    const DIRS = { x: (u, v) => [u, v], xr: (u, v) => [-u, v], y: (u, v) => [v, -u], yd: (u, v) => [v, u] };
    const DMAT = { x: [1, 0, 0, 1], xr: [-1, 0, 0, 1], y: [0, -1, 1, 0], yd: [0, 1, 1, 0] };
    function uv(box, dir) {
      const [x0, y0, x1, y1] = box;
      if (dir === "x") return { ua: x0 - 30, ub: x1 + 30, va: y0, vb: y1 };
      if (dir === "xr") return { ua: -x1 - 30, ub: -x0 + 30, va: y0, vb: y1 };
      if (dir === "y") return { ua: -y1 - 30, ub: -y0 + 30, va: x0, vb: x1 };
      return { ua: y0 - 30, ub: y1 + 30, va: x0, vb: x1 };
    }
    function frontClip(c, box, dir, k, seed) {
      const I = uv(box, dir), p = I.ua + (I.ub - I.ua) * k, f = DIRS[dir], pts = [f(I.ua - 400, I.va - 40)];
      for (let v = I.va - 40; v <= I.vb + 40; v += 8) {
        const j = 4.5 * Math.sin(v * 0.21 + seed) + 3.5 * Math.sin(v * 0.53 + 2 * seed) + (hash(Math.floor(v / 8) + seed) - 0.5) * 6, h = hash(Math.floor(v / 8) * 13.7 + seed * 5);
        if (h > 0.92) { pts.push(f(p + j, v - 2)); pts.push(f(p + j - 12 - 24 * hash(h * 91), v)); pts.push(f(p + j, v + 2)); } else pts.push(f(p + j, v));
      }
      pts.push(f(I.ua - 400, I.vb + 40));
      c.beginPath(); c.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) c.lineTo(pts[i][0], pts[i][1]); c.closePath(); c.clip();
    }
    function squeegee(c, box, dir, k, col) {
      const I = uv(box, dir), p = I.ua + (I.ub - I.ua) * k, m = DMAT[dir];
      c.save(); c.transform(m[0], m[1], m[2], m[3], 0, 0);
      const v0 = I.va - 16, v1 = I.vb + 16, len = v1 - v0, vm = (v0 + v1) / 2;
      c.fillStyle = "rgba(0,0,0,0.26)"; c.fillRect(p - 12, v0 + 6, 32, len);
      c.fillStyle = dark(col); c.beginPath(); c.roundRect(p + 3, v0 + 2, 20, len - 4, 10); c.fill();
      c.fillStyle = col; c.beginPath(); c.roundRect(p + 3, v0 + 2, 16, len - 6, 8); c.fill();
      c.fillStyle = lite(col); c.beginPath(); c.roundRect(p + 5, v0 + 4, 5, len - 10, 2.5); c.fill();
      c.fillStyle = "rgba(255,255,255,0.7)"; for (let g = 0; g < 4; g++) { const gv = v0 + 20 + ((g * 0.37 + k * 3.1) % 1) * (len - 40); c.beginPath(); c.roundRect(p + 6.5, gv, 3, 12, 1.5); c.fill(); }
      c.fillStyle = "#26221f"; c.fillRect(p - 5, v0, 8, len);
      c.fillStyle = "#9da1a6"; c.fillRect(p - 16, v0, 11, len); c.fillStyle = "#c9ccd0"; c.fillRect(p - 16, v0, 3, len);
      c.fillStyle = "#a06f3d"; c.fillRect(p - 27, v0, 11, len); c.fillStyle = "#c28d55"; c.fillRect(p - 27, v0, 3, len);
      c.fillStyle = "#8d5f33"; c.beginPath(); c.roundRect(p - 78, vm - 16, 52, 32, 10); c.fill();
      c.restore();
    }

    // ---------- backgrounds (print area; the band and floor are pulled with it) ----------
    const PB = [PRINT.x, PRINT.y, PRINT.x + PRINT.w, PRINT.y + PRINT.h];
    function background(c, sh) {
      const P = sh.P, X0 = PRINT.x, X1 = PRINT.x + PRINT.w, Y0 = PRINT.y, Y1 = PRINT.y + PRINT.h, sx = STAGE.x, sy = STAGE.y;
      const R = (x, y, w, h) => { const p = new Path2D(); p.rect(x, y, w, h); return p; };
      ink(c, R(X0, Y0, PRINT.w, PRINT.h), sh.sky, sh.reg.light, { flat: true });
      const pat = new Path2D(), pc = sh.patC, po = { over: sh.patOver, alpha: 0.6, flat: true };
      const clipStage = () => { c.save(); c.beginPath(); c.rect(X0, ZONE.stageTop - 30, PRINT.w, ZONE.stageBottom - ZONE.stageTop + 60); c.clip(); };
      if (sh.bg === "bands") { [[470, 6], [492, 10], [516, 15], [544, 22], [578, 32]].forEach(([y, h]) => pat.rect(X0, y, PRINT.w, h)); pat.rect(X0, 620, PRINT.w, ZONE.stageBottom - 620); ink(c, pat, pc, sh.reg.over, po); }
      else if (sh.bg === "sun") { for (let r = 80; r < 760; r += 92) { pat.moveTo(sx + r + 34, sy); pat.arc(sx, sy, r + 34, 0, TAU); pat.moveTo(sx + r, sy); pat.arc(sx, sy, r, 0, TAU, true); } clipStage(); ink(c, pat, pc, sh.reg.over, { ...po, rule: "evenodd" }); c.restore(); }
      else if (sh.bg === "burst") { const n = 18; for (let i = 0; i < n; i++) { const a = (i / n) * TAU + 0.08; pat.moveTo(sx, sy); pat.lineTo(sx + Math.cos(a) * 1400, sy + Math.sin(a) * 1400); pat.lineTo(sx + Math.cos(a + TAU / n / 2) * 1400, sy + Math.sin(a + TAU / n / 2) * 1400); pat.closePath(); } clipStage(); ink(c, pat, pc, sh.reg.over, po); c.restore(); }
      else if (sh.bg === "halftone") { clipStage(); [[ZONE.stageTop - 30, 0.18], [760, 0.27], [930, 0.36], [1080, 0.45]].forEach(([y, d], j, arr) => { const y1 = arr[j + 1] ? arr[j + 1][0] : ZONE.stageBottom + 30; c.save(); c.globalCompositeOperation = sh.patOver ? "multiply" : "source-over"; c.globalAlpha = sh.patOver ? 0.7 : 1; c.fillStyle = halftone(c, pc, 26, d); c.fillRect(X0, y, PRINT.w, y1 - y); c.restore(); }); c.restore(); }
      else if (sh.bg === "stripes") { for (let x = X0 - 900; x < X1; x += 56) { pat.moveTo(x, ZONE.stageBottom + 30); pat.lineTo(x + 26, ZONE.stageBottom + 30); pat.lineTo(x + 26 + 650, ZONE.stageTop - 30); pat.lineTo(x + 650, ZONE.stageTop - 30); pat.closePath(); } clipStage(); ink(c, pat, pc, sh.reg.over, po); c.restore(); }
      // floor with a stepped edge (no gradients anywhere)
      const fl = new Path2D(); [[1150, 4], [1160, 7], [1170, 12]].forEach(([y, h]) => fl.rect(X0, y, PRINT.w, h)); fl.rect(X0, ZONE.bandBottom - 2, PRINT.w, Y1 - ZONE.bandBottom + 2);
      ink(c, fl, sh.floor, sh.reg.mid, { flat: true });
      // print furniture on the margin: trim corners, registration targets, ink test strip (one patch per ink + an overprint patch)
      if (S.marks !== false) {
        const mk = (n, x, y, a, s) => part(c, { ...sh, ink: () => "#2a2622" }, n, x, y, s, a);
        mk("trim-corner", X0 - 4, Y0 - 4, 0, 44); mk("trim-corner", X1 + 4, Y0 - 4, Math.PI / 2, 44); mk("trim-corner", X1 + 4, Y1 + 4, Math.PI, 44); mk("trim-corner", X0 - 4, Y1 + 4, -Math.PI / 2, 44);
        mk("reg-target", 540, (SHEET.y + Y0) / 2, 0, 36); mk("reg-target", 540, (Y1 + SHEET.y + SHEET.h) / 2, 0, 36);
        const by = (Y1 + SHEET.y + SHEET.h) / 2 - 10, cols = [P.light, P.mid, P.deep, P.accent, P.over];
        cols.forEach((col, j) => { const p = new Path2D(); p.rect(130 + j * 44, by, 40, 20); ink(c, p, col, [0, 0], { flat: true, over: j === 4 }); });
        const ov = new Path2D(); ov.rect(130 + 5 * 44, by, 40, 20); ink(c, ov, P.accent, [0, 0], { flat: true }); ink(c, ov, P.over, [0.8, 0.6], { over: true });
        [690, 760, 830].forEach((x, j) => { const p = new Path2D(); p.rect(x, by, 40, 20); c.save(); c.fillStyle = halftone(c, P.deep, 6, 0.18 + j * 0.12); c.fill(p); c.restore(); });
      }
    }
    function borderInk(c, sh) {
      if (sh.border === "none") return;
      const p = new Path2D(), x0 = PRINT.x + 18, y0 = PRINT.y + 18, w = PRINT.w - 36, h = ZONE.bandBottom - y0 - 4;
      if (sh.border === "perf") { for (let x = x0; x < x0 + w; x += 26) { p.rect(x, y0, 14, 5); p.rect(x, y0 + h - 5, 14, 5); } for (let y = y0; y < y0 + h; y += 26) { p.rect(x0, y, 5, 14); p.rect(x0 + w - 5, y, 5, 14); } }
      else { p.rect(x0, y0, w, h); p.rect(x0 + 5, y0 + 5, w - 10, h - 10); if (sh.border === "double") { p.rect(x0 + 12, y0 + 12, w - 24, h - 24); p.rect(x0 + 15, y0 + 15, w - 30, h - 30); } }
      ink(c, p, sh.night ? sh.P.paper : sh.P.deep, sh.reg.deep, { rule: "evenodd", flat: true });
    }

    // ---------- the ops of one poster: { t0, dur, box, dir, blade, kind, draw(c, k) } in reveal time ----------
    function plan(sh) {
      if (sh._ops) return sh._ops;
      const ops = [], A = sh.A, P = sh.P, dur = sh.dur;
      const add = (o) => ops.push({ dir: null, blade: null, ...o });
      let di = sh.i;
      const nextDir = () => ["x", "y", "xr", "yd"][di++ % 4];
      add({ t0: sh.first ? 0 : -9, dur: 0.42, box: PB, dir: sh.i % 2 ? "xr" : "x", blade: sh.sky, draw: (c) => background(c, sh) });
      // kicker + title (printed into the sky, left → right, no blade)
      if (sh.kicker || sh.tag) add({ t0: A + 0.12, dur: 0.22, box: [60, ZONE.kicker - 30, 1020, ZONE.kicker + 30], text: true, draw: (c) => ptext(c, String(sh.kicker || sh.tag).toUpperCase(), 110, ZONE.kicker, FONT_L(30), sh.textC, { sp: 6, reg: sh.reg.deep }) });
      if (sh.title) add({ t0: A + 0.22, dur: 0.34, box: [60, ZONE.titleTop, 1020, ZONE.titleBottom], text: true, draw: (c) => drawTitle(c, sh) });
      const artOps = TYPES[sh.type] ? TYPES[sh.type](sh, A + 0.3, add, nextDir) : null;
      // info band: pulled as one ink, then its items print left → right
      const bandT = Math.min(A + 1.05, Math.max(A + 0.6, dur - 2.2));
      add({ t0: bandT, dur: 0.32, box: [PRINT.x, ZONE.band, PRINT.x + PRINT.w, ZONE.bandBottom], dir: "x", blade: sh.bandC, draw: (c) => { const p = new Path2D(); p.rect(PRINT.x, ZONE.band, PRINT.w, ZONE.bandBottom - ZONE.band); ink(c, p, sh.bandC, sh.reg.deep, { flat: true }); borderInk(c, sh); } });
      bandItems(sh, bandT + 0.24, add);
      if (sh.stamp) { const st = typeof sh.stamp === "string" ? { text: sh.stamp } : sh.stamp; const t = st.at != null ? st.at : Math.min(dur - 1.0, bandT + 0.8); add({ t0: t, dur: 0.14, stamp: true, draw: (c, k) => drawStamp(c, sh, st, k) }); }
      return (sh._ops = ops);
    }
    function drawTitle(c, sh) {
      const font = (s) => FONT_D(s), t = sh.title, isTH = TH.test(t);
      const r = lay("T" + t + fontsReady, () => wrapFit(c, t, font, 850, isTH ? 150 : 170, 92, 1) || wrapFit(c, t, font, 850, isTH ? 116 : 130, 64, 2) || { size: 64, lines: [t] });
      const lh = r.size * (isTH ? 1.12 : 0.98), h = lh * r.lines.length, y0 = (ZONE.titleTop + ZONE.titleBottom) / 2 - h / 2 + lh / 2 + (isTH ? r.size * 0.06 : 0);
      r.lines.forEach((l, j) => ptext(c, l, 106, y0 + j * lh, font(r.size), sh.titleC, { sp: isTH ? 0 : 2, reg: sh.reg.accent }));
    }
    function bandItems(sh, t0, add) {
      const P = sh.P;
      const line = sh.sub || (sh.type === "quote" && sh.by ? "— " + sh.by : null);
      if (line) add({ t0, dur: 0.3, box: [80, ZONE.band, 1000, ZONE.band + 90], text: true, draw: (c) => { const s = fitText(c, line, FONT_D, 860, 58, 32); ptext(c, line, 100, ZONE.band + 48, FONT_D(s), sh.bandText, { reg: sh.reg.paper }); } });
      add({ t0: t0 + 0.1, dur: 0.22, box: [90, ZONE.band + 86, 960, ZONE.band + 98], dir: "x", draw: (c) => { const p = new Path2D(); p.rect(100, ZONE.band + 88, 840, 6); ink(c, p, P.accent, sh.reg.accent, { flat: true }); } });
      const stats = (sh.stats || []).slice(0, 3);
      if (stats.length) {
        const cw = 860 / stats.length;
        stats.forEach((st, j) => add({ t0: t0 + 0.25 + j * 0.16, dur: 0.22, box: [100 + j * cw - 10, ZONE.band + 100, 100 + (j + 1) * cw, ZONE.band + 170], text: true, draw: (c) => {
          const x = 100 + j * cw; ptext(c, String(st.k || "").toUpperCase(), x, ZONE.band + 118, FONT_L(fitText(c, String(st.k || ""), FONT_L, cw - 20, 24, 16)), sh.bandText, { sp: 3 });
          const v = String(st.v ?? ""); ptext(c, v, x, ZONE.band + 152, FONT_D(fitText(c, v, FONT_D, cw - 20, 40, 22)), sh.bandHi);
        } }));
      }
      if (sh.source) add({ t0: t0 + 0.3 + stats.length * 0.16, dur: 0.2, box: [80, ZONE.band + 100, 1000, ZONE.bandBottom], text: true, draw: (c) => { const s = "ที่มา: " + sh.source, y = stats.length ? ZONE.bandBottom - 12 : ZONE.band + 128; ptext(c, s, 100, y, FONT_L(fitText(c, s, FONT_L, 840, stats.length ? 20 : 26, 16)), sh.bandText); } });
    }
    function drawStamp(c, sh, st, k) {
      const name = st.part && PARTS[st.part] ? st.part : "stamp-round", size = st.size || (name === "stamp-rect" ? 300 : 250);
      const x = st.x ?? 790, y = st.y ?? 706, a = st.rot ?? -0.18, s = 1 + 0.5 * (1 - k);
      c.save(); c.translate(x, y); c.rotate(a); c.scale(s, s);
      const col = st.ink && sh.P[st.ink] ? sh.P[st.ink] : sh.P.accent;   // stamps are a highlight: accent by default
      part(c, { ...sh, ink: () => col }, name, 0, 0, size, 0);
      if (st.text) {
        const txt = String(st.text), inner = name === "stamp-rect" ? size * 0.78 : size * 0.6, tc = name === "seal" ? (contrast(sh.P.deep, col) > contrast(sh.P.paper, col) ? sh.P.deep : sh.P.paper) : col;
        const r = wrapFit(c, txt, FONT_D, inner, size * 0.2, 14, 2) || { size: 14, lines: [txt] }, lh = r.size * 1.05;
        r.lines.forEach((l, j) => ptext(c, l, 0, (j - (r.lines.length - 1) / 2) * lh, FONT_D(r.size), tc, { align: "center" }));
      }
      c.restore();
    }

    // ---------- scene types: add stage ops (art inks, numbers, rows) ----------
    const SX = STAGE.x, SY = STAGE.y;
    const partPulls = (sh, add, name, x, y, size, t, nextDir, a = 0, step = 0.16, pd = 0.26) => {
      const p = PARTS[name]; if (!p) return t;
      const n = Math.max(1, p.layers.length), box = [x - size / 2 - 10, y - size / 2 - 10, x + size / 2 + 10, y + size / 2 + 10];
      if (p.tex) { add({ t0: t, dur: pd, box, dir: nextDir(), blade: sh.ink("mid"), draw: (c) => part(c, sh, name, x, y, size, a) }); return t + step; }
      for (let j = 0; j < n; j++) { const L = p.layers[j]; add({ t0: t + j * step, dur: pd, box, dir: nextDir(), blade: size > 160 ? sh.ink(L.ink) : null, draw: (c) => part(c, sh, name, x, y, size, a, 9, j) }); }
      return t + n * step;
    };
    const TYPES = {
      hook(sh, t, add, nd) {
        const size = sh.size || 500; t = partPulls(sh, add, sh.art || "star", SX, SY + 10, size, t, nd, 0, 0.17, 0.3);
        if (sh.art2) partPulls(sh, add, sh.art2, SX + 300, SY - 210, 150, t - 0.1, nd);
      },
      number(sh, t, add, nd) {
        const has = !!sh.art; if (has) t = partPulls(sh, add, sh.art, SX, ZONE.stageTop + 90, 170, t, nd);
        const s = fmtNum(sh.value), cy = has ? SY + 50 : SY - 20, chars = [...s];
        const lay0 = (c) => lay("N" + s + has + fontsReady, () => { const size = fitText(c, s, FONT_D, 800, 270, 90); c.font = FONT_D(size); let x = SX - c.measureText(s).width / 2; const xs = chars.map((ch) => { const w = c.measureText(ch).width, o = x; x += w; return [o, w]; }); return { size, xs }; });
        chars.forEach((ch, j) => add({ t0: t + j * 0.08, dur: 0.12, boxF: (c) => { const L = lay0(c); return [L.xs[j][0] - 6, cy - L.size * 0.6, L.xs[j][0] + L.xs[j][1] + 6, cy + L.size * 0.6]; }, dir: "yd", draw: (c) => {
          const L = lay0(c), f = FONT_D(L.size);
          ptext(c, ch, L.xs[j][0], cy, f, sh.night ? sh.P.accent : sh.P.mid, { reg: sh.reg.mid });             // opaque first ink
          c.save(); c.globalCompositeOperation = "multiply"; c.globalAlpha = 0.72; c.font = f; c.textBaseline = "middle"; c.fillStyle = sh.P.over; c.fillText(ch, L.xs[j][0] + 11, cy + 9); c.restore(); // transparent overprint, off register: the overlap mixes
        } }));
        const ut = t + chars.length * 0.08 + 0.1, unit = [sh.unit, sh.label].filter(Boolean).join(" · ");
        if (unit) add({ t0: ut, dur: 0.25, box: [60, cy + 120, 1020, cy + 230], text: true, draw: (c) => { const sz = fitText(c, unit, FONT_D, 880, 66, 30); ptext(c, unit, SX, cy + 176, FONT_D(sz), sh.textC, { align: "center" }); } });
      },
      compare(sh, t, add, nd) {
        const items = (sh.items || []).slice(0, 4), n = items.length || 1, max = Math.max(...items.map((it) => Number(it.value) || 0), 1e-9);
        const base = ZONE.stageBottom - 70, cw = 820 / n, inks = ["mid", "accent", "over", "deep"];
        items.forEach((it, j) => {
          const cx = 130 + cw * (j + 0.5), v = Number(it.value) || 0, col = sh.ink(it.ink || inks[j % 4]), tt = t + j * 0.35;
          if (sh.mode === "discs") {
            const rMax = Math.min(190, cw * 0.46), r = Math.max(14, rMax * Math.sqrt(v / max)), cy = base - 200;
            add({ t0: tt, dur: 0.3, box: [cx - r, cy - r, cx + r, cy + r], dir: nd(), blade: r > 70 ? col : null, draw: (c) => { const p = new Path2D(); p.arc(cx, cy, r, 0, TAU); ink(c, p, col, sh.reg[roleOf(sh, col)] || [0, 0], { over: col === sh.P.over }); } });
            if (it.art) partPulls(sh, add, it.art, cx, cy, Math.max(40, Math.min(120, r * 1.1)), tt + 0.2, nd);
          } else {
            const h = Math.max(10, 360 * (v / max)), bw = Math.min(190, cw * 0.62), top = base - h;
            add({ t0: tt, dur: 0.32, box: [cx - bw / 2, top, cx + bw / 2, base], dir: "y", blade: col, draw: (c) => { const p = new Path2D(); p.rect(cx - bw / 2, top, bw, h); for (let y = top + 14; y < base - 6; y += 30) p.rect(cx - bw / 2, y, bw, 3); ink(c, p, col, sh.reg[roleOf(sh, col)] || [0, 0], { over: col === sh.P.over }); } });
            if (it.art) partPulls(sh, add, it.art, cx, top - 120, 96, tt + 0.22, nd);
          }
          const vy = sh.mode === "discs" ? base - 200 - Math.max(14, Math.min(190, cw * 0.46) * Math.sqrt(v / max)) - 36 : base - Math.max(10, 360 * (v / max)) - 40;
          const vs = fmtNum(it.value) + (it.unit || sh.unit ? (it.unit || sh.unit) : "");
          add({ t0: tt + 0.3, dur: 0.2, box: [cx - cw / 2, vy - 40, cx + cw / 2, vy + 40], text: true, draw: (c) => ptext(c, vs, cx, vy, FONT_D(fitText(c, vs, FONT_D, cw - 14, 64, 28)), sh.textC, { align: "center" }) });
          if (it.label) add({ t0: tt + 0.36, dur: 0.2, box: [cx - cw / 2, base, cx + cw / 2, base + 64], text: true, draw: (c) => { const s = it.label; ptext(c, s, cx, base + 34, FONT_L(fitText(c, s, FONT_L, cw - 12, 38, 22)), sh.textC, { align: "center" }); } });
        });
        add({ t0: t, dur: 0.2, box: [100, base - 4, 980, base + 8], dir: "x", draw: (c) => { const p = new Path2D(); p.rect(110, base, 860, 7); ink(c, p, sh.ink("deep"), sh.reg.deep, { flat: true }); } });
      },
      timeline(sh, t, add, nd) {
        const steps = (sh.steps || []).slice(0, 5), n = steps.length || 1, x0 = 190, x1 = 860, dx = n > 1 ? (x1 - x0) / (n - 1) : 0, ly = SY + 40;
        const gap = Math.min(0.55, Math.max(0.25, (sh.dur - 2.2) / n)), dc = sh.ink("accent");
        steps.forEach((st, j) => {
          const cx = x0 + j * dx, tt = t + j * gap;
          if (j < n - 1) { const segs = 6; for (let q = 0; q < segs; q++) { const a = cx + 56 + q * ((dx - 112) / segs); add({ t0: tt + 0.2 + q * (gap * 0.7 / segs), dur: 0.06, box: [a, ly - 8, a + 22, ly + 8], draw: (c) => { const p = new Path2D(); p.rect(a, ly - 6, (dx - 112) / segs * 0.6, 12); ink(c, p, dc, sh.reg.accent, { flat: true }); } }); } }
          add({ t0: tt, dur: 0.22, box: [cx - 56, ly - 56, cx + 56, ly + 56], dir: nd(), draw: (c) => { const p = new Path2D(); p.arc(cx, ly, 54, 0, TAU); ink(c, p, sh.night ? sh.P.paper : sh.P.deep, sh.reg.deep); } });
          if (st.art) partPulls(sh, add, st.art, cx, ly, 72, tt + 0.1, nd, 0, 0.08, 0.16);
          if (st.time != null) { const s = String(st.time); add({ t0: tt + 0.12, dur: 0.18, box: [cx - dx / 2, ly - 170, cx + dx / 2, ly - 70], text: true, draw: (c) => ptext(c, s, cx, ly - 110, FONT_D(fitText(c, s, FONT_D, Math.max(140, dx - 8), 56, 26)), sh.titleC, { align: "center" }) }); }
          if (st.label) add({ t0: tt + 0.18, dur: 0.18, box: [cx - dx / 2 - 20, ly + 60, cx + dx / 2 + 20, ly + 190], text: true, draw: (c) => { const r = wrapFit(c, st.label, FONT_L, Math.max(150, dx - 12), 36, 22, 2) || { size: 22, lines: [st.label] }; r.lines.forEach((l, q) => ptext(c, l, Math.min(cx, 950 - tw(c, l, FONT_L(r.size)) / 2), ly + 100 + q * r.size * 1.2, FONT_L(r.size), sh.textC, { align: "center" })); } });
        });
      },
      quote(sh, t, add, nd) {
        // without a title the quote takes the sky too: marks high, text centred between them and the band
        const top = sh.title ? ZONE.stageTop : ZONE.titleTop, qy = sh.title ? SY : (top + 120 + ZONE.stageBottom - 150) / 2 + 30;
        partPulls(sh, add, "quote", 170, top + 70, sh.title ? 150 : 190, t, nd);
        if (sh.art) partPulls(sh, add, sh.art, 830, ZONE.stageBottom - 110, sh.title ? 150 : 200, t + 0.3, nd, -0.35);
        const q = String(sh.quote || "");
        const L = (c) => lay("Q" + q + fontsReady + !!sh.title, () => wrapFit(c, q, FONT_D, 830, sh.title ? 86 : 104, 40, 4) || { size: 40, lines: [q] });
        for (let j = 0; j < 4; j++) add({ t0: t + 0.3 + j * 0.28, dur: 0.3, boxF: (c) => { const r = L(c), lh = r.size * 1.2, y = qy - (r.lines.length - 1) * lh / 2 + j * lh; return [80, y - lh / 2, 1000, y + lh / 2]; }, text: true, draw: (c) => {
          const r = L(c); if (j >= r.lines.length) return; const lh = r.size * 1.2, y = qy - (r.lines.length - 1) * lh / 2 + j * lh; ptext(c, r.lines[j], 110, y, FONT_D(r.size), j === r.lines.length - 1 && sh.titleC !== sh.textC ? sh.titleC : sh.textC);
        } });
      },
      list(sh, t, add, nd) {
        const items = (sh.items || []).slice(0, 5), n = items.length || 1, rowH = Math.min(118, (ZONE.stageBottom - ZONE.stageTop - 40) / n), y0 = SY - (n - 1) * rowH / 2;
        const gap = Math.min(0.5, Math.max(0.22, (sh.dur - 2.2) / n));
        items.forEach((it, j) => {
          const y = y0 + j * rowH, tt = t + j * gap, r = Math.min(40, rowH * 0.36);
          add({ t0: tt, dur: 0.18, box: [110, y - r - 4, 200, y + r + 4], dir: nd(), draw: (c) => { const p = new Path2D(); p.arc(150, y, r, 0, TAU); ink(c, p, sh.P.accent, sh.reg.accent); ptext(c, String(j + 1), 150, y + 2, FONT_D(r * 1.2), sh.P.deep, { align: "center" }); } });
          let lx = 220; if (it.art) { partPulls(sh, add, it.art, 262, y, Math.min(92, rowH * 0.8), tt + 0.08, nd, 0, 0.06, 0.14); lx = 330; }
          add({ t0: tt + 0.16, dur: 0.24, box: [lx - 10, y - rowH / 2, 1000, y + rowH / 2], text: true, draw: (c) => { const s = String(it.label || ""); ptext(c, s, lx, y, FONT_D(fitText(c, s, FONT_D, 950 - lx, Math.min(60, rowH * 0.52), 26)), sh.textC); } });
        });
      },
      route(sh, t, add, nd) {
        const stops = (sh.stops || []).slice(0, 5), n = stops.length || 1, ys = (j) => ZONE.stageTop + 70 + (n > 1 ? j * (ZONE.stageBottom - ZONE.stageTop - 150) / (n - 1) : 200), xs = (j) => (j % 2 ? 690 : 250);
        const gap = Math.min(0.55, Math.max(0.25, (sh.dur - 2.2) / n)), dc = sh.ink("accent");
        stops.forEach((st, j) => {
          const x = xs(j), y = ys(j), tt = t + j * gap;
          if (j < n - 1) { const x2 = xs(j + 1), y2 = ys(j + 1), segs = 7; for (let q = 0; q < segs; q++) { const a = q / segs, b = (q + 0.55) / segs; add({ t0: tt + 0.2 + q * gap * 0.7 / segs, dur: 0.05, box: [0, 0, 0, 0], draw: (c) => { const p = new Path2D(), nx = -(y2 - y), ny = x2 - x, L = Math.hypot(nx, ny), wx = nx / L * 6, wy = ny / L * 6; const ax = lerp(x, x2, a), ay = lerp(y, y2, a), bx = lerp(x, x2, b), by = lerp(y, y2, b); p.moveTo(ax + wx, ay + wy); p.lineTo(bx + wx, by + wy); p.lineTo(bx - wx, by - wy); p.lineTo(ax - wx, ay - wy); p.closePath(); ink(c, p, dc, sh.reg.accent, { flat: true }); } }); } }
          add({ t0: tt, dur: 0.2, box: [x - 54, y - 54, x + 54, y + 54], dir: nd(), draw: (c) => { const p = new Path2D(); p.arc(x, y, 52, 0, TAU); ink(c, p, sh.night ? sh.P.paper : sh.P.deep, sh.reg.deep); } });
          if (st.art) partPulls(sh, add, st.art, x, y, 70, tt + 0.08, nd, 0, 0.07, 0.15);
          if (st.label) add({ t0: tt + 0.16, dur: 0.2, box: j % 2 ? [300, y - 50, 640, y + 50] : [310, y - 50, 950, y + 50], text: true, draw: (c) => { const s = String(st.label), right = j % 2 === 1, maxW = right ? 330 : 620; ptext(c, s, right ? 620 : 320, y, FONT_D(fitText(c, s, FONT_D, maxW, 54, 24)), sh.textC, { align: right ? "right" : "left" }); } });
        });
      },
      finale(sh, t, add, nd) {
        const prev = SH.filter((o) => o.i < sh.i && o.type !== "finale").slice(-6);
        if (sh.wall === false || !prev.length) { partPulls(sh, add, sh.art || "star", SX, SY, sh.size || 420, t, nd, 0, 0.17, 0.3); return; }
        const n = prev.length, cols = n <= 3 ? n : 3, rows = Math.ceil(n / cols), tw0 = Math.min(230, (820 / cols) - 30), th0 = tw0 * PRINT.h / PRINT.w;
        const scale = Math.min(1, (ZONE.stageBottom - ZONE.stageTop - 40) / (rows * (th0 + 26))), w = tw0 * scale, h = th0 * scale;
        prev.forEach((o, j) => {
          const col = j % cols, row = Math.floor(j / cols), cx = SX + (col - (cols - 1) / 2) * (w + 34), cy = SY + (row - (rows - 1) / 2) * (h + 26), a = (hash(j * 3.3 + 1) - 0.5) * 0.08;
          add({ t0: t + j * 0.16, dur: 0.18, hang: true, draw: (c, k) => {
            const img = thumb(o); if (!img) return; const dy = (1 - eo(k)) * -60;
            c.save(); c.translate(cx, cy + dy); c.rotate(a);
            c.fillStyle = "rgba(0,0,0,0.25)"; c.fillRect(-w / 2 + 5, -h / 2 + 7, w, h);
            c.drawImage(img, -w / 2, -h / 2, w, h);
            c.fillStyle = "rgba(222,208,160,0.92)"; c.fillRect(-26, -h / 2 - 12, 52, 22);
            c.restore();
          } });
        });
        if (sh.art) partPulls(sh, add, sh.art, 880, ZONE.stageTop + 30, 120, t + n * 0.16, nd);
      },
    };

    // ---------- finale wall: each earlier poster rendered once (final state, no camera) ----------
    const THUMB = {};
    function thumb(o) {
      if (THUMB[o.i]) return THUMB[o.i];
      gt.setTransform(1, 0, 0, 1, 0, 0); gt.clearRect(0, 0, W, H);
      ta.setTransform(1, 0, 0, 1, 0, 0); ta.globalCompositeOperation = "source-over"; ta.clearRect(0, 0, W, H);   // own buffer: called while `art` is mid-frame
      const ops = plan(o); for (const op of ops) { if (op.hang) continue; ta.save(); op.draw(ta, 1); ta.restore(); }
      ta.globalCompositeOperation = "source-atop"; ta.fillStyle = taPat; ta.fillRect(0, 0, W, H); ta.globalCompositeOperation = "source-over";
      gt.fillStyle = o.P.paper; gt.fillRect(PRINT.x, PRINT.y, PRINT.w, PRINT.h); gt.drawImage(TAC, 0, 0);
      const c = document.createElement("canvas"); c.width = Math.round(PRINT.w / 2); c.height = Math.round(PRINT.h / 2);
      const g = c.getContext("2d"); g.fillStyle = o.P.paper; g.fillRect(0, 0, c.width, c.height); g.drawImage(TMP, PRINT.x, PRINT.y, PRINT.w, PRINT.h, 8, 8, c.width - 16, c.height - 16);
      if (fontsReady) THUMB[o.i] = c;
      return c;
    }

    // ---------- one full frame of one poster (table + sheet + inks + blades) ----------
    function poster(ctx, sh, lt) {
      const rt = sh.first ? lt : lt - TD, K = cam(sh, lt), rg = regK(sh, lt);
      const sh2 = rg === 1 ? sh : { ...sh, reg: Object.fromEntries(Object.entries(sh.reg).map(([k, v]) => [k, [v[0] * rg, v[1] * rg]])) };
      ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalCompositeOperation = "source-over"; ctx.globalAlpha = 1;
      ctx.fillStyle = "#3d3125"; ctx.fillRect(0, 0, W, H);
      ctx.save(); applyCam(ctx, K); ctx.drawImage(TEX.table, -60, -90, 1200, 2100);
      ctx.drawImage(TEX.sheet, SHEET.x - 20, SHEET.y - 20); ctx.fillStyle = sh.P.paper; ctx.fillRect(SHEET.x, SHEET.y, SHEET.w, SHEET.h);
      ctx.globalCompositeOperation = "multiply"; ctx.drawImage(TEX.fibre, SHEET.x, SHEET.y); ctx.globalCompositeOperation = "source-over"; ctx.restore();
      art.setTransform(1, 0, 0, 1, 0, 0); art.globalCompositeOperation = "source-over"; art.globalAlpha = 1; art.clearRect(0, 0, W, H);
      art.save(); applyCam(art, K);
      const ops = plan(sh), blades = [];
      for (const op of ops) {
        if (rt < op.t0) continue;
        const k = clamp((rt - op.t0) / op.dur);
        const box = op.boxF ? op.boxF(art) : op.box;
        art.save();
        if (k < 1 && op.dir) frontClip(art, box, op.dir, k, sh.seedN + op.t0 * 7);
        else if (k < 1 && op.text) { art.beginPath(); art.rect(box[0] - 10, box[1] - 40, (box[2] - box[0] + 40) * k, box[3] - box[1] + 80); art.clip(); }
        if (op.draw.length > 1 || op.stamp || op.hang) op.draw(art, k); else op.draw(art);
        art.restore();
        if (k < 1 && op.blade && op.dir) blades.push([box, op.dir, k, op.blade]);
      }
      art.restore();
      art.save(); art.globalCompositeOperation = "source-atop"; applyCam(art, K); art.fillStyle = texPat; art.fillRect(-200, -200, 1500, 2400); art.restore();
      ctx.drawImage(ARTC, 0, 0);
      if (blades.length) { ctx.save(); applyCam(ctx, K); blades.forEach(([b, d, k, col]) => squeegee(ctx, b, d, k, col)); ctx.restore(); }
    }

    // ---------- subtitles: a printed paper strip (phrases of each line; hi words get an accent underline) ----------
    const PH = [];
    CAP.forEach((c, i) => {
      const plain = String(c.text || "").replace(/[\[\]]/g, ""), arr = [...plain], chars = (TT.chars || [])[i];
      const timeAt = (idx) => (chars && chars.length === arr.length ? chars[Math.min(idx, arr.length - 1)] : c.start + (idx / Math.max(1, arr.length)) * Math.max(0.3, c.end - c.start - 0.25));
      let list = c.cap;
      if (!list) { list = []; let cur = ""; for (const w of plain.split(/\s+/)) { if (!w) continue; if ([...cur].length + [...w].length > (S.caption?.max || 26) && cur) { list.push(cur); cur = w; } else cur = cur ? cur + " " + w : w; } if (cur) list.push(cur); }
      let cursor = 0;
      list.forEach((item) => {
        const [show, spoken] = Array.isArray(item) ? item : [item, item];
        let idx = plain.indexOf(spoken, [...plain].slice(0, cursor).join("").length); if (idx < 0) idx = plain.indexOf(String(spoken).split(/\s+/)[0]);
        const ci = idx >= 0 ? [...plain.slice(0, idx)].length : cursor;
        PH.push({ th: show, s: Math.max(c.start, timeAt(ci) - 0.05), e: c.end, line: i, hi: c.hi || [] });
        if (idx >= 0) cursor = ci + [...spoken].length;
      });
    });
    PH.sort((a, b) => a.s - b.s); PH.forEach((p, i) => { const n = PH[i + 1]; if (n && (n.line === p.line || n.s - p.e < 0.6)) p.e = n.s; });
    function caption(ctx, T, sh) {
      if (vars.subtitles === false || window.__NOSUBS || S.caption?.show === false || sh.subs === false) return;
      const p = PH.find((q) => T >= q.s && T < q.e); if (!p) return;
      const k = clamp((T - p.s) / 0.12), P = sh.P, top = ZONE.cap, h = ZONE.capBottom - ZONE.cap;
      ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.beginPath(); ctx.rect(PRINT.x, top - 4, PRINT.w * k + 40, h + 8); ctx.clip();   // the strip is pulled left → right (no fade)
      ctx.fillStyle = "rgba(0,0,0,0.22)"; ctx.fillRect(PRINT.x + 26, top + 6, PRINT.w - 40, h);
      ctx.fillStyle = mix(P.paper, "#ffffff", 0.25); ctx.fillRect(PRINT.x + 20, top, PRINT.w - 40, h);
      ctx.fillStyle = P.deep; ctx.fillRect(PRINT.x + 20, top, 12, h);
      ctx.textBaseline = "middle"; ctx.textAlign = "left";
      let size = S.caption?.size || 50; ctx.font = FONT_L(size); let w = ctx.measureText(p.th).width; if (w > 900) { size *= 900 / w; ctx.font = FONT_L(size); w = 900; }
      let x = 540 - w / 2; const y = top + h / 2 + 2;
      const parts = []; let rest = p.th;
      while (rest) { let best = -1, bw = ""; for (const q of p.hi) { const i = q ? rest.indexOf(q) : -1; if (i >= 0 && (best < 0 || i < best)) { best = i; bw = q; } } if (best < 0) { parts.push([rest, false]); break; } if (best > 0) parts.push([rest.slice(0, best), false]); parts.push([bw, true]); rest = rest.slice(best + bw.length); }
      for (const [q, hi] of parts) { const qw = ctx.measureText(q).width; if (hi) { ctx.fillStyle = P.accent; ctx.fillRect(x - 2, y + size * 0.36, qw + 4, 9); } ctx.fillStyle = P.deep; ctx.fillText(q, x, y); x += qw; }
      ctx.restore();
    }

    // ---------- transitions between posters ----------
    function frame(ctx, T) {
      T = clamp(T, 0, TOTAL - 1e-4);
      let i = SH.findIndex((s) => T >= s.t0 && T < s.t1); if (i < 0) i = T < (SH[0]?.t0 ?? 0) ? 0 : SH.length - 1;
      const sh = SH[i], lt = T - sh.t0;
      if (i > 0 && lt < TD && sh.transK !== "cut") {
        const prev = SH[i - 1], p = lt / TD, kind = sh.transK;
        poster(ga, prev, prev.dur + lt); poster(gb, sh, lt);
        ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalCompositeOperation = "source-over"; ctx.globalAlpha = 1;
        if (kind === "wipe") {      // a wide re-ink squeegee travels diagonally (linear, steady); new poster behind the blade
          const n = [0.55, 0.835], d = [-0.835, 0.55], b = -260 + p * 2600, o = [n[0] * b, n[1] * b], Q = 4000;
          ctx.drawImage(BA, 0, 0); ctx.save(); ctx.beginPath(); ctx.moveTo(o[0] + d[0] * Q, o[1] + d[1] * Q); ctx.lineTo(o[0] - d[0] * Q, o[1] - d[1] * Q); ctx.lineTo(o[0] - d[0] * Q - n[0] * Q, o[1] - d[1] * Q - n[1] * Q); ctx.lineTo(o[0] + d[0] * Q - n[0] * Q, o[1] + d[1] * Q - n[1] * Q); ctx.closePath(); ctx.clip(); ctx.drawImage(BB, 0, 0); ctx.restore();
          ctx.save(); ctx.translate(o[0], o[1]); ctx.rotate(Math.atan2(d[1], d[0])); const len = 2600, a = -len / 2, cols = [sh.P.light, sh.P.mid, sh.P.accent, sh.P.mid, sh.P.light], seg = len / cols.length;
          ctx.fillStyle = "rgba(0,0,0,0.25)"; ctx.fillRect(a, -10, len, 28);
          cols.forEach((cc, j) => { ctx.fillStyle = dark(cc); ctx.beginPath(); ctx.roundRect(a + j * seg, -25, seg + 1, 21, 10); ctx.fill(); ctx.fillStyle = cc; ctx.beginPath(); ctx.roundRect(a + j * seg + 2, -25, seg - 3, 16, 8); ctx.fill(); ctx.fillStyle = lite(cc); ctx.fillRect(a + j * seg + 8, -22, seg - 20, 4); });
          ctx.fillStyle = "#26221f"; ctx.fillRect(a, -4, len, 8); ctx.fillStyle = "#9da1a6"; ctx.fillRect(a, 4, len, 12); ctx.fillStyle = "#c9ccd0"; ctx.fillRect(a, 4, len, 3); ctx.fillStyle = "#a06f3d"; ctx.fillRect(a, 16, len, 11);
          ctx.restore();
        } else if (kind === "slide") { const e = eio(p); ctx.drawImage(BA, -W * 0.25 * e, 0); ctx.fillStyle = "rgba(0,0,0,0.35)"; ctx.fillRect(W * (1 - e) - 26, 0, 26, H); ctx.drawImage(BB, W * (1 - e), 0); }
        else {                    // lift: the old sheet hinges up from the top edge (vertical squash) over the new one
          const e = eio(p); ctx.drawImage(BB, 0, 0); ctx.fillStyle = `rgba(0,0,0,${0.35 * (1 - e)})`; ctx.fillRect(0, 0, W, H * (1 - e) + 60);
          ctx.drawImage(BA, 0, 0, W, H, 0, 0, W, Math.max(1, H * (1 - e)));
        }
      } else poster(ctx, sh, lt);
      caption(ctx, T, sh);
    }

    // HyperFrames seeks the timeline ~1,300 times per snapshot: redraw ONCE per batch of seeks (microtask after the synchronous seek loop)
    const clock = { _t: 0, _q: false, get t() { return this._t; }, set t(v) { this._t = v; if (!this._q) { this._q = true; queueMicrotask(() => { this._q = false; frame(out, this._t); }); } } };
    tl.fromTo(clock, { t: 0 }, { t: TOTAL, duration: TOTAL, ease: "none", immediateRender: false }, 0);
    frame(out, 0);
    if (document.fonts && document.fonts.load) Promise.all(['800 40px "Kanit SP"', '600 40px "Kanit SP"'].map((f) => document.fonts.load(f, "ทดสอบ ABC 123"))).then(() => { fontsReady = true; LAY.clear(); for (const k in THUMB) delete THUMB[k]; frame(out, clock._t); }).catch(() => {});
    window.SP_DEBUG = { SH, PH, TOTAL, frame: (T) => frame(out, T) };
    return { SH, TOTAL };
  }

  // validate → red card, or build. `jsError`: a syntax error caught while the SCENE script ran (MCP page).
  function boot(tl, SCENE, jsError) {
    const total = +document.querySelector("#root").dataset.duration;
    const esc = (x) => String(x).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
    try {
      if (!SCENE || typeof SCENE !== "object") throw Object.assign(new Error("no SCENE"), { problems: ["scenes_js must be exactly one statement: const SCENE = { palette: \"dusk\", lines: {}, shots: { <shotId>: { type: \"hook\", title: \"…\", art: \"moon\" } } };" + (jsError ? " JavaScript error: " + jsError : "")] });
      const caps = window.CAPTIONS || [], shotIds = [...document.querySelectorAll("section[data-shot]")].map((s) => s.dataset.shot);
      const all = window.SPV.validate(SCENE, caps, shotIds), errs = all.filter((p) => p.level === "error");
      all.filter((p) => p.level === "warn").forEach((p) => console.warn(`[silkscreen-poster] ${p.path}: ${p.msg} (${p.fix || ""})`));
      if (errs.length) throw Object.assign(new Error("invalid SCENE"), { problems: errs });
      return build(tl, window.SPV.expand(SCENE, shotIds, caps));
    } catch (e) {
      const list = e.problems || ["engine error: " + (e && e.message ? e.message : e)];
      const shown = list.slice(0, 4).map((p) => (typeof p === "string" ? `<p>${esc(p.slice(0, 520))}</p>` : `<p>${esc(p.path)}: ${esc(p.msg)}<i>fix: ${esc(String(p.fix || "").slice(0, 400))}</i></p>`)).join("");
      const d = document.createElement("div"); d.id = "sperr";
      d.innerHTML = `<b>SCENE data error (${list.length}) - fix set_scenes</b>${shown}${list.length > 4 ? `<p>… and ${list.length - 4} more</p>` : ""}`;
      (document.querySelector("#chrome") || document.querySelector("#root")).appendChild(d);
      tl.to({}, { duration: total }, 0);
      console.error("silkscreen-poster: " + list.map((p) => (typeof p === "string" ? p : `${p.path}: ${p.msg} (fix: ${p.fix})`)).join("\n"));
      return null;
    }
  }
  K.build = build; K.boot = boot; K.SCENE_TYPES = ["hook", "number", "compare", "timeline", "quote", "list", "route", "finale"];
})(window.SP = window.SP || {});
// genhaha:5a664efb1cf8
