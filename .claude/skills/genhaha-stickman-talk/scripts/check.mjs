// stickman-talk check — HyperFrames lint/layout check + phone safe area + Stick2D rules. Fix every ✗ and ⚠ before rendering.
//   stickman-talk check [--project <dir>]
// Rules checked: no Math.random / Date.now · no CDN scripts or raster images · every key used in index.html (say / at / end / atW) exists in captions.js
// · dialogue: who on every line or none, each who defined in video.json → speakers, X.say(key) is said by the character named like the line's who
// · each shot ≥ 3 s (≤ 9 s) · subtitle lines not too long for the lane under the feet · page errors · safe area (all text y 250–1520).
import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { parseArgs, projectDir, HF, loadTiming, loadCaptions, config } from "./lib/common.mjs";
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
  if (/<script[^>]+src="https?:/i.test(html)) W("a <script> loads from the internet — use the local gsap.min.js (the render must work offline)");
  if (/<img\b|url\(https?:/i.test(html)) W("external or raster images found — this look is drawn by code (S.char / S.layer / svg strings)");
  const ink = /theme:\s*"ink"/.test(html);
  try {
    const caps = loadCaptions(root) || [], cfg = config(root);
    const keys = new Set(caps.map((c) => c.key));
    // every key the scene code uses must exist (a missing say() key throws in the page and the clip goes blank)
    const used = [...html.matchAll(/\b(say|at|end|atW|cutAt)\(\s*"([^"]+)"/g)].map((m) => ({ fn: m[1], key: m[2] }));
    const miss = [...new Set(used.filter((u) => !keys.has(u.key)).map((u) => `${u.fn}("${u.key}")`))];
    if (miss.length) W(`key(s) used in index.html but not in captions.js: ${miss.join(", ")}`);
    const said = new Set(used.filter((u) => u.fn === "say").map((u) => u.key));
    const mute = caps.filter((c) => !said.has(c.key) && c.who);
    if (mute.length) W(`dialogue line(s) nobody says (no X.say("key") — mouths stay shut): ${mute.map((c) => c.key).join(", ")}`);
    // dialogue: who / speakers
    const withWho = caps.filter((c) => c.who);
    if (withWho.length && withWho.length < caps.length) W(`who is set on ${withWho.length}/${caps.length} lines — a dialogue needs who on every line (${caps.filter((c) => !c.who).map((c) => c.key).join(", ")} have none)`);
    const spk = cfg.speakers || {};
    const undef = [...new Set(withWho.map((c) => c.who))].filter((w) => !spk[w] && !Object.values(spk).some((s) => s.name === w));
    if (undef.length) W(`who "${undef.join('", "')}" not defined in video.json → speakers (give each its own edge voice)`);
    const voices = Object.values(spk).map((s) => s.voice).filter(Boolean);
    if (new Set(voices).size < voices.length) W("two speakers share the same voice in video.json → speakers (use th-TH-NiwatNeural + th-TH-PremwadeeNeural)");
    // X.say("k") where X is named like a speaker id must match the line's who
    for (const m of html.matchAll(/\b([A-Za-z_]\w*)\.say\(\s*"([^"]+)"/g)) {
      const c = caps.find((x) => x.key === m[2]);
      if (c?.who && spk[m[1]] && m[1] !== c.who) W(`${m[1]}.say("${m[2]}") but that line is who: "${c.who}" — the wrong mouth moves`);
    }
    // shots: one picture ≥ 3 s, ≤ 9 s — measured on screen: from this <section>'s start to the next one (the last runs to the end)
    const ids = [...new Set(caps.map((c) => c.shot))];
    const sec = [...html.matchAll(/<section\b[^>]*>/g)].map((m) => ({ shot: (m[0].match(/data-shot="([^"]+)"/) || [])[1], start: +((m[0].match(/data-start="([\d.]+)"/) || [])[1] ?? NaN) })).filter((s) => s.shot && isFinite(s.start)).sort((a, b) => a.start - b.start);
    const total = +((html.match(/id="root"[^>]*data-duration="([\d.]+)"/) || [])[1] ?? 0);
    const lens = sec.length === ids.length && total ? sec.map((s, i) => ({ id: s.shot, d: (sec[i + 1]?.start ?? total) - s.start }))
      : ids.map((id) => { const cs = caps.filter((c) => c.shot === id); return { id, d: cs[cs.length - 1].end - cs[0].start }; });
    const short = lens.filter((s) => s.d < 3), longS = lens.filter((s) => s.d > 9);
    if (short.length) W(`shot(s) shorter than 3 s: ${short.map((s) => `${s.id} ${s.d.toFixed(1)} s`).join(", ")} — merge with a neighbour or add a line`);
    if (longS.length) W(`shot(s) longer than 9 s: ${longS.map((s) => `${s.id} ${s.d.toFixed(1)} s`).join(", ")} — split, or move the camera / cut to a new layer inside it`);
    const secs = [...html.matchAll(/data-shot="([^"]+)"/g)].map((m) => m[1]);
    const noSec = ids.filter((id) => !secs.includes(id)), noCap = secs.filter((id) => !ids.includes(id));
    if (noSec.length) W(`shot(s) in captions.js without a <section data-shot>: ${noSec.join(", ")}`);
    if (noCap.length) W(`<section data-shot> without captions: ${noCap.join(", ")}`);
    // the subtitle sits under the feet: ~22 Thai chars per row; talk fits 3 rows above y 1520, ink only 2
    const max = ink ? 44 : 62;
    const long = caps.filter((c) => [...c.text.replace(/[\[\]\s]/g, "")].length > max);
    if (long.length) W(`long subtitle line(s) (> ${max} characters, ${ink ? "3 rows run past y 1520 in the ink look" : "may need 4 rows"}): ${long.map((c) => c.key).join(", ")} — split into two chunks`);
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
  const s = await safe(["--project", root]);
  if (!warn) console.log("✓ script + scene rules");
  if (r.status !== 0) { console.log("✗ hyperframes check failed (see above)"); return 1; }
  return s;
}
// genhaha:a4065275ab64
