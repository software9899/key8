// kc-kit.js — Kinetic-cards engine (classic script; GSAP + Motion only; no WebGL, no images, no CDN). Config-driven: you write a SCENES array + captions.js, no per-shot code.
// Every word on screen arrives at the moment it is SPOKEN (atW = per-character times from `kinetic voice`) → the words ARE the subtitles (works with sound off).
// One SCENES array draws in BOTH shapes: 9:16 (1080×1920) and 16:9 (1920×1080). The shape is read from <div id="root" data-width data-height>:
//   portrait  type centred, safe area y 250–1520 and nothing right of x 960 below y 900, small spoken line at y ≈ 1400
//   landscape type LEFT-aligned and larger, lists in 2 columns, summary = title on the left + cards on the right, safe area x 90–1830 / y 60–1000, spoken line at y ≈ 860
//
//   <script src="engine/validate.js"></script><script src="engine/motion.js"></script><script src="engine/kc-kit.js"></script>   (+ engine/kc.css, look.css; <body class="theme-kc">)
//   KCards(tl, M, SCENES, { order:["K","K","C","C","O","O"], palette:{O:"#ff6a1f"}, deco:"dots", push:true, flashColor, sub:true })    K black · C cream · O orange
//
// One <section id="sc-<shot>" data-shot="<shot>"> per scene (empty; `kinetic voice` retimes it) — the kit draws the card inside #stage and wipes it in at the section start.
//
// SCENES = [ scene, … ]  (scene i ↔ shot i of captions.js; every scene ≥ 2.5 s)
//   common   shot:"id"  type  bg?:"K|C|O" (override the rotation)  deco?:"dots|stripes|none"  wipe?:"down|up|left|right|cut"  push?:false
//            fx?:[{ key, tok, do:"flash|shake|black", off?:0, dur?:0.5 }]   blackout?:{ key, after?:0.5 }  (hard cut to black, stays black)
//   opener   lines:[{ key, rows:[row…], split?:true, bg?:"O" }]       giant words slam in one by one; split = row 1 from the left, row 2 from the right
//   punch    lines:[{ key, rows:[row…], hit?:false, bg? }]            key phrase / verdict: rows with an *accent* word are huge, other rows small; the accent flashes + shakes
//   number   key, tok, to, from?:0, suffix?:"%", label?, labelTok?, meter?:"battery|bar", dur?:1.4, low?:"#ff3b30"   one number counting (up or down) when `tok` is spoken
//   list     style:"bubble|steps", lines:[{ key, items:[item…] }]     items appear one by one as they are spoken and stay (bubble = incoming messages, steps = 1 2 3 badges)
//   summary  title?, items:[{ t, key, tok? }]                         card of N rows, all dim; the row being spoken lights up (accent), finished rows stay outlined
//   row / item = "text" | { t, a?, size?, tok?, cap? } · text syntax: words split on spaces, `*accent*` (or `*two words*`), `shown|spoken` = the shown word is tied to a different
//   spoken substring. Every shown word must be a substring of the SPOKEN chunk text. anims: slam left right drop rise pop spin
// Text widths use a Kanit ExtraBold advance table (below), so rows are fitted to the safe width exactly; another font needs a new table.
(function () {
  window.KCards = function (tl, M, SCENES, opts = {}) {
    const { at, atW, S, D, ends, CAP } = M, $ = (s) => document.querySelector(s);
    const ROOT = $("#root"), W = +ROOT.dataset.width || 1080, H = +ROOT.dataset.height || 1920, WIDE = W > H;
    document.body.classList.add(WIDE ? "wide" : "tall");
    const P = Object.assign({ K: "#0d0d0d", C: "#f4ecd8", O: "#ff6a1f", R: "#ff3b30" }, opts.palette || {});
    const ORDER = opts.order || ["K", "K", "C", "C", "O", "O"];
    const rgba = (h, a) => { const n = parseInt(h.slice(1), 16); return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`; };
    const THEME = {
      K: { bg: P.K, fg: P.C, acc: P.O, ink: P.K, dot: rgba(P.C, 0.07) },
      C: { bg: P.C, fg: P.K, acc: P.O, ink: P.C, dot: rgba(P.K, 0.08) },
      O: { bg: P.O, fg: P.K, acc: P.C, ink: P.O, dot: rgba(P.K, 0.1) },
    };
    // ---------- layout: the only place where the two shapes differ ----------
    const LY = WIDE ? {
      x0: 140, yc: 450, maxH: 650, maxW: () => 1560,              // content block y 125–775; the spoken line sits at y 860, the progress rail at y 990 (safe: y 60–1000, x 90–1830)
      open: 520, accent: 520, support: 240, labelW: 1300, labelY: 150, numY: 450, numSize: 400, numW: 1300, meterY: 735, meterW: 1000,
      listBub: 640, listStp: 560, stepBub: 230, stepStp: 220, stepCap: 330, listSpan: 560, listYc: 440, bubMax: 150, sumStep: 190, sumSpan: 620, sumW: 920, sumFit: 840, titleSize: 300,
      subTop: 850, railY: 990, railX: 140, railW: 1640, ctrX: 1690, ctrY: 82,
    } : {
      x0: 540, yc: 830, maxH: 1010, maxW: (y) => (y > 830 ? 810 : 940),   // content block y 325–1335; spoken line at y 1385, rail at y 1362 (safe: y 250–1520, nothing right of x 960 below y 900)
      open: 340, accent: 400, support: 190, labelW: 810, labelY: 470, numY: 800, numSize: 470, numW: 800, meterY: 1180, meterW: 640,
      listBub: 700, listStp: 600, stepBub: 280, stepStp: 260, stepCap: 340, listSpan: 720, listYc: 830, bubMax: 128, sumStep: 230, sumSpan: 800, sumW: 800, sumFit: 700, titleSize: 88,
      subTop: 1385, railY: 1362, railX: 140, railW: 800, ctrX: 90, ctrY: 262,
    };
    // Kanit ExtraBold advance widths (em/100), measured with canvas measureText: Thai U+0E01…U+0E5B (combining marks = 0), digits 0–9, "%", other Latin ≈ 0.62 em
    const TH = [64, 62, 63, 64, 64, 64, 60, 58, 63, 62, 63, 96, 97, 67, 67, 62, 64, 100, 96, 66, 67, 64, 64, 56, 64, 65, 65, 66, 66, 75, 75, 67, 64, 64, 51, 64, 61, 67, 54, 66, 67, 63, 63, 75, 61, 65, 61, 33, 0, 46, 46, 0, 0, 0, 0, 0, 0, 0, 45, 45, 45, 45, 65, 34, 63, 34, 32, 33, 46, 66, 0, 0, 0, 0, 0, 0, 0, 0, 59, 61, 63, 73, 66, 61, 61, 64, 85, 62, 75, 92, 116], DG = [67, 38, 53, 54, 55, 53, 60, 50, 62, 60];
    const UNIT = (ch) => { const u = ch.codePointAt(0); return u >= 0x0e01 && u <= 0x0e5b ? TH[u - 0x0e01] / 100 : u >= 48 && u <= 57 ? DG[u - 48] / 100 : ch === "%" ? 0.79 : /[A-Za-z]/.test(ch) ? 0.62 : 0.3; };
    const GAP = 0.28;                                                                 // em between words of a row (kc.css .kr gap)
    const wid = (s) => [...s].reduce((a, c) => a + UNIT(c), 0);
    const em = (words) => words.reduce((a, w) => a + wid(w.t), 0) + GAP * (words.length - 1);
    const fit = (words, maxW) => maxW / em(words);

    const ANIM = {
      slam: (el, t) => tl.fromTo(el, { opacity: 0, scale: 3.4, rotation: -7 }, { opacity: 1, scale: 1, rotation: 0, duration: 0.26, ease: "back.out(1.8)" }, t),
      left: (el, t) => tl.fromTo(el, { opacity: 0, x: -760 }, { opacity: 1, x: 0, duration: 0.34, ease: "power3.out" }, t),
      right: (el, t) => tl.fromTo(el, { opacity: 0, x: 760 }, { opacity: 1, x: 0, duration: 0.34, ease: "power3.out" }, t),
      drop: (el, t) => tl.fromTo(el, { opacity: 0, y: -620 }, { opacity: 1, y: 0, duration: 0.55, ease: "bounce.out" }, t),
      rise: (el, t) => tl.fromTo(el, { opacity: 0, y: 200 }, { opacity: 1, y: 0, duration: 0.36, ease: "power3.out" }, t),
      pop: (el, t) => tl.fromTo(el, { opacity: 0, scale: 0.15 }, { opacity: 1, scale: 1, duration: 0.34, ease: "back.out(3)" }, t),
      spin: (el, t) => tl.fromTo(el, { opacity: 0, rotation: -100, scale: 0.4 }, { opacity: 1, rotation: 0, scale: 1, duration: 0.4, ease: "back.out(1.6)" }, t),
    };
    const mk = (cls, tag = "div") => { const e = document.createElement(tag); e.className = cls; return e; };
    // a number driven by a property setter (GSAP calls it on every seek; onUpdate would not be called)
    const live = (fn, t0, dur, from, to, ease = "power2.out") => { let v = from; const o = {}; Object.defineProperty(o, "v", { get: () => v, set: (x) => { v = x; fn(x); }, enumerable: true }); tl.fromTo(o, { v: from }, { v: to, duration: dur, ease }, t0); };

    // "อย่า *หันหลัง* 40%|สี่สิบเปอร์เซ็นต์" → [{ t, tok, acc }]
    const parse = (spec) => {
      const o = typeof spec === "string" ? { t: spec } : spec || { t: "" }, out = [];
      for (const m of String(o.t || "").trim().match(/\*[^*]+\*|\S+/g) || []) {
        const acc = m[0] === "*", parts = (acc ? m.slice(1, -1) : m).split(/\s+/);
        for (const p of parts) { const [t, tok] = p.split("|"); out.push({ t, tok: tok || t, acc, a: o.a }); }
      }
      if (o.tok) out.forEach((w) => (w.tok = o.tok));
      return { words: out, size: o.size, a: o.a };
    };
    const VAL = window.KCValidate ? window.KCValidate(SCENES, M, { parse }) : SCENES.map(() => true);

    // ---------- shared pieces ----------
    const layer = $("#stage") || ROOT;
    const fl = mk("kfl"); fl.id = "kc-fl"; ROOT.appendChild(fl);
    const blk = mk("kblk"); blk.id = "kc-blk"; ROOT.appendChild(blk);
    tl.set(fl, { opacity: 0 }, 0); tl.set(blk, { opacity: 0 }, 0);
    const flash = (t, a = 0.85, color) => { if (color) fl.style.background = color; tl.fromTo(fl, { opacity: 0 }, { keyframes: [{ opacity: a, duration: 0.04 }, { opacity: 0.1, duration: 0.07 }, { opacity: a * 0.7, duration: 0.04 }, { opacity: 0, duration: 0.3 }] }, t); };
    const shake = (el, t, amp = 18) => tl.fromTo(el, { x: 0 }, { keyframes: [amp, -amp, amp * 0.7, -amp * 0.6, amp * 0.3, 0].map((x) => ({ x, duration: 0.05 })) }, t);

    // rows stacked around yc → [{ y, size }]; rows with their own `size` keep it; the rest are fitted to the safe width
    const stack = (rows, yc) => {
      let ys = rows.map(() => yc), sizes = [];
      for (let pass = 0; pass < 3; pass++) {
        sizes = rows.map((r, i) => r.size || Math.min(r.base, fit(r.words, LY.maxW(ys[i]))));
        let total = sizes.reduce((a, s) => a + s * 1.12, 0) + 14 * (rows.length - 1);
        if (total > LY.maxH) { const k = LY.maxH / total; sizes = sizes.map((s) => s * k); total = LY.maxH; }
        let y = yc - total / 2; ys = sizes.map((s) => { const c = y + (s * 1.12) / 2; y += s * 1.12 + 14; return c; });
      }
      return rows.map((r, i) => ({ y: Math.round(ys[i]), size: Math.round(sizes[i]) }));
    };
    const rowEl = (g, y, size) => { const r = mk("kr"); r.style.top = `${y}px`; r.style.fontSize = `${size}px`; if (WIDE) r.style.left = `${LY.x0}px`; g.appendChild(r); return r; };
    // a plain label (title, caption of a number) timed to the scene or to a spoken token, not to a word of its own
    const label = (g, text, y, maxSize, color, t, maxW = LY.labelW) => { const r = parse(text), size = Math.min(maxSize, fit(r.words, maxW)), row = rowEl(g, y, size);
      r.words.forEach((w) => { const s = mk("kw", "span"); s.textContent = w.t; s.style.color = color; s.style.opacity = 0; row.appendChild(s); ANIM.rise(s, t); }); return row; };
    const drawRow = (g, row, y, size, th, key, defA, delay = 0) => {
      const r = rowEl(g, y, size);
      return row.words.map((w) => { const s = mk("kw", "span"); s.textContent = w.t; s.style.color = w.acc ? th.acc : th.fg; s.style.opacity = 0; r.appendChild(s);
        const t = atW(key, w.tok) + delay; (ANIM[w.a || defA(w)] || ANIM.slam)(s, t); return { el: s, t, acc: w.acc }; });
    };

    // ---------- scene types ----------
    const TYPES = {
      // giant words slam in one by one; several lines (= caption chunks) replace each other inside the same card
      opener(c, sc, th) {
        sc.lines.forEach((ln, li) => {
          const lth = ln.bg ? THEME[ln.bg] : th, g = mk("kg"); c.in.appendChild(g);
          const rows = ln.rows.map(parse).map((r) => ({ ...r, base: LY.open })), lay = stack(rows, LY.yc);
          rows.forEach((r, i) => { const split = ln.split && i < 2 && (WIDE || lay[i].y < 900);
            drawRow(g, r, lay[i].y, lay[i].size, lth, ln.key, () => (split ? (i === 0 ? "left" : "right") : "slam")); });
          group(c, sc, ln, li, g, lth);
        });
      },
      // verdict / key phrase: accent rows huge, support rows small; accent hits with flash + shake
      punch(c, sc, th) {
        sc.lines.forEach((ln, li) => {
          const lth = ln.bg ? THEME[ln.bg] : th, g = mk("kg"); c.in.appendChild(g);
          const rows = ln.rows.map(parse).map((r) => ({ ...r, base: r.words.some((w) => w.acc) ? LY.accent : LY.support })), lay = stack(rows, LY.yc);
          rows.forEach((r, i) => { const w = drawRow(g, r, lay[i].y, lay[i].size, lth, ln.key, (x) => (x.acc ? "slam" : "rise"));
            if (ln.hit !== false && sc.hit !== false) w.filter((x) => x.acc).forEach((x) => { flash(x.t, 0.5, sc.flashColor || opts.flashColor); shake(c.in, x.t + 0.2, 14); }); });
          group(c, sc, ln, li, g, lth);
        });
      },
      // one number counting up/down while it is spoken, optional meter (battery / bar)
      number(c, sc, th) {
        const g = mk("kg"); c.in.appendChild(g);
        const from = sc.from ?? 0, to = sc.to, suf = sc.suffix ?? "", t0 = atW(sc.key, sc.tok ?? ""), dur = sc.dur ?? 1.4, fmt = (v) => `${Math.round(v)}${suf}`;
        if (sc.label) label(g, sc.label, LY.labelY, 110, th.fg, sc.labelTok ? atW(sc.key, sc.labelTok) : S(sc.shot) + 0.25);
        const size = Math.min(sc.size || LY.numSize, LY.numW / wid(fmt(Math.max(Math.abs(from), Math.abs(to))))), n = mk("kw kn", "span"), r = rowEl(g, LY.numY, size);
        n.style.color = th.fg; n.textContent = fmt(from); r.appendChild(n);
        const tIn = Math.min(t0 - 0.05, S(sc.shot) + 0.3);   // the number (and meter) are on screen from the start of the scene, counting begins when `tok` is spoken
        tl.fromTo(n, { opacity: 0, scale: 0.3 }, { opacity: 1, scale: 1, duration: 0.3, ease: "back.out(2.4)" }, tIn);
        let fillSet = () => {};
        if (sc.meter) { const m = mk("kmeter" + (sc.meter === "battery" ? " bat" : "")), f = mk("kfill"); m.style.borderColor = th.fg; m.appendChild(f); if (sc.meter === "battery") { const nub = mk("knub"); nub.style.background = th.fg; m.appendChild(nub); } g.appendChild(m);
          m.style.top = `${sc.meterY || LY.meterY}px`; m.style.width = `${LY.meterW}px`; m.style.left = WIDE ? `${LY.x0}px` : "50%"; m.style.marginLeft = WIDE ? "0" : `${-LY.meterW / 2}px`;
          const hi = Math.max(Math.abs(from), Math.abs(to)) || 1; f.style.background = th.acc;
          fillSet = (v) => { f.style.width = `${Math.max(0, (v / hi) * 100)}%`; f.style.background = v <= (sc.lowAt ?? 20) ? (sc.low || P.R) : th.acc; };
          tl.fromTo(m, { opacity: 0, y: 120 }, { opacity: 1, y: 0, duration: 0.4, ease: "power3.out" }, Math.min(t0 - 0.2, S(sc.shot) + 0.4)); }
        live((v) => { n.textContent = fmt(v); fillSet(v); }, t0, dur, from, to);
        const tEnd = t0 + dur;
        tl.fromTo(n, { scale: 1 }, { scale: 1.14, duration: 0.14, ease: "power2.out", yoyo: true, repeat: 1 }, tEnd);
        tl.to(n, { color: sc.endColor || (sc.meter ? sc.low || P.R : th.acc), duration: 0.12 }, tEnd - 0.1);
      },
      // items appear one by one with the voice and stay: message bubbles or numbered steps. item = "text" | { t, cap?, capTok? } — `cap` = small line above the item
      // (e.g. "ข้อความแรก"), spoken before the item; the bubble itself pops ~0.4 s before its first word and its words fill in as they are spoken.
      // Landscape: 3+ items go into 2 columns (left column first).
      list(c, sc, th) {
        const g = mk("kg"); c.in.appendChild(g);
        const items = sc.lines.flatMap((ln) => ln.items.map((it) => ({ key: ln.key, row: parse(it), cap: it.cap, capTok: it.capTok }))), N = items.length, bub = (sc.style || "bubble") === "bubble";
        const hasCap = items.some((it) => it.cap), cols = WIDE && N > 2 ? 2 : 1, perCol = Math.ceil(N / cols);
        let step = hasCap ? LY.stepCap : bub ? LY.stepBub : LY.stepStp; if (perCol > 1) step = Math.min(step, LY.listSpan / (perCol - 1));
        const y0 = LY.listYc - ((perCol - 1) * step) / 2, colX = cols === 2 ? [LY.x0, 1000] : [WIDE ? LY.x0 : 90];
        items.forEach((it, i) => {
          const col = Math.floor(i / perCol), y = y0 + (i % perCol) * step, item = mk("kitem " + (bub ? "bub" : "stp") + (hasCap ? " hascap" : "")); item.style.top = `${y}px`; item.style.left = `${colX[col]}px`; g.appendChild(item);
          const tFirst = atW(it.key, it.row.words[0].tok), tCap = it.cap ? atW(it.key, it.capTok || it.cap) : null, tBox = tCap != null ? Math.max(tCap + 0.2, tFirst - 0.4) : Math.max(at(it.key), tFirst - 0.4);
          if (it.cap) { const cp = mk("kcap"); cp.textContent = it.cap; cp.style.color = rgba(th.fg, 0.62); item.appendChild(cp); ANIM.rise(cp, tCap); }
          const row = mk("kirow"); item.appendChild(row);
          const box = mk("kbox"); row.appendChild(box);
          const size = Math.min(bub ? LY.bubMax : 130, fit(it.row.words, bub ? LY.listBub : LY.listStp));
          box.style.fontSize = `${size}px`;
          if (bub) { box.style.background = th.fg; box.style.color = th.ink; tl.fromTo(box, { opacity: 0, scale: 0.4, x: -80 }, { opacity: 1, scale: 1, x: 0, duration: 0.3, ease: "back.out(2.2)" }, tBox); }
          else { const b = mk("kbadge"); b.textContent = i + 1; b.style.background = th.acc; b.style.color = th.ink; row.insertBefore(b, box); tl.fromTo(b, { opacity: 0, scale: 0.2 }, { opacity: 1, scale: 1, duration: 0.3, ease: "back.out(3)" }, tBox); }
          it.row.words.forEach((w) => { const s = mk("kw", "span"); s.textContent = w.t; s.style.color = bub ? (w.acc ? th.acc : th.ink) : (w.acc ? th.acc : th.fg); s.style.opacity = 0; box.appendChild(s);
            ANIM[w.a || (bub ? "pop" : "rise")](s, atW(it.key, w.tok)); });
          if (sc.buzz !== false && bub) shake(c.in, tBox, 10);
        });
        if (sc.title) label(g, sc.title, WIDE ? 130 : 330, 90, th.acc, S(sc.shot) + 0.2);
      },
      // summary card: every row visible and dim; the row being spoken lights up, finished rows stay outlined. Landscape: the title is a giant word on the left, cards stack on the right.
      summary(c, sc, th) {
        const g = mk("kg"), N = sc.items.length; c.in.appendChild(g);
        const step = N > 1 ? Math.min(LY.sumStep, LY.sumSpan / (N - 1)) : 0, span = (N - 1) * step;
        const y0 = WIDE ? LY.yc - span / 2 : LY.yc - span / 2 + (sc.title ? 60 : 0), cardX = WIDE ? (sc.title ? 880 : 500) : 140;
        if (sc.title) { if (WIDE) label(g, sc.title, LY.yc, LY.titleSize, th.acc, S(sc.shot) + 0.2, 640); else label(g, sc.title, y0 - 190, LY.titleSize, th.acc, S(sc.shot) + 0.2); }
        const dim = rgba(th.fg === P.C ? P.C : P.K, 0.3), cards = sc.items.map((it, i) => {
          const row = parse(it.t), key = it.key, card = mk("ksum"); card.style.top = `${y0 + i * step}px`; card.style.left = `${cardX}px`; card.style.width = `${LY.sumW}px`; card.style.fontSize = `${Math.min(100, fit(row.words, LY.sumFit))}px`;
          card.textContent = row.words.map((w) => w.t).join(" "); card.style.color = dim; card.style.borderColor = dim; card.style.background = rgba(th.fg, 0); g.appendChild(card);
          tl.fromTo(card, { opacity: 0, y: 70 }, { opacity: 1, y: 0, duration: 0.32, ease: "power3.out" }, S(sc.shot) + 0.2 + i * 0.1);
          return { card, t: atW(key, it.tok || row.words[0].tok) - 0.05 };
        });
        cards.forEach(({ card, t }, i) => {
          tl.to(card, { backgroundColor: th.acc, borderColor: th.acc, color: th.ink, scale: 1.06, duration: 0.18, ease: "back.out(2)" }, t);
          const next = cards[i + 1] ? cards[i + 1].t : null;
          tl.to(card, { backgroundColor: rgba(th.fg, 0), borderColor: th.fg, color: th.fg, scale: 1, duration: 0.2 }, next != null ? next : Math.min(ends(sc.shot) - 0.3, t + 1.6));
        });
      },
    };
    // a second/third caption line replaces the previous group; the card background can change with it
    const group = (c, sc, ln, li, g, lth) => {
      const lines = sc.lines, t = at(ln.key) - 0.08;
      if (li > 0) { tl.set(g, { opacity: 0 }, 0); tl.set(g, { opacity: 1 }, t); if (ln.bg) tl.to(c, { backgroundColor: lth.bg, duration: 0.25 }, t - 0.05); }
      if (li + 1 < lines.length) tl.fromTo(g, { opacity: 1, scale: 1, y: 0 }, { opacity: 0, scale: 0.86, y: -70, duration: 0.2, ease: "power2.in" }, at(lines[li + 1].key) - 0.3);
    };

    // ---------- chrome of every card: the spoken line (sound-off subtitles), a progress rail, a scene counter ----------
    const LANG = document.documentElement.lang || "th", seg = new Intl.Segmenter(LANG, { granularity: "word" });
    const glyphs = (s) => [...s].filter((ch) => !/[ัิ-ฺ็-๎]/.test(ch)).length;
    const pieces = (s) => { const raw = []; for (const { segment, isWordLike } of seg.segment(s)) { if (!isWordLike && raw.length) raw[raw.length - 1] += segment; else raw.push(segment); }
      const out = []; let cur = ""; for (const p of raw) { cur += p; if (/\s$/.test(p) || glyphs(cur) >= 3) { out.push(cur); cur = ""; } } if (cur) { if (out.length) out[out.length - 1] += cur; else out.push(cur); } return out; };
    const chrome = (c, sc, th, i, n, t0, t1) => {
      const ctr = mk("kctr"); ctr.textContent = `${String(i + 1).padStart(2, "0")} / ${String(n).padStart(2, "0")}`; ctr.style.color = rgba(th.fg, 0.5); ctr.style.left = `${LY.ctrX}px`; ctr.style.top = `${LY.ctrY}px`; c.appendChild(ctr); tl.set(ctr, { opacity: 0 }, t1 - 0.02);
      const rail = mk("krail"); rail.style.cssText = `left:${LY.railX}px;top:${LY.railY}px;width:${LY.railW}px;background:${rgba(th.fg, 0.16)}`; const fillr = mk("krailf"); fillr.style.background = th.acc; rail.appendChild(fillr); c.appendChild(rail);
      tl.fromTo(fillr, { scaleX: 0 }, { scaleX: 1, duration: Math.max(0.5, t1 - t0), ease: "none" }, t0);
      if (opts.sub === false) return;
      const lines = CAP.filter((x) => x.shot === sc.shot);
      lines.forEach((ln, li) => {
        const box = mk("ksub"); box.style.top = `${LY.subTop}px`; c.appendChild(box);
        const plain = [...ln.text.replace(/[\[\]]/g, "")], spans = []; let idx = 0;
        for (const p of pieces(plain.join(""))) { const s = mk("ksw", "span"); s.textContent = p; s.style.color = rgba(th.fg, 0.3); box.appendChild(s); spans.push({ s, t: M.atC(ln.key, idx) }); idx += [...p].length; }
        const off = lines[li + 1] ? Math.min(ln.end + 0.3, lines[li + 1].start - 0.02) : ln.end + 0.3;
        tl.set(box, { opacity: 0 }, 0); tl.set(box, { opacity: 1 }, Math.max(0, ln.start - 0.05)); tl.set(box, { opacity: 0 }, Math.max(ln.start + 0.2, off));
        spans.forEach(({ s, t }) => tl.set(s, { color: th.fg }, t));
      });
    };

    // ---------- build ----------
    const WIPE = { down: "inset(0% 0% 100% 0%)", up: "inset(100% 0% 0% 0%)", left: "inset(0% 0% 0% 100%)", right: "inset(0% 100% 0% 0%)" };
    SCENES.forEach((sc, i) => {
      if (!VAL[i]) return;                                  // named errors already recorded by validate.js: draw nothing for this scene
      const letter = sc.bg || ORDER[i % ORDER.length] || "K";
      const th = THEME[letter], t0 = S(sc.shot), t1 = ends(sc.shot);
      const c = mk("kcard"); c.id = `kc-${sc.shot}`; c.style.background = th.bg; c.style.zIndex = String(i + 1); layer.appendChild(c);
      const deco = sc.deco || opts.deco || "dots";
      if (deco !== "none") { const d = mk("kdeco " + deco); d.style.setProperty("--dot", th.dot); c.appendChild(d); tl.fromTo(d, { backgroundPosition: "0px 0px" }, { backgroundPosition: "108px 108px", duration: t1 - t0 + 0.3, ease: "none" }, t0); }
      c.in = mk("kin"); c.appendChild(c.in);
      if (sc.push !== false && opts.push !== false) tl.fromTo(c.in, { scale: 1 }, { scale: 1.025, duration: t1 - t0, ease: "none" }, t0);
      const wipe = sc.wipe || (i === 0 ? "cut" : "down");
      if (wipe === "cut") tl.set(c, { opacity: 1 }, t0);
      else { tl.set(c, { opacity: 1 }, t0); tl.fromTo(c, { clipPath: WIPE[wipe] }, { clipPath: "inset(0% 0% 0% 0%)", duration: 0.24, ease: "power3.out" }, t0); }
      tl.set(c, { opacity: 0 }, t1 + 0.28);
      TYPES[sc.type](c, sc, th);
      chrome(c, sc, th, i, SCENES.length, t0, t1);
      for (const f of sc.fx || []) { const t = atW(f.key, f.tok) + (f.off || 0);
        if (f.do === "flash") flash(t, f.a ?? 0.85, f.color); else if (f.do === "shake") shake(c.in, t, f.amp ?? 18);
        else if (f.do === "black") { tl.set(blk, { opacity: 1 }, t); tl.set(blk, { opacity: 0 }, t + (f.dur ?? 0.5)); } }
      if (sc.blackout) tl.set(blk, { opacity: 1 }, ((sc.blackout.tok ? atW(sc.blackout.key, sc.blackout.tok) : M.end(sc.blackout.key)) + (sc.blackout.after ?? 0.5)));
    });
    // KCFinish() is the LAST line of the page script (after the timeline is registered): readiness flag for snapshot / safe / cover, one summary exception if a name was wrong
    window.KCFinish = () => { const Vr = window.__KC_VALIDATION; window.__KC_READY = true;
      if (Vr && Vr.errors.length) throw new Error(`SCENES has ${Vr.errors.length} error(s): ${Vr.errors[0]}${Vr.errors.length > 1 ? ` (+${Vr.errors.length - 1} more — run: kinetic check)` : ""}`); };
    return { P, THEME, flash, shake, ANIM, live, layout: LY, wide: WIDE, W, H };
  };
})();
// genhaha:59e457919da0
