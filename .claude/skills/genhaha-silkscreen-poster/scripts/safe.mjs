// silkscreen-poster safe — safe area for a 9:16 clip. Everything (text, pieces, subtitles) is painted on ONE canvas, so there is no DOM text to measure:
// the check is made on the scene data instead — sp-validate.js lays the scene out and knows the box of every text line and piece and the subtitle lane.
//   Reels / TikTok / Shorts UI covers: top y < 250 · bottom y > 1520 · right x > 960 below y 900. Cards (HUD, title, stage plate, source line) sit in y 262-1352, the subtitle band owns y 1385-1485.
//   silkscreen-poster safe [--project <dir>]        exit 1 when something is outside (the same rules run inside `silkscreen-poster check`)
import path from "node:path";
import { parseArgs, projectDir } from "./lib/common.mjs";
import { loadScene, loadCaps, lintScene } from "./lib/sp.mjs";

export const SAFE_TALL = { left: 0, top: 250, bottom: 1520, right: 960, rightFromY: 900, subBottom: 1520 };
const isSafe = (i) => /safe area|y 250|y 1520|off the 1080/.test(i.msg + " " + (i.fix || ""));

// same shape as the other skills' safe check: { samples, groups: [{ from, to, el, text, why }], errors }
export async function check(root) {
  const S = loadScene(path.join(root, "scene.js")), caps = loadCaps(path.join(root, "captions.js"), path.join(root, "timing.js")) || [];
  const r = lintScene(S, caps, root), bad = r.issues.filter(isSafe);
  return { samples: r.ids.length, groups: bad.map((i) => ({ from: 0, to: 0, el: i.path, text: "", why: i.msg })), errors: [] };
}
export async function run(argv) {
  const root = projectDir(parseArgs(argv)), { samples, groups } = await check(root);
  if (!groups.length) { console.log(`✓ safe area (9:16): ${samples} shots, every text line inside y ${SAFE_TALL.top}-${SAFE_TALL.bottom}, nothing right of x ${SAFE_TALL.right} below y ${SAFE_TALL.rightFromY}`); return 0; }
  console.log(`✗ ${groups.length} item(s) outside the safe area:`);
  for (const g of groups) console.log(`  ${g.el}: ${g.why}`);
  return 1;
}
// genhaha:5a664efb1cf8
