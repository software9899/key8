// risograph aspect [16:9|9:16] — show or switch the shape of a project. Rewrites index.html (#root size, frame CSS, subtitle line, body class, meta viewport, data-resolution) and video.json.
// The SCENE coordinates are NOT converted: a poster is laid out for its frame (1080x1920 or 1920x1080), so re-place the items afterwards (references/risograph-craft.md §6). Voice, timing and captions are untouched.
//   risograph aspect [--project <dir>]            print the current aspect
//   risograph aspect 9:16 [--project <dir>]       switch
import fs from "node:fs";
import path from "node:path";
import { parseArgs, projectDir, dims, config, writeJson, patchTag } from "./lib/common.mjs";
import { ASPECTS, parseAspect } from "./new.mjs";

export async function run(argv) {
  const args = parseArgs(argv), root = projectDir(args), cur = dims(root);
  if (!args._[0]) { console.log(`${cur.aspect} (${cur.w}x${cur.h})`); return; }
  const aspect = parseAspect(args._[0]), A = ASPECTS[aspect];
  if (aspect === cur.aspect) { console.log(`already ${aspect}`); return; }
  const f = path.join(root, "index.html");
  let html = fs.readFileSync(f, "utf8");
  html = patchTag(html, "root", { "data-width": A.w, "data-height": A.h });
  html = html.replace(/(<meta name="viewport" content=")[^"]*"/, `$1width=${A.w}, height=${A.h}"`).replace(/data-resolution="[^"]*"/, `data-resolution="${A.res}"`)
    .replace(/(<body\b[^>]*class=")([^"]*)"/, (m, a, c) => `${a}${c.split(/\s+/).filter((x) => x && x !== "wide" && x !== "tall").concat(A.orient).join(" ")}"`);
  html = html.replace(/(html, body, #root, section\.clip, \.sheet \{ width: )\d+px; height: \d+px/, `$1${A.w}px; height: ${A.h}px`).replace(/--sub-top: \d+px/, `--sub-top: ${A.w > A.h ? 860 : 1330}px`);
  fs.writeFileSync(f, html);
  const cfg = config(root); Object.assign(cfg, { aspect, width: A.w, height: A.h }); writeJson(path.join(root, "video.json"), cfg);
  console.log(`✓ ${cur.aspect} → ${aspect} (${A.w}x${A.h}). Now: risograph snapshot, LOOK at renders/frames/sheet.jpg, re-place the items for the new frame, then check + render.`);
}
// genhaha:ae6fb57172bc
