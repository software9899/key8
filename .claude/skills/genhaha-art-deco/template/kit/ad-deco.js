// ad-deco.js — art-deco drawing primitives: 4 palettes, banded metal keylines, airbrushed volumes, structural motifs. Pure string builders (no DOM, no clock, no randomness).
// Look rules baked in: warm lacquer ground (never pure black), metal = banded gradient line with a dark engraved underline (no cartoon outline), one light direction (upper left),
// motifs are structure (rays, stepped arches, fish-scale, chevrons, fans), glow = stacked low-opacity strokes (NO filter / blur / mask).
// Palette = one data field: palette: "gold" | "emerald" | "silver" | "rose". D.use(name) selects it while markup is built.
(function (K) {
  const f = (n) => Math.round(n * 10) / 10;
  const hexRgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const rgbHex = (a) => "#" + a.map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, "0")).join("");
  const mix = (a, b, k) => { const A = hexRgb(a), B = hexRgb(b); return rgbHex(A.map((v, i) => v + (B[i] - v) * k)); };
  // m = metal stops: dark, base, hot highlight, mid, deep, warm.  acc = the one saturated colour of the look; cool = the secondary jewel tone (never bigger than acc)
  const PAL = {
    gold:    { bg: "#1d130f", bg2: "#2b1b14", bg3: "#3b2619", hor: "#12302a", panel: "#1a100c", m: ["#6a4510", "#d4a537", "#fff1b5", "#e0b24a", "#8a5f18", "#e8bf5a"], ivory: "#f5ebd0", acc: "#ee5340", accDk: "#9c2a20", cool: "#2e9c86", coolDk: "#17554a", ink: "#1a0b03", rgb: "212,165,55" },
    emerald: { bg: "#08201b", bg2: "#0d2e27", bg3: "#14413a", hor: "#0a4a3b", panel: "#061a16", m: ["#6a4510", "#d4a537", "#fff1b5", "#e0b24a", "#8a5f18", "#e8bf5a"], ivory: "#eef3df", acc: "#2fc794", accDk: "#146a50", cool: "#d4a537", coolDk: "#6a4510", ink: "#03130f", rgb: "212,165,55" },
    silver:  { bg: "#101319", bg2: "#1a1f29", bg3: "#262d3b", hor: "#16283a", panel: "#0b0d12", m: ["#4a505c", "#aab3c2", "#ffffff", "#cdd4de", "#6a7282", "#e6eaf0"], ivory: "#eef1f6", acc: "#5cc3e6", accDk: "#23708c", cool: "#8a9fc9", coolDk: "#3b4a6e", ink: "#06080c", rgb: "170,179,194" },
    rose:    { bg: "#1c0e18", bg2: "#2a1425", bg3: "#3b1c33", hor: "#3a1238", panel: "#150a12", m: ["#6a4510", "#d4a537", "#fff1b5", "#e0b24a", "#8a5f18", "#e8bf5a"], ivory: "#fbeaea", acc: "#f0568c", accDk: "#9c2a58", cool: "#c9a0d8", coolDk: "#5b3a78", ink: "#12060f", rgb: "212,165,55" },
  };
  const state = { name: "gold", P: PAL.gold, mode: "F" };      // mode F = frame coordinates, L = local coordinates around (0,0) (props)
  const use = (name) => { state.name = PAL[name] ? name : "gold"; state.P = PAL[state.name]; };
  const local = (v) => { state.mode = v ? "L" : "F"; };
  const gid = (k) => (k === "gold" && state.mode === "L" ? `goldL-${state.name}` : `${k}-${state.name}`);

  // ---- <defs>: banded metal (dark · light · hot · light · dark), user space so thin straight lines still get a gradient; one set per palette ----
  const defs = () => Object.entries(PAL).map(([n, P]) => {
    const st = (xs) => P.m && [[0, 0], [0.18, 1], [0.34, 2], [0.5, 3], [0.66, 4], [0.82, 5], [1, 0]].map(([o, i]) => `<stop offset="${o}" stop-color="${P.m[i]}"/>`).join("");
    return `<linearGradient id="gold-${n}" gradientUnits="userSpaceOnUse" x1="0" y1="200" x2="1080" y2="1700">${st()}</linearGradient>`
      + `<linearGradient id="goldL-${n}" gradientUnits="userSpaceOnUse" x1="-420" y1="-420" x2="420" y2="420">${st()}</linearGradient>`
      + `<linearGradient id="goldS-${n}" gradientUnits="userSpaceOnUse" x1="-600" y1="0" x2="-200" y2="0"><stop offset="0" stop-color="${P.m[1]}"/><stop offset=".4" stop-color="${P.m[1]}"/><stop offset=".5" stop-color="#ffffff"/><stop offset=".6" stop-color="${P.m[1]}"/><stop offset="1" stop-color="${P.m[1]}"/></linearGradient>`
      + `<linearGradient id="sky-${n}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${P.bg}"/><stop offset=".62" stop-color="${mix(P.bg, P.bg2, 0.5)}"/><stop offset="1" stop-color="${P.hor}"/></linearGradient>`
      + `<linearGradient id="floor-${n}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${P.bg2}"/><stop offset="1" stop-color="${P.bg}"/></linearGradient>`;
  }).join("");

  // metal keyline: dark engraved underline + banded metal + hairline highlight. o: sw, glow, draw (pathLength for draw-on), fill, sheen, op
  const gline = (d, o = {}) => {
    const P = state.P, sw = o.sw ?? 5, pl = ' pathLength="1"', cap = ' stroke-linecap="round" stroke-linejoin="round"', fill = o.fill ?? "none", dr = o.draw === false ? "" : pl;
    let s = "";
    if (o.glow) s += `<path d="${d}"${dr} fill="none" stroke="${P.m[1]}" stroke-opacity=".10" stroke-width="${f(sw * 5)}"${cap}/><path d="${d}"${dr} fill="none" stroke="${P.m[1]}" stroke-opacity=".2" stroke-width="${f(sw * 2.6)}"${cap}/>`;
    s += `<path d="${d}"${dr} fill="${fill}" stroke="${P.ink}" stroke-opacity=".85" stroke-width="${f(sw + 3.2)}" transform="translate(0 1.6)"${cap}/>`;
    s += `<path d="${d}"${dr} fill="none" stroke="url(#${gid(o.sheen ? "goldS" : "gold")})" stroke-width="${sw}"${cap}/>`;
    s += `<path d="${d}"${dr} fill="none" stroke="${P.ivory}" stroke-opacity=".5" stroke-width="${f(Math.max(1, sw * 0.22))}" transform="translate(-.8 -.8)"${cap}/>`;
    return s;
  };
  // airbrushed hard-edge volume: base colour lighter upper-left, darker lower-right, thin metal rim
  const GR = {};
  const gradId = (base) => { const id = "g" + base.slice(1); if (!GR[id]) GR[id] = `<linearGradient id="${id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${mix(base, "#ffffff", 0.3)}"/><stop offset=".5" stop-color="${base}"/><stop offset="1" stop-color="${mix(base, "#000000", 0.5)}"/></linearGradient>`; return id; };
  const air = (d, base, o = {}) => `<path d="${d}" fill="url(#${gradId(base)})" stroke="${o.rim ?? state.P.m[1]}" stroke-opacity="${o.rimA ?? 0.85}" stroke-width="${o.rimW ?? 1.8}" stroke-linejoin="round"/>`;
  const grads = () => Object.values(GR).join("");
  const glowDot = (x, y, r, col) => `<circle cx="${f(x)}" cy="${f(y)}" r="${f(r * 1.9)}" fill="${col ?? state.P.m[1]}" fill-opacity=".14"/><circle cx="${f(x)}" cy="${f(y)}" r="${f(r * 1.1)}" fill="${col ?? state.P.m[1]}" fill-opacity=".3"/><circle cx="${f(x)}" cy="${f(y)}" r="${f(r * 0.55)}" fill="${state.P.m[2]}"/>`;

  // ---- structural motifs: each returns a path `d` (feed to gline) ----
  const ray = (cx, cy, r0, r1, n, rot = 0) => { let d = ""; for (let i = 0; i < n; i++) { const a = rot + (i * 2 * Math.PI) / n, c = Math.cos(a), s = Math.sin(a); d += `M${f(cx + c * r0)},${f(cy + s * r0)}L${f(cx + c * r1)},${f(cy + s * r1)}`; } return d; };
  const wedges = (cx, cy, r, n, rot = 0, fill) => { fill = fill ?? `rgba(${state.P.rgb},.07)`; let s = ""; for (let i = 0; i < n; i += 2) { const a0 = rot + (i * 2 * Math.PI) / n, a1 = rot + ((i + 1) * 2 * Math.PI) / n; s += `<path d="M${cx},${cy}L${f(cx + Math.cos(a0) * r)},${f(cy + Math.sin(a0) * r)}L${f(cx + Math.cos(a1) * r)},${f(cy + Math.sin(a1) * r)}Z" fill="${fill}"/>`; } return s; };
  const arch = (cx, base, w, h) => `M${f(cx - w / 2)},${base}V${f(base - h + w / 2)}A${w / 2},${w / 2} 0 0 1 ${f(cx + w / 2)},${f(base - h + w / 2)}V${base}`;
  const stepArch = (cx, base, w, h, n = 3, gap = 24) => Array.from({ length: n }, (_, i) => arch(cx, base, w - i * gap * 2, h - i * gap));
  const zigg = (cx, base, w, h, steps = 4) => { const th = h / steps, hw = (i) => (w / 2) * (1 - i / (steps + 0.6)); let L = `M${f(cx - hw(0))},${f(base)}`, R = ""; for (let i = 0; i < steps; i++) { const y = f(base - (i + 1) * th); L += `V${y}`; if (i + 1 < steps) L += `H${f(cx - hw(i + 1))}`; } L += `H${f(cx + hw(steps - 1))}`; for (let i = steps - 1; i >= 0; i--) { const y = f(base - i * th); R += `V${y}`; if (i > 0) R += `H${f(cx + hw(i - 1))}`; } return L + R + "Z"; };
  const fishRows = (x, y, w, h, r, o = {}) => { const rows = Math.ceil(h / (r * 0.55)); let s = ""; for (let j = rows - 1; j >= 0; j--) { const yy = y + j * r * 0.55, off = j % 2 ? r : 0; let d = ""; for (let cx = x - off; cx < x + w + r; cx += 2 * r) d += `M${f(cx)},${f(yy)}A${r},${r} 0 0 0 ${f(cx + 2 * r)},${f(yy)}Z`; s += `<path d="${d}" fill="${o.fill ?? state.P.bg2}" stroke="${state.P.m[1]}" stroke-opacity="${o.a ?? 0.55}" stroke-width="1.8"/>`; } return s; };
  const chev = (cx, y, w, h, n, gap) => { let d = ""; for (let i = 0; i < n; i++) d += `M${f(cx - w / 2)},${f(y + i * gap)}L${f(cx)},${f(y + h + i * gap)}L${f(cx + w / 2)},${f(y + i * gap)}`; return d; };
  const fan = (cx, cy, r, n, span, rot = -Math.PI / 2) => { let d = ""; for (let i = 0; i < n; i++) { const a = rot - span / 2 + (span * i) / (n - 1); d += `M${cx},${cy}L${f(cx + Math.cos(a) * r)},${f(cy + Math.sin(a) * r)}`; } d += `M${f(cx + Math.cos(rot - span / 2) * r)},${f(cy + Math.sin(rot - span / 2) * r)}A${r},${r} 0 0 1 ${f(cx + Math.cos(rot + span / 2) * r)},${f(cy + Math.sin(rot + span / 2) * r)}`; return d; };
  const sparkle = (x, y, r) => { const q = r * 0.14; return `M${x},${f(y - r)}Q${f(x + q)},${f(y - q)} ${f(x + r)},${y}Q${f(x + q)},${f(y + q)} ${x},${f(y + r)}Q${f(x - q)},${f(y + q)} ${f(x - r)},${y}Q${f(x - q)},${f(y - q)} ${x},${f(y - r)}Z`; };
  const speed = (x, y, len, n, gap = 26) => { let d = ""; for (let i = 0; i < n; i++) { const l = len * (0.55 + (0.45 * ((i * 37) % 7)) / 6), dy = (i - (n - 1) / 2) * gap; d += `M${f(x)},${f(y + dy)}h${f(-l)}`; } return d; };
  const circ = (cx, cy, r) => `M${f(cx - r)},${f(cy)}A${f(r)},${f(r)} 0 1 1 ${f(cx + r)},${f(cy)}A${f(r)},${f(r)} 0 1 1 ${f(cx - r)},${f(cy)}Z`;
  const steppedRect = (x, y, w, h, c = 7) => `M${x + 2 * c},${y}H${x + w - 2 * c}V${y + c}H${x + w - c}V${y + 2 * c}H${x + w}V${y + h - 2 * c}H${x + w - c}V${y + h - c}H${x + w - 2 * c}V${y + h}H${x + 2 * c}V${y + h - c}H${x + c}V${y + h - 2 * c}H${x}V${y + 2 * c}H${x + c}V${y + c}H${x + 2 * c}Z`;
  const dbl = (x, y, w, h, o = {}) => gline(steppedRect(x, y, w, h, o.c ?? 8), { sw: o.sw ?? 3.4 }) + gline(steppedRect(x + 11, y + 11, w - 22, h - 22, o.c ?? 6), { sw: o.sw2 ?? 2 });
  const hash = (n) => { let h = (n * 2654435761) >>> 0; h ^= h >>> 15; return ((h * 2246822519) >>> 0) / 4294967296; };
  const rng = (seed) => { let s = (seed >>> 0) || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return (s % 1000003) / 1000003; }; };

  // clock face (hands are separate, animated by the prop): ring + 60 ticks + 12/3/6/9 numerals
  const clockFace = (cx, cy, r) => {
    const P = state.P; let ticks = "", nums = "";
    for (let i = 0; i < 60; i++) { const a = (i * Math.PI) / 30 - Math.PI / 2, big = i % 5 === 0, r0 = r * (big ? 0.82 : 0.9), r1 = r * 0.96; ticks += `M${f(cx + Math.cos(a) * r0)},${f(cy + Math.sin(a) * r0)}L${f(cx + Math.cos(a) * r1)},${f(cy + Math.sin(a) * r1)}`; }
    [[12, 0, -1], [3, 1, 0], [6, 0, 1], [9, -1, 0]].forEach(([n, dx, dy]) => { nums += `<text x="${f(cx + dx * r * 0.66)}" y="${f(cy + dy * r * 0.66 + r * 0.1)}" font-family="Poiret One, Kanit, sans-serif" font-size="${f(r * 0.3)}" fill="${P.ivory}" text-anchor="middle">${n}</text>`; });
    return `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${P.panel}"/>` + wedges(cx, cy, r * 0.82, 24, -Math.PI / 2) + gline(circ(cx, cy, r), { sw: 6 }) + gline(circ(cx, cy, r * 0.88), { sw: 2 }) + gline(ticks, { sw: 2.2 }) + nums;
  };
  const hand = (len, w) => `<path d="M0,${f(len * 0.14)}L${-w},0L0,${-len}L${w},0Z" fill="url(#${gid("gold")})" stroke="${state.P.ink}" stroke-width="2"/>`;

  // text helpers (SVG <text>; Thai = Kanit from the platform / template, numerals = Limelight / Poiret One)
  const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;");
  const estW = (s, size) => [...String(s)].reduce((a, c) => a + (/[ัิ-ฺ็-๎]/.test(c) ? 0 : /[0-9]/.test(c) ? 0.66 : /[A-Z]/.test(c) ? 0.72 : /[a-z.,:;|'!-]/.test(c) ? 0.52 : 0.58), 0) * size;
  const text = (s, x, y, size, o = {}) => `<text x="${f(x)}" y="${f(y)}" font-family="${o.font ?? "Kanit, sans-serif"}" font-weight="${o.w ?? 700}" font-size="${f(size)}" fill="${o.fill ?? state.P.ivory}" text-anchor="${o.a ?? "middle"}"${o.ls ? ` letter-spacing="${o.ls}"` : ""}${o.stroke ? ` stroke="${o.stroke}" stroke-width="${o.sw ?? 8}" paint-order="stroke" stroke-linejoin="round"` : ""}>${esc(s)}</text>`;
  const goldText = (s, x, y, size, o = {}) => text(s, x, y, size, { ...o, fill: `url(#${gid("goldS")})`, stroke: state.P.ink, sw: o.sw ?? Math.max(5, size * 0.09) });

  K.D = { PAL, use, local, state, mode: () => state.mode, defs, gline, air, grads, glowDot, f, mix, ray, wedges, arch, stepArch, zigg, fishRows, chev, fan, sparkle, speed, circ, steppedRect, dbl, hash, rng, clockFace, hand, esc, estW, text, goldText, gid };
})((window.AD = window.AD || {}));
// genhaha:a56843e0cdf2
