// rubberhose check — HyperFrames lint/layout check + phone safe area + rubber-hose rules. Fix every ✗ and ⚠ before rendering.
//   rubberhose check [--project <dir>] [--step 0.1]
// Rules checked: no Math.random / Date.now · no CDN scripts, no raster images (<img>, url(http…), <image href>, .png/.jpg/.webp) · no emoji
// · every key used in index.html (say / at / end / atW, also ["k1","k2"].map(at)) exists in captions.js
// · who/speakers (only if a line has `who`) · each shot ≥ 3 s (≤ 9 s) on screen · subtitle line length (2 rows under the scene)
// · page errors + kit warnings (limb / camera / bug.fly tweens written out of time order, a tiny bug, atW word not found)
// · `#grain` must not be used (look.css-style grain collides; the kit's grain is #hgrain)
// · safe area: all text in y 250–1520 and left of x 960 below y 900, sampled every 0.1 s (the subtitle pop-in included).
import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { parseArgs, projectDir, HF, loadTiming, loadCaptions, config } from "./lib/common.mjs";
import { check as safeCheck, SAFE } from "./safe.mjs";
import { openComposition } from "./lib/browser.mjs";

export const MAX_SUB = 40;   // Thai characters per subtitle line: 2 rows of 66 px from y 1320 end ≈ y 1490

export async function run(argv) {
  const args = parseArgs(argv);
  const root = projectDir(args);
  let warn = 0;
  const W = (m) => { warn++; console.log(`  ⚠ ${m}`); };
  if (!loadTiming(root)) W("no voice yet (timing.js empty) — run voice; timings below are placeholders");
  const raw = fs.readFileSync(path.join(root, "index.html"), "utf8");
  const html = raw.replace(/<!--[\s\S]*?-->/g, "").replace(/^\s*\/\/.*$/gm, "");
  if (/Math\.random|Date\.now|new Date\(/.test(html)) W("index.html uses Math.random / Date.now — every frame must be a pure function of time");
  if (/<(script|link)[^>]+(src|href)="(https?:)?\/\//i.test(html)) W("a <script> or stylesheet loads from the internet — use the local gsap.min.js / look.css (the render must work offline)");
  if (/<img\b|<image\b|url\(\s*["']?https?:|\.(png|jpe?g|webp|gif)["')]/i.test(html)) W("raster or external images found — this look is drawn by code (S.char / S.bug / svg strings), no pictures");
  if (/#grain\b|id="grain"/.test(html)) W("`#grain` is used — the kit's film grain is #hgrain; a #grain element would add a second grain layer");
  const emo = /\p{Extended_Pictographic}/u;
  try {
    const caps = loadCaptions(root) || [], cfg = config(root);
    if (emo.test(html) || caps.some((c) => emo.test(c.text))) W("emoji found in index.html or captions.js — this look uses none");
    const keys = new Set(caps.map((c) => c.key));
    // every key the scene code uses must exist (a missing key throws in the page and the clip goes blank)
    const used = [...html.matchAll(/\b(say|at|end|atW|cutAt)\(\s*["'`]([^"'`]+)["'`]/g)].map((m) => ({ fn: m[1], key: m[2] }));
    for (const m of html.matchAll(/\[\s*((?:["'][^"']+["']\s*,?\s*)+)\]\s*\.map\(\s*(at|end)\s*\)/g))
      for (const k of m[1].matchAll(/["']([^"']+)["']/g)) used.push({ fn: m[2], key: k[1] });
    const miss = [...new Set(used.filter((u) => !keys.has(u.key)).map((u) => `${u.fn}("${u.key}")`))];
    if (miss.length) W(`key(s) used in index.html but not in captions.js: ${miss.join(", ")}`);
    const unused = caps.filter((c) => !used.some((u) => u.key === c.key));
    if (unused.length) console.log(`  · line(s) no scene code points at (fine for narration, but nothing happens on them): ${unused.map((c) => c.key).join(", ")}`);
    // dialogue (optional): who / speakers
    const withWho = caps.filter((c) => c.who);
    if (withWho.length) {
      if (withWho.length < caps.length) W(`who is set on ${withWho.length}/${caps.length} lines — a dialogue needs who on every line (${caps.filter((c) => !c.who).map((c) => c.key).join(", ")} have none)`);
      const spk = cfg.speakers || {};
      const undef = [...new Set(withWho.map((c) => c.who))].filter((w) => !spk[w] && !Object.values(spk).some((s) => s.name === w));
      if (undef.length) W(`who "${undef.join('", "')}" not defined in video.json → speakers`);
      for (const m of html.matchAll(/\b([A-Za-z_]\w*)\.say\(\s*"([^"]+)"/g)) {
        const c = caps.find((x) => x.key === m[2]);
        if (c?.who && spk[m[1]] && m[1] !== c.who) W(`${m[1]}.say("${m[2]}") but that line is who: "${c.who}" — the wrong mouth moves`);
      }
    }
    // shots: one picture ≥ 3 s, ≤ 9 s — measured on screen: from this <section>'s start to the next one (the last runs to the end)
    const ids = [...new Set(caps.map((c) => c.shot))];
    const sec = [...html.matchAll(/<section\b[^>]*>/g)].map((m) => ({ shot: (m[0].match(/data-shot="([^"]+)"/) || [])[1], start: +((m[0].match(/data-start="([\d.]+)"/) || [])[1] ?? NaN) })).filter((s) => s.shot && isFinite(s.start)).sort((a, b) => a.start - b.start);
    const total = +((html.match(/id="root"[^>]*data-duration="([\d.]+)"/) || [])[1] ?? 0);
    const lens = sec.length === ids.length && total ? sec.map((s, i) => ({ id: s.shot, d: (sec[i + 1]?.start ?? total) - s.start }))
      : ids.map((id) => { const cs = caps.filter((c) => c.shot === id); return { id, d: cs[cs.length - 1].end - cs[0].start }; });
    const short = lens.filter((s) => s.d < 3), longS = lens.filter((s) => s.d > 9);
    if (short.length) W(`shot(s) shorter than 3 s: ${short.map((s) => `${s.id} ${s.d.toFixed(1)} s`).join(", ")} — merge with a neighbour, add a line or a pause`);
    if (longS.length) W(`shot(s) longer than 9 s: ${longS.map((s) => `${s.id} ${s.d.toFixed(1)} s`).join(", ")} — split, or move the camera inside it`);
    const secs = [...html.matchAll(/data-shot="([^"]+)"/g)].map((m) => m[1]);
    const noSec = ids.filter((id) => !secs.includes(id)), noCap = secs.filter((id) => !ids.includes(id));
    if (noSec.length) W(`shot(s) in captions.js without a <section data-shot>: ${noSec.join(", ")}`);
    if (noCap.length) W(`<section data-shot> without captions: ${noCap.join(", ")}`);
    const long = caps.filter((c) => [...c.text.replace(/[\[\]\s]/g, "")].length > MAX_SUB);
    if (long.length) W(`long subtitle line(s) (> ${MAX_SUB} characters: a 3rd row would run past y 1520): ${long.map((c) => c.key).join(", ")} — split into two chunks`);
    if (total > 32) console.log(`  · the clip is ${total.toFixed(1)} s — this look plays best at ≤ 30 s (shorter clip, smaller file); trim a line if you can`);
  } catch (e) { W(`script check skipped: ${e.message}`); }
  // page: kit errors (unknown key, bad pose) + console warnings (out-of-order tweens, atW word not found …)
  try {
    const pg = await openComposition(root);
    try {
      const w = [...new Set(pg.warnings)];
      if (w.length) { W(`${w.length} page warning(s):`); for (const x of w.slice(0, 12)) console.log(`    ${x}`); }
      if (pg.errors.length) { warn++; console.log(`  ✗ page errors: ${[...new Set(pg.errors)].join(" | ")}`); }
    } finally { await pg.close(); }
  } catch (e) { W(`page check skipped: ${e.message}`); }
  const r = spawnSync("npx", [...HF, "check"], { cwd: root, stdio: "inherit" });
  // safe area every 0.1 s (subtitle pop-ins and icons are short)
  const step = Number(args.step ?? 0.1);
  let samples = 0, groups = [];
  try { ({ samples, groups } = await safeCheck(root, { step })); }
  catch (e) { console.log(`✗ safe area not measured: ${e.message.split("\n")[0]} — fix the page error above first`); return 1; }
  if (!groups.length) console.log(`✓ safe area: all text inside y ${SAFE.top}–${SAFE.bottom}, nothing right of x ${SAFE.right} below y ${SAFE.rightFromY} (${samples} samples, every ${step} s)`);
  else { console.log(`✗ ${groups.length} text element(s) outside the safe area (${samples} samples, every ${step} s):`);
    for (const g of groups) console.log(`  ${g.from.toFixed(1)}–${g.to.toFixed(1)} s  ${g.el}  "${g.text}"  ${g.why}`); }
  if (!warn) console.log("✓ script + scene rules");
  if (r.status !== 0) { console.log("✗ hyperframes check failed (see above)"); return 1; }
  return groups.length ? 1 : 0;
}
// genhaha:71f0edee535c
