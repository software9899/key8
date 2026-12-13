// sp-kit.js — shadow-puppet (หนังตะลุง) engine for the Genhaha Video MCP style. Data in SCENE (one const) → one lit cloth screen, wooden frame, jointed leather puppets, pierced scenery.
//   SP.build(tl, SCENE, M)   (page.html does it; M = Motion(tl) gives the voice times: at / atW / end)
// Shot times come from the <section data-shot data-start data-duration> elements the platform writes (voice timing). Times inside a shot: seconds from the shot start, or a spec
// "@key" (line start) · "@key:word" (the moment that word is spoken) · "@key.end" · "end" · "+0.3"/"-0.2" suffix.
// Subtitles are drawn by the platform (Motion.subtitles, styled in sp.css) — this kit draws no caption. End of clip: iris closes + "จบ" (SCENE.end) + lamps snuff.
// ONE setter-driven clock (`tl.to(clock, {t: TOTAL})`) calls draw(t) on every seek; every frame is a pure function of t (seeded hash, no Math.random / Date). No filter / blend / mask / clip-path / css animation
// (those make HyperFrames drop its fast capture). Glow = stacked radial gradients; far scenery = layer opacity; puppets articulate "on twos" (12 fps pose clock) while the camera and the move stay continuous.
(function () {
  const A = window.SP_ART, NS = "http://www.w3.org/2000/svg";
  const W = 1080, H = 1920, SCR = { x: 64, y: 220, w: 952, h: 1420 }, LAMP = { x: 540, y: 1560 }, GROUND = 1566, WIPE = 0.28;
  const q = (t) => Math.floor(t * 12 + 1e-6) / 12;                       // pose clock: twos
  const hash = (n) => { const s = Math.sin(n * 12.9898) * 43758.5453; return s - Math.floor(s); };
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, k) => a + (b - a) * k;
  const EZ = { io: (k) => k * k * (3 - 2 * k), in: (k) => k * k, out: (k) => 1 - (1 - k) * (1 - k), lin: (k) => k };
  // track = number | { from, vel } | [[t, v, ease?], …] (linear unless the NEXT key names an ease)
  function tr(a, t, def = 0) {
    if (a == null) return def; if (typeof a === "number") return a;
    if (!Array.isArray(a)) return a.from + a.vel * t;                       // constant velocity: { from, vel } (px/s) — independent of the shot length
    if (t <= a[0][0]) return a[0][1];
    for (let i = 1; i < a.length; i++) if (t <= a[i][0]) { const k = (t - a[i - 1][0]) / (a[i][0] - a[i - 1][0] || 1); return lerp(a[i - 1][1], a[i][1], (EZ[a[i][2]] || EZ.lin)(k)); }
    return a[a.length - 1][1];
  }
  const pick = (a, t) => { let r = a[0]; for (const k of a) if (k[0] <= t) r = k; return r; };
  const mix = (c0, c1, k) => `rgb(${Math.round(lerp(c0[0], c1[0], k))},${Math.round(lerp(c0[1], c1[1], k))},${Math.round(lerp(c0[2], c1[2], k))})`;
  const holeColor = (sx, sy) => mix([255, 238, 176], [226, 146, 56], clamp(Math.hypot(sx - LAMP.x, (sy - LAMP.y) * 0.62) / 1050));

  // ------------------------------------------------------------ poses (all pure of the pose clock) ------------------------------------------------------------
  const NAMES = { armF: "aF", armB: "aB", legF: "lF", legB: "lB", jaw: "jaw", tail: "tail", head: "head" };
  const POSES = {
    idle(a, t) { const s = Math.sin(2 * Math.PI * 0.6 * q(t)); return { bob: -s * 2, aF: s * 6, aB: -s * 6, tail: s * 7 }; },
    walk(a, t, rate = 1.8) { const D = a.D, s = Math.sin(2 * Math.PI * rate * q(t)); return { bob: -Math.abs(s) * D.h * 0.02, tilt: s * 1.5, lF: s * D.legA, lB: -s * D.legA, aF: -s * D.armA, aB: s * D.armA, tail: s * 10 }; },
    run(a, t, rate = 3) { const D = a.D, s = Math.sin(2 * Math.PI * rate * q(t)); return { bob: -Math.abs(s) * D.h * 0.045, tilt: 9 + s * 2, lF: s * D.legA * 1.6, lB: -s * D.legA * 1.6, aF: -35 - s * 48, aB: -35 + s * 48, tail: s * 16 }; },
    scratch(a, t) { const s = Math.sin(2 * Math.PI * 3 * q(t)); return { bob: -Math.abs(s) * 2, aF: -150 + s * 14, aB: 6 }; },
    shiver(a, t) { const n = Math.floor(q(t) * 12); return { jx: (hash(n * 3.1 + 5) - 0.5) * 12, aF: -64 + (hash(n + 1) - 0.5) * 24, aB: -78 + (hash(n + 7) - 0.5) * 24, bob: -2 }; },
    roar(a, t) { const s = Math.sin(2 * Math.PI * 3.5 * q(t)); return { jaw: 26 * (0.55 + 0.45 * s), aF: -150 + s * 7, aB: -72, bob: -Math.abs(s) * 5, tilt: -4 }; },
    dance(a, t, rate = 2) { const D = a.D, s = Math.sin(2 * Math.PI * rate * q(t)); return { bob: -Math.abs(s) * 30, tilt: s * 6, lF: s * 18, lB: -s * 18, aF: -120 + s * 60, aB: -120 - s * 60 }; },
    fall(a, t) { return { aF: -125, aB: -105, jaw: 18 }; },
    lie(a, t) { const s = Math.sin(2 * Math.PI * 1.2 * q(t)); return { aF: 12 + s * 8, aB: -6 - s * 8, jaw: 6 }; },
    hold(a, t) { const s = Math.sin(2 * Math.PI * 0.5 * q(t)); return { aF: -70 + s * 2, aB: 4 - s * 3, bob: -s * 1.5 }; },                       // front arm forward (grips a staff)
    wave(a, t) { const s = Math.sin(2 * Math.PI * 2.4 * q(t)); return { aF: -135 + s * 26, aB: 4, bob: -Math.abs(s) * 2 }; },
    clap(a, t) { const s = Math.sin(2 * Math.PI * 3 * q(t)); return { bob: -Math.abs(s) * 12, aF: -80 + s * 30, aB: -80 - s * 30, tail: s * 18 }; },
    laugh(a, t) { const s = Math.sin(2 * Math.PI * 4 * q(t)); return { bob: -Math.abs(s) * 9, tilt: s * 5, aF: -40, aB: -40, tail: s * 14 }; },
    slash(a, t) { const s = Math.sin(2 * Math.PI * 1.5 * q(t)); return { aF: -150 + s * 40, aB: -30, tilt: s * 4, bob: -Math.abs(s) * 4 }; },
    still() { return {}; },
  };

  // ready-made backdrops: layers:"village" etc. (or a layer list of your own). Layer = { par (0..1 camera follow), base (y of the feet), op, period (endless scroll), items:[[type, x, arg, dy]] }
  const PRESETS = {
    village: [   // sea-side temple village: moon, mountains, clouds, temple, palms, waves + boat, banana and bamboo in front
      { par: 0, base: 0, items: [["moon", 800, 110, 600]] },
      { par: 0.05, base: 1500, op: 0.42, items: [["mountains", 190, [820, 480]], ["mountains", 650, [720, 380]], ["mountains", 960, [660, 440]]] },
      { par: 0.06, base: 1556, op: 0.5, items: [["cloud", 120, 260, -1020], ["cloud", 640, 200, -1130]] },
      { par: 0.1, base: 1556, op: 0.62, items: [["temple", 730, 1.45]] },
      { par: 0.14, base: 1556, op: 0.8, items: [["palm", 120, 600], ["palm", 1000, 540]] },
      { par: 0.2, base: 1520, op: 0.85, items: [["wave", 20, 600], ["wave", 620, 500], ["boat", 330, 0.9, -6]] },
      { par: 1, base: 1566, items: [["banana", 90, 470], ["bamboo", 980, 600]] }],
    road: [      // endless scrolling road (use with cam:{follow}): every item inside x 0..1400
      { par: 0, base: 0, items: [["moon", 800, 110, 600]] },
      { par: 0.05, base: 1500, op: 0.42, period: 1400, items: [["mountains", 200, [820, 480]], ["mountains", 700, [720, 380]], ["mountains", 1200, [660, 440]]] },
      { par: 0.12, base: 1556, op: 0.6, period: 1800, items: [["temple", 600, 1.45]] },
      { par: 0.3, base: 1556, op: 0.78, period: 1400, items: [["palm", 100, 600], ["palm", 520, 520], ["palm", 940, 620], ["palm", 1250, 540]] },
      { par: 0.55, base: 1556, op: 0.92, period: 1400, items: [["bamboo", 300, 560], ["banana", 760, 440], ["fence", 1000, 300]] },
      { par: 1, base: 1566, period: 1400, items: [["banana", 150, 480], ["bamboo", 640, 600], ["banana", 1090, 460]] }],
    yard: [      // a still place with a fence (good for tricks and fights)
      { par: 0, base: 0, items: [["moon", 300, 100, 620]] },
      { par: 0.05, base: 1500, op: 0.42, items: [["mountains", 300, [900, 440]], ["mountains", 900, [720, 380]]] },
      { par: 0.1, base: 1556, op: 0.62, items: [["temple", 250, 1.3]] },
      { par: 0.2, base: 1556, op: 0.85, items: [["fence", 520, 440], ["palm", 960, 560]] },
      { par: 1, base: 1566, items: [["banana", 70, 470], ["bamboo", 990, 600]] }],
    river: [     // quiet river night: moon, clouds, far hut, palms, waves with a boat
      { par: 0, base: 0, items: [["moon", 260, 120, 560]] },
      { par: 0.05, base: 1500, op: 0.4, items: [["mountains", 240, [900, 420]], ["mountains", 860, [760, 360]]] },
      { par: 0.06, base: 1556, op: 0.5, items: [["cloud", 520, 280, -1040], ["cloud", 40, 220, -1160]] },
      { par: 0.12, base: 1556, op: 0.7, items: [["hut", 760, 1.2], ["palm", 960, 520]] },
      { par: 0.2, base: 1540, op: 0.9, items: [["wave", 0, 700], ["wave", 520, 700], ["boat", 300, 1.0, -8]] },
      { par: 1, base: 1566, items: [["banyan", 90, 640], ["bamboo", 1000, 560]] }],
  };

  // ------------------------------------------------------------ build ------------------------------------------------------------
  function build(tl, SC, M) {
    const stage = document.getElementById("stage");
    const root = document.getElementById("root");
    const secs = {}, order = []; document.querySelectorAll("section[data-shot]").forEach((e) => { const t0 = parseFloat(e.dataset.start); secs[e.dataset.shot] = [t0, t0 + parseFloat(e.dataset.duration)]; order.push(e.dataset.shot); });
    const shots = order.map((id) => Object.assign({ id }, SC.shots[id]));                   // SCENE.shots is keyed by shot id; the sections give the order
    let T = 0; shots.forEach((s) => { const r = secs[s.id]; s.t0 = r ? r[0] : T; s.t1 = r ? r[1] : T + 3; T = s.t1; });
    shots.forEach((s, i) => { if (shots[i + 1]) s.t1 = Math.min(s.t1, shots[i + 1].t0); s.dur = s.t1 - s.t0; });                // hard cuts: clip at the next shot
    const TOTAL = parseFloat(root.dataset.duration) || T + (SC.tail || 0.6);
    // time spec → seconds from the shot start
    const tm = (s, v) => {
      if (typeof v === "number") return v;
      let str = String(v), off = 0; const m = str.match(/([+-]\d*\.?\d+)$/); if (m && str[0] !== "-" && str[0] !== "+") { off = parseFloat(m[1]); str = str.slice(0, -m[1].length); }
      if (str === "end") return s.dur + off; if (str === "start") return off;
      if (str[0] === "@") { if (!M) throw new Error(`shot ${s.id}: time "${v}" needs captions.js (+ motion.js)`); str = str.slice(1); if (str.endsWith(".end")) return M.end(str.slice(0, -4)) - s.t0 + off; const [key, word] = str.split(":"); return (word ? M.atW(key, word) : M.at(key)) - s.t0 + off; }
      throw new Error(`bad time "${v}" in shot ${s.id}`);
    };
    const isTrack = (a) => Array.isArray(a) && Array.isArray(a[0]);
    const nt = (s, a) => (isTrack(a) ? a.map((k) => [tm(s, k[0]), ...k.slice(1)]) : a);
    shots.forEach((s) => {
      (s.cast || []).forEach((c) => { if (typeof c.anim === "string") c.anim = [[0, c.anim]]; for (const k of ["x", "y", "rot", "sc", "face", "anim"]) if (c[k] != null) c[k] = nt(s, c[k]); });
      if (isTrack(s.cam)) s.cam = nt(s, s.cam); else if (s.cam && typeof s.cam === "object" && !Array.isArray(s.cam) && s.cam.x != null) s.cam = { ...s.cam, x: nt(s, s.cam.x) };
      s.shake = (s.shake || []).map((w) => [tm(s, w[0]), tm(s, w[1]), w[2]]);
      (s.fx || []).forEach((f) => { for (const k of ["t0", "t1", "dur"]) if (f[k] != null) f[k] = tm(s, f[k]); if (f.t1 == null && f.dur == null) f.t1 = s.dur; });
    });
    const lastEnd = shots.length ? shots[shots.length - 1].t1 : 0, CL = 1.7;                                                  // closing: iris + "จบ" + lamps snuff
    const endTxt = String(SC.end || "จบ");
    void lastEnd;
    const lamps = [300, 540, 780];
    const defs = `<defs>
      <radialGradient id="cloth" gradientUnits="userSpaceOnUse" cx="${LAMP.x}" cy="${LAMP.y}" r="1250"><stop offset="0" stop-color="#fff6cf"/><stop offset=".16" stop-color="#ffdf8c"/><stop offset=".42" stop-color="#f0a845"/><stop offset=".72" stop-color="#b86a22"/><stop offset="1" stop-color="#5e2f10"/></radialGradient>
      <radialGradient id="halo" gradientUnits="userSpaceOnUse" cx="${LAMP.x}" cy="${LAMP.y}" r="760"><stop offset="0" stop-color="#fff3c0" stop-opacity=".30"/><stop offset=".5" stop-color="#ffd27a" stop-opacity=".10"/><stop offset="1" stop-color="#ffd27a" stop-opacity="0"/></radialGradient>
      <radialGradient id="vig" gradientUnits="userSpaceOnUse" cx="540" cy="930" r="900"><stop offset=".62" stop-color="#1a0c04" stop-opacity="0"/><stop offset="1" stop-color="#1a0c04" stop-opacity=".62"/></radialGradient>
      <linearGradient id="wood" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4a2a14"/><stop offset=".5" stop-color="#33190b"/><stop offset="1" stop-color="#26120a"/></linearGradient>
      <linearGradient id="trunk" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5a3a1c"/><stop offset=".25" stop-color="#2f1b0c"/><stop offset="1" stop-color="#150a04"/></linearGradient>
      <linearGradient id="flame" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#ff7a1a"/><stop offset=".6" stop-color="#ffc24a"/><stop offset="1" stop-color="#fff2b0"/></linearGradient>
      <pattern id="weave" width="7" height="7" patternUnits="userSpaceOnUse"><path d="M0,3.5H7M3.5,0V7" stroke="#6b3a12" stroke-opacity=".10" stroke-width="1"/></pattern>
    </defs>`;
    const flamePath = `<path d="M0,0C14,-12 10,-30 0,-52C-4,-32 -16,-18 0,0Z" fill="url(#flame)"/><path d="M0,0C6,-6 4,-16 0,-26C-2,-16 -7,-8 0,0Z" fill="#fff6c8"/>`;
    const frame = `
      <rect x="0" y="0" width="${W}" height="${SCR.y}" fill="url(#wood)"/><rect x="0" y="${SCR.y + SCR.h}" width="${W}" height="${H - SCR.y - SCR.h}" fill="url(#wood)"/>
      <rect x="0" y="${SCR.y}" width="${SCR.x}" height="${SCR.h}" fill="url(#wood)"/><rect x="${SCR.x + SCR.w}" y="${SCR.y}" width="${W - SCR.x - SCR.w}" height="${SCR.h}" fill="url(#wood)"/>
      <rect x="${SCR.x - 6}" y="${SCR.y - 6}" width="${SCR.w + 12}" height="${SCR.h + 12}" fill="none" stroke="#a8742e" stroke-width="5"/>
      <g fill="none" stroke="#a8742e" stroke-width="3" stroke-linecap="round" opacity=".9">
        <path d="M60,120Q300,40 540,120T1020,120"/><path d="M60,150Q300,70 540,150T1020,150" opacity=".6"/>
        ${[...Array(9)].map((_, i) => `<path transform="translate(${100 + i * 110} 176)" d="M0,0C8,-8 6,-20 0,-30C-3,-20 -9,-10 0,0Z"/>`).join("")}
        <path d="M540,40L560,80L540,120L520,80Z"/><circle cx="540" cy="80" r="9"/>
        <path d="M30,${SCR.y}V${SCR.y + SCR.h}M1050,${SCR.y}V${SCR.y + SCR.h}" opacity=".6"/>
      </g>
      <g fill="#a8742e" opacity=".85">${[...Array(14)].map((_, i) => `<path d="M${50 + i * 70},1672l8,-12l8,12l-8,12z"/>`).join("")}</g>
      <path d="M0,1820H1080" stroke="#a8742e" stroke-width="3" opacity=".5"/>`;
    const lampsSvg = lamps.map((x, i) => `<g class="lp" data-x="${x}"><path d="M${x - 46},1738Q${x - 40},1790 ${x},1792Q${x + 40},1790 ${x + 46},1738Z" fill="#150a04" stroke="#6b3a12" stroke-width="3"/><g class="fl" transform="translate(${x} 1738)">${flamePath}</g></g>`).join("");
    const trunk = `<g><rect x="${SCR.x}" y="1556" width="${SCR.w}" height="84" fill="url(#trunk)"/>${[...Array(12)].map((_, i) => `<path d="M${SCR.x},${1566 + i * 0}H${SCR.x}" />`).join("")}
      <g stroke="#8a5a2a" stroke-opacity=".55" stroke-width="3" fill="none">${[1570, 1590, 1612, 1632].map((y) => `<path d="M${SCR.x},${y}Q540,${y + 8} ${SCR.x + SCR.w},${y}"/>`).join("")}</g></g>`;

    stage.innerHTML = `<svg xmlns="${NS}" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" style="position:absolute;left:0;top:0">${defs}
      <rect width="${W}" height="${H}" fill="#150a04"/>
      <rect x="${SCR.x}" y="${SCR.y}" width="${SCR.w}" height="${SCR.h}" fill="url(#cloth)"/><rect x="${SCR.x}" y="${SCR.y}" width="${SCR.w}" height="${SCR.h}" fill="url(#weave)"/>
      <g id="world"></g>
      ${trunk}
      <rect x="${SCR.x}" y="${SCR.y}" width="${SCR.w}" height="${SCR.h}" fill="url(#halo)" id="halo"/>
      <g id="wipe"><rect x="0" y="${SCR.y - 20}" width="${SCR.w + 140}" height="${SCR.h + 40}" fill="#24120a"/><g class="h" fill="#ffd98f" stroke="#ffd98f" id="wipeh">${[...Array(18)].map((_, i) => `<path d="M26,${SCR.y + 40 + i * 78}l9,-14l9,14l-9,14z"/>`).join("")}</g><path d="M14,${SCR.y - 20}V${SCR.y + SCR.h + 20}" stroke="#a8742e" stroke-width="6"/></g>
      <rect x="${SCR.x}" y="${SCR.y}" width="${SCR.w}" height="${SCR.h}" fill="url(#vig)"/>
      <rect id="fade" x="${SCR.x}" y="${SCR.y}" width="${SCR.w}" height="${SCR.h}" fill="#150a04" opacity="1"/>
      <circle id="iris" cx="540" cy="930" r="2500" fill="none" stroke="#150a04" stroke-width="2400" display="none"/>
      <g id="end" opacity="0"><g fill="none" stroke="#c8903a" stroke-width="4" stroke-linecap="round"><path d="M300,1010Q420,960 540,1010T780,1010"/><path d="M300,788Q420,738 540,788T780,788"/></g>
        <g fill="#c8903a">${A.PIECES.kanok(540, 758, 1.1)}${A.PIECES.kanok(540, 1040, 1.1, 180)}</g>
        <text x="540" y="934" text-anchor="middle" font-family="Kanit, sans-serif" font-weight="600" font-size="${endTxt.length > 3 ? 120 : 170}" fill="#ffd98f">${endTxt}</text></g>
      ${frame}${lampsSvg}
    </svg>`;
    const $ = (id) => document.getElementById(id), world = $("world"), halo = $("halo"), cloth = stage.querySelector("#cloth"), wipe = $("wipe"), fade = $("fade"), iris = $("iris"), endm = $("end");
    const flames = [...stage.querySelectorAll(".lp .fl")], wipeH = $("wipeh");

    // ---- shots: layers, actors, fx ----
    const SH = shots.map((s, si) => {
      const g = document.createElementNS(NS, "g"); g.setAttribute("display", "none"); world.appendChild(g);
      const layers = (typeof s.layers === "string" ? PRESETS[s.layers] : s.layers || []).map((L) => {
        const lg = document.createElementNS(NS, "g"); if (L.op != null) lg.setAttribute("opacity", L.op);
        const per = L.period || 0, its = [];
        const mk = (host, dx) => (L.items || []).forEach(([type, x, arg, y]) => {
          const ig = document.createElementNS(NS, "g"); ig.setAttribute("transform", `translate(${x} ${y || 0})`); ig.innerHTML = A.SCENERY[type](...[].concat(arg)); host.appendChild(ig);
          its.push({ hs: [...ig.querySelectorAll(".h")], x: x + dx, y: (y || 0) - 150 });
        });
        if (per) { const a = document.createElementNS(NS, "g"), b = document.createElementNS(NS, "g"); b.setAttribute("transform", `translate(${per} 0)`); lg.appendChild(a); lg.appendChild(b); mk(a, 0); mk(b, per); } else { const a = document.createElementNS(NS, "g"); lg.appendChild(a); mk(a, 0); }
        g.appendChild(lg);
        return { el: lg, par: L.par ?? 0, base: L.base ?? GROUND, per, its };
      });
      const cast = (s.cast || []).map((c) => {
        const D = A.PUPPETS[c.who]; const el = document.createElementNS(NS, "g"); g.appendChild(el);
        el.innerHTML = `<g class="bob">${D.parts.map((p) => `<g class="pt" data-n="${p.n}"><g>${p.svg}</g></g>`).join("")}</g>`;
        const parts = {}; el.querySelectorAll(".pt").forEach((p) => { parts[p.dataset.n] = p; });
        return { ...c, D, el, bob: el.querySelector(".bob"), parts, holes: [...el.querySelectorAll(".h")], P: D.parts.reduce((o, p) => (o[p.n] = p, o), {}) };
      });
      const fxs = (s.fx || []).map((f) => {
        const el = document.createElementNS(NS, "g"); el.setAttribute("display", "none"); g.appendChild(el);
        if (f.k === "dust") el.innerHTML = [...Array(7)].map(() => `<circle fill="#2a170a" stroke="#4b2a14" stroke-width="2"/>`).join("");
        if (f.k === "stars") el.innerHTML = [...Array(4)].map(() => `<g fill="#ffeaa8" stroke="#1a0e07" stroke-width="3">${A.PIECES.star4(0, 0, 26)}</g>`).join("");
        if (f.k === "bang") el.innerHTML = `<g fill="#1a0e07" stroke="#4b2a14" stroke-width="3"><path d="M-14,-70L14,-70L8,-18L-8,-18Z"/><circle cx="0" cy="0" r="10"/></g><g class="h" fill="#ffe0a0" stroke="#ffe0a0"><circle cx="0" cy="-52" r="3.5"/><circle cx="0" cy="-36" r="3"/></g>`;
        if (f.k === "rope") { const x1 = f.x, x2 = f.x2, y = f.y ?? -34; el.innerHTML = `<g fill="#1a0e07" stroke="#4b2a14" stroke-width="2.5"><path d="M${x1 - 12},0L${x1 - 7},${y - 40}L${x1 + 7},${y - 40}L${x1 + 12},0Z"/><path d="M${x2 - 12},0L${x2 - 7},${y - 40}L${x2 + 7},${y - 40}L${x2 + 12},0Z"/></g><path d="M${x1},${y}Q${(x1 + x2) / 2},${y + 14} ${x2},${y}" fill="none" stroke="#1a0e07" stroke-width="7"/><g class="h" fill="#ffe0a0" stroke="#ffe0a0">${A.PIECES.chain(x1 + 30, x2 - 30, y + 5, 36, 3)}</g>`; }
        return { ...f, el };
      });
      return { s, g, layers, cast, fxs, on: false };
    });

    const actorById = (sh, id) => sh.cast.find((c) => c.id === id);
    function camOf(sh, u) {
      const c = sh.s.cam; if (c == null) return 0; if (typeof c === "number" || Array.isArray(c)) return tr(c, u);
      const a = actorById(sh, c.follow); return tr(a.x, u) + (c.off || 0);
    }
    // place one actor, remember its matrix for fx
    function place(a, u, t, cam) {
      const an = pick(a.anim || [[0, "idle"]], u), P = (POSES[an[1]] || POSES.idle)(a, t, an[2]);
      const face = tr(a.face, u, 1) >= 0 ? 1 : -1, sc = (a.scale || 1) * tr(a.sc, u, 1), rot = tr(a.rot, u, 0);
      const sx = tr(a.x, u) - cam + (P.jx || 0), sy = GROUND + tr(a.y, u, 0);
      a.m = { x: sx, y: sy, rot, face, sc };
      a.el.setAttribute("transform", `translate(${sx.toFixed(1)} ${sy.toFixed(1)}) rotate(${rot.toFixed(2)}) scale(${face * sc} ${sc})`);
      a.bob.setAttribute("transform", `translate(0 ${(P.bob || 0).toFixed(1)}) rotate(${(P.tilt || 0).toFixed(2)})`);
      for (const n in a.parts) a.parts[n].setAttribute("transform", `translate(${a.P[n].px} ${a.P[n].py}) rotate(${((NAMES[n] && P[NAMES[n]]) || 0).toFixed(1)})`);
      const col = holeColor(sx, sy - a.D.h * 0.5 * sc); a.holes.forEach((h) => { h.setAttribute("fill", col); h.setAttribute("stroke", col); });
    }
    const loc = (a, dx, dy) => { const m = a.m, r = (m.rot * Math.PI) / 180, lx = dx * m.face * m.sc, ly = dy * m.sc; return [m.x + lx * Math.cos(r) - ly * Math.sin(r), m.y + lx * Math.sin(r) + ly * Math.cos(r)]; };

    function drawFx(sh, u, t, cam) {
      for (const f of sh.fxs) {
        const on = u >= f.t0 && u < (f.t1 ?? f.t0 + f.dur); f.el.setAttribute("display", on ? "inline" : "none"); if (!on) continue;
        const k = (u - f.t0) / ((f.t1 ?? f.t0 + f.dur) - f.t0);
        if (f.k === "dust") {
          [...f.el.children].forEach((c, i) => { const sp = (i - 3) * 26 * (0.4 + k), r = 12 + 56 * EZ.out(k) * (0.6 + hash(i + 3) * 0.7); c.setAttribute("cx", (f.x - cam + sp).toFixed(1)); c.setAttribute("cy", (GROUND - 18 - 30 * EZ.out(k) * hash(i + 9)).toFixed(1)); c.setAttribute("r", r.toFixed(1)); c.setAttribute("opacity", (0.75 * (1 - k)).toFixed(2)); });
        } else if (f.k === "stars") {
          const a = actorById(sh, f.at), [cx, cy] = loc(a, f.dx, f.dy);
          [...f.el.children].forEach((c, i) => { const an = q(t) * 5 + (i * Math.PI) / 2, s = 0.7 + 0.3 * Math.sin(q(t) * 9 + i); c.setAttribute("transform", `translate(${(cx + Math.cos(an) * 78).toFixed(1)} ${(cy + (f.oy || 0) + Math.sin(an) * 26).toFixed(1)}) scale(${s.toFixed(2)})`); });
        } else if (f.k === "bang") {
          const a = actorById(sh, f.at), [cx, cy] = loc(a, f.dx, f.dy), s = EZ.out(clamp(k * 5)) * (1 + 0.06 * Math.sin(q(t) * 40));
          f.el.setAttribute("transform", `translate(${cx.toFixed(1)} ${cy.toFixed(1)}) scale(${s.toFixed(2)})`); const col = holeColor(cx, cy); f.el.querySelector(".h").setAttribute("fill", col);
        } else if (f.k === "rope") f.el.setAttribute("transform", `translate(${-cam} ${GROUND})`);
      }
    }

    let curShot = -1;
    function draw(t) {
      const si = Math.max(0, shots.findIndex((s, i) => t < s.t1 || i === shots.length - 1)), sh = SH[si], u = t - sh.s.t0;
      if (si !== curShot) { if (curShot >= 0) SH[curShot].g.setAttribute("display", "none"); sh.g.setAttribute("display", "inline"); curShot = si; }
      const fl = 1 + 0.03 * Math.sin(2 * Math.PI * 7.3 * t + 1.3) + 0.022 * Math.sin(2 * Math.PI * 12.1 * t + 0.4) + 0.012 * Math.sin(2 * Math.PI * 3.3 * t);
      cloth.setAttribute("r", (1250 * fl).toFixed(0)); halo.setAttribute("opacity", (0.85 + (fl - 1) * 5).toFixed(2));
      flames.forEach((f, i) => { const k = 1 + 0.18 * Math.sin(2 * Math.PI * (6.1 + i) * t + i * 2) + 0.1 * Math.sin(2 * Math.PI * 11.3 * t + i); const sn = 1 - EZ.io(clamp((t - (TOTAL - 0.55 + i * 0.1)) / 0.3)); f.setAttribute("transform", `translate(${lamps[i]} 1738) scale(${((0.92 + (k - 1) * 0.5) * sn).toFixed(3)} ${(k * sn).toFixed(3)})`); });
      // camera shake window
      let shx = 0, shy = 0; for (const w of sh.s.shake || []) if (u >= w[0] && u < w[1]) { const n = Math.floor(q(t) * 12); shx = (hash(n * 1.7) - 0.5) * 2 * w[2]; shy = (hash(n * 2.3 + 9) - 0.5) * 2 * w[2]; }
      const zz = sh.s.zoom === false ? [1, 1] : Array.isArray(sh.s.zoom) ? sh.s.zoom : [1, 1.05], z = lerp(zz[0], zz[1], clamp(u / (sh.s.dur || 1)));      // slow push-in on every shot unless zoom:false
      world.setAttribute("transform", `translate(${(shx + 540 * (1 - z)).toFixed(1)} ${(shy + 1500 * (1 - z)).toFixed(1)}) scale(${z.toFixed(4)})`);
      const cam = camOf(sh, u);
      for (const L of sh.layers) {
        const off = L.per ? -(((cam * L.par) % L.per) + L.per) % L.per : -cam * L.par; L.el.setAttribute("transform", `translate(${off.toFixed(1)} ${L.base})`);
        for (const it of L.its) { const col = holeColor(it.x + off, L.base + it.y); for (const h of it.hs) { h.setAttribute("fill", col); h.setAttribute("stroke", col); } }      // pierced holes warm up near the lamp
      }
      for (const a of sh.cast) place(a, u, t, cam);
      drawFx(sh, u, t, cam);
      // closing: iris shuts on the screen centre → "จบ" → the lamps snuff out
      const ck2 = clamp((t - (TOTAL - CL)) / 0.8), ik = EZ.io(ck2), eK = EZ.io(clamp((t - (TOTAL - CL + 0.7)) / 0.4)), snuff = EZ.io(clamp((t - (TOTAL - 0.55)) / 0.4));
      iris.setAttribute("display", ck2 > 0 ? "inline" : "none"); iris.setAttribute("r", (lerp(1300, 0, ik) + 1200).toFixed(0)); endm.setAttribute("opacity", (eK * (1 - snuff * 0.55)).toFixed(2));
      // wipes at the cuts (panel fully covers at the cut → scene swap hidden)
      let wl = 4000; for (let i = 1; i < shots.length; i++) { const d = t - shots[i].t0; if (Math.abs(d) < WIPE) { const k = (d + WIPE) / (2 * WIPE); wl = lerp(SCR.x + SCR.w, SCR.x - SCR.w - 140, EZ.io(k)); } }
      wipe.setAttribute("transform", `translate(${wl.toFixed(1)} 0)`);
      wipeH.setAttribute("fill", holeColor(clamp(wl + 40, 0, 1080), 900)); wipeH.setAttribute("stroke", holeColor(clamp(wl + 40, 0, 1080), 900));
      // lamp ignition at the start + close at the end
      const on = EZ.io(clamp(t / 1.0)); fade.setAttribute("opacity", (1 - on * (0.9 + 0.1 * fl)).toFixed(3));
    }
    const clock = {}; let ct = 0;
    Object.defineProperty(clock, "t", { get: () => ct, set: (v) => { ct = v; draw(v); } });
    tl.to(clock, { t: TOTAL, duration: TOTAL, ease: "none" }, 0);
    draw(0);
    return TOTAL;
  }
  window.SP = { build, POSES, PRESETS };
})();
// genhaha:e7c3f6f7c9d4
