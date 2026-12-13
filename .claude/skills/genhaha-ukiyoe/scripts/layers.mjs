// ukiyoe layers — the drawable layer types of the engine (read from template/engine/uk-validate.js, so the list is always the real one).
//   ukiyoe layers            one line per type: name — its options
//   ukiyoe layers --json     the same as JSON
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { parseArgs, TEMPLATE } from "./lib/common.mjs";

export function listLayers() {
  const sb = { window: {} };
  vm.runInNewContext(fs.readFileSync(path.join(TEMPLATE, "engine/uk-validate.js"), "utf8"), sb);
  const L = sb.window.UKV.LAYERS;
  return Object.entries(L).map(([name, o]) => ({ name, options: Object.entries(o).map(([k, v]) => (Array.isArray(v) ? `${k}:${v.join("|")}` : k)) }));
}

export async function run(argv) {
  const args = parseArgs(argv), P = listLayers();
  if (args.json) return console.log(JSON.stringify(P, null, 1));
  for (const p of P) console.log(`  ${p.name.padEnd(11)} ${p.options.join(" ")}`);
  console.log(`\n${P.length} layer types · every layer also takes: vx at out bobY bobT swayX · shot: sky sun push step title seal titleAt layers`);
  console.log('people (traveller, monk): y: "below" | "above" keeps them clear of the subtitle band y 1320-1500 · details: references/ukiyoe-craft.md');
}
// genhaha:ced9e30192bd
