// ts-rig.js — the puppet rig of twist-story: ONE slim body → any character by palette + options. Same structure/API as story-2d's rig (the engine copy in ts-kit.js reads
// window.TS_RIG), but a different LOOK: NO ink outline (flat fills + one darker side-plane for volume), big round head, tapered slim torso, dot eyes with a tiny highlight,
// NO nose, blush cheeks in warm scenes, props that mark identity (cap, scarf, sarong, grey hair …). Flat colours only (no filter/blur/blend/mask → HyperFrames fast capture stays on).
//   def = { skin, hair:{style,color}, top, bottom, shoe, build (width ×), lower:"sarong"|"skirt", sleeve (long-sleeve colour), acc:[…], accent, back:true (seen from behind), face }
// Origin (0,0) = ground between the feet, faces the camera, ≈ 420 px tall at s=1 (head top ≈ −425), head centre (0,−345) radius 80.
(function () {
  const f1 = (n) => Math.round(n * 10) / 10;
  const shade = (hex, k) => { const n = parseInt(hex.slice(1), 16), c = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => Math.max(0, Math.min(255, Math.round(k < 0 ? v * (1 + k) : v + (255 - v) * k)))); return "#" + c.map((v) => v.toString(16).padStart(2, "0")).join(""); };
  const DARK = "#1c1a22", LIP = "#8a4046";
  // a rounded flat shape without an outline: stroke in the SAME colour rounds the corners
  const blob = (d, fill, r = 8) => `<path d="${d}" fill="${fill}" stroke="${fill}" stroke-width="${r}" stroke-linejoin="round"/>`;
  const cap = (x, y, w, h, fill) => `<rect x="${f1(x)}" y="${f1(y)}" width="${f1(w)}" height="${f1(h)}" rx="${f1(w / 2)}" fill="${fill}"/>`;

  // ---- faces (head centre 0,0, radius 80). Dot eyes, no nose. One visible at a time (opacity switch by the engine).
  const dot = (x, o = {}) => `<circle cx="${x}" cy="${o.y ?? -4}" r="${o.r ?? 8.5}" fill="${DARK}"/><circle cx="${x - 2.6}" cy="${(o.y ?? -4) - 3}" r="${(o.r ?? 8.5) * 0.28}" fill="#fff" opacity="0.85"/>`;
  const white = (x, o = {}) => `<ellipse cx="${x}" cy="${o.y ?? -4}" rx="${o.rx ?? 15}" ry="${o.ry ?? 17}" fill="#f6f2ea"/><circle cx="${x + (o.px ?? 0)}" cy="${(o.y ?? -4) + (o.py ?? 0)}" r="${o.pr ?? 4.2}" fill="${DARK}"/>`;
  const brow = (x, a, o = {}) => `<path d="M${x - 14} ${(o.y ?? -32) - a / 2} L${x + 14} ${(o.y ?? -32) + a / 2}" stroke="${o.c ?? "#3a2a22"}" stroke-width="${o.w ?? 5}" stroke-linecap="round"/>`;
  const mouth = (d, o = {}) => `<path d="${d}" fill="${o.fill ?? "none"}" stroke="${o.c ?? LIP}" stroke-width="${o.w ?? 5}" stroke-linecap="round" stroke-linejoin="round"/>`;
  const FACES = {
    neutral: () => `${dot(-27)}${dot(27)}${mouth("M-12 40 Q0 45 12 40")}`,
    smile:   () => `${dot(-27)}${dot(27)}${mouth("M-20 34 Q0 58 20 34")}`,
    smirk:   () => `${dot(-27)}${dot(27)}${brow(27, -8, { y: -28 })}${mouth("M-14 42 Q6 48 20 32")}`,
    worry:   () => `${dot(-27, { y: -2 })}${dot(27, { y: -2 })}${brow(-27, -12, { y: -30 })}${brow(27, 12, { y: -30 })}${mouth("M-14 46 Q-6 38 0 44 Q6 50 14 42")}`,
    sad:     () => `${dot(-27, { y: 0 })}${dot(27, { y: 0 })}${brow(-27, -14, { y: -28 })}${brow(27, 14, { y: -28 })}${mouth("M-16 48 Q0 34 16 48")}`,
    scared:  () => `${white(-27, { rx: 16, ry: 19, pr: 3.6 })}${white(27, { rx: 16, ry: 19, pr: 3.6 })}${brow(-27, 10, { y: -42 })}${brow(27, -10, { y: -42 })}<ellipse cx="0" cy="46" rx="11" ry="14" fill="#5a2430"/>`,
    shock:   () => `${white(-27, { rx: 17, ry: 20, pr: 3.2, py: 1 })}${white(27, { rx: 17, ry: 20, pr: 3.2, py: 1 })}${brow(-27, 8, { y: -44 })}${brow(27, -8, { y: -44 })}<ellipse cx="0" cy="48" rx="13" ry="17" fill="#5a2430"/>`,
    // blank stare: round pale eyes, tiny pupils, flat mouth
    blank:   () => `${white(-27, { rx: 17, ry: 19, pr: 3.4 })}${white(27, { rx: 17, ry: 19, pr: 3.4 })}${mouth("M-12 44 H12")}`,
    sleepy:  () => `<path d="M-40 -4 Q-27 4 -14 -4 M14 -4 Q27 4 40 -4" fill="none" stroke="${DARK}" stroke-width="6" stroke-linecap="round"/>${mouth("M-9 42 Q0 46 9 42")}`,
    cry:     () => `<path d="M-40 -2 Q-27 -14 -14 -2 M14 -2 Q27 -14 40 -2" fill="none" stroke="${DARK}" stroke-width="6" stroke-linecap="round"/><path d="M-30 12 q-7 18 0 24 q7 -6 0 -24z M30 12 q-7 18 0 24 q7 -6 0 -24z" fill="#7fc8ee"/>${mouth("M-18 54 Q0 38 18 54")}`,
    // the creepy wide grin: huge pale eyes with dark rings, a cheek-to-cheek mouth with a row of teeth
    grin:    () => `<ellipse cx="-27" cy="4" rx="21" ry="12" fill="#6a5048" opacity="0.5"/><ellipse cx="27" cy="4" rx="21" ry="12" fill="#6a5048" opacity="0.5"/>${white(-27, { rx: 18, ry: 20, pr: 3.4, py: 1 })}${white(27, { rx: 18, ry: 20, pr: 3.4, py: 1 })}${brow(-27, 8, { y: -38 })}${brow(27, -8, { y: -38 })}<path d="M-50 22 Q0 86 50 22 Q0 46 -50 22Z" fill="#3a1420"/><path d="M-46 25 Q0 52 46 25 L40 33 Q0 58 -40 33Z" fill="#f2ede0"/>${[-30, -15, 0, 15, 30].map((x) => `<path d="M${x} ${28 + (1 - (x / 46) ** 2) * 12} v8" stroke="#3a1420" stroke-width="2.5"/>`).join("")}`,
    scream:  () => `<path d="M-46 -20 L-18 -6 L-46 8 M46 -20 L18 -6 L46 8" fill="none" stroke="${DARK}" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/><path d="M-26 28 Q0 88 26 28Z" fill="#5a2430"/>`,
  };

  // ---- poses: angles in degrees. A = screen-left arm, B = screen-right arm; [upper, fore] (0 = hanging, + = outward/up); legs swing; lean; head tilt
  const POSES = {
    idle:    { A: [6, 4], B: [6, 4], lA: 0, lB: 0, lean: 0, head: 0 },
    stiff:   { A: [2, 1], B: [2, 1], lA: 0, lB: 0, lean: 0, head: 0 },
    talk:    { A: [6, 4], B: [54, -58], lA: 0, lB: 0, lean: 0, head: -3 },
    talk2:   { A: [50, -54], B: [8, 6], lA: 0, lB: 0, lean: 0, head: 3 },
    wave:    { A: [6, 4], B: [150, -30], lA: 0, lB: 0, lean: 0, head: 4 },
    scared:  { A: [140, 30], B: [140, 30], lA: 4, lB: -4, lean: -4, head: 0 },
    handsup: { A: [160, 14], B: [160, 14], lA: 0, lB: 0, lean: -2, head: 0 },
    shrug:   { A: [32, 60], B: [32, 60], lA: 0, lB: 0, lean: 0, head: 6 },
    hold:    { A: [36, -80], B: [36, -80], lA: 0, lB: 0, lean: 0, head: 0 },
    point:   { A: [6, 4], B: [92, 0], lA: 0, lB: 0, lean: 0, head: -4 },
    phone:   { A: [6, 4], B: [34, -118], lA: 0, lB: 0, lean: 0, head: 5 },        // right hand lifts a phone in front of the chest
    call:    { A: [6, 4], B: [118, -150], lA: 0, lB: 0, lean: 0, head: 8 },        // phone to the ear
    hug:     { A: [34, -128], B: [34, -128], lA: 0, lB: 0, lean: 0, head: 0 },      // arms folded over the chest
    sit:     { A: [20, -20], B: [20, -20], lA: 0, lB: 0, lean: 0, head: 0 },
    run:     { A: [60, -70], B: [-30, -70], lA: 0, lB: 0, lean: 8, head: 0 },
  };
  const GAITS = {
    walk:   { per: 0.66, leg: 22, arm: 14, bob: 6, lean: 2 },
    run:    { per: 0.40, leg: 40, arm: 55, bob: 14, lean: 12 },
    sneak:  { per: 1.0, leg: 12, arm: 5, bob: 3, lean: 7 },
    slow:   { per: 1.1, leg: 14, arm: 4, bob: 4, lean: 0, pose: "stiff" },      // stiff, unhurried — the thing you don't want to see walk
    shuffle:{ per: 0.95, leg: 15, arm: 6, bob: 6, lean: 6 },
  };

  const HAIR = {
    short:  (c) => `<path d="M-80 -6 Q-88 -92 0 -90 Q88 -92 80 -6 Q62 -52 0 -54 Q-62 -52 -80 -6Z" fill="${c}"/>`,
    part:   (c) => `<path d="M-80 -4 Q-90 -94 4 -92 Q88 -90 80 -4 Q74 -40 40 -58 Q0 -46 -26 -56 Q-70 -44 -80 -4Z" fill="${c}"/>`,
    bob:    (c) => `<path d="M-84 40 Q-96 -96 0 -94 Q96 -96 84 40 Q80 -4 60 -34 Q0 -62 -60 -34 Q-80 -4 -84 40Z" fill="${c}"/>`,
    long:   (c) => `<path d="M-84 120 Q-100 -96 0 -94 Q100 -96 84 120 Q80 30 64 -30 Q0 -64 -64 -30 Q-80 30 -84 120Z" fill="${c}"/>`,
    bun:    (c) => `<circle cx="0" cy="-104" r="28" fill="${c}"/><path d="M-80 -4 Q-88 -94 0 -92 Q88 -94 80 -4 Q62 -54 0 -56 Q-62 -54 -80 -4Z" fill="${c}"/>`,
    elder:  (c) => `<path d="M-80 4 Q-88 -52 -52 -62 Q-62 -30 -70 4Z M80 4 Q88 -52 52 -62 Q62 -30 70 4Z M-44 -66 Q0 -84 44 -66 Q0 -74 -44 -66Z" fill="${c}"/>`,
    bald:   () => "",
  };
  const BACKHAIR = (c) => `<circle r="84" fill="${c}"/><ellipse cx="-80" cy="8" rx="13" ry="18" fill="${c}"/><ellipse cx="80" cy="8" rx="13" ry="18" fill="${c}"/>`;
  const ACC = {
    glasses: () => `<circle cx="-27" cy="-4" r="21" fill="#fff" fill-opacity="0.18" stroke="#2a2630" stroke-width="4"/><circle cx="27" cy="-4" r="21" fill="#fff" fill-opacity="0.18" stroke="#2a2630" stroke-width="4"/><path d="M-6 -4 H6" stroke="#2a2630" stroke-width="4"/>`,
    cap: (d) => `<path d="M-82 -22 Q-84 -98 0 -98 Q84 -98 82 -22Z" fill="${d.accent ?? "#e8803a"}"/><path d="M-8 -30 H108 Q108 -18 92 -18 H-8Z" fill="${shade(d.accent ?? "#e8803a", -0.2)}"/>`,
    blush: () => `<ellipse cx="-52" cy="22" rx="13" ry="8" fill="#ff8a9a" opacity="0.5"/><ellipse cx="52" cy="22" rx="13" ry="8" fill="#ff8a9a" opacity="0.5"/>`,
    hairband: (d) => `<path d="M-80 -34 Q0 -66 80 -34 L78 -22 Q0 -52 -78 -22Z" fill="${d.accent ?? "#ff5a7a"}"/>`,
    wrinkle: () => `<path d="M-52 30 q8 6 0 14 M52 30 q-8 6 0 14 M-30 -30 q30 -10 60 0" fill="none" stroke="#b88a6a" stroke-width="3" stroke-linecap="round"/>`,
    bags: () => `<ellipse cx="-27" cy="14" rx="16" ry="6" fill="#7a5a52" opacity="0.38"/><ellipse cx="27" cy="14" rx="16" ry="6" fill="#7a5a52" opacity="0.38"/>`,
  };
  const BODYACC = {
    scarf:  (d) => `<path d="M-48 -296 Q0 -268 48 -296 L46 -274 Q0 -246 -46 -274Z" fill="${d.accent ?? "#d06080"}"/><path d="M22 -266 l16 58 l-26 2z" fill="${shade(d.accent ?? "#d06080", -0.15)}"/>`,
    lanyard:(d) => `<path d="M-14 -306 L0 -230 L14 -306" fill="none" stroke="${d.accent ?? "#3a7fd0"}" stroke-width="6"/><rect x="-14" y="-232" width="28" height="36" rx="4" fill="#f4f1e8"/><rect x="-8" y="-226" width="10" height="10" rx="2" fill="#9ab"/>`,
    vest:   (d) => `<path d="M-44 -304 L-14 -304 L-6 -150 L-42 -150Z M44 -304 L14 -304 L6 -150 L42 -150Z" fill="${d.accent ?? "#f08a24"}"/><path d="M-40 -230 H-8 M40 -230 H8" stroke="#f4f4f0" stroke-width="7"/>`,
    collar: (d) => `<path d="M-30 -306 L0 -276 L30 -306 L18 -306 L0 -288 L-18 -306Z" fill="${shade(d.top, 0.35)}"/>`,
    towel:  (d) => `<path d="M-52 -302 H8 V-270 H-52Z" fill="${d.accent ?? "#f2f0e8"}"/><path d="M-52 -286 H8" stroke="${shade(d.accent ?? "#f2f0e8", -0.2)}" stroke-width="4"/>`,
    hood:   (d) => `<path d="M-66 -300 Q-60 -240 0 -236 Q60 -240 66 -300 Q40 -318 0 -314 Q-40 -318 -66 -300Z" fill="${shade(d.top, -0.18)}"/>`,
    bag:    (d) => `<path d="M-52 -302 L40 -150" stroke="${d.accent ?? "#7a5a3c"}" stroke-width="12" stroke-linecap="round"/><rect x="8" y="-196" width="58" height="56" rx="10" fill="${d.accent ?? "#7a5a3c"}"/>`,
  };

  const arm = (side, d) => {
    const b = d.build ?? 1, x = (side === "A" ? -1 : 1) * 50 * b, sl = d.top, fo = d.sleeve ?? d.skin;
    return `<g transform="translate(${f1(x)} -280)"><g class="arm${side} up">
      ${cap(-11, -10, 22, 78, sl)}
      <g transform="translate(0 64)"><g class="arm${side} fo">${cap(-9, -6, 18, 68, fo)}<g class="hand${side}" transform="translate(0 64)"><circle r="12.5" fill="${d.skin}"/></g></g></g></g></g>`;
  };
  const leg = (side, d) => {
    const b = d.build ?? 1, x = (side === "A" ? -1 : 1) * 21 * b, sh = d.shoe ?? "#2b2833", dir = side === "A" ? -1 : 1;
    return `<g transform="translate(${f1(x)} -150)"><g class="leg${side}">${cap(-14, -8, 28, 138, d.bottom)}<path d="M-16 112 H16 Q${dir * 36} 114 ${dir * 32} 140 H-18 Q-20 124 -16 112Z" fill="${sh}"/></g></g>`;
  };
  const SARONG = (d) => { const c1 = d.accent2 ?? "#c0392b", c2 = d.accent3 ?? "#2c3e8a", b = d.build ?? 1; let s = `<path d="M${-46 * b} -158 H${46 * b} L${52 * b} -62 H${-52 * b}Z" fill="${c1}"/>`; for (let i = 1; i < 5; i++) s += `<path d="M${-46 * b + i * 18 * b} -158 L${-52 * b + i * 21 * b} -62" stroke="${c2}" stroke-width="5"/>`; for (let j = 0; j < 4; j++) s += `<path d="M${-48 * b} ${-146 + j * 24} H${48 * b}" stroke="${c2}" stroke-width="5"/>`; return s + `<path d="M${-46 * b} -158 H${46 * b}" stroke="${shade(c1, -0.3)}" stroke-width="8"/>`; };

  function puppet(d = {}) {
    d = Object.assign({ skin: "#ecb88f", top: "#6a7fa8", bottom: "#3a4258", shoe: "#2b2833", build: 1, hair: { style: "short", color: "#2a2020" }, acc: [] }, d);
    const b = d.build, hair = d.back ? BACKHAIR(d.hair.color) : (HAIR[d.hair.style] || HAIR.short)(d.hair.color);
    const acc = d.acc || [];
    const headAcc = d.back ? "" : acc.filter((a) => ACC[a]).map((a) => ACC[a](d)).join(""), bodyAcc = acc.filter((a) => BODYACC[a]).map((a) => BODYACC[a](d)).join("");
    const dflt = d.face ?? "neutral";
    const faces = d.back ? `<g class="f f-neutral" opacity="1"></g>` + Object.keys(FACES).filter((k) => k !== "neutral").map((k) => `<g class="f f-${k}" opacity="0"></g>`).join("") : Object.keys(FACES).map((k) => `<g class="f f-${k}" opacity="${k === dflt ? 1 : 0}">${FACES[k]()}</g>`).join("");
    const T = `M${-54 * b} -294 Q${-54 * b} -306 ${-42 * b} -306 H${42 * b} Q${54 * b} -306 ${54 * b} -294 L${40 * b} -144 Q${38 * b} -134 ${28 * b} -134 H${-28 * b} Q${-38 * b} -134 ${-40 * b} -144Z`;
    return `<g class="rg"><ellipse cx="0" cy="2" rx="${f1(86 * b)}" ry="14" fill="#000" opacity="0.2"/>
      ${leg("B", d)}${leg("A", d)}
      <g class="bodyw"><g class="body">
        ${blob(T, d.top, 8)}
        <path d="M${22 * b} -304 L${52 * b} -294 L${38 * b} -146 L${22 * b} -138Z" fill="${shade(d.top, -0.16)}" opacity="0.55"/>
        ${d.lower === "sarong" ? SARONG(d) : ""}
        ${bodyAcc}
        ${arm("B", d)}${arm("A", d)}
        <g class="neck" transform="translate(0 -345)"><g class="hd">
          <rect x="-15" y="48" width="30" height="40" rx="12" fill="${shade(d.skin, -0.12)}"/>
          <ellipse cx="-80" cy="6" rx="12" ry="17" fill="${d.skin}"/><ellipse cx="80" cy="6" rx="12" ry="17" fill="${d.skin}"/>
          <circle r="80" fill="${d.skin}"/>
          ${faces}<ellipse class="talk" cx="0" cy="42" rx="14" ry="2" fill="#5a2430" opacity="0"/>
          ${hair}${headAcc}
        </g></g>
      </g></g></g>`;
  }
  window.TS_RIG = { puppet, FACES, POSES, GAITS, HAIR, ACC, BODYACC, shade };
})();
// genhaha:2af91b8c41e8
