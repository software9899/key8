// pp-kit.js — pen-plotter player: reads the SCENE data and paints one 1080×1920 canvas as a PURE FUNCTION of time.
//   PP.boot(tl, SCENE)   validate (pp-validate.js) → red error card, or expand + build. Used by index.html (local) and page.html (MCP).
//   PP.build(tl, S)      S = expanded scene (shots array in section order).
// Every item of a shot (a named drawing, a text, a path) becomes polylines (outline, then hatch fill), plotted one stroke at a time by one pen:
// pen travels up, lands (ink blob), draws, lifts. Item start = its `at` time spec ("@key:word" → the moment the word is spoken) or right after the
// previous item; the pen speed is fitted so each item ends before the next anchored item / the end of the shot. Finished strokes are cached on the
// sheet canvas (rebuilt on a backwards seek → identical frames). A new sheet slides in (paper feed) when a shot starts one.
(function (K) {
  const { W, H, TAU, clamp, lerp, smooth, easeIO, rng, hash, PENS, PAPERS, fillSpec, CAMS, hatch, wobble, order, textPolys, bbox, polyLen, spline, close, SHAPES } = K;
  const HOME = [1000, 150], FEED = 0.55, V0 = 2300, LIFT0 = 0.022;
  const KEYS_LABEL = new Set(["box", "circle", "measure"]);   // shapes that place `label` themselves

  // ---- time lookups (captions.js + timing.js) ----
  function lookups() {
    const CAP = window.CAPTIONS || [], TT = window.TTS_TIMING || {};
    const find = (key) => { const i = CAP.findIndex((c) => c.key === key); if (i < 0) throw new Error(`no line with key "${key}"`); return i; };
    const at = (key) => CAP[find(key)].start, end = (key) => CAP[find(key)].end;
    const atW = (key, word) => { const i = find(key), c = CAP[i], plain = String(c.text || "").replace(/[\[\]]/g, ""), idx = plain.indexOf(word); if (idx < 0) return c.start; const cps = [...plain.slice(0, idx)].length, ch = (TT.chars || [])[i]; return ch && ch.length === [...plain].length ? ch[cps] : c.start + (cps / [...plain].length) * Math.max(0.3, c.end - c.start - 0.25); };
    return { at, end, atW, CAP, TT };
  }

  function build(tl, S) {
    const stage = document.getElementById("stage");
    const mk = () => { const c = document.createElement("canvas"); c.width = W; c.height = H; return c; };
    const cv = mk(); cv.id = "pp-canvas"; stage.appendChild(cv);
    const out = cv.getContext("2d"), sheetCv = mk(), sctx = sheetCv.getContext("2d"), feedCv = mk(), fctx = feedCv.getContext("2d");
    const vars = (() => { try { return window.__hyperframes?.getVariables?.() || {}; } catch { return {}; } })();
    const M = lookups(), SEED = S.seed ?? 7, LW = S.lw ?? 2.6, AMP = S.wobble ?? 0.75;
    const penCol = (p) => PENS[p] || PENS.black;

    // ---- shot spans from <section data-shot> (the platform / tts retime them); sections may overlap → a shot ends where the next starts ----
    const secs = {};
    document.querySelectorAll("section[data-shot]").forEach((s) => { const t0 = parseFloat(s.dataset.start); secs[s.dataset.shot] = [t0, t0 + parseFloat(s.dataset.duration)]; });
    let T0 = 0;
    const SH = S.shots.map((sh, i) => { const r = secs[sh.id], o = { ...sh, i, t0: r ? r[0] : T0, t1: r ? r[1] : T0 + (sh.dur ?? 4) }; T0 = o.t1; return o; });
    SH.forEach((sh, i) => { if (SH[i + 1]) sh.t1 = SH[i + 1].t0; sh.dur = sh.t1 - sh.t0; });
    const TOTAL = parseFloat(document.getElementById("root").dataset.duration) || T0;
    if (SH.length) { const last = SH[SH.length - 1]; last.t1 = Math.max(last.t1, TOTAL); last.dur = last.t1 - last.t0; }

    const TS = (sh, v, def = 0) => {
      if (v == null) return def;
      if (typeof v === "number") return v;
      let s = String(v).trim(), off = 0;
      const m = s.match(/([+-]\d*\.?\d+)$/); if (m && s.length > m[1].length) { off = parseFloat(m[1]); s = s.slice(0, -m[1].length); }
      if (s === "end") return sh.dur + off;
      if (s === "start") return off;
      if (/^\d+(\.\d+)?%$/.test(s)) return (parseFloat(s) / 100) * sh.dur + off;
      if (s[0] === "@") { s = s.slice(1); try { if (s.endsWith(".end")) return M.end(s.slice(0, -4)) - sh.t0 + off; const [key, word] = s.split(":"); return (word ? M.atW(key, word) : M.at(key)) - sh.t0 + off; } catch (e) { console.warn(`[pen-plotter] shot ${sh.id}: ${e.message}`); return def; } }
      const n = parseFloat(s); return isNaN(n) ? def : n + off;
    };

    // ---- sheets: a shot starts a new sheet unless sheet: "keep" ----
    let sheetN = -1;
    SH.forEach((sh, i) => { sh.newSheet = i === 0 || sh.sheet !== "keep"; if (sh.newSheet) sheetN++; sh.sheet = sheetN; sh.feedT = sh.newSheet && i > 0 && (sh.feed || S.feed || "slide") !== "cut" ? FEED : 0; });
    const SHEETS = []; SH.forEach((sh) => { const k = sh.sheet; SHEETS[k] = SHEETS[k] || { t0: sh.t0, t1: sh.t1 }; SHEETS[k].t1 = sh.t1; });

    // ---- items → polylines (outline then hatch) with a pen each ----
    function parts(it, sh, R) {
      const pen = it.pen || sh.pen || S.pen || "black", accent = it.accent || sh.accent || S.accent || "red";
      let P = [];
      if (it.text != null) { const size = it.size ?? 84; P.push({ text: String(it.text), x: it.x ?? 540, y: it.y ?? 960, size, align: it.align, maxW: it.maxW, fill: size >= 90 ? "h" : null, main: true }); }
      else if (it.path) { const raw = Array.isArray(it.path[0] && it.path[0][0]) ? it.path : [it.path]; P.push({ p: raw.map((p) => (it.smooth ? spline(p, !!it.close, 8) : it.close ? close(p) : p)), fill: null, main: true }); }
      else if (it.draw && SHAPES[it.draw]) {
        const sp = SHAPES[it.draw], o = { ...it, x: it.x ?? 540, y: it.y ?? 960, s: it.s ?? 1 };
        P = sp.fn(o);
        if (sp.local) {
          const k = o.s, a = ((it.rot || 0) * Math.PI) / 180, c = Math.cos(a), s = Math.sin(a), fx = it.flip ? -1 : 1;
          const tf = ([x, y]) => { x *= fx; return [o.x + (x * c - y * s) * k, o.y + (x * s + y * c) * k]; };
          P = P.map((q) => (q.text != null ? { ...q, ...(() => { const [x, y] = tf([q.x, q.y]); return { x, y }; })(), size: q.size * k } : { ...q, p: q.p.map((pl) => pl.map(tf)) }));
        }
        if (it.label != null && !KEYS_LABEL.has(it.draw)) {
          const bb = bbox(P.filter((q) => q.p).flatMap((q) => q.p)), ls = it.labelSize ?? 46, above = it.labelPos === "above";
          if (isFinite(bb.x0)) P.push({ text: String(it.label), x: (bb.x0 + bb.x1) / 2, y: above ? bb.y0 - 24 - ls * 0.55 : bb.y1 + 24 + ls * 0.55, size: ls, align: "center", maxW: 600 });
        }
      }
      const outP = [];
      for (const q of P) {
        const pn = q.pen === "accent" ? accent : PENS[q.pen] ? q.pen : pen;
        let f = q.fill; if (q.main && it.fill !== undefined) f = it.fill; if (it.fill === "none") f = null;
        if (q.text != null) {
          const tp = textPolys(q.text, { x: q.x, y: q.y, size: q.size, align: q.align, maxW: q.maxW });
          outP.push({ polys: tp.polys, pen: pn, amp: Math.min(AMP, tp.size / 120), fills: fillSpec(f), sortOutline: true, text: true, size: tp.size });
        } else outP.push({ polys: q.p.filter((p) => p && p.length > 1), pen: pn, amp: AMP, fills: fillSpec(f), sortOutline: q.p.length > 3 });
      }
      return outP;
    }
    function strokesOf(it, sh, R, from) {
      const list = []; let q = from;
      for (const part of parts(it, sh, R)) {
        let polys = part.polys; if (part.sortOutline) polys = order(polys, q);
        for (const p of polys) { list.push({ pts: wobble(p, R, part.amp), pen: part.pen }); q = p[p.length - 1]; }
        if (part.fills) for (const fs of part.fills) {
          const gap = part.text ? Math.max(4, Math.min(fs.gap, part.size / 14)) : fs.gap;
          for (const seg of hatch(part.polys.filter((p) => p.length > 2), fs.ang, gap)) { list.push({ pts: wobble(seg, R, part.amp * 0.8, 9), pen: part.pen }); q = seg[1]; }
        }
      }
      list.forEach((s) => { s.len = polyLen(s.pts); }); return list.filter((s) => s.len > 0.5);
    }

    // ---- schedule ----
    const ST = [], WARN = [];
    SH.forEach((sh) => {
      const R = rng(SEED * 7919 + hash(sh.id)), speed = (sh.speed ?? S.speed ?? 1) * V0, start0 = sh.feedT ? sh.feedT + 0.08 : 0.15;
      const limitEnd = Math.max(start0 + 0.3, sh.dur - Math.min(0.7, sh.dur * 0.16));
      let pos = HOME.slice();
      const items = (sh.items || []).map((it, j) => ({ it, j, at: it.at != null ? Math.max(start0, TS(sh, it.at, start0)) : null }));
      // make the polylines now (needed for natural durations); travel is measured from where the previous item ends
      items.forEach((x) => { x.st = strokesOf(x.it, sh, rng(SEED * 31 + hash(sh.id + ":" + x.j)), pos); if (x.st.length) pos = x.st[x.st.length - 1].pts[x.st[x.st.length - 1].pts.length - 1]; });
      pos = HOME.slice();
      const natural = (x, from) => { let L = 0, tr = 0, q = from; x.st.forEach((s) => { L += s.len; tr += Math.hypot(s.pts[0][0] - q[0], s.pts[0][1] - q[1]); q = s.pts[s.pts.length - 1]; }); return x.it.dur ?? (L + tr / 5) / speed + x.st.length * LIFT0 * 2; };
      let cursor = start0; sh.sa = ST.length;
      for (let j = 0; j < items.length;) {
        let k = j + 1; while (k < items.length && items[k].at == null) k++;           // run = items[j..k)
        const runStart = Math.max(cursor, items[j].at ?? cursor), nextAt = k < items.length ? items[k].at - 0.1 : limitEnd, avail = Math.max(0.2, nextAt - runStart);
        let q = pos; const nat = items.slice(j, k).map((x) => { const d = natural(x, q); if (x.st.length) q = x.st[x.st.length - 1].pts[x.st[x.st.length - 1].pts.length - 1]; return d; });
        const sum = nat.reduce((a, b) => a + b, 0), f = sum > avail ? avail / sum : 1;
        if (sum > avail * 1.8 && avail < 1.2) WARN.push(`shot ${sh.id}: items ${j + 1}–${k} have ${avail.toFixed(1)} s to plot`);
        let t = runStart;
        for (let m = j; m < k; m++) {
          const x = items[m], dT = Math.max(0.12, nat[m - j] * f), n = x.st.length; if (!n) continue;
          let L = 0, tr = 0, qq = pos; x.st.forEach((s) => { L += s.len; tr += Math.hypot(s.pts[0][0] - qq[0], s.pts[0][1] - qq[1]); qq = s.pts[s.pts.length - 1]; });
          const lift = Math.min(LIFT0, (0.14 * dT) / n), drawT = Math.max(0.05, dT - lift * 2 * n), v = (L + tr / 5) / drawT;
          for (const s of x.st) {
            const trv = Math.hypot(s.pts[0][0] - pos[0], s.pts[0][1] - pos[1]) / (5 * v);
            Object.assign(s, { from: pos, mv0: sh.t0 + t, t0: sh.t0 + t + lift + trv + lift * 0.5, sheet: sh.sheet, shot: sh.i });
            s.t1 = s.t0 + s.len / v; t = s.t1 - sh.t0 + lift * 0.5; pos = s.pts[s.pts.length - 1]; ST.push(s);
          }
        }
        cursor = t + 0.05; j = k;
      }
      sh.sb = ST.length;
    });
    SHEETS.forEach((sh, k) => { sh.a = ST.findIndex((s) => s.sheet === k); if (sh.a < 0) sh.a = ST.length; let b = sh.a; while (b < ST.length && ST[b].sheet === k) b++; sh.b = b; });
    if (WARN.length) console.warn("[pen-plotter] " + WARN.join("\n"));

    // ---- paper ----
    const PAPER = PAPERS[S.paper] || PAPERS.cream, paper = mk();
    { const g = paper.getContext("2d"), r = rng(SEED * 13 + 7), [fr, fg, fb] = PAPER.fib; const lg = g.createLinearGradient(0, 0, W, H); lg.addColorStop(0, PAPER.a); lg.addColorStop(1, PAPER.b); g.fillStyle = lg; g.fillRect(0, 0, W, H);
      if (PAPER.grid) { g.strokeStyle = "rgba(70,120,190,0.16)"; g.lineWidth = 1.2; for (let x = 0; x <= W; x += PAPER.grid) { g.beginPath(); g.moveTo(x + 0.5, 0); g.lineTo(x + 0.5, H); g.stroke(); } for (let y = 20; y <= H; y += PAPER.grid) { g.beginPath(); g.moveTo(0, y + 0.5); g.lineTo(W, y + 0.5); g.stroke(); } }
      if (PAPER.dots) { g.fillStyle = "rgba(70,90,130,0.22)"; for (let x = 20; x < W; x += PAPER.dots) for (let y = 20; y < H; y += PAPER.dots) { g.beginPath(); g.arc(x, y, 1.8, 0, TAU); g.fill(); } }
      for (let i = 0; i < 2600; i++) { const x = r() * W, y = r() * H, a = r() * TAU, l = 6 + r() * 26; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + Math.cos(a + 0.6) * l * 0.5, y + Math.sin(a + 0.6) * l * 0.5, x + Math.cos(a) * l, y + Math.sin(a) * l); g.lineWidth = 0.6 + r() * 0.8; g.strokeStyle = r() > 0.5 ? `rgba(${fr},${fg},${fb},0.06)` : "rgba(255,255,255,0.18)"; g.stroke(); }
      for (let i = 0; i < 9000; i++) { g.fillStyle = `rgba(${fr - 30},${fg - 30},${fb - 20},${0.02 + r() * 0.05})`; g.fillRect(r() * W, r() * H, 1.4, 1.4); }
      if (S.frame) { g.strokeStyle = "rgba(60,90,150,0.35)"; g.lineWidth = 2; g.strokeRect(70, 210, W - 140, 1380); [[44, 170], [W - 44, 170], [44, 1630], [W - 44, 1630]].forEach(([x, y]) => { g.beginPath(); g.moveTo(x - 20, y); g.lineTo(x + 20, y); g.moveTo(x, y - 20); g.lineTo(x, y + 20); g.stroke(); g.beginPath(); g.arc(x, y, 10, 0, TAU); g.stroke(); }); }
      const vg = g.createRadialGradient(540, 900, 600, 540, 960, 1250); vg.addColorStop(0, "rgba(0,0,0,0)"); vg.addColorStop(1, `rgba(60,40,20,${PAPER.vig})`); g.fillStyle = vg; g.fillRect(0, 0, W, H); }

    // ---- ink ----
    function inkStroke(ctx, s, upto) {
      const p = s.pts, col = penCol(s.pen); ctx.strokeStyle = col; ctx.globalAlpha = 0.9; ctx.lineWidth = LW; ctx.lineCap = "round"; ctx.lineJoin = "round";
      ctx.beginPath(); ctx.moveTo(p[0][0], p[0][1]); let d = 0, end = p[0];
      for (let i = 1; i < p.length; i++) { const sl = Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]); if (d + sl >= upto) { const t = (upto - d) / (sl || 1); end = [p[i - 1][0] + (p[i][0] - p[i - 1][0]) * t, p[i - 1][1] + (p[i][1] - p[i - 1][1]) * t]; ctx.lineTo(end[0], end[1]); break; } d += sl; ctx.lineTo(p[i][0], p[i][1]); end = p[i]; }
      ctx.stroke();
      ctx.fillStyle = col; ctx.globalAlpha = 0.36; ctx.beginPath(); ctx.arc(p[0][0], p[0][1], LW * 0.95, 0, TAU); ctx.fill();   // ink pools where the pen lands / lifts
      if (upto >= s.len - 0.5) { ctx.beginPath(); ctx.arc(end[0], end[1], LW * 0.85, 0, TAU); ctx.fill(); }
      ctx.globalAlpha = 1; return end;
    }
    const firstAfter = (T) => { let lo = 0, hi = ST.length - 1, idx = ST.length; while (lo <= hi) { const m = (lo + hi) >> 1; if (ST[m].t1 > T) { idx = m; hi = m - 1; } else lo = m + 1; } return idx; };
    const cache = { sheet: -1, n: 0 }, feedKey = { sheet: -1 };
    function sheetUpTo(k, T) {
      const sh = SHEETS[k], done = clamp(firstAfter(T), sh.a, sh.b);
      if (cache.sheet !== k || cache.n > done) { sctx.globalCompositeOperation = "source-over"; sctx.drawImage(paper, 0, 0); cache.sheet = k; cache.n = sh.a; }
      sctx.globalCompositeOperation = "multiply"; for (; cache.n < done; cache.n++) inkStroke(sctx, ST[cache.n], ST[cache.n].len); sctx.globalCompositeOperation = "source-over";
    }
    function sheetFinal(k) {
      if (feedKey.sheet === k) return feedCv;
      fctx.globalCompositeOperation = "source-over"; fctx.drawImage(paper, 0, 0); fctx.globalCompositeOperation = "multiply";
      for (let n = SHEETS[k].a; n < SHEETS[k].b; n++) inkStroke(fctx, ST[n], ST[n].len);
      fctx.globalCompositeOperation = "source-over"; feedKey.sheet = k; return feedCv;
    }
    function penAt(T, sh) {
      if (sh.sa === sh.sb) return { x: HOME[0], y: HOME[1], down: 0, pen: sh.pen || S.pen || "black" };
      const idx = clamp(firstAfter(T), sh.sa, sh.sb);
      if (idx >= sh.sb) { const l = ST[sh.sb - 1], e = l.pts[l.pts.length - 1], k = smooth((T - l.t1) / 0.6); return { x: lerp(e[0], HOME[0], k), y: lerp(e[1], HOME[1], k), down: 0, pen: l.pen }; }
      const s = ST[idx];
      if (T >= s.t0) return { down: 1, pen: s.pen, cur: s, drawn: ((T - s.t0) / Math.max(1e-4, s.t1 - s.t0)) * s.len };
      const k = clamp((T - s.mv0) / Math.max(1e-3, s.t0 - s.mv0)), sm = smooth(k);
      return { x: lerp(s.from[0], s.pts[0][0], sm), y: lerp(s.from[1], s.pts[0][1], sm), down: k > 0.85 ? (k - 0.85) / 0.15 : 0, pen: s.pen };
    }
    // machine: "full" (gantry rail + head + pen, default) · "pen" (only the pen, no rail or head block) · "none" (no machine at all, the ink just appears as it is drawn). carriage:false = "none".
    const MACHINE = S.carriage === false ? "none" : S.machine || "full";
    function carriage(ctx, x, y, down, pen) {
      if (MACHINE === "none") return;
      const lift = (1 - down) * 16, full = MACHINE !== "pen";
      if (full) {
        ctx.fillStyle = "rgba(40,30,20,0.13)"; ctx.fillRect(0, y - 62, W, 30);
        const bg = ctx.createLinearGradient(0, y - 120, 0, y - 86); bg.addColorStop(0, "#d9dde2"); bg.addColorStop(0.5, "#aeb4bb"); bg.addColorStop(1, "#7f868e"); ctx.fillStyle = bg; ctx.fillRect(-10, y - 120, W + 20, 34);
        ctx.fillStyle = "rgba(0,0,0,0.25)"; ctx.fillRect(-10, y - 88, W + 20, 3);
        [[-6, 46], [W - 40, 46]].forEach(([bx, bw]) => { ctx.fillStyle = "#2b2d33"; ctx.beginPath(); ctx.roundRect(bx, y - 132, bw, 58, 8); ctx.fill(); });
      }
      ctx.fillStyle = "rgba(40,30,20,0.18)"; ctx.beginPath(); ctx.ellipse(x + 10 + lift * 0.6, y + 6, 18 + lift * 0.4, 7, 0, 0, TAU); ctx.fill();
      if (full) {
        ctx.fillStyle = "#2b2d33"; ctx.beginPath(); ctx.roundRect(x - 52, y - 150, 104, 82, 12); ctx.fill();
        ctx.fillStyle = "#3d4048"; ctx.beginPath(); ctx.roundRect(x - 40, y - 140, 80, 22, 6); ctx.fill();
      }
      ctx.fillStyle = "#e9eaec"; ctx.beginPath(); ctx.roundRect(x - 13, y - 112 - lift, 26, 84, 8); ctx.fill();
      ctx.fillStyle = penCol(pen); ctx.beginPath(); ctx.roundRect(x - 13, y - 112 - lift, 26, 26, 8); ctx.fill();
      ctx.fillStyle = "#cfd2d6"; ctx.beginPath(); ctx.moveTo(x - 10, y - 30 - lift); ctx.lineTo(x + 10, y - 30 - lift); ctx.lineTo(x + 2, y - 4 - lift); ctx.lineTo(x - 2, y - 4 - lift); ctx.closePath(); ctx.fill();
      ctx.fillStyle = penCol(pen); ctx.beginPath(); ctx.arc(x, y - 3 - lift, 3, 0, TAU); ctx.fill();
    }

    // ---- camera: shot cam (preset or { from, to }) or a slow drift over the whole sheet ----
    SH.forEach((sh) => {
      const c = typeof sh.cam === "object" && sh.cam ? sh.cam : sh.cam ? CAMS[sh.cam] || CAMS.drift : null, d = { x: 540, y: 960, z: 1 };
      if (!c) { const st = SHEETS[sh.sheet]; sh.camAt = (T) => ({ x: 540, y: 960, z: 1 + 0.035 * clamp((T - st.t0) / Math.max(1, st.t1 - st.t0)) }); return; }
      const f = { ...d, ...(c.from || {}) }, t = { ...d, ...(c.to || c.from || {}) };
      sh.camAt = (T) => { const k = easeIO((T - sh.t0) / Math.max(0.1, sh.dur)); return { x: lerp(f.x, t.x, k), y: lerp(f.y, t.y, k), z: lerp(f.z, t.z, k) }; };
    });

    // ---- subtitles: phrases of each line (lines.<key>.cap or split at spaces), [word] / hi words in gold ----
    const CAPS = M.CAP, TT = M.TT, PH = [];
    CAPS.forEach((c, i) => {
      const plain = String(c.text || "").replace(/[\[\]]/g, ""), arr = [...plain], chars = (TT.chars || [])[i];
      const timeAt = (idx) => (chars && chars.length === arr.length ? chars[Math.min(idx, arr.length - 1)] : c.start + (idx / Math.max(1, arr.length)) * Math.max(0.3, c.end - c.start - 0.25));
      let list = c.cap;
      if (!list) { list = []; let cur = ""; for (const w of plain.split(/\s+/)) { if (!w) continue; if ([...cur].length + [...w].length > (S.caption?.max || 26) && cur) { list.push(cur); cur = w; } else cur = cur ? cur + " " + w : w; } if (cur) list.push(cur); }
      const ens = Array.isArray(c.en) ? c.en : null; let cursor = 0;
      list.forEach((item, j) => {
        const [show, spoken] = Array.isArray(item) ? item : [item, item];
        let idx = plain.indexOf(spoken, [...plain].slice(0, cursor).join("").length); if (idx < 0) idx = plain.indexOf(String(spoken).split(/\s+/)[0]);
        const ci = idx >= 0 ? [...plain.slice(0, idx)].length : cursor;
        PH.push({ th: show, en: ens ? ens[j] ?? "" : j === 0 ? c.en || "" : "", s: Math.max(c.start, timeAt(ci) - 0.05), e: c.end, line: i, hi: c.hi || [] });
        if (idx >= 0) cursor = ci + [...spoken].length;
      });
    });
    PH.sort((a, b) => a.s - b.s); PH.forEach((p, i) => { const n = PH[i + 1]; if (n && (n.line === p.line || n.s - p.e < 0.6)) p.e = n.s; });
    const CAPO = { y: 1410, size: 56, ...(S.caption || {}) }, INK = "#1c1d26", GOLD = "#c8900a", FONT = "'IBM Plex Sans Thai', sans-serif";
    function drawCaption(ctx, T) {
      if (vars.subtitles === false || CAPO.show === false || window.__PP_NOSUBS) return;   // __PP_NOSUBS: set by `pen-plotter cover` for a subtitle-free cover frame
      const p = PH.find((q) => T >= q.s && T < q.e); if (!p) return;
      const cs = SH.find((x) => T >= x.t0 && T < x.t1); if (cs && cs.subs === false) return;
      const k = clamp((T - p.s) / 0.12), parts = []; let rest = p.th;
      while (rest) { let best = -1, bw = ""; for (const w of p.hi) { const q = w ? rest.indexOf(w) : -1; if (q >= 0 && (best < 0 || q < best)) { best = q; bw = w; } } if (best < 0) { parts.push([rest, false]); break; } if (best > 0) parts.push([rest.slice(0, best), false]); parts.push([bw, true]); rest = rest.slice(best + bw.length); }
      ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 0.35 + 0.65 * k; ctx.textBaseline = "middle"; ctx.textAlign = "left";
      let size = CAPO.size; ctx.font = `700 ${size}px ${FONT}`; let tw = parts.reduce((s, [q]) => s + ctx.measureText(q).width, 0); if (tw > 940) { size *= 940 / tw; ctx.font = `700 ${size}px ${FONT}`; tw = 940; }
      let x = 540 - tw / 2; const y = CAPO.y + (1 - k) * 5;
      ctx.lineJoin = "round"; ctx.lineWidth = 14; ctx.strokeStyle = PAPER.a;
      for (const [q] of parts) { ctx.strokeText(q, x, y); x += ctx.measureText(q).width; }
      x = 540 - tw / 2;
      for (const [q, h] of parts) { ctx.fillStyle = h ? GOLD : INK; ctx.fillText(q, x, y); if (h) { ctx.lineWidth = 1.4; ctx.strokeStyle = "rgba(60,40,0,0.7)"; ctx.strokeText(q, x, y); } x += ctx.measureText(q).width; }
      if (CAPO.en !== false && p.en) { let es = 32; ctx.font = `600 ${es}px ${FONT}`; const ew = ctx.measureText(p.en).width; if (ew > 900) { es *= 900 / ew; ctx.font = `600 ${es}px ${FONT}`; } ctx.textAlign = "center"; ctx.lineWidth = 10; ctx.strokeStyle = PAPER.a; ctx.strokeText(p.en, 540, y + size * 0.95); ctx.fillStyle = "rgba(28,29,38,0.78)"; ctx.fillText(p.en, 540, y + size * 0.95); }
      ctx.restore();
    }

    // ---- one frame ----
    function draw(T) {
      let i = SH.findIndex((s) => T >= s.t0 && T < s.t1); if (i < 0) i = T < (SH[0]?.t0 ?? 0) ? 0 : SH.length - 1;
      const sh = SH[i];
      out.setTransform(1, 0, 0, 1, 0, 0); out.globalAlpha = 1; out.globalCompositeOperation = "source-over"; out.fillStyle = "#26221d"; out.fillRect(0, 0, W, H);
      if (!sh) return;
      const c = sh.camAt(T); out.setTransform(c.z, 0, 0, c.z, 540 - c.z * c.x, 960 - c.z * c.y);
      sheetUpTo(sh.sheet, T);
      const lt = T - sh.t0, feeding = sh.feedT && lt < sh.feedT;
      if (feeding) {
        const k = easeIO(lt / sh.feedT), prev = sheetFinal(sh.sheet - 1);
        out.drawImage(prev, 0, -k * H); out.drawImage(sheetCv, 0, H * (1 - k));
        out.fillStyle = "rgba(30,20,10,0.25)"; out.fillRect(0, H * (1 - k) - 6, W, 6);
      } else out.drawImage(sheetCv, 0, 0);
      const st = feeding ? { x: HOME[0], y: HOME[1], down: 0, pen: penAt(T, sh).pen } : penAt(T, sh);
      let px = st.x, py = st.y;
      if (st.cur) { out.globalCompositeOperation = "multiply"; const e = inkStroke(out, st.cur, Math.max(0.1, st.drawn)); out.globalCompositeOperation = "source-over"; px = e[0]; py = e[1]; }
      carriage(out, px, py, st.down, st.pen);
      out.setTransform(1, 0, 0, 1, 0, 0);
      drawCaption(out, T);
    }

    // HyperFrames seeks the timeline ~1,300 times per snapshot: redraw ONCE per batch of seeks (a microtask after the synchronous seek loop,
    // before the capture) instead of on every seek — without it a preview took 38 s in software mode (docs/58, docs/60)
    const clock = { _t: 0, _q: false, get t() { return this._t; }, set t(v) { this._t = v; if (!this._q) { this._q = true; queueMicrotask(() => { this._q = false; draw(this._t); }); } } };
    tl.fromTo(clock, { t: 0 }, { t: TOTAL, duration: TOTAL, ease: "none", immediateRender: false }, 0);
    draw(0);
    if (document.fonts && document.fonts.load) Promise.all(["700 40px 'IBM Plex Sans Thai'", "600 40px 'IBM Plex Sans Thai'"].map((f) => document.fonts.load(f, "ทดสอบ"))).then(() => draw(clock._t)).catch(() => {});
    window.PP_DEBUG = { SH, ST, SHEETS, PH, draw, warnings: WARN };
    return { SH, ST, TOTAL };
  }

  // validate → red card, or build. `jsError`: a syntax error caught while the SCENE script ran (MCP page).
  function boot(tl, SCENE, jsError) {
    const total = +document.querySelector("#root").dataset.duration;
    const esc = (x) => String(x).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
    try {
      if (!SCENE || typeof SCENE !== "object") throw Object.assign(new Error("no SCENE"), { problems: ["scenes_js must be exactly one statement: const SCENE = { paper: \"cream\", lines: {}, shots: { <shotId>: { items: [ { draw: \"sun\", x: 540, y: 700, s: 1.5 } ] } } };" + (jsError ? " JavaScript error: " + jsError : "")] });
      const caps = window.CAPTIONS || [], shotIds = [...document.querySelectorAll("section[data-shot]")].map((s) => s.dataset.shot);
      const all = window.PPV.validate(SCENE, caps, shotIds), errs = all.filter((p) => p.level === "error");
      all.filter((p) => p.level === "warn").forEach((p) => console.warn(`[pen-plotter] ${p.path}: ${p.msg} (${p.fix || ""})`));
      if (errs.length) throw Object.assign(new Error("invalid SCENE"), { problems: errs });
      return build(tl, window.PPV.expand(SCENE, shotIds, caps));
    } catch (e) {
      const list = e.problems || ["engine error: " + (e && e.message ? e.message : e)];
      const shown = list.slice(0, 4).map((p) => (typeof p === "string" ? `<p>${esc(p.slice(0, 520))}</p>` : `<p>${esc(p.path)}: ${esc(p.msg)}<i>fix: ${esc(String(p.fix || "").slice(0, 400))}</i></p>`)).join("");
      const d = document.createElement("div"); d.id = "pperr";
      d.innerHTML = `<b>SCENE data error (${list.length}) - fix set_scenes</b>${shown}${list.length > 4 ? `<p>… and ${list.length - 4} more</p>` : ""}`;
      (document.querySelector("#chrome") || document.querySelector("#root")).appendChild(d);
      tl.to({}, { duration: total }, 0);
      console.error("pen-plotter: " + list.map((p) => (typeof p === "string" ? p : `${p.path}: ${p.msg} (fix: ${p.fix})`)).join("\n"));
      return null;
    }
  }
  window.PP = { build, boot, HOME, FEED };
})(window.PPK);
// genhaha:8a088b49e74b
