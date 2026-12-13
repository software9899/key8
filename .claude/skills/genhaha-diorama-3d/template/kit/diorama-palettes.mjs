// diorama-palettes.mjs — the 64-colour palettes and the lighting moods of diorama-3d (ours; the 64-entry snap idea comes from
// sloemo01/diorama palette.js, MIT — see CREDITS.md). Pure data + one pure helper, so node (diorama-lint.mjs) can read it too.
// A palette is a list of ramps: "#hex" (one colour) or ["#from", "#to", n] (n colours lerped in sRGB, both ends included). Total = 64.
// A mood is the light rig + the sky "paper" gradient. Palette and mood are chosen separately (scene.palette / scene.mood, per shot too).

export const PALETTES = {
  dusk: { use: "warm dusk / tense / spooky street — the zombie POC palette (orange sky over violet night)", ramps: [
    "#141226", "#1d1b38", "#2a2850", "#3b3866", "#55497a", "#7a5a86", "#a06a84", "#c97f7a", "#e89a6a", "#f5b867", "#fbd98f",
    "#1a2a44", "#24395a", "#335070", "#4a6a8a",
    "#f2ece0", "#d9d1c3", "#bdb5a8", "#9e978c", "#827c74", "#69645e", "#524e4a", "#3c3936", "#282624", "#161514",
    "#5a5f6b", "#454a55", "#33373f",
    "#c86a4a", "#a24e36", "#7a3a2a", "#d9a066", "#b07a46", "#8a5a32", "#5e3c22",
    "#c9d98a", "#a8bf6a", "#86a050", "#647d3c", "#465a2c", "#2e3d1f",
    "#f4d5b8", "#e0b08a", "#c48a62", "#9a6644", "#6e4630",
    "#f08a2c", "#ffd23f", "#3fb6a8", "#2a7f78", "#3e6fd8", "#26305a", "#d9482b", "#8e2a22", "#6a4a8a", "#e86a8a",
    "#ff5a3c", "#ffe6b0", "#fff7e0", "#ff9e3c", "#4f9e5f", "#2f6a40", "#ffffff", "#16130f"] },
  day: { use: "bright midday — pools, parks, sport, kids, everyday fun (clear blue sky, saturated toys)", ramps: [
    ["#4f9fe0", "#d6eeff", 6],        // sky
    ["#0e4a68", "#a8ecec", 9],        // water
    ["#fffdf8", "#7d776c", 10],       // tile / plaster / paper
    ["#62666d", "#1b1d22", 6],        // concrete, shadow
    ["#f2cc96", "#5a3a20", 6],        // wood
    ["#cdea8e", "#2c5a2c", 6],        // leaf, grass
    ["#f8dcc0", "#6e4630", 6],        // skin
    ["#f5deb0", "#c9a66b", 3],        // sand, rope
    "#ff5b4a", "#d93a2c", "#ffcf3a", "#f59a2c", "#3a8ef0", "#2848a8", "#ff8fb8", "#8a5ad0", "#3fc0a8", "#1e7f70",
    "#16130f", "#ffe9a8"] },
  neon: { use: "night party / night market / sci-fi — dark violet night, glowing magenta + cyan", ramps: [
    ["#0b0820", "#3a1d5c", 6],        // night sky
    ["#05293d", "#3ff0e8", 9],        // lit water / glass
    ["#ece8ff", "#2a2640", 10],       // cool neutrals
    ["#1d1a2e", "#07060c", 4],        // darks
    ["#c88a5a", "#3a2418", 5],        // wood
    ["#7ae09a", "#123824", 5],        // leaf
    ["#f6cfc4", "#5a3040", 6],        // skin under coloured light
    ["#ffd0f0", "#7a1050", 5],        // pink ramp
    "#ff2fa0", "#ff6ad5", "#b04dff", "#6a5cff", "#2fd2ff", "#00ffd0", "#fff04a", "#ff9a3c", "#ff4a4a", "#9dff5a",
    "#16130f", "#ffffff", "#ffe6b0", "#4a3a70"] },
  pastel: { use: "soft toy-box / bedtime / cute — low contrast candy colours, cream paper", ramps: [
    ["#9fc8f0", "#fff3e4", 6],        // sky
    ["#5fa8c8", "#d2f2f0", 6],        // water
    ["#fffaf2", "#8f8478", 10],       // cream neutrals
    ["#5e5a62", "#24222a", 4],        // darks
    ["#f4d2a8", "#7a5638", 6],        // wood
    ["#d8f0b0", "#4c7a50", 6],        // leaf
    ["#fbe2cc", "#7e5640", 6],        // skin
    ["#ffc4d6", "#c25a7e", 5],        // pink
    ["#d6c8ff", "#6a58b0", 5],        // lilac
    "#ff8a7a", "#ffd86a", "#8ad8b0", "#7ab0f0", "#f0a050", "#e0607a", "#58b8a8", "#3a5aa0",
    "#16130f", "#ffffff"] },
};

// Light rig + sky per mood. hemi: [sky, ground, intensity] · key: [colour, intensity, [x, y, z]] · lamps: emissive/point-light multiplier for props.
export const MOODS = {
  day:    { use: "noon sun, short shadows", top: "#4f9fe0", mid: "#9fd0f4", bot: "#e6f4ff", hemi: [0xdff0ff, 0x8a8070, 1.25], key: [0xfff4e0, 3.1, [-9, 14, 10]], fill: [0xa9cbe2, 0.55], rim: [0xffffff, 0.5], amb: 0.25, lamps: 0, ink: "#1b1d22" },
  golden: { use: "late afternoon, long warm shadows", top: "#5a7ac8", mid: "#e8a878", bot: "#ffe0a0", hemi: [0xffd8b0, 0x5a4a40, 1.1], key: [0xffb070, 3.0, [12, 7, 6]], fill: [0x8f9fff, 0.45], rim: [0xffa060, 0.8], amb: 0.2, lamps: 0.3, ink: "#16130f" },
  dusk:   { use: "sunset sky, lamps coming on", top: "#2a2850", mid: "#a06a84", bot: "#f5b867", hemi: [0xd8b0c0, 0x3c3936, 1.2], key: [0xffb070, 3.0, [9, 8, 6]], fill: [0x8f9fff, 0.5], rim: [0xff8a5a, 0.9], amb: 0.22, lamps: 0.6, ink: "#16130f" },
  night:  { use: "moonlight, lamps and windows carry the scene", top: "#141226", mid: "#1d1b38", bot: "#335070", hemi: [0x5a7aa8, 0x161514, 0.75], key: [0x9fb8ff, 1.3, [-6, 10, 7]], fill: [0x6a7aff, 0.3], rim: [0x7a5a86, 0.7], amb: 0.14, lamps: 1.0, ink: "#07060c" },
  party:  { use: "neon night: magenta key, cyan rim, all lamps on", top: "#0b0820", mid: "#2a1048", bot: "#5a1a6a", hemi: [0x8a5aff, 0x1a1030, 0.9], key: [0xff5ad5, 2.2, [8, 9, 6]], fill: [0x2fd2ff, 0.8], rim: [0x00ffd0, 1.1], amb: 0.16, lamps: 1.2, ink: "#07060c" },
};

// ramps → exactly 64 "#rrggbb" (throws with a readable message otherwise — the validator reports the same count)
export function expandPalette(ramps) {
  const hex = (n) => "#" + n.map((v) => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, "0")).join("");
  const parse = (h) => { const n = parseInt(String(h).slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
  const out = [];
  for (const r of ramps) {
    if (typeof r === "string") { out.push(r.toLowerCase()); continue; }
    const [a, b, n] = r, A = parse(a), B = parse(b);
    for (let i = 0; i < n; i++) { const f = n === 1 ? 0 : i / (n - 1); out.push(hex(A.map((v, k) => v + (B[k] - v) * f))); }
  }
  if (out.length !== 64) throw new Error(`palette has ${out.length} colours after expanding its ramps — it must have exactly 64`);
  return out;
}
export const rampCount = (ramps) => ramps.reduce((s, r) => s + (typeof r === "string" ? 1 : r[2]), 0);
// genhaha:75737766697d
