// ax-ui.mjs — ascii-3d: everything that must stay READABLE is drawn crisp on top of the glyph picture (after the CRT post):
// subtitles (Thai phrase + English line), HUD bar, crisp titles and the sub line of ASCII titles, overlays (stat, term, label, bar, tag, src).
import { clamp, easeOut, h1 } from "./ax-world.mjs";

export const TH = '"IBM Plex Sans Thai", "JetBrains Mono", sans-serif', MONO = '"JetBrains Mono", "IBM Plex Sans Thai", monospace';
export const KIND_RGB = { main: null, amber: [255, 184, 77], red: [255, 70, 70], cyan: [96, 220, 255], green: [57, 255, 122], magenta: [255, 92, 214], white: [240, 248, 244] };
const rgba = (c, a = 1) => `rgba(${c[0]},${c[1]},${c[2]},${a})`;
const GOLD = [255, 196, 70];

function glowText(ctx, s, x, y, size, fam, weight, col, glow, align = "center", alpha = 1) {
  ctx.save(); ctx.font = `${weight} ${size}px ${fam}`; ctx.textAlign = align; ctx.textBaseline = "middle"; ctx.globalAlpha = alpha;
  if (glow) { ctx.shadowColor = rgba(glow, 0.85); ctx.shadowBlur = Math.max(8, size * 0.28); }
  ctx.fillStyle = typeof col === "string" ? col : rgba(col); ctx.fillText(s, x, y);
  ctx.shadowBlur = 0; ctx.fillText(s, x, y); ctx.restore();
}
const tw = (ctx, s, size, fam, weight = 700) => { ctx.save(); ctx.font = `${weight} ${size}px ${fam}`; const w = ctx.measureText(s).width; ctx.restore(); return w; };
function plate(ctx, x, y, w, h, line, a = 0.78) { ctx.save(); ctx.fillStyle = `rgba(0,0,0,${a})`; ctx.fillRect(x, y, w, h); if (line) { ctx.strokeStyle = rgba(line, 0.9); ctx.lineWidth = 3; ctx.strokeRect(x + 1.5, y + 1.5, w - 3, h - 3); } ctx.restore(); }
const segr = typeof Intl !== "undefined" && Intl.Segmenter ? new Intl.Segmenter("th", { granularity: "grapheme" }) : null;
const graphemes = (s) => (segr ? [...segr.segment(s)].map((x) => x.segment) : [...s]);

// ---- captions: CAPTIONS (+ TTS chars) → phrases { th, en, s, e, hi, alert } ----
export function phrases(CAPS, TT, SHOTS, maxChars = 22) {
  const PH = [];
  CAPS.forEach((c, i) => {
    const plain = String(c.text || "").replace(/[\[\]]/g, ""), arr = [...plain], chars = (TT.chars || [])[i];
    const timeAt = (idx) => (chars && chars.length === arr.length ? chars[Math.min(idx, arr.length - 1)] : c.start + (idx / Math.max(1, arr.length)) * Math.max(0.3, c.end - c.start - 0.25));
    let list = c.cap;
    if (!list) { list = []; let cur = ""; for (const w of plain.split(/\s+/)) { if (!w) continue; if ([...cur].length + [...w].length > maxChars && cur) { list.push(cur); cur = w; } else cur = cur ? cur + " " + w : w; } if (cur) list.push(cur); }
    const ens = Array.isArray(c.en) ? c.en : null; let cursor = 0;
    list.forEach((item, j) => {
      const [show, spoken] = Array.isArray(item) ? item : [item, item];
      const from = [...plain].slice(0, cursor).join("").length; let idx = plain.indexOf(spoken, from); if (idx < 0) idx = plain.indexOf(String(spoken).split(/\s+/)[0], from);
      const ci = idx >= 0 ? [...plain.slice(0, idx)].length : cursor;
      PH.push({ th: show, en: ens ? ens[j] ?? "" : j === 0 ? c.en || "" : "", s: Math.max(c.start, timeAt(ci) - 0.05), e: c.end, line: i, hi: c.hi || [], alert: c.alert });
      if (idx >= 0) cursor = ci + [...spoken].length;
    });
  });
  PH.sort((a, b) => a.s - b.s);
  PH.forEach((p, i) => { const n = PH[i + 1]; if (n && (n.line === p.line || n.s - p.e < 0.6)) p.e = n.s; const sh = SHOTS.find((x) => x.id === CAPS[p.line].shot); if (sh && n && n.line !== p.line) p.e = Math.min(p.e, Math.max(p.s + 0.3, sh.t1)); });
  return PH;
}
export function drawCaption(ctx, p, t, CAP, pal) {
  const k = clamp((t - p.s) / 0.22), size0 = CAP.size, y = CAP.y;
  let size = size0; const full = tw(ctx, p.th, size, TH); if (full > 980) size *= 980 / full;
  const parts = []; let rest = p.th;
  while (rest) { let best = -1, bw = ""; for (const w of p.hi) { const q = rest.indexOf(w); if (w && q >= 0 && (best < 0 || q < best)) { best = q; bw = w; } } if (best < 0) { parts.push([rest, false]); break; } if (best > 0) parts.push([rest.slice(0, best), false]); parts.push([bw, true]); rest = rest.slice(best + bw.length); }
  const W0 = parts.reduce((s, [q]) => s + tw(ctx, q, size, TH), 0), alertOn = p.alert === true || (typeof p.alert === "string" && p.th.includes(p.alert));
  ctx.save();
  // type-on: a wipe from the left with a block cursor at the edge (terminal feel), done in 0.22 s
  const x0 = 540 - W0 / 2;
  if (alertOn) { ctx.fillStyle = "rgba(200,20,30,0.92)"; ctx.fillRect(x0 - 26, y - size * 0.78, W0 + 52, size * 1.56); }
  else plate(ctx, x0 - 22, y - size * 0.74, W0 + 44, size * 1.48, null, 0.55);
  ctx.beginPath(); ctx.rect(0, y - size, x0 + W0 * k + 4, size * 2); ctx.clip();
  let x = x0;
  for (const [q, h] of parts) { glowText(ctx, q, x, y, size, TH, 700, h && !alertOn ? GOLD : [255, 255, 255], alertOn ? null : h ? GOLD : pal, "left"); x += tw(ctx, q, size, TH); }
  ctx.restore();
  if (k < 1) { ctx.fillStyle = rgba(pal); ctx.fillRect(x0 + W0 * k + 4, y - size * 0.5, size * 0.42, size); }
  if (CAP.en !== false && p.en) {
    let es = 30; const ew = tw(ctx, p.en, es, MONO, 500); if (ew > 920) es *= 920 / ew;
    const bw = Math.min(960, tw(ctx, p.en, es, MONO, 500)) + 36, yy = y + size * 0.74 + 14;
    plate(ctx, 540 - bw / 2, yy, bw, es * 1.6, null, 0.72); glowText(ctx, p.en, 540, yy + es * 0.8, es, MONO, 500, pal, null, "center", Math.min(1, k * 1.5));
  }
}

// ---- HUD bar (top of the safe area) ----
export function drawHud(ctx, hud, pal, f, a) {
  if (a <= 0) return;
  const y = 252; ctx.save(); ctx.globalAlpha = a;
  plate(ctx, 40, y, 1000, 58, pal, 0.7);
  ctx.fillStyle = rgba(pal); ctx.fillRect(58, y + 17, 12, 24);
  glowText(ctx, hud.title || "ascii://render", 88, y + 30, 26, MONO, 700, pal, null, "left");
  glowText(ctx, hud.right ?? `F${String(f).padStart(4, "0")}`, 1018, y + 30, 26, MONO, 700, pal, null, "right");
  ctx.restore();
}

// ---- titles ----
export function drawTitleCrisp(ctx, T, k, pal) {
  const col = T.color && KIND_RGB[T.color] ? KIND_RGB[T.color] : [255, 255, 255], lines = String(T.text).split("\n"), fam = T.font === "mono" ? MONO : TH;
  let size = T.size || 120; const wMax = Math.max(...lines.map((l) => tw(ctx, l, size, fam))); if (wMax > 980) size *= 980 / wMax;
  const lh = size * 1.18, y0 = T.y - ((lines.length - 1) * lh) / 2, a = easeOut(k);
  lines.forEach((l, i) => glowText(ctx, l, 540, y0 + i * lh + (1 - a) * 18, size, fam, 700, col, T.color && KIND_RGB[T.color] ? KIND_RGB[T.color] : pal, "center", a));
  if (T.sub) drawSub(ctx, T.sub, y0 + (lines.length - 1) * lh + size * 0.62 + 40, k, pal);
}
export function drawSub(ctx, s, y, k, pal) {
  const g = graphemes(String(s)), n = Math.round(g.length * clamp(k * 1.4));
  let size = 44; const w = tw(ctx, s, size, MONO); if (w > 960) size *= 960 / w;
  glowText(ctx, g.slice(0, n).join(""), 540, y, size, MONO, 700, pal, pal, "center", 1);
}

// ---- overlays ----
// u: data with a0 (appear, s from shot start), a1 (until) already resolved; lt: local time; env: { pal, project(target) → [x, y] | null }
export const UI = {
  stat(ctx, u, lt, env, a) {
    const k = clamp((lt - u.a0) / (u.dur ?? 1.2)), from = +u.from || 0, to = u.to != null ? +u.to : u.value;
    const val = typeof to === "number" ? (from + (to - from) * easeOut(k)).toLocaleString("en-US", { minimumFractionDigits: u.dec || 0, maximumFractionDigits: u.dec || 0 }) : String(u.value ?? "");
    const x = u.x ?? 540, y = u.y ?? 640, size = u.size || 150, col = KIND_RGB[u.color] || env.pal;
    let vs = size; const full = tw(ctx, val + (u.unit ? " " + u.unit : ""), vs, MONO); if (full > 980) vs *= 980 / full;
    ctx.save(); ctx.globalAlpha = a;
    const vw = tw(ctx, val, vs, MONO), uw = u.unit ? tw(ctx, " " + u.unit, vs * 0.42, TH) : 0, x0 = x - (vw + uw) / 2;
    glowText(ctx, val, x0, y, vs, MONO, 700, col, col, "left");
    if (u.unit) glowText(ctx, " " + u.unit, x0 + vw, y + vs * 0.16, vs * 0.42, TH, 700, col, col, "left");
    if (u.label) glowText(ctx, u.label, x, y + vs * 0.62 + 18, 46, TH, 700, [255, 255, 255], env.pal, "center");
    if (u.src) glowText(ctx, u.src, x, y + vs * 0.62 + 80, 24, MONO, 500, env.pal, null, "center", 0.85);
    ctx.restore();
  },
  term(ctx, u, lt, env, a) {
    const lines = u.lines || [], x = u.x ?? 60, y = u.y ?? 380, w = u.w ?? 960, lh = 58, h = 36 + lines.length * lh, cps = u.cps || 28;
    ctx.save(); ctx.globalAlpha = a; plate(ctx, x, y, w, h, env.pal, 0.82);
    let t0 = u.a0;
    lines.forEach((s, i) => {
      const g = graphemes(String(s)), dur = g.length / cps, n = Math.max(0, Math.min(g.length, Math.floor((lt - t0) * cps))), thai = /[฀-๿]/.test(s);
      if (lt >= t0) { const txt = g.slice(0, n).join(""), yy = y + 18 + lh * (i + 0.5), col = s.startsWith(">") ? GOLD : env.pal;
        glowText(ctx, txt, x + 28, yy, thai ? 38 : 30, thai ? TH : MONO, 700, col, null, "left");
        const typing = n < g.length || i === lines.length - 1; if (typing && Math.floor(lt * 2.4) % 2 === 0) { const tx = tw(ctx, txt, thai ? 38 : 30, thai ? TH : MONO); ctx.fillStyle = rgba(env.pal); ctx.fillRect(x + 32 + tx, yy - 18, 18, 36); } }
      t0 += dur + 0.25;
    });
    ctx.restore();
  },
  label(ctx, u, lt, env, a) {
    const p = u.target != null ? env.project(u.target) : [u.x ?? 540, u.y ?? 800]; if (!p) return;
    const dx = u.dx ?? 140, dy = u.dy ?? -150, bx = clamp(p[0] + dx, 70, 1010), by = clamp(p[1] + dy, 300, 1480), col = KIND_RGB[u.color] || env.pal;
    const size = u.size || 38, w = tw(ctx, u.text || "", size, TH) + 36, k = easeOut(clamp((lt - u.a0) / 0.4));
    ctx.save(); ctx.globalAlpha = a; ctx.strokeStyle = rgba(col); ctx.lineWidth = 3; ctx.shadowColor = rgba(col, 0.8); ctx.shadowBlur = 10;
    ctx.beginPath(); ctx.moveTo(p[0], p[1]); ctx.lineTo(p[0] + (bx - p[0]) * k, p[1] + (by - p[1]) * k); ctx.stroke();
    ctx.fillStyle = rgba(col); ctx.beginPath(); ctx.arc(p[0], p[1], 8, 0, Math.PI * 2); ctx.fill(); ctx.shadowBlur = 0;
    if (k > 0.6) { const left = bx > 540 ? bx - w : bx; plate(ctx, left, by - size * 0.8, w, size * 1.6, col, 0.8); glowText(ctx, u.text || "", left + w / 2, by, size, TH, 700, [255, 255, 255], null, "center"); }
    ctx.restore();
  },
  bar(ctx, u, lt, env, a) {
    const x = u.x ?? 60, y = u.y ?? 1000, w = u.w ?? 960, k = easeOut(clamp((lt - u.a0) / (u.dur ?? 1.4))), v = clamp(+u.value || 0) * k, n = 20, fill = Math.round(v * n);
    ctx.save(); ctx.globalAlpha = a;
    if (u.label) glowText(ctx, u.label, x, y - 40, 36, TH, 700, [255, 255, 255], env.pal, "left");
    const s = `[${"#".repeat(fill)}${"-".repeat(n - fill)}] ${Math.round(v * 100)}%`; let size = 40; const sw = tw(ctx, s, size, MONO); if (sw > w) size *= w / sw;
    glowText(ctx, s, x, y + 10, size, MONO, 700, KIND_RGB[u.color] || env.pal, env.pal, "left"); ctx.restore();
  },
  tag(ctx, u, lt, env, a) {
    const col = KIND_RGB[u.kind] || env.pal, size = u.size || 40, w = tw(ctx, u.text || "", size, TH) + 44, x = u.x ?? 540, y = u.y ?? 400;
    ctx.save(); ctx.globalAlpha = a; plate(ctx, x - w / 2, y - size * 0.82, w, size * 1.64, col, 0.82); glowText(ctx, u.text || "", x, y, size, TH, 700, col, col, "center"); ctx.restore();
  },
  src(ctx, u, lt, env, a) { ctx.save(); ctx.globalAlpha = a * 0.9; glowText(ctx, `src: ${u.text || ""}`, 60, u.y ?? 1490, 24, MONO, 500, env.pal, null, "left"); ctx.restore(); },
};
export function drawBarLabels(ctx, items, pal) { for (const it of items) if (it.p) glowText(ctx, it.text, it.p[0], it.p[1] - 26, 40, TH, 700, [255, 255, 255], pal, "center"); }
export { glowText, h1 };
// genhaha:7522acb5ce63
