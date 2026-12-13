// field-story safe — safe-area check for text, per aspect (the size comes from #root data-width/height):
//   9:16 (1080x1920)  Reels / TikTok / Shorts UI covers parts of the frame:
//       top    y < 250              status bar + app header         → no text
//       bottom y > 1520             caption, username, nav bar       → no text
//       right  x > 960 and y > 900  like / comment / share buttons   → no text
//   16:9 (1920x1080)  TV / YouTube overscan margins: text inside x 90–1830, y 60–1000 (subtitles sit near y 850–990)
// Plays the composition in headless Chrome, samples every --step seconds, measures every text the canvas draws (subtitles, HUD, cards) and flags text that sits in the subtitle lane.
//   field-story safe [--project <dir>] [--step 0.5] [--at 1,4.5] [--json]      exit 1 when something is outside
import fs from "node:fs";
import path from "node:path";
import { parseArgs, projectDir, dims } from "./lib/common.mjs";
import { openComposition } from "./lib/browser.mjs";

export const SAFE_TALL = { left: 0, top: 250, bottom: 1520, right: 960, rightFromY: 900, subBottom: 1520 };
export const SAFE_WIDE = { left: 90, top: 60, bottom: 1000, right: 1830, rightFromY: 0, subBottom: 1000 };
export const safeFor = (root) => (dims(root).portrait ? SAFE_TALL : SAFE_WIDE);

// The picture is ONE canvas, so there is no DOM text to measure: this hooks CanvasRenderingContext2D.fillText, replays the film at sample times and keeps the screen rectangle of every
// text drawn in that frame (the transform of the camera included). Subtitle text is told apart by matching the active phrase; every other text must also stay out of the subtitle lane.
const HOOK = `(() => { if (window.__fsText) return true; const log = (window.__fsText = []), P = CanvasRenderingContext2D.prototype, orig = P.fillText;
  P.fillText = function (str, x, y) { try { const m = this.getTransform(), w = this.measureText(String(str)).width, size = parseFloat((this.font.match(/([\\d.]+)px/) || [])[1] || 20), al = this.textAlign, bl = this.textBaseline;
    const x0 = al === "center" ? x - w / 2 : al === "right" || al === "end" ? x - w : x, top = bl === "middle" ? y - size / 2 : bl === "top" || bl === "hanging" ? y : bl === "bottom" || bl === "ideographic" ? y - size : y - size * 0.8;
    const X = (px, py) => m.a * px + m.c * py + m.e, Y = (px, py) => m.b * px + m.d * py + m.f, xs = [X(x0, top), X(x0 + w, top + size)], ys = [Y(x0, top), Y(x0 + w, top + size)];
    log.push({ s: String(str), l: Math.min(...xs), r: Math.max(...xs), t: Math.min(...ys), b: Math.max(...ys), a: this.globalAlpha }); } catch (e) {} return orig.apply(this, arguments); }; return true; })()`;

export async function check(root, { step = 0.5, at = null } = {}) {
  const pg = await openComposition(root), SAFE = safeFor(root);
  try {
    await pg.evaluate(HOOK);
    const times = at || Array.from({ length: Math.floor(pg.duration / step) }, (_, i) => +(i * step + step / 2).toFixed(2));
    const hits = [];
    for (const t of times) {
      await pg.evaluate("window.__fsText.length = 0; true");
      await pg.seek(t);
      const h = await pg.evaluate(`(() => { const SAFE = ${JSON.stringify(SAFE)}, out = [], dbg = window.FS_DEBUG || {}, t = ${t}, PH = (dbg.PH || []).filter((p) => t >= p.s && t < p.e);
        const capY = (window.FS_SCENE && window.FS_SCENE.caption && window.FS_SCENE.caption.y) || 1250, lane = [capY - 70, capY + 125];
        for (const r of window.__fsText) {
          if (r.a < 0.05 || r.r - r.l < 2 || r.r <= 0 || r.l >= 1080 || r.b <= 0 || r.t >= 1920) continue;   // off-screen scenery text (a shop sign beyond the frame) is not visible
          const str = r.s.trim(); if (!str) continue;
          const isCap = PH.some((p) => (p.th && p.th.includes(str)) || p.en === str);
          const why = [];
          if (r.t < SAFE.top) why.push('top ' + Math.round(r.t) + ' < ' + SAFE.top);
          if (r.l < SAFE.left - 1) why.push('left ' + Math.round(r.l) + ' < ' + SAFE.left);
          if (r.b > SAFE.bottom) why.push('bottom ' + Math.round(r.b) + ' > ' + SAFE.bottom);
          if (r.r > SAFE.right && r.b > SAFE.rightFromY && SAFE.rightFromY) why.push('right ' + Math.round(r.r) + ' > ' + SAFE.right + ' (below y ' + SAFE.rightFromY + ')');
          if (!isCap && PH.length && r.b > lane[0] && r.t < lane[1]) why.push('inside the subtitle lane y ' + lane[0] + '-' + lane[1]);
          if (!why.length) continue;
          out.push({ t, el: isCap ? 'subtitle' : 'text', text: str.slice(0, 40), why: why.join(', ') });
        }
        // two non-subtitle texts drawn over each other (HUD list under a card, a label across a number)
        const T = window.__fsText.filter((r) => r.a >= 0.05 && r.s.trim() && !PH.some((p) => (p.th && p.th.includes(r.s.trim())) || p.en === r.s.trim()));
        for (let i = 0; i < T.length; i++) for (let j = i + 1; j < T.length; j++) {
          const a = T[i], b = T[j], w = Math.min(a.r, b.r) - Math.max(a.l, b.l), h = Math.min(a.b, b.b) - Math.max(a.t, b.t);
          if (w > 6 && h > 10 && w * h > 0.35 * Math.min((a.r - a.l) * (a.b - a.t), (b.r - b.l) * (b.b - b.t))) out.push({ t, el: 'overlap', text: (a.s.trim().slice(0, 18) + ' / ' + b.s.trim().slice(0, 18)), why: 'two texts drawn over each other' });
        }
        return out; })()`);
      hits.push(...h);
    }
    const by = new Map();
    for (const h of hits) { const k = h.el + "|" + h.text; const g = by.get(k); if (!g) by.set(k, { ...h, from: h.t, to: h.t }); else g.to = h.t; }
    return { samples: times.length, groups: [...by.values()], errors: pg.errors };
  } finally { await pg.close(); }
}

export async function run(argv) {
  const args = parseArgs(argv);
  const root = projectDir(args);
  if (!fs.existsSync(path.join(root, "index.html"))) throw new Error("no index.html");
  const SAFE = safeFor(root);
  const { samples, groups, errors } = await check(root, { step: Number(args.step ?? 0.5), at: args.at ? String(args.at).split(",").map(Number) : null });
  if (errors.length) console.log(`  page errors: ${[...new Set(errors)].join(" | ")}`);
  if (args.json) console.log(JSON.stringify(groups, null, 1));
  else if (!groups.length) console.log(`✓ safe area (${dims(root).aspect}): all text ${SAFE.rightFromY ? `inside y ${SAFE.top}–${SAFE.bottom}, nothing right of x ${SAFE.right} below y ${SAFE.rightFromY}` : `inside x ${SAFE.left}–${SAFE.right}, y ${SAFE.top}–${SAFE.bottom}`} (${samples} samples)`);
  else { console.log(`✗ ${groups.length} text element(s) outside the safe area (${samples} samples):`);
    for (const g of groups) console.log(`  ${g.from.toFixed(1)}–${g.to.toFixed(1)} s  ${g.el}  "${g.text}"  ${g.why}`); }
  return groups.length ? 1 : 0;
}
// genhaha:35fbd1a5dda6
