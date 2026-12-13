// telestrator safe — safe-area check for the project's aspect. 9:16 (Reels / TikTok / Shorts UI covers parts of a 1080×1920 frame):
//   top    y < 250              status bar + app header         → no text
//   bottom y > 1520             caption, username, nav bar       → no text; the subtitle (from y 1228) must also end above the scrubber (y 1460)
//   right  x > 960 and y > 900  like / comment / share buttons   → no text
// 16:9 (1920×1080, YouTube / TV): no phone UI — text inside x 90–1830 and y 60–1000; the subtitle (from y 852) ends by y 1010, above the scrubber (y 1036).
// Plays the composition in headless Chrome, samples every --step seconds (default 0.1: a pin or stamp may poke out for a few frames only),
// measures each visible text element, and also records how dark the flicker overlay (#dark) is → blackouts longer than 0.6 s are reported.
//   telestrator safe [--project <dir>] [--step 0.1] [--at 1,4.5] [--json]      exit 1 when something is outside
import fs from "node:fs";
import path from "node:path";
import { parseArgs, projectDir, dims } from "./lib/common.mjs";
import { openComposition } from "./lib/browser.mjs";

export const SAFE_TALL = { top: 250, bottom: 1520, right: 960, rightFromY: 900, subBottom: 1460, left: null };
export const SAFE_WIDE = { top: 60, bottom: 1000, right: 1830, rightFromY: 0, subBottom: 1010, left: 90 };
export const SAFE = SAFE_TALL;
export const safeFor = (root) => (dims(root).wide ? SAFE_WIDE : SAFE_TALL);   // Telestrator: the subtitle (.cap) starts at y 1228 and must end above the scrubber (y 1466)
export const DARK = { level: 0.5, merge: 0.25, max: 0.6 };   // a blackout = #dark opacity ≥ level; steps closer than `merge` s count as one; warn when longer than `max` s

// dark samples [{ t, v }] → blackout spans [{ from, to, d }] (merged), measured at the sampling step
export function darkSpans(samples, step) {
  const spans = [];
  for (const s of samples) {
    if (s.v < DARK.level) continue;
    const last = spans[spans.length - 1];
    if (last && s.t - last.to <= DARK.merge + 1e-6) last.to = s.t; else spans.push({ from: s.t, to: s.t });
  }
  return spans.map((x) => ({ ...x, d: +(x.to - x.from + step).toFixed(2) }));
}

export async function check(root, { step = 0.1, at = null } = {}) {
  const pg = await openComposition(root), SAFE = safeFor(root), { w: FW, h: FH } = pg.size;
  try {
    const times = at || Array.from({ length: Math.floor(pg.duration / step) }, (_, i) => +(i * step + step / 2).toFixed(2));
    const hits = [], dark = [];
    for (const t of times) {
      await pg.seek(t);
      const dv = await pg.evaluate(`(() => { const d = document.querySelector('#dark'); return d ? Number(getComputedStyle(d).opacity) : 0; })()`);
      dark.push({ t, v: Number(dv) || 0 });
      const h = await pg.evaluate(`(() => { const SAFE = ${JSON.stringify(SAFE)}, out = [];
        const opac = (el) => { let o = 1; for (let e = el; e && e.nodeType === 1; e = e.parentElement) { const cs = getComputedStyle(e); if (cs.display === 'none' || cs.visibility === 'hidden') return 0; o *= Number(cs.opacity); } return o; };
        const label = (el) => el.id ? '#' + el.id : el.tagName.toLowerCase() + (typeof el.className === 'string' && el.className ? '.' + el.className.trim().split(/\\s+/).join('.') : '');
        const els = [...document.querySelectorAll('body *')].filter((el) => !['SCRIPT', 'STYLE', 'TITLE'].includes(el.tagName) && [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim()));
        for (const el of els) {
          if (opac(el) < 0.05) continue;
          const rg = document.createRange(); rg.selectNodeContents(el); const r = rg.getBoundingClientRect();
          if (r.width < 2 || r.height < 2 || r.bottom < 0 || r.top > ${FH} || r.right < 0 || r.left > ${FW}) continue;
          const why = [];
          if (r.top < SAFE.top) why.push('top ' + Math.round(r.top) + ' < ' + SAFE.top);
          const lim = el.closest('.cap') ? SAFE.subBottom : SAFE.bottom; if (r.bottom > lim) why.push('bottom ' + Math.round(r.bottom) + ' > ' + lim);
          if (SAFE.left != null && r.left < SAFE.left) why.push('left ' + Math.round(r.left) + ' < ' + SAFE.left);
          if (r.right > SAFE.right && r.bottom > SAFE.rightFromY) why.push('right ' + Math.round(r.right) + ' > ' + SAFE.right + ' (below y ' + SAFE.rightFromY + ')');
          if (!why.length) continue;
          const owner = el.closest('.cap, .lbl, [id]:not(.clip):not(section)') || el;
          out.push({ t: ${t}, el: label(owner), text: owner.textContent.trim().slice(0, 40), why: why.join(', ') });
        }
        return out; })()`);
      hits.push(...h);
    }
    const by = new Map();
    for (const h of hits) { const k = h.el + "|" + h.text; const g = by.get(k); if (!g) by.set(k, { ...h, from: h.t, to: h.t }); else g.to = h.t; }
    const blackouts = at ? [] : darkSpans(dark, step).filter((x) => x.d > DARK.max);
    return { samples: times.length, groups: [...by.values()], errors: pg.errors, blackouts };
  } finally { await pg.close(); }
}

export async function run(argv) {
  const args = parseArgs(argv);
  const root = projectDir(args);
  if (!fs.existsSync(path.join(root, "index.html"))) throw new Error("no index.html");
  const SAFE = safeFor(root), WIDE = dims(root).wide;
  const { samples, groups, errors, blackouts } = await check(root, { step: Number(args.step ?? 0.1), at: args.at ? String(args.at).split(",").map(Number) : null });
  for (const b of blackouts) console.log(`  ⚠ dark flicker / blackout ${b.from.toFixed(2)}–${b.to.toFixed(2)} s lasts ~${b.d} s (> ${DARK.max} s) — keep T.flicker(t0, t1) to t1 − t0 ≤ 0.6 s; a long black screen looks like a broken video`);
  if (errors.length) console.log(`  page errors: ${[...new Set(errors)].join(" | ")}`);
  if (args.json) console.log(JSON.stringify(groups, null, 1));
  else if (!groups.length) console.log(WIDE ? `✓ safe area (16:9): all text inside x ${SAFE.left}–${SAFE.right}, y ${SAFE.top}–${SAFE.bottom} (${samples} samples)` : `✓ safe area: all text inside y ${SAFE.top}–${SAFE.bottom}, nothing right of x ${SAFE.right} below y ${SAFE.rightFromY} (${samples} samples)`);
  else { console.log(`✗ ${groups.length} text element(s) outside the safe area (${samples} samples):`);
    for (const g of groups) console.log(`  ${g.from.toFixed(1)}–${g.to.toFixed(1)} s  ${g.el}  "${g.text}"  ${g.why}`); }
  return groups.length ? 1 : 0;
}
// genhaha:825b7c875374
