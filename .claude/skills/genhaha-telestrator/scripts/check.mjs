// telestrator check — HyperFrames lint/layout check + phone safe area + Telestrator rules. Fix every ✗ and ⚠ before rendering.
//   telestrator check [--project <dir>] [--step 0.1]
// Rules checked: no Math.random / Date.now · no CDN scripts or raster images · every key used in index.html (at / end / atW / say / cutAt) exists in
// captions.js · every atW("key", "word") word is in that line · one narrator (a `who` must be defined in video.json → speakers) · each shot ≥ 3 s (≤ 9 s)
// on screen · every <section data-shot> has captions and every shot a section · subtitle lines not too long for 2 rows above the scrubber · page errors
// · safe area sampled every 0.1 s (9:16: all text y 250–1520, subtitle above y 1460, nothing right of x 960 below y 900; 16:9: x 90–1830, y 60–1000) · dark flicker / blackout ≤ 0.6 s.
import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { parseArgs, projectDir, HF, loadTiming, loadCaptions, config, dims } from "./lib/common.mjs";
import { run as safe } from "./safe.mjs";
import { openComposition } from "./lib/browser.mjs";

export async function run(argv) {
  const args = parseArgs(argv);
  const root = projectDir(args);
  let warn = 0;
  const W = (m) => { warn++; console.log(`  ⚠ ${m}`); };
  if (!loadTiming(root)) W("no voice yet (timing.js empty) — run voice; timings below are placeholders");
  const html = fs.readFileSync(path.join(root, "index.html"), "utf8").replace(/<!--[\s\S]*?-->/g, "").replace(/^\s*\/\/.*$/gm, "");
  if (/Math\.random|Date\.now|new Date\(/.test(html)) W("index.html uses Math.random / Date.now — every frame must be a pure function of time");
  if (/<script[^>]+src="https?:|<link[^>]+href="https?:|@import\s+url\(\s*["']?https?:/i.test(html)) W("a script / stylesheet loads from the internet (CDN) — use the local gsap.min.js and fonts (the render must work offline)");
  if (/<img\b|<image\b|url\(\s*["']?https?:|\.(png|jpe?g|webp|gif|avif)["')]/i.test(html)) W("external or raster images found — this look is drawn by code (svg strings in T.scene)");
  try {
    const caps = loadCaptions(root) || [], cfg = config(root);
    const keys = new Set(caps.map((c) => c.key));
    // every key the scene code uses must exist (a missing key throws in the page and the clip goes blank)
    const used = [...html.matchAll(/\b(say|at|end|atW|cutAt)\(\s*"([^"]+)"/g)].map((m) => ({ fn: m[1], key: m[2] }));
    const miss = [...new Set(used.filter((u) => !keys.has(u.key)).map((u) => `${u.fn}("${u.key}")`))];
    if (miss.length) W(`key(s) used in index.html but not in captions.js: ${miss.join(", ")}`);
    // atW("key", "word"): the word must be in the line (brackets removed), or the mark lands at the line start instead of on the word
    const badW = [];
    for (const m of html.matchAll(/\batW\(\s*"([^"]+)"\s*,\s*"([^"]*)"/g)) {
      const c = caps.find((x) => x.key === m[1]);
      if (c && !c.text.replace(/[\[\]]/g, "").includes(m[2])) badW.push(`atW("${m[1]}", "${m[2]}")`);
    }
    if (badW.length) W(`atW word(s) not found in their line — the mark would land at the line start: ${[...new Set(badW)].join(", ")}`);
    // sfx "name@w:word" cues: same rule
    const badS = caps.flatMap((c) => [].concat(c.sfx || []).map(String).filter((x) => /@w:/.test(x)).map((x) => [c, x.split("@w:")[1].split("|")[0]]))
      .filter(([c, w]) => !c.text.replace(/[\[\]]/g, "").includes(w)).map(([c, w]) => `${c.key}: "${w}"`);
    if (badS.length) W(`sfx word(s) not found in their line: ${badS.join(", ")}`);
    // one analyst narrator: lines normally have no who; a who must be defined in video.json → speakers
    const spk = cfg.speakers || {};
    const undef = [...new Set(caps.filter((c) => c.who).map((c) => c.who))].filter((w) => !spk[w] && !Object.values(spk).some((s) => s.name === w));
    if (undef.length) W(`who "${undef.join('", "')}" not defined in video.json → speakers (a telestrator clip has one narrator: remove who, or define the speaker)`);
    // shots: one picture ≥ 3 s, ≤ 9 s — measured on screen: from this <section>'s start to the next one (the last runs to the end)
    const ids = [...new Set(caps.map((c) => c.shot))];
    const sec = [...html.matchAll(/<section\b[^>]*>/g)].map((m) => ({ shot: (m[0].match(/data-shot="([^"]+)"/) || [])[1], start: +((m[0].match(/data-start="([\d.]+)"/) || [])[1] ?? NaN) })).filter((s) => s.shot && isFinite(s.start)).sort((a, b) => a.start - b.start);
    const total = +((html.match(/id="root"[^>]*data-duration="([\d.]+)"/) || [])[1] ?? 0);
    const lens = sec.length === ids.length && total ? sec.map((s, i) => ({ id: s.shot, d: (sec[i + 1]?.start ?? total) - s.start }))
      : ids.map((id) => { const cs = caps.filter((c) => c.shot === id); return { id, d: cs[cs.length - 1].end - cs[0].start }; });
    const short = lens.filter((s) => s.d < 3), longS = lens.filter((s) => s.d > 9);
    if (short.length) W(`shot(s) shorter than 3 s: ${short.map((s) => `${s.id} ${s.d.toFixed(1)} s`).join(", ")} — merge with a neighbour or add a line`);
    if (longS.length) W(`shot(s) longer than 9 s: ${longS.map((s) => `${s.id} ${s.d.toFixed(1)} s`).join(", ")} — split, or move the camera inside it`);
    const secs = [...html.matchAll(/data-shot="([^"]+)"/g)].map((m) => m[1]);
    const noSec = ids.filter((id) => !secs.includes(id)), noCap = secs.filter((id) => !ids.includes(id));
    if (noSec.length) W(`shot(s) in captions.js without a <section data-shot>: ${noSec.join(", ")}`);
    if (noCap.length) W(`<section data-shot> without captions: ${noCap.join(", ")}`);
    // the subtitle sits between the scene and the scrubber: 2 rows of ~24 Thai chars (16:9: ~40 per row) (the safe-area pass measures the real rows)
    const max = dims(root).wide ? 80 : 50;
    const long = caps.filter((c) => [...c.text.replace(/[\[\]\s]/g, "")].length > max);
    if (long.length) W(`long subtitle line(s) (> ${max} characters, a 3rd row would cover the scrubber): ${long.map((c) => c.key).join(", ")} — split into two chunks`);
    // flicker calls: static hint (the page pass below measures the real blackout)
    for (const m of html.matchAll(/T\.flicker\(\s*([^,]+),\s*([^,\)]+)/g)) { const a = m[1].trim(), b = m[2].trim(), k = b.match(/^(.+?)\s*\+\s*([\d.]+)$/);
      if (k && k[1].trim() === a && +k[2] > 0.6) W(`T.flicker(${a}, ${b}) lasts ${k[2]} s — keep a flicker ≤ 0.6 s`); }
  } catch (e) { W(`script check skipped: ${e.message}`); }
  // page: kit errors (unknown key, bad pose) + console warnings (atW word not found …)
  try {
    const pg = await openComposition(root);
    try {
      const w = [...new Set(pg.warnings)];
      if (w.length) { W(`${w.length} page warning(s):`); for (const x of w.slice(0, 12)) console.log(`    ${x}`); }
      if (pg.errors.length) console.log(`  ✗ page errors: ${[...new Set(pg.errors)].join(" | ")}`);
    } finally { await pg.close(); }
  } catch (e) { W(`page check skipped: ${e.message}`); }
  const r = spawnSync("npx", [...HF, "check"], { cwd: root, stdio: "inherit" });
  const s = await safe(["--project", root, "--step", String(args.step ?? 0.1)]);
  if (!warn) console.log("✓ script + scene rules");
  if (r.status !== 0) { console.log("✗ hyperframes check failed (see above)"); return 1; }
  return s;
}
// genhaha:825b7c875374
