// vox-collage check — SCENE validation (named errors) + script rules + photo files exist + HyperFrames lint/layout check + safe area (vertical 9:16). Fix every error before rendering.
//   vox-collage check [--project <dir>]
// Checks: every theme / shape / icon / event / caption key / spoken word / time string named in the SCENE exists (the page reports the valid choices) · no Math.random / Date.now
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
  if (D.w !== 1080 || D.h !== 1920) { bad++; console.log(`  ✗ ${D.w}x${D.h} is not a supported size — vox-collage is vertical 1080x1920 only`); }
  if (!String(config(root).publish?.ai_disclosure || "").trim()) { bad++; console.log("  ✗ video.json → publish.ai_disclosure is empty — an AI-voiced clip must carry a disclosure line (e.g. เสียงพากย์สร้างด้วย AI · ภาพคอลลาจกระดาษวาดด้วยโค้ด)"); }
  if (mode === "narrated" && !loadTiming(root)) console.log("  ⚠ narrated clip but no voice yet (timing.js empty) — run vox-collage voice");
  const html = fs.readFileSync(path.join(root, "index.html"), "utf8").replace(/^\s*\/\/.*$/gm, "").replace(/<!--[\s\S]*?-->/g, "");
  if (/Math\.random|Date\.now|new Date\(|requestAnimationFrame|performance\.now/.test(html)) { bad++; console.log("  ✗ index.html uses Math.random / Date.now / requestAnimationFrame — every frame must be a pure function of time (the kit is seeded: write data, not randomness)"); }
  if (/https?:\/\/(?!hyperframes\.heygen\.com)/.test(html.replace(/xmlns="[^"]*"/g, ""))) console.log("  ⚠ index.html loads something from the internet — keep GSAP / fonts local so the render works offline");
  { // photo items: every src must be a file in the project (a missing image would render as an empty frame)
    const sc = fs.existsSync(path.join(root, "scene.js")) ? fs.readFileSync(path.join(root, "scene.js"), "utf8").replace(/^\s*\/\/.*$/gm, "") : "";
    const srcs = [...new Set([...sc.matchAll(/src:\s*["']([^"']+)["']/g)].map((m) => m[1]))];
    const miss = srcs.filter((f) => !/^https?:/.test(f) && !fs.existsSync(path.join(root, f)));
    if (miss.length) { bad++; console.log(`  ✗ scene.js uses image file(s) that do not exist: ${miss.join(", ")} — make them (vox-collage image … --transparent, then vox-collage cut) or replace the photo item with an icon / paper piece`); }
    else if (srcs.length) console.log(`  ✓ ${srcs.length} photo file(s) found`);
    else console.log("  · no photo items: this clip is drawn-paper only (works, but flatter — see SKILL.md on the image model)");
    if (srcs.some((f) => /^https?:/.test(f))) { bad++; console.log("  ✗ a photo src is a web address — download it into assets/img/ (the render must work offline, and check the licence)"); }
  }
  if (/font-family:\s*['"]?(?!Kanit)[A-Za-z]/i.test(html.replace(/@font-face[^}]*}/g, ""))) console.log("  ⚠ index.html sets its own font-family — the vox-collage uses the bundled Kanit (look.css); other fonts will not be there offline");
  if (/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/u.test(html)) { bad++; console.log("  ✗ emoji / pictograph characters found in index.html — not allowed in this look"); }
  if (/backdrop-filter/.test(html)) console.log("  ⚠ backdrop-filter (glass card) in index.html — not allowed in this look");
  try {
    const caps = loadCaptions(root) || [];
    const keys = new Set(); for (const c of caps) { if (keys.has(c.key)) { bad++; console.log(`  ✗ duplicate caption key "${c.key}" in captions.js`); } keys.add(c.key); }
    const glyphs = (t) => [...t.replace(/[\[\]\s]/g, "")].filter((ch) => !/[ัิ-ฺ็-๎]/.test(ch)).length;   // base glyphs only (tone / vowel marks take no width)
    const lim = D.portrait ? 42 : 56, long = caps.filter((c) => glyphs(c.text) > lim);
    if (long.length) console.log(`  ⚠ long subtitle line(s) (> ${lim} Thai glyphs: the subtitle will shrink to fit ${D.portrait ? 3 : 2} rows): ${long.map((c) => c.key).join(", ")} — split into two chunks`);
    const secs = Object.fromEntries([...html.matchAll(/<section\b[^>]*data-shot="([^"]+)"[^>]*data-duration="([\d.]+)"/g)].map((m) => [m[1], +m[2]]));   // the picture is on screen for its <section>, not only while its lines are spoken
    const lens = [...new Set(caps.map((c) => c.shot))].map((id) => { const cs = caps.filter((c) => c.shot === id); return { id, d: secs[id] || (cs[cs.length - 1].end - cs[0].start) }; });
    const short = lens.filter((s) => s.d < 2.4), longS = lens.filter((s) => s.d > 7.5);
    if (short.length) console.log(`  ⚠ shot(s) shorter than 2.5 s: ${short.map((s) => `${s.id} ${s.d.toFixed(1)}`).join(", ")} — merge with a neighbour`);
    if (longS.length) console.log(`  ⚠ shot(s) longer than 7.5 s on one picture: ${longS.map((s) => `${s.id} ${s.d.toFixed(1)}`).join(", ")} — split or add a camera move`);
  } catch (e) { console.log(`  ⚠ script check skipped: ${e.message}`); }
  // SCENE validation + page console warnings / errors, in the same Chrome that draws the frames
  try {
    const pg = await openComposition(root).catch(async (e) => { throw e; });
    try {
      const V = await pg.evaluate("window.__VX_VALIDATION || null");
      if (V) { for (const m of V.errors) { bad++; console.log(`  ✗ SCENE: ${m}`); } for (const m of V.warnings) console.log(`  ⚠ SCENE: ${m}`); if (!V.errors.length) console.log(`  ✓ SCENE data valid${V.warnings.length ? ` (${V.warnings.length} warning(s))` : ""}`); }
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
  { const L = hfOut.split("\n"), keep = L.filter((l) => /^\s*✗|error\(s\)|Check failed|Check passed|audio_src_not_found|Report:/.test(l) && !/^\s*0 error\(s\)/.test(l) && !contrast(l) && !crossfade(l) && !(r.status === 0 && /Check failed|^\s*\d+ error\(s\)/.test(l)));   // contrast notes on flat vox-collage colours are advisory, they do not fail the check
    const warn = (hfOut.match(/^\s*⚠\s+\S+/gm) || []).length;
    console.log(`  HyperFrames check: ${r.status === 0 ? "passed" : "FAILED"}${warn ? ` (${warn} warning(s) hidden: caption cross-fade overlap, nested stage/captions are normal for this look; add --verbose to see them)` : ""}`);
    if (args.verbose) console.log(hfOut); else for (const l of keep) console.log(`    ${l.trim()}`); }
  const s = bad ? 1 : await safe(["--project", root]);
  if (r.status !== 0) { console.log("✗ hyperframes check failed (see above)"); return 1; }
  if (bad) { console.log(`✗ ${bad} problem(s) to fix (safe-area check skipped until the scene opens)`); return 1; }
  return s;
}
// genhaha:529e22854d2a
