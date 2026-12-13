// ax-ascii.mjs — ascii-3d: tiny RGBA frame → one glyph per cell (luminance ramp, Sobel edges / \ | -, hue → colour class),
// blitted from a pre-baked glyph atlas, then CRT post (cheap downscaled glow, scanlines, roll bar, vignette, glitch RGB split).
// Pure functions of (t, frame); noise is a hash of (cell, frame), never Math.random.
import { h1, h2, clamp, smooth } from "./ax-world.mjs";

export const W = 1080, H = 1920;
export const CLASSES = ["main", "amber", "red", "cyan", "green", "magenta", "white"];
const CLS_RGB = { amber: [255, 170, 60], red: [255, 64, 64], cyan: [90, 220, 255], green: [57, 255, 122], magenta: [255, 92, 214], white: [240, 252, 246] };
const CELL_H = { 10: 16, 12: 20, 15: 24, 18: 30 };
const EDGE = "/\\|-";
const GLITCH = "01<>{}[]$#%&?";
const LEVELS = 8;
const mk = (w, h) => { const c = document.createElement("canvas"); c.width = w; c.height = h; return c; };
const FONT = (sz) => `700 ${sz}px "JetBrains Mono", "IBM Plex Sans Thai", monospace`;

export function makeGrid(cell = 12) {
  const CW = CELL_H[cell] ? cell : 12, CH = CELL_H[CW];
  return { CW, CH, COLS: Math.ceil(W / CW), ROWS: Math.ceil(H / CH) };
}

// atlas: [class][level] rows × chars; cached per (palette, ramp, cell)
const ATLAS = new Map();
export function atlasFor(G, paletteRGB, ramp) {
  const key = `${paletteRGB}|${ramp}|${G.CW}`;
  if (ATLAS.has(key)) return ATLAS.get(key);
  const chars = [...new Set([...ramp, ...EDGE, ...GLITCH, "@", "#", "*", "+", ".", "_"])];
  const c = mk(chars.length * G.CW, CLASSES.length * LEVELS * G.CH), x = c.getContext("2d");
  x.font = FONT(Math.round(G.CH * 0.86)); x.textAlign = "center"; x.textBaseline = "middle";
  CLASSES.forEach((name, ci) => {
    const col = name === "main" ? paletteRGB : CLS_RGB[name];
    for (let l = 0; l < LEVELS; l++) {
      const k = (l + 1) / LEVELS, hot = smooth(0.7, 1, k) * (name === "main" ? 0.4 : name === "white" ? 0.7 : 0.15);
      x.fillStyle = `rgb(${col.map((v) => Math.round(v * (0.3 + 0.7 * k) + (255 - v) * hot))})`;
      for (let i = 0; i < chars.length; i++) if (chars[i] !== " ") x.fillText(chars[i], i * G.CW + G.CW / 2, (ci * LEVELS + l) * G.CH + G.CH / 2 + 1);
    }
  });
  const idx = new Map(chars.map((ch, i) => [ch, i]));
  const a = { c, chars, idx, ramp: [...ramp] };
  ATLAS.set(key, a); return a;
}

// ---- RGBA (COLS*ss × ROWS*ss, bottom-up rows from readPixels) → lum[] + cls[] ----
export function decode(px, G, ss, lum, cls) {
  const { COLS, ROWS } = G, RW = COLS * ss, RH = ROWS * ss;
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
    let sum = 0, mx = -1, mi = 0;
    for (let dy = 0; dy < ss; dy++) for (let dx = 0; dx < ss; dx++) {
      const i = ((RH - 1 - (r * ss + dy)) * RW + c * ss + dx) * 4, l = px[i] * 0.3 + px[i + 1] * 0.59 + px[i + 2] * 0.11;
      sum += l; if (l > mx) { mx = l; mi = i; }
    }
    const o = r * COLS + c, R = px[mi], Gg = px[mi + 1], B = px[mi + 2], hi = Math.max(R, Gg, B), lo = Math.min(R, Gg, B), sat = (hi - lo) / (hi + 1);
    lum[o] = (0.6 * sum / (ss * ss) + 0.4 * mx) / 255;
    let k = 0;
    if (sat > 0.33 && hi > 24) {
      let hue; const d = hi - lo + 1e-6;
      if (hi === R) hue = ((Gg - B) / d) * 60; else if (hi === Gg) hue = (2 + (B - R) / d) * 60; else hue = (4 + (R - Gg) / d) * 60;
      if (hue < 0) hue += 360;
      k = hue < 16 || hue >= 335 ? 2 : hue < 62 ? 1 : hue < 160 ? 4 : hue < 265 ? 3 : 5;
      lum[o] = Math.max(lum[o], (hi / 255) * 0.95);
    }
    cls[o] = k;
  }
}

// ---- glyph pass into ctx (A buffer) ----
// st: { lum, cls, exposure, gamma, atlas, glitch, f, t, mask (title), maskCls, maskK, maskHalo, dimBg, rain, dropout, flash }
export function drawGrid(ctx, G, st) {
  const { CW, CH, COLS, ROWS } = G, A = st.atlas, ramp = A.ramp, lum = st.lum, cls = st.cls, ex = st.exposure, gm = st.gamma;
  ctx.fillStyle = "#000"; ctx.fillRect(0, 0, W, H);
  const blit = (ch, lvl, ci, x, y) => { const i = A.idx.get(ch); if (i == null) return; ctx.drawImage(A.c, i * CW, (ci * LEVELS + lvl) * CH, CW, CH, x, y, CW, CH); };
  const at = (c, r) => lum[clamp(r, 0, ROWS - 1) * COLS + clamp(c, 0, COLS - 1)];
  const f = st.f, g = st.glitch, nR = ramp.length - 1;
  for (let r = 0; r < ROWS; r++) {
    let shift = 0; if (g) { const band = Math.floor(r / 5); if (h2(band, f) > 0.6) shift = Math.round((h2(band + 3, f) - 0.5) * 16) * CW; }
    if (st.shiftX) shift += st.shiftX * CW;
    for (let c = 0; c < COLS; c++) {
      const i = r * COLS + c, x = c * CW + shift, y = r * CH;
      if (st.flash && st.flash.k > 0) {   // whole-screen glyph flash (radial from centre)
        const fl = st.flash; if (Math.hypot((c - COLS / 2) * 0.6, r - ROWS / 2) < fl.k * 140) { const hv = h2(c + f, r); blit(hv > 0.55 ? "@" : hv > 0.25 ? "#" : "%", LEVELS - 1 - Math.floor(fl.out * 5 * h2(c, r)), hv > 0.6 ? 6 : fl.ci, x, y); continue; }
      }
      if (st.dropout && h2(c * 3.1, r * 7.7) < st.dropout) continue;
      if (st.mask) {
        const m = st.mask[i];
        if (m > 0.3 && h2(c * 1.7, r * 2.3) < st.maskK) { blit(m > 0.8 ? "@" : m > 0.55 ? "#" : "*", Math.min(LEVELS - 1, 3 + Math.round(m * 4)), st.maskCls, x, y); continue; }
        if (st.maskK > 0 && st.maskHalo[i] > 0.05) continue;
      }
      let L = Math.min(1, Math.pow(lum[i] * ex, gm) * (st.dimBg ?? 1));
      if (L < 0.035) {
        if (st.rain && h1(c * 7.7) < st.rain.density) {   // falling glyph rain in the empty cells
          const sp = 8 + h1(c * 3.3) * 14, head = (st.t * sp + h1(c) * ROWS * 2) % (ROWS * 1.6), d = head - r, len = st.rain.len;
          if (d >= 0 && d < len) blit(d < 1 ? "@" : GLITCH[Math.floor(h2(c, r + Math.floor(st.t * 6)) * GLITCH.length)], d < 1 ? LEVELS - 1 : Math.max(0, Math.round((1 - d / len) * (LEVELS - 3))), d < 1 ? 6 : 0, x, y);
        }
        continue;
      }
      const gx = at(c + 1, r - 1) + 2 * at(c + 1, r) + at(c + 1, r + 1) - at(c - 1, r - 1) - 2 * at(c - 1, r) - at(c - 1, r + 1);
      const gy = at(c - 1, r + 1) + 2 * at(c, r + 1) + at(c + 1, r + 1) - at(c - 1, r - 1) - 2 * at(c, r - 1) - at(c + 1, r - 1);
      const mag = Math.hypot(gx, gy * (CW / CH)) * Math.min(1.6, ex);
      let ch;
      if (mag > 0.6 && cls[i] === 0 && st.edges !== false) { const a = ((Math.atan2(gy, gx) * 180) / Math.PI + 180) % 180; ch = a < 22.5 || a >= 157.5 ? "|" : a < 67.5 ? "\\" : a < 112.5 ? "-" : "/"; L = Math.max(L, 0.62); }
      else ch = ramp[Math.min(nR, 1 + Math.floor(Math.pow(L, 0.8) * nR))];
      if (g && h2(c + f, r) > 0.9) ch = GLITCH[Math.floor(h2(r, c + f) * GLITCH.length)];
      const ci = cls[i] === 1 && lum[i] > 0.97 && h2(c, r) > 0.55 ? 6 : cls[i];
      blit(ch, Math.min(LEVELS - 1, Math.floor(L * LEVELS)), ci, x, y);
    }
  }
}

// ---- title mask: text drawn at full resolution, sampled at 5 points per cell ----
export function titleMask(G, spec) {
  const c = mk(W, H), x = c.getContext("2d"), lines = String(spec.text).split("\n"), fam = spec.font === "mono" ? '"JetBrains Mono", monospace' : '"IBM Plex Sans Thai", "JetBrains Mono", sans-serif';
  let size = spec.size;
  x.font = `700 ${size}px ${fam}`; const wMax = Math.max(...lines.map((l) => x.measureText(l).width)); if (wMax > 1000) size = Math.floor((size * 1000) / wMax);
  x.fillStyle = "#000"; x.fillRect(0, 0, W, H); x.fillStyle = "#fff"; x.strokeStyle = "#fff"; x.textAlign = "center"; x.textBaseline = "middle"; x.lineJoin = "round";
  x.font = `700 ${size}px ${fam}`; x.lineWidth = Math.max(4, size * 0.05);
  const lh = size * 1.18, y0 = spec.y - ((lines.length - 1) * lh) / 2;
  lines.forEach((l, k) => { x.strokeText(l, W / 2, y0 + k * lh); x.fillText(l, W / 2, y0 + k * lh); });
  const d = x.getImageData(0, 0, W, H).data, { CW, CH, COLS, ROWS } = G, mask = new Float32Array(COLS * ROWS), halo = new Float32Array(COLS * ROWS);
  const P = [[0.25, 0.25], [0.75, 0.25], [0.25, 0.75], [0.75, 0.75], [0.5, 0.5]];
  for (let r = 0; r < ROWS; r++) for (let cc = 0; cc < COLS; cc++) { let s = 0; for (const [u, v] of P) { const px = Math.min(W - 1, Math.round(cc * CW + u * CW)), py = Math.min(H - 1, Math.round(r * CH + v * CH)); s += d[(py * W + px) * 4]; } mask[r * COLS + cc] = s / (5 * 255); }
  for (let r = 0; r < ROWS; r++) for (let cc = 0; cc < COLS; cc++) { let m = 0; for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) { const rr = r + dy, c2 = cc + dx; if (rr >= 0 && rr < ROWS && c2 >= 0 && c2 < COLS) m = Math.max(m, mask[rr * COLS + c2]); } halo[r * COLS + cc] = m; }
  return { mask, halo, size, bottom: y0 + (lines.length - 1) * lh + size * 0.55 };
}

// ---- CRT post: A (glyphs) → out ----
export function makePost() {
  const G = mk(270, 480), gx = G.getContext("2d");
  const scan = mk(4, 4), sc = scan.getContext("2d"); sc.fillStyle = "rgba(0,0,0,0.42)"; sc.fillRect(0, 2, 4, 2);
  const vig = mk(W, H), vx = vig.getContext("2d"), vg = vx.createRadialGradient(540, 960, 560, 540, 960, 1260); vg.addColorStop(0, "rgba(0,0,0,0)"); vg.addColorStop(1, "rgba(0,0,0,0.62)"); vx.fillStyle = vg; vx.fillRect(0, 0, W, H);
  let pat = null;
  return function post(out, A, o) {
    const { t, f } = o, flick = 0.985 + 0.015 * Math.sin(t * 9.0), sx = o.sx || 0, sy = o.sy || 0;
    out.globalCompositeOperation = "source-over"; out.globalAlpha = 1; out.filter = "none"; out.fillStyle = "#000"; out.fillRect(0, 0, W, H);
    out.globalAlpha = flick; out.drawImage(A, sx, sy); out.globalAlpha = 1;
    if (o.glow > 0) {   // glow on a quarter-size copy: cheap without a GPU
      gx.globalCompositeOperation = "copy"; gx.filter = "blur(3px)"; gx.drawImage(A, 0, 0, 270, 480); gx.filter = "none";
      out.globalCompositeOperation = "lighter"; out.globalAlpha = o.glow * flick; out.drawImage(G, sx, sy, W, H); out.globalAlpha = 1; out.globalCompositeOperation = "source-over";
    }
    if (o.glitch) { out.save(); out.globalCompositeOperation = "lighter"; out.globalAlpha = 0.5; out.filter = "hue-rotate(200deg)"; out.drawImage(A, -10 - 20 * h1(f), 0); out.filter = "hue-rotate(90deg)"; out.drawImage(A, 8 + 14 * h1(f + 1), 3); out.restore(); }
    if (o.crt > 0) {
      out.save(); out.globalAlpha = o.crt; pat ||= out.createPattern(scan, "repeat"); out.fillStyle = pat; out.fillRect(0, 0, W, H);
      const ry = ((t * 240) % (H + 400)) - 200, rb = out.createLinearGradient(0, ry - 160, 0, ry + 160), rc = o.rgb || [120, 255, 170];
      rb.addColorStop(0, `rgba(${rc},0)`); rb.addColorStop(0.5, `rgba(${rc},0.06)`); rb.addColorStop(1, `rgba(${rc},0)`);
      out.globalCompositeOperation = "lighter"; out.fillStyle = rb; out.fillRect(0, ry - 160, W, 320); out.restore();
      out.drawImage(vig, 0, 0);
    }
    if (o.black > 0) { out.fillStyle = `rgba(0,0,0,${o.black})`; out.fillRect(0, 0, W, H); }
  };
}
// genhaha:7522acb5ce63
