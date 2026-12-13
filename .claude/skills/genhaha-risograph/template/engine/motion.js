// motion.js — shared timeline helpers for vids-gen-good videos (copied into each project by tools/new-project.mjs).
// index.html keeps only its scenes and per-scene graphics:
//
//   const tl = gsap.timeline({ paused: true });
//   const M = Motion(tl);                       // after timing.js + captions.js
//   const { at, atW, S, D, pop, slam, ... } = M;
//   M.scenes({ crossfade: 0.6 });               // crossfade + slow push-in on every <section>
//   …per-scene graphics…
//   const inAv = M.presenter({ enter: S("…") }) // half-body: whole video (explainer) …
//   const inAv = M.presenter({ windows: [[a, b], …] })   // … or only in some windows (story)
//   M.bubble({ skip: inAv });                   // headshot bubble on lines with `face` (story)
//   M.subtitles({ avTop: 980, inAv });          // karaoke subtitles; moved above the head while the presenter shows
//   M.endcard(CAP.at(-1).end + 0.3);            // optional: black + question (#endcard)
//   layers: parallax, dropIn (.insert photo cards), stamp, wipe, drawOn (SVG), along (move on a path), typeOn, embers, rays
//   M.done();                                   // progress bar
//   window.__timelines["main"] = tl; tl.seek(0); // keep this line in index.html (hyperframes check needs it there)
//
// Rules HyperFrames needs: deterministic only (rnd(), never Math.random/Date), animate x/y/scale not top/left,
// never tween a .clip's own opacity (the .scene-inner child instead), re-showing uses tl.to (not fromTo).
(function () {
  window.Motion = function (tl, opts = {}) {
    const $ = (s) => document.querySelector(s);
    const $$ = (s) => Array.from(document.querySelectorAll(s));
    const CAP = opts.captions || window.CAPTIONS;
    const TT = window.TTS_TIMING || {};
    const TOTAL = parseFloat($("#root").dataset.duration);
    const EASE = "power2.out";
    const FPS = 30;

    // ---------- time lookups ----------
    const at = (key) => { const c = CAP.find((c) => c.key === key); if (!c) throw new Error(`no caption key "${key}"`); return c.start; };
    const end = (key) => { const c = CAP.find((c) => c.key === key); if (!c) throw new Error(`no caption key "${key}"`); return c.end; };
    // when a word is spoken (forced-alignment chars from tools/align.mjs; else spread over the line)
    const atW = (key, word) => {
      const i = CAP.findIndex((c) => c.key === key), c = CAP[i];
      if (!c) throw new Error(`no caption key "${key}"`);
      const plain = c.text.replace(/[\[\]]/g, ""), idx = plain.indexOf(word);
      if (idx < 0) return c.start;
      const cps = [...plain.slice(0, idx)].length, ch = (TT.chars || [])[i];
      return ch && ch.length === [...plain].length ? ch[cps] : c.start + (cps / [...plain].length) * (c.end - c.start - 0.25);
    };
    const S = (id) => parseFloat($(`#sc-${id}`).dataset.start);
    const D = (id) => parseFloat($(`#sc-${id}`).dataset.duration);
    const ends = (id) => S(id) + D(id);
    let seed = 7;
    const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };

    // ---------- motion vocabulary ----------
    const reveal = (sel, t, d = 0.6) => tl.fromTo(sel, { opacity: 0, y: 24 }, { opacity: 1, y: 0, duration: d, ease: EASE, stagger: 0.12 }, t);
    const hide = (sel, t, d = 0.35) => tl.to(sel, { opacity: 0, duration: d, ease: "power1.inOut" }, t);
    const pop = (sel, t) => tl.fromTo(sel, { opacity: 0, x: -30, scale: 0.9 }, { opacity: 1, x: 0, scale: 1, duration: 0.3, ease: "back.out(2)" }, t);
    const slam = (sel, t) => tl.fromTo(sel, { opacity: 0, scale: 1.6 }, { opacity: 1, scale: 1, duration: 0.28, ease: "back.out(2.2)" }, t);
    const shake = (sel, t, amp = 14) => tl.fromTo(sel, { x: 0, y: 0 }, { keyframes: [[amp, -amp * 0.6], [-amp, amp * 0.5], [amp * 0.6, amp * 0.3], [-amp * 0.4, -amp * 0.2], [0, 0]].map(([x, y]) => ({ x, y, duration: 0.05 })) }, t);
    const punch = (sel, t, to = 1.12, d = 0.25) => tl.fromTo(sel, { scale: 1 }, { scale: to, duration: d, ease: "power3.out" }, t);
    const flash = (sel, t, a = 0.55) => tl.fromTo(sel, { opacity: 0 }, { keyframes: [{ opacity: a, duration: 0.04 }, { opacity: 0, duration: 0.35 }] }, t);
    // a bar that drains (or fills) with a counting label: meter("#f-bone", "#n-bone", 100, 92, t, 2.2, "%")
    const meter = (fill, num, from, to, t, d, unit = "%") => {
      const o = { v: from };
      tl.fromTo(fill, { scaleX: from / 100 }, { scaleX: to / 100, duration: d, ease: "power1.inOut" }, t);
      if (num) tl.to(o, { v: to, duration: d, ease: "power1.inOut", onUpdate: () => { $(num).textContent = `${Math.round(o.v)}${unit}`; } }, t);
    };
    // big text that thumps in, holds, fades (the "tuk… tuk…" / "am I pretty?" beats)
    const echo = (sel, t, hold = 0.9) => tl.fromTo(sel, { opacity: 0, scale: 1.25 }, { keyframes: [{ opacity: 1, scale: 1, duration: 0.18, ease: "power3.out" }, { opacity: 1, duration: hold }, { opacity: 0, duration: 0.6 }] }, t);
    // scene-long zoom on #kb-<id> (sections with data-push="custom")
    const push = (id, from, to, ease = "none", origin = "50% 45%") => { gsap.set(`#kb-${id}`, { transformOrigin: origin }); tl.fromTo(`#kb-${id}`, { scale: from }, { scale: to, duration: D(id), ease }, S(id)); };
    // oil-lamp / bad-bulb flicker on a scene's background
    const flicker = (id, depth = 0.22) => { const n = Math.max(1, Math.floor(D(id) / 0.18)); tl.fromTo(`#kb-${id} .bg`, { filter: "brightness(1)" }, { keyframes: Array.from({ length: n }, (_, k) => ({ filter: `brightness(${(1 - depth + depth * Math.abs(Math.sin(k * 2.7))).toFixed(2)})`, duration: 0.18, ease: "none" })) }, S(id)); };

    // ---------- code-drawn graphics (components.css) ----------
    // number that counts up: count("#c1", 0, 800, t, 1.0, 0, "K+")
    const count = (sel, from, to, t, d = 1.0, dec = 0, suffix = "") => { const o = { v: from }; tl.to(o, { v: to, duration: d, ease: "power2.out", onUpdate: () => { $(sel).textContent = o.v.toFixed(dec) + suffix; } }, t); };
    // a bar that fills to `value` (0–1), optionally with a counting label: bar("#fb1", 0.779, t, "#v1", "%")
    const bar = (fill, value, t, label = null, suffix = "%", d = 1.0) => {
      tl.fromTo(fill, { scaleX: 0 }, { scaleX: value, duration: d, ease: "power3.out" }, t);
      if (label) count(label, 0, value * 100, t, d, 1, suffix);
    };
    // the .tech background's blurred lights drift slowly for the whole video
    const blobs = (period = 9) => $$(".tech .blob").forEach((b, k) => tl.fromTo(b, { x: 0, y: 0 }, { x: k % 2 ? -80 : 90, y: k % 3 ? 60 : -70, duration: period, ease: "sine.inOut", yoyo: true, repeat: Math.floor(TOTAL / period) }, 0));

    // every scene after the first crossfades in; backgrounds without data-push drift slowly
    const scenes = ({ crossfade = 0.6, drift = true } = {}) => {
      $$("section.clip").forEach((sec, i) => {
        const t = parseFloat(sec.dataset.start), d = parseFloat(sec.dataset.duration);
        if (i > 0) tl.fromTo(sec.querySelector(".scene-inner"), { opacity: 0 }, { opacity: 1, duration: crossfade, ease: "power1.inOut" }, t);
        const kb = sec.querySelector(".kb");
        if (drift && kb && !kb.dataset.push) tl.fromTo(kb, { scale: i % 2 ? 1.1 : 1.0 }, { scale: i % 2 ? 1.0 : 1.1, duration: d, ease: "none" }, t);
      });
    };

    // ---------- lip-sync: one sprite visible per frame, open on syllable peaks (vs. the loudest frame ±4) ----------
    const env = TT.envelope;
    const levelAt = (i) => {
      const t = (i + 1) / FPS; // lips lead the sound by one frame
      if (env) return env[Math.min(env.length - 1, Math.round(t * (env.rate || FPS)))] || 0;
      const c = CAP.find((c) => t >= c.start && t < c.end - 0.15);
      if (!c) return 0;
      const syl = Math.max(2, c.text.replace(/[\[\]\s.?!]/g, "").length / 2.6);
      return Math.abs(Math.sin((Math.PI * syl * (t - c.start)) / Math.max(0.6, c.end - c.start - 0.15)));
    };
    const lipSync = (prefix, faceAt, gate = () => true) => {
      let shown = null, held = 0, open = false;
      for (let i = 0; i / FPS < TOTAL; i++) {
        const t = +(i / FPS).toFixed(3), face = faceAt(t), v = gate(t) ? levelAt(i) : 0;
        let localMax = 0;
        for (let k = -4; k <= 4; k++) localMax = Math.max(localMax, levelAt(Math.max(0, i + k)));
        const want = v > 0.3 && v >= 0.72 * localMax;
        if (!shown || !shown.startsWith(`#${prefix}-${face}-`) || (want !== open && held >= 2)) { open = want; held = 0; }
        held++;
        const id = `#${prefix}-${face}-${open ? "open" : "closed"}`;
        if (id === shown) continue;
        if (shown) tl.set(shown, { opacity: 0 }, t);
        tl.set(id, { opacity: 1 }, t);
        shown = id;
      }
    };

    // ---------- half-body presenter: pose per line (`pose`, `act` in captions.js) ----------
    // windows: [[from, to], …] → visible only there (story); otherwise visible from `enter` on, except `hide` ranges.
    // windows: [[from, to], …] → visible only there (story); otherwise visible from `enter` on, except `hide` ranges.
    // Two presenters: give each its own sprite set — prefix "m" (#m-wrap, #m-<pose>-open …) and e.g. "p" (#p-wrap …) —
    // and `who` (matches `who` on caption lines): poses come from that speaker's lines, only the speaker's mouth moves,
    // and with `focus` the listener steps back a little (scale 0.95, dimmer) while the other one talks.
    const presenter = ({ windows = null, enter = 0.2, hide: hidden = [], bob = true, prefix = "m", who = null, focus = !!who } = {}) => {
      // guard (2026-10-22): `who` set but no caption line carries it → the mouth would never move; treat as a solo presenter
      if (who && !CAP.some((c) => c.who === who)) { console.warn(`presenter: no caption line has who "${who}", lip-syncing every line`); who = null; focus = false; }
      const P = (x) => `#${prefix}-${x}`;
      if (!$(P("wrap"))) return () => false;
      const mine = (c) => !who || c.who === who;
      const CUES = CAP.filter((c) => c.pose && mine(c)).map((c) => ({ t: c.start, face: c.pose, act: c.act }));
      if (!CUES.length || CUES[0].t > 0) CUES.unshift({ t: 0, face: "neutral" });
      const faceAt = (t) => { let f = CUES[0]; for (const c of CUES) if (c.t <= t) f = c; return f.face; };
      gsap.set(`${P("act")}, ${P("bob")}, ${P("pop")}`, { transformOrigin: "50% 100%" });
      const A = P("act");
      const ACTS = {
        jump:   (t) => tl.fromTo(A, { y: 0, scale: 1 }, { keyframes: [{ y: -22, scale: 1.05, duration: 0.14, ease: "power2.out" }, { y: 0, scale: 1, duration: 0.35, ease: "power2.inOut" }] }, t),
        hop:    (t) => tl.fromTo(A, { y: 0 }, { keyframes: [{ y: -12, duration: 0.14, ease: "power2.out" }, { y: 0, duration: 0.18, ease: "power2.in" }, { y: -6, duration: 0.1, ease: "power2.out" }, { y: 0, duration: 0.12, ease: "power2.in" }] }, t),
        shake:  (t) => tl.fromTo(A, { rotation: 0 }, { keyframes: [-3, 3, -2.5, 2.5, -1.5, 0].map((r) => ({ rotation: r, duration: 0.06 })) }, t),
        recoil: (t) => tl.fromTo(A, { rotation: 0, x: 0 }, { keyframes: [{ rotation: -5, x: -14, duration: 0.2, ease: "power2.out" }, { rotation: -5, x: -14, duration: 0.8 }, { rotation: 0, x: 0, duration: 0.4, ease: "power2.inOut" }] }, t),
        puff:   (t) => tl.fromTo(A, { scale: 1 }, { keyframes: [{ scale: 1.04, duration: 0.2, ease: "power2.out" }, { scale: 1, duration: 0.4, ease: "power2.inOut" }] }, t),
      };
      CUES.forEach((c) => { if (c.act && ACTS[c.act]) ACTS[c.act](c.t); if (c.t > 0) tl.fromTo(P("pop"), { scale: 0.98 }, { scale: 1, duration: 0.2, ease: "power2.out" }, c.t); });
      const inAv = windows
        ? (t) => windows.some(([a, b]) => t >= a && t < b)
        : (t) => t >= enter && !hidden.some(([a, b]) => t >= a && t < b);
      gsap.set(P("wrap"), { y: 100 });
      if (windows) windows.forEach(([a, b]) => { tl.to(P("wrap"), { opacity: 1, y: 0, duration: 0.3, ease: "power3.out" }, a); tl.to(P("wrap"), { opacity: 0, y: 80, duration: 0.25, ease: "power2.in" }, b - 0.2); });
      else {
        tl.to(P("wrap"), { opacity: 1, y: 0, duration: 0.6, ease: "power3.out" }, enter);
        hidden.forEach(([a, b]) => { tl.to(P("wrap"), { opacity: 0, y: 60, duration: 0.4, ease: "power2.in" }, a); tl.to(P("wrap"), { opacity: 1, y: 0, duration: 0.5, ease: "power3.out" }, b); });
      }
      if (bob) tl.fromTo(P("bob"), { y: 0, rotation: -0.8 }, { y: -4, rotation: 0.8, duration: 1.3 + (prefix === "m" ? 0 : 0.17), ease: "sine.inOut", yoyo: true, repeat: Math.max(0, Math.floor(TOTAL / 1.3) - 1) }, 0.8);
      if (who && focus) {
        let last = null;
        CAP.forEach((c) => {
          const talking = c.who === who;
          if (talking === last) return;
          last = talking;
          tl.to(P("act"), { filter: talking ? "brightness(1)" : "brightness(0.78)", duration: 0.25, ease: "power1.out" }, c.start - 0.15);
          tl.to(P("bob"), { scale: talking ? 1 : 0.95, duration: 0.3, ease: "power2.out" }, c.start - 0.15);
        });
      }
      const speaking = (t) => { const c = CAP.find((c) => t >= c.start - 0.05 && t < c.end + 0.05); return !who || (c && c.who === who); };
      lipSync(prefix, faceAt, who ? speaking : () => true);
      return inAv;
    };

    // ---------- headshot bubble: pops in on lines with `face` (skipped where the half-body is on screen) ----------
    const bubble = ({ skip = () => false, hold = 0.35 } = {}) => {
      if (!$("#h-wrap")) return;
      const LINES = CAP.filter((c) => c.face && !skip(c.start + 0.05));
      const faceAt = (t) => { const c = LINES.find((c) => t >= c.start - 0.1 && t < c.end + hold); return c ? c.face : "neutral"; };
      LINES.forEach((c) => {
        tl.fromTo("#h-wrap", { opacity: 0, scale: 0.6, rotation: -8 }, { opacity: 1, scale: 1, rotation: 0, duration: 0.25, ease: "back.out(2.4)", immediateRender: false }, c.start - 0.1);
        tl.to("#h-wrap", { opacity: 0, scale: 0.7, duration: 0.2, ease: "power2.in" }, c.end + hold);
      });
      lipSync("h", faceAt);
    };

    // ---------- karaoke subtitles: words pop in as they are spoken ----------
    const subtitles = ({ avTop = 980, inAv = () => false } = {}) => {
      // clean copy without subtitles: hyperframes render --variables '{"subtitles":false}' (tools/finish.mjs makes <name>-final-nosub.mp4)
      const vars = (() => { try { return window.__hyperframes?.getVariables?.() || {}; } catch { return {}; } })();
      if (vars.subtitles === false) $("#captions").style.display = "none";
      const CH = TT.chars || [];
      // Thai: dictionary word segments (punctuation glued to the word before); other languages (i18n-build sets <html lang>): split on spaces
      const LANG = document.documentElement.lang || "th";
      const seg = new Intl.Segmenter(LANG, { granularity: "word" });
      // words the dictionary would split across lines (names like ชาวนาซกา): every [accent] phrase + Motion(tl, { glue: [...] }) / window.SUB_GLUE
      const GLUE = new Set([...(opts.glue || window.SUB_GLUE || []), ...CAP.flatMap((c) => [...String(c.sub ?? c.text).matchAll(/\[([^\]]+)\]/g)].map((m) => m[1]))].filter((w) => w && !/\s/.test(w)));
      const tokens = (s) => {
        if (LANG !== "th") return s.split(/(\s+)/).filter(Boolean);
        const out = [];
        for (const { segment, isWordLike } of seg.segment(s)) {
          if (!isWordLike && segment.trim() && out.length && out[out.length - 1].trim()) out[out.length - 1] += segment;
          else out.push(segment);
        }
        // re-join pieces of a glued word (up to 4 segments)
        for (let i = 0; i < out.length; i++) for (let n = Math.min(4, out.length - i); n >= 2; n--) { const j = out.slice(i, i + n).join(""); if (GLUE.has(j)) { out.splice(i, n, j); break; } }
        return out;
      };
      CAP.forEach((c, i) => {
        const plain = [], hl = [];
        let inHl = false;
        // c.sub = subtitle in another language over the original voice (i18n-build --voice th): words spread over the line
        for (const ch of c.sub ?? c.text) { if (ch === "[") inHl = true; else if (ch === "]") inHl = false; else { plain.push(ch); hl.push(inHl); } }
        const times = c.sub == null && CH[i] && CH[i].length === plain.length ? CH[i]
          : plain.map((_, k) => c.start + (k / Math.max(1, plain.length)) * Math.max(0.3, c.end - c.start - 0.25));
        const el = document.createElement("div");
        el.className = "cap"; el.id = `cap-${i}`;
        if (avTop != null && inAv(c.start + 0.05)) el.style.top = `${avTop}px`;
        // optional speaker name chip — the user prefers NONE (2026-10-14): leave `names` out of Motion(tl, …)
        if (c.who && opts.names?.[c.who]) { const n = document.createElement("div"); n.className = `who who-${c.who}`; n.textContent = opts.names[c.who]; el.appendChild(n); }
        const line = document.createElement("span");
        line.className = "line";
        let idx = 0;
        const words = [];
        for (const segment of tokens(plain.join(""))) {
          const w = document.createElement("span");
          w.className = "w" + (hl[idx] ? " hl" : "");
          w.textContent = segment;
          line.appendChild(w);
          if (segment.trim()) words.push({ w, t: times[idx] });
          idx += [...segment].length;
        }
        el.appendChild(line);
        $("#captions").appendChild(el);
        tl.fromTo(el, { opacity: 0, y: 10 }, { opacity: 1, y: 0, duration: 0.2, ease: EASE }, c.start);
        tl.set(el, { opacity: 0 }, c.end);
        words.forEach(({ w, t }) => tl.fromTo(w, { opacity: 0, y: 14, scale: 0.85 }, { opacity: 1, y: 0, scale: 1, duration: 0.14, ease: "back.out(2.2)" }, Math.max(c.start, t - 0.04)));
      });
    };


    // ---------- layers & composites (insert photos, cutouts, drawn effects) — CSS in look.css "layers" ----------
    // parallax: a slow move/zoom on any layer (cutout, insert, map) over [t, t+d]
    const parallax = (sel, { x = [0, 0], y = [0, 0], scale = [1, 1], rot = [0, 0] } = {}, t = 0, d = 3, ease = "none") =>
      tl.fromTo(sel, { x: x[0], y: y[0], scale: scale[0], rotation: rot[0] }, { x: x[1], y: y[1], scale: scale[1], rotation: rot[1], duration: d, ease }, t);
    // insert card (.insert: photo/document with border, tape, caption) drops in with a slight tilt
    const dropIn = (sel, t, rot = -3, from = { y: -70, rotation: -12 }) =>
      tl.fromTo(sel, { opacity: 0, scale: 1.15, ...from }, { opacity: 1, scale: 1, y: 0, rotation: rot, duration: 0.45, ease: "back.out(1.6)" }, t);
    // stamp: heavy slam + tiny shake (.stamp)
    const stamp = (sel, t, rot = -8) => {
      tl.fromTo(sel, { opacity: 0, scale: 2.4, rotation: rot - 10 }, { opacity: 1, scale: 1, rotation: rot, duration: 0.22, ease: "power4.in" }, t);
      tl.fromTo(sel, { x: 0 }, { keyframes: [6, -5, 3, 0].map((x) => ({ x, duration: 0.04 })) }, t + 0.22);
    };
    // wipe: reveal left→right with clip-path (signature, a line being written)
    const wipe = (sel, t, d = 1.2, ease = "power1.inOut") =>
      tl.fromTo(sel, { clipPath: "inset(0% 100% 0% 0%)", opacity: 1 }, { clipPath: "inset(0% 0% 0% 0%)", duration: d, ease }, t);
    // drawOn: SVG path/line/circle strokes draw themselves (stroke-dashoffset)
    const drawOn = (sel, t, d = 1.0, ease = "power1.inOut") => $$(sel).forEach((el) => {
      const L = Math.ceil(el.getTotalLength ? el.getTotalLength() : 1000) + 2;
      gsap.set(el, { strokeDasharray: `${L} ${L}`, strokeDashoffset: L, opacity: 0 });
      tl.set(el, { opacity: 1 }, t);  // hidden before t even when seeking backwards
      tl.fromTo(el, { strokeDashoffset: L }, { strokeDashoffset: 0, duration: d, ease, immediateRender: false }, t);
    });
    // along: move an element (centred) along an SVG path; svgScale = rendered px per SVG unit
    const along = (sel, pathSel, t, d = 2, { ease = "power1.inOut", svgScale = 1, ox = 0, oy = 0 } = {}) => {
      const p = $(pathSel), L = p.getTotalLength(), o = { v: 0 }, el = $(sel);
      const put = () => { const q = p.getPointAtLength(o.v * L); gsap.set(el, { x: ox + q.x * svgScale, y: oy + q.y * svgScale }); };
      put();
      tl.to(o, { v: 1, duration: d, ease, onUpdate: put }, t);
    };
    // typeOn: Thai-safe typewriter (grapheme clusters) over d seconds
    const typeOn = (sel, t, d = 1.5) => {
      const el = $(sel), txt = el.textContent; el.textContent = "";
      const g = [...new Intl.Segmenter("th", { granularity: "grapheme" }).segment(txt)].map((x) => x.segment);
      const spans = g.map((ch) => { const s = document.createElement("span"); s.textContent = ch; s.style.opacity = 0; el.appendChild(s); return s; });
      tl.set(el, { opacity: 1 }, t);
      spans.forEach((s, k) => tl.set(s, { opacity: 1 }, t + (k / spans.length) * d));
    };
    // embers / dust / sparkles: n particles in a container (.embers), rising (dy<0) or falling, looping until t1
    const embers = (sel, { n = 36, t0 = 0, t1 = TOTAL, dy = -900, life = 2.6, size = [4, 11], spread = 1080, top = 1500, cls = "" } = {}) => {
      const box = $(sel);
      for (let k = 0; k < n; k++) {
        const e = document.createElement("i"); if (cls) e.className = cls;
        const sz = size[0] + rnd() * (size[1] - size[0]);
        Object.assign(e.style, { left: `${(1080 - spread) / 2 + rnd() * spread}px`, top: `${top + rnd() * 300}px`, width: `${sz}px`, height: `${sz}px` });
        box.appendChild(e);
        // start staggered inside [t0, t0+L] (never before 0: a negative position makes GSAP shift the whole timeline)
        const L = life * (0.7 + rnd() * 0.6), off = rnd() * L, reps = Math.max(0, Math.floor((t1 - t0 - off) / L));
        tl.fromTo(e, { y: 0, x: 0, opacity: 0 }, { keyframes: [{ opacity: 0.95, duration: L * 0.15 }, { y: dy * 0.5, x: (rnd() - 0.5) * 120, duration: L * 0.4 }, { y: dy, x: (rnd() - 0.5) * 220, opacity: 0, duration: L * 0.45 }], ease: "none", repeat: reps }, Math.max(0, t0) + off);
      }
    };
    // light rays (.rays): slow sway + breathe while visible
    const rays = (sel, t, d) => {
      tl.fromTo(sel, { opacity: 0, rotation: -4 }, { opacity: 1, rotation: 4, duration: d, ease: "sine.inOut" }, t);
    };

    // black screen + the question (#endcard .bk / .q)
    const endcard = (t) => {
      tl.to("#endcard .bk", { opacity: 1, duration: 0.25, ease: "power2.in" }, t);
      tl.fromTo("#endcard .q", { opacity: 0, y: 20 }, { opacity: 1, y: 0, duration: 0.5, ease: EASE }, t + 0.5);
    };

    // progress bar; index.html itself must then write  window.__timelines["main"] = tl; tl.seek(0);
    // (hyperframes check looks for that registration in the page, not in this file)
    const done = () => { tl.fromTo("#progress", { scaleX: 0 }, { scaleX: 1, duration: TOTAL, ease: "none" }, 0); };

    return { $, $$, CAP, TOTAL, EASE, at, end, atW, S, D, ends, rnd, reveal, hide, pop, slam, shake, punch, flash, meter, echo, push, flicker, count, bar, blobs,
      scenes, presenter, bubble, subtitles, endcard, done,
      parallax, dropIn, stamp, wipe, drawOn, along, typeOn, embers, rays };
  };
})();
// genhaha:ae6fb57172bc
