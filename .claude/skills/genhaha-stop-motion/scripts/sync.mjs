// stop-motion sync — lint scene.js (+ captions.js) and write the <section data-shot> clips of index.html (`stop-motion voice` retimes them afterwards).
//   stop-motion sync [--project <dir>]            lint, then write one section per shot of scene.js (times kept; new shots take their captions.js range)
//   stop-motion sync --silent                     no voice: shot times from the captions.js estimates, <audio> removed (set video.json "mode": "silent")
//   stop-motion sync --catalog [--compact]        every tabletop / light / piece (+ parameters) / camera move / transition name of the kit
//   stop-motion sync --lint path/scene.js         lint a scene file without a project (exit 1 on errors)
// The checks are the SAME code the page runs (engine/sm-validate.js); an error names the path, the valid values and a one-line fix.
// The other commands (voice, check, frames, render) run this first, quietly, so index.html always lists the shots of scene.js.
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { parseArgs, projectDir, TEMPLATE } from "./lib/common.mjs";

const KIT = ["sm-lib.js", "sm-pieces.js", "sm-validate.js"];
function load(files, extra = {}) {
  const win = { SMK: {}, ...extra };
  const ctx = vm.createContext({ window: win, module: undefined, console, Intl });
  for (const f of files) vm.runInContext(fs.readFileSync(f, "utf8"), ctx, { filename: f });
  return win;
}
// the project's own engine/ copy wins; fall back to the skill's template
const kitWin = (root) => load(KIT.map((f) => (root && fs.existsSync(path.join(root, "engine", f)) ? path.join(root, "engine", f) : path.join(TEMPLATE, "engine", f))));
const loadScene = (f) => load([f]).SM_SCENE;
const loadCaps = (f, timing) => {
  if (!f || !fs.existsSync(f)) return null;
  const w = { TTS_TIMING: null };
  if (timing && fs.existsSync(timing)) Object.assign(w, load([timing]));
  return load([f], { TTS_TIMING: w.TTS_TIMING }).CAPTIONS || null;
};
const shotIdsOf = (S) => (Array.isArray(S.shots) ? S.shots.map((s, i) => s.id || `s${i + 1}`) : Object.keys(S.shots || {}));

function lint(S, caps, label, root, quiet) {
  const V = kitWin(root).SMV;
  const iss = S ? V.validate(S, caps, null) : [{ level: "error", path: "SM_SCENE", msg: "scene.js did not set window.SM_SCENE", fix: 'window.SM_SCENE = { set: "desk", shots: [ … ] };' }];
  const err = iss.filter((i) => i.level === "error"), wn = iss.filter((i) => i.level === "warn");
  const n = S ? (Array.isArray(S.shots) ? S.shots.length : Object.keys(S.shots || {}).length) : 0;
  if (!quiet || err.length) {
    console.log(`${err.length ? "✗" : wn.length ? "⚠" : "✓"} ${label}: ${n} shots · ${err.length} errors · ${wn.length} warnings`);
    for (const i of iss) if (!quiet || i.level === "error") console.log(`  ${i.level === "error" ? "✗" : "⚠"} ${i.path}: ${i.msg}${i.fix ? `\n      fix: ${i.fix}` : ""}`);
  }
  return iss;
}

export function syncSections(root, { silent = false, quiet = false, force = false } = {}) {
  let S; try { S = loadScene(path.join(root, "scene.js")); } catch (e) { throw new Error(`scene.js cannot run: ${e.message} — it must be ONE assignment window.SM_SCENE = { … } with plain data`); }
  const caps = loadCaps(path.join(root, "captions.js"), path.join(root, "timing.js")) || [];
  const iss = lint(S, caps, "scene.js", root, quiet);
  if (iss.some((i) => i.level === "error") && !force) return { ok: false, issues: iss };
  const idx = path.join(root, "index.html");
  let html = fs.readFileSync(idx, "utf8");
  const old = {};
  for (const m of html.matchAll(/<section[^>]*data-shot="([^"]+)"[^>]*>/g)) old[m[1]] = { s: +(m[0].match(/data-start="([\d.]+)"/) || [])[1], d: +(m[0].match(/data-duration="([\d.]+)"/) || [])[1] };
  const capShots = {};
  for (const c of caps) { const r = (capShots[c.shot] ||= { s: 1e9, e: 0 }); r.s = Math.min(r.s, c.start); r.e = Math.max(r.e, c.end); }
  if (silent) for (const k of Object.keys(old)) delete old[k];
  const ids = shotIdsOf(S);
  let t = 0;
  const rows = ids.map((id, i) => {
    const sh = Array.isArray(S.shots) ? S.shots[i] : S.shots[id];
    const o = old[id] || (capShots[id] ? { s: capShots[id].s, d: +(capShots[id].e - capShots[id].s).toFixed(2) } : null);
    const start = o ? o.s : t, dur = o ? o.d : (sh?.dur ?? 4);
    t = Math.max(t, start + dur);
    return `      <section id="sc-${id}" class="clip" data-shot="${id}" data-start="${start}" data-duration="${dur}" data-track-index="${i + 1}"></section>`;
  });
  const re = /( *<!-- sm:sections -->\n)[\s\S]*?( *<!-- \/sm:sections -->)/;
  if (!re.test(html)) throw new Error("index.html has no <!-- sm:sections --> markers");
  const before = html;
  html = html.replace(re, `$1${rows.join("\n")}\n$2`);
  if (silent || !Object.keys(old).length) {
    const total = +(t + (silent ? 2.5 : 0.4)).toFixed(2);
    for (const id of ["root", "stage", "captions", "chrome"]) html = html.replace(new RegExp(`(<div id="${id}"[^>]*data-duration=")[\\d.]+"`), `$1${total}"`);
    html = html.replace(/(<audio id="vo"[^>]*data-duration=")[\d.]+"/, `$1${total}"`);
    if (silent) html = html.replace(/<audio id="vo"[^>]*><\/audio>\n?\s*/, "");
  }
  if (!silent && !/<audio id="vo"/.test(html) && fs.existsSync(path.join(root, "assets/voice/voiceover.wav"))) {
    const total = (html.match(/<div id="root"[^>]*data-duration="([\d.]+)"/) || [])[1] || t.toFixed(2);
    html = html.replace(/( *)<div id="captions"/, `$1<audio id="vo" src="assets/voice/voiceover.wav" data-start="0" data-duration="${total}" data-track-index="30" data-volume="1"></audio>\n$1<div id="captions"`);
  }
  if (html !== before) fs.writeFileSync(idx, html);
  if (!quiet) console.log(`✓ ${ids.length} sections (${t.toFixed(2)} s): ${ids.join(", ")}`);
  return { ok: true, issues: iss, ids, total: t };
}

export async function run(argv) {
  const args = parseArgs(argv);
  if (args.catalog) {
    const C = kitWin().SMV.catalog();
    if (args.compact) C.pieces = Object.fromEntries(Object.entries(C.pieces).map(([k, v]) => [k, Object.keys(v.params).join(" ")]));
    console.log(JSON.stringify(C, null, args.compact ? 0 : 1)); return 0;
  }
  if (args.lint) {
    const f = path.resolve(String(args.lint));
    let S; try { S = loadScene(f); } catch (e) { console.log(`✗ ${f}: cannot run — ${e.message}\n      fix: scene.js must be ONE assignment window.SM_SCENE = { … } with plain data`); return 1; }
    return lint(S, loadCaps(path.join(path.dirname(f), "captions.js")), f, null, false).some((i) => i.level === "error") ? 1 : 0;
  }
  const root = projectDir(args);
  const r = syncSections(root, { silent: !!args.silent, force: !!args.force });
  if (!r.ok) { console.error("stopped: fix the errors above (or --force)"); return 1; }
  return 0;
}
// genhaha:46f49f85f614
