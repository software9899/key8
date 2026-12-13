// line-graph check — SCENE validation (named errors) + script rules + HyperFrames lint/layout check + safe area for the project's aspect (16:9 or 9:16). Fix every error before rendering.
//   line-graph check [--project <dir>]
// Checks: every part / ink letter / person kind / pose / ease / caption key / spoken word / time string named in the SCENE exists (the page reports the valid choices) · no Math.random / Date.now
// · video.json size = the composition size · subtitle lines not too long · shots 2.5-7.5 s · text and subtitles inside the safe area (9:16: y 250–1520, nothing right of x 960 below y 900 · 16:9: x 90–1830, y 60–1000) · HyperFrames check.
import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { parseArgs, projectDir, HF, loadTiming, loadCaptions, config, modeOf, dims } from "./lib/common.mjs";
import { run as safe } from "./safe.mjs";
import { openComposition } from "./lib/browser.mjs";
import { lint } from "./sync.mjs";

export async function run(argv) {
  const args = parseArgs(argv);
  const root = projectDir(args);
  let bad = 0;
  const cfg0 = config(root), mode = modeOf(cfg0), D = dims(root);
  console.log(`  aspect ${D.aspect} (${D.w}x${D.h})`);
  if (cfg0.width && cfg0.height && (cfg0.width !== D.w || cfg0.height !== D.h)) { bad++; console.log(`  ✗ video.json says ${cfg0.width}x${cfg0.height} but index.html #root is ${D.w}x${D.h} — run: line-graph aspect ${D.aspect}`); }
  if (D.w * D.h !== 1920 * 1080) { bad++; console.log(`  ✗ ${D.w}x${D.h} is not a supported size — use 1920x1080 (16:9) or 1080x1920 (9:16)`); }
  if (!String(config(root).publish?.ai_disclosure || "").trim()) { bad++; console.log("  ✗ video.json → publish.ai_disclosure is empty — the clip must carry a disclosure line (e.g. เสียงพากย์สร้างด้วย AI · กราฟเคลื่อนไหวสร้างด้วยโค้ด)"); }
  if (mode === "narrated" && !loadTiming(root)) console.log("  ⚠ narrated clip but no voice yet (timing.js empty) — run line-graph voice");
  const html = fs.readFileSync(path.join(root, "index.html"), "utf8").replace(/^\s*\/\/.*$/gm, "").replace(/<!--[\s\S]*?-->/g, "");
  if (/Math\.random|Date\.now|new Date\(|requestAnimationFrame|performance\.now/.test(html)) { bad++; console.log("  ✗ index.html uses Math.random / Date.now / requestAnimationFrame — every frame must be a pure function of time (the kit is seeded: write data, not randomness)"); }
  if (/https?:\/\/(?!hyperframes\.heygen\.com)/.test(html.replace(/xmlns="[^"]*"/g, ""))) console.log("  ⚠ index.html loads something from the internet — keep GSAP / fonts local so the render works offline");
  if (/<img\b|url\(https?:/i.test(html)) console.log("  ⚠ images found — the diagram is drawn from SVG by the engine; images are not part of this look");
  if (/font-family:\s*['"]?(?!Kanit)[A-Za-z]/i.test(html.replace(/@font-face[^}]*}/g, ""))) console.log("  ⚠ index.html sets its own font-family — the line-graph uses the bundled Kanit (look.css); other fonts will not be there offline");
  if (/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/u.test(html)) { bad++; console.log("  ✗ emoji / pictograph characters found in index.html — not allowed in this look"); }
  if (/backdrop-filter/.test(html)) console.log("  ⚠ backdrop-filter (glass card) in index.html — not allowed in this look");
  try {
    const caps = loadCaptions(root) || [];
    const keys = new Set(); for (const c of caps) { if (keys.has(c.key)) { bad++; console.log(`  ✗ duplicate caption key "${c.key}" in captions.js`); } keys.add(c.key); }
    const glyphs = (t) => [...t.replace(/[\[\]\s]/g, "")].filter((ch) => !/[ัิ-ฺ็-๎]/.test(ch)).length;   // base glyphs only (tone / vowel marks take no width)
    const lim = D.portrait ? 42 : 56, long = caps.filter((c) => glyphs(String(c.sub || c.text).replace(/\n/g, '')) > lim*2);
    if (long.length) console.log(`  ⚠ long subtitle line(s) (> ${lim * 2} glyphs over two lines: the caption would need a third line): ${long.map((c) => c.key).join(", ")} — shorten the sub text`);
    const lens = [...new Set(caps.map((c) => c.shot))].map((id) => { const cs = caps.filter((c) => c.shot === id); return { id, d: cs[cs.length - 1].end - cs[0].start }; });
    const short = lens.filter((s) => s.d < 2.4), longS = lens.filter((s) => s.d > 7.5);
    if (short.length) console.log(`  ⚠ shot(s) shorter than 2.5 s: ${short.map((s) => `${s.id} ${s.d.toFixed(1)}`).join(", ")} — merge with a neighbour`);
    if (longS.length) console.log(`  ⚠ shot(s) longer than 7.5 s on one picture: ${longS.map((s) => `${s.id} ${s.d.toFixed(1)}`).join(", ")} — split or add a camera move`);
  } catch (e) { console.log(`  ⚠ script check skipped: ${e.message}`); }
  // scene.js lint (named errors with a fix) against captions.js (+ timing.js): the same rules the page uses
  { const L = lint(root);
    for (const e of L.errors) { bad++; console.log(`  ✗ SCENE ${e.path}: ${e.msg}\n      fix: ${e.fix}`); }
    for (const w of L.warnings) console.log(`  ⚠ SCENE ${w.path}: ${w.msg}\n      fix: ${w.fix}`);
    if (!L.errors.length) {
      console.log(`  ✓ scene.js valid${L.warnings.length ? ` (${L.warnings.length} warning(s))` : ""} · theme ${L.S.theme} · kind ${L.S.kind} · intro ${L.S.intro.mode} · payoff ${L.S.payoff.mode}`);
      if (!String(L.S.source || "").trim()) { bad++; console.log("  ✗ scene.js has no `source`: every series needs a visible source line (ที่มา: …). Real data only, never invented numbers."); }
    } }
  // the same page in Chrome: runtime errors and console warnings
  try {
    const pg = await openComposition(root);
    try {
      const V = await pg.evaluate("window.__LG_VALIDATION || null");
      if (V && V.errors.length && !bad) { for (const m of V.errors) { bad++; console.log(`  ✗ page: ${m}`); } }
      const w = [...new Set(pg.warnings)].filter((x) => !/useLegacyLights|\[lg\]/.test(x));
      if (w.length) { console.log(`  ⚠ ${w.length} warning(s) from the page:`); for (const x of w.slice(0, 10)) console.log(`    ${x}`); }
      const errs = [...new Set(pg.errors)];
      if (errs.length) { bad++; console.log(`  ✗ page errors: ${errs.join(" | ")}`); }
    } finally { await pg.close(); }
  } catch (e) {
    bad++; console.log(`  ✗ the scene could not be opened: ${e.message}`);
  }
  const hfr = spawnSync("npx", [...HF, "check"], { cwd: root, encoding: "utf8", maxBuffer: 1 << 26 });
  const hfOut = (hfr.stdout || "") + (hfr.stderr || ""), r = { status: hfr.status };
  { const L = hfOut.split("\n"), keep = L.filter((l) => /^\s*✗|error\(s\)|Check failed|Check passed|audio_src_not_found|Report:/.test(l) && !/^\s*0 error\(s\)/.test(l) && !/need 3:1/.test(l));   // contrast notes on flat line-graph colours are advisory, they do not fail the check
    const warn = (hfOut.match(/^\s*⚠\s+\S+/gm) || []).length;
    console.log(`  HyperFrames check: ${hfr.status === 0 ? "passed" : "FAILED"}${warn ? ` (${warn} warning(s) hidden: caption cross-fade overlap, nested stage/captions are normal for this look; add --verbose to see them)` : ""}`);
    if (args.verbose) console.log(hfOut); else for (const l of keep) console.log(`    ${l.trim()}`); }
  const s = bad ? 1 : await safe(["--project", root]);
  if (r.status !== 0) { console.log("✗ hyperframes check failed (see above)"); return 1; }
  if (bad) { console.log(`✗ ${bad} problem(s) to fix (safe-area check skipped until the scene opens)`); return 1; }
  return s;
}
// genhaha:8a12695c43f7
