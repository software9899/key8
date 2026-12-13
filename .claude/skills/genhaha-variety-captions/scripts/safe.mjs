// variety-captions safe — safe area for a 9:16 clip. Everything (captions, stickers, subtitles) is painted on ONE canvas, so there is no DOM text to measure:
// the check is made on the scene data instead — vc-validate.js knows the box of every caption and the subtitle line.
//   Reels / TikTok / Shorts UI covers: top y < 250 · bottom y > 1520 · right x > 960 below y 900. Captions belong in y 250-1340, the subtitle owns y 1360-1500.
//   variety-captions safe [--project <dir>]        exit 1 when something is outside (the same rules run inside `variety-captions check`)
import path from "node:path";
import { parseArgs, projectDir } from "./lib/common.mjs";
import { loadScene, loadCaps, lintScene } from "./lib/vc.mjs";

export const SAFE_TALL = { left: 0, top: 250, bottom: 1520, right: 960, rightFromY: 900, subBottom: 1520 };
const isSafe = (i) => /safe area|y 250|y 1520|off the 1080|subtitle lane|like \/ comment|app caption area|starts at x/.test(i.msg + " " + (i.fix || ""));

// same shape as the other skills' safe check: { samples, groups: [{ from, to, el, text, why }], errors }
export async function check(root) {
  const S = loadScene(path.join(root, "scene.js")), caps = loadCaps(path.join(root, "captions.js"), path.join(root, "timing.js")) || [];
  const r = lintScene(S, caps, root), bad = r.issues.filter(isSafe);
  return { samples: r.ids.length, groups: bad.map((i) => ({ from: 0, to: 0, el: i.path, text: "", why: i.msg })), errors: [] };
}
export async function run(argv) {
  const root = projectDir(parseArgs(argv)), { samples, groups } = await check(root);
  if (!groups.length) { console.log(`✓ safe area (9:16): ${samples} shots, every caption inside y ${SAFE_TALL.top}-${SAFE_TALL.bottom}, nothing right of x ${SAFE_TALL.right} below y ${SAFE_TALL.rightFromY}`); return 0; }
  console.log(`✗ ${groups.length} item(s) outside the safe area:`);
  for (const g of groups) console.log(`  ${g.el}: ${g.why}`);
  return 1;
}
// genhaha:22c63ae22be0
