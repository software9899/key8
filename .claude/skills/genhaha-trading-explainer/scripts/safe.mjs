// trading-explainer safe — safe area for a 9:16 clip. The chart, cards and mascot are painted on ONE canvas (no DOM text to measure); the kit's
// layout keeps panels, cards and the subtitle lane inside the phone safe area by construction, and the validator flags the free-placed items
// (image marks, mascot point targets given as {x, y}). The DOM parts (subtitles, education line) are measured here from tx.css.
//   Reels / TikTok / Shorts UI covers: top y < 250 · bottom y > 1520 · right x > 960 below y 900.
//   trading-explainer safe [--project <dir>]        exit 1 when something is outside
import fs from "node:fs";
import path from "node:path";
import { parseArgs, projectDir } from "./lib/common.mjs";
import { txCheck } from "./lib/tx.mjs";
import { kitDir } from "./lib/tx.mjs";

export const SAFE_TALL = { left: 0, top: 250, bottom: 1520, right: 960, rightFromY: 900, subBottom: 1520 };
export async function check(root) {
  const groups = [], css = fs.readFileSync(path.join(kitDir(root), "tx.css"), "utf8");
  const box = (sel) => { const m = css.match(new RegExp(`${sel.replace("#", "\\#")}\\s*\\{([^}]*)\\}`)); if (!m) return null; const g = (k) => +((m[1].match(new RegExp(`(?:^|;|\\s)${k}:\\s*(-?[\\d.]+)px`)) || [])[1] ?? NaN); return { left: g("left"), top: g("top"), width: g("width"), height: g("height") }; };
  const edu = box("#edu");
  if (edu && (edu.top < SAFE_TALL.top || edu.top + edu.height > SAFE_TALL.bottom || (edu.top > SAFE_TALL.rightFromY && edu.left + edu.width > SAFE_TALL.right))) groups.push({ el: "#edu", why: `education line at x ${edu.left}-${edu.left + edu.width}, y ${edu.top}-${edu.top + edu.height}` });
  for (const l of txCheck(root).lines) if (/safe area|y 250|y 1520|x 960|1080x1920/.test(l)) groups.push({ el: l.split(":")[0], why: l });
  return { samples: 1, groups, errors: [] };
}
export async function run(argv) {
  const root = projectDir(parseArgs(argv)), { groups } = await check(root);
  if (!groups.length) { console.log(`✓ safe area (9:16): layout + subtitle lane + education line inside y ${SAFE_TALL.top}-${SAFE_TALL.bottom}, nothing right of x ${SAFE_TALL.right} below y ${SAFE_TALL.rightFromY} (canvas text: look at the frames)`); return 0; }
  console.log(`✗ ${groups.length} item(s) outside the safe area:`); for (const g of groups) console.log(`  ${g.el}: ${g.why}`); return 1;
}
// genhaha:9a081f76eea2
