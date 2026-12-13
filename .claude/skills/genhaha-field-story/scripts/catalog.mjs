// field-story catalog — every valid name of the scene data, read from the bundled engine (the same lists `field-story check` validates against).
//   field-story catalog [--json]
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { parseArgs, TEMPLATE } from "./lib/common.mjs";

export async function run(argv) {
  const args = parseArgs(argv);
  const win = {}; win.window = win;
  const ctx = vm.createContext({ window: win, console, Intl, document: undefined });
  for (const f of ["fs-lib.js", "fs-world.js", "fs-chars.js", "fs-props.js", "fs-ui.js"]) vm.runInContext(fs.readFileSync(path.join(TEMPLATE, "engine", f), "utf8"), ctx, { filename: f });
  const K = win.FSK || {};
  const kit = fs.readFileSync(path.join(TEMPLATE, "engine/fs-kit.js"), "utf8");
  const cams = [...kit.matchAll(/^\s+"?([\w-]+)"?: \{ from:/gm)].map((m) => m[1]);
  const C = { lights: Object.keys(K.THEMES || {}), envs: Object.keys(K.ENVS || {}), fg: Object.fromEntries(Object.entries(K.ENVS || {}).map(([k, e]) => [k, Object.keys(e.fg || {})])),
    looks: Object.keys(K.LOOKS || {}), poses: Object.keys(K.POSES || {}), dogLooks: Object.keys(K.DOG_LOOKS || {}), dogStates: Object.keys(K.DOG_STATES || {}),
    props: Object.keys(K.PROPS || {}), ui: Object.keys(K.UI || {}), cams, transitions: ["cut", "fade", "black", "wipe"] };
  if (args.json) { console.log(JSON.stringify(C, null, 1)); return; }
  for (const [k, v] of Object.entries(C)) console.log(`${k.padEnd(12)} ${Array.isArray(v) ? v.join(" ") : Object.entries(v).map(([a, b]) => `${a}: ${b.join(" ") || "-"}`).join(" | ")}`);
}
// genhaha:35fbd1a5dda6
