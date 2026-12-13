// hose-kit.js — 1930s rubber-hose cartoon kit (genhaha-rubberhose skill; classic script; SVG + GSAP + Motion only: no images, no WebGL, no Math.random/Date).
// Noodle limbs are cubic-bezier paths whose `d` string is tweened (same command structure, so the numbers interpolate); the white gloves / shoes follow
// the same end points with the same ease. Everything bounces on a steady beat; the old-film layer (line boil, grain, scratches, flicker, vignette, iris) is built in.
//
//   <script src="hose-kit.js"></script>   after motion.js and captions.js, with hose.css; <div id="stage"> must exist (the kit builds an <svg> in it)
//   const S = Hose(tl, M, { seed: 7 });
//   const man = S.char({ x: 540, y: 1250, s: 1.15, noLegs: true, cap: true, tie: true });      // original design: white round face, black nightcap, bow tie
//   const bug = S.bug({ x: 900, y: 500, s: 1.3 });                                          // mosquito: pie eyes, proboscis, buzzing wings, noodle legs
//   man.face(0, "sleep"); man.bounceBeat(0, 4.5); man.pose("rest", 0, 0);
//   man.say("p2");  man.take(t);  man.pose("raise", t, 0.3);  man.hold("R", svg);
//   bug.buzz(t0, t1); bug.fly([[t0, x0, y0], [t1, x1, y1, rot]]); bug.face(t, "smug"); bug.proboscis(t, 0.3, "out");
//
// Order matters: every limb / mover keeps its own "where am I now" (build-time) so each tween starts where the last one ended — call limb tweens in time order per character.
// Faces: sleep grin shock angry cross sigh happy dizzy smug worry tender smirk pleased · Poses: rest chest hold raise up swingBack swingFwd point fist wave pinch
// S.cam(t,fx,fy,z,d) camera (d=0 → instant jump) · S.cut(t, {type:"iris"|"swipe"|"cut", cx, cy}) · S.iris(t, cx, cy, d, "close"|"open") · S.shake S.flash S.pop S.icon S.smear S.squash S.beat
// S.add(parent, svg) S.world S.fx S.T S.stroke(w,col)
(function () {
  window.Hose = function (tl, M, opts = {}) {
    const { CAP } = M;
    // GSAP + SVG: a group that has BOTH a translation (x,y) and a pivot (svgOrigin) drifts — GSAP re-derives the origin as the element moves.
    // So everything here keeps them apart: an outer group only translates (x,y), an inner group only rotates / scales about its own local origin.
    const NS = "http://www.w3.org/2000/svg";
    const T = Object.assign({ paper: "#f2ebd8", ink: "#14110e", tint: "#e6dcc0", shade: "#d3c6a2", warm: "#f4dfae", lw: 11 }, opts.palette || {});
    const CH = (window.TTS_TIMING && window.TTS_TIMING.chars) || [];
    const TOTAL = parseFloat(document.querySelector("#root").dataset.duration);
    const f = (n) => Math.round(n * 10) / 10;
    const rng = (seed) => () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    const rnd = rng(opts.seed ?? 7);
    const O = (x, y) => ({ svgOrigin: `${x} ${y}` });
    const stroke = (w = T.lw, col = T.ink) => `stroke="${col}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"`;
    const add = (parent, html, attrs) => { const g = document.createElementNS(NS, "g"); g.innerHTML = html; if (attrs) for (const k in attrs) g.setAttribute(k, attrs[k]); parent.appendChild(g); return g; };

    // ---------- svg scaffold ----------
    const stage = document.querySelector("#stage");
    const svg = document.createElementNS(NS, "svg");
    svg.setAttribute("viewBox", "0 0 1080 1920"); svg.setAttribute("width", "1080"); svg.setAttribute("height", "1920"); svg.id = "hk";
    const boilF = [3, 11, 23].map((sd, i) => `<filter id="boil${i}" x="-4%" y="-4%" width="108%" height="108%"><feTurbulence type="fractalNoise" baseFrequency="0.016" numOctaves="2" seed="${sd}" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="${opts.boil ?? 7}" xChannelSelector="R" yChannelSelector="G"/></filter>`).join("");
    const grainF = [1, 2, 3, 4].map((sd, i) => `<filter id="grain${i}" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="0.78" numOctaves="2" seed="${sd}"/><feColorMatrix type="matrix" values="0 0 0 0 0.09  0 0 0 0 0.07  0 0 0 0 0.04  1.8 0 0 0 -0.7"/></filter>`).join("");
    svg.innerHTML = `<defs>${boilF}${grainF}
      <filter id="blurS" x="-30%" y="-80%" width="160%" height="260%"><feGaussianBlur stdDeviation="10"/></filter>
      <radialGradient id="vig" cx="50%" cy="46%" r="78%"><stop offset="0.5" stop-color="#2a1c08" stop-opacity="0"/><stop offset="1" stop-color="#2a1c08" stop-opacity="0.5"/></radialGradient>
      <radialGradient id="paperGlow" cx="50%" cy="42%" r="70%"><stop offset="0" stop-color="#fff8e6" stop-opacity="0.55"/><stop offset="1" stop-color="#fff8e6" stop-opacity="0"/></radialGradient></defs>
    <rect id="bg" width="1080" height="1920" fill="${T.paper}"/>
    <g id="shk" data-layout-allow-overflow><g id="boil" data-layout-allow-overflow><g id="world" data-layout-allow-overflow></g></g></g>
    <rect width="1080" height="1920" fill="url(#paperGlow)" pointer-events="none"/>
    <rect id="hgrain" width="1080" height="1920" opacity="${opts.grain ?? 0.5}" style="mix-blend-mode:multiply" pointer-events="none"/>
    <rect id="flick" width="1080" height="1920" fill="#1b1206" opacity="0" pointer-events="none"/>
    <g id="dust" pointer-events="none" data-layout-allow-overflow></g>
    <rect width="1080" height="1920" fill="url(#vig)" pointer-events="none"/>
    <g id="fx" data-layout-allow-overflow></g>`;
    stage.appendChild(svg);
    const q = (s) => svg.querySelector(s);
    const shk = q("#shk"), boil = q("#boil"), world = q("#world"), fx = q("#fx"), dust = q("#dust"), grain = q("#hgrain"), flick = q("#flick");

    // ---------- old-film layer: line boil 8 fps · grain 12 fps · scratches / specks at seeded times · flicker ----------
    const filt = (el, id) => el.setAttribute("filter", `url(#${id})`);
    filt(boil, "boil0"); filt(grain, "grain0");
    for (let k = 1, t = 0; t < TOTAL + 0.2; k++, t = k / 8) tl.set(boil, { attr: { filter: `url(#boil${k % 3})` } }, t);
    for (let k = 1, t = 0; t < TOTAL + 0.2; k++, t = k / 12) tl.set(grain, { attr: { filter: `url(#grain${(k * 5) % 4})` } }, t);
    for (let k = 0; k * (1 / 12) < TOTAL; k++) tl.set(flick, { opacity: +(rnd() * 0.07).toFixed(3) }, k / 12);
    const nDust = Math.round(TOTAL * 1.8);
    for (let i = 0; i < nDust; i++) {
      const t = rnd() * (TOTAL - 0.2), x = Math.round(rnd() * 1080), isScratch = rnd() < 0.45;
      const el = document.createElementNS(NS, "path");
      if (isScratch) { const y = rnd() * 900, len = 260 + rnd() * 700, dx = (rnd() - 0.5) * 14; el.setAttribute("d", `M${x} ${f(y)} q${f(dx)} ${f(len / 2)} ${f(dx * 0.4)} ${f(len)}`); el.setAttribute("stroke", "#1b1206"); el.setAttribute("stroke-width", f(1 + rnd() * 1.8)); el.setAttribute("fill", "none"); el.setAttribute("opacity", 0.5); }
      else { const y = rnd() * 1920, r = 2 + rnd() * 6; el.setAttribute("d", `M${x} ${f(y)} q${f(r)} ${f(-r)} ${f(r * 2)} 0 q${f(-r * 0.2)} ${f(r * 1.4)} ${f(-r * 2)} ${f(r * 0.3)}Z`); el.setAttribute("fill", "#1b1206"); el.setAttribute("opacity", 0.55); }
      el.style.opacity = 0; dust.appendChild(el);
      tl.set(el, { opacity: isScratch ? 0.5 : 0.55 }, +t.toFixed(3)); tl.set(el, { opacity: 0 }, +(t + 0.07 + rnd() * 0.05).toFixed(3));
    }

    // ---------- noodle limbs ----------
    const D = (s, e, b1, b2) => {
      const vx = e[0] - s[0], vy = e[1] - s[1], L = Math.hypot(vx, vy) || 1, px = -vy / L, py = vx / L;
      return `M${f(s[0])} ${f(s[1])} C${f(s[0] + vx * 0.33 + px * b1)} ${f(s[1] + vy * 0.33 + py * b1)} ${f(s[0] + vx * 0.66 + px * b2)} ${f(s[1] + vy * 0.66 + py * b2)} ${f(e[0])} ${f(e[1])}`;
    };
    const GLOVE = `<circle cx="-15" cy="-27" r="12" fill="#fff" ${stroke(6)}/><circle cx="2" cy="-32" r="12" fill="#fff" ${stroke(6)}/><circle cx="19" cy="-26" r="11" fill="#fff" ${stroke(6)}/><circle cx="-29" cy="-4" r="11" fill="#fff" ${stroke(6)}/><circle cx="0" cy="0" r="29" fill="#fff" ${stroke(7)}/><path d="M-9 -8 v13 M1 -8 v13 M11 -8 v13" fill="none" ${stroke(4.5)}/>`;
    const SHOE = (side) => `<g transform="scale(${side} 1)"><ellipse cx="14" cy="-4" rx="46" ry="21" fill="${T.ink}"/><path d="M-12 -14 q22 -8 44 -2" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity="0.85"/></g>`;
    const limb = (parent, s, e0, o = {}) => {
      const st = { e: [...e0], b1: o.b1 ?? 0, b2: o.b2 ?? 0, rot: 0, last: -1 };
      const path = document.createElementNS(NS, "path");
      path.setAttribute("fill", "none"); path.setAttribute("stroke", o.col || T.ink); path.setAttribute("stroke-width", o.w ?? 20); path.setAttribute("stroke-linecap", "round"); path.setAttribute("d", D(s, st.e, st.b1, st.b2));
      parent.appendChild(path);
      const endPos = o.end ? add(parent, "") : null, end = endPos ? add(endPos, o.end) : null;   // endPos translates, end rotates about the hand
      if (end) { gsap.set(endPos, { x: st.e[0], y: st.e[1] }); gsap.set(end, { rotation: 0, ...O(0, 0) }); }
      const api = {
        path, end, endPos, st, s,
        // pose: { rel:[dx,dy] from the root of the limb | abs:[x,y], b1, b2, rot }; tween starts where the previous one ended
        to(t, d, P, ease = "power2.out") {
          const e = P.abs ? P.abs : [s[0] + P.rel[0], s[1] + P.rel[1]], b1 = P.b1 ?? st.b1, b2 = P.b2 ?? st.b2, rot = P.rot ?? st.rot;
          if (t < st.last - 0.001) console.warn(`hose: a limb tween at ${t.toFixed(2)} s is written after one at ${st.last.toFixed(2)} s — write each character's limb tweens in TIME ORDER`);
          st.last = Math.max(st.last, t);
          tl.fromTo(path, { attr: { d: D(s, st.e, st.b1, st.b2) } }, { attr: { d: D(s, e, b1, b2) }, duration: d, ease, immediateRender: false }, t);
          if (end) { tl.fromTo(endPos, { x: st.e[0], y: st.e[1] }, { x: e[0], y: e[1], duration: d, ease, immediateRender: false }, t); tl.fromTo(end, { rotation: st.rot }, { rotation: rot, duration: d, ease, immediateRender: false, ...O(0, 0) }, t); }
          st.e = e; st.b1 = b1; st.b2 = b2; st.rot = rot; return api;
        },
        at: () => ({ x: st.e[0], y: st.e[1] }),
      };
      return api;
    };

    // ---------- face (head-radius 100 units, y down; parent is already at the head centre) ----------
    const mk = { ink: T.ink };
    const pie = (x, ang, sz) => `<g transform="translate(${x} 2) rotate(${ang})"><path d="M0 0 L${sz} ${-sz * 0.6} L${sz} ${sz * 0.6}Z" fill="#fff"/></g>`;
    const EYES = {
      open: `<ellipse cx="-34" cy="4" rx="20" ry="28" fill="${T.ink}"/><ellipse cx="34" cy="4" rx="20" ry="28" fill="${T.ink}"/>${pie(-34, -12, 20)}${pie(34, -12, 20)}`,
      wide: `<ellipse cx="-36" cy="2" rx="27" ry="37" fill="#fff" ${stroke(7)}/><ellipse cx="36" cy="2" rx="27" ry="37" fill="#fff" ${stroke(7)}/><ellipse cx="-33" cy="4" rx="12" ry="17" fill="${T.ink}"/><ellipse cx="33" cy="4" rx="12" ry="17" fill="${T.ink}"/>`,
      closed: `<path d="M-56 2 Q-34 22 -12 2 M12 2 Q34 22 56 2" fill="none" ${stroke(8)}/>`,
      angry: `<ellipse cx="-34" cy="8" rx="20" ry="21" fill="${T.ink}"/><ellipse cx="34" cy="8" rx="20" ry="21" fill="${T.ink}"/>${pie(-34, 14, 16)}${pie(34, 14, 16)}<path d="M-64 -26 L-8 0 M64 -26 L8 0" fill="none" ${stroke(13)}/>`,
      lid: `<path d="M-54 6 A20 24 0 0 0 -14 6Z M14 6 A20 24 0 0 0 54 6Z" fill="${T.ink}"/><path d="M-60 6 H-8 M8 6 H60" fill="none" ${stroke(9)}/>`,
      cross: `<ellipse cx="-34" cy="4" rx="21" ry="28" fill="${T.ink}"/><ellipse cx="34" cy="4" rx="21" ry="28" fill="${T.ink}"/>${pie(-34, 20, 21)}<g transform="translate(34 2) rotate(160)"><path d="M0 0 L21 -12 L21 12Z" fill="#fff"/></g>`,
      happy: `<path d="M-56 12 Q-34 -14 -12 12 M12 12 Q34 -14 56 12" fill="none" ${stroke(8)}/>`,
      spiral: `<circle cx="-36" cy="4" r="27" fill="#fff" ${stroke(6)}/><circle cx="-36" cy="4" r="16" fill="none" ${stroke(5)}/><circle cx="-36" cy="4" r="5" fill="${T.ink}"/><circle cx="36" cy="4" r="27" fill="#fff" ${stroke(6)}/><circle cx="36" cy="4" r="16" fill="none" ${stroke(5)}/><circle cx="36" cy="4" r="5" fill="${T.ink}"/>`,
    };
    const MOUTH = {
      grin: `<path d="M-56 50 Q0 64 56 50 Q48 96 0 98 Q-48 96 -56 50Z" fill="${T.ink}" ${stroke(7)}/><path d="M-46 54 Q0 66 46 54 L42 70 Q0 78 -42 70Z" fill="#fff"/><path d="M-22 58 V72 M0 62 V76 M22 58 V72" fill="none" stroke="${T.ink}" stroke-width="3.5"/><ellipse cx="0" cy="88" rx="22" ry="7" fill="${T.shade}"/>`,
      smile: `<path d="M-36 58 Q0 94 36 58" fill="none" ${stroke(8)}/>`,
      flat: `<path d="M-26 70 H26" fill="none" ${stroke(8)}/>`,
      o: `<ellipse cx="0" cy="72" rx="21" ry="28" fill="${T.ink}"/>`,
      frown: `<path d="M-34 86 Q0 56 34 86" fill="none" ${stroke(8)}/>`,
      snore: `<ellipse cx="0" cy="70" rx="14" ry="19" fill="${T.ink}"/>`,
      grit: `<rect x="-46" y="56" width="92" height="32" rx="10" fill="#fff" ${stroke(7)}/><path d="M-23 58 V86 M0 58 V86 M23 58 V86 M-46 72 H46" fill="none" stroke="${T.ink}" stroke-width="4"/>`,
      talkA: `<ellipse cx="0" cy="68" rx="30" ry="16" fill="${T.ink}"/><ellipse cx="0" cy="74" rx="15" ry="6" fill="${T.shade}"/>`,
      talkB: `<ellipse cx="0" cy="72" rx="38" ry="29" fill="${T.ink}"/><path d="M-30 54 Q0 60 30 54 L28 64 Q0 70 -28 64Z" fill="#fff"/><ellipse cx="0" cy="90" rx="20" ry="8" fill="${T.shade}"/>`,
    };
    const FACES = { sleep: ["closed", "snore"], grin: ["open", "grin"], shock: ["wide", "o"], angry: ["angry", "grit"], cross: ["cross", "flat"], sigh: ["lid", "flat"], happy: ["happy", "smile"], dizzy: ["spiral", "o"], smug: ["lid", "grin"], worry: ["wide", "frown"], tender: ["happy", "smile"], smirk: ["lid", "smile"], pleased: ["open", "smile"] };
    const makeFace = (parent, k, o = {}) => {
      const root = add(parent, ""); gsap.set(root, { scaleX: k, scaleY: k });
      const eyesWrap = add(root, ""); gsap.set(eyesWrap, O(0, 4));
      const E = {}, Mo = {};
      for (const n in EYES) { E[n] = add(eyesWrap, EYES[n]); gsap.set(E[n], { opacity: 0 }); }
      if (o.nose !== false) add(root, `<ellipse cx="0" cy="34" rx="19" ry="13" fill="${T.ink}"/><path d="M-8 30 q5 -6 12 -3" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity="0.7"/>`);
      const mouthWrap = add(root, ""); gsap.set(mouthWrap, O(0, 70));
      for (const n in MOUTH) { Mo[n] = add(mouthWrap, MOUTH[n]); gsap.set(Mo[n], { opacity: 0 }); }
      const cur = { eyes: o.eyes || "open", mouth: o.mouth || "grin" };
      gsap.set(E[cur.eyes], { opacity: 1 }); gsap.set(Mo[cur.mouth], { opacity: 1 });
      const setEyes = (t, n) => { for (const k2 in E) tl.set(E[k2], { opacity: k2 === n ? 1 : 0 }, t); cur.eyes = n; };
      const setMouth = (t, n) => { for (const k2 in Mo) tl.set(Mo[k2], { opacity: k2 === n ? 1 : 0 }, t); cur.mouth = n; };
      return { root, eyesWrap, mouthWrap, cur, setEyes, setMouth,
        face(t, name) { const p = FACES[name]; if (!p) throw new Error(`no face "${name}"`); setEyes(t, p[0]); setMouth(t, p[1]); },
        pop(t, amt = 1.35, d = 0.18) { tl.fromTo(eyesWrap, { scaleX: 1, scaleY: 1 }, { scaleX: amt, scaleY: amt, duration: 0.08, ease: "power3.out", immediateRender: false }, t); tl.to(eyesWrap, { scaleX: 1, scaleY: 1, duration: d + 0.4, ease: "elastic.out(1,0.35)" }, t + 0.08); } };
    };

    // ---------- poses (right arm: [dx,dy] from the shoulder + bends + glove angle; the left arm is mirrored unless the pose gives {L,R}) ----------
    const P = (dx, dy, b1 = 0, b2 = 0, rot = 0) => ({ rel: [dx, dy], b1, b2, rot });
    const mirror = (p) => p.abs ? p : { rel: [-p.rel[0], p.rel[1]], b1: -p.b1, b2: -p.b2, rot: -p.rot };
    const POSES = {
      rest: P(80, 100, 24, -20), chest: P(26, 108, -30, 24), hold: P(98, 44, 22, -14), raise: P(16, -310, 14, -16), up: P(78, -214, 26, -20),
      swingBack: P(120, -250, 36, -22), swingFwd: P(176, 92, 40, -10), point: P(210, -26, 8, -8), fist: P(66, -96, -30, 30), wave: P(92, -168, 30, -26), pinch: P(78, 66, 20, -16),
      cheer: P(120, -230, 30, -20), flop: P(120, 140, 40, -16), stretch: P(150, -190, 16, -26),
    };
    const MAN = { shoulder: 62, sy: -320, hipX: 36, hipY: -190, head: -470 };

    // ---------- the man (original design: white round face, nightcap, bow tie, white gloves, round shoes) ----------
    const char = (o = {}) => {
      const sc = o.s ?? 1, flip = o.flip ? -1 : 1;
      const root = add(o.layer || world, ""); root.classList.add("hc");
      gsap.set(root, { x: o.x ?? 540, y: o.y ?? 1250 });
      const scG = add(root, ""); gsap.set(scG, { scaleX: sc * flip, scaleY: sc, ...O(0, 0) });
      const bob = add(scG, ""); gsap.set(bob, O(0, 0));
      if (!o.noShadow) add(bob, `<ellipse cx="0" cy="6" rx="150" ry="18" fill="#000" opacity="0.16" filter="url(#blurS)"/>`);
      const legs = o.noLegs ? null : [-1, 1].map((sd) => limb(bob, [sd * MAN.hipX, MAN.hipY], [sd * 46, -16], { b1: sd * 16, b2: -sd * 16, w: 24, end: SHOE(sd) }));
      const up = add(bob, ""); gsap.set(up, O(0, MAN.hipY));
      add(up, `<path d="M-72 -338 C-96 -300 -102 -232 -80 -186 Q0 -164 80 -186 C102 -232 96 -300 72 -338 Q0 -356 -72 -338Z" fill="#fff" ${stroke(T.lw)}/><path d="M-60 -330 C-80 -290 -84 -236 -70 -200" fill="none" stroke="${T.tint}" stroke-width="12" stroke-linecap="round" opacity="0.9"/><circle cx="0" cy="-286" r="7" fill="${T.ink}"/><circle cx="0" cy="-246" r="7" fill="${T.ink}"/><circle cx="0" cy="-206" r="7" fill="${T.ink}"/>`);
      const arms = [-1, 1].map((sd) => limb(up, [sd * MAN.shoulder, MAN.sy], [sd * MAN.shoulder + sd * 80, MAN.sy + 100], { b1: sd * 24, b2: -sd * 20, w: 21, end: GLOVE }));
      const headG = add(up, ""); gsap.set(headG, O(0, -372));
      const capG = o.cap === false ? null : add(headG, `<path d="M-112 -470 C-118 -592 -44 -652 38 -642 C104 -634 138 -590 156 -532 C196 -512 238 -470 234 -396 C226 -432 176 -462 124 -462 L112 -472 Q0 -540 -112 -470Z" fill="${T.ink}"/><path d="M-104 -486 Q0 -560 106 -488" fill="none" stroke="#fff" stroke-width="7" stroke-linecap="round" opacity="0.85"/><circle cx="234" cy="-390" r="21" fill="#fff" ${stroke(7)}/>`);
      // head sits ABOVE the cap's lower edge so the cap reads as worn: head first, cap on top
      const head = add(headG, `<ellipse cx="-112" cy="-466" rx="20" ry="26" fill="#fff" ${stroke(8)}/><ellipse cx="112" cy="-466" rx="20" ry="26" fill="#fff" ${stroke(8)}/><ellipse cx="0" cy="-470" rx="110" ry="106" fill="#fff" ${stroke(T.lw)}/>`);
      headG.insertBefore(head, headG.firstChild);
      const faceG = add(headG, `<g transform="translate(0 -470)"></g>`).firstChild;
      const fc = makeFace(faceG, 1, { eyes: "open", mouth: "grin" });
      if (o.tie !== false) { const tie = add(up, `<path d="M0 -362 L-44 -388 L-44 -340 Z M0 -362 L44 -388 L44 -340 Z" fill="${T.ink}" ${stroke(6)}/><circle cx="0" cy="-362" r="11" fill="${T.ink}"/>`); up.insertBefore(tie, headG); }
      const restPose = o.rest || "rest";
      const setPose = (p, t, d, ease) => {
        const Q = typeof p === "string" ? POSES[p] : p, R = Q.R || Q, L = Q.L || mirror(R);
        if (!Q) throw new Error("no pose " + p);
        arms[1].to(t, d, R, ease); arms[0].to(t, d, L, ease);
      };
      // instant initial pose
      { const R = POSES[restPose]; arms[1].st.b1 = R.b1; arms[1].st.b2 = R.b2; arms[1].st.e = [MAN.shoulder + R.rel[0], MAN.sy + R.rel[1]]; arms[0].st.b1 = -R.b1; arms[0].st.b2 = -R.b2; arms[0].st.e = [-MAN.shoulder - R.rel[0], MAN.sy + R.rel[1]];
        arms.forEach((a) => { a.path.setAttribute("d", D(a.s, a.st.e, a.st.b1, a.st.b2)); gsap.set(a.endPos, { x: a.st.e[0], y: a.st.e[1] }); }); }
      const pt = (x, y) => ({ x: (o.x ?? 540) + x * sc * flip, y: (o.y ?? 1250) + y * sc });   // local point → world (no lean / bounce)
      const api = {
        root, bob, up, headG, face: fc, arms, legs, pt, MAN,
        pose: (p, t, d = 0.3, ease) => { setPose(p, t, d, ease); return api; },
        faceTo: (t, name) => { fc.face(t, name); return api; },
        mouth: (t, name) => { fc.setMouth(t, name); return api; },
        eyes: (t, name) => { fc.setEyes(t, name); return api; },
        lean(t, deg, d = 0.3) { tl.to(up, { rotation: deg, duration: d, ease: "power2.out" }, t); return api; },
        tilt(t, deg, d = 0.25) { tl.to(headG, { rotation: deg, duration: d, ease: "power2.out" }, t); return api; },
        squash(t, amt = 0.14, d = 0.12) { S.squash(up, t, amt, d, 0, MAN.hipY); return api; },
        hop(t, h = 50, d = 0.2) { tl.to(root, { y: `-=${h}`, duration: d, ease: "power2.out", yoyo: true, repeat: 1 }, t); return api; },
        show(t) { tl.set(root, { opacity: 1 }, t); return api; }, hide(t) { tl.set(root, { opacity: 0 }, t); return api; },
        // steady beat: the whole body squashes on a ~0.5 s period, cap bobble flops on the off-beat
        bounceBeat(t0, t1, period = 0.5, amt = 0.035) {
          const n = Math.max(1, Math.floor((t1 - t0) / period));
          tl.fromTo(bob, { scaleY: 1, scaleX: 1 }, { scaleY: 1 - amt, scaleX: 1 + amt * 0.7, duration: period / 2, ease: "sine.inOut", yoyo: true, repeat: n * 2 - 1, immediateRender: false }, t0);
          if (capG) tl.fromTo(capG, { rotation: -2 }, { rotation: 3, duration: period / 2, ease: "sine.inOut", yoyo: true, repeat: n * 2 - 1, immediateRender: false, ...O(120, -520) }, t0);
          return api;
        },
        // cartoon double-take: body stretches up, eyes pop, jaw drops, then settles with an elastic wobble
        take(t, face = "shock") {
          fc.face(t, face); fc.pop(t);
          tl.fromTo(up, { scaleY: 1, scaleX: 1 }, { scaleY: 1.16, scaleX: 0.9, duration: 0.09, ease: "power3.out", immediateRender: false, ...O(0, MAN.hipY) }, t);
          tl.to(up, { scaleY: 1, scaleX: 1, duration: 0.7, ease: "elastic.out(1,0.3)", ...O(0, MAN.hipY) }, t + 0.09);
          tl.fromTo(fc.mouthWrap, { scaleY: 1 }, { scaleY: 1.5, duration: 0.1, ease: "power2.out", immediateRender: false }, t); tl.to(fc.mouthWrap, { scaleY: 1, duration: 0.5, ease: "elastic.out(1,0.4)" }, t + 0.12);
          return api;
        },
        hold(side, html) { const a = arms[side === "L" ? 0 : 1]; return add(a.end, html); },
        // noodle legs (needs legs): steps across [t0, t1] to world x = toX, body bounces with each step
        walk(t0, t1, toX, step = 0.4) {
          if (!legs) return api;
          const x0 = gsap.getProperty(root, "x"), dir = Math.sign(toX - x0) || 1, n = Math.max(2, Math.round((t1 - t0) / step)), h = (t1 - t0) / n;
          tl.fromTo(root, { x: x0 }, { x: toX, duration: t1 - t0, ease: "none", immediateRender: false }, t0);
          for (let i = 0; i < n; i++) {
            const t = t0 + i * h, mv = legs[i % 2], ot = legs[(i + 1) % 2], sd = i % 2 ? 1 : -1;
            mv.to(t, h * 0.5, { abs: [sd * 46 + dir * 44, -66], b1: sd * 10, b2: -sd * 24 }, "power1.out");
            mv.to(t + h * 0.5, h * 0.5, { abs: [sd * 46 + dir * 30, -16], b1: sd * 16, b2: -sd * 16 }, "power1.in");
            ot.to(t, h, { abs: [-sd * 46 - dir * 30, -16] }, "none");
            tl.fromTo(bob, { y: 0 }, { y: -14, duration: h * 0.5, yoyo: true, repeat: 1, ease: "sine.out", immediateRender: false }, t);
          }
          legs[0].to(t1, 0.15, { abs: [-46, -16], b1: -16, b2: 16 }); legs[1].to(t1, 0.15, { abs: [46, -16], b1: 16, b2: -16 });
          return api;
        },
        // mouth flaps on the real per-character TTS timing of caption line `key` (consonant starts ≥ 0.12 s apart, two mouth shapes); gest: [pose,…] cycles hand gestures
        say(key, so = {}) {
          const i = CAP.findIndex((c) => c.key === key), c = CAP[i];
          if (!c) throw new Error(`no caption key "${key}"`);
          const plain = [...c.text.replace(/[\[\]]/g, "")];
          const ts = CH[i] && CH[i].length === plain.length ? CH[i] : plain.map((_, k) => c.start + (k / plain.length) * Math.max(0.3, c.end - c.start - 0.25));
          const rest = so.rest || fc.cur.mouth; let last = -9, n = 0; const opens = [];
          plain.forEach((ch, k) => { if (!/[ก-ฮะาำเ-ๆA-Za-z0-9]/.test(ch)) return; if (ts[k] - last >= 0.12) { opens.push(ts[k]); last = ts[k]; } });
          opens.forEach((t, j) => { const nxt = opens[j + 1] ?? c.end, big = [1, 0, 1, 1, 0, 1][n++ % 6]; fc.setMouth(t, big ? "talkB" : "talkA"); fc.setMouth(Math.min(nxt - 0.02, t + 0.13), "flat"); });
          fc.setMouth(c.end, rest);
          if (so.gest) { let k = 0; for (let t = c.start; t < c.end - 0.4; t += 1.0) setPose(so.gest[k++ % so.gest.length], t, 0.3); }
          return api;
        },
      };
      return api;
    };

    // ---------- the mosquito (faces right; flip with .flip(t, -1)) ----------
    const bug = (o = {}) => {
      const sc = o.s ?? 1;
      const root = add(o.layer || world, ""); gsap.set(root, { x: o.x ?? 540, y: o.y ?? 500 });
      const rotG = add(root, ""); gsap.set(rotG, { rotation: 0, scaleX: sc, scaleY: sc, ...O(0, 0) });
      const flipG = add(rotG, ""); gsap.set(flipG, O(0, 0));
      const bob = add(flipG, ""); gsap.set(bob, O(0, 0));
      const wingB = add(bob, `<ellipse cx="-34" cy="-34" rx="62" ry="17" fill="#fff" fill-opacity="0.8" ${stroke(6)}/>`); gsap.set(wingB, { rotation: -28, ...O(-4, -26) });
      const legW = add(bob, "");
      [[-8, 34, -30, 100, 10, -12], [14, 38, 12, 106, -14, 12], [32, 34, 56, 98, 12, -10]].forEach(([sx, sy, ex, ey, b1, b2]) => limb(legW, [sx, sy], [ex, ey], { b1, b2, w: 6.5, end: `<circle r="5.5" fill="${T.ink}"/>` }));
      add(bob, `<ellipse cx="-56" cy="8" rx="58" ry="31" fill="#fff" ${stroke(8)}/><path d="M-90 -18 Q-80 8 -90 34 M-62 -24 Q-52 8 -62 38 M-34 -22 Q-26 8 -34 34" fill="none" ${stroke(7)}/>`);
      add(bob, `<path d="M26 -34 Q18 -76 -2 -86 M40 -30 Q50 -72 72 -78" fill="none" ${stroke(5)}/><circle cx="12" cy="0" r="46" fill="#fff" ${stroke(8)}/>`);
      const prob = limb(bob, [52, 14], [168, 30], { b1: 4, b2: -6, w: 7 });
      const faceG = add(bob, `<g transform="translate(14 -2)"></g>`).firstChild;
      const fc = makeFace(faceG, 0.46, { nose: false, eyes: "open", mouth: "smile" });
      const wingF = add(bob, `<ellipse cx="-34" cy="-34" rx="62" ry="17" fill="#fff" fill-opacity="0.85" ${stroke(6)}/>`); gsap.set(wingF, { rotation: -42, ...O(-4, -26) });
      const api = {
        root, rotG, bob, flipG, face: fc, prob,
        scale(t, k) { if (k * sc < 0.4) console.warn(`hose: bug.scale(${t.toFixed(2)}, ${k}) makes the bug tiny on a phone — keep it ≥ 0.4 (zoom the camera in instead)`); tl.set(rotG, { scaleX: k, scaleY: k, ...O(0, 0) }, t); return api; },
        faceTo: (t, name) => { fc.face(t, name); return api; },
        proboscis(t, d, mode = "out") { prob.to(t, d, mode === "out" ? { abs: [168, 30], b1: 4, b2: -6 } : mode === "down" ? { abs: [128, 108], b1: 8, b2: -4 } : { abs: [88, 14], b1: 0, b2: 0 }); return api; },
        flip(t, dir = -1) { tl.to(flipG, { scaleX: dir, duration: 0.1 }, t); return api; },
        // wings beat between [t0, t1] (tiny, fast, out of phase)
        buzz(t0, t1, per = 0.05) {
          const n = Math.max(1, Math.round((t1 - t0) / per / 2));
          tl.fromTo(wingF, { rotation: -62 }, { rotation: -10, duration: per, ease: "none", yoyo: true, repeat: n * 2 - 1, immediateRender: false, ...O(-4, -26) }, t0);
          tl.fromTo(wingB, { rotation: -10 }, { rotation: -52, duration: per, ease: "none", yoyo: true, repeat: n * 2 - 1, immediateRender: false, ...O(-4, -26) }, t0);
          tl.fromTo(bob, { y: 0 }, { y: -9, duration: per * 3, ease: "sine.inOut", yoyo: true, repeat: Math.max(1, Math.round((t1 - t0) / (per * 3))) - 1, immediateRender: false }, t0);
          return api;
        },
        // waypoints [[t, x, y, rotation?], …]: smooth flight, the first point is the start
        fly(pts, ease = "sine.inOut") {
          gsap.set(root, { x: pts[0][1], y: pts[0][2] }); gsap.set(rotG, { rotation: pts[0][3] || 0 });
          for (let i = 1; i < pts.length; i++) if (pts[i][0] < pts[i - 1][0]) console.warn(`hose: bug.fly waypoint ${i} at ${pts[i][0].toFixed(2)} s comes before ${pts[i - 1][0].toFixed(2)} s — waypoints must be in TIME ORDER`);
          for (let i = 1; i < pts.length; i++) { const [t1, x, y, r = 0] = pts[i], [t0, px, py, pr = 0] = pts[i - 1];
            tl.fromTo(root, { x: px, y: py }, { x, y, duration: t1 - t0, ease, immediateRender: false }, t0);
            tl.fromTo(rotG, { rotation: pr }, { rotation: r, duration: t1 - t0, ease, immediateRender: false, ...O(0, 0) }, t0); }
          return api;
        },
        squash(t, amt = 0.2, d = 0.1) { S.squash(bob, t, amt, d, 0, 30); return api; },
        hide(t) { tl.set(root, { opacity: 0 }, t); return api; }, show(t) { tl.set(root, { opacity: 1 }, t); return api; },
      };
      return api;
    };

    // ---------- camera, transitions, gags ----------
    // camera: the world's transform ATTRIBUTE is tweened as a matrix string (GSAP's svgOrigin bookkeeping drifts on a group this big, so GSAP never transforms #world)
    const MX = (x, y, z) => `matrix(${f(z * 1000) / 1000} 0 0 ${f(z * 1000) / 1000} ${f(x)} ${f(y)})`;
    const camSt = { x: 0, y: 0, z: 1, last: -1 };
    world.setAttribute("transform", MX(0, 0, 1));
    const cam = (t, fx0, fy0, z = 1, d = 0.7, ease = "power2.inOut") => {
      const X = 540 - fx0 * z, Y = 960 - fy0 * z;
      if (t < camSt.last - 0.001) console.warn(`hose: S.cam at ${t.toFixed(2)} s is written after one at ${camSt.last.toFixed(2)} s — write camera moves in TIME ORDER`);
      camSt.last = Math.max(camSt.last, t);
      tl.fromTo(world, { attr: { transform: MX(camSt.x, camSt.y, camSt.z) } }, { attr: { transform: MX(X, Y, z) }, duration: Math.max(d, 0.001), ease: d > 0 ? ease : "none", immediateRender: false }, t);   // d = 0 → instant jump
      Object.assign(camSt, { x: X, y: Y, z });
    };
    const shake = (t, amp = 14, n = 7) => { for (let i = 0; i < n; i++) tl.to(shk, { x: (i % 2 ? -1 : 1) * amp * (1 - i / n), y: (i % 2 ? 1 : -1) * amp * 0.5 * (1 - i / n), duration: 0.045 }, t + i * 0.045); tl.to(shk, { x: 0, y: 0, duration: 0.04 }, t + n * 0.045); };
    const flashEl = add(fx, `<rect width="1080" height="1920" fill="#fffaf0"/>`); gsap.set(flashEl, { opacity: 0 });
    const flash = (t, a = 0.85) => { tl.set(flashEl, { opacity: a }, t); tl.to(flashEl, { opacity: 0, duration: 0.22 }, t + 0.03); };
    // iris: a huge black ring, hole radius = r − strokeWidth/2 (so it closes to a point at r = sw/2)
    const SW = 3400, irisEl = document.createElementNS(NS, "circle");
    irisEl.setAttribute("cx", 540); irisEl.setAttribute("cy", 960); irisEl.setAttribute("r", SW / 2 + 1350); irisEl.setAttribute("fill", "none"); irisEl.setAttribute("stroke", "#0b0804"); irisEl.setAttribute("stroke-width", SW); irisEl.style.opacity = 0; fx.appendChild(irisEl);
    const iris = (t, cx, cy, d = 0.4, mode = "close", ease) => {
      tl.set(irisEl, { attr: { cx, cy }, opacity: 1 }, t - 0.001);
      if (mode === "close") tl.fromTo(irisEl, { attr: { r: SW / 2 + 1350 } }, { attr: { r: SW / 2 }, duration: d, ease: ease || "power2.in", immediateRender: false }, t);
      else { tl.fromTo(irisEl, { attr: { r: SW / 2 } }, { attr: { r: SW / 2 + 1350 }, duration: d, ease: ease || "power2.out", immediateRender: false }, t); tl.set(irisEl, { opacity: 0 }, t + d + 0.001); }
    };
    // scene change: iris closes on (cx,cy) ending at t, `at` runs at t (jump the camera / swap layers), iris opens
    const cut = (t, so = {}) => {
      const type = so.type || "iris", cx = so.cx ?? 540, cy = so.cy ?? 960;
      if (type === "iris") { iris(t - (so.d ?? 0.26), cx, cy, so.d ?? 0.26, "close"); iris(t + 0.02, so.ox ?? cx, so.oy ?? cy, so.d ?? 0.26, "open"); }
      else if (type === "swipe") { const el = add(fx, `<rect x="-260" y="-100" width="1600" height="2120" fill="#0b0804" transform="skewX(-10)"/>`).firstChild; gsap.set(el, { x: -2100, ...O(0, 0) }); tl.fromTo(el, { x: -2100 }, { x: 0, duration: 0.16, ease: "power2.in", immediateRender: false }, t - 0.16); tl.to(el, { x: 2100, duration: 0.2, ease: "power2.out" }, t); }
      else flash(t, 0.9);
    };
    const pop = (el, t, cx, cy, d = 0.32) => tl.fromTo(el, { opacity: 0, scaleX: 0.1, scaleY: 0.1, ...O(cx, cy) }, { opacity: 1, scaleX: 1, scaleY: 1, duration: d, ease: "back.out(2.6)", immediateRender: false, ...O(cx, cy) }, t);
    const squash = (el, t, amt = 0.15, d = 0.12, ox = 0, oy = 0) => {
      tl.fromTo(el, { scaleY: 1, scaleX: 1 }, { scaleY: 1 - amt, scaleX: 1 + amt * 0.7, duration: d, ease: "power2.in", immediateRender: false, ...O(ox, oy) }, t);
      tl.to(el, { scaleY: 1, scaleX: 1, duration: 0.55, ease: "elastic.out(1,0.3)", ...O(ox, oy) }, t + d);
    };
    // steady-beat squash for any element (props, clock, lamp…): ~0.5 s period, about (ox,oy)
    const beat = (el, t0, t1, ox = 0, oy = 0, o = {}) => {
      const per = o.period ?? 0.5, n = Math.max(1, Math.floor((t1 - t0) / per));
      tl.fromTo(el, { scaleY: 1, scaleX: 1, rotation: 0 }, { scaleY: 1 - (o.amt ?? 0.03), scaleX: 1 + (o.amt ?? 0.03) * 0.7, rotation: o.rot ?? 0, duration: per / 2, ease: "sine.inOut", yoyo: true, repeat: n * 2 - 1, immediateRender: false, ...O(ox, oy) }, t0);
    };
    // motion-smear arc: a stroke that draws itself and fades (swings, flybys)
    const smear = (t, d, o = {}) => {
      const el = document.createElementNS(NS, "path"); el.setAttribute("d", d); el.setAttribute("pathLength", 100); el.setAttribute("fill", "none"); el.setAttribute("stroke", o.col || T.ink); el.setAttribute("stroke-width", o.w ?? 9); el.setAttribute("stroke-linecap", "round"); el.setAttribute("stroke-dasharray", "100 100"); el.style.opacity = 0;
      (o.layer || world).appendChild(el);
      tl.fromTo(el, { strokeDashoffset: 100, opacity: 0.9 }, { strokeDashoffset: 0, duration: o.dur ?? 0.12, ease: "none", immediateRender: false }, t);
      tl.to(el, { opacity: 0, duration: 0.16 }, t + (o.dur ?? 0.12)); return el;
    };
    const ICON = {
      bang: `<path d="M-14 -70 L14 -70 L8 -18 L-8 -18Z" fill="${T.ink}"/><circle cx="0" cy="4" r="10" fill="${T.ink}"/>`,
      quest: `<path d="M-26 -40 Q-26 -74 0 -74 Q28 -74 28 -46 Q28 -26 4 -16 L4 0" fill="none" ${stroke(14)}/><circle cx="4" cy="26" r="9" fill="${T.ink}"/>`,
      sweat: `<path d="M0 -34 Q-22 0 0 20 Q22 0 0 -34Z" fill="#fff" ${stroke(6)}/>`,
      star: `<path d="M0 -40 L10 -12 L40 -12 L16 6 L25 36 L0 18 L-25 36 L-16 6 L-40 -12 L-10 -12Z" fill="#fff" ${stroke(7)}/>`,
      zzz: `<g fill="none" ${stroke(9)}><path d="M-36 -34 h30 l-30 36 h30 M12 -76 h24 l-24 28 h24"/></g>`,
      heart: `<path d="M0 28 C-50 -6 -26 -50 0 -22 C26 -50 50 -6 0 28Z" fill="#fff" ${stroke(7)}/>`,
      sting: `<g fill="none" ${stroke(7)}><path d="M-46 0 L-18 0 M18 0 L46 0 M0 -46 L0 -18 M-32 -32 L-14 -14 M32 -32 L14 -14"/></g>`,
    };
    const icon = (kind, x, y, t, d = 1.1, s = 1) => { const g = add(world, ""), h = add(g, `<g transform="scale(${s})">${ICON[kind]}</g>`); gsap.set(g, { x, y }); gsap.set(h, { opacity: 0 }); pop(h, t, 0, 0, 0.26); tl.to(g, { y: y - 16, duration: d, ease: "none" }, t); tl.set(h, { opacity: 0 }, t + d); return g; };
    const layer = (name) => { const g = add(world, "", { id: "ly-" + name }); return g; };

    const S = { T, svg, world, fx, shk, char, bug, limb, makeFace, cam, cut, iris, shake, flash, pop, squash, beat, smear, icon, layer, add, stroke, O, rnd, f, POSES, GLOVE, P, mirror, MAN };
    return S;
  };
})();
// genhaha:71f0edee535c
