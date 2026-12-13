// pw check — HyperFrames lint/layout check + phone safe-area check. Fix every error before rendering.
//   pw check [--project <dir>]
import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { parseArgs, projectDir, HF, loadTiming } from "./lib/common.mjs";
import { run as safe } from "./safe.mjs";

export async function run(argv) {
  const args = parseArgs(argv);
  const root = projectDir(args);
  if (!loadTiming(root)) console.log("  ⚠ no voice yet (timing.js empty) — run pw voice; timings below are placeholders");
  // characters are opt-in (video.json "characters": true, only when the user asked for one)
  const vj = JSON.parse(fs.readFileSync(path.join(root, "video.json"), "utf8"));
  const html = fs.readFileSync(path.join(root, "index.html"), "utf8").replace(/^\s*\/\/.*$/gm, "");
  if (!vj.characters && /\bP\.(kid|person|mascot)\s*\(/.test(html))
    console.log('  ⚠ index.html draws a character (P.kid / P.person / P.mascot) but video.json has no "characters": true — remove it unless the user asked for one');
  const r = spawnSync("npx", [...HF, "check"], { cwd: root, stdio: "inherit" });
  const s = await safe(["--project", root]);
  if (r.status !== 0) { console.log("✗ hyperframes check failed (see above)"); return 1; }
  return s;
}
// genhaha:54f65d2889b8
