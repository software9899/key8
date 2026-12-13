// ascii-3d sync — check scene.js (+ captions.js) with the SAME code the page runs, and write the <section data-shot> list of index.html.
//   ascii-3d sync [--project <dir>]            lint, then write one section per shot (times from captions.js; existing voice times are kept)
//   ascii-3d sync --silent                     no voice: times from each shot's `dur` (default 4 s), the <audio> tag is removed, #root length = sum of the shots
//   ascii-3d sync --lint [--project <dir>]     lint only, nothing written (exit 1 on errors)
//   ascii-3d sync --catalog                    print every set / object kind / model / cam preset / event / ui / palette / ramp name (JSON)
// scene.js must be ONE statement `const SCENE = { … }` with plain data (no functions). The checks are engine/ax-validate.js, the very code the page
// runs (an error there is a red card in the picture), so a clean lint here means a clean page.
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { parseArgs, projectDir, TEMPLATE } from "./lib/common.mjs";

function context(engine) {
  const win = {}, ctx = vm.createContext({ window: win, module: undefined, console, Intl });
  for (const f of ["ax-schema.js", "ax-validate.js"]) vm.runInContext(fs.readFileSync(path.join(engine, f), "utf8"), ctx, { filename: f });
  return { ctx, win };
}
function loadScene(ctx, file) { return vm.runInContext(fs.readFileSync(file, "utf8") + "\n;(typeof SCENE !== 'undefined' ? SCENE : window.SCENE)", ctx, { filename: file }); }
function loadCaps(file, timing) {
  if (!fs.existsSync(file)) return [];
  const w = { TTS_TIMING: null }, ctx = vm.createContext({ window: w, module: undefined, console });
  if (timing && fs.existsSync(timing)) vm.runInContext(fs.readFileSync(timing, "utf8"), ctx);
  vm.runInContext(fs.readFileSync(file, "utf8"), ctx, { filename: file });
  return w.CAPTIONS || [];
}
const shotIdsOf = (S) => (Array.isArray(S.shots) ? S.shots.map((s, i) => s.id || `s${i + 1}`) : Object.keys(S.shots || {}));

export function lint(root) {
  const engine = fs.existsSync(path.join(root, "engine/ax-validate.js")) ? path.join(root, "engine") : path.join(TEMPLATE, "engine");
  const { ctx, win } = context(engine);
  let S; try { S = loadScene(ctx, path.join(root, "scene.js")); } catch (e) { return { S: null, ids: [], iss: [{ level: "error", path: "scene.js", msg: `cannot run: ${e.message}`, fix: "scene.js must be ONE statement const SCENE = { … } with plain data" }] }; }
  const caps = loadCaps(path.join(root, "captions.js"), path.join(root, "timing.js")), ids = shotIdsOf(S);
  const iss = win.AXV.validate(S, caps, ids);
  const capShots = [...new Set(caps.map((c) => c.shot))];
  for (const id of capShots) if (!ids.includes(id)) iss.push({ level: "error", path: `shots.${id}`, msg: `captions.js shot "${id}" has no scene data`, fix: `add shots.${id} to scene.js` });
  if (capShots.length && capShots.join() !== ids.filter((id) => capShots.includes(id)).join()) iss.push({ level: "warn", path: "shots", msg: "scene.js shots are not in captions.js order", fix: `order: ${capShots.join(", ")}` });
  for (const id of ids) if (caps.length && !capShots.includes(id)) { const sh = Array.isArray(S.shots) ? S.shots.find((s) => s.id === id) : S.shots[id]; if (sh && sh.dur == null) iss.push({ level: "warn", path: `shots.${id}`, msg: "no captions.js line for this shot, timed from dur (4 s)", fix: "add dur: 3.5 (silent shot) or a captions line" }); }
  return { S, ids, iss, caps };
}

export async function run(argv) {
  const args = parseArgs(argv);
  if (args.catalog) {
    const { win } = context(path.join(TEMPLATE, "engine"));
    console.log(JSON.stringify({ ...win.AX_SCHEMA, timeSpec: "number = s from shot start | \"@key\" | \"@key:word\" | \"@key.end\" | \"end-0.4\" | \"40%\" | + \"+0.3\"" }, null, args.compact ? 0 : 1));
    return 0;
  }
  const root = projectDir(args);
  const { S, ids, iss, caps } = lint(root);
  const err = iss.filter((i) => i.level === "error"), wn = iss.filter((i) => i.level === "warn");
  console.log(`${err.length ? "✗" : wn.length ? "⚠" : "✓"} scene.js: ${ids.length} shots · ${err.length} errors · ${wn.length} warnings`);
  for (const i of iss) console.log(`  ${i.level === "error" ? "✗" : "⚠"} ${i.path}: ${i.msg}${i.fix ? `\n      fix: ${i.fix}` : ""}`);
  if (err.length) { console.error("stopped: fix the errors above"); return 1; }
  if (args.lint) return 0;

  const idx = path.join(root, "index.html");
  let html = fs.readFileSync(idx, "utf8");
  const voiced = !args.silent && fs.existsSync(path.join(root, "assets/voice/voiceover.wav"));
  const old = {};
  if (voiced) for (const m of html.matchAll(/<section[^>]*data-shot="([^"]+)"[^>]*>/g)) old[m[1]] = { s: +(m[0].match(/data-start="([\d.]+)"/) || [])[1], d: +(m[0].match(/data-duration="([\d.]+)"/) || [])[1] };
  const capShots = {}; for (const c of caps) { const r = (capShots[c.shot] ||= { s: 1e9, e: 0 }); r.s = Math.min(r.s, c.start); r.e = Math.max(r.e, c.end); }
  const shotOf = (id) => (Array.isArray(S.shots) ? S.shots.find((s) => s.id === id) : S.shots[id]) || {};
  let t = 0;
  const rows = ids.map((id, i) => {
    const sh = shotOf(id), o = old[id] || (!args.silent && capShots[id] ? { s: Math.min(t, capShots[id].s), d: +(capShots[id].e - Math.min(t, capShots[id].s)).toFixed(2) } : null);
    const start = +(o ? o.s : t).toFixed(2), dur = +(o ? o.d : (sh.dur ?? 4)).toFixed(2); t = start + dur;
    return `      <section id="sc-${id}" class="clip" data-shot="${id}" data-start="${start}" data-duration="${dur}" data-track-index="${i + 1}"></section>`;
  });
  const re = /( *<!-- ax:sections -->\n)[\s\S]*?( *<!-- \/ax:sections -->)/;
  if (!re.test(html)) throw new Error("index.html has no <!-- ax:sections --> markers");
  html = html.replace(re, `$1${rows.join("\n")}\n$2`);
  if (!voiced) {
    const total = +(t + (args.silent ? 0.6 : 0.4)).toFixed(2);
    for (const id of ["root", "stage"]) html = html.replace(new RegExp(`(<div id="${id}"[^>]*data-duration=")[\\d.]+"`), `$1${total}"`);
    html = html.replace(/(<audio id="vo"[^>]*data-duration=")[\d.]+"/, `$1${total}"`);
  }
  if (args.silent) html = html.replace(/\s*<audio id="vo"[^>]*><\/audio>/, "");
  fs.writeFileSync(idx, html);
  console.log(`✓ ${ids.length} sections (${t.toFixed(2)} s): ${ids.join(", ")}${args.silent ? " · silent: set video.json mode to \"silent\"" : ""}`);
  return 0;
}
// genhaha:7522acb5ce63
