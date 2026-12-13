// The trading-explainer checker (kit/tx-check.mjs, the same validators the page runs: tx-validate.js) run from Node, so `check`, `lint`,
// `catalog` and `sync` see exactly what the page sees. A project carries its own kit; when it lacks one, template/kit is used.
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { spawnSync } from "node:child_process";
import { TEMPLATE } from "./common.mjs";

const KIT = ["tx-lib.js", "tx-chart.js", "tx-media.js", "tx-book.js", "tx-lesson.js", "tx-mascot.js", "tx-validate.js"];
export const kitDir = (root) => (root && [...KIT, "tx-kit.js", "tx-check.mjs"].every((f) => fs.existsSync(path.join(root, f))) ? root : path.join(TEMPLATE, "kit"));

// load the kit (+ optionally a project's timing/captions/scene) into a sandbox window
export function sandbox(root) {
  const kd = kitDir(root), sb = { console: { log() {}, warn() {}, error() {} }, queueMicrotask, Intl, Math }; sb.window = sb; sb.globalThis = sb; vm.createContext(sb);
  const files = [];
  if (root) for (const f of ["timing.js", "captions.js"]) if (fs.existsSync(path.join(root, f))) files.push(path.join(root, f));
  files.push(...KIT.map((f) => path.join(kd, f)));
  if (root && fs.existsSync(path.join(root, "scene.js"))) files.push(path.join(root, "scene.js"));
  files.push(path.join(kd, "tx-kit.js"));
  for (const f of files) vm.runInContext(fs.readFileSync(f, "utf8"), sb, { filename: path.basename(f) });
  return sb;
}

// run kit/tx-check.mjs on a project folder (validate + images + data rows + simulated fills) → { errors, warnings, lines, code }
export function txCheck(root) {
  const kd = kitDir(root);
  // tx-check.mjs reads the kit files from the folder it checks: a project without its own kit is checked through a temp copy
  let dir = root, tmp = null;
  if (kd !== root) { tmp = fs.mkdtempSync(path.join(root, ".txcheck-")); for (const f of fs.readdirSync(root)) if (/\.(js)$/.test(f)) fs.copyFileSync(path.join(root, f), path.join(tmp, f)); for (const f of fs.readdirSync(kd)) fs.copyFileSync(path.join(kd, f), path.join(tmp, f)); if (fs.existsSync(path.join(root, "assets"))) fs.cpSync(path.join(root, "assets"), path.join(tmp, "assets"), { recursive: true }); dir = tmp; }
  try {
    const r = spawnSync(process.execPath, [path.join(dir, "tx-check.mjs"), dir], { encoding: "utf8", maxBuffer: 1 << 24 });
    const out = (r.stdout || "") + (r.stderr || ""), lines = out.split("\n").filter(Boolean);
    return { code: r.status ?? 1, lines, errors: lines.filter((l) => l.startsWith("ERROR")), warnings: lines.filter((l) => l.startsWith("warn")) };
  } finally { if (tmp) fs.rmSync(tmp, { recursive: true, force: true }); }
}

export const shotIds = (caps) => [...new Set((caps || []).map((c) => c.shot))];
export function loadCaps(root) { const sb = { window: {} }; sb.window = sb;
  for (const f of ["timing.js", "captions.js"]) { const p = path.join(root, f); if (fs.existsSync(p)) vm.runInNewContext(fs.readFileSync(p, "utf8"), sb); }
  return sb.CAPTIONS || []; }

// every name scene.js may use (for `catalog`)
export function catalog() {
  const sb = sandbox(null), L = sb.TXL, C = sb.TXC, V = sb.TXV, MV = sb.TXMV, S = sb.TXS, M = sb.TXM, T = sb.TX;
  return {
    themes: Object.keys(C.THEMES), palettes: Object.keys(C.PALETTES), chartStyles: C.STYLES, indicators: Object.fromEntries(Object.entries(L.IND_TYPES).map(([k, v]) => [k, v.defaults || {}])),
    markets: Object.fromEntries(Object.entries(L.MARKETS).map(([k, v]) => [k, { pair: v.pair, decimals: v.decimals, tick: v.tick }])),
    sources: ["path (guide keyframes)", "gen { seed, start, bars, steps: trend|range|spike|gap|revert|squeeze }", "data { source, interval, cols, rows } (tx-import.mjs)"],
    events: Object.fromEntries(Object.entries(V.EVENT_FIELDS).map(([k, v]) => [k, { need: v.need, opt: v.opt }])),
    lessonCards: MV.CARD_FIELDS, diagrams: S.DIAGRAMS, stepIcons: MV.STEP_ICONS,
    panelPresets: Object.keys(T.PRESETS), panelKeys: T.PANEL_KEYS, mascotModes: T.MASCOT_MODES, mascotPoses: Object.keys(M.POSES), mascotExpressions: Object.keys(M.EXPRS), mascotTargets: M.TARGETS,
    sceneKeys: V.SCENE_KEYS,
  };
}
// genhaha:9a081f76eea2
