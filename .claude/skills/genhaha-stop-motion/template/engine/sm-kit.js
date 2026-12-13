// sm-kit.js — stop-motion player: reads the expanded scene (SMV.expand → shots array) and paints one 1080×1920 canvas as a PURE FUNCTION of time.
//   SM.build(tl, SM_SCENE, M)   (after gsap, timing.js, captions.js, motion.js, sm-lib.js, sm-pieces.js)
// The look: video is 30 fps but MOTION is on PPS poses per second (12 = "on twos"): t_q = floor(t × PPS) / PPS drives every piece, the set,
// the camera, the lamp flicker and the grain. Each piece is re-placed by hand every pose: jitter seeded by (pose index, piece id), ±3 px / ±1°
// while it moves, less while it rests ("boil"), and ~8 % of poses get a harder bump. Subtitles use the REAL time and never jitter.
// Shot times come from <section data-shot> (tools/tts.mjs / the platform retime them to the voice). Time specs: 1.2 · "@key" · "@key:word" · "@key.end" · "end-0.4" · "40%" · + "+0.3".
(function (K) {
  const { W, H, PAD, TAU, clamp, lerp, ease, easeOut, easeIn, backOut, backIn, EASES, kf, h01, hash, col, font, textW, jag, path, paper, PIECES, SETS, bakeSet, LIGHTS, CAMS, grains } = K;
  const STATIC_KEYS = new Set(["p", "id", "pts", "rows", "pal", "text", "en", "back", "sub", "backSub", "label", "of", "in", "out", "at", "until", "flipAt", "tip", "tipL", "tipR"]);

  function build(tl, S, M) {
    const stage = document.getElementById("stage");
    const mk = () => { const c = document.createElement("canvas"); c.width = W; c.height = H; return c; };
    const cv = mk(); cv.id = "sm-canvas"; stage.appendChild(cv);
    const out = cv.getContext("2d"), layer = mk(), lx = layer.getContext("2d");
    const vars = (() => { try { return window.__hyperframes?.getVariables?.() || {}; } catch { return {}; } })();
    const CAPS = window.CAPTIONS || [], TT = window.TTS_TIMING || {};
    const SEED = S.seed ?? 1, PPS = clamp(Math.round(S.fps ?? 12), 6, 15), JIT = S.jitter ?? 1, BOIL = S.boil ?? 0.6;

    // ---- shot spans (sections), last shot runs to the end ----
    const secs = {};
    document.querySelectorAll("section[data-shot]").forEach((s) => { const t0 = parseFloat(s.dataset.start); secs[s.dataset.shot] = [t0, t0 + parseFloat(s.dataset.duration)]; });
    let T0 = 0;
    const SHOTS = S.shots.map((sh, i) => { const id = sh.id || `s${i + 1}`, r = secs[id], o = { ...sh, id, i, t0: r ? r[0] : T0, t1: r ? r[1] : T0 + (sh.dur ?? 4) }; T0 = o.t1; return o; });
    SHOTS.forEach((sh, i) => { if (SHOTS[i + 1]) sh.t1 = SHOTS[i + 1].t0; sh.dur = sh.t1 - sh.t0; });
    const TOTAL = parseFloat(document.getElementById("root").dataset.duration) || T0;
    const last = SHOTS[SHOTS.length - 1]; last.t1 = Math.max(last.t1, TOTAL); last.dur = last.t1 - last.t0;

    const TS = (sh, v, def = 0) => {
      if (v == null) return def;
      if (typeof v === "number") return v;
      let s = String(v).trim(), off = 0;
      const m = s.match(/([+-]\d*\.?\d+)$/); if (m && s.length > m[1].length) { off = parseFloat(m[1]); s = s.slice(0, -m[1].length); }
      if (s === "end") return sh.dur + off;
      if (s === "start") return off;
      if (/^\d+(\.\d+)?%$/.test(s)) return (parseFloat(s) / 100) * sh.dur + off;
      if (s[0] === "@") {
        if (!M) return def; s = s.slice(1);
        try { if (s.endsWith(".end")) return M.end(s.slice(0, -4)) - sh.t0 + off; const [key, word] = s.split(":"); return (word ? M.atW(key, word) : M.at(key)) - sh.t0 + off; }
        catch (e) { console.warn(`[stop-motion] shot ${sh.id}: ${e.message}`); return def; }
      }
      const n = parseFloat(s); return isNaN(n) ? def : n + off;
    };
    const isKeys = (v) => Array.isArray(v) && v.length > 0 && v.every((k) => Array.isArray(k) && k.length >= 2 && (typeof k[0] === "number" || typeof k[0] === "string"));
    const AN = (sh, v) => {
      if (isKeys(v)) { const keys = v.map(([a, x, e]) => [TS(sh, a), x, EASES[e]]); return (lt) => kf(lt, keys); }
      if (v && typeof v === "object" && !Array.isArray(v) && "to" in v && ("from" in v || "at" in v)) { const a = TS(sh, v.at, 0), d = v.dur ?? 0.8, e = EASES[v.ease] || ease; return (lt) => (typeof v.to === "number" ? lerp(v.from ?? 0, v.to, e(clamp((lt - a) / d))) : lt >= a ? v.to : v.from); }
      return null;
    };

    // ---- normalise shots ----
    SHOTS.forEach((sh) => {
      sh.setName = SETS[sh.set] ? sh.set : SETS[S.set] ? S.set : "desk";
      sh.L = LIGHTS[sh.light] || LIGHTS[S.light] || LIGHTS[SETS[sh.setName].light] || LIGHTS.warm;
      const c = typeof sh.cam === "object" && sh.cam ? sh.cam : CAMS[sh.cam || "still"] || null;
      const d = { x: 540, y: 960, z: 1 }, f = { ...d, ...((c && c.from) || {}) }, t = { ...d, ...((c && (c.to || c.from)) || {}) };
      const ce = EASES[c && c.ease] || EASES.sine, ca = TS(sh, c && c.at, 0), cd = c && c.dur != null ? c.dur : null;
      sh.camAt = (lt) => { const k = ce(clamp((lt - ca) / (cd ?? Math.max(0.1, sh.dur - ca)))); return { x: lerp(f.x, t.x, k), y: lerp(f.y, t.y, k), z: Math.max(1, lerp(f.z, t.z, k)) }; };
      sh.P = (sh.pieces || []).map((p, i) => {
        const pre = PIECES[p && p.p]; if (!pre) return null;
        const id = p.id != null ? String(p.id) : `${sh.id}.${i}`, seed = (hash(id) ^ Math.imul(SEED, 7919)) % 1000003;
        const o = { ...pre.params, ...p }, an = [];
        if (p.p === "many" && p.cap == null && isKeys(p.n)) o.cap = Math.max(...p.n.map((k) => +k[1] || 0));
        for (const [k, v] of Object.entries(p)) { if (STATIC_KEYS.has(k)) continue; const f2 = AN(sh, v); if (f2) an.push([k, f2]); }
        const inM = p.in || (pre.still ? "none" : "pop"), outM = p.out || "peel";
        return { pre, o, an, id, seed, i, z: +p.z || 0, a0: TS(sh, p.at, 0), a1: p.until != null ? TS(sh, p.until) : null, inM, outM,
          inDur: p.inDur ?? (inM === "draw" ? 0.9 : inM === "drop" ? 0.6 : 0.5), outDur: p.outDur ?? (outM === "peel" ? 0.7 : 0.45),
          flip: p.flipAt != null ? TS(sh, p.flipAt) : null, jit: p.jit ?? (pre.still ? 0.3 : 1), hop: +p.hop || 0, world: !!pre.world };
      }).filter(Boolean).sort((a, b) => a.z - b.z || a.i - b.i);
    });

    // ---- one piece at local (posed) time lt ----
    function base(pc, lt) { const r = { ...pc.o }; for (const [k, f] of pc.an) r[k] = f(lt); return r; }
    function state(pc, lt, I) {
      if (lt < pc.a0 - 1e-6) return null;
      const r = base(pc, lt);
      let x = +r.x || (r.x === 0 ? 0 : 540), y = +r.y || (r.y === 0 ? 0 : 960), rot = +r.rot || 0, s = r.s ?? 1, sx = 1, alpha = r.alpha ?? 1, lift = r.lift ?? 1, side = "front", moving = false;
      if (pc.an.length) { const p0 = base(pc, lt - 1 / PPS); moving = Math.abs((+p0.x || 0) - (+r.x || 0)) + Math.abs((+p0.y || 0) - (+r.y || 0)) + Math.abs((+p0.rot || 0) - rot) + Math.abs(((p0.s ?? 1) - s) * 200) > 0.5; }
      const ki = pc.inDur > 0 ? clamp((lt - pc.a0) / pc.inDur) : 1;
      if (ki < 1) {
        moving = true; const e = easeOut(ki);
        switch (pc.inM) {
          case "pop": s *= Math.max(0.04, backOut(ki)); lift = 1 + (1 - ki) * 1.2; break;
          case "slide-l": x -= (1 - e) * 1400; rot -= (1 - e) * 8; lift = 1.4; break;
          case "slide-r": x += (1 - e) * 1400; rot += (1 - e) * 8; lift = 1.4; break;
          case "slide-u": y -= (1 - e) * 1700; lift = 1.4; break;
          case "slide-d": y += (1 - e) * 1700; lift = 1.4; break;
          case "drop": { const f = ki < 0.65 ? easeIn(ki / 0.65) : 1; y -= (1 - f) * 760; lift = 1 + (1 - f) * 2.4; if (ki >= 0.65) rot += Math.sin(((ki - 0.65) / 0.35) * TAU) * 5 * (1 - ki) / 0.35; break; }
          case "flip": sx = Math.max(0.03, e); lift = 1 + (1 - e); break;
          case "grow": s *= Math.max(0.03, e); break;
          case "draw": r.k = (r.k ?? 1) * e; r.grow = (r.grow ?? 1) * e; break;
          default: break;
        }
      }
      if (pc.a1 != null && lt >= pc.a1) {
        const ko = clamp((lt - pc.a1) / Math.max(0.05, pc.outDur)); if (ko >= 1 || pc.outM === "none") return null; moving = true;
        switch (pc.outM) {
          case "peel": { lift = 1 + ko * 2.6; s *= 1 + 0.08 * Math.min(1, ko * 2); rot += ko * 12; if (ko > 0.3) { const e = easeIn((ko - 0.3) / 0.7); x += e * 1000; y -= e * 800; } break; }
          case "slide-l": x -= easeIn(ko) * 1400; break;
          case "slide-r": x += easeIn(ko) * 1400; break;
          case "slide-u": y -= easeIn(ko) * 1700; break;
          case "slide-d": y += easeIn(ko) * 1700; break;
          case "pop": s *= Math.max(0, 1 - backIn(ko)); if (s <= 0.02) return null; break;
          case "flip": sx = Math.max(0.03, 1 - easeIn(ko)); break;
          default: break;
        }
      }
      if (pc.flip != null && lt >= pc.flip) { const f = clamp((lt - pc.flip) / 0.5); if (f < 1) moving = true; sx *= Math.max(0.03, Math.abs(Math.cos(Math.PI * f))); side = f >= 0.5 ? "back" : "front"; lift = Math.max(lift, 1 + Math.sin(Math.PI * f) * 1.3); }
      if (pc.hop && moving) y -= pc.hop * Math.abs(Math.sin(I * 1.7 + pc.seed));
      return { r, x, y, rot, s, sx, alpha, lift, side, moving };
    }
    const nudge = (I) => (ctx, k, J = 3, R = 1) => { ctx.translate((h01(I, k) - 0.5) * 2 * J, (h01(I, k + 31) - 0.5) * 2 * J); ctx.rotate(((h01(I, k + 57) - 0.5) * 2 * R * Math.PI) / 180); };

    // ---- one pose of one shot → ctx ----
    function renderShot(ctx, sh, lt, I) {
      const L = sh.L, cam = sh.camAt(lt), set = SETS[sh.setName];
      ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.globalCompositeOperation = "source-over"; ctx.fillStyle = "#1a120c"; ctx.fillRect(0, 0, W, H);
      const camT = (dx = 0, dy = 0) => ctx.setTransform(cam.z, 0, 0, cam.z, 540 - cam.z * cam.x + dx, 960 - cam.z * cam.y + dy);
      // the set, nudged a hair per pose (tripod gets bumped)
      camT(); ctx.save(); ctx.translate(540, 960); ctx.rotate(((h01(I, 5) - 0.5) * 0.12 * Math.PI) / 180); ctx.translate(-540, -960);
      ctx.drawImage(bakeSet(sh.setName, SEED), -PAD + (h01(I, 1) - 0.5) * 2.4, -PAD + (h01(I, 2) - 0.5) * 2.4); ctx.restore();
      const E0 = { I, lt, ink: set.ink || null, nudge: nudge(I) };
      for (const pc of sh.P) {
        const st = state(pc, lt, I); if (!st || st.alpha <= 0.01 || st.s <= 0.01) continue;
        camT(); ctx.globalAlpha = clamp(st.alpha);
        const bump = h01(I, pc.seed * 7 + 3) > 0.92 ? 2.2 : 1, J = (st.moving ? 3 : 3 * BOIL) * JIT * pc.jit * bump, R = (st.moving ? 1 : BOIL) * JIT * pc.jit * bump;
        if (pc.world) ctx.translate(st.x + (h01(I, pc.seed) - 0.5) * J * 0.4, st.y + (h01(I, pc.seed + 31) - 0.5) * J * 0.4);
        else { ctx.translate(st.x + (h01(I, pc.seed) - 0.5) * 2 * J, st.y + (h01(I, pc.seed + 31) - 0.5) * 2 * J); ctx.rotate(((st.rot + (h01(I, pc.seed + 57) - 0.5) * 2 * R) * Math.PI) / 180); ctx.scale(st.s * st.sx, st.s); }
        try { pc.pre.draw(ctx, { ...st.r, x: st.x, y: st.y }, { ...E0, seed: pc.seed, lift: st.lift, side: st.side }); } catch (e) { if (!pc.warned) { pc.warned = true; console.warn(`[stop-motion] ${sh.id} piece ${pc.id}: ${e.message}`); } }
        ctx.globalAlpha = 1; ctx.shadowColor = "transparent"; ctx.setLineDash([]);
      }
      // lamp: warm glow that flickers per pose + exposure wobble + tint + vignette + paper grain that boils per pose
      ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1;
      const fl = (h01(I, 300) - 0.5) * L.flicker, [gx, gy, gr, gc, ga] = L.glow;
      ctx.save(); ctx.globalCompositeOperation = "screen"; const lg = ctx.createRadialGradient(gx, gy, 60, gx, gy, gr); lg.addColorStop(0, `rgba(${gc},${clamp(ga + fl)})`); lg.addColorStop(1, `rgba(${gc},0)`); ctx.fillStyle = lg; ctx.fillRect(0, 0, W, H); ctx.restore();
      ctx.fillStyle = fl > 0 ? `rgba(255,240,220,${fl * 0.55})` : `rgba(20,10,0,${-fl * 0.85})`; ctx.fillRect(0, 0, W, H);
      if (L.tint) { ctx.fillStyle = L.tint; ctx.fillRect(0, 0, W, H); }
      const vg = ctx.createRadialGradient(540, 860, 620, 540, 960, 1300); vg.addColorStop(0, "rgba(0,0,0,0)"); vg.addColorStop(1, `rgba(25,12,0,${L.vig})`); ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);
      ctx.save(); ctx.globalCompositeOperation = "overlay"; ctx.globalAlpha = L.grain; ctx.fillStyle = ctx.createPattern(grains()[I % 4], "repeat"); ctx.translate((I * 37) % 256, (I * 91) % 256); ctx.fillRect(-256, -256, W + 512, H + 512); ctx.restore();
    }

    // ---- transitions (posed too): cut · sheet (a big paper sheet pushed across) · black (lamp off for a beat) ----
    const TD = { sheet: 0.7, black: 0.34 };
    const SHEET = jag([[-760, -1080], [760, -1100], [780, 1090], [-750, 1080]], 4242, 5, 40);
    function transition(ctx, si, tq) {
      const sh = SHOTS[si], lt = tq - sh.t0, nx = SHOTS[si + 1], pv = SHOTS[si - 1];
      const tr = nx && TD[sh.out] && lt > sh.dur - TD[sh.out] / 2 ? [sh.out, (lt - (sh.dur - TD[sh.out] / 2)) / TD[sh.out]] : pv && TD[pv.out] && lt < TD[pv.out] / 2 ? [pv.out, 0.5 + lt / TD[pv.out]] : null;
      if (!tr) return; const [kind, p] = tr;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      if (kind === "black") { ctx.fillStyle = `rgba(8,5,2,${clamp(1 - Math.abs(p - 0.5) * 2.2)})`; ctx.fillRect(0, 0, W, H); return; }
      const x = lerp(1960, -880, clamp(p)); ctx.save(); ctx.translate(x, 960); ctx.rotate(-0.03); paper(ctx, SHEET, "#e9dcc0", { lift: 2.2, tex: 0.3, edge: 5 }); ctx.restore();
    }

    // ---- subtitles: phrases (cap / split at spaces) timed by aligned chars; drawn at REAL time, never jittered ----
    const PH = [];
    CAPS.forEach((c, i) => {
      const plain = String(c.text || "").replace(/[\[\]]/g, ""), arr = [...plain], chars = (TT.chars || [])[i];
      const timeAt = (idx) => (chars && chars.length === arr.length ? chars[Math.min(idx, arr.length - 1)] : c.start + (idx / Math.max(1, arr.length)) * Math.max(0.3, c.end - c.start - 0.25));
      let list = c.cap;
      if (!list) { list = []; let cur = ""; for (const w of plain.split(/\s+/)) { if (!w) continue; if ([...cur].length + [...w].length > (S.caption?.max || 22) && cur) { list.push(cur); cur = w; } else cur = cur ? cur + " " + w : w; } if (cur) list.push(cur); }
      const ens = Array.isArray(c.en) ? c.en : null; let cursor = 0;
      [].concat(list).forEach((item, j) => {
        const [show, spoken] = Array.isArray(item) ? item : [item, item];
        const from = [...plain].slice(0, cursor).join("").length; let idx = plain.indexOf(spoken, from); if (idx < 0) idx = plain.indexOf(String(spoken).split(/\s+/)[0], from);
        const ci = idx >= 0 ? [...plain.slice(0, idx)].length : cursor;
        PH.push({ th: String(show), en: ens ? ens[j] ?? "" : j === 0 ? c.en || "" : "", s: Math.max(c.start, timeAt(ci) - 0.05), e: c.end, line: i, hi: c.hi || [], alert: c.alert, k: PH.length });
        if (idx >= 0) cursor = ci + [...String(spoken)].length;
      });
    });
    PH.sort((a, b) => a.s - b.s);
    PH.forEach((p, i) => { const n = PH[i + 1]; if (n && (n.line === p.line || n.s - p.e < 0.6)) p.e = n.s; const sh = SHOTS.find((x) => x.id === CAPS[p.line].shot); if (sh && n && n.line !== p.line) p.e = Math.min(p.e, Math.max(p.s + 0.3, sh.t1)); });
    // single-string en: show it with every phrase of its line
    PH.forEach((p) => { const c = CAPS[p.line]; if (c && typeof c.en === "string" && !p.en) p.en = c.en; });
    const CAP = { y: 1390, size: 58, en: true, style: "tag", font: "sans", ...(S.caption || {}) };
    const splitHi = (str, hi) => { const parts = []; let rest = str; while (rest) { let b = -1, bw = ""; for (const w of hi) { if (!w) continue; const k = rest.indexOf(w); if (k >= 0 && (b < 0 || k < b)) { b = k; bw = w; } } if (b < 0) { parts.push([rest, false]); break; } if (b > 0) parts.push([rest.slice(0, b), false]); parts.push([bw, true]); rest = rest.slice(b + bw.length); } return parts; };
    const SUBJ = {};
    function drawSubs(ctx, T) {
      if (window.__SMO_NOSUBS) return;   // skill hook: `cover` hides the subtitles for the thumbnail frame
      if (vars.subtitles === false || CAP.style === "none") return;
      const p = PH.find((q) => T >= q.s && T < q.e); if (!p) return;
      const cs = SHOTS.find((x) => T >= x.t0 && T < x.t1); if (cs && cs.subs === false) return;
      const k = clamp((T - p.s) / 0.15), F = CAP.font === "hand" ? "hand" : "sans";
      ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 0.35 + 0.65 * k;
      let size = CAP.size; const tw0 = textW(ctx, p.th, size, 700, F); if (tw0 > 900) size *= 900 / tw0;
      const tw = textW(ctx, p.th, size, 700, F), y = CAP.y + (1 - easeOut(k)) * 8, alertOn = p.alert === true || (typeof p.alert === "string" && p.th.includes(p.alert));
      const parts = splitHi(p.th, p.hi);
      if (CAP.style === "crisp") {
        let x = 540 - tw / 2; font(ctx, size, 700, F); ctx.textAlign = "left"; ctx.textBaseline = "middle"; ctx.lineJoin = "round";
        for (const [s, h] of parts) { ctx.lineWidth = 12; ctx.strokeStyle = alertOn ? "rgba(150,20,20,.95)" : "rgba(30,16,6,.85)"; ctx.strokeText(s, x, y); ctx.fillStyle = h ? "#f3c35a" : "#fffaf0"; ctx.fillText(s, x, y); x += ctx.measureText(s).width; }
        if (CAP.en && p.en) { let es = 32; const ew0 = textW(ctx, p.en, es, 600, "sans"); if (ew0 > 820) es *= 820 / ew0; const ew = textW(ctx, p.en, es, 600, "sans"); ctx.fillStyle = "rgba(30,16,6,.62)"; ctx.beginPath(); ctx.roundRect(540 - ew / 2 - 18, y + 46, ew + 36, es * 1.5, 10); ctx.fill(); ctx.textAlign = "center"; ctx.fillStyle = "#f4ede0"; ctx.fillText(p.en, 540, y + 46 + es * 0.78); }
      } else {
        const w = tw + 64, h = size * 1.5, key = `${p.k}|${Math.round(w)}`, tilt = ((h01(p.k, 99) - 0.5) * 1.2 * Math.PI) / 180;
        const pts = (SUBJ[key] ||= jag([[-w / 2, -h / 2], [w / 2, -h / 2 - 2], [w / 2 + 2, h / 2], [-w / 2 - 2, h / 2 + 2]], 5000 + p.k * 7, 2, 26));
        ctx.save(); ctx.translate(540, y); ctx.rotate(tilt);
        paper(ctx, pts, alertOn ? "#e0574a" : "#fbf3df", { lift: 0.8, tex: 0.14 });
        let x = -tw / 2; font(ctx, size, 700, F); ctx.textAlign = "left"; ctx.textBaseline = "middle";
        for (const [s, hl] of parts) { const sw = ctx.measureText(s).width; if (hl && !alertOn) { ctx.fillStyle = "rgba(247,206,70,.9)"; ctx.beginPath(); ctx.moveTo(x - 6, -size * 0.36); ctx.lineTo(x + sw + 6, -size * 0.42); ctx.lineTo(x + sw + 8, size * 0.4); ctx.lineTo(x - 4, size * 0.44); ctx.closePath(); ctx.fill(); } ctx.fillStyle = alertOn ? "#fff8ee" : "#2a1f18"; ctx.fillText(s, x, size * 0.03); x += sw; }
        ctx.restore();
        if (CAP.en && p.en) {
          let es = 30; const ew0 = textW(ctx, p.en, es, 600, "sans"); if (ew0 > 900) es *= 900 / ew0; const ew = textW(ctx, p.en, es, 600, "sans"), eh = es * 1.5, ey = y + h / 2 + 8 + eh / 2, ekey = `e${p.k}|${Math.round(ew)}`;
          const ep = (SUBJ[ekey] ||= jag([[-ew / 2 - 22, -eh / 2], [ew / 2 + 22, -eh / 2], [ew / 2 + 22, eh / 2], [-ew / 2 - 22, eh / 2]], 7000 + p.k * 7, 1.6, 24));
          ctx.save(); ctx.translate(540, ey); ctx.rotate(-tilt * 0.6); paper(ctx, ep, "#2f2a26", { lift: 0.6, tex: 0.1, edge: 2.5 }); font(ctx, es, 600, "sans"); ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillStyle = "#f4ede0"; ctx.fillText(p.en, 0, 1); ctx.restore();
        }
      }
      ctx.restore();
    }

    // ---- draw(T): the posed picture is cached per (pose, shot) → 30 fps frames on the same pose only redraw the subtitles ----
    let lastKey = null;
    function draw(T) {
      const I = Math.floor(T * PPS + 1e-6), tq = I / PPS;
      let si = SHOTS.findIndex((s) => T >= s.t0 && T < s.t1); if (si < 0) si = T < SHOTS[0].t0 ? 0 : SHOTS.length - 1;
      const key = `${I}|${si}`;
      if (key !== lastKey) { const sh = SHOTS[si]; renderShot(lx, sh, Math.max(0, tq - sh.t0), I); transition(lx, si, tq); lastKey = key; }
      out.setTransform(1, 0, 0, 1, 0, 0); out.globalAlpha = 1; out.drawImage(layer, 0, 0);
      drawSubs(out, T);
    }

    const probe = document.createElement("div"); probe.style.cssText = "position:absolute;left:-9999px;top:0;opacity:0"; probe.innerHTML = '<span style="font-family:\'IBM Plex Sans Thai\';font-weight:700">ทดสอบ 0123</span><span style="font-family:\'Mali\';font-weight:600">ทดสอบ 0123</span>'; stage.appendChild(probe);
    // HyperFrames seeks the timeline ~1,300 times per snapshot: redraw ONCE per batch of seeks (a microtask after the synchronous seek loop, before capture)
    const clock = { _t: 0, _q: false, get t() { return this._t; }, set t(v) { this._t = v; if (!this._q) { this._q = true; queueMicrotask(() => { this._q = false; draw(this._t); }); } } };
    tl.fromTo(clock, { t: 0 }, { t: TOTAL, duration: TOTAL, ease: "none", immediateRender: false }, 0);
    draw(0);
    if (document.fonts && document.fonts.load) Promise.all(["600 40px 'IBM Plex Sans Thai'", "700 40px 'IBM Plex Sans Thai'", "600 40px 'Mali'", "500 40px 'Mali'"].map((f) => document.fonts.load(f, "ทดสอบ"))).then(() => { lastKey = null; draw(clock._t); }).catch(() => {});
    window.SM_DEBUG = { SHOTS, PH, draw, PPS };
    return { SHOTS, PH, TOTAL };
  }
  window.SM = { build };
})(window.SMK = window.SMK || {});
// genhaha:46f49f85f614
