// crayon-book safe — safe area for a 9:16 clip. HONEST LIMIT: every word of this look (titles, numbers, labels, subtitles) is painted on ONE canvas,
// so there is no DOM text to measure and the kit does not export text boxes. This command therefore (1) runs the scene validator, whose length limits
// (title ≤ 22 characters, label ≤ 44, source ≤ 60 …) keep the built-in layout inside the area, and (2) tells you to LOOK at the frames.
//   Reels / TikTok / Shorts UI covers: top y < 250 · bottom y > 1520 · right x > 960 below y 900. Layout: title y ~330-480, big number y ~600, picture y 600-1310,
//   "ที่มา" source line y ~1300, subtitle y ~1428 (≤ 820 wide, ≤ 2 lines), nothing below y 1520.
//   crayon-book safe [--project <dir>]        exit 1 only when the validator reports a text-length / emoji error; the area itself is checked by eye on renders/frames/sheet.jpg
import path from "node:path";
import { parseArgs, projectDir } from "./lib/common.mjs";
import { loadScene, loadCaps, lintScene } from "./lib/cb.mjs";

export const SAFE_TALL = { left: 0, top: 250, bottom: 1520, right: 960, rightFromY: 900, subBottom: 1520 };
const isLen = (i) => i.level === "error" && /too long|emoji|characters|limit/i.test(i.msg + " " + (i.fix || ""));

// same shape as the other skills' safe check: { samples, groups: [{ from, to, el, text, why }], errors }
export async function check(root) {
  const S = loadScene(path.join(root, "scene.js")), caps = loadCaps(path.join(root, "captions.js"), path.join(root, "timing.js")) || [];
  const r = lintScene(S, caps, root), bad = r.issues.filter(isLen);
  return { samples: r.ids.length, groups: bad.map((i) => ({ from: 0, to: 0, el: i.path, text: "", why: i.msg })), errors: [] };
}
export async function run(argv) {
  const root = projectDir(parseArgs(argv)), { samples, groups } = await check(root);
  if (groups.length) { console.log(`✗ ${groups.length} text-length problem(s) (text would leave the area):`); for (const g of groups) console.log(`  ${g.el}: ${g.why}`); return 1; }
  console.log(`✓ safe-area lengths: ${samples} shots within the title/label/source limits. NOT measured: the text is painted on a canvas — open renders/frames/sheet.jpg (crayon-book snapshot) and check by eye that nothing sits above y 250, below y 1520, or right of x 960 under y 900.`);
  return 0;
}
// genhaha:9c69e6c2aece
