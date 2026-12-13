// line-graph aspect [16:9|9:16] — show or switch the shape of a project. Rewrites index.html (#root size, meta viewport, data-resolution) and video.json.
// Nothing else to convert: the engine reads the size from #root and re-flows the chart (the big number + labels go to the left column in 16:9, the chart takes the wide area,
// captions and the source line run along the bottom). Voice, timing, captions.js and scene.js are untouched. Look at the frames afterwards (line-graph frames).
//   line-graph aspect [--project <dir>]            print the current aspect
//   line-graph aspect 16:9 [--project <dir>]       switch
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
  html = html.replace(/(<meta name="viewport" content=")[^"]*"/, `$1width=${A.w}, height=${A.h}"`).replace(/data-resolution="[^"]*"/, `data-resolution="${A.res}"`);
  fs.writeFileSync(f, html);
  const cfg = config(root); Object.assign(cfg, { aspect, width: A.w, height: A.h }); writeJson(path.join(root, "video.json"), cfg);
  console.log(`✓ ${cur.aspect} → ${aspect} (${A.w}x${A.h}). Now: line-graph sync, line-graph frames and LOOK at renders/frames/sheet.jpg, then check + render. (Chart data, voice and timing are unchanged.)`);
}
// genhaha:8a12695c43f7
