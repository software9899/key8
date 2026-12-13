// diorama-3d sync: check scene.js (+ captions.js) with the SAME code the page runs, and write the <section data-shot> list of index.html.
//   diorama-3d sync [--project <dir>]           lint, then write one section per shot (times from captions.js; the voice step retimes them)
//   diorama-3d sync --silent                    no voice: times from each shot's `dur` (default 4 s), the <audio> tag is removed, #root length = sum of the shots
//   diorama-3d sync --lint [--project <dir>]    lint only, nothing written (exit 1 on errors)
//   diorama-3d sync --catalog [--compact]       every set, prop, pose, gait, palette, mood, camera preset / move and effect (JSON)
// scene.js must be ONE statement `const SCENE = { ... }` of plain data (no functions); shots is an object keyed by the shot ids of captions.js.
// Every error names the path (shots.kid.actors[0].pose), what is wrong, the valid names and a one-line fix ("did you mean").
import fs from "node:fs";
import path from "node:path";
import { parseArgs, projectDir, loadCaptions } from "./lib/common.mjs";
import { lintProject, printIssues, catalog, loadScene } from "./lib/dio.mjs";

export async function lint(root) {
  let caps = [];
  try { caps = loadCaptions(root) || []; } catch {}
  const html = fs.readFileSync(path.join(root, "index.html"), "utf8");
  // shot starts as they will be written: first shot 0, the others at the first line of the shot minus 0.3 s, as the voice step does (the cut happens a hair before the line is heard)
  const capShots = {}; for (const c of caps) { const r = (capShots[c.shot] ||= { s: 1e9, e: 0 }); r.s = Math.min(r.s, c.start); r.e = Math.max(r.e, c.end); }
  let ids = []; try { ids = Object.keys(loadScene(path.join(root, "scene.js")).shots || {}); } catch {}
  const starts = {}; ids.forEach((id, i) => { starts[id] = i === 0 ? 0 : +((capShots[id]?.s ?? 0) - 0.3).toFixed(2); });
  const r = await lintProject(root, caps, { starts });
  const capIds = [...new Set(caps.map((c) => c.shot))];
  for (const id of capIds) if (r.ids.length && !r.ids.includes(id)) r.errors.push({ path: `captions.js shot "${id}"`, msg: "has no shot with that id in scene.js", fix: `add shots.${id} to scene.js, or remove the line` });
  if (capIds.length && r.ids.length && r.ids.filter((id) => capIds.includes(id)).join() !== capIds.filter((id) => r.ids.includes(id)).join()) r.warnings.push({ path: "shots", msg: "scene.js shots are not in captions.js order", fix: `order: ${capIds.join(", ")}` });
  return { ...r, capShots, starts, html };
}

export async function run(argv) {
  const args = parseArgs(argv);
  if (args.catalog) { console.log(JSON.stringify(await catalog(), null, args.compact ? 0 : 1)); return 0; }
  const root = projectDir(args);
  const r = await lint(root);
  console.log(`${r.errors.length ? "✗" : r.warnings.length ? "⚠" : "✓"} scene.js: ${r.ids.length} shots · ${r.errors.length} errors · ${r.warnings.length} warnings`);
  printIssues(r.errors, "✗"); printIssues(r.warnings, "⚠");
  if (r.errors.length) { console.error("stopped: fix the errors above"); return 1; }
  if (args.lint) return 0;

  const idx = path.join(root, "index.html");
  let html = fs.readFileSync(idx, "utf8");
  const voiced = !args.silent && fs.existsSync(path.join(root, "assets/voice/voiceover.wav"));
  const old = {};
  if (voiced) for (const m of html.matchAll(/<section[^>]*data-shot="([^"]+)"[^>]*>/g)) old[m[1]] = { s: +(m[0].match(/data-start="([\d.]+)"/) || [])[1], d: +(m[0].match(/data-duration="([\d.]+)"/) || [])[1] };
  const shotOf = (id) => r.S.shots[id] || {};
  let t = 0;
  const rows = r.ids.map((id, i) => {
    const est = !args.silent && r.capShots[id] ? { s: r.starts[id], d: 0 } : null;
    const o = old[id] || est;
    const start = +(o ? o.s : t).toFixed(2);
    const next = r.ids[i + 1], endEst = next && r.capShots[next] && !args.silent ? r.starts[next] : null;
    const lastEnd = !next && r.capShots[id] && !args.silent ? r.capShots[id].e + 0.6 : null;
    const dur = +(old[id] ? old[id].d : endEst != null ? endEst - start : lastEnd != null ? lastEnd - start : (shotOf(id).dur ?? 4)).toFixed(2);
    t = start + dur;
    return `      <section id="sc-${id}" class="clip" data-shot="${id}" data-start="${start}" data-duration="${dur}" data-track-index="${i + 1}"></section>`;
  });
  const re = /( *<!-- dio:sections -->\n)[\s\S]*?( *<!-- \/dio:sections -->)/;
  if (!re.test(html)) throw new Error("index.html has no <!-- dio:sections --> markers");
  html = html.replace(re, `$1${rows.join("\n")}\n$2`);
  if (!voiced) {
    const total = +(t + (args.silent ? 0.6 : 0.4)).toFixed(2);
    for (const id of ["root", "stage", "captions"]) html = html.replace(new RegExp(`(<div id="${id}"[^>]*data-duration=")[\\d.]+"`), `$1${total}"`);
    html = html.replace(/(<audio id="vo"[^>]*data-duration=")[\d.]+"/, `$1${total}"`);
  }
  if (args.silent) html = html.replace(/\s*<audio id="vo"[^>]*><\/audio>/, "");
  fs.writeFileSync(idx, html);
  console.log(`✓ ${r.ids.length} sections (${t.toFixed(2)} s): ${r.ids.join(", ")}${args.silent ? " · silent: set video.json mode to \"silent\"" : ""}`);
  return 0;
}
// genhaha:75737766697d
