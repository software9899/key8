// sketchbook aspect [16:9|9:16] — show or switch the shape of a project. The same SCENE and captions render in both: the world is 1920x1080 px; in 9:16 the page shows
// a vertical vignette and the camera crops the world (item.tall / shot.tallCam in the SCENE fix the framing). Rewrites index.html (#root size, body class, meta viewport,
// data-resolution) and video.json (width/height/aspect). Voice, timing and captions are untouched. Re-run `sketchbook snapshot` and look at the frames afterwards.
//   sketchbook aspect [--project <dir>]            print the current aspect
//   sketchbook aspect 9:16 [--project <dir>]       switch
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
  fs.writeFileSync(f, html);
  const cfg = config(root); Object.assign(cfg, { aspect, width: A.w, height: A.h }); writeJson(path.join(root, "video.json"), cfg);
  console.log(`✓ ${cur.aspect} → ${aspect} (${A.w}x${A.h}). Now: sketchbook snapshot, LOOK at renders/frames/sheet.jpg, fix framing with item.tall / shot.tallCam, then check + render.`);
}
// genhaha:0569d641f1cf
