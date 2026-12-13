// hairline catalog — print every theme / recipe (+ params) / payoff / dot move as JSON, straight from the engine (template/engine/hl-core.js).
//   node "$HL" catalog [--recipes | --themes]      pick the metaphor by the topic's meaning and VARY it from clip to clip (unless the user asked for a look)
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { parseArgs, TEMPLATE } from "./lib/common.mjs";

export async function run(argv) {
  const args = parseArgs(argv);
  const win = {};
  vm.runInNewContext(fs.readFileSync(path.join(TEMPLATE, "engine/hl-core.js"), "utf8"), { window: win, module: undefined, console, Intl });
  const c = win.HL.catalog();
  console.log(JSON.stringify(args.recipes ? c.recipes : args.themes ? c.themes : { themes: c.themes, recipes: c.recipes, payoffs: c.payoffs, dotMoves: c.dotMoves, top: c.spec.top, beat: c.spec.beat, limits: c.spec.limits }, null, 1));
  return 0;
}
// genhaha:821d400e91b5
