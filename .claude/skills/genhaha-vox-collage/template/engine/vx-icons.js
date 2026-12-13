// vx-icons.js — code-drawn cut-out glyphs for vox-collage (no emoji, no images). Each glyph is drawn in a 100×100 box centred on 0,0.
// I = ink colour (outlines) · A = accent fill · W = white-ish fill. Used by the `icon` item: { k:"icon", name:"cup", x, y, s, color? }
window.VX_ICONS = (function () {
  const st = (I, w = 6) => `fill="none" stroke="${I}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"`;
  const G = {
    cup: (I, A, W) => `<path d="M-28,-10 L-28,20 Q-28,36 -12,36 L14,36 Q30,36 30,20 L30,-10 Z" fill="${W}" stroke="${I}" stroke-width="6" stroke-linejoin="round"/><path d="M30,0 h8 a12,12 0 0 1 0,24 h-8" ${st(I)}/><path d="M-14,-20 q-7,-9 0,-18 M4,-20 q-7,-9 0,-18" ${st(A, 6)}/><path d="M-38,44 h76" ${st(I)}/><path d="M-26,-2 h54 v10 h-54 Z" fill="${A}"/>`,
    moon: (I, A) => `<path d="M12,-42 A42,42 0 1 0 42,20 A34,34 0 1 1 12,-42 Z" fill="${A}" stroke="${I}" stroke-width="6" stroke-linejoin="round"/>`,
    sun: (I, A) => `<circle r="20" fill="${A}" stroke="${I}" stroke-width="6"/>` + [0, 45, 90, 135, 180, 225, 270, 315].map((a) => `<path d="M${(32 * Math.cos((a * Math.PI) / 180)).toFixed(1)},${(32 * Math.sin((a * Math.PI) / 180)).toFixed(1)} L${(46 * Math.cos((a * Math.PI) / 180)).toFixed(1)},${(46 * Math.sin((a * Math.PI) / 180)).toFixed(1)}" ${st(I)}/>`).join(""),
    brain: (I, A) => `<path d="M-8,-34 C-34,-38 -46,-12 -36,2 C-48,16 -34,38 -14,32 C-6,42 8,42 14,32 C34,38 48,16 36,2 C46,-12 34,-38 8,-34 C4,-40 -4,-40 -8,-34 Z" fill="${A}" stroke="${I}" stroke-width="6" stroke-linejoin="round"/><path d="M0,-33 V33" ${st(I, 4)}/><path d="M-26,-10 q8,-9 15,0 M10,6 q8,-9 15,0 M-24,14 q8,7 15,0 M12,-14 q8,-6 14,2" ${st(I, 4)}/>`,
    bolt: (I, A) => `<path d="M12,-46 L-24,6 H-3 L-12,46 L26,-10 H4 Z" fill="${A}" stroke="${I}" stroke-width="6" stroke-linejoin="round"/>`,
    clock: (I, A, W) => `<circle r="38" fill="${W}" stroke="${I}" stroke-width="6"/><path d="M0,0 V-24 M0,0 L17,11" ${st(I, 7)}/><circle r="4" fill="${A}"/><path d="M0,-34 v5 M34,0 h-5 M0,34 v-5 M-34,0 h5" ${st(I, 4)}/>`,
    bed: (I, A, W) => `<path d="M-46,-2 V34 M46,10 V34" ${st(I, 7)}/><path d="M-46,10 H46" ${st(I, 7)}/><path d="M-40,-4 q0,-14 14,-14 h18 q10,0 10,12 v6 h-42 Z" fill="${W}" stroke="${I}" stroke-width="5" stroke-linejoin="round"/><path d="M-4,-2 h38 q12,0 12,12 H-4 Z" fill="${A}" stroke="${I}" stroke-width="5" stroke-linejoin="round"/>`,
    battery: (I, A, W) => `<rect x="-38" y="-20" width="64" height="40" rx="6" fill="${W}" stroke="${I}" stroke-width="6"/><path d="M26,-9 h9 v18 h-9" fill="${I}"/><rect x="-33" y="-15" width="14" height="30" rx="2" fill="${A}"/>`,
    lock: (I, A) => `<path d="M-17,-6 v-14 a17,17 0 0 1 34,0 v14" ${st(I, 7)}/><rect x="-28" y="-6" width="56" height="44" rx="6" fill="${A}" stroke="${I}" stroke-width="6"/><circle cy="12" r="6" fill="${I}"/><path d="M0,14 v12" ${st(I, 5)}/>`,
    key: (I, A) => `<circle cx="-22" cy="0" r="17" fill="${A}" stroke="${I}" stroke-width="6"/><circle cx="-22" cy="0" r="5" fill="${I}"/><path d="M-5,0 H42 M30,0 v15 M41,0 v11" ${st(I, 7)}/>`,
    magnifier: (I, A, W) => `<circle cx="-8" cy="-8" r="25" fill="${W}" stroke="${I}" stroke-width="7"/><path d="M11,11 L40,40" ${st(A, 11)}/><path d="M-22,-14 q4,-10 12,-12" ${st(I, 4)}/>`,
    check: (I, A) => `<path d="M-30,2 L-9,24 L32,-24" ${st(I, 17)}/><path d="M-30,2 L-9,24 L32,-24" ${st(A, 9)}/>`,
    cross: (I, A) => `<path d="M-28,-28 L28,28 M28,-28 L-28,28" ${st(I, 17)}/><path d="M-28,-28 L28,28 M28,-28 L-28,28" ${st(A, 9)}/>`,
    question: (I, A) => `<text x="0" y="36" font-family="Kanit, sans-serif" font-weight="900" font-size="112" text-anchor="middle" fill="${A}" stroke="${I}" stroke-width="6" paint-order="stroke" stroke-linejoin="round">?</text>`,
    heart: (I, A) => `<path d="M0,38 C-52,2 -32,-38 0,-14 C32,-38 52,2 0,38 Z" fill="${A}" stroke="${I}" stroke-width="6" stroke-linejoin="round"/>`,
    drop: (I, A) => `<path d="M0,-42 C22,-12 32,4 32,18 A32,32 0 0 1 -32,18 C-32,4 -22,-12 0,-42 Z" fill="${A}" stroke="${I}" stroke-width="6" stroke-linejoin="round"/><path d="M-14,16 q0,12 10,14" ${st(I, 4)}/>`,
    bulb: (I, A, W) => `<circle cy="-10" r="28" fill="${A}" stroke="${I}" stroke-width="6"/><path d="M-12,18 h24 v14 h-24 Z" fill="${W}" stroke="${I}" stroke-width="5" stroke-linejoin="round"/><path d="M-8,40 h16" ${st(I, 6)}/><path d="M-10,-6 q6,6 10,-6 q4,12 10,6" ${st(I, 3.5)}/>`,
    star: (I, A) => `<path d="M0,-44 L12,-14 L44,-12 L19,8 L28,40 L0,22 L-28,40 L-19,8 L-44,-12 L-12,-14 Z" fill="${A}" stroke="${I}" stroke-width="6" stroke-linejoin="round"/>`,
    bell: (I, A) => `<path d="M-32,20 C-32,-4 -28,-36 0,-36 C28,-36 32,-4 32,20 Z" fill="${A}" stroke="${I}" stroke-width="6" stroke-linejoin="round"/><path d="M-40,20 H40" ${st(I, 7)}/><path d="M-9,30 a9,9 0 0 0 18,0" ${st(I, 6)}/><path d="M0,-36 v-8" ${st(I, 6)}/>`,
    chart: (I, A, W) => `<path d="M-36,34 V10 h16 V34 Z M-8,34 V-12 h16 V34 Z M20,34 V-36 h16 V34 Z" fill="${A}" stroke="${I}" stroke-width="5" stroke-linejoin="round"/><path d="M-44,40 H44" ${st(I, 6)}/>`,
    zzz: (I, A) => ["Z|-26|22|66|-4", "Z|6|-4|46|6", "Z|28|-26|30|10"].map((s) => { const [t, x, y, z, r] = s.split("|"); return `<text transform="translate(${x} ${y}) rotate(${r})" font-family="Kanit, sans-serif" font-weight="900" font-size="${z}" text-anchor="middle" fill="${A}" stroke="${I}" stroke-width="5" paint-order="stroke" stroke-linejoin="round">${t}</text>`; }).join(""),
    molecule: (I, A, W) => { const P = [0, 1, 2, 3, 4, 5].map((i) => [30 * Math.cos((i * Math.PI) / 3 + 0.5), 30 * Math.sin((i * Math.PI) / 3 + 0.5)]); return `<path d="M${P.map((p) => p.map((n) => n.toFixed(1)).join(",")).join(" L")} Z" ${st(I, 6)}/>` + P.map((p, i) => `<circle cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="${i % 2 ? 9 : 12}" fill="${i % 2 ? W : A}" stroke="${I}" stroke-width="5"/>`).join(""); },
    eye: (I, A, W) => `<path d="M-46,0 Q0,-44 46,0 Q0,44 -46,0 Z" fill="${W}" stroke="${I}" stroke-width="6" stroke-linejoin="round"/><circle r="16" fill="${A}" stroke="${I}" stroke-width="5"/><circle r="6" fill="${I}"/>`,
    shield: (I, A) => `<path d="M0,-44 L38,-30 V6 C38,28 20,40 0,48 C-20,40 -38,28 -38,6 V-30 Z" fill="${A}" stroke="${I}" stroke-width="6" stroke-linejoin="round"/>`,
    ban: (I, A) => `<circle r="36" ${st(A, 12)}/><path d="M-26,-26 L26,26" ${st(A, 12)}/>`,
    wave: (I, A) => `<path d="M-46,0 q11.5,-34 23,0 t23,0 t23,0 t23,0" ${st(I, 12)}/><path d="M-46,0 q11.5,-34 23,0 t23,0 t23,0 t23,0" ${st(A, 6)}/>`,
    arrowup: (I, A) => `<path d="M0,40 V-30 M-26,-8 L0,-34 L26,-8" ${st(I, 16)}/><path d="M0,40 V-30 M-26,-8 L0,-34 L26,-8" ${st(A, 8)}/>`,
    arrowdown: (I, A) => `<path d="M0,-40 V30 M-26,8 L0,34 L26,8" ${st(I, 16)}/><path d="M0,-40 V30 M-26,8 L0,34 L26,8" ${st(A, 8)}/>`,
  };
  return { names: Object.keys(G), draw: (name, I, A, W) => G[name](I, A, W) };
})();
// genhaha:529e22854d2a
