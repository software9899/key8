// The cinematic-wall kit used from Node: the SAME cw-plan.js + cw-validate.js the page runs, so `sync`, `check` and `sfx` see exactly what the page sees.
// The kit is loaded from the project folder when it has one (a project carries its own copy), else from template/kit.
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { TEMPLATE, loadTiming, dims } from "./common.mjs";

export const kitDir = (root) => (root && fs.existsSync(path.join(root, "cw-plan.js")) ? root : path.join(TEMPLATE, "kit"));

// a sandbox that looks like the page: window === global; the kit files define window.CWPLAN / CWV / CW_WORLD
export function loadKit(root) {
  const ctx = { console }; ctx.window = ctx; vm.createContext(ctx);
  for (const f of ["cw-world.js", "cw-plan.js", "cw-validate.js"]) vm.runInContext(fs.readFileSync(path.join(kitDir(root), f), "utf8"), ctx, { filename: f });
  return ctx;
}

// scene.js is ONE statement `const SCENE = { ... }` of plain data: evaluated in an empty sandbox
export function loadScene(file) {
  const src = fs.readFileSync(file, "utf8");
  return vm.runInNewContext(src + "\n;(typeof SCENE !== 'undefined' ? SCENE : undefined)", Object.create(null), { filename: file, timeout: 2000 });
}
export const dataOnly = (file) => !/\bfunction\b|=>|\bclass\b|\bimport\b|\beval\b|\bfetch\b/.test(fs.readFileSync(file, "utf8").replace(/\/\/.*$/gm, "").replace(/\/\*[\s\S]*?\*\//g, ""));

// <section data-shot> start times of index.html
export function sectionStarts(root) {
  const html = fs.readFileSync(path.join(root, "index.html"), "utf8"), out = {};
  for (const m of html.matchAll(/<section\b[^>]*data-shot="([^"]+)"[^>]*>/g)) out[m[1]] = +(m[0].match(/data-start="([\d.]+)"/) || [])[1];
  return out;
}

// image size from the file header (JPEG SOF / PNG IHDR / WebP), for the same layout the page computes from the loaded images
export function imageSize(file) {
  if (/\.svg$/i.test(file)) {   // add_svg / hand-written: width + height, else the viewBox of the root <svg>
    const root = (fs.readFileSync(file, "utf8").match(/<svg\b[^>]*>/i) || [""])[0], num = (n) => { const m = root.match(new RegExp(`\\s${n}="([\\d.]+)(?:px)?"`)); return m ? +m[1] : null; };
    const vb = (root.match(/viewBox="([^"]+)"/) || [])[1], v = vb ? vb.trim().split(/[\s,]+/).map(Number) : null;
    const w = num("width") || (v && v[2]), h = num("height") || (v && v[3]);
    return w > 0 && h > 0 ? [w, h] : null;
  }
  const b = fs.readFileSync(file);
  if (b[0] === 0x89 && b[1] === 0x50) return [b.readUInt32BE(16), b.readUInt32BE(20)];
  if (b.toString("ascii", 0, 4) === "RIFF") { if (b.toString("ascii", 12, 16) === "VP8X") return [1 + b.readUIntLE(24, 3), 1 + b.readUIntLE(27, 3)]; return [b.readUInt16LE(26) & 0x3fff, b.readUInt16LE(28) & 0x3fff]; }
  for (let i = 2; i < b.length;) { if (b[i] !== 0xff) { i++; continue; } const m = b[i + 1], len = b.readUInt16BE(i + 2); if (m >= 0xc0 && m <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(m)) return [b.readUInt16BE(i + 7), b.readUInt16BE(i + 5)]; i += 2 + len; }
  return null;
}

// lint a project: { S, caps, errors, warnings, ids } — errors as { path, msg, fix }; never prints
export async function lintProject(root, caps) {
  const file = path.join(root, "scene.js"), errors = [], warnings = [];
  let S;
  try { S = loadScene(file); } catch (e) { return { S: null, caps, ids: [], errors: [{ path: "scene.js", msg: `cannot run: ${e.message}`, fix: "scene.js must be ONE statement: const SCENE = { ... } with plain data" }], warnings }; }
  if (!S) return { S, caps, ids: [], errors: [{ path: "scene.js", msg: "no SCENE found", fix: "scene.js must be ONE statement: const SCENE = { ... }" }], warnings };
  if (!dataOnly(file)) errors.push({ path: "scene.js", msg: "scene.js contains code (function, =>, class, import, eval or fetch): it must be plain data", fix: "write items as data; the kit draws them" });
  const K = loadKit(root), T = loadTiming(root);
  for (const m of K.CWV.validate(S, caps || [], T)) errors.push({ path: "scene.js", msg: m });
  for (const c of K.CWPLAN.clusters(S)) for (const it of [...(c.items || []), ...(c.backdrop && typeof c.backdrop === "object" ? [Object.assign({ type: "art", id: "backdrop" }, c.backdrop)] : [])]) if (it.type === "art" && typeof it.src === "string" && it.src && !fs.existsSync(path.join(root, it.src))) errors.push({ path: `scene.js ${c.id || "cluster"} ${it.id || it.src}`, msg: `art file not found: ${it.src}`, fix: "draw it (MCP add_svg) or save the .svg / .png as assets/user/<name>.svg and use that path" });
  for (const c of K.CWPLAN.clusters(S)) for (const it of c.items || []) if (it.type === "photo" && it.src && !fs.existsSync(path.join(root, it.src))) errors.push({ path: `scene.js ${c.id || "cluster"} ${it.id || it.src}`, msg: `photo file not found: ${it.src}`, fix: "put the picture in assets/photos/ and use that path" });
  if (K.CWV.warnings) for (const m of K.CWV.warnings(S)) warnings.push({ path: "scene.js", msg: m });   // design warnings (small stamp, long big text, ...): the scene still renders
  const ids = [...new Set((caps || []).map((c) => c.shot))];
  return { S, caps, ids, errors, warnings };
}

// the film plan exactly as the page computes it (camera, items, sound cues)
export function planProject(root, caps) {
  const K = loadKit(root), S = loadScene(path.join(root, "scene.js")), T = loadTiming(root), D = dims(root);
  const aspects = {};
  for (const c of K.CWPLAN.clusters(S)) for (const it of [...(c.items || []), ...(c.backdrop ? [c.backdrop] : [])]) if ((it.type === "photo" || it.type === "art" || it === c.backdrop) && typeof it.src === "string") { const f = path.join(root, it.src); if (fs.existsSync(f)) { const d = imageSize(f); if (d) aspects[it.src] = d[0] / d[1]; } }
  const TL = K.CWPLAN.timeline(caps || [], T);
  return K.CWPLAN.plan(S, TL, aspects, { W: D.w, H: D.h, presenter: S.presenter || "none" });
}

// engine cue kinds → this skill's synthesized sounds (scripts/sfx.mjs SOUNDS) and a gain factor
export const CUE_SOUNDS = { pop: ["pop", 1], slide: ["page_turn", 0.8], whoosh: ["whoosh", 1.2], marker: ["pen_scratch", 1], pencil: ["pen_scratch", 0.9], stamp: ["thud", 1.2],
  impact: ["boom", 0.8], ticks: ["clock_tick", 0.9], shimmer: ["sparkle", 0.8], riser: ["riser", 1], boom: ["boom", 1] };

export function printIssues(issues, mark, log = console.log) {
  for (const i of issues) log(`  ${mark} ${i.path}: ${i.msg}${i.fix ? `\n      fix: ${i.fix}` : ""}`);
}
export async function catalog() {
  const K = loadKit(null);
  return K.CWV.catalog();
}
// genhaha:88aa269c9c45
