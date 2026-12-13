// st-kit.js - sticker-explainer player. Reads the SCENE data and paints ONE 1080x1920 canvas as a PURE FUNCTION of time (no Math.random, no Date).
//   ST.boot(tl, SCENE, jsError)   validate (st-validate.js) -> red error card, or expand + build. Used by index.html (local) and page.html (MCP).
// A shot = one step. Its layout (st-lib.js expand) gives positioned elements; each element enters with a motion preset (peel, slap, wobble, curl, pop, slide),
// the previous shot's elements leave with an exit preset while the next one starts. The sticker sheet (desk, kitchen, craft, fabric) is baked once.
(function (K) {
  const { W, H, TAU, clamp, lerp, eio, eout, back, hash, rng, SHEETS, TINTS, ENTER_DUR, EXIT_T, STR, PROG } = K;
  const FONT = "Kanit, 'IBM Plex Sans Thai', sans-serif", B = 20;

  function lookups() {
    const CAP = window.CAPTIONS || [], TT = window.TTS_TIMING || {};
    const find = (key) => { const i = CAP.findIndex((c) => c.key === key); if (i < 0) throw new Error(`no line with key "${key}"`); return i; };
    const at = (key) => CAP[find(key)].start, end = (key) => CAP[find(key)].end;
    const atW = (key, word) => { const i = find(key), c = CAP[i], plain = String(c.text || "").replace(/[\[\]]/g, ""), idx = plain.indexOf(word); if (idx < 0) return c.start; const cps = [...plain.slice(0, idx)].length, ch = (TT.chars || [])[i]; return ch && ch.length === [...plain].length ? ch[cps] : c.start + (cps / [...plain].length) * Math.max(0.3, c.end - c.start - 0.25); };
    return { at, end, atW, CAP, TT };
  }

  // ---- motion presets: state of an element u seconds after its start (u < 0: not there yet). rot/ox/oy are offsets, sc/a multipliers ----
  function enter(name, u, from) {
    const o = { sc: 1, rot: 0, ox: 0, oy: 0, a: 1, lift: 0, flap: 0, clip: 1, ring: -1 };
    if (u < 0) { o.a = 0; return o; }
    if (name === "peel") {
      const T0 = 0.46;
      if (u < T0) { const p = u / T0, e = eout(p); o.sc = 1.3 - 0.1 * e; o.rot = -5 + 3.5 * e; o.oy = -60 + 30 * e; o.a = clamp(p * 3.5); o.lift = 1; o.flap = 175 * (1 - 0.35 * p); }
      else if (u < T0 + 0.09) { const q = (u - T0) / 0.09; o.sc = lerp(1.2, 0.93, q * q); o.lift = 1 - q; o.rot = -1.5 * (1 - q); o.oy = -30 * (1 - q); }
      else { o.sc = 0.93 + 0.07 * back((u - T0 - 0.09) / 0.36); o.ring = (u - T0 - 0.09) / 0.4; }
    } else if (name === "slap") {
      if (u < 0.12) { const p = u / 0.12; o.sc = lerp(2.1, 0.9, p * p); o.a = clamp(p * 4); o.lift = 1 - p; o.oy = -30 * (1 - p); }
      else { o.sc = 0.9 + 0.1 * back((u - 0.12) / 0.4, 2.6); o.ring = (u - 0.12) / 0.4; }
    } else if (name === "wobble") {
      const f = clamp(u / 0.32); o.a = clamp(u * 9); o.oy = -520 * (1 - f * f); o.lift = 1 - f;
      if (u >= 0.32) { const w = u - 0.32; o.rot = 14 * Math.exp(-w * 5) * Math.sin(w * 17); o.sc = 1 + 0.05 * Math.exp(-w * 9) * Math.sin(w * 22); o.ring = w / 0.4; }
    } else if (name === "curl") { o.clip = eio(u / 0.65); o.a = 1; o.lift = 1 - o.clip; o.rot = -2 * (1 - o.clip); }
    else if (name === "pop") { const p = clamp(u / 0.5); o.sc = Math.max(0.001, back(p, 2.6)); o.a = clamp(u * 7); o.rot = -4 * (1 - eout(p)); }
    else if (name === "slide") { const p = eout(u / 0.6), dir = from === "right" ? 1 : -1; o.ox = dir * 800 * (1 - p); o.rot = dir * 6 * (1 - p); o.a = clamp(u * 7); o.lift = 1 - p; if (p >= 1) o.ring = (u - 0.6) / 0.4; }
    return o;
  }
  function leave(name, p) {
    const o = { sc: 1, rot: 0, ox: 0, oy: 0, a: 1, clip: 1 };
    if (name === "curl") { o.clip = 1 - eio(p); o.oy = -20 * p; }
    else if (name === "drop") { o.oy = 560 * p * p; o.rot = 7 * p; o.a = 1 - clamp((p - 0.5) * 2); }
    else if (name === "slide") { o.ox = -900 * eio(p); o.rot = -6 * p; }
    else { o.sc = 1 - 0.85 * eio(p); o.a = 1 - p; }
    return o;
  }

  // ---- shapes ----
  function shapePath(c, shape, w, h) {
    const x0 = -w / 2, y0 = -h / 2, x1 = w / 2, y1 = h / 2; c.beginPath();
    if (shape === "circle") { c.ellipse(0, 0, w / 2, h / 2, 0, 0, TAU); return; }
    const r = Math.min(70, h / 3, w / 3);
    if (shape === "tag") { c.moveTo(x0 + r + 50, y0); c.lineTo(x1 - r, y0); c.quadraticCurveTo(x1, y0, x1, y0 + r); c.lineTo(x1, y1 - r); c.quadraticCurveTo(x1, y1, x1 - r, y1); c.lineTo(x0 + r, y1); c.quadraticCurveTo(x0, y1, x0, y1 - r); c.lineTo(x0, y0 + r + 50); c.closePath(); return; }
    if (shape === "ticket") { const n = Math.min(46, h / 6); c.moveTo(x0 + r, y0); c.lineTo(x1 - r, y0); c.quadraticCurveTo(x1, y0, x1, y0 + r); c.lineTo(x1, -n); c.arc(x1, 0, n, -Math.PI / 2, Math.PI / 2, true); c.lineTo(x1, y1 - r); c.quadraticCurveTo(x1, y1, x1 - r, y1); c.lineTo(x0 + r, y1); c.quadraticCurveTo(x0, y1, x0, y1 - r); c.lineTo(x0, n); c.arc(x0, 0, n, Math.PI / 2, -Math.PI / 2, true); c.lineTo(x0, y0 + r); c.quadraticCurveTo(x0, y0, x0 + r, y0); c.closePath(); return; }
    c.roundRect(x0, y0, w, h, r);
  }

  function build(tl, S) {
    const stage = document.getElementById("stage"), mk = () => { const c = document.createElement("canvas"); c.width = W; c.height = H; return c; };
    const cv = mk(); cv.id = "st-canvas"; stage.appendChild(cv); const c = cv.getContext("2d");
    const vars = (() => { try { return window.__hyperframes?.getVariables?.() || {}; } catch { return {}; } })();
    const M = lookups(), SEED = S.seed ?? 5, PAL = Object.assign({}, K.NAT, SHEETS[S.sheet] || SHEETS.desk), lang = S.lang || "th", T = STR[lang] || STR.th;
    PAL.sky = TINTS.sky;

    // ---- shot spans from <section data-shot> ----
    const secs = {}; document.querySelectorAll("section[data-shot]").forEach((s) => { const t0 = parseFloat(s.dataset.start); secs[s.dataset.shot] = [t0, t0 + parseFloat(s.dataset.duration)]; });
    let T0 = 0;
    const SH = S.shots.map((sh, i) => { const r = secs[sh.id], o = { ...sh, i, t0: r ? r[0] : T0, t1: r ? r[1] : T0 + 4 }; T0 = o.t1; return o; });
    SH.forEach((sh, i) => { if (SH[i + 1]) sh.t1 = SH[i + 1].t0; sh.dur = sh.t1 - sh.t0; });
    const TOTAL = parseFloat(document.getElementById("root").dataset.duration) || T0;
    if (SH.length) { const l = SH[SH.length - 1]; l.t1 = Math.max(l.t1, TOTAL); l.dur = l.t1 - l.t0; }
    const TS = (sh, v, def = 0) => {
      if (v == null) return def; if (typeof v === "number") return v;
      let s = String(v).trim(), off = 0; const m = s.match(/([+-]\d*\.?\d+)$/); if (m && s.length > m[1].length) { off = parseFloat(m[1]); s = s.slice(0, -m[1].length); }
      if (s === "end") return sh.dur + off; if (s === "start") return off; if (/^\d+(\.\d+)?%$/.test(s)) return (parseFloat(s) / 100) * sh.dur + off;
      if (s[0] === "@") { s = s.slice(1); try { if (s.endsWith(".end")) return M.end(s.slice(0, -4)) - sh.t0 + off; const [key, word] = s.split(":"); return (word ? M.atW(key, word) : M.at(key)) - sh.t0 + off; } catch (e) { console.warn(`[sticker-explainer] shot ${sh.id}: ${e.message}`); return def; } }
      const n = parseFloat(s); return isNaN(n) ? def : n + off;
    };

    // ---- steps + elements ----
    const stepShots = SH.filter((s) => (K.LAYOUTS[s.layout || "hero"] || {}).step);
    const steps = []; let nn = 0;
    SH.forEach((sh) => { if ((K.LAYOUTS[sh.layout || "hero"] || {}).step) { nn++; sh.stepNo = sh.n != null && sh.n !== false ? +sh.n : nn; steps.push({ n: sh.stepNo, icon: sh.icon || (sh.a && sh.a.icon) || (sh.items && sh.items[0] && sh.items[0].icon) || "check", tint: sh.tint }); } });
    const NS = stepShots.length;
    SH.forEach((sh) => {
      const ex = K.expand(sh, { n: sh.stepNo, N: NS, steps }, S); sh.els = ex.els; sh.exitName = sh.exit || "curl";
      sh.anchor = Math.max(0.12, TS(sh, sh.at, 0.12));
      const maxD = Math.max(0.01, ...sh.els.map((e) => e.d + (ENTER_DUR[e.motion] || 0.6))), room = Math.max(0.5, sh.dur - sh.anchor - 0.55), k = Math.min(1, room / maxD);
      sh.els.forEach((e) => { e.t = e.at != null ? Math.max(0, TS(sh, e.at, sh.anchor + e.d * k)) : sh.anchor + e.d * k; e.cd = Math.max(1.2, sh.dur - e.t - 1.0); });
    });

    // ---- the sticker sheet (baked once) ----
    const bg = mk();
    { const g = bg.getContext("2d"), r = rng(SEED * 17 + 3), name = SHEETS[S.sheet] ? S.sheet : "desk";
      if (name === "desk") { const lg = g.createLinearGradient(0, 0, W, H); lg.addColorStop(0, "#eef3f8"); lg.addColorStop(1, "#dde6ef"); g.fillStyle = lg; g.fillRect(0, 0, W, H); g.strokeStyle = "rgba(59,87,117,0.09)"; g.lineWidth = 2; g.beginPath(); for (let x = 0; x <= W; x += 90) { g.moveTo(x, 0); g.lineTo(x, H); } for (let y = 0; y <= H; y += 90) { g.moveTo(0, y); g.lineTo(W, y); } g.stroke(); g.strokeStyle = "rgba(59,87,117,0.16)"; g.lineWidth = 3; g.beginPath(); for (let x = 0; x <= W; x += 450) { g.moveTo(x, 0); g.lineTo(x, H); } for (let y = 0; y <= H; y += 450) { g.moveTo(0, y); g.lineTo(W, y); } g.stroke(); }
      else if (name === "kitchen") { g.fillStyle = "#e6dccb"; g.fillRect(0, 0, W, H); const tw = 180, th = 90; for (let row = 0; row * th < H + th; row++) for (let col = -1; col * tw < W + tw; col++) { const x = col * tw + (row % 2 ? tw / 2 : 0), y = row * th, k = hash(row * 31 + col * 7 + SEED); const gg = g.createLinearGradient(x, y, x + tw, y + th); gg.addColorStop(0, `rgb(${250 - k * 6 | 0},${244 - k * 7 | 0},${232 - k * 9 | 0})`); gg.addColorStop(1, `rgb(${240 - k * 6 | 0},${232 - k * 7 | 0},${218 - k * 9 | 0})`); g.fillStyle = gg; g.beginPath(); g.roundRect(x + 3, y + 3, tw - 6, th - 6, 10); g.fill(); g.fillStyle = "rgba(255,255,255,0.5)"; g.fillRect(x + 12, y + 8, tw - 40, 4); } }
      else if (name === "craft") { const lg = g.createLinearGradient(0, 0, W, H); lg.addColorStop(0, "#d3b184"); lg.addColorStop(1, "#c29c6b"); g.fillStyle = lg; g.fillRect(0, 0, W, H); for (let i = 0; i < 2600; i++) { const x = r() * W, y = r() * H, a = r() * TAU, l = 8 + r() * 30; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.lineWidth = 0.8 + r(); g.strokeStyle = r() > 0.5 ? "rgba(255,240,210,0.16)" : "rgba(90,55,20,0.13)"; g.stroke(); } for (let i = 0; i < 7000; i++) { g.fillStyle = `rgba(90,55,20,${0.03 + r() * 0.07})`; g.fillRect(r() * W, r() * H, 1.6, 1.6); } g.setLineDash([22, 16]); g.strokeStyle = "rgba(255,244,222,0.7)"; g.lineWidth = 5; g.lineCap = "round"; g.beginPath(); g.roundRect(42, 42, W - 84, H - 84, 36); g.stroke(); g.setLineDash([]); }
      else { g.fillStyle = "#2f5d8c"; g.fillRect(0, 0, W, H); for (let y = 0; y < H; y += 6) { g.fillStyle = y % 12 ? "rgba(255,255,255,0.055)" : "rgba(0,0,20,0.09)"; g.fillRect(0, y, W, 3); } for (let x = 0; x < W; x += 6) { g.fillStyle = x % 12 ? "rgba(255,255,255,0.04)" : "rgba(0,0,20,0.07)"; g.fillRect(x, 0, 3, H); } for (let i = 0; i < 4000; i++) { g.fillStyle = `rgba(255,255,255,${0.02 + r() * 0.05})`; g.fillRect(r() * W, r() * H, 2, 2); } g.setLineDash([26, 18]); g.strokeStyle = "rgba(255,200,60,0.85)"; g.lineWidth = 6; g.lineCap = "round"; g.beginPath(); g.roundRect(44, 44, W - 88, H - 88, 30); g.stroke(); g.setLineDash([]); }
      const vg = g.createRadialGradient(540, 960, 650, 540, 960, 1300); vg.addColorStop(0, "rgba(0,0,0,0)"); vg.addColorStop(1, name === "fabric" ? "rgba(0,10,30,0.28)" : "rgba(40,30,20,0.12)"); g.fillStyle = vg; g.fillRect(0, 0, W, H); }

    const tx = (s, x, y, size, col, w = 700, align = "center", stroke) => { c.font = `${w} ${size}px ${FONT}`; c.textAlign = align; c.textBaseline = "middle"; if (stroke) { c.lineJoin = "round"; c.lineWidth = stroke[1]; c.strokeStyle = stroke[0]; c.strokeText(s, x, y); } c.fillStyle = col; c.fillText(s, x, y); };
    const colOf = (k) => (k === "ink" ? PAL.ink : k === "a" ? PAL.a : k === "b" ? PAL.b : k === "white" ? "#ffffff" : k || PAL.ink);
    const fitFont = (s, size, maxW, w = 700) => { c.font = `${w} ${size}px ${FONT}`; const m = c.measureText(s).width; return m > maxW ? size * (maxW / m) : size; };

    // ---- element painters (local origin = element centre; the caller applied place()) ----
    function dieCut(shape, w, h, fill, st, o = {}) {
      const bw = o.bw || B; shapePath(c, shape, w, h);
      c.save(); c.shadowColor = `rgba(20,35,60,${0.16 + 0.12 * st.lift})`; c.shadowBlur = 12 + 44 * st.lift; c.shadowOffsetY = 8 + 34 * st.lift;
      c.lineJoin = "round"; c.lineWidth = bw * 2; c.strokeStyle = "#ffffff"; c.stroke(); c.fillStyle = "#ffffff"; c.fill(); c.restore();
      c.fillStyle = fill; shapePath(c, shape, w, h); c.fill();
      c.save(); shapePath(c, shape, w, h); c.clip(); const gr = c.createRadialGradient(0, -h * 0.28, 10, 0, -h * 0.1, Math.max(w, h) * 0.7); gr.addColorStop(0, "rgba(255,255,255,0.6)"); gr.addColorStop(1, "rgba(255,255,255,0)"); c.fillStyle = gr; c.fillRect(-w / 2, -h / 2, w, h); c.restore();
    }
    function stitch(shape, w, h) { if (!PAL.stitch) return; c.save(); c.setLineDash([14, 12]); c.strokeStyle = "rgba(0,0,0,0.2)"; c.lineWidth = 4; c.lineCap = "round"; const k = 22; shapePath(c, shape, w - 2 * k, h - 2 * k); c.stroke(); c.restore(); }
    function flap(shape, w, h, F) {
      if (F <= 0) return; const R = shape === "circle" ? w * 0.354 + B * 0.7 : w / 2 + B, Bm = shape === "circle" ? h * 0.354 + B * 0.7 : h / 2 + B; c.save();
      c.fillStyle = "rgba(255,255,255,0.35)"; c.beginPath(); c.moveTo(R - F, Bm); c.lineTo(R, Bm - F); c.lineTo(R, Bm); c.closePath(); c.fill();
      c.shadowColor = "rgba(30,50,80,0.35)"; c.shadowBlur = 20; c.shadowOffsetX = -6; c.shadowOffsetY = -6; const g = c.createLinearGradient(R - F, Bm - F, R - F * 0.4, Bm - F * 0.4); g.addColorStop(0, "#f6f8fb"); g.addColorStop(1, "#c5cfda"); c.fillStyle = g; c.beginPath(); c.moveTo(R - F, Bm); c.lineTo(R, Bm - F); c.lineTo(R - F, Bm - F); c.closePath(); c.fill(); c.restore();
    }
    function ring(shape, w, h, q) { if (q <= 0 || q >= 1) return; c.save(); c.strokeStyle = `rgba(255,255,255,${0.85 * (1 - q)})`; c.lineWidth = 12 * (1 - q) + 2; const e = 14 + 60 * eout(q); shapePath(c, shape, w + 2 * B + 2 * e, h + 2 * B + 2 * e); c.stroke(); c.restore(); }
    function curlClip(w, h, p) { // diagonal reveal from the top-left: everything beyond the "roll line" is hidden
      const R = (w + h) * 0.354 + B + 70, L = lerp(-R, R, p); c.save(); c.rotate(Math.PI / 4); c.beginPath(); c.rect(-3000, -3000, 3000 + L, 6000); c.clip(); c.rotate(-Math.PI / 4);
    }
    function curlEdge(w, h, p) { // the rolled-up edge, kept inside the element's own box
      if (p <= 0 || p >= 1) return; const R = (w + h) * 0.354 + B + 70, L = lerp(-R, R, p); c.save(); c.beginPath(); c.rect(-w / 2 - B, -h / 2 - B, w + 2 * B, h + 2 * B); c.clip(); c.rotate(Math.PI / 4);
      const g = c.createLinearGradient(L - 56, 0, L, 0); g.addColorStop(0, "rgba(255,255,255,0)"); g.addColorStop(0.55, "rgba(255,255,255,0.85)"); g.addColorStop(1, "rgba(110,125,145,0.5)"); c.fillStyle = g; c.fillRect(L - 56, -1200, 56, 2400); c.restore();
    }

    function place(el, u, ex, fn) {
      let st = enter(el.motion, u - el.t, el.from); if (ex) st = { ...st, sc: st.sc * ex.sc, rot: st.rot + ex.rot, ox: st.ox + ex.ox, oy: st.oy + ex.oy, a: st.a * ex.a, clip: Math.min(st.clip, ex.clip), ring: -1 };
      const dim = el.w && el.h ? [el.w, el.h] : el.r ? [el.r * 2, el.r * 2] : null;
      if (!dim && st.clip < 0.999) { st.a *= clamp(st.clip * 1.6); st.clip = 1; }   // small items (text, badge, pill) fade instead of rolling
      if (st.a <= 0.003) return;
      const idle = u - el.t > 0.9 && !ex ? Math.sin(((u - el.t) * TAU) / 3.2 + el.x * 0.01) : 0;
      c.save(); c.globalAlpha *= st.a; c.translate(el.x + st.ox, el.y + st.oy); c.rotate(((el.rot || 0) + st.rot + idle * 0.35) * Math.PI / 180); const sc = st.sc * (1 + idle * 0.004); c.scale(sc, sc);
      const clipped = st.clip < 0.999; if (clipped) curlClip(dim[0], dim[1], st.clip);
      fn(st, u - el.t); if (clipped) { c.restore(); curlEdge(dim[0], dim[1], st.clip); }
      c.restore();
    }

    const PAINT = {
      sticker(el, u, ex) {
        place(el, u, ex, (st, v) => {
          dieCut(el.shape, el.w, el.h, el.card ? TINTS[el.tint] || "#fff" : TINTS[el.tint] || "#fff", st, { bw: el.deco ? 14 : B });
          if (el.hazard) { c.save(); shapePath(c, el.shape, el.w, el.h); c.clip(); c.fillStyle = el.hazard.bg; c.fillRect(-el.w / 2, -el.h / 2, el.w, 84); c.beginPath(); c.rect(-el.w / 2, -el.h / 2, el.w, 84); c.clip(); c.fillStyle = "rgba(20,20,20,0.82)"; for (let x = -el.w / 2 - 80; x < el.w / 2 + 80; x += 76) { c.beginPath(); c.moveTo(x, -el.h / 2 + 84); c.lineTo(x + 40, -el.h / 2 + 84); c.lineTo(x + 80, -el.h / 2); c.lineTo(x + 40, -el.h / 2); c.closePath(); c.fill(); } c.restore(); }
          if (el.icon) { c.save(); shapePath(c, el.shape, el.w, el.h); c.clip(); c.translate(0, el.iy || 0); const s = el.is || 0.6; c.scale(s, s); K.drawIcon(c, el.icon, v, PAL); c.restore(); }
          stitch(el.shape, el.w, el.h); flap(el.shape, el.w, el.h, st.flap); if (st.ring >= 0) ring(el.shape, el.w, el.h, st.ring);
        });
        if (el.hand && !ex) { const press = { peel: 0.5, slap: 0.14, wobble: 0.34 }[el.motion] ?? 0.3, v = u - el.t; if (v > -0.6 && v < press + 0.75) {
          const to = [el.x + 30, el.y + 90], from = [el.x + 200, el.y + 760], p = v < press ? eio((v + 0.6) / (press + 0.6)) : 1 - eio((v - press - 0.14) / 0.6), pr = v < press ? 0 : Math.sin(Math.PI * clamp((v - press) / 0.14)) * 8;
          const x = lerp(from[0], to[0], clamp(p)), y = lerp(from[1], to[1], clamp(p)) + pr; c.save(); c.globalAlpha *= clamp(p * 5) * clamp((press + 0.75 - v) * 5); c.translate(x, y + 100); c.scale(0.62, 0.62); c.rotate(-0.12); K.drawIcon(c, "hand-point", 0, PAL); c.restore(); } }
      },
      timer(el, u, ex) {
        place(el, u, ex, (st, v) => {
          const r = el.r; dieCut("circle", r * 2, r * 2, TINTS[el.tint] || "#fff", st);
          const prog = eio(clamp((v - 0.35) / el.cd)), n = Math.min(el.seconds, Math.floor(el.seconds * prog + 1e-6)), done = prog >= 1;
          c.save(); c.lineCap = "round";
          if (el.ring !== "bar") { c.strokeStyle = "rgba(38,54,74,0.12)"; c.lineWidth = 40; c.beginPath(); c.arc(0, 0, r - 56, 0, TAU); c.stroke(); if (prog > 0) { c.strokeStyle = PAL.a; c.beginPath(); c.arc(0, 0, r - 56, -Math.PI / 2, -Math.PI / 2 + TAU * prog); c.stroke(); } }
          else { c.fillStyle = "rgba(38,54,74,0.12)"; c.beginPath(); c.roundRect(-210, r - 130, 420, 44, 22); c.fill(); if (prog > 0) { c.fillStyle = PAL.a; c.beginPath(); c.roundRect(-210, r - 130, Math.max(44, 420 * prog), 44, 22); c.fill(); } }
          c.restore();
          const pop = done ? 1 + 0.12 * Math.sin(Math.PI * clamp((v - 0.35 - el.cd) / 0.35)) : 1; c.save(); c.translate(0, -30); c.scale(pop, pop); tx(String(n), 0, 0, el.numSize, PAL.a, 800); c.restore();
          if (el.unit) tx(el.unit, 0, 140, el.unitSize, PAL.ink, 700);
          if (st.ring >= 0) ring("circle", r * 2, r * 2, st.ring);
        });
      },
      note(el, u, ex) {
        place(el, u, ex, (st) => {
          const w = el.w, h = el.h, x0 = -w / 2, y0 = -h / 2, x1 = w / 2, y1 = h / 2, cut = 96;
          c.save(); c.shadowColor = "rgba(20,35,60,0.25)"; c.shadowBlur = 24 + 30 * st.lift; c.shadowOffsetY = 12 + 24 * st.lift; c.fillStyle = TINTS[el.tint] || "#fff0b8"; c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y0); c.lineTo(x1, y1 - cut); c.lineTo(x1 - cut, y1); c.lineTo(x0, y1); c.closePath(); c.fill(); c.restore();
          c.fillStyle = "rgba(0,0,0,0.12)"; c.beginPath(); c.moveTo(x1, y1 - cut); c.lineTo(x1 - cut, y1); c.lineTo(x1 - cut, y1 - cut); c.closePath(); c.fill();
          c.strokeStyle = "rgba(0,0,0,0.07)"; c.lineWidth = 3; for (let y = y0 + 220; y < y1 - 60; y += 66) { c.beginPath(); c.moveTo(x0 + 34, y); c.lineTo(x1 - 34, y); c.stroke(); }
          c.save(); c.translate(0, y0 + 6); c.rotate(-0.05); c.fillStyle = "rgba(255,255,255,0.6)"; c.strokeStyle = "rgba(0,0,0,0.12)"; c.lineWidth = 2; c.beginPath(); c.rect(-120, -34, 240, 64); c.fill(); c.stroke(); c.restore();
          if (st.ring >= 0) ring("card", el.w, el.h, st.ring);
        });
      },
      burst(el, u, ex) {
        place(el, u, ex, (st) => {
          const r = el.r, pts = 18; c.beginPath(); for (let i = 0; i < pts * 2; i++) { const a = (i * Math.PI) / pts, rad = i % 2 ? r * 0.9 : r; c.lineTo(Math.cos(a) * rad, Math.sin(a) * rad); } c.closePath();
          c.save(); c.shadowColor = "rgba(20,35,60,0.25)"; c.shadowBlur = 20 + 40 * st.lift; c.shadowOffsetY = 10 + 30 * st.lift; c.lineJoin = "round"; c.lineWidth = 30; c.strokeStyle = "#ffffff"; c.stroke(); c.fillStyle = "#ffffff"; c.fill(); c.restore();
          c.fillStyle = PAL.a; c.fill(); c.save(); c.clip(); const gr = c.createRadialGradient(0, -r * 0.4, 10, 0, 0, r); gr.addColorStop(0, "rgba(255,255,255,0.35)"); gr.addColorStop(1, "rgba(255,255,255,0)"); c.fillStyle = gr; c.fillRect(-r, -r, 2 * r, 2 * r); c.restore();
          if (st.ring >= 0) ring("circle", r * 2, r * 2, st.ring);
        });
      },
      sheet(el, u, ex) {
        place(el, u, ex, (st) => {
          c.save(); c.shadowColor = "rgba(20,35,60,0.25)"; c.shadowBlur = 60; c.shadowOffsetY = 24; c.fillStyle = "#ffffff"; c.beginPath(); c.roundRect(-el.w / 2, -el.h / 2, el.w, el.h, 100); c.fill(); c.restore();
          c.setLineDash([26, 22]); c.strokeStyle = "rgba(38,54,74,0.3)"; c.lineWidth = 6; c.lineCap = "round"; c.beginPath(); c.roundRect(-el.w / 2 + 32, -el.h / 2 + 32, el.w - 64, el.h - 64, 76); c.stroke(); c.setLineDash([]);
        });
      },
      tag(el, u, ex) {
        place(el, u, ex, (st) => {
          const TN = el.tone && K.TONES[el.tone], bgc = TN ? TN.bg : PAL.tag, fg = TN ? TN.fg : PAL.tagText;
          c.save(); c.shadowColor = "rgba(20,35,60,0.28)"; c.shadowBlur = 16; c.shadowOffsetY = 8; c.fillStyle = bgc; c.beginPath(); c.roundRect(-el.w / 2, -el.h / 2, el.w, el.h, 44); c.fill(); c.restore();
          c.strokeStyle = "rgba(255,255,255,0.9)"; c.lineWidth = 6; c.beginPath(); c.roundRect(-el.w / 2, -el.h / 2, el.w, el.h, 44); c.stroke();
          const ts = fitFont(el.title, el.ts, el.w - 60, 800);
          if (el.sub) { tx(el.title, 0, -el.h / 2 + 18 + el.ts * 0.62, ts, fg, 800); tx(el.sub, 0, el.h / 2 - 18 - el.ss * 0.62, fitFont(el.sub, el.ss, el.w - 60, 600), fg, 600); } else tx(el.title, 0, 2, ts, fg, 800);
        });
      },
      badge(el, u, ex) {
        place(el, u, ex, (st) => {
          const r = el.r; c.save(); c.shadowColor = "rgba(20,35,60,0.3)"; c.shadowBlur = 18; c.shadowOffsetY = 8; c.fillStyle = "#ffffff"; c.beginPath(); c.arc(0, 0, r, 0, TAU); c.fill(); c.restore();
          c.fillStyle = PAL.a; c.beginPath(); c.arc(0, 0, r * 0.84, 0, TAU); c.fill(); tx(el.n, 0, r * 0.06, r * (el.n.length > 1 ? 1.0 : 1.3), "#ffffff", 800);
        });
      },
      pill(el, u, ex) {
        place(el, u, ex, () => { c.save(); c.shadowColor = "rgba(20,35,60,0.25)"; c.shadowBlur = 14; c.shadowOffsetY = 8; c.fillStyle = "#ffffff"; c.beginPath(); c.roundRect(-el.w / 2 - 8, -el.h / 2 - 8, el.w + 16, el.h + 16, (el.h + 16) / 2); c.fill(); c.restore(); c.fillStyle = PAL.a; c.beginPath(); c.roundRect(-el.w / 2, -el.h / 2, el.w, el.h, el.h / 2); c.fill(); tx(el.text, 0, 3, el.size, "#ffffff", 800); });
      },
      text(el, u, ex) {
        place(el, u, ex, () => { const col = colOf(el.color); if (el.outline) { c.save(); c.shadowColor = "rgba(20,35,60,0.3)"; c.shadowBlur = 0; c.shadowOffsetY = 10; tx(el.text, 0, 0, el.size, col, el.weight || 800, "center", [PAL.ink, 16]); c.restore(); } else if (el.align === "left") tx(el.text, 0, 0, el.size, col, el.weight || 700, "left"); else tx(el.text, 0, 0, el.size, col, el.weight || 700); });
      },
      tick(el, u, ex) {
        place(el, u, ex, (st, v) => { c.fillStyle = "#3fae6a"; c.beginPath(); c.arc(0, 0, el.r, 0, TAU); c.fill(); c.strokeStyle = "#ffffff"; c.lineWidth = 6; c.stroke();
          const k = clamp(v * 3.5), P = [[-18, 2], [-5, 15], [19, -14]]; c.beginPath(); c.moveTo(P[0][0], P[0][1]);
          if (k <= 0.4) { const q = k / 0.4; c.lineTo(lerp(P[0][0], P[1][0], q), lerp(P[0][1], P[1][1], q)); } else { const q = (k - 0.4) / 0.6; c.lineTo(P[1][0], P[1][1]); c.lineTo(lerp(P[1][0], P[2][0], q), lerp(P[1][1], P[2][1], q)); }
          c.strokeStyle = "#ffffff"; c.lineWidth = 11; c.lineCap = "round"; c.lineJoin = "round"; c.stroke(); });
      },
    };
    // text elements are placed by their own x (left aligned ones start at x); everything else centred
    const drawShot = (sh, u, ex) => { for (const el of sh.els) (PAINT[el.k] || (() => {}))(el, u, ex); };

    // ---- progress widget ----
    function progress(sh, T) {
      const mode = S.progress || "bar"; if (mode === "none" || !sh.stepNo || !(K.LAYOUTS[sh.layout || "hero"] || {}).step) return;
      const lt = T - sh.t0, k = eio(lt / 0.5), a = (sh.stepNo - 1 + k) / NS, label = T_step(sh.stepNo), y = PROG.y, w = PROG.barW, x0 = 540 - w / 2, dark = PAL.ui === "#ffffff", track = dark ? "rgba(255,255,255,0.25)" : "rgba(38,54,74,0.16)";
      c.save();
      if (mode === "count") tx(`${sh.stepNo}/${NS}`, 540, y + 14, 52, PAL.ui, 800);
      else { tx(label, 540, y, 36, PAL.ui, 700);
        if (mode === "bar") { c.fillStyle = track; c.beginPath(); c.roundRect(x0, PROG.barY - 9, w, 18, 9); c.fill(); c.fillStyle = PAL.a; c.beginPath(); c.roundRect(x0, PROG.barY - 9, Math.max(18, w * a), 18, 9); c.fill(); }
        else for (let i = 0; i < NS; i++) { const x = 540 + (i - (NS - 1) / 2) * 46; c.fillStyle = i < sh.stepNo - 1 || (i === sh.stepNo - 1 && k > 0.5) ? PAL.a : track; c.beginPath(); c.arc(x, PROG.barY, i === sh.stepNo - 1 ? 14 : 11, 0, TAU); c.fill(); } }
      c.restore();
    }
    const T_step = (n) => T.step(n, NS);

    // ---- subtitles (same phrase logic as the sibling skills): lines.<key>.cap / en / hi, [word] = highlight ----
    const CAPS = M.CAP, TT = M.TT, PH = [];
    CAPS.forEach((cp, i) => {
      const plain = String(cp.text || "").replace(/[\[\]]/g, ""), arr = [...plain], chars = (TT.chars || [])[i];
      const timeAt = (idx) => (chars && chars.length === arr.length ? chars[Math.min(idx, arr.length - 1)] : cp.start + (idx / Math.max(1, arr.length)) * Math.max(0.3, cp.end - cp.start - 0.25));
      let list = cp.cap; if (!list) { list = []; let cur = ""; for (const w of plain.split(/\s+/)) { if (!w) continue; if ([...cur].length + [...w].length > (S.caption?.max || 26) && cur) { list.push(cur); cur = w; } else cur = cur ? cur + " " + w : w; } if (cur) list.push(cur); }
      const ens = Array.isArray(cp.en) ? cp.en : null; let cursor = 0;
      list.forEach((item, j) => { const [show, spoken] = Array.isArray(item) ? item : [item, item]; let idx = plain.indexOf(spoken, [...plain].slice(0, cursor).join("").length); if (idx < 0) idx = plain.indexOf(String(spoken).split(/\s+/)[0]); const ci = idx >= 0 ? [...plain.slice(0, idx)].length : cursor;
        PH.push({ th: show, en: ens ? ens[j] ?? "" : j === 0 ? cp.en || "" : "", s: Math.max(cp.start, timeAt(ci) - 0.05), e: cp.end, line: i, hi: cp.hi || [] }); if (idx >= 0) cursor = ci + [...spoken].length; });
    });
    PH.sort((a, b) => a.s - b.s); PH.forEach((p, i) => { const n = PH[i + 1]; if (n && (n.line === p.line || n.s - p.e < 0.6)) p.e = n.s; });
    const CAPO = { y: 1415, size: 56, ...(S.caption || {}) };
    function drawCaption(T) {
      if (vars.subtitles === false || window.__ST_NOSUBS || CAPO.show === false) return; const p = PH.find((q) => T >= q.s && T < q.e); if (!p) return;
      const cs = SH.find((x) => T >= x.t0 && T < x.t1); if (cs && cs.subs === false) return;
      const k = clamp((T - p.s) / 0.12), parts = []; let rest = p.th;
      while (rest) { let best = -1, bw = ""; for (const w of p.hi) { const q = w ? rest.indexOf(w) : -1; if (q >= 0 && (best < 0 || q < best)) { best = q; bw = w; } } if (best < 0) { parts.push([rest, false]); break; } if (best > 0) parts.push([rest.slice(0, best), false]); parts.push([bw, true]); rest = rest.slice(best + bw.length); }
      c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 0.35 + 0.65 * k; c.textBaseline = "middle"; c.textAlign = "left";
      let size = CAPO.size; c.font = `700 ${size}px ${FONT}`; let tw = parts.reduce((s, [q]) => s + c.measureText(q).width, 0); if (tw > 920) { size *= 920 / tw; c.font = `700 ${size}px ${FONT}`; tw = 920; }
      let x = 540 - tw / 2; const y = CAPO.y + (1 - k) * 5; c.lineJoin = "round"; c.lineWidth = 14; c.strokeStyle = PAL.capStroke;
      for (const [q] of parts) { c.strokeText(q, x, y); x += c.measureText(q).width; } x = 540 - tw / 2;
      for (const [q, h] of parts) { c.fillStyle = h ? PAL.hi : PAL.capFill; c.fillText(q, x, y); x += c.measureText(q).width; }
      if (CAPO.en !== false && p.en) { let es = 32; c.font = `600 ${es}px ${FONT}`; const ew = c.measureText(p.en).width; if (ew > 900) { es *= 900 / ew; c.font = `600 ${es}px ${FONT}`; } c.textAlign = "center"; c.lineWidth = 10; c.strokeStyle = PAL.capStroke; c.strokeText(p.en, 540, y + size * 0.95); c.fillStyle = PAL.capFill; c.globalAlpha *= 0.85; c.fillText(p.en, 540, y + size * 0.95); }
      c.restore();
    }

    // ---- one frame ----
    function draw(T) {
      let i = SH.findIndex((s) => T >= s.t0 && T < s.t1); if (i < 0) i = T < (SH[0]?.t0 ?? 0) ? 0 : SH.length - 1; const sh = SH[i];
      c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.globalCompositeOperation = "source-over"; c.drawImage(bg, 0, 0);
      if (!sh) return; const lt = T - sh.t0, z = 1 + 0.025 * clamp(lt / Math.max(1, sh.dur));
      c.save(); c.translate(540, 800); c.scale(z, z); c.translate(-540, -800);
      const prev = SH[i - 1];
      if (prev && lt < EXIT_T) drawShot(prev, prev.dur + lt, leave(prev.exitName, lt / EXIT_T));
      drawShot(sh, lt, null); c.restore();
      progress(sh, T); c.setTransform(1, 0, 0, 1, 0, 0); drawCaption(T);
    }
    const clock = { _t: 0, _q: false, get t() { return this._t; }, set t(v) { this._t = v; if (!this._q) { this._q = true; queueMicrotask(() => { this._q = false; draw(this._t); }); } } };
    tl.fromTo(clock, { t: 0 }, { t: TOTAL, duration: TOTAL, ease: "none", immediateRender: false }, 0);
    draw(0);
    if (document.fonts && document.fonts.load) Promise.all(["800 40px Kanit", "700 40px Kanit", "600 40px Kanit"].map((f) => document.fonts.load(f, "ทดสอบ 123"))).then(() => draw(clock._t)).catch(() => {});
    window.ST_DEBUG = { SH, PH, draw, PAL, steps };
    return { SH, TOTAL };
  }

  function boot(tl, SCENE, jsError) {
    const total = +document.querySelector("#root").dataset.duration, esc = (x) => String(x).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
    try {
      if (!SCENE || typeof SCENE !== "object") throw Object.assign(new Error("no SCENE"), { problems: ["scenes_js must be exactly one statement: const SCENE = { sheet: \"desk\", lines: {}, shots: { <shotId>: { layout: \"hero\", icon: \"hand\", title: \"...\" } } };" + (jsError ? " JavaScript error: " + jsError : "")] });
      const caps = window.CAPTIONS || [], shotIds = [...document.querySelectorAll("section[data-shot]")].map((s) => s.dataset.shot);
      const all = window.STV.validate(SCENE, caps, shotIds), errs = all.filter((p) => p.level === "error");
      all.filter((p) => p.level === "warn").forEach((p) => console.warn(`[sticker-explainer] ${p.path}: ${p.msg} (${p.fix || ""})`));
      if (errs.length) throw Object.assign(new Error("invalid SCENE"), { problems: errs });
      return build(tl, window.STV.expand(SCENE, shotIds, caps));
    } catch (e) {
      const list = e.problems || ["engine error: " + (e && e.message ? e.message : e)];
      const shown = list.slice(0, 4).map((p) => (typeof p === "string" ? `<p>${esc(p.slice(0, 520))}</p>` : `<p>${esc(p.path)}: ${esc(p.msg)}<i>fix: ${esc(String(p.fix || "").slice(0, 400))}</i></p>`)).join("");
      const d = document.createElement("div"); d.id = "sterr"; d.innerHTML = `<b>SCENE data error (${list.length}) - fix set_scenes</b>${shown}${list.length > 4 ? `<p>... and ${list.length - 4} more</p>` : ""}`;
      (document.querySelector("#chrome") || document.querySelector("#root")).appendChild(d); tl.to({}, { duration: total }, 0);
      console.error("sticker-explainer: " + list.map((p) => (typeof p === "string" ? p : `${p.path}: ${p.msg} (fix: ${p.fix})`)).join("\n")); return null;
    }
  }
  window.ST = { build, boot, enter, leave };
})(window.STK);
// genhaha:51a2907c7c1c
