// kinetic aspect [9:16|16:9] — show or change the shape of a project (same SCENES data, different layout).
//   kinetic aspect                  print the current aspect / size
//   kinetic aspect 16:9 [--project <dir>]   patch video.json (aspect / width / height) and index.html (#root data-width / data-height, viewport, :root --w/--h, data-resolution)
// Voice, captions and scene data are untouched; run snapshot afterwards and look at the frames (the layout is recomputed for the new shape: left-aligned type, 2-column lists in 16:9).
import fs from "node:fs";
import path from "node:path";
import { parseArgs, projectDir, config, writeJson, parseAspect, sizeOf, patchTag } from "./lib/common.mjs";

export function setAspect(root, A) {
  const cfg = config(root);
  Object.assign(cfg, { aspect: A.aspect, width: A.width, height: A.height });
  writeJson(path.join(root, "video.json"), cfg);
  const f = path.join(root, "index.html");
  let html = fs.readFileSync(f, "utf8");
  html = patchTag(html, "root", { "data-width": A.width, "data-height": A.height });
  html = html.replace(/(<meta name="viewport" content=")[^"]*(")/, `$1width=${A.width}, height=${A.height}$2`)
    .replace(/(<html\b[^>]*data-resolution=")[^"]*(")/, `$1${A.res}$2`);
  html = /:root\s*{\s*--w:/.test(html) ? html.replace(/:root\s*{\s*--w:[^;]*;\s*--h:[^;]*;\s*}/, `:root { --w: ${A.width}px; --h: ${A.height}px; }`)
    : html.replace("</head>", `    <style>:root { --w: ${A.width}px; --h: ${A.height}px; }</style>\n  </head>`);
  fs.writeFileSync(f, html);
}

export async function run(argv) {
  const args = parseArgs(argv), root = projectDir(args), now = sizeOf(root);
  if (!args._[0]) { console.log(`${now.aspect} (${now.width}×${now.height}) — change with: kinetic aspect ${now.aspect === "9:16" ? "16:9" : "9:16"}`); return 0; }
  const A = parseAspect(args._[0]);
  setAspect(root, A);
  console.log(`✓ ${A.name} ${A.width}×${A.height} — video.json + index.html patched. Next: kinetic snapshot (look at the frames), then check / render.`);
  return 0;
}
// genhaha:59e457919da0
