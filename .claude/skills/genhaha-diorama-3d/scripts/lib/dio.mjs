// The diorama-3d scene checker (diorama-lint.mjs, the very file the page runs at load) used from Node, so `sync`, `check` and `safe` see exactly what the page sees.
// diorama-lint.mjs is loaded from the project folder when it has one (a project carries its own kit), else from template/kit.
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { pathToFileURL } from "node:url";
import { TEMPLATE, loadTiming } from "./common.mjs";

export const kitDir = (root) => (root && fs.existsSync(path.join(root, "diorama-lint.mjs")) ? root : path.join(TEMPLATE, "kit"));
export const loadKit = (root) => import(pathToFileURL(path.join(kitDir(root), "diorama-lint.mjs")).href);

// scene.js is ONE statement `const SCENE = { ... }` of plain data: evaluated in an empty sandbox (no window, no fetch, no functions allowed by the checks)
export function loadScene(file) {
  const src = fs.readFileSync(file, "utf8");
  const S = vm.runInNewContext(src + "\n;(typeof SCENE !== 'undefined' ? SCENE : undefined)", Object.create(null), { filename: file, timeout: 2000 });
  return S;
}
export const dataOnly = (file) => !/\bfunction\b|=>|\bclass\b|\bimport\b|\beval\b|\bfetch\b/.test(fs.readFileSync(file, "utf8").replace(/\/\/.*$/gm, "").replace(/\/\*[\s\S]*?\*\//g, ""));

// <section data-shot> start times of index.html (what the page uses)
export function sectionStarts(root) {
  const html = fs.readFileSync(path.join(root, "index.html"), "utf8"), out = {};
  for (const m of html.matchAll(/<section\b[^>]*data-shot="([^"]+)"[^>]*>/g)) out[m[1]] = +(m[0].match(/data-start="([\d.]+)"/) || [])[1];
  return out;
}

// lint a project: { S, caps, errors, warnings, ids }; never prints
export async function lintProject(root, caps, { starts } = {}) {
  const kit = await loadKit(root), file = path.join(root, "scene.js");
  let S;
  try { S = loadScene(file); } catch (e) { return { S: null, caps, ids: [], errors: [{ path: "scene.js", msg: `cannot run: ${e.message}`, fix: "scene.js must be ONE statement: const SCENE = { ... } with plain data" }], warnings: [] }; }
  const errors = [], T = loadTiming(root);
  if (!dataOnly(file)) errors.push({ path: "scene.js", msg: "scene.js contains code (function, =>, class, import, eval or fetch): it must be plain data", fix: "use catalog names and data poses (SCENE.poses); the kit does the rest" });
  const r = kit.lintData(S, caps || [], { TT: T, starts: starts ?? sectionStarts(root) });
  return { S, caps, ids: r.ids, errors: [...errors, ...r.errors], warnings: r.warnings };
}
export function printIssues(issues, mark, log = console.log) {
  for (const i of issues) log(`  ${mark} ${i.path}: ${i.msg}${i.fix ? `\n      fix: ${i.fix}` : ""}${i.valid && i.valid.length <= 40 ? `\n      valid: ${i.valid.join(", ")}` : ""}`);
}
export async function catalog() {
  const kit = await loadKit(null), D = kit.DIO;
  return {
    palettes: Object.fromEntries(Object.entries(D.PALETTES).map(([k, v]) => [k, v.use])), moods: Object.fromEntries(Object.entries(D.MOODS).map(([k, v]) => [k, v.use])), looks: D.LOOKS,
    sets: Object.fromEntries(Object.entries(D.SETS).map(([k, v]) => [k, { use: v.use, slab_m: [v.slab.w, v.slab.d], props: v.props.map((p) => p.id) }])),
    props: Object.fromEntries(Object.entries(D.PROPS).map(([k, v]) => [k, v.hold ? "hand prop (hold: { r: ... })" : v.use])),
    poses: Object.fromEntries(Object.entries(D.POSES).map(([k, v]) => [k, v.use])), gaits: D.GAITS,
    cam_presets: Object.fromEntries(Object.entries(D.CAM_PRESETS).map(([k, v]) => [k, `az ${v.az} el ${v.el} dist ${v.dist} fov ${v.fov}`])), cam_moves: Object.keys(D.CAM_MOVES), fx: D.FX,
    outfits: D.OUTFITS, hair_styles: D.HAIR, quality: Object.keys(D.QUALITY), limits: D.LIMITS,
    time_spec: "number = seconds from the shot start | \"@key\" line start | \"@key:word\" when that word is spoken | suffix +0.3 / -0.2",
  };
}
// genhaha:75737766697d
