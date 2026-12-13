// iw-kit.js — ink-wash player: reads IW_SCENE (data only, scene.js) and paints one 1080×1920 canvas as a PURE FUNCTION of time.
//   IW.boot(tl, SCENE)  validate (iw-validate.js) → red error card, or expand + build. Used by index.html (local) and an MCP page.
// One shot = one painting. Its world (1080×1920; 2600 wide for a journey; taller for a timeline) is a list of PARTS (iw-art.js) on three
// depth planes. Each plane is painted ONCE when the shot is first needed (brush engine → wet bleed + edge pigment → palette tint) and
// cached (3 shots kept); a frame only composites: rice paper → far plane → mist → mid plane → mist → near plane → moving pieces
// (redrawn on twos) → red accent → the type of the shot (title, word, numbers, steps…) → seal → inscription subtitle.
// Redraw happens once per batch of timeline seeks (queueMicrotask, docs/58).
(function (K) {
  "use strict";
  const { W, H, mk, clamp, lerp, sst, rgba, proc, makePaper, rng, noise1 } = window.IWINK;
  const { PALETTES, SCAPES, camera, layerCam, FONT_BRUSH, FONT_SERIF, wrapFit, inkText, seal, bloomPath, wipePath, thaiNum } = window.IWLIB;
  const { PARTS } = window.IWART;
  const TONE_Z = [0.16, 0.42, 0.8, 0.85];
  // nominal height (px at s = 1) of each piece, used to fit a piece into a slot (detail / compare / steps / timeline / finale)
  const NOM = { bamboo: 980, pine: 640, peak: 720, range: 260, cliff: 780, waterfall: 720, willow: 700, pagoda: 740, lotus: 520, blossom: 720, plum: 520, crane: 360, figure: 290, sitter: 190, shoot: 200, raft: 380, boat: 260, pavilion: 300, hut: 210, bridge: 160, village: 240, rock: 120, reeds: 300, grass: 160, seeds: 240, fish: 90, bird: 60, geese: 300, moon: 240, sun: 200, cloud: 120, enso: 560, splash: 300, stroke: 150, ripple: 80, water: 80, path: 900, rain: 1400 };
  const fit = (name, px, mul) => (px / (NOM[name] || 300)) * (mul ?? 1);
  const PROC_Z = [{ bleed: 3.2, edge: 0.6, edgeR: 12, gran: 0.25, tooth: 0.1 }, { bleed: 2.4, edge: 0.8, edgeR: 10, gran: 0.22, tooth: 0.12 }, { bleed: 1.9, edge: 0.85, edgeR: 8, gran: 0.22, tooth: 0.14 }, { bleed: 1.6, edge: 0.85, edgeR: 7, gran: 0.25, tooth: 0.15 }];
  const TD = { bloom: 0.8, wipe: 0.6, mist: 0.9, cut: 0 };
  const CAP = { y: 1428, maxW: 820, size: 50 }, TITLE_Y = 330, SAFE_TOP = 250, SAFE_BOT = 1520;
  const ease = (x) => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };
  const eo = (x) => { x = clamp(x, 0, 1); return 1 - (1 - x) * (1 - x) * (1 - x); };

  function build(tl, S) {
    const stage = document.getElementById("stage");
    const cv = mk(); cv.id = "iw-canvas"; stage.appendChild(cv);
    const out = cv.getContext("2d"), BA = mk(), BB = mk(), ga = BA.getContext("2d"), gb = BB.getContext("2d");
    const vars = (() => { try { return window.__hyperframes?.getVariables?.() || {}; } catch { return {}; } })();
    const PAL = PALETTES[S.palette] || PALETTES.sumi, SEED = S.seed ?? 1;
    const paper = makePaper(PAL);
    const C = window.CAPTIONS || [], TT = window.TTS_TIMING || {};
    // ---- shot spans from <section data-shot> (tts.mjs / the platform retime them) ----
    const secs = {};
    document.querySelectorAll("section[data-shot]").forEach((s) => { const t0 = parseFloat(s.dataset.start); secs[s.dataset.shot] = [t0, t0 + parseFloat(s.dataset.duration)]; });
    let T0 = 0;
    const SH = S.shots.map((sh, i) => { const r = secs[sh.id], o = { ...sh, i, t0: r ? r[0] : T0, t1: r ? r[1] : T0 + (sh.dur ?? 4) }; T0 = o.t1; return o; });
    SH.forEach((sh, i) => { if (SH[i + 1]) sh.t1 = SH[i + 1].t0; sh.dur = Math.max(0.5, sh.t1 - sh.t0); });
    const TOTAL = parseFloat(document.getElementById("root").dataset.duration) || T0;
    if (SH.length) { const last = SH[SH.length - 1]; last.t1 = Math.max(last.t1, TOTAL); last.dur = last.t1 - last.t0; }
    SH.forEach((sh, i) => {
      sh.type = sh.type || "landscape";
      sh.trans = i === 0 ? "cut" : sh.transition || S.transition || "bloom";
      sh.reveal = sh.reveal || S.reveal || "paint";
      sh.cam = sh.camera || { landscape: "push", detail: "still", journey: "pan", word: "still", compare: "drift", steps: "still", timeline: "scroll", finale: "pull" }[sh.type] || "still";
      sh.focus = sh.focus || [0.5, 0.55];
      sh.world = { w: sh.type === "journey" ? 2600 : W, h: sh.type === "timeline" ? H + (Math.max(2, (sh.stages || []).length) - 1) * 760 : H };
      if (sh.cam === "pan" && sh.world.w === W) sh.world.w = 2200;
      if (sh.cam === "scroll" && sh.world.h === H) sh.world.h = 2900;
      sh.parts = resolveParts(sh);
    });

    // ---------- parts of a shot: scape preset (tiled over wide / tall worlds) + type layout + the shot's own parts ----------
    function P(name, x, y, s, z, o) { const def = PARTS[name] || {}; return { name, x, y, s: s ?? 1, z: z ?? def.depth ?? 1, o: Object.assign({}, o || {}) }; }
    function resolveParts(sh) {
      const list = [], w = sh.world, scape = SCAPES[sh.scape || { landscape: "peaks", journey: "river", timeline: "paper", finale: "peaks", detail: "paper", word: "paper", compare: "paper", steps: "paper" }[sh.type]] || SCAPES.paper;
      sh.mistBands = [];
      const tilesX = Math.ceil(w.w / W), tilesY = sh.type === "timeline" ? 1 : Math.ceil(w.h / H);
      for (let tx = 0; tx < tilesX; tx++) for (let ty = 0; ty < tilesY; ty++) {
        const ox = tx * (w.w - W) / Math.max(1, tilesX - 1), oy = w.h - H - ty * H;
        scape.parts.forEach(([n, fx, fy, s, z, o], j) => { if ((tx || ty) && PARTS[n].g === "sky") return; list.push(P(n, ox + fx * W, oy + fy * H, s, z, Object.assign({ seed: (o && o.seed) || 10 + j * 7 + tx * 101 + ty * 37 }, o))); });
        scape.mist.forEach(([fy, ry, a]) => sh.mistBands.push([oy + fy * H, ry * H, a, ox]));
      }
      if (sh.type === "timeline") {
        const st = sh.stages || [], n = st.length;
        st.forEach((g, i) => {
          const cy = w.h - 760 - i * 760, left = i % 2 === 0;
          list.push(P("range", W / 2, cy - 120, 1.1, 0, { seed: 300 + i * 13 }));
          list.push(P("peak", left ? 900 : 180, cy - 60, 0.65, 0, { seed: 320 + i * 13, flip: left }));
          if (g.part) list.push(P(g.part, left ? 330 : 750, cy + 150, fit(g.part, 440, g.s), 2, { seed: 340 + i * 13, flip: !left, red: g.red }));
          sh.mistBands.push([cy + 40, 50, 0.85, 0]);
          g._y = cy; g._left = left;
        });
      }
      if (sh.type === "detail" && sh.subject) list.push(P(sh.subject, W * 0.56, 1310, fit(sh.subject, 640, sh.subjectS), 2, { seed: 77, red: sh.red, flip: sh.flip }));
      if (sh.type === "finale" && sh.subject) list.push(P(sh.subject, W * 0.8, 1300, fit(sh.subject, 560, sh.subjectS), 2, { seed: 88, red: sh.red, flip: sh.flip }));
      if (sh.type === "word") { const m = sh.mark ?? "enso"; if (m !== "none") list.push(P(m, 540, m === "stroke" ? 1000 : 880, m === "splash" ? 1.4 : 1.15, 1, { seed: 55 })); }
      if (sh.type === "compare") {
                [sh.left, sh.right].forEach((it, i) => { if (it && it.part) list.push(P(it.part, i ? 770 : 290, 1150, fit(it.part, 320, it.s), 3, { seed: 200 + i, red: it.red, flip: i === 0 })); });
      }
      if (sh.type === "steps") {
        const st = sh.steps || [], n = st.length, rowH = Math.min(230, 680 / Math.max(1, n)), y0 = 610;
        sh._rows = st.map((g, i) => ({ y: y0 + rowH * (i + 0.5), h: rowH }));
        st.forEach((g, i) => { if (g.part) list.push(P(g.part, 330, sh._rows[i].y + rowH * 0.44, fit(g.part, rowH * 0.95, g.s), 3, { seed: 210 + i * 3, red: g.red })); list.push(P("splash", 170, sh._rows[i].y, Math.min(0.32, rowH / 900), 3, { seed: 230 + i })); });
      }
      if (sh.type === "journey") { const wk = sh.walker || "figure"; if (wk !== "none") sh._walker = P(wk, 0, 0, fit(wk, wk === "figure" ? 380 : 300, sh.walkerS), 2, { seed: 99, k: 1, walk: true, fly: wk === "crane", flip: true, red: sh.red }); }
      (sh.parts || []).forEach((q, j) => {
        const it = typeof q === "string" ? { p: q } : q, def = PARTS[it.p]; if (!def) return;
        const fx = it.x ?? (0.2 + 0.6 * ((j * 0.618) % 1)), fy = it.y ?? (def.g === "sky" ? 0.28 : 0.8);
        if (it.p === "mist") { sh.mistBands.push([fy * w.h, (it.s ?? 1) * 70, it.a ?? 0.8, 0]); return; }
        const o = { seed: it.seed ?? 400 + j * 17, flip: it.flip, red: it.red, fly: it.fly, walk: it.walk, n: it.n, k: it.k, wide: it.wide };
        list.push(Object.assign(P(it.p, fx * w.w, fy * w.h, it.s ?? 1, it.z, o), { move: it.move ? [it.move[0] * w.w, (it.move[1] || 0) * w.h] : null, actor: !!(it.move || it.fly || it.walk) }));
      });
      if (sh._walker) { sh._walker.actor = true; sh._walker.journey = true; list.push(sh._walker); }
      list.forEach((p) => { if (p.o.k == null) p.o.k = TONE_Z[p.z]; if (!PAL.accent) p.o.red = false; if (PARTS[p.name].anim && (p.o.fly || p.o.walk || p.move)) p.actor = true; });
      return list;
    }

    // ---------- bake: paint each plane once (wet/dry → bleed + edge pigment → tint) ----------
    const CACHE = new Map();
    function tint(c) { if (!PAL.tint || !PAL.tintA) return; const g = c.getContext("2d"); g.globalCompositeOperation = "source-atop"; g.fillStyle = rgba(PAL.tint, PAL.tintA); g.fillRect(0, 0, c.width, c.height); g.globalCompositeOperation = "source-over"; }
    function bake(sh) {
      if (CACHE.has(sh.i)) return CACHE.get(sh.i);
      if (CACHE.size >= 3) { let far = null, d = -1; for (const k of CACHE.keys()) { const dd = Math.abs(k - sh.i); if (dd > d) { d = dd; far = k; } } CACHE.delete(far); }
      const w = sh.world, wet = mk(w.w, w.h), dry = mk(w.w, w.h), tmp = mk(w.w, w.h), gw = wet.getContext("2d"), gd = dry.getContext("2d");
      let acc = null; const needAcc = sh.parts.some((p) => p.o.red && !p.actor);
      if (needAcc) acc = mk(w.w, w.h);
      const planes = [];
      for (let z = 0; z <= 3; z++) {
        const ps = sh.parts.filter((p) => p.z === z && !p.actor && !PARTS[p.name].special);
        if (!ps.length) { planes.push(null); continue; }
        gw.clearRect(0, 0, w.w, w.h); gd.clearRect(0, 0, w.w, w.h);
        const L = { wet: gw, dry: gd, acc: acc && acc.getContext("2d"), count: 0, limit: null };
        ps.forEach((p) => { try { PARTS[p.name].draw(L, p.x, p.y, p.s, p.o); } catch (e) { console.error("ink-wash part " + p.name, e); } });
        const o = mk(w.w, w.h); proc(wet, dry, o, tmp, PROC_Z[z]); tint(o); planes.push(o);
      }
      // mist: paper-tone soft bands at quarter resolution (scaled up = smooth and cheap)
      let mist = null;
      if (sh.mistBands.length) {
        mist = mk(Math.ceil((w.w + 400) / 4), Math.ceil(w.h / 4)); const g = mist.getContext("2d"), r = rng(SEED * 13 + sh.i);
        for (const [y, ry, a, ox] of sh.mistBands) for (let i = 0; i < Math.ceil((w.w + 400) / 170); i++) {
          const cx = (i * 170 + (r() - 0.5) * 120 + (ox || 0) * 0) / 4, rx = (200 + 200 * r()) / 4, cy = (y + (r() - 0.5) * ry * 0.6) / 4, rr = ry * (0.6 + 0.6 * r()) / 4;
          g.filter = `blur(${Math.max(2, Math.round(ry * 0.4 / 4))}px)`; g.fillStyle = PAL.paper; g.globalAlpha = a * (0.55 + 0.45 * r());
          g.beginPath(); g.ellipse(cx, cy, rx, rr, 0, 0, 7); g.fill();
        }
        g.filter = "none"; g.globalAlpha = 1;
      }
      const B = { planes, acc, mist, sprites: new Map() };
      CACHE.set(sh.i, B); return B;
    }
    // moving pieces: painted on twos (12 fps) into a small canvas around the piece, bled + tinted, cached by pose
    function actorAt(sh, p, lt) {
      if (p.journey) { const c = layerCam(camera(sh.cam, lt, sh.dur, sh.world, sh.focus), camera(sh.cam, 0, sh.dur, sh.world, sh.focus), 2, sh.world); return [c.x0 + W * (0.66 - 0.22 * clamp(lt / sh.dur, 0, 1)), 1290]; }
      const u = clamp(lt / sh.dur, 0, 1); return [p.x + (p.move ? p.move[0] * u : 0), p.y + (p.move ? p.move[1] * u : 0)];
    }
    function sprite(B, sh, p, lt) {
      const T12 = Math.floor(lt * 12 + 1e-6) / 12, [x, y] = actorAt(sh, p, T12), key = p.name + "|" + sh.parts.indexOf(p) + "|" + T12.toFixed(3);
      if (B.sprites.has(key)) return B.sprites.get(key);
      if (B.sprites.size > 6) B.sprites.delete(B.sprites.keys().next().value);
      const box = Math.ceil((p.name === "crane" ? 640 : p.name === "geese" ? 760 : 520) * p.s + 180), bx = Math.round(x - box / 2), by = Math.round(y - box * 0.78);
      const wet = mk(box, box), dry = mk(box, box), o = mk(box, box), tmp = mk(box, box), acc = p.o.red ? mk(box, box) : null;
      const L = { wet: wet.getContext("2d"), dry: dry.getContext("2d"), acc: acc && acc.getContext("2d"), count: 0, limit: null };
      for (const g of [L.wet, L.dry, L.acc]) if (g) g.setTransform(1, 0, 0, 1, -bx, -by);
      PARTS[p.name].draw(L, x, y, p.s, Object.assign({}, p.o, { t: T12 }));
      proc(wet, dry, o, tmp, PROC_Z[3]); tint(o);
      if (acc) o.getContext("2d").drawImage(acc, 0, 0);
      const s = { c: o, x: bx, y: by }; B.sprites.set(key, s); return s;
    }

    // ---------- text helpers ----------
    const TXT = PAL.text;
    function brushText(ctx, s, x, y, size, align = "left", reveal = 1, maxW = 900) {
      if (!s || reveal <= 0) return { w: 0 };
      let px = size; ctx.font = FONT_BRUSH(px); while (ctx.measureText(s).width > maxW && px > 40) { px -= 4; ctx.font = FONT_BRUSH(px); }
      const t = inkText(s, FONT_BRUSH(px), TXT, 0.3), dx = align === "center" ? x - t.width / 2 : align === "right" ? x - t.width : x;
      const vis = clamp(reveal, 0, 1) * (t.w + 30);
      ctx.save(); ctx.beginPath(); ctx.rect(dx - t.pad - 10, y - t.asc - 20, vis + 10, t.h + 40); ctx.clip();
      ctx.drawImage(t.c, dx - t.pad, y - t.asc); ctx.restore();
      return { w: t.width, size: px, x: dx };
    }
    function serifText(ctx, s, x, y, size, align = "left", alpha = 1, maxW = 860, lines = 2, wt = 500) {
      if (!s || alpha <= 0) return 0;
      ctx.save(); const r = wrapFit(ctx, s, (p) => FONT_SERIF(p, wt), maxW, size, Math.round(size * 0.66), lines) || { size: Math.round(size * 0.66), lines: [s] };
      ctx.font = FONT_SERIF(r.size, wt); ctx.fillStyle = TXT; ctx.globalAlpha = alpha; ctx.textAlign = align; ctx.textBaseline = "middle";
      const lh = r.size * 1.45; r.lines.forEach((l, j) => ctx.fillText(l, x, y + j * lh)); ctx.restore();
      return r.lines.length * lh;
    }
    function sealAt(ctx, x, y, size, lt0, lt, kind) {
      if (lt < lt0) return; const q = clamp((lt - lt0) / 0.18, 0, 1), sc = 1 + 0.18 * (1 - q), c = seal(kind || S.seal || "bird", PAL.seal, size);
      ctx.save(); ctx.globalAlpha = q; ctx.globalCompositeOperation = "multiply"; ctx.drawImage(c, x - (c.width * sc) / 2, y - (c.height * sc) / 2, c.width * sc, c.height * sc); ctx.restore();
    }
    const fadeY = (y) => clamp((y - SAFE_TOP - 140) / 80, 0, 1) * clamp((1290 - y) / 90, 0, 1); // keeps moving labels clear of the title zone and the subtitle
    function mistPaper(ctx, y0, y1, a) { const g = ctx.createLinearGradient(0, y0, 0, y1), c = PAL.paper; g.addColorStop(0, c + "00"); g.addColorStop(0.3, c + Math.round(a * 255).toString(16).padStart(2, "0")); g.addColorStop(0.7, c + Math.round(a * 255).toString(16).padStart(2, "0")); g.addColorStop(1, c + "00"); ctx.fillStyle = g; ctx.fillRect(0, y0, W, y1 - y0); }

    // ---------- the type layer of each scene type (screen space) ----------
    const TYPES = {
      landscape(ctx, sh, lt) {
        const al = sh.align || "left", x = al === "right" ? 990 : al === "center" ? 540 : 90;
        const r = brushText(ctx, sh.title, x, TITLE_Y + 50, 132, al, (lt - 0.5) / 0.7);
        if (sh.sub) serifText(ctx, sh.sub, x, TITLE_Y + 130, 44, al, ease((lt - 1.0) / 0.5), 860, 2);
        if (sh.seal !== false && sh.title) sealAt(ctx, al === "right" ? r.x - 70 : al === "center" ? 540 + r.w / 2 + 70 : r.x + r.w + 70, TITLE_Y + 10, 92, 1.3, lt);
      },
      detail(ctx, sh, lt) {
        let y = TITLE_Y + 50;
        if (sh.title) { brushText(ctx, sh.title, 90, y, 100, "left", (lt - 0.3) / 0.6); y += 110; }
        if (sh.value != null) {
          const v = String(sh.value), r = brushText(ctx, v, 90, y + 120, 210, "left", (lt - 0.6) / 0.5, 700);
          if (sh.unit) brushText(ctx, sh.unit, 90 + r.w + 26, y + 120, 84, "left", (lt - 0.9) / 0.4, 940 - r.w - 116);
          y += 190;
        }
        if (sh.label) serifText(ctx, sh.label, 92, y, 44, "left", ease((lt - 1.0) / 0.5), 820, 2);
        if (sh.source) serifText(ctx, "ที่มา: " + sh.source, 92, 1308, 28, "left", 0.75 * ease((lt - 1.2) / 0.5), 820, 1, 400);
      },
      journey(ctx, sh, lt) { if (sh.title) brushText(ctx, sh.title, 90, TITLE_Y + 50, 110, "left", (lt - 0.4) / 0.6); if (sh.sub) serifText(ctx, sh.sub, 92, TITLE_Y + 130, 44, "left", ease((lt - 0.9) / 0.5)); },
      word(ctx, sh, lt) {
        const k = (lt - 0.35) / 0.9, r = brushText(ctx, sh.word || "", 540, 1000, 300, "center", k, 860);
        if (sh.title) brushText(ctx, sh.title, 90, TITLE_Y + 50, 84, "left", (lt - 0.1) / 0.5);
        if (sh.sub) serifText(ctx, sh.sub, 540, 1190, 46, "center", ease((lt - 1.2) / 0.5), 860, 2);
        if (sh.seal !== false) sealAt(ctx, Math.min(900, 540 + r.w / 2 + 40), 1080, 88, 1.5, lt);
      },
      compare(ctx, sh, lt) {
        if (sh.title) brushText(ctx, sh.title, 90, TITLE_Y + 50, 100, "left", (lt - 0.2) / 0.6);
        [sh.left, sh.right].forEach((it, i) => {
          if (!it) return; const cx = i ? 770 : 290, a = ease((lt - (i ? 1.0 : 0.4)) / 0.5);
          if (it.value != null) { const v = String(it.value); brushText(ctx, v, cx, 690, 112, "center", (lt - (i ? 1.0 : 0.4)) / 0.5, 380); }
          if (it.unit) serifText(ctx, it.unit, cx, 745, 38, "center", a, 380, 1);
          serifText(ctx, it.label || "", cx, 1210, 44, "center", a, 380, 2);
        });
        if (sh.source) serifText(ctx, "ที่มา: " + sh.source, 92, 1300, 28, "left", 0.75 * ease((lt - 1.4) / 0.5), 820, 1, 400);
      },
      steps(ctx, sh, lt) {
        if (sh.title) brushText(ctx, sh.title, 90, TITLE_Y + 50, 100, "left", (lt - 0.2) / 0.6);
        (sh.steps || []).forEach((g, i) => {
          const at = stepAt(sh, i), a = ease((lt - at) / 0.4), row = sh._rows[i];
          brushText(ctx, thaiNum(i + 1), 170, row.y + 26, Math.min(80, row.h * 0.5), "center", (lt - at) / 0.3);
          serifText(ctx, g.label || "", 450, row.y, Math.min(46, row.h * 0.3), "left", a, 500, 2);
        });
      },
      timeline(ctx, sh, lt, cam) {
        if (sh.title) { const a = 1 - ease((lt - sh.dur * 0.45) / 0.5); if (a > 0) { ctx.save(); ctx.globalAlpha = a; brushText(ctx, sh.title, 90, TITLE_Y + 50, 100, "left", (lt - 0.2) / 0.6); ctx.restore(); } }
        (sh.stages || []).forEach((g) => {
          const sy = (g._y - 40 - cam.y0) * cam.s, a = fadeY(sy); if (a <= 0) return;
          const x = g._left ? 980 : 100, al = g._left ? "right" : "left";
          ctx.save(); ctx.globalAlpha = a;
          if (g.time) brushText(ctx, String(g.time), x, sy - 40, 88, al, 1, 480);
          serifText(ctx, g.label || "", x, sy + 34, 42, al, 1, 480, 2);
          ctx.restore();
        });
      },
      finale(ctx, sh, lt) {
        brushText(ctx, sh.title, 540, 560, 124, "center", (lt - 0.5) / 0.8);
        if (sh.sub) serifText(ctx, sh.sub, 540, 660, 44, "center", ease((lt - 1.2) / 0.5), 860, 2);
        if (sh.seal !== false) sealAt(ctx, 330, 860, Math.round(130 * (PAL.sealScale || 1)), 1.6, lt);
      },
    };
    const stepAt = (sh, i) => 0.3 + i * Math.max(0.45, (sh.dur - 1.4) / Math.max(1, (sh.steps || []).length));

    // ---------- one shot at local time lt → ctx ----------
    function plane(ctx, img, cam) { ctx.setTransform(cam.s, 0, 0, cam.s, -cam.x0 * cam.s, -cam.y0 * cam.s); ctx.drawImage(img, 0, 0); }
    function view(ctx, sh, lt) {
      const B = bake(sh), w = sh.world, st = sh.type === "timeline" ? (sh.stages || []).length : 0, cam = camera(sh.cam, lt, sh.dur, w, sh.focus, st), c0 = camera(sh.cam, 0, sh.dur, w, sh.focus, st);
      ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.globalCompositeOperation = "source-over";
      ctx.drawImage(paper, 0, 0);
      const fx = (sh.focus[0] * w.w - cam.x0) * cam.s, fy = (sh.focus[1] * w.h - cam.y0) * cam.s;
      // a shot that enters through a transition starts its paint-in early, so the bloom / wipe / mist never opens onto bare paper
      const rl = lt + (sh.i > 0 ? (TD[sh.trans] || 0) * 0.9 : 0);
      const rev = (z) => { // paint-in: far plane first, then mid, then near (noisy ink-bloom masks); bloom = one bloom for all
        if (sh.reveal === "none") return 1;
        if (sh.reveal === "bloom") return clamp((rl - 0.05) / 1.1, 0, 1);
        return clamp((rl - [0, 0.15, 0.35, 0.3][z]) / [0.8, 0.85, 0.95, 0.6][z], 0, 1);
      };
      const drift = 40 * Math.sin(lt * 0.35 + sh.i);
      const drawMist = (a, off) => { if (!B.mist) return; const mc = layerCam(cam, c0, 1, w); ctx.save(); ctx.globalAlpha = a; ctx.setTransform(mc.s, 0, 0, mc.s, -mc.x0 * mc.s, -mc.y0 * mc.s); ctx.drawImage(B.mist, -200 + drift * off, 0, B.mist.width * 4, B.mist.height * 4); ctx.restore(); };
      const actors = sh.parts.filter((p) => p.actor);
      for (let z = 0; z <= 3; z++) {
        const img = B.planes[z], lc = layerCam(cam, c0, z, w);
        if (img) {
          const k = z === 3 ? 1 : rev(z);
          if (k > 0) {
            ctx.save();
            if (z === 3 && sh._rows) { ctx.beginPath(); sh._rows.forEach((row, i) => { const kk = ease((lt - stepAt(sh, i) + 0.2) / 0.5); if (kk > 0) ctx.rect(0, row.y - row.h / 2, 120 + 900 * kk, row.h); }); ctx.clip(); }
            else if (z === 3 && sh.type === "compare") { ctx.beginPath(); ctx.rect(0, 0, 540 * ease((lt - 0.3) / 0.6), H); ctx.rect(540, 0, 540 * ease((lt - 0.9) / 0.6), H); ctx.clip(); }
            else if (k < 1) { bloomPath(ctx, fx, z === 0 ? fy - 300 : fy, k * 1500 + 4, 7 + z * 3 + sh.i); ctx.clip(); }
            plane(ctx, img, lc); ctx.restore();
            if (k > 0 && k < 1 && z < 3 && sh.reveal !== "none") { ctx.save(); ctx.globalCompositeOperation = "multiply"; ctx.globalAlpha = 0.22 * (1 - k); bloomPath(ctx, fx, z === 0 ? fy - 300 : fy, k * 1500 + 4, 7 + z * 3 + sh.i); ctx.strokeStyle = TXT; ctx.lineWidth = 6; ctx.stroke(); ctx.restore(); }
          }
        }
        for (const p of actors) if (Math.min(p.z, 2) === z) { const sp = sprite(B, sh, p, lt), a = rev(Math.min(2, p.z)); if (a > 0) { ctx.save(); ctx.globalAlpha = a; ctx.setTransform(lc.s, 0, 0, lc.s, -lc.x0 * lc.s, -lc.y0 * lc.s); ctx.drawImage(sp.c, sp.x, sp.y); ctx.restore(); } }
        if (z === 0) drawMist(0.75 * rev(0), 1);
        if (z === 1) drawMist(0.4 * rev(1), -0.6);
      }
      if (B.acc) { const lc = layerCam(cam, c0, 1, w), a = rev(1); ctx.save(); ctx.globalAlpha = a; ctx.globalCompositeOperation = "multiply"; ctx.setTransform(lc.s, 0, 0, lc.s, -lc.x0 * lc.s, -lc.y0 * lc.s); ctx.drawImage(B.acc, 0, 0); ctx.restore(); }
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      (TYPES[sh.type] || TYPES.landscape)(ctx, sh, lt, cam);
    }

    // ---------- subtitles: inscriptions (题跋) — ink serif, no box, a small seal-red square, on a band of mist ----------
    const PH = [];
    C.forEach((c, i) => {
      const plain = String(c.text || "").replace(/[\[\]]/g, ""), arr = [...plain];
      let list = c.cap;
      if (!list) { list = []; let cur = ""; for (const w of plain.split(/\s+/)) { if (!w) continue; if ([...cur].length + [...w].length > (S.caption?.max || 30) && cur) { list.push(cur); cur = w; } else cur = cur ? cur + " " + w : w; } if (cur) list.push(cur); }
      let cursor = 0; const span = Math.max(0.3, c.end - c.start - 0.25);
      list.forEach((item) => {
        const [show, spoken] = Array.isArray(item) ? item : [item, item];
        let idx = plain.indexOf(spoken, [...plain].slice(0, cursor).join("").length); if (idx < 0) idx = plain.indexOf(String(spoken).split(/\s+/)[0]);
        const ci = idx >= 0 ? [...plain.slice(0, idx)].length : cursor;
        PH.push({ th: show, s: Math.max(c.start, c.start + (ci / Math.max(1, arr.length)) * span - 0.05), e: c.end, line: i, hi: c.hi || [] });
        if (idx >= 0) cursor = ci + [...spoken].length;
      });
    });
    PH.sort((a, b) => a.s - b.s); PH.forEach((p, i) => { const n = PH[i + 1]; if (n && (n.line === p.line || n.s - p.e < 0.6)) p.e = n.s; });
    function caption(ctx, T, sh) {
      if (vars.subtitles === false || S.caption?.show === false || sh.subs === false) return;
      const p = PH.find((q) => T >= q.s && T < q.e); if (!p) return;
      const k = clamp((T - p.s) / 0.18, 0, 1), size = S.caption?.size || CAP.size;
      ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0);
      const r = wrapFit(ctx, p.th, (px) => FONT_SERIF(px, 600), CAP.maxW, size, Math.round(size * 0.72), 2) || { size: Math.round(size * 0.72), lines: [p.th] };
      const lh = r.size * 1.42, y0 = CAP.y - ((r.lines.length - 1) * lh) / 2;
      mistPaper(ctx, y0 - lh * 1.1, y0 + (r.lines.length - 1) * lh + lh * 1.1, 0.78);
      ctx.font = FONT_SERIF(r.size, 600); ctx.textBaseline = "middle"; ctx.textAlign = "left";
      r.lines.forEach((l, j) => {
        const y = y0 + j * lh + (1 - k) * 4;
        ctx.globalAlpha = 0.2 + 0.8 * k; ctx.fillStyle = TXT;
        // the stressed word is set in the heavier weight; the line is measured piece by piece so nothing overlaps
        const parts = []; let rest = l;
        while (rest) { let best = -1, bw = ""; for (const w of p.hi) { const q = w ? rest.indexOf(w) : -1; if (q >= 0 && (best < 0 || q < best)) { best = q; bw = w; } } if (best < 0) { parts.push([rest, 600]); break; } if (best > 0) parts.push([rest.slice(0, best), 600]); parts.push([bw, 800]); rest = rest.slice(best + bw.length); }
        const tot = parts.reduce((n, [q, wt]) => { ctx.font = FONT_SERIF(r.size, wt); return n + ctx.measureText(q).width; }, 0);
        let xx = 540 - tot / 2 + 14;
        if (j === 0) { ctx.save(); ctx.globalAlpha = k; ctx.fillStyle = rgba(PAL.seal, 0.9); ctx.fillRect(xx - 34, y - 9, 16, 16); ctx.restore(); }
        for (const [q, wt] of parts) { ctx.font = FONT_SERIF(r.size, wt); ctx.fillText(q, xx, y); xx += ctx.measureText(q).width; }
      });
      ctx.restore();
    }

    // ---------- a frame: shot (or a transition between two shots) + subtitle ----------
    function frame(ctx, T) {
      T = clamp(T, 0, TOTAL - 1e-4);
      let i = SH.findIndex((s) => T >= s.t0 && T < s.t1); if (i < 0) i = T < (SH[0]?.t0 ?? 0) ? 0 : SH.length - 1;
      const sh = SH[i], lt = T - sh.t0, td = TD[sh.trans] || 0;
      if (i > 0 && lt < td) {
        const prev = SH[i - 1], p = lt / td;
        view(ga, prev, prev.dur + lt); view(gb, sh, lt);
        ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.drawImage(BA, 0, 0);
        if (sh.trans === "bloom") {
          const fx = sh.focus[0] * W, fy = Math.min(1300, sh.focus[1] * H), R = ease(p) * 1500 + 6;
          ctx.save(); bloomPath(ctx, fx, fy, R, 5 + i); ctx.clip(); ctx.drawImage(BB, 0, 0); ctx.restore();
          ctx.save(); ctx.globalCompositeOperation = "multiply"; bloomPath(ctx, fx, fy, R, 5 + i); ctx.strokeStyle = rgba([60, 52, 44], 0.45 * (1 - p * 0.7)); ctx.lineWidth = 7 * (1 - p * 0.5); ctx.stroke();
          bloomPath(ctx, fx, fy, R - 14, 5 + i); ctx.strokeStyle = rgba([80, 72, 64], 0.16 * (1 - p)); ctx.lineWidth = 16; ctx.stroke(); ctx.restore();
        } else if (sh.trans === "wipe") {
          const edge = lerp(-120, W + 140, eo(p));
          ctx.save(); wipePath(ctx, edge, 11 + i); ctx.clip(); ctx.drawImage(BB, 0, 0); ctx.restore();
          ctx.save(); ctx.globalCompositeOperation = "multiply"; ctx.globalAlpha = 0.55 * Math.sin(Math.PI * p);
          for (let j = 0; j < 3; j++) { wipePath(ctx, edge - j * 14, 11 + i + j); ctx.strokeStyle = TXT; ctx.lineWidth = 10 - j * 3; ctx.stroke(); }
          ctx.restore();
        } else { // mist: the old painting dissolves into paper-white mist, the new one condenses out of it
          ctx.save(); ctx.globalAlpha = clamp(p * 2, 0, 1) * 0.92; ctx.fillStyle = PAL.paper; ctx.fillRect(0, 0, W, H); ctx.restore();
          ctx.save(); ctx.globalAlpha = clamp((p - 0.45) / 0.55, 0, 1); ctx.drawImage(BB, 0, 0); ctx.restore();
        }
      } else view(ctx, sh, lt);
      caption(ctx, T, sh);
    }
    const clock = { _t: 0, _q: false, get t() { return this._t; }, set t(v) { this._t = v; if (!this._q) { this._q = true; queueMicrotask(() => { this._q = false; frame(out, this._t); }); } } };
    tl.fromTo(clock, { t: 0 }, { t: TOTAL, duration: TOTAL, ease: "none", immediateRender: false }, 0);
    frame(out, 0);
    if (document.fonts && document.fonts.load) Promise.all(['40px "Sriracha"', '500 40px "Noto Serif Thai"', '600 40px "Noto Serif Thai"', '700 40px "Noto Serif Thai"'].map((f) => document.fonts.load(f, "ทดสอบ ABC 123"))).then(() => frame(out, clock._t)).catch(() => {});
    window.IW_DEBUG = { SH, PH, TOTAL, frame: (T) => frame(out, T) };
    return { SH, TOTAL };
  }

  function boot(tl, SCENE, jsError) {
    const total = +document.querySelector("#root").dataset.duration;
    const esc = (x) => String(x).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
    try {
      if (!SCENE || typeof SCENE !== "object") throw Object.assign(new Error("no SCENE"), { problems: ["scenes_js must be exactly one statement: const SCENE = { palette: \"sumi\", shots: { <shotId>: { type: \"landscape\", scape: \"peaks\", title: \"…\" } } };" + (jsError ? " JavaScript error: " + jsError : "")] });
      const caps = window.CAPTIONS || [], shotIds = [...document.querySelectorAll("section[data-shot]")].map((s) => s.dataset.shot);
      const all = window.IWV.validate(SCENE, caps, shotIds), errs = all.filter((p) => p.level === "error");
      all.filter((p) => p.level === "warn").forEach((p) => console.warn(`[ink-wash] ${p.path}: ${p.msg} (${p.fix || ""})`));
      if (errs.length) throw Object.assign(new Error("invalid SCENE"), { problems: errs });
      return build(tl, window.IWV.expand(SCENE, shotIds, caps));
    } catch (e) {
      const list = e.problems || ["engine error: " + (e && e.message ? e.message : e)];
      const shown = list.slice(0, 4).map((p) => (typeof p === "string" ? `<p>${esc(p.slice(0, 520))}</p>` : `<p>${esc(p.path)}: ${esc(p.msg)}<i>fix: ${esc(String(p.fix || "").slice(0, 400))}</i></p>`)).join("");
      const d = document.createElement("div"); d.id = "iwerr";
      d.innerHTML = `<b>SCENE data error (${list.length}) - fix set_scenes</b>${shown}${list.length > 4 ? `<p>… and ${list.length - 4} more</p>` : ""}`;
      (document.querySelector("#chrome") || document.querySelector("#root")).appendChild(d);
      tl.to({}, { duration: total }, 0);
      console.error("ink-wash: " + list.map((p) => (typeof p === "string" ? p : `${p.path}: ${p.msg} (fix: ${p.fix})`)).join("\n"));
      return null;
    }
  }
  K.build = build; K.boot = boot;
})(window.IW = window.IW || {});
// genhaha:a2da8ea518bc
