// presenter.js — a half-body presenter whose mouth follows the voice and whose pose follows the script.
//
//   const inP = Presenter(tl, { enter: 0.3, hide: [[a, b]] });     // after Motion(tl); needs timing.js (envelope) + captions.js
//
// Two sources, chosen by presenter-manifest.js (written by `explainer.mjs presenter`, run automatically by voice / render):
//   * "svg" (default)  a built-in generic vector presenter — no real person. Poses: neutral · point · open · think · wave.
//                      Colours: --skin --hair --shirt in look.css.
//   * "png"            the user's own sprites in assets/presenter/:  <pose>-closed.png + <pose>-open.png  (pose "neutral" is required),
//                      or just closed.png / open.png; a file without -closed/-open is a still pose (no mouth change).
// Pose per line: `pose: "point"` in captions.js (held until the next line that sets one). `act: "hop" | "jump" | "shake"` = one-off move.
// Mouth: the voice loudness envelope (30 Hz, timing.js) → closed / half / open with a 2-frame minimum hold, mouth leading by 1 frame.
// Everything is a pure function of time (setter-driven tween), so every rendered frame is reproducible.
(function () {
  const SVG_POSES = {
    // arm groups are drawn on top of the torso; left/right are the VIEWER's left/right
    neutral: `<path d="M118 470 C92 560 96 650 104 790" class="sl"/><path d="M442 470 C468 560 464 650 456 790" class="sl"/>`,
    point: `<path d="M118 470 C92 560 96 650 104 790" class="sl"/><path d="M442 470 C500 420 520 330 500 250" class="sl"/><circle cx="498" cy="238" r="30" class="sk" stroke="none"/><path d="M498 238 L490 150" class="sk" stroke-width="24"/>`,
    open: `<path d="M120 470 C70 540 56 600 70 650" class="sl"/><path d="M440 470 C490 540 504 600 490 650" class="sl"/><ellipse cx="66" cy="668" rx="34" ry="42" class="sk" stroke="none"/><ellipse cx="494" cy="668" rx="34" ry="42" class="sk" stroke="none"/>`,
    think: `<path d="M118 470 C92 560 96 650 104 790" class="sl"/><path d="M442 470 C470 560 400 600 330 520" class="sl"/><circle cx="318" cy="470" r="32" class="sk" stroke="none"/>`,
    wave: `<path d="M118 470 C92 560 96 650 104 790" class="sl"/><path d="M442 470 C490 400 506 330 480 260" class="sl"/><ellipse cx="478" cy="236" rx="34" ry="42" class="sk" stroke="none"/>`,
  };
  const svgMarkup = () => `
<svg viewBox="0 0 560 790" xmlns="http://www.w3.org/2000/svg">
  <style>.sl{fill:none;stroke:var(--shirt);stroke-width:78;stroke-linecap:round}.sk{fill:var(--skin);stroke:var(--skin);stroke-linecap:round}</style>
  <path d="M60 790 C60 560 130 440 280 430 C430 440 500 560 500 790 Z" fill="var(--shirt)"/>
  <path d="M200 430 L280 520 L360 430 Z" fill="#0e1528" opacity=".18"/>
  <rect x="236" y="330" width="88" height="110" rx="30" fill="var(--skin)"/>
  <rect x="236" y="330" width="88" height="40" fill="#000" opacity=".12"/>
  <g id="p-poses"></g>
  <ellipse cx="170" cy="240" rx="18" ry="30" fill="var(--skin)"/><ellipse cx="390" cy="240" rx="18" ry="30" fill="var(--skin)"/>
  <ellipse cx="280" cy="232" rx="108" ry="126" fill="var(--skin)"/>
  <path d="M168 220 C160 120 230 78 290 84 C360 86 404 140 392 222 C380 170 340 150 280 148 C226 148 186 170 168 220 Z" fill="var(--hair)"/>
  <ellipse cx="236" cy="236" rx="19" ry="21" fill="#fff"/><ellipse cx="324" cy="236" rx="19" ry="21" fill="#fff"/>
  <g id="p-eyes"><circle cx="238" cy="238" r="10" fill="#241c2c"/><circle cx="322" cy="238" r="10" fill="#241c2c"/></g>
  <path d="M212 206 Q236 192 258 204" stroke="var(--hair)" stroke-width="8" fill="none" stroke-linecap="round"/><path d="M302 204 Q324 192 348 206" stroke="var(--hair)" stroke-width="8" fill="none" stroke-linecap="round"/>
  <path d="M280 246 Q272 272 284 278" stroke="#000" opacity=".18" stroke-width="5" fill="none" stroke-linecap="round"/>
  <circle cx="206" cy="278" r="16" fill="#ff7a6b" opacity=".22"/><circle cx="354" cy="278" r="16" fill="#ff7a6b" opacity=".22"/>
  <g id="p-m0"><path d="M246 306 Q280 326 314 306" stroke="#7a3b3b" stroke-width="7" fill="none" stroke-linecap="round"/></g>
  <g id="p-m1"><ellipse cx="280" cy="312" rx="26" ry="10" fill="#5a1f2a"/></g>
  <g id="p-m2"><ellipse cx="280" cy="316" rx="30" ry="24" fill="#5a1f2a"/><ellipse cx="280" cy="328" rx="18" ry="9" fill="#d9656f"/><rect x="258" y="294" width="44" height="9" rx="4" fill="#fff"/></g>
</svg>`;

  window.Presenter = function (tl, { enter = 0.3, hide = [], bob = true, fps = 30 } = {}) {
    const CAP = window.CAPTIONS, TT = window.TTS_TIMING || {}, TOTAL = parseFloat(document.querySelector("#root").dataset.duration);
    const MAN = window.PRESENTER || { mode: "svg", poses: {} };
    const act = document.querySelector("#p-act");
    if (!act) return () => false;
    const hash = (a) => { let h = (a * 374761393) | 0; h = (h ^ (h >> 13)) * 1274126177; h = h ^ (h >> 16); return ((h >>> 0) % 10000) / 10000; };

    // ---- mouth level per frame: 0 closed · 1 half · 2 open ----
    const env = TT.envelope || null, N = Math.ceil(TOTAL * fps) + 2, lv = new Uint8Array(N);
    const speaking = (t) => CAP.some((c) => t >= c.start - 0.02 && t <= c.end - 0.15);
    let cur = 0, held = 9;
    for (let f = 0; f < N; f++) {
      const t = f / fps; let v;
      if (env) { const e = env[Math.min(env.length - 1, Math.round((t + 1 / fps) * (env.rate || 30)))] || 0; v = e < 0.1 ? 0 : e < 0.34 ? 1 : 2; }
      else v = speaking(t) ? [0, 2, 1, 2, 0, 1][Math.floor(t * 7) % 6] : 0;      // no voice yet: a plain flap while a line is on screen
      if (v !== cur && held >= 2) { cur = v; held = 0; } else held++;
      lv[f] = cur;
    }

    // ---- pose cues ----
    const CUES = CAP.filter((c) => c.pose).map((c) => ({ t: c.start, pose: c.pose }));
    if (!CUES.length || CUES[0].t > 0) CUES.unshift({ t: 0, pose: "neutral" });
    const poseAt = (t) => { let p = CUES[0].pose; for (const c of CUES) if (c.t <= t + 0.001) p = c.pose; return p; };

    // ---- build the sprites ----
    let draw;
    if (MAN.mode === "png" && Object.keys(MAN.poses).length) {
      const names = Object.keys(MAN.poses), els = {};
      // the <img> tags are static in index.html (written by `explainer.mjs presenter`): the renderer only ships files it finds in the HTML
      names.forEach((n) => { els[n] = {}; for (const k of ["closed", "open", "still"]) { const im = act.querySelector(`img.spr[data-pose="${n}"][data-kind="${k}"]`); if (im) els[n][k] = im; } });
      const fallback = els.neutral ? "neutral" : names[0];
      draw = (t) => {
        let p = poseAt(t); if (!els[p]) p = fallback;
        const level = lv[Math.min(N - 1, Math.max(0, Math.round(t * fps)))], on = level === 2 || (level === 1 && Math.floor(t * fps) % 4 < 2);
        for (const n of names) for (const k of ["closed", "open", "still"]) if (els[n][k]) els[n][k].style.opacity = "0";
        const e = els[p], want = e.still ? "still" : e.open && on ? "open" : e.closed ? "closed" : e.open ? "open" : "still";
        e[want].style.opacity = "1";
        gsap.set("#p-pop", { scaleY: e.open ? 1 : 1 + 0.012 * level });   // single sprite: tiny talking pulse
      };
    } else {
      act.innerHTML = svgMarkup();   // (this also drops the empty #p-sprites)
      const grp = act.querySelector("#p-poses"), pg = {};
      Object.entries(SVG_POSES).forEach(([n, m]) => { const g = document.createElementNS("http://www.w3.org/2000/svg", "g"); g.innerHTML = m; g.setAttribute("opacity", "0"); grp.appendChild(g); pg[n] = g; });
      const m = [0, 1, 2].map((i) => act.querySelector(`#p-m${i}`)), eyes = act.querySelector("#p-eyes");
      draw = (t) => {
        let p = poseAt(t); if (!pg[p]) p = "neutral";
        for (const n in pg) pg[n].setAttribute("opacity", n === p ? "1" : "0");
        const level = lv[Math.min(N - 1, Math.max(0, Math.round(t * fps)))];
        m.forEach((g, i) => g.setAttribute("opacity", i === level ? "1" : "0"));
        const k = (t + hash(7) * 2) % 3.4, blink = k < 0.12;           // blink every ~3.4 s
        eyes.setAttribute("transform", blink ? "translate(0 238) scale(1 0.08) translate(0 -238)" : "");
      };
    }
    // setter-driven clock: runs on every seek
    let tv = 0; const clock = {}; Object.defineProperty(clock, "v", { get: () => tv, set: (x) => { tv = x; draw(x); } });
    tl.fromTo(clock, { v: 0 }, { v: TOTAL, duration: TOTAL, ease: "none" }, 0);
    draw(0);

    // ---- entrance, idle bob, one-off acts, hide windows ----
    gsap.set("#p-act, #p-bob, #p-pop", { transformOrigin: "50% 100%" });
    gsap.set("#p-wrap", { y: 120 });
    tl.to("#p-wrap", { opacity: 1, y: 0, duration: 0.6, ease: "power3.out" }, enter);
    hide.forEach(([a, b]) => { tl.to("#p-wrap", { opacity: 0, y: 70, duration: 0.35, ease: "power2.in" }, a); tl.to("#p-wrap", { opacity: 1, y: 0, duration: 0.5, ease: "power3.out" }, b); });
    if (bob) tl.fromTo("#p-bob", { y: 0, rotation: -0.7 }, { y: -5, rotation: 0.7, duration: 1.4, ease: "sine.inOut", yoyo: true, repeat: Math.max(0, Math.floor(TOTAL / 1.4) - 1) }, 0.8);
    const A = "#p-act";
    const ACTS = {
      hop: (t) => tl.fromTo(A, { y: 0 }, { keyframes: [{ y: -14, duration: 0.14, ease: "power2.out" }, { y: 0, duration: 0.18, ease: "power2.in" }, { y: -6, duration: 0.1 }, { y: 0, duration: 0.12 }] }, t),
      jump: (t) => tl.fromTo(A, { y: 0, scale: 1 }, { keyframes: [{ y: -26, scale: 1.05, duration: 0.14, ease: "power2.out" }, { y: 0, scale: 1, duration: 0.35, ease: "power2.inOut" }] }, t),
      shake: (t) => tl.fromTo(A, { rotation: 0 }, { keyframes: [-3, 3, -2.5, 2.5, -1.5, 0].map((r) => ({ rotation: r, duration: 0.06 })) }, t),
    };
    CAP.forEach((c) => { if (c.act && ACTS[c.act]) ACTS[c.act](c.start); });
    return (t) => t >= enter && !hide.some(([a, b]) => t >= a && t < b);
  };
})();
// genhaha:40b37daf5e7d
