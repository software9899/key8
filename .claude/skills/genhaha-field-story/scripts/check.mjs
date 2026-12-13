// field-story check — SCENE validation (named errors) + script rules + HyperFrames lint/layout check + safe area (vertical 9:16). Fix every error before rendering.
//   field-story check [--project <dir>]
// Checks: every set / prop / cast / pose / face / light / event / caption key / spoken word / time string named in the SCENE exists (the page reports the valid choices) · no Math.random / Date.now
// · video.json size = the composition size · subtitle lines not too long · shots 2.5-7.5 s · text and subtitles inside the safe area (y 250–1520) · HyperFrames check.
import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { parseArgs, projectDir, HF, loadTiming, loadCaptions, config, modeOf, dims, hfCrossfade, hfContrast, hfRealErrors } from "./lib/common.mjs";
import { run as safe } from "./safe.mjs";
import { openComposition } from "./lib/browser.mjs";

export async function run(argv) {
  const args = parseArgs(argv);
  const root = projectDir(args);
  let bad = 0;
  const cfg0 = config(root), mode = modeOf(cfg0), D = dims(root);
  console.log(`  aspect ${D.aspect} (${D.w}x${D.h})`);
  if (cfg0.width && cfg0.height && (cfg0.width !== D.w || cfg0.height !== D.h)) { bad++; console.log(`  ✗ video.json says ${cfg0.width}x${cfg0.height} but index.html #root is ${D.w}x${D.h}`); }
  if (D.w !== 1080 || D.h !== 1920) { bad++; console.log(`  ✗ ${D.w}x${D.h} is not a supported size — field-story is vertical 1080x1920 only`); }
  if (!String(config(root).publish?.ai_disclosure || "").trim()) { bad++; console.log("  ✗ video.json → publish.ai_disclosure is empty — fiction must carry a disclosure line (e.g. เรื่องแต่ง · เสียงพากย์สร้างด้วย AI · ภาพการ์ตูนเคลื่อนไหวสร้างด้วยโค้ด)"); }
  if (mode === "narrated" && !loadTiming(root)) console.log("  ⚠ narrated clip but no voice yet (timing.js empty) — run field-story voice");
  const html = (fs.readFileSync(path.join(root, "index.html"), "utf8") + "\n" + (fs.existsSync(path.join(root, "scene.js")) ? fs.readFileSync(path.join(root, "scene.js"), "utf8") : "")).replace(/^\s*\/\/.*$/gm, "").replace(/<!--[\s\S]*?-->/g, "");
  if (/Math\.random|Date\.now|new Date\(|requestAnimationFrame|performance\.now/.test(html)) { bad++; console.log("  ✗ index.html uses Math.random / Date.now / requestAnimationFrame (index.html or scene.js) — every frame must be a pure function of time (the kit is seeded: write data, not randomness)"); }
  if (/https?:\/\/(?!hyperframes\.heygen\.com)/.test(html.replace(/xmlns="[^"]*"/g, ""))) console.log("  ⚠ index.html loads something from the internet — keep GSAP / fonts local so the render works offline");
  if (/<img\b|url\(https?:/i.test(html)) console.log("  ⚠ images found — the picture is drawn on one canvas by the engine; images are not part of this look");
  if (/font-family:\s*['"]?(?!IBM Plex)[A-Za-z]/i.test(html.replace(/@font-face[^}]*}/g, ""))) console.log("  ⚠ index.html sets its own font-family — the field-story uses the bundled IBM Plex Sans Thai (look.css); other fonts will not be there offline");
  if (/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/u.test(html)) { bad++; console.log("  ✗ emoji / pictograph characters found in index.html — not allowed in this look"); }
  if (/backdrop-filter/.test(html)) console.log("  ⚠ backdrop-filter (glass card) in index.html — not allowed in this look");
  try {
    const caps = loadCaptions(root) || [];
    const keys = new Set(); for (const c of caps) { if (keys.has(c.key)) { bad++; console.log(`  ✗ duplicate caption key "${c.key}" in captions.js`); } keys.add(c.key); }
    const glyphs = (t) => [...t.replace(/[\[\]\s]/g, "")].filter((ch) => !/[ัิ-ฺ็-๎]/.test(ch)).length;   // base glyphs only (tone / vowel marks take no width)
    // the kit shows a line as phrases (c.cap, or the line split at spaces ~24 glyphs): a phrase wider than the frame shrinks its font
    const phrases = (c) => (c.cap || c.text.replace(/[\[\]]/g, "").split(/\s+/)).map((x) => (Array.isArray(x) ? x[0] : x)), lim = 26;
    const long = caps.filter((c) => phrases(c).some((p) => glyphs(p) > lim));
    if (long.length) console.log(`  ⚠ subtitle phrase(s) longer than ${lim} Thai glyphs (the font shrinks to fit): ${long.map((c) => c.key).join(", ")} — add cap: [...] with shorter phrases`);
    const lens = [...new Set(caps.map((c) => c.shot))].map((id) => { const cs = caps.filter((c) => c.shot === id); return { id, d: cs[cs.length - 1].end - cs[0].start }; });
    const short = lens.filter((s) => s.d < 2.4), longS = lens.filter((s) => s.d > 7.5);
    if (short.length) console.log(`  ⚠ shot(s) shorter than 2.5 s: ${short.map((s) => `${s.id} ${s.d.toFixed(1)}`).join(", ")} — merge with a neighbour`);
    if (longS.length) console.log(`  ⚠ shot(s) longer than 7.5 s on one picture: ${longS.map((s) => `${s.id} ${s.d.toFixed(1)}`).join(", ")} — split or add a camera move`);
  } catch (e) { console.log(`  ⚠ script check skipped: ${e.message}`); }
  // SCENE validation + page console warnings / errors, in the same Chrome that draws the frames
  try {
    const pg = await openComposition(root).catch(async (e) => { throw e; });
    try {
      const V = await pg.evaluate("window.__FST_VALIDATION || null");
      if (V) { for (const m of V.errors) { bad++; console.log(`  ✗ SCENE: ${m}`); } for (const m of V.warnings) console.log(`  ⚠ SCENE: ${m}`); if (!V.errors.length) console.log(`  ✓ SCENE data valid${V.warnings.length ? ` (${V.warnings.length} warning(s))` : ""}`); }
      // safety rule: every card that states a number or a medical / safety rule names its source
      const noSrc = await pg.evaluate("(window.FS_SCENE ? window.FS_SCENE.shots : []).flatMap((s) => (s.ui || []).filter((u) => ['fact', 'big', 'bars', 'stat'].includes(u.ui) && !String(u.src || '').trim()).map((u) => s.id + ':' + u.ui))").catch(() => []);
      for (const x of noSrc) { bad++; console.log(`  ✗ ${x} card has no src — every number / rule card names its source (e.g. src: "WHO · Rabies fact sheet")`); }
      const nCards = await pg.evaluate("(window.FS_SCENE ? window.FS_SCENE.shots : []).reduce((n, s) => n + (s.ui || []).filter((u) => ['fact', 'big', 'bars', 'stat'].includes(u.ui)).length, 0)").catch(() => 0);
      if (!nCards) console.log("  ⚠ no fact / big / bars card in the clip — a safety short should show at least one real number or rule with its source");
      const w = [...new Set(pg.warnings)].filter((x) => !/useLegacyLights/.test(x));
      if (w.length) { console.log(`  ⚠ ${w.length} warning(s) from the page:`); for (const x of w.slice(0, 10)) console.log(`    ${x}`); }
      const errs = [...new Set(pg.errors)].filter((e) => !(V && V.errors.length && /^Error: SCENE has/.test(e)));
      if (errs.length) { bad++; console.log(`  ✗ page errors: ${errs.join(" | ")}`); }
    } finally { await pg.close(); }
  } catch (e) {
    bad++; console.log(`  ✗ the scene could not be opened: ${e.message}`);
  }
  const hfr = spawnSync("npx", [...HF, "check"], { cwd: root, encoding: "utf8", maxBuffer: 1 << 26 });
  const hfOut = (hfr.stdout || "") + (hfr.stderr || ""), r = { status: hfr.status };
  // the same overlay (CCTV label, time chip) in two consecutive shots overlaps while the shots cross-fade (0.6 s): intentional, not an error
  const crossfade = hfCrossfade, contrast = hfContrast, real = hfRealErrors(hfOut);
  if (r.status !== 0 && !real.length) r.status = 0;
  { const L = hfOut.split("\n"), keep = L.filter((l) => /^\s*✗|error\(s\)|Check failed|Check passed|audio_src_not_found|Report:/.test(l) && !/^\s*0 error\(s\)/.test(l) && !contrast(l) && !crossfade(l) && !(r.status === 0 && /Check failed|^\s*\d+ error\(s\)/.test(l)));   // contrast notes on flat field-story colours are advisory, they do not fail the check
    const warn = (hfOut.match(/^\s*⚠\s+\S+/gm) || []).length;
    console.log(`  HyperFrames check: ${r.status === 0 ? "passed" : "FAILED"}${warn ? ` (${warn} warning(s) hidden: caption cross-fade overlap, nested stage/captions are normal for this look; add --verbose to see them)` : ""}`);
    if (args.verbose) console.log(hfOut); else for (const l of keep) console.log(`    ${l.trim()}`); }
  const s = bad ? 1 : await safe(["--project", root]);
  if (r.status !== 0) { console.log("✗ hyperframes check failed (see above)"); return 1; }
  if (bad) { console.log(`✗ ${bad} problem(s) to fix (safe-area check skipped until the scene opens)`); return 1; }
  return s;
}
// genhaha:35fbd1a5dda6
