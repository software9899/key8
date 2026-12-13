// ax-kit.mjs — ascii-3d player. Reads SCENE (plain data, see ax-schema.js / README) and paints one 1080×1920 canvas as a PURE FUNCTION of time:
//   three.js renders each shot's 3D world into a tiny target (cells × 2 supersampled) → readPixels → one glyph per cell → CRT post → crisp text on top.
//   await AX.build(tl, SCENE_EXPANDED)   (after gsap, captions.js, timing.js, ax-schema.js; SCENE_EXPANDED = AXV.expand(SCENE, shotIds, CAPTIONS))
// Shot times come from <section data-shot> (voice-timed); a shot's `dur` is the silent fallback.
// Time specs: 1.2 (s from shot start) · "@key" · "@key:word" · "@key.end" · "end" / "end-0.4" · "50%" · any + "+0.3".
// HyperFrames seeks the timeline ~1,300× per snapshot: the clock setter only QUEUES one draw per batch of seeks (queueMicrotask).
import * as THREE from "three";
import { buildShot, clamp, smooth, h1, h2, easeOut } from "./ax-world.mjs";
import { W, H, makeGrid, atlasFor, decode, drawGrid, titleMask, makePost, CLASSES } from "./ax-ascii.mjs";
import { phrases, drawCaption, drawHud, drawTitleCrisp, drawSub, UI, drawBarLabels, KIND_RGB } from "./ax-ui.mjs";

const EASE = { linear: (k) => k, in: (k) => k * k, out: (k) => 1 - (1 - k) * (1 - k), inout: (k) => k * k * (3 - 2 * k), back: (k) => 1 + 2.70158 * Math.pow(k - 1, 3) + 1.70158 * Math.pow(k - 1, 2) };

async function build(tl, S) {
  const SCH = window.AX_SCHEMA;
  const stage = document.getElementById("stage");
  let cv = document.getElementById("ax-out"); if (!cv) { cv = document.createElement("canvas"); cv.id = "ax-out"; cv.width = W; cv.height = H; stage.appendChild(cv); }
  const out = cv.getContext("2d"), mk = () => { const c = document.createElement("canvas"); c.width = W; c.height = H; return c; }, A = mk(), actx = A.getContext("2d");
  const vars = (() => { try { return window.__hyperframes?.getVariables?.() || {}; } catch { return {}; } })();
  const CAPS = window.CAPTIONS || [], TT = window.TTS_TIMING || {};
  const LOOK = { palette: "green", cell: 12, ramp: "classic", exposure: 1.35, gamma: 0.68, glow: 0.85, crt: 1, edges: true, cut: "glitch", ...(S.look || {}) };
  const G = makeGrid(+LOOK.cell || 12), ss = 2, RW = G.COLS * ss, RH = G.ROWS * ss;

  // ---- caption-key time lookups ----
  const capOf = (key) => { const c = CAPS.find((c) => c.key === key); if (!c) throw new Error(`no script line with key "${key}"`); return c; };
  const atKey = (key) => capOf(key).start, endKey = (key) => capOf(key).end;
  const atW = (key, word) => { const i = CAPS.findIndex((c) => c.key === key), c = CAPS[i]; if (!c) throw new Error(`no script line with key "${key}"`); const plain = String(c.text).replace(/[\[\]]/g, ""), idx = plain.indexOf(word); if (idx < 0) return c.start; const cps = [...plain.slice(0, idx)].length, ch = (TT.chars || [])[i]; return ch && ch.length === [...plain].length ? ch[cps] : c.start + (cps / [...plain].length) * (c.end - c.start - 0.25); };

  // ---- shot spans ----
  const secs = {};
  document.querySelectorAll("section[data-shot]").forEach((s) => { const t0 = parseFloat(s.dataset.start); secs[s.dataset.shot] = [t0, t0 + parseFloat(s.dataset.duration)]; });
  let T0 = 0;
  const SHOTS = S.shots.map((sh, i) => { const r = secs[sh.id], o = { ...sh, i, t0: r ? r[0] : T0, t1: r ? r[1] : T0 + (+sh.dur || 4) }; T0 = o.t1; return o; });
  SHOTS.forEach((sh, i) => { if (SHOTS[i + 1]) sh.t1 = SHOTS[i + 1].t0; sh.dur = sh.t1 - sh.t0; });
  const TOTAL = parseFloat(document.getElementById("root").dataset.duration) || T0;
  const last = SHOTS[SHOTS.length - 1]; last.t1 = Math.max(last.t1, TOTAL); last.dur = last.t1 - last.t0;

  const tsOf = (sh) => (v, def = 0) => {
    if (v == null) return def; if (typeof v === "number") return v;
    let s = String(v).trim(), off = 0; const m = s.match(/([+-]\d*\.?\d+)$/); if (m && s.length > m[1].length) { off = parseFloat(m[1]); s = s.slice(0, -m[1].length); }
    if (s === "end") return sh.dur + off; if (s === "start") return off;
    if (/^\d+(\.\d+)?%$/.test(s)) return (parseFloat(s) / 100) * sh.dur + off;
    if (s[0] === "@") { s = s.slice(1); try { if (s.endsWith(".end")) return endKey(s.slice(0, -4)) - sh.t0 + off; const [k, w] = s.split(":"); return (w ? atW(k, w) : atKey(k)) - sh.t0 + off; } catch (e) { console.warn(`[ascii-3d] shot ${sh.id}: ${e.message}`); return def; } }
    const n = parseFloat(s); return isNaN(n) ? def : n + off;
  };
  // animatable number: 3 · [[at, v, ease?], …] · { from, to, at, dur, ease }
  const numOf = (TS) => (v, def = 0) => {
    if (v == null) return () => def; if (typeof v === "number") return () => v;
    if (Array.isArray(v) && Array.isArray(v[0])) { const K = v.map(([a, x, e]) => [TS(a, 0), +x, EASE[e] || EASE.inout]).sort((a, b) => a[0] - b[0]); return (lt) => { if (lt <= K[0][0]) return K[0][1]; for (let i = 0; i < K.length - 1; i++) if (lt < K[i + 1][0]) return K[i][1] + (K[i + 1][1] - K[i][1]) * K[i + 1][2](clamp((lt - K[i][0]) / Math.max(1e-6, K[i + 1][0] - K[i][0]))); return K[K.length - 1][1]; }; }
    if (typeof v === "object" && "to" in v) { const a = TS(v.at, 0), d = +v.dur || 0.8, e = EASE[v.ease] || EASE.inout, f = v.from ?? def; return (lt) => f + (v.to - f) * e(clamp((lt - a) / d)); }
    return () => (isNaN(+v) ? def : +v);
  };

  // ---- three: one renderer, one tiny target ----
  const glc = document.createElement("canvas"); glc.width = RW; glc.height = RH;
  const renderer = new THREE.WebGLRenderer({ canvas: glc, antialias: false, preserveDrawingBuffer: false, powerPreference: "low-power" });
  renderer.setPixelRatio(1); renderer.setSize(RW, RH, false);
  const rt = new THREE.WebGLRenderTarget(RW, RH), px = new Uint8Array(RW * RH * 4), lum = new Float32Array(G.COLS * G.ROWS), cls = new Uint8Array(G.COLS * G.ROWS);
  const cam = new THREE.PerspectiveCamera(55, W / H, 0.1, 2000);

  // ---- per-shot setup ----
  SHOTS.forEach((sh) => {
    const TS = tsOf(sh), NUM = numOf(TS);
    sh.TS = TS; sh.NUM = NUM;
    sh.world = buildShot(sh, { TS, NUM, seed: S.seed || 1 });
    sh.palRGB = (SCH.palettes[sh.palette || LOOK.palette] || SCH.palettes.green);
    sh.atlas = atlasFor(G, sh.palRGB, SCH.ramps[sh.ramp || LOOK.ramp] || SCH.ramps.classic);
    sh.exposure = NUM(sh.exposure, +LOOK.exposure || 1.35);
    const rain = sh.rain ?? sh.setOpt?.rain; sh.rainCfg = rain ? { density: typeof rain === "number" ? clamp(rain, 0.05, 1) : 0.4, len: 16 } : null;
    sh.out = sh.out || LOOK.cut;
    if (sh.title) {
      const T = { mode: "ascii", font: "thai", color: "amber", reveal: "random", ...sh.title };
      T.y = T.y ?? 820; T.a0 = TS(T.at, 0.1); T.a1 = T.until != null ? TS(T.until, sh.dur) : null;
      if (T.mode === "ascii") { const m = titleMask(G, { text: T.text, font: T.font, size: T.size || G.CH * 11, y: T.y }); Object.assign(T, m); T.ci = Math.max(0, CLASSES.indexOf(T.color)); }
      sh.T = T;
    }
    sh.U = (sh.ui || []).map((u) => ({ ...u, a0: TS(u.at, 0.15), a1: u.until != null ? TS(u.until) : null }));
  });

  const PH = phrases(CAPS, TT, SHOTS, S.caption?.max || 22);
  const CAP = { y: 1330, size: 58, en: true, ...(S.caption || {}) };
  const HUD = S.hud && typeof S.hud === "object" ? S.hud : null;
  const post = makePost();

  function project(sh, ref) {
    const o = sh.world.objs.get(ref); if (!o) return null;
    const v = (o.g ? o.g.getWorldPosition(new THREE.Vector3()) : o.P(sh.lt)).project(cam);
    if (v.z > 1 || v.z < -1) return null; return [(v.x * 0.5 + 0.5) * W, (0.5 - v.y * 0.5) * H];
  }

  let lastT = -1;
  function draw(T) {
    if (T === lastT) return; lastT = T;
    const f = Math.round(T * 30);
    let i = SHOTS.findIndex((s) => T >= s.t0 && T < s.t1); if (i < 0) i = T < SHOTS[0].t0 ? 0 : SHOTS.length - 1;
    const sh = SHOTS[i], lt = T - sh.t0, nx = SHOTS[i + 1], pv = SHOTS[i - 1]; sh.lt = lt;
    // 3D → cells
    const c = sh.world.camAt(lt, f);
    cam.position.copy(c.pos); cam.up.copy(c.up); cam.fov = c.fov;
    // the picture area is y 250–1290 (HUD above, subtitles below) but the 3D view is the whole frame: lift the view so the subject sits in the middle of that area, not behind the subtitles
    // (scene `lift`, 0–0.2 of the frame height, default 0.09 ≈ 170 px; 0 = the old centred view)
    const lift = Math.max(0, Math.min(0.2, +((sh.cam && typeof sh.cam === "object" ? sh.cam.lift : undefined) ?? S.lift ?? 0.09)));
    cam.updateProjectionMatrix();
    if (lift > 0) { cam.projectionMatrix.elements[9] -= 2 * lift; cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert(); }   // shifts the picture up in the frame without stretching it (setViewOffset skewed the aspect)
    cam.lookAt(c.look);
    sh.world.update(lt, cam.position); sh.world.scene.updateMatrixWorld();
    renderer.setRenderTarget(rt); renderer.render(sh.world.scene, cam); renderer.readRenderTargetPixels(rt, 0, 0, RW, RH, px); renderer.setRenderTarget(null);
    decode(px, G, ss, lum, cls);
    // transitions + fx
    const fx = sh.world.fx;
    let glitch = fx.glitches.some(([a, b]) => lt >= a && lt < b) || (sh.glitch && h1(Math.floor(lt * 4) + sh.i * 31) > 0.86 && h1(f) > 0.5);
    if (nx && sh.out === "glitch" && lt > sh.dur - 0.034) glitch = true;
    if (pv && pv.out === "glitch" && lt < 0.1) glitch = true;
    for (const o of sh.world.list) if (o.boom && lt >= o.boom.at && lt < o.boom.at + 0.08) glitch = true;
    let dropout = 0;
    if (nx && sh.out === "dissolve") dropout = Math.max(dropout, smooth(sh.dur - 0.35, sh.dur, lt));
    if (pv && pv.out === "dissolve") dropout = Math.max(dropout, 1 - smooth(0, 0.35, lt));
    let flash = null;
    const fl = [...fx.flashes]; if (nx && sh.out === "flash") fl.push({ at: sh.dur - 0.2, dur: 0.5, color: "white" }); if (pv && pv.out === "flash") fl.push({ at: -0.3, dur: 0.5, color: "white" });
    for (const q of fl) if (lt >= q.at && lt < q.at + q.dur) { const k = (lt - q.at) / q.dur; flash = { k: smooth(0, 0.4, k), out: smooth(0.4, 1, k), ci: Math.max(0, CLASSES.indexOf(q.color)) }; }
    // title
    const Tt = sh.T; let tk = 0;
    if (Tt) { tk = clamp((lt - Tt.a0) / (Tt.mode === "ascii" ? 0.9 : 0.4)); if (Tt.a1 != null) tk = Math.min(tk, 1 - clamp((lt - Tt.a1) / 0.4)); }
    const asciiT = Tt && Tt.mode === "ascii" && tk > 0;
    const shake = c.shake || 0;
    drawGrid(actx, G, {
      lum, cls, exposure: sh.exposure(lt), gamma: LOOK.gamma, atlas: sh.atlas, glitch, f, t: T, edges: LOOK.edges,
      mask: asciiT ? Tt.mask : null, maskHalo: asciiT ? Tt.halo : null, maskK: asciiT ? (Tt.reveal === "scan" ? tk * 1.15 : tk * 1.15) : 0, maskCls: asciiT ? Tt.ci : 0,
      dimBg: asciiT ? 1 - 0.5 * tk : 1, rain: sh.rainCfg, dropout, flash,
    });
    const first = i === 0 ? 1 - smooth(0, 0.35, T) : 0, end = smooth(TOTAL - 0.4, TOTAL, T);
    post(out, A, { t: T, f, glow: LOOK.glow, crt: LOOK.crt, glitch, rgb: sh.palRGB, sx: shake ? Math.round((h2(f, 5) - 0.5) * shake * 26) : 0, sy: shake ? Math.round((h2(f, 6) - 0.5) * shake * 26) : 0, black: Math.max(first, end) });
    // crisp layer
    const pal = sh.palRGB, fade = 1 - end;
    out.save(); out.globalAlpha = fade;
    if (HUD && sh.hud !== false && vars.hud !== false) drawHud(out, { ...HUD, ...(typeof sh.hud === "object" ? sh.hud : {}) }, pal, f, i === 0 ? smooth(0.1, 0.5, T) : 1);
    if (Tt && tk > 0) { if (Tt.mode === "ascii") { if (Tt.sub) drawSub(out, Tt.sub, Tt.bottom + 56, clamp((lt - Tt.a0 - 0.5) / 0.6) * (Tt.a1 != null ? 1 - clamp((lt - Tt.a1) / 0.3) : 1), pal); } else drawTitleCrisp(out, Tt, tk, pal); }
    const labels = []; for (const o of sh.world.list) if (o.labels && o.g && o.g.visible) for (const it of o.labels()) { const v = o.g.localToWorld(it.local.clone()).project(cam); labels.push({ text: it.text, p: v.z < 1 ? [(v.x * 0.5 + 0.5) * W, (0.5 - v.y * 0.5) * H] : null }); }
    drawBarLabels(out, labels, pal);
    const env = { pal, project: (ref) => project(sh, ref) };
    for (const u of sh.U) { if (!UI[u.ui] || lt < u.a0) continue; const a = Math.min(easeOut(clamp((lt - u.a0) / 0.3)), u.a1 != null ? 1 - clamp((lt - u.a1) / 0.25) : 1); if (a > 0) UI[u.ui](out, u, lt, env, a); }
    if (vars.subtitles !== false && CAP.style !== "none" && sh.subs !== false) { const p = PH.find((q) => T >= q.s && T < q.e); if (p) drawCaption(out, p, T, CAP, pal); }
    out.restore();
  }

  const clock = { _t: 0, _q: false, get t() { return this._t; }, set t(v) { this._t = v; if (!this._q) { this._q = true; queueMicrotask(() => { this._q = false; draw(this._t); }); } } };
  tl.fromTo(clock, { t: 0 }, { t: TOTAL, duration: TOTAL, ease: "none", immediateRender: false }, 0);
  draw(0);
  window.AX_DEBUG = { SHOTS, PH, G, draw: (t) => { lastT = -1; draw(t); } };
  return { SHOTS, PH, TOTAL };
}

export const AX = { build };
// genhaha:7522acb5ce63
