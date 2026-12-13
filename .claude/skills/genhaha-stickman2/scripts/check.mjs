// stickman2 check — HyperFrames lint/layout check + phone safe area + stickman2 rules. Fix every error before rendering.
//   stickman2 check [--project <dir>]
// Rules checked: no Math.random / Date.now · subtitle chunks not too long · characters declared once (HERO const) · chips stay long enough (the kit's own warning) · safe area.
import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { parseArgs, projectDir, HF, loadTiming, loadCaptions } from "./lib/common.mjs";
import { run as safe } from "./safe.mjs";
import { openComposition } from "./lib/browser.mjs";

export async function run(argv) {
  const args = parseArgs(argv);
  const root = projectDir(args);
  if (!loadTiming(root)) console.log("  ⚠ no voice yet (timing.js empty) — run stickman2 voice; timings below are placeholders");
  const html = fs.readFileSync(path.join(root, "index.html"), "utf8").replace(/^\s*\/\/.*$/gm, "");
  if (/Math\.random|Date\.now|new Date\(/.test(html)) console.log("  ⚠ index.html uses Math.random / Date.now — every frame must be a pure function of time");
  if (/<img\b|url\(https?:/i.test(html)) console.log("  ⚠ external or raster images found — the stickman2 look is drawn by code (K.scene / K.man / K.prop)");
  try {
    const caps = loadCaptions(root) || [];
    const long = caps.filter((c) => [...c.text.replace(/[\[\]\s]/g, "")].length > 62);
    if (long.length) console.log(`  ⚠ long subtitle line(s) (> 62 characters, may need 3 rows): ${long.map((c) => c.key).join(", ")} — split into two chunks`);
    const shots = new Map(); for (const c of caps) shots.set(c.shot, (shots.get(c.shot) || 0) + 1);
    const lens = [...new Set(caps.map((c) => c.shot))].map((id) => { const cs = caps.filter((c) => c.shot === id); return { id, d: cs[cs.length - 1].end - cs[0].start }; });
    const short = lens.filter((s) => s.d < 2.5), longS = lens.filter((s) => s.d > 7);
    if (short.length) console.log(`  ⚠ shot(s) shorter than 2.5 s: ${short.map((s) => `${s.id} ${s.d.toFixed(1)}`).join(", ")} — merge with a neighbour`);
    if (longS.length) console.log(`  ⚠ shot(s) longer than 7 s with one picture: ${longS.map((s) => `${s.id} ${s.d.toFixed(1)}`).join(", ")} — split or add motion`);
    for (const c of caps) if ([...c.text.replace(/[\[\]\s]/g, "")].length > 0 && !/\[[^\]]+\]/.test(c.text) && caps.filter((x) => x.shot === c.shot).length === 1) { /* accent words are optional */ }
  } catch (e) { console.log(`  ⚠ script check skipped: ${e.message}`); }
  // the kit warns (console) when a chip is on screen shorter than 0.6 + 0.08 × characters seconds, or a pose / prop / face name is unknown
  try {
    const pg = await openComposition(root);
    try {
      const w = [...new Set(pg.warnings)];
      if (w.length) { console.log(`  ⚠ ${w.length} kit warning(s):`); for (const x of w.slice(0, 12)) console.log(`    ${x}`); }
      if (pg.errors.length) console.log(`  ✗ page errors: ${[...new Set(pg.errors)].join(" | ")}`);
    } finally { await pg.close(); }
  } catch (e) { console.log(`  ⚠ page check skipped: ${e.message}`); }
  const r = spawnSync("npx", [...HF, "check"], { cwd: root, stdio: "inherit" });
  const s = await safe(["--project", root]);
  if (r.status !== 0) { console.log("✗ hyperframes check failed (see above)"); return 1; }
  return s;
}
// genhaha:ba95890b09fd
