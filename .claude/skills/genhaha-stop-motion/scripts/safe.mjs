// stop-motion safe — phone safe-area check (Reels / TikTok / Shorts UI covers parts of a 1080×1920 frame):
//   top    y < 250              status bar + app header         → no text
//   bottom y > 1520             caption, username, nav bar       → no text 
//   right  x > 960 and y > 900  like / comment / share buttons   → no text
// Plays the composition in headless Chrome, samples every --step seconds, measures each visible text element.
// This look paints ALL its text on a canvas: a hook on fillText records every string with its real transformed box (piece labels, numbers, subtitles); DOM text is checked too.
// Extra rule: piece text must end above y 1330 (the subtitle lane), otherwise the subtitle lies on top of it.
//   stop-motion safe [--project <dir>] [--step 0.25] [--at 1,4.5] [--json]      exit 1 when something is outside
import fs from "node:fs";
import path from "node:path";
import { parseArgs, projectDir } from "./lib/common.mjs";
import { openComposition } from "./lib/browser.mjs";

export const SAFE = { top: 250, bottom: 1520, right: 960, rightFromY: 900, subBottom: 1520, lane: 1330 };   // subtitles are drawn at y ≈ 1350–1490; piece text must end above `lane`

export async function check(root, { step = 0.25, at = null } = {}) {
  const pg = await openComposition(root);
  try {
    await pg.evaluate(`(() => { if (window.__smoText) return true; window.__smoText = [];
      const P = CanvasRenderingContext2D.prototype, o = P.fillText;
      P.fillText = function (s, x, y) { try { const str = String(s); if (str.trim() && this.globalAlpha >= 0.05) {
          const px = +((/(\\d+(?:\\.\\d+)?)px/.exec(this.font) || [])[1] || 24), w = this.measureText(str).width, h = px * 1.1, a = this.textAlign, b = this.textBaseline;
          const x0 = a === 'center' ? x - w / 2 : a === 'right' || a === 'end' ? x - w : x, y0 = b === 'middle' ? y - h / 2 : b === 'top' ? y : b === 'bottom' ? y - h : y - h * 0.8;
          const m = this.getTransform(), k = this.canvas.width / 1080, pts = [[x0, y0], [x0 + w, y0], [x0, y0 + h], [x0 + w, y0 + h]].map(([u, v]) => [(m.a * u + m.c * v + m.e) / k, (m.b * u + m.d * v + m.f) / k]);
          window.__smoText.push({ s: str, sub: this.canvas.isConnected, l: Math.min(...pts.map((q) => q[0])), r: Math.max(...pts.map((q) => q[0])), t: Math.min(...pts.map((q) => q[1])), b: Math.max(...pts.map((q) => q[1])) }); } } catch (e) {}
        return o.apply(this, arguments); };
      return true; })()`);
    const times = at || Array.from({ length: Math.floor(pg.duration / step) }, (_, i) => +(i * step + step / 2).toFixed(2));
    const hits = [];
    for (const t of times) {

      await pg.evaluate("window.__smoText.length = 0");
      await pg.seek(t);
      for (const r of await pg.evaluate("window.__smoText.splice(0)")) {
        const why = [];
        if (r.t < SAFE.top - 12) why.push('top ' + Math.round(r.t) + ' < ' + SAFE.top);
        if (r.b > SAFE.bottom + 12) why.push('bottom ' + Math.round(r.b) + ' > ' + SAFE.bottom);
        if (r.r > SAFE.right && r.b > SAFE.rightFromY) why.push('right ' + Math.round(r.r) + ' > ' + SAFE.right + ' (below y ' + SAFE.rightFromY + ')');
        if (!r.sub && r.b > SAFE.lane) why.push('under the subtitle lane (bottom ' + Math.round(r.b) + ' > ' + SAFE.lane + ')');
        if (r.l < 30 || r.r > 1050) why.push('too close to the side edge (' + Math.round(r.l) + '..' + Math.round(r.r) + ')');
        if (why.length) hits.push({ t, el: r.sub ? 'subtitle' : 'piece text', text: r.s.slice(0, 40), why: why.join(', ') });
      }
      const h = await pg.evaluate(`(() => { const SAFE = ${JSON.stringify(SAFE)}, out = [];
        const opac = (el) => { let o = 1; for (let e = el; e && e.nodeType === 1; e = e.parentElement) { const cs = getComputedStyle(e); if (cs.display === 'none' || cs.visibility === 'hidden') return 0; o *= Number(cs.opacity); } return o; };
        const label = (el) => el.id ? '#' + el.id : el.tagName.toLowerCase() + (typeof el.className === 'string' && el.className ? '.' + el.className.trim().split(/\\s+/).join('.') : '');
        const els = [...document.querySelectorAll('body *')].filter((el) => !['SCRIPT', 'STYLE', 'TITLE'].includes(el.tagName) && [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim()));
        for (const el of els) {
          if (opac(el) < 0.05) continue;
          const rg = document.createRange(); rg.selectNodeContents(el); const r = rg.getBoundingClientRect();
          if (r.width < 2 || r.height < 2 || r.bottom < 0 || r.top > 1920 || r.right < 0 || r.left > 1080) continue;
          const why = [];
          if (r.top < SAFE.top) why.push('top ' + Math.round(r.top) + ' < ' + SAFE.top);
          const lim = el.closest('.cap') ? SAFE.subBottom : SAFE.bottom; if (r.bottom > lim) why.push('bottom ' + Math.round(r.bottom) + ' > ' + lim);
          if (r.right > SAFE.right && r.bottom > SAFE.rightFromY) why.push('right ' + Math.round(r.right) + ' > ' + SAFE.right + ' (below y ' + SAFE.rightFromY + ')');
          if (!why.length) continue;
          const owner = el.closest('.cap, .lbl, [id]:not(.clip):not(section)') || el;
          out.push({ t: ${t}, el: label(owner), text: owner.textContent.trim().slice(0, 40), why: why.join(', ') });
        }
        return out; })()`);
      hits.push(...h);
    }
    const by = new Map();
    for (const h of hits) { const k = h.el + "|" + h.text; const g = by.get(k); if (!g) by.set(k, { ...h, from: h.t, to: h.t, n: 1 }); else { g.to = h.t; g.n++; } }
    // a piece that drops / slides in crosses the unsafe zone for a moment: only text that STAYS there (>= 4 samples, i.e. >= 1 s) counts; subtitles always count
    return { samples: times.length, groups: [...by.values()].filter((g) => g.el === "subtitle" || g.n >= 4), errors: pg.errors };
  } finally { await pg.close(); }
}

export async function run(argv) {
  const args = parseArgs(argv);
  const root = projectDir(args);
  if (!fs.existsSync(path.join(root, "index.html"))) throw new Error("no index.html");
  const { samples, groups, errors } = await check(root, { step: Number(args.step ?? 0.25), at: args.at ? String(args.at).split(",").map(Number) : null });
  if (errors.length) console.log(`  page errors: ${[...new Set(errors)].join(" | ")}`);
  if (args.json) console.log(JSON.stringify(groups, null, 1));
  else if (!groups.length) console.log(`✓ safe area: all text inside y ${SAFE.top}–${SAFE.bottom}, nothing right of x ${SAFE.right} below y ${SAFE.rightFromY} (${samples} samples)`);
  else { console.log(`✗ ${groups.length} text element(s) outside the safe area (${samples} samples):`);
    for (const g of groups) console.log(`  ${g.from.toFixed(1)}–${g.to.toFixed(1)} s  ${g.el}  "${g.text}"  ${g.why}`); }
  return groups.length ? 1 : 0;
}
// genhaha:46f49f85f614
