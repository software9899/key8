// wc-kit.js — woodcut player: reads the SCENE data and builds one SVG woodblock print per shot (9:16, SVG only, GSAP timeline).
//   WC.boot(tl, SCENE, jsError)   validate (wc-validate.js) -> red error card, or expand + build. Used by index.html (local) and page.html (MCP).
//   WC.build(tl, S)               S = expanded scene (shots array in section order).
// Each shot = one printed plate: an ink block with a ragged edge inside a fixed paper margin; the picture is knife cuts in the paper ("cut") colour, plus at most ONE accent plate
// printed on carved light with a small mis-registration. Items are pieces (wc-pieces.js) or carved text; scene types (wc-types.js) turn a few parameters into items.
// Cheap by design: flat fills only — no filter / blur / mix-blend / mask / clip-path / css animation; only transforms + opacity are tweened; everything is a pure function
// of the timeline (seeded rng, no Math.random / Date). Style grammar after the LemoLab style prompts (MIT) bundled in sarpstar/cinecode; code written from scratch.
(function (K) {
  const NS = "http://www.w3.org/2000/svg", { W, H, BLOCK, r1, mulberry, esc, hash } = K;
  const { x0: BX0, x1: BX1, y0: BY0, y1: BY1, cx: CX, cy: CY } = BLOCK;
  const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
  const mix = (a, b, t) => { const p = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)); const A = p(a), B = p(b); return "#" + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, "0")).join(""); };

  // ---- time lookups (captions.js + timing.js) ----
  function lookups() {
    const CAP = window.CAPTIONS || [], TT = window.TTS_TIMING || {};
    const find = (key) => { const i = CAP.findIndex((c) => c.key === key); if (i < 0) throw new Error(`no line with key "${key}"`); return i; };
    const at = (key) => CAP[find(key)].start, end = (key) => CAP[find(key)].end;
    const atW = (key, word) => { const i = find(key), c = CAP[i], pl = String(c.text || "").replace(/[\[\]]/g, ""), idx = pl.indexOf(word); if (idx < 0) return c.start; const cps = [...pl.slice(0, idx)].length, ch = (TT.chars || [])[i]; return ch && ch.length === [...pl].length ? ch[cps] : c.start + (cps / [...pl].length) * Math.max(0.3, c.end - c.start - 0.25); };
    return { at, end, atW, CAP, TT };
  }

  function build(tl, S) {
    const stage = document.getElementById("stage"), vars = (() => { try { return window.__hyperframes?.getVariables?.() || {}; } catch { return {}; } })();
    const pal = K.PALETTES[S.palette || "ink"] || K.PALETTES.ink, M = lookups(), SEED = S.seed ?? 5, GRAIN = mix(pal.block, pal.cut, 0.1);
    const svg = document.createElementNS(NS, "svg");
    svg.setAttribute("width", W); svg.setAttribute("height", H); svg.setAttribute("viewBox", `0 0 ${W} ${H}`); svg.setAttribute("data-layout-allow-overflow", "");

    // ---- shot spans from <section data-shot> (the platform / the voice retime them); sections may overlap -> a shot ends where the next starts ----
    const secs = {};
    document.querySelectorAll("section[data-shot]").forEach((s) => { const t0 = parseFloat(s.dataset.start); secs[s.dataset.shot] = [t0, t0 + parseFloat(s.dataset.duration)]; });
    let T0 = 0;
    const SH = S.shots.map((sh, i) => { const r = secs[sh.id], o = { ...sh, i, t0: r ? r[0] : T0, t1: r ? r[1] : T0 + (sh.dur ?? 4.2) }; T0 = o.t1; return o; });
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
      if (s[0] === "@") { s = s.slice(1); try { if (s.endsWith(".end")) return M.end(s.slice(0, -4)) - sh.t0 + off; const [key, word] = s.split(":"); return (word ? M.atW(key, word) : M.at(key)) - sh.t0 + off; } catch (e) { console.warn(`[woodcut] shot ${sh.id}: ${e.message}`); return def; } }
      const n = parseFloat(s); return isNaN(n) ? def : n + off;
    };

    // ---- items of a shot: the type's own, the title, then the shot's pieces; painted far -> near by z, then in list order ----
    const itemsOf = (sh) => {
      const TY = K.TYPES[sh.type || "free"] || K.TYPES.free, list = [...(TY.plan(sh) || [])];
      if (sh.title) list.push({ text: sh.title, x: 540, y: sh.titleY ?? 420, size: sh.titleSize ?? 150, reg: true });
      list.push(...(sh.pieces || []));
      list.forEach((it, i) => { it._i = i; it._z = it.z ?? (it.text != null ? 10 : (K.PIECES[it.draw] || {}).z ?? 6); });
      return list;
    };

    const shotG = [];
    SH.forEach((sh, si) => {
      const els = [], items = itemsOf(sh), n = Math.max(1, items.length), step = clamp((sh.dur - 2.0) / n, 0.07, 0.24);
      items.forEach((it) => {
        const at = TS(sh, it.at, 0.1 + it._i * step), t0 = sh.t0 + Math.max(0, at);
        if (it.text != null) {
          const ls = String(it.text).split("\n"), maxW = it.maxW ?? 860;
          let size = it.size ?? 84; const wid = Math.max(...ls.map((l) => K.textW(l, size))); if (wid > maxW) size *= maxW / wid;
          const col = it.color === "accent" ? pal.accent : it.color === "block" ? pal.block : pal.cut, x = it.x ?? 540, y = it.y ?? 700, al = it.align || "center", anc = al === "left" ? "start" : al === "right" ? "end" : "middle";
          const txt = (fill, dx, dy) => ls.map((l, k) => `<text x="${r1(x + dx)}" y="${r1(y + dy + k * size * 1.18)}" data-layout-allow-overlap text-anchor="${anc}" font-family="Kanit, sans-serif" font-weight="${it.weight ?? 800}" font-size="${r1(size)}" fill="${fill}" stroke="${pal.block}" stroke-width="${r1(size * 0.07)}" stroke-linejoin="round" paint-order="stroke">${esc(l)}</text>`).join("");
          els.push({ z: it._z, i: it._i, s: `<g>${it.reg && col === pal.cut ? txt(pal.accent, 7, 5) : ""}${txt(col, 0, 0)}</g>`, t: t0, d: 0.35, mode: "pop", ox: x, oy: y - size * 0.3 });
          return;
        }
        const P = K.PIECES[it.draw]; if (!P) return;
        const R = mulberry(hash(`${SEED}:${si}:${it._i}:${it.draw}`)), out = [], c = K.makeCtx({ x: it.x ?? 540, y: it.y ?? 900, s: it.s ?? 1, f: it.flip ? -1 : 1 }, pal, R, out);
        P.draw(c, it);
        out.forEach((o) => els.push({ z: it._z, i: it._i, s: o.svg, t: t0 + o.t, d: o.d, mode: o.mode, ox: o.ox, oy: o.oy }));
      });
      els.sort((a, b) => a.z - b.z || a.i - b.i);

      // ------------- mount -------------
      const g = document.createElementNS(NS, "g"); g.setAttribute("id", `wc-${sh.id}`);
      const cam = document.createElementNS(NS, "g"); cam.setAttribute("id", `wcam-${sh.id}`);
      g.insertAdjacentHTML("beforeend", `<path d="${K.ragged(BX0 - 8, BY0 - 8, BX1 + 8, BY1 + 8, mulberry(si * 71 + 5), 9, 22)}" fill="${pal.block}"/>`);
      const rg = mulberry(si * 53 + 9); let grain = "";   // wood grain streaks + ink specks: static print texture (not camera-driven)
      for (let i = 0; i < 38; i++) { const x = BX0 + rg() * (BX1 - BX0), y0 = BY0 + rg() * 200; grain += `<path d="M${r1(x)} ${r1(y0)}C${r1(x + (rg() - 0.5) * 30)} ${r1(y0 + 300)} ${r1(x + (rg() - 0.5) * 30)} ${r1(y0 + 700)} ${r1(x + (rg() - 0.5) * 24)} ${r1(Math.min(BY1, y0 + 800 + rg() * 200))}" fill="none" stroke="${GRAIN}" stroke-width="${r1(1 + rg() * 2.2)}" opacity="${r1(0.35 + rg() * 0.4)}"/>`; }
      g.insertAdjacentHTML("beforeend", grain);
      g.appendChild(cam);
      const groups = {}; [...new Set(els.map((e) => e.z))].sort((a, b) => a - b).forEach((z) => { const d = document.createElementNS(NS, "g"); d.setAttribute("data-z", z); cam.appendChild(d); groups[z] = d; });
      els.forEach((e, k) => groups[e.z].insertAdjacentHTML("beforeend", `<g data-el="${k}">${e.s}</g>`));
      svg.appendChild(g);
      let specks = ""; for (let i = 0; i < 150; i++) specks += `<circle cx="${r1(BX0 + rg() * (BX1 - BX0))}" cy="${r1(BY0 + rg() * (BY1 - BY0))}" r="${r1(0.7 + rg() * 1.5)}" fill="${pal.cut}" opacity="${r1(0.3 + rg() * 0.4)}"/>`;
      g.insertAdjacentHTML("beforeend", specks);
      shotG.push(g);

      gsap.set(g, { opacity: 0 });
      tl.set(g, { opacity: 1 }, sh.t0); tl.set(g, { opacity: 0 }, sh.t1);
      // every cut is a new impression: two frames of mis-registration; `shake` = a damped jolt
      const cc = typeof sh.cam === "object" && sh.cam ? sh.cam : K.CAMS[sh.cam || "drift"] || K.CAMS.drift;
      if (cc.shake) {
        const seq = [[16, -10], [-11, 7], [7, -5], [-4, 2], [0, 0]]; gsap.set(g, { x: 0, y: 0 });
        seq.forEach(([x, y], k) => tl.fromTo(g, { x: k ? seq[k - 1][0] : 0, y: k ? seq[k - 1][1] : 0 }, { x, y, duration: 0.07 + k * 0.02, ease: "none", immediateRender: false }, sh.t0 + [0, 0.07, 0.16, 0.27, 0.4][k]));
      } else { tl.set(g, { x: 8, y: -5 }, sh.t0); tl.set(g, { x: 0, y: 0 }, sh.t0 + 0.07); }
      const sS = cc.s || [1, 1], sX = cc.x || [0, 0], sY = cc.y || [0, 0];
      gsap.set(cam, { svgOrigin: `${CX} ${CY}`, scale: sS[0], x: sX[0], y: sY[0] });
      tl.fromTo(cam, { scale: sS[0], x: sX[0], y: sY[0] }, { scale: sS[1], x: sX[1], y: sY[1], duration: sh.dur, ease: cc.ease || "power1.inOut", immediateRender: true }, sh.t0);
      if (cc.par) Object.entries(groups).forEach(([z, d]) => { const dx = cc.par * (30 + 13 * +z); gsap.set(d, { x: -dx / 2 }); tl.fromTo(d, { x: -dx / 2 }, { x: dx / 2, duration: sh.dur, ease: "none", immediateRender: true }, sh.t0); });

      const nodes = cam.querySelectorAll("[data-el]");
      els.forEach((e, k) => {
        const nd = nodes[k], org = `${r1(e.ox)} ${r1(e.oy)}`;
        if (e.mode === "pop") tl.fromTo(nd, { opacity: 0, scale: 0.6, svgOrigin: org }, { opacity: 1, scale: 1, duration: e.d, ease: "power2.out", immediateRender: true }, e.t);
        else if (e.mode === "rise") tl.fromTo(nd, { opacity: 0, scaleY: 0.01, svgOrigin: org }, { opacity: 1, scaleY: 1, duration: e.d, ease: "power3.out", immediateRender: true }, e.t);
        else if (e.mode === "fade") tl.fromTo(nd, { opacity: 0 }, { opacity: 1, duration: e.d, ease: "none", immediateRender: true }, e.t);
        else tl.fromTo(nd, { opacity: 0, scale: 0.04, svgOrigin: org }, { opacity: 1, scale: 1, duration: e.d, ease: "power2.out", immediateRender: true }, e.t);
      });
    });

    // ---- paper margin: a frame with a ragged hole, ON TOP of the camera (nothing needs clipping); fibres only on the paper ----
    const rf = mulberry(4242), hole = K.ragged(BX0, BY0, BX1, BY1, rf, 6, 24);
    let fib = ""; for (let i = 0, k = 0; i < 420 && k < 4000; k++) { const x = rf() * W, y = rf() * H; if (x > BX0 - 12 && x < BX1 + 12 && y > BY0 - 12 && y < BY1 + 12) continue; i++; const a = rf() * Math.PI, len = 10 + rf() * 34; fib += `<path d="M${r1(x)} ${r1(y)}l${r1(Math.cos(a) * len)} ${r1(Math.sin(a) * len)}" stroke="${pal.fiber}" stroke-width="${r1(0.8 + rf())}" opacity="${r1(0.12 + rf() * 0.2)}"/>`; }
    svg.insertAdjacentHTML("beforeend", `<path d="M0 0H${W}V${H}H0Z${hole}" fill="${pal.margin}" fill-rule="evenodd"/>${fib}`);
    stage.appendChild(svg);
    document.documentElement.style.setProperty("--wc-margin", pal.margin); document.documentElement.style.setProperty("--wc-sub", pal.sub); document.documentElement.style.setProperty("--wc-hi", pal.hi);

    // ---- subtitles: phrases of each line (lines.<key>.cap or split at spaces), [word] / hi words in the accent colour ----
    const CAPO = { y: 1372, size: 54, max: 24, ...(S.caption || {}) }, host = document.getElementById("captions"), PH = [];
    if (host && !window.__NOSUBS && vars.subtitles !== false && CAPO.show !== false) {
      M.CAP.forEach((c, i) => {
        const plain = String(c.text || "").replace(/[\[\]]/g, ""), arr = [...plain], chars = (M.TT.chars || [])[i];
        const timeAt = (idx) => (chars && chars.length === arr.length ? chars[Math.min(idx, arr.length - 1)] : c.start + (idx / Math.max(1, arr.length)) * Math.max(0.3, c.end - c.start - 0.25));
        let list = c.cap;
        if (!list) { list = []; let cur = ""; for (const w of plain.split(/\s+/)) { if (!w) continue; if ([...cur].length + [...w].length > CAPO.max && cur) { list.push(cur); cur = w; } else cur = cur ? cur + " " + w : w; } if (cur) list.push(cur); }
        const ens = Array.isArray(c.en) ? c.en : null; let cursor = 0;
        list.forEach((item, j) => {
          const [show, spoken] = Array.isArray(item) ? item : [item, item];
          let idx = plain.indexOf(spoken, [...plain].slice(0, cursor).join("").length); if (idx < 0) idx = plain.indexOf(String(spoken).split(/\s+/)[0]);
          const ci = idx >= 0 ? [...plain.slice(0, idx)].length : cursor;
          PH.push({ th: show, en: ens ? ens[j] ?? "" : j === 0 ? c.en || "" : "", s: Math.max(c.start, timeAt(ci) - 0.05), e: c.end, line: i, hi: c.hi || [] });
          if (idx >= 0) cursor = ci + [...spoken].length;
        });
      });
      PH.sort((a, b) => a.s - b.s); PH.forEach((p, i) => { const nx = PH[i + 1]; if (nx && (nx.line === p.line || nx.s - p.e < 0.6)) p.e = nx.s; });
      PH.forEach((p) => {
        const sh = SH.find((x) => p.s >= x.t0 && p.s < x.t1); if (sh && sh.subs === false) return;
        const parts = []; let rest = p.th;
        while (rest) { let best = -1, bw = ""; for (const w of p.hi) { const q = w ? rest.indexOf(w) : -1; if (q >= 0 && (best < 0 || q < best)) { best = q; bw = w; } } if (best < 0) { parts.push([rest, false]); break; } if (best > 0) parts.push([rest.slice(0, best), false]); parts.push([bw, true]); rest = rest.slice(best + bw.length); }
        const d = document.createElement("div"); d.className = "wcsub"; d.style.top = (CAPO.en !== false && p.en ? CAPO.y - 44 : CAPO.y) + "px"; d.style.fontSize = CAPO.size + "px";
        d.innerHTML = `<div class="th">${parts.map(([q, h]) => (h ? `<span class="hi">${esc(q)}</span>` : esc(q))).join("")}</div>${CAPO.en !== false && p.en ? `<div class="en">${esc(p.en)}</div>` : ""}`;
        host.appendChild(d);
        tl.fromTo(d, { opacity: 0, y: 8 }, { opacity: 1, y: 0, duration: 0.12, ease: "power2.out", immediateRender: true }, p.s);
        tl.set(d, { opacity: 0 }, p.e);
      });
    }
    window.WC_DEBUG = { SH, PH, palette: S.palette || "ink", pal };
    return { SH, TOTAL };
  }

  // validate -> red card, or build. `jsError`: a syntax error caught while the SCENE script ran (MCP page).
  function boot(tl, SCENE, jsError) {
    const total = +document.querySelector("#root").dataset.duration, esc2 = (x) => String(x).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
    const card = (list) => {
      if (document.getElementById("wcerr")) return;
      const shown = list.slice(0, 4).map((p) => (typeof p === "string" ? `<p>${esc2(p.slice(0, 520))}</p>` : `<p>${esc2(p.path)}: ${esc2(p.msg)}<i>fix: ${esc2(String(p.fix || "").slice(0, 400))}</i></p>`)).join("");
      const d = document.createElement("div"); d.id = "wcerr";
      d.innerHTML = `<b>SCENE data error (${list.length}) - fix set_scenes</b>${shown}${list.length > 4 ? `<p>… and ${list.length - 4} more</p>` : ""}`;
      (document.querySelector("#chrome") || document.querySelector("#root")).appendChild(d);
      tl.to({}, { duration: total }, 0);
      window.WC_DEBUG = { error: true };
      console.error("woodcut: " + list.map((p) => (typeof p === "string" ? p : `${p.path}: ${p.msg} (fix: ${p.fix})`)).join("\n"));
    };
    try {
      if (!SCENE || typeof SCENE !== "object") throw Object.assign(new Error("no SCENE"), { problems: ["scenes_js must be exactly one statement: const SCENE = { palette: \"ink\", lines: {}, shots: { <shotId>: { type: \"landscape\", sky: \"moon\", ground: \"hills\", pieces: [ { draw: \"pine\", x: 300, y: 1050 } ] } } };" + (jsError ? " JavaScript error: " + jsError : "")] });
      const caps = window.CAPTIONS || [], shotIds = [...document.querySelectorAll("section[data-shot]")].map((s) => s.dataset.shot);
      const all = window.WCV.validate(SCENE, caps, shotIds), errs = all.filter((p) => p.level === "error");
      all.filter((p) => p.level === "warn").forEach((p) => console.warn(`[woodcut] ${p.path}: ${p.msg} (${p.fix || ""})`));
      if (errs.length) throw Object.assign(new Error("invalid SCENE"), { problems: errs });
      return build(tl, window.WCV.expand(SCENE, shotIds, caps));
    } catch (e) {
      card(e.problems || ["engine error: " + (e && e.message ? e.message : e)]);
      return null;
    }
  }
  window.WC = { build, boot };
})(window.WCK);
// genhaha:60dfda321e59
