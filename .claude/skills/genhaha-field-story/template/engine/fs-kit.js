// fs-kit.js — field-story player: reads window.FS_SCENE (scene.js, DATA ONLY) and paints one 1080×1920 canvas as a PURE FUNCTION of time.
//   FS.build(tl, window.FS_SCENE, M)   (after gsap, timing.js, captions.js, motion.js, fs-lib/world/chars/props/ui.js)
// One GSAP tween drives a clock whose setter calls draw(t) → HyperFrames renders repeat exactly.
// Shot times come from <section data-shot> (tools/tts.mjs retimes them to the voice); a shot's `dur` is the silent fallback.
// Time specs inside a shot: 1.2 (s from shot start) · "@key" · "@key:word" · "@key.end" · "end" / "end-0.4" · "50%" · any + "+0.3".
(function (K) {
  const { W, H, TAU, PAD, clamp, lerp, ease, easeOut, easeIn, backOut, sine, EASES, kf, rng, hash, mix, rgba, rrect, text, textW, font, glow, THEMES, ENVS, sky, bakeEnv, drawPerson, drawDog, poseAngles, PROPS, UI, UIC, hudClock, hudList } = K;

  const CAMS = {
    still: { from: {}, to: {} },
    drift: { from: { z: 1.0 }, to: { z: 1.035 } },
    push: { from: { z: 1.0 }, to: { z: 1.1 } },
    "push-slow": { from: { z: 1.0 }, to: { z: 1.05 } },
    pull: { from: { z: 1.12 }, to: { z: 1.0 } },
    "pan-l": { from: { x: 700 }, to: { x: 380 } },
    "pan-r": { from: { x: 380 }, to: { x: 700 } },
    "tilt-up": { from: { y: 1120 }, to: { y: 860 } },
    "tilt-down": { from: { y: 820 }, to: { y: 1080 } },
  };

  function build(tl, S, M) {
    const stage = document.getElementById("stage");
    const mk = () => { const c = document.createElement("canvas"); c.width = W; c.height = H; return c; };
    const cv = mk(); cv.id = "fs-canvas"; stage.appendChild(cv);
    const out = cv.getContext("2d"), bufA = mk(), bufB = mk(), tmp = mk();
    const vars = (() => { try { return window.__hyperframes?.getVariables?.() || {}; } catch { return {}; } })();
    const CAPS = window.CAPTIONS || [], TT = window.TTS_TIMING || {};
    const SEED = S.seed ?? 1;

    // ---- shot spans ----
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
        catch (e) { console.warn(`[field-story] shot ${sh.id}: ${e.message}`); return def; }
      }
      const n = parseFloat(s); return isNaN(n) ? def : n + off;
    };
    // animatable: 3 · [[at, v, ease?], …] · {from, to, at, dur, ease}
    const AN = (sh, v, def) => {
      if (v == null) return () => def;
      if (typeof v === "number" || typeof v === "string" || typeof v === "boolean") return () => v;
      if (Array.isArray(v) && Array.isArray(v[0])) { const keys = v.map(([a, x, e]) => [TS(sh, a), x, EASES[e]]); return (lt) => kf(lt, keys); }
      if (Array.isArray(v)) return () => v;
      if (typeof v === "object" && "to" in v) { const a = TS(sh, v.at, 0), d = v.dur ?? 0.8, e = EASES[v.ease] || ease, f = v.from ?? def; return (lt) => (typeof v.to === "number" ? lerp(f, v.to, e(clamp((lt - a) / d))) : (lt >= a ? v.to : f)); }
      return () => def;
    };

    // ---- normalise shots ----
    SHOTS.forEach((sh) => {
      sh.th = THEMES[sh.light || S.light || "dawn"] || THEMES.dawn;
      sh.envName = sh.env || S.env || "soi"; sh.E = ENVS[sh.envName] || ENVS.soi;
      const c = typeof sh.cam === "object" && sh.cam ? sh.cam : CAMS[sh.cam || "drift"] || CAMS.drift;
      const d = { x: 540, y: 960, z: 1, ...(sh.focus ? { x: sh.focus[0], y: sh.focus[1] } : {}) }, f = { ...d, ...(c.from || {}) }, t = { ...d, ...(c.to || c.from || {}) };
      const ce = EASES[c.ease] || sine, ca = TS(sh, c.at, 0), cd = c.dur != null ? c.dur : null;
      sh.camAt = (lt) => { const k = ce(clamp((lt - ca) / (cd ?? Math.max(0.1, sh.dur - ca)))); return { x: lerp(f.x, t.x, k), y: lerp(f.y, t.y, k), z: lerp(f.z, t.z, k) }; };
      sh.follow = c.follow;
      sh.A = (sh.actors || []).map((a, i) => ({ ...a, i, X: AN(sh, a.x, 540), Y: AN(sh, a.y, sh.E.floor), Sc: AN(sh, a.s, a.kind === "dog" ? 0.9 : 1), Al: AN(sh, a.alpha, 1),
        P: (a.poses || [[0, a.pose || a.state || (a.kind === "dog" ? "idle" : "stand")]]).map(([at, p]) => [TS(sh, at), p]) }));
      // facing: number (1 right, −1 left, 0 at camera, 0.5 three-quarter) · keyframes [[at, v]] / {to, at} · "auto"/omitted = where it walks,
      // and every change of direction turns through the front view over TURN s instead of flipping in one frame
      sh.A.forEach((a) => {
        if (typeof a.face === "number") { a.F = () => a.face; return; }
        if (a.face != null && a.face !== "auto") { const f = AN(sh, a.face, 1); a.F = (lt) => f(lt); return; }
        const raw = (t) => { const d = a.X(t + 0.05) - a.X(t); if (Math.abs(d) > 0.2) return d < 0 ? -1 : 1; for (let b = t; b > t - 4; b -= 0.1) { const e = a.X(b + 0.05) - a.X(b); if (Math.abs(e) > 0.2) return e < 0 ? -1 : 1; } return a.face0 ?? 1; };
        const TURN = 0.35, N = 8;
        a.F = (lt) => { let m = 0; for (let q = 0; q < N; q++) m += raw(lt - (q / (N - 1)) * TURN); m /= N; return Math.abs(m) >= 0.999 ? Math.sign(m) : Math.sin((m * Math.PI) / 2); };
      });
      sh.Pr = (sh.props || []).map((p) => { const o = { ...p }; const an = {}; for (const [k, v] of Object.entries(p)) if (k !== "p" && (typeof v === "object" && v !== null && !Array.isArray(v) || (Array.isArray(v) && Array.isArray(v[0])))) an[k] = AN(sh, v, 0); return { o, an }; });
      sh.U = (sh.ui || []).map((u) => { const o = { ...u, a0: TS(sh, u.at, 0.15), a1: u.until != null ? TS(sh, u.until) : null }; for (const k of Object.keys(u)) if (/At$/.test(k)) o[k] = TS(sh, u[k]); return o; });
      sh.dimF = AN(sh, sh.dim, 0); sh.blurF = AN(sh, sh.blur, 0);
    });

    // ---- HUD state per shot (persists until changed) ----
    const HUD = S.hud || {}; let st = { clock: null, clockPrev: null, list: false, tick: 0, tickAt: null, focus: -1, show: true };
    SHOTS.forEach((sh) => {
      const h = sh.hud; const n = { ...st, clockPrev: st.clock, tickPrev: st.tick, tickAt: null, ticks: null };
      if (h === false) n.show = false; else if (h) {
        n.show = h.show ?? (sh.envName !== "dark");
        if (h.clock !== undefined) n.clock = h.clock; if (h.list !== undefined) n.list = h.list; // tick: n (+ tickAt) or several in one shot: [[n, at], [n, at]]
        if (h.tick !== undefined) { n.ticks = (Array.isArray(h.tick) ? h.tick : [[h.tick, h.tickAt ?? 0.4]]).map(([v, at]) => [v, TS(sh, at)]).sort((a, b) => a[1] - b[1]); n.tick = n.ticks[n.ticks.length - 1][0]; } else n.ticks = null;
        n.focus = h.focus ?? (n.ticks ? n.tick - 1 : -1);
      } else n.show = sh.envName !== "dark" && sh.envName !== "closeup" ? st.show : false;
      sh.hs = n; st = { ...n, show: h === false ? st.show : n.show };
    });

    // ---- one shot → ctx ----
    const baked = {};
    function layersOf(sh) { return (baked[sh.id] ||= bakeEnv(sh.envName, sh.th, { ...(sh.envOpt || {}), fg: sh.fg }, SEED * 101 + hash(sh.id) % 997)); }
    function camTx(ctx, c, p) { const zp = 1 + (c.z - 1) * p; ctx.setTransform(zp, 0, 0, zp, 540 - zp * (540 + (c.x - 540) * p), 960 - zp * (960 + (c.y - 960) * p)); }
    function renderShot(ctx, sh, lt) {
      const th = sh.th, L = layersOf(sh);
      let c = sh.camAt(lt);
      if (sh.follow != null && sh.A[sh.follow]) c = { ...c, x: c.x + (sh.A[sh.follow].X(lt) - 540) * (sh.followK ?? 0.85) };
      const hh = S.handheld ?? 2.2; c.x += Math.sin(lt * 0.9 + sh.i) * hh + Math.sin(lt * 2.3) * hh * 0.3; c.y += Math.sin(lt * 0.7 + 2 + sh.i) * hh * 0.8;
      ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillStyle = "#000"; ctx.fillRect(0, 0, W, H);
      if (sh.E.sky !== false) { camTx(ctx, c, 0.04); sky(ctx, th, { horizon: sh.E.horizon, seed: SEED + sh.i, ...(sh.skyOpt || {}) }); }
      for (const l of L) if (!l.fg) { camTx(ctx, c, l.p); ctx.drawImage(l.cv, -PAD, 0); }
      camTx(ctx, c, 1);
      const drawProps = (front) => sh.Pr.forEach(({ o, an }) => { if (!!o.front !== front || !PROPS[o.p]) return; const r = { ...o, s: o.s ?? 1, x: o.x ?? 540, y: o.y ?? sh.E.floor }; for (const [k, f] of Object.entries(an)) r[k] = f(lt); if (r.at != null && lt < TS(sh, o.at)) return; ctx.save(); ctx.globalAlpha = r.alpha ?? 1; PROPS[o.p](ctx, r, th, lt); ctx.restore(); });
      drawProps(false);
      const anchors = {};
      [...sh.A].sort((a, b) => a.Y(lt) - b.Y(lt)).forEach((a) => {
        let pi = 0; for (let k = 0; k < a.P.length; k++) if (lt >= a.P[k][0]) pi = k;
        const pose = a.P[pi][1], prev = pi > 0 ? a.P[pi - 1][1] : null, bk = pi > 0 ? clamp((lt - a.P[pi][0]) / 0.28) : 1;
        const x = a.X(lt), face = a.F(lt);
        ctx.save(); ctx.globalAlpha = a.Al(lt);
        if (a.kind === "dog") anchors[a.id || a.i] = drawDog(ctx, x, a.Y(lt), a.Sc(lt), a.look || "stray", pose, lt + a.i * 0.37, face, a);
        else anchors[a.id || a.i] = drawPerson(ctx, x, a.Y(lt), a.Sc(lt), a.look || "runner", poseAngles(pose, lt + a.i * 0.29, a.speed || 1, prev, bk), lt, face, a);
        ctx.restore();
      });
      drawProps(true);
      for (const l of L) if (l.fg) { camTx(ctx, c, l.p); ctx.drawImage(l.cv, -PAD, 0); }
      // world-anchored ui
      sh.U.forEach((u) => { if (u.anchor !== "world" && !(u.ui === "pill" && u.anchor !== "screen")) return; drawUI(ctx, sh, u, lt, c); });
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      // light: warm leak from the sun side + vignette
      if (th.light && th.light[1] > 0) { ctx.save(); ctx.globalCompositeOperation = "screen"; const sx = th.sun ? th.sun[0] * W : 900; glow(ctx, sx, 260, 1300, th.light[0], th.light[1]); ctx.restore(); }
      if (sh.envName !== "dark") { const fy = S.floorFade ?? 0.5; const bg = ctx.createLinearGradient(0, 1180, 0, H); bg.addColorStop(0, "rgba(14,10,20,0)"); bg.addColorStop(0.45, `rgba(14,10,20,${fy * 0.55})`); bg.addColorStop(1, `rgba(14,10,20,${fy})`); ctx.fillStyle = bg; ctx.fillRect(0, 1180, W, H - 1180); }
      const vg = ctx.createRadialGradient(540, 900, 520, 540, 960, 1300); vg.addColorStop(0, "rgba(0,0,0,0)"); vg.addColorStop(1, `rgba(12,8,18,${th.vig})`); ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);
      const bl = sh.blurF(lt); if (bl > 0.3) { const t2 = tmp.getContext("2d"); t2.setTransform(1, 0, 0, 1, 0, 0); t2.filter = `blur(${bl}px)`; t2.drawImage(ctx.canvas, 0, 0); t2.filter = "none"; ctx.drawImage(tmp, 0, 0); }
      const dm = sh.dimF(lt); if (dm > 0) { ctx.fillStyle = `rgba(14,12,18,${dm})`; ctx.fillRect(0, 0, W, H); }
      if (sh.look === "sepia") { const t2 = tmp.getContext("2d"); t2.setTransform(1, 0, 0, 1, 0, 0); t2.filter = "sepia(0.85) saturate(0.75) contrast(0.92) brightness(0.92)"; t2.drawImage(ctx.canvas, 0, 0); t2.filter = "none"; ctx.drawImage(tmp, 0, 0); const g = ctx.createRadialGradient(540, 900, 300, 540, 960, 1150); g.addColorStop(0, "rgba(0,0,0,0)"); g.addColorStop(1, "rgba(25,15,5,0.55)"); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); }
      // screen ui
      sh.U.forEach((u) => { if (u.anchor === "world" || (u.ui === "pill" && u.anchor !== "screen")) return; drawUI(ctx, sh, u, lt, null); });
      drawHUD(ctx, sh, lt);
    }
    function drawUI(ctx, sh, u, lt, cam) {
      if (!UI[u.ui] || lt < u.a0) return;
      const ain = easeOut(clamp((lt - u.a0) / 0.35)), aout = u.a1 != null ? 1 - clamp((lt - u.a1) / 0.25) : 1, a = Math.min(ain, aout);
      if (a <= 0) return;
      ctx.save(); if (cam) camTx(ctx, cam, 1); else ctx.setTransform(1, 0, 0, 1, 0, 0);
      UI[u.ui](ctx, { ...(u.ui === "outro" ? S.outro || {} : {}), ...u, lt0: u.a0 }, a, lt, sh.th); ctx.restore();
    }
    function drawHUD(ctx, sh, lt) {
      const h = sh.hs; if (!h || !h.show) return;
      const prevShown = SHOTS[sh.i - 1]?.hs?.show;
      ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0);
      if (HUD.clock && h.clock) { const a = prevShown && h.clockPrev ? 1 : easeOut(clamp(lt / 0.4)); hudClock(ctx, HUD.clock, a, h.clock, h.clockPrev, 1); }
      if (HUD.list && h.list) { const a = prevShown && SHOTS[sh.i - 1]?.hs?.list ? 1 : easeOut(clamp(lt / 0.45)); let ticked = h.ticks ? h.tickPrev : h.tick, tk = 1, focus = h.focus; if (h.ticks) for (const [v, at] of h.ticks) if (lt >= at) { ticked = v; tk = clamp((lt - at) / 0.35); focus = v - 1; } else break; hudList(ctx, { ...HUD.list, y: HUD.list.y ?? (HUD.clock && h.clock ? 400 : 260) }, a, ticked, tk, focus); }
      ctx.restore();
    }

    // ---- captions: Thai phrase + English line under it (phrase-level, like the reference) ----
    const segr = typeof Intl !== "undefined" && Intl.Segmenter ? new Intl.Segmenter("th", { granularity: "word" }) : null;
    const PH = [];
    CAPS.forEach((c, i) => {
      const plain = String(c.text || "").replace(/[\[\]]/g, ""), arr = [...plain], chars = (TT.chars || [])[i];
      const timeAt = (idx) => (chars && chars.length === arr.length ? chars[Math.min(idx, arr.length - 1)] : c.start + (idx / Math.max(1, arr.length)) * Math.max(0.3, c.end - c.start - 0.25));
      let list = c.cap;
      if (!list) { list = []; let cur = ""; for (const w of plain.split(/\s+/)) { if (!w) continue; if ([...cur].length + [...w].length > (S.caption?.max || 24) && cur) { list.push(cur); cur = w; } else cur = cur ? cur + " " + w : w; } if (cur) list.push(cur); }
      const ens = Array.isArray(c.en) ? c.en : null;
      let cursor = 0;
      list.forEach((item, j) => {
        const [show, spoken] = Array.isArray(item) ? item : [item, item];
        const from = [...plain].slice(0, cursor).join("").length; let idx = plain.indexOf(spoken, from); if (idx < 0) idx = plain.indexOf(spoken.split(/\s+/)[0], from);
        const ci = idx >= 0 ? [...plain.slice(0, idx)].length : cursor;
        PH.push({ th: show, en: ens ? ens[j] ?? "" : (j === 0 || !c.en ? c.en || "" : c.en), s: Math.max(c.start, timeAt(ci) - 0.05), e: c.end, line: i, hi: c.hi || [], alert: c.alert, enAll: !ens });
        if (idx >= 0) cursor = ci + [...spoken].length;
      });
    });
    PH.sort((a, b) => a.s - b.s); PH.forEach((p, i) => { const n = PH[i + 1]; if (n && (n.line === p.line || n.s - p.e < 0.6)) p.e = n.s; const sh = SHOTS.find((x) => x.id === CAPS[p.line].shot); if (sh && n && n.line !== p.line) p.e = Math.min(p.e, Math.max(p.s + 0.3, sh.t1)); });
    const CAP = { y: 1250, size: 66, en: true, ...(S.caption || {}) };
    function drawRich(ctx, str, cx, y, size, hi, alertBox) {
      const parts = []; let rest = str;
      while (rest) { let best = -1, bw = ""; for (const w of hi) { const k = rest.indexOf(w); if (k >= 0 && (best < 0 || k < best)) { best = k; bw = w; } } if (best < 0) { parts.push([rest, false]); break; } if (best > 0) parts.push([rest.slice(0, best), false]); parts.push([bw, true]); rest = rest.slice(best + bw.length); }
      const tw = parts.reduce((s, [p]) => s + textW(ctx, p, size, 700), 0);
      if (alertBox) { ctx.save(); ctx.shadowColor = "rgba(0,0,0,.35)"; ctx.shadowBlur = 16; rrect(ctx, cx - tw / 2 - 26, y - size * 0.78, tw + 52, size * 1.5, 16); ctx.fillStyle = UIC.red; ctx.fill(); ctx.restore(); }
      let x = cx - tw / 2;
      for (const [p, h] of parts) { font(ctx, size, 700); ctx.textAlign = "left"; ctx.textBaseline = "middle"; if (!alertBox) { ctx.shadowColor = "rgba(0,0,0,.65)"; ctx.shadowBlur = 14; ctx.shadowOffsetY = 3; } ctx.fillStyle = h && !alertBox ? UIC.gold : "#ffffff"; ctx.fillText(p, x, y); ctx.shadowColor = "transparent"; x += textW(ctx, p, size, 700); }
    }
    function drawCaption(ctx, t) {
      if (vars.subtitles === false || window.__FS_NOSUBS || CAP.style === "none") return;
      const p = PH.find((q) => t >= q.s && t < q.e); if (!p) return;
      const cs = SHOTS.find((x) => t >= x.t0 && t < x.t1); if (cs && cs.subs === false) return;
      const k = clamp((t - p.s) / 0.12);
      ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 0.4 + 0.6 * k;
      let size = CAP.size; const w = textW(ctx, p.th, size, 700); if (w > 960) size *= 960 / w;
      const alertOn = p.alert === true || (typeof p.alert === "string" && p.th.includes(p.alert));
      drawRich(ctx, p.th, 540, CAP.y + (1 - k) * 6, size, p.hi, alertOn);
      if (CAP.en && p.en) { let es = 34; const ew = textW(ctx, p.en, es, 500); if (ew > 900) es *= 900 / ew; const bw = Math.min(940, ew) + 36; rrect(ctx, 540 - bw / 2, CAP.y + 52, bw, es * 1.55, 10); ctx.fillStyle = "rgba(20,18,26,0.55)"; ctx.fill(); text(ctx, p.en, 540, CAP.y + 52 + es * 0.8, es, "#f4f1ea", 500); }
      ctx.restore();
    }

    // ---- grain ----
    const grains = [];
    for (let g = 0; g < 4; g++) { const c = document.createElement("canvas"); c.width = c.height = 256; const gc = c.getContext("2d"), id = gc.createImageData(256, 256), R = rng(g + 11); for (let i = 0; i < id.data.length; i += 4) { const v = 128 + (R() - 0.5) * 120; id.data[i] = id.data[i + 1] = id.data[i + 2] = v; id.data[i + 3] = 255; } gc.putImageData(id, 0, 0); grains.push(c); }
    function grain(f, th) { if (!th.grain) return; out.save(); out.setTransform(1, 0, 0, 1, 0, 0); out.globalCompositeOperation = "overlay"; out.globalAlpha = th.grain; out.fillStyle = out.createPattern(grains[f % 4], "repeat"); out.translate((f * 37) % 256, (f * 91) % 256); out.fillRect(-256, -256, W + 512, H + 512); out.restore(); }

    // ---- transitions: cut (default) · fade · black · wipe ----
    const TD = { fade: 0.45, black: 0.6, wipe: 0.5 };
    function draw(T) {
      const f = Math.round(T * 30);
      let i = SHOTS.findIndex((s) => T >= s.t0 && T < s.t1); if (i < 0) i = T < SHOTS[0].t0 ? 0 : SHOTS.length - 1;
      const sh = SHOTS[i], lt = T - sh.t0;
      const a = bufA.getContext("2d"); renderShot(a, sh, lt);
      out.setTransform(1, 0, 0, 1, 0, 0); out.globalAlpha = 1; out.drawImage(bufA, 0, 0);
      const nx = SHOTS[i + 1], pv = SHOTS[i - 1];
      const tr = nx && sh.out && TD[sh.out] && lt > sh.dur - TD[sh.out] / 2 ? [sh, nx, sh.out, (lt - (sh.dur - TD[sh.out] / 2)) / TD[sh.out]] : pv && pv.out && TD[pv.out] && lt < TD[pv.out] / 2 ? [pv, sh, pv.out, 0.5 + lt / TD[pv.out]] : null;
      if (tr) {
        const [A, B, kind, p] = tr, other = A === sh ? B : A, olt = A === sh ? 0 : A.dur + lt, b = bufB.getContext("2d"); renderShot(b, other, other === B ? Math.max(0, T - B.t0) : olt);
        const fromBuf = A === sh ? bufA : bufB, toBuf = A === sh ? bufB : bufA;
        if (kind === "fade") { out.drawImage(fromBuf, 0, 0); out.globalAlpha = ease(clamp(p)); out.drawImage(toBuf, 0, 0); out.globalAlpha = 1; }
        else if (kind === "black") { out.drawImage(p < 0.5 ? fromBuf : toBuf, 0, 0); out.fillStyle = `rgba(0,0,0,${1 - Math.abs(p - 0.5) * 2})`; out.fillRect(0, 0, W, H); }
        else if (kind === "wipe") { const y = ease(clamp(p)) * (H + 300) - 150; out.drawImage(fromBuf, 0, 0); out.save(); out.beginPath(); out.rect(0, 0, W, y); out.clip(); out.drawImage(toBuf, 0, 0); out.restore(); const g = out.createLinearGradient(0, y - 120, 0, y + 30); g.addColorStop(0, "rgba(0,0,0,0)"); g.addColorStop(1, "rgba(0,0,0,0.35)"); out.fillStyle = g; out.fillRect(0, y - 120, W, 150); }
      }
      grain(f, sh.th);
      drawCaption(out, T);
    }

    const probe = document.createElement("div"); probe.style.cssText = "position:absolute;left:-9999px;top:0;font-family:'IBM Plex Sans Thai';font-weight:700;opacity:0"; probe.textContent = "ทดสอบ 0123"; stage.appendChild(probe);
    // HyperFrames seeks the timeline many times per capture (≈1,300 seeks for ONE snapshot); redraw once per batch of seeks, after the
    // synchronous seek loop and before the capture (a microtask), instead of on every seek (40 s → a few s per preview without a GPU)
    const clock = { _t: 0, _q: false, get t() { return this._t; }, set t(v) { this._t = v; if (!this._q) { this._q = true; queueMicrotask(() => { this._q = false; draw(this._t); }); } } };
    tl.fromTo(clock, { t: 0 }, { t: TOTAL, duration: TOTAL, ease: "none", immediateRender: false }, 0);
    draw(0);
    if (document.fonts && document.fonts.load) Promise.all(["500 40px 'IBM Plex Sans Thai'", "600 40px 'IBM Plex Sans Thai'", "700 40px 'IBM Plex Sans Thai'"].map((f) => document.fonts.load(f, "ทดสอบ"))).then(() => draw(clock._t)).catch(() => {});
    window.FS_DEBUG = { SHOTS, PH, draw };
    return { SHOTS, PH, TOTAL };
  }
  window.FS = { build, CAMS };
})(window.FSK = window.FSK || {});
// genhaha:35fbd1a5dda6
