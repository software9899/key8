// kinetic safe — safe-area check, per aspect (the aspect comes from video.json):
//   9:16  (1080×1920, Reels / TikTok / Shorts UI covers parts of the frame):  y < 250 · y > 1520 · x > 960 below y 900 → no text
//   16:9  (1920×1080, YouTube / TV overscan):  x < 90 · x > 1830 · y < 60 · y > 1000 → no text (the spoken line sits near y ≈ 860)
// Big words are measured by their line box plus a tone-mark allowance (not Kanit's tall content area). Plays the composition in headless Chrome, samples every --step seconds and measures each visible text element. Words that are still sliding / scaling in
// (animation in flight) are skipped; they are measured once they have landed.
//   kinetic safe [--project <dir>] [--step 0.5] [--at 1,4.5] [--json]      exit 1 when something is outside
import fs from "node:fs";
import path from "node:path";
import { parseArgs, projectDir, sizeOf } from "./lib/common.mjs";
import { openComposition } from "./lib/browser.mjs";

export const SAFE_TALL = { left: 0, top: 250, bottom: 1520, right: 960, rightFromY: 900, subBottom: 1520 };
export const SAFE_WIDE = { left: 90, top: 60, bottom: 1000, right: 1830, rightFromY: 0, subBottom: 1000 };
export const safeFor = (root) => (sizeOf(root).wide ? SAFE_WIDE : SAFE_TALL);
export const SAFE = SAFE_TALL;

export async function check(root, { step = 0.5, at = null } = {}) {
  const pg = await openComposition(root), SAFEA = safeFor(root), { width: SW, height: SH } = pg.size;
  try {
    const times = at || Array.from({ length: Math.floor(pg.duration / step) }, (_, i) => +(i * step + step / 2).toFixed(2));
    const hits = [];
    for (const t of times) {
      await pg.seek(t);
      const h = await pg.evaluate(`(() => { const SAFE = ${JSON.stringify(SAFEA)}, SW = ${SW}, SH = ${SH}, out = [];
        const opac = (el) => { let o = 1; for (let e = el; e && e.nodeType === 1; e = e.parentElement) { const cs = getComputedStyle(e); if (cs.display === 'none' || cs.visibility === 'hidden') return 0; o *= Number(cs.opacity); } return o; };
        const label = (el) => el.id ? '#' + el.id : el.tagName.toLowerCase() + (typeof el.className === 'string' && el.className ? '.' + el.className.trim().split(/\\s+/).join('.') : '');
        const els = [...document.querySelectorAll('body *')].filter((el) => !['SCRIPT', 'STYLE', 'TITLE'].includes(el.tagName) && [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim()));
        for (const el of els) {
          const o = opac(el); if (o < 0.05) continue;
          const own = Number(getComputedStyle(el).opacity); if (own < 0.98 && el.closest('.kcard')) continue;           // fading in / out
          const m = new DOMMatrixReadOnly(getComputedStyle(el).transform === 'none' ? undefined : getComputedStyle(el).transform);
          const moving = Math.abs(m.a - 1) > 0.012 || Math.abs(m.d - 1) > 0.012 || Math.abs(m.b) > 0.02 || Math.abs(m.c) > 0.02 || (el.classList.contains('kw') && (Math.abs(m.e) > 3 || Math.abs(m.f) > 3));
          if (moving) continue;                                                                                          // slam / slide / pop still in flight
          let r; if (el.classList.contains('kw')) { const b = el.getBoundingClientRect(), fs = parseFloat(getComputedStyle(el).fontSize); r = { top: b.top - 0.1 * fs, bottom: b.bottom, left: b.left, right: b.right, width: b.width, height: b.height }; }   // line box + tone-mark allowance (Kanit's content area is much taller than its ink)
          else { const rg = document.createRange(); rg.selectNodeContents(el); r = rg.getBoundingClientRect(); }
          if (r.width < 2 || r.height < 2 || r.bottom < 0 || r.top > SH || r.right < 0 || r.left > SW) continue;
          const why = [];
          if (r.top < SAFE.top) why.push('top ' + Math.round(r.top) + ' < ' + SAFE.top);
          if (r.left < SAFE.left) why.push('left ' + Math.round(r.left) + ' < ' + SAFE.left);
          const lim = el.closest('.ksub') ? SAFE.subBottom : SAFE.bottom; if (r.bottom > lim) why.push('bottom ' + Math.round(r.bottom) + ' > ' + lim);
          if (r.right > SAFE.right && r.bottom > SAFE.rightFromY) why.push('right ' + Math.round(r.right) + ' > ' + SAFE.right + (SAFE.rightFromY ? ' (below y ' + SAFE.rightFromY + ')' : ''));
          if (!why.length) continue;
          const owner = el.closest('.ksub, .kitem, .ksum, [id]:not(.clip):not(section)') || el;
          out.push({ t: ${t}, el: label(owner), text: owner.textContent.trim().slice(0, 40), why: why.join(', ') });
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
  const { samples, groups, errors } = await check(root, { step: Number(args.step ?? 0.5), at: args.at ? String(args.at).split(",").map(Number) : null });
  if (errors.length) console.log(`  page errors: ${[...new Set(errors)].join(" | ")}`);
  const S = safeFor(root), sz = sizeOf(root);
  if (args.json) console.log(JSON.stringify(groups, null, 1));
  else if (!groups.length) console.log(sz.wide ? `✓ safe area (16:9): all text inside x ${S.left}–${S.right}, y ${S.top}–${S.bottom} (${samples} samples)`
    : `✓ safe area (9:16): all text inside y ${S.top}–${S.bottom}, nothing right of x ${S.right} below y ${S.rightFromY} (${samples} samples)`);
  else { console.log(`✗ ${groups.length} text element(s) outside the ${sz.aspect} safe area (${samples} samples):`);
    for (const g of groups) console.log(`  ${g.from.toFixed(1)}–${g.to.toFixed(1)} s  ${g.el}  "${g.text}"  ${g.why}`); }
  return groups.length ? 1 : 0;
}
// genhaha:59e457919da0
