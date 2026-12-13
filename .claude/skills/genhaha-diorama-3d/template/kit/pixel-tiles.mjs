// pixel-tiles.mjs — procedural pixel-art tiles for three-kit v2 (PixelWorld palette, Bayer dither, seeded, seamless).
// Every tile is drawn on a small canvas (16–32 px) and used with NearestFilter, so 3D surfaces look like pixel art.
//
//   import { TILES, drawTile, tileCanvas } from "./pixel-tiles.mjs";
//   const cv = tileCanvas("windows", { size: 32, seed: 3 });           // HTMLCanvasElement
//   T.tex("windows", { repeat: [2, 6] })                                // (in three-kit) → THREE.CanvasTexture
//
// Tiles: bricks, panel, circuit, grass, rock, sand, regolith, lava, wood, water, windows, server, grid, stars, stripes, ice, metal, plasma, hazard, tiles
export const PAL = {
  bg: "#0a0f24", bg2: "#121b3d", star: "#e9e2cc", dim: "#465181", cream: "#efe4c8", white: "#fbf7ec", orange: "#f08a2c", amber: "#ffc65a",
  red: "#d9482b", deep: "#6e2418", blue: "#3e6fd8", sky: "#79a8ff", green: "#4f9e5f", leaf: "#7cc46a", gray: "#8b90a3", dark: "#262c45", black: "#000000", teal: "#3fb6a8",
};
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
const bay = (x, y) => BAYER[(y & 3) * 4 + (x & 3)] / 16;
const rng = (s) => () => (s = (s * 16807) % 2147483647) / 2147483647;
// periodic value noise (wraps at n → seamless)
const noise = (n, seed) => { const r = rng(seed * 997 + 13), g = Array.from({ length: n * n }, () => r());
  return (x, y) => { const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi, s = (v) => v * v * (3 - 2 * v);
    const at = (i, j) => g[((j % n) + n) % n * n + ((i % n) + n) % n];
    const a = at(xi, yi), b = at(xi + 1, yi), c = at(xi, yi + 1), d = at(xi + 1, yi + 1);
    return a + (b - a) * s(fx) + (c - a) * s(fy) + (a - b - c + d) * s(fx) * s(fy); }; };

export const TILES = {
  bricks(px, S, r) { const bh = S / 4, bw = S / 2; for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const row = Math.floor(y / bh), off = row % 2 ? bw / 2 : 0, bx = (x + off) % bw, by = y % bh;
      const mortar = bx === 0 || by === 0; const n = r(); px(x, y, mortar ? "dark" : n > 0.85 ? "deep" : n > 0.15 ? "red" : "orange"); } },
  panel(px, S, r) { for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const e = x === 0 || y === 0, e2 = x === S - 1 || y === S - 1; px(x, y, e ? "white" : e2 ? "dark" : bay(x, y) < 0.15 ? "dim" : "gray"); }
    for (const [x, y] of [[2, 2], [S - 3, 2], [2, S - 3], [S - 3, S - 3]]) px(x, y, "dark"); },
  metal(px, S, r) { for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) px(x, y, (y + Math.floor(r() * 2)) % 6 === 0 ? "dim" : bay(x, y) < 0.3 ? "gray" : "cream"); },
  circuit(px, S, r) { for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) px(x, y, bay(x, y) < 0.1 ? "dark" : "bg2");
    for (let k = 0; k < 6; k++) { let x = Math.floor(r() * S), y = Math.floor(r() * S); const c = r() > 0.5 ? "teal" : "green";
      for (let s = 0; s < S; s++) { px(x, y, c); if (r() > 0.5) x = (x + 1) % S; else y = (y + 1) % S; } px(x, y, "amber"); } },
  grass(px, S, r, nz) { for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const v = nz(x / 4, y / 4); px(x, y, v + bay(x, y) * 0.3 > 0.85 ? "leaf" : v > 0.35 ? "green" : "dark"); } },
  rock(px, S, r, nz) { for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const v = nz(x / 3, y / 3); px(x, y, v + bay(x, y) * 0.25 > 0.8 ? "cream" : v > 0.45 ? "gray" : v > 0.25 ? "dim" : "dark"); } },
  sand(px, S, r, nz) { for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const v = nz(x / 5, y / 2); px(x, y, v + bay(x, y) * 0.3 > 0.85 ? "cream" : v > 0.3 ? "amber" : "orange"); } },
  regolith(px, S, r, nz) { for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const v = nz(x / 3, y / 3); px(x, y, v > 0.75 ? "cream" : v > 0.4 ? "gray" : "dim"); }
    for (let k = 0; k < 3; k++) { const cx = r() * S, cy = r() * S, rr = 1.5 + r() * 2.5; for (let y = -4; y <= 4; y++) for (let x = -4; x <= 4; x++) { const d = Math.hypot(x, y); if (d < rr) px(((Math.round(cx + x)) % S + S) % S, ((Math.round(cy + y)) % S + S) % S, d > rr - 1 ? (y < 0 ? "dark" : "cream") : "dim"); } } },
  lava(px, S, r, nz) { for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const v = nz(x / 4, y / 4); px(x, y, v + bay(x, y) * 0.2 > 0.8 ? "amber" : v > 0.55 ? "orange" : v > 0.35 ? "red" : "deep"); } },
  wood(px, S, r, nz) { for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const v = Math.sin((y + nz(x / 6, y / 6) * 6) * 1.1); px(x, y, x % 8 === 0 ? "deep" : v > 0.5 ? "orange" : v > -0.3 ? "red" : "deep"); } },
  water(px, S, r, nz) { for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const v = nz(x / 4, y / 3); px(x, y, v + bay(x, y) * 0.3 > 0.9 ? "white" : v > 0.55 ? "sky" : v > 0.25 ? "blue" : "bg2"); } },
  windows(px, S, r) { for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) px(x, y, "dark");
    for (let y = 2; y < S - 1; y += 4) for (let x = 1; x < S - 1; x += 3) { const on = r(); const c = on > 0.55 ? "amber" : on > 0.4 ? "cream" : on > 0.3 ? "sky" : "bg"; px(x, y, c); px(x + 1, y, c); px(x, y + 1, c); px(x + 1, y + 1, c); } },
  server(px, S, r) { for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) px(x, y, y % 4 === 0 ? "bg" : x < 2 || x > S - 3 ? "dim" : "dark");
    for (let y = 1; y < S; y += 4) for (let k = 0; k < 3; k++) px(3 + k * 2, y + 1, r() > 0.4 ? (r() > 0.5 ? "green" : "amber") : "bg2");
    for (let y = 1; y < S; y += 4) for (let x = 10; x < S - 3; x += 2) px(x, y + 1, "bg2"); },
  grid(px, S) { for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) px(x, y, x === 0 || y === 0 ? "teal" : (x + y) % 8 === 0 && bay(x, y) < 0.5 ? "bg2" : "bg"); },
  stars(px, S, r) { for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) px(x, y, "bg"); for (let k = 0; k < S / 2; k++) px(Math.floor(r() * S), Math.floor(r() * S), r() > 0.8 ? "white" : r() > 0.5 ? "star" : "dim"); },
  stripes(px, S, r, nz) { for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const v = (x / S + nz(x / 6, y / 2) * 0.25) * 5 % 1; px(x, y, v < 0.25 ? "amber" : v < 0.5 ? "orange" : v < 0.75 ? "red" : bay(x, y) < 0.5 ? "deep" : "red"); } },
  ice(px, S, r, nz) { for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const v = nz(x / 4, y / 4); px(x, y, v + bay(x, y) * 0.2 > 0.85 ? "white" : v > 0.45 ? "sky" : "blue"); } },
  plasma(px, S, r, nz) { for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const v = nz(x / 3, y / 3) * 0.7 + nz(x / 7 + 3, y / 7) * 0.3; px(x, y, v + bay(x, y) * 0.15 > 0.75 ? "white" : v > 0.55 ? "sky" : v > 0.4 ? "teal" : "bg2"); } },
  hazard(px, S) { for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) px(x, y, ((x + y) / (S / 4)) % 2 < 1 ? "amber" : "black"); },
  tiles(px, S, r) { const q = S / 4; for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const gx = x % q === 0 || y % q === 0; px(x, y, gx ? "dim" : (Math.floor(x / q) + Math.floor(y / q)) % 2 ? "cream" : "white"); } },
};

export function drawTile(ctx, name, { size = 32, seed = 1, palette = PAL, ox = 0, oy = 0 } = {}) {
  const fn = TILES[name]; if (!fn) throw new Error(`unknown tile "${name}" (have: ${Object.keys(TILES).join(", ")})`);
  const r = rng(seed * 7919 + name.length * 31), nz = noise(Math.max(4, Math.round(size / 4)), seed + name.length);
  const nzW = (x, y) => nz(x, y);   // already periodic over size/4 cells → seamless at `size`
  const px = (x, y, c) => { ctx.fillStyle = palette[c] || c; ctx.fillRect(ox + x, oy + y, 1, 1); };
  fn(px, size, r, nzW);
}
export function tileCanvas(name, opts = {}) {
  const size = opts.size || 32, cv = (typeof document !== "undefined" ? document.createElement("canvas") : null);
  cv.width = cv.height = size; drawTile(cv.getContext("2d"), name, { ...opts, size }); return cv;
}
// genhaha:75737766697d
