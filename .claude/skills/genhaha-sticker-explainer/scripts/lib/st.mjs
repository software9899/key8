// The sticker-explainer validator (st-validate.js) run in Node, so `check`, `lint`, `catalog` and `sync` see exactly what the page sees.
// st-validate.js / st-lib.js / st-art.js are loaded from the project folder when it has them (a project carries its own kit), else from template/kit.
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { TEMPLATE } from "./common.mjs";

const KIT = ["st-lib.js", "st-art.js", "st-validate.js"];
export function load(files, extra = {}) {
  const win = { ...extra }, ctx = vm.createContext({ window: win, module: undefined, console, Intl });
  for (const f of files) vm.runInContext(fs.readFileSync(f, "utf8"), ctx, { filename: f });
  return win;
}
export const kitDir = (root) => (root && KIT.every((f) => fs.existsSync(path.join(root, f))) ? root : path.join(TEMPLATE, "kit"));
export const STV = (root) => load(KIT.map((f) => path.join(kitDir(root), f))).STV;
export const loadScene = (f) => load([f]).ST_SCENE;
export function loadCaps(f, timing) {
  if (!f || !fs.existsSync(f)) return null;
  const w = { TTS_TIMING: null };
  if (timing && fs.existsSync(timing)) Object.assign(w, load([timing]));
  return load([f], { TTS_TIMING: w.TTS_TIMING }).CAPTIONS || null;
}
export const shotIds = (S, caps) => {
  const order = [...new Set((caps || []).map((c) => c.shot))];
  return Array.isArray(S?.shots) ? S.shots.map((s, i) => s.id || `s${i + 1}`) : order.length ? order : Object.keys(S?.shots || {});
};
// lint a scene + captions → { issues, errors, warnings, ids }; prints nothing
export function lintScene(S, caps, root) {
  const ids = shotIds(S, caps), issues = STV(root).validate(S, caps, ids);
  return { ids, issues, errors: issues.filter((i) => i.level === "error"), warnings: issues.filter((i) => i.level === "warn") };
}
export function printIssues(issues, log = console.log) {
  for (const i of issues) log(`  ${i.level === "error" ? "✗" : "⚠"} ${i.path}: ${i.msg}${i.fix ? `\n      fix: ${i.fix}` : ""}`);
}
// genhaha:51a2907c7c1c
