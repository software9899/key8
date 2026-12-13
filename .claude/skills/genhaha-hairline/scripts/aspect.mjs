// hairline aspect [16:9|9:16] — show or switch the shape of a project. Rewrites index.html (#root size, frame CSS, subtitle line, body class, meta viewport, data-resolution) and video.json.
// The SCENE data does not change: the engine re-flows the drawing for the frame it finds in #root (1080x1920 or 1920x1080). Voice, timing and captions are untouched, but a wide frame has more room, so LOOK at the frames afterwards.
//   hairline aspect [--project <dir>]            print the current aspect
//   hairline aspect 16:9 [--project <dir>]       switch (or 9:16)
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
  html = html.replace(/(html, body, #root, section\.clip \{ width: )\d+px; height: \d+px/, `$1${A.w}px; height: ${A.h}px`).replace(/--sub-top: \d+px/, `--sub-top: ${A.w > A.h ? 860 : 1360}px`);
  fs.writeFileSync(f, html);
  const cfg = config(root); Object.assign(cfg, { aspect, width: A.w, height: A.h }); writeJson(path.join(root, "video.json"), cfg);
  console.log(`✓ ${cur.aspect} → ${aspect} (${A.w}x${A.h}). Now: hairline snapshot, LOOK at renders/frames/sheet.jpg (text per beat may wrap differently), then check + render.`);
}
// genhaha:821d400e91b5
