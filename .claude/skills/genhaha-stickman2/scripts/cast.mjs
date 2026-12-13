// stickman2 cast — draws the cast sheet (every character preset, pose, face and prop of the kit) into ./stickman2-cast/cast-1..5.jpg so you can LOOK and pick.
//   stickman2 cast [--out stickman2-cast]       pages: 1 roster · 2 poses · 3 faces · 4-5 props
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { parseArgs, TEMPLATE } from "./lib/common.mjs";
import { launch } from "./lib/browser.mjs";

export async function run(argv) {
  const args = parseArgs(argv);
  const out = path.resolve(String(args.out || "stickman2-cast"));
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "st-cast-"));
  fs.mkdirSync(path.join(tmp, "assets/fonts"), { recursive: true });
  for (const f of ["cast.html", "stickman2-kit.js", "gsap.min.js"]) fs.copyFileSync(path.join(TEMPLATE, f), path.join(tmp, f));
  for (const f of fs.readdirSync(path.join(TEMPLATE, "fonts"))) fs.copyFileSync(path.join(TEMPLATE, "fonts", f), path.join(tmp, "assets/fonts", f));
  fs.mkdirSync(out, { recursive: true });
  const b = await launch();
  try {
    await b.send("Runtime.enable"); await b.send("Page.enable");
    await b.send("Emulation.setDeviceMetricsOverride", { width: 1920, height: 1080, deviceScaleFactor: 1, mobile: false });
    await b.send("Page.addScriptToEvaluateOnNewDocument", { source: "window.__timelines = {};" });
    await b.send("Page.navigate", { url: pathToFileURL(path.join(tmp, "cast.html")).href });
    for (let i = 0; ; i++) { if (await b.evaluate("!!(window.__timelines && window.__timelines.main)").catch(() => false)) break; if (i > 100) throw new Error("cast sheet did not start"); await new Promise((r) => setTimeout(r, 200)); }
    await b.evaluate("document.fonts.ready.then(() => true)");
    let n = 0;
    for (const t of [1, 3, 5, 7, 9]) {
      await b.evaluate(`window.__timelines.main.seek(${t}, false); true`);
      const r = await b.send("Page.captureScreenshot", { format: "jpeg", quality: 90, clip: { x: 0, y: 0, width: 1920, height: 1080, scale: 1 } });
      fs.writeFileSync(path.join(out, `cast-${++n}.jpg`), Buffer.from(r.data, "base64"));
    }
  } finally { await b.close(); fs.rmSync(tmp, { recursive: true, force: true }); }
  console.log(`✓ ${path.relative(process.cwd(), out)}/cast-1.jpg … cast-5.jpg — open them with the Read tool (1 roster · 2 poses · 3 faces · 4–5 props)`);
}
// genhaha:ba95890b09fd
