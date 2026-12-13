// cinematic-wall sync: check scene.js (+ captions.js) with the SAME code the page runs, and write the <section data-shot> list of index.html.
//   cinematic-wall sync [--project <dir>]           check, then write one section per shot of captions.js (times from captions.js; the voice step retimes them)
//   cinematic-wall sync --lint [--project <dir>]    check only, nothing written (exit 1 on errors)
//   cinematic-wall sync --plan [--project <dir>]    also list every camera key (automatic when scene.js has no `shots`)
//   cinematic-wall sync --catalog                   every key, item type, colour, look and the time syntax
// scene.js must be ONE statement `const SCENE = { ... }` of plain data. Every error names the item and the valid choices ("did you mean").
import fs from "node:fs";
import path from "node:path";
import { parseArgs, projectDir, loadCaptions, loadTiming } from "./lib/common.mjs";
import { lintProject, printIssues, catalog, planProject } from "./lib/cw.mjs";

export async function lint(root) {
  let caps = [];
  try { caps = loadCaptions(root) || []; } catch {}
  const r = await lintProject(root, caps);
  const capShots = {}; for (const c of caps) { const s = (capShots[c.shot] ||= { s: 1e9, e: 0 }); s.s = Math.min(s.s, c.start); s.e = Math.max(s.e, c.end); }
  return { ...r, capShots };
}

export async function run(argv) {
  const args = parseArgs(argv);
  if (args.catalog) { console.log(await catalog()); return 0; }
  const root = projectDir(args);
  const r = await lint(root);
  const cl = r.S ? (Array.isArray(r.S.clusters) ? r.S.clusters : Object.values(r.S.clusters || {})) : [];
  console.log(`${r.errors.length ? "✗" : "✓"} scene.js: ${cl.length} clusters · ${cl.reduce((n, c) => n + (c.items || []).length, 0)} items · ${r.errors.length} errors`);
  printIssues(r.errors, "✗");
  printIssues(r.warnings || [], "!");
  if (r.errors.length) { console.error("stopped: fix the errors above"); return 1; }
  if (args.plan || args.lint) {
    try {
      const caps = loadCaptions(root) || [], plan = planProject(root, caps);
      console.log(`  camera: ${plan.shots.length} keys (${plan.shots.some((s) => s.auto) ? "automatic" : "written in scene.js"}) · ${plan.cues.length} sound cues · ${plan.duration.toFixed(1)} s`);
      if (args.plan) for (const s of plan.shots) console.log(`    ${String(s.at).padStart(8)}  ${s.wide ? "WIDE " + (s.wide === true ? "whole wall" : s.wide) : s.box ? "frame " + s.box.map((v) => Math.round(v)).join(",") : "on " + JSON.stringify(s.on)}`);
    } catch (e) { console.log(`  ⚠ plan: ${e.message}`); }
  }
  if (args.lint) return 0;

  const idx = path.join(root, "index.html");
  let html = fs.readFileSync(idx, "utf8");
  const voiced = !!loadTiming(root) && fs.existsSync(path.join(root, "assets/voice/voiceover.wav"));
  const old = {};
  if (voiced) for (const m of html.matchAll(/<section[^>]*data-shot="([^"]+)"[^>]*>/g)) old[m[1]] = { s: +(m[0].match(/data-start="([\d.]+)"/) || [])[1], d: +(m[0].match(/data-duration="([\d.]+)"/) || [])[1] };
  const ids = r.ids.length ? r.ids : ["main"];
  let t = 0;
  const rows = ids.map((id, i) => {
    const cs = r.capShots[id], next = r.capShots[ids[i + 1]];
    const start = old[id] ? old[id].s : i === 0 ? 0 : +((cs?.s ?? t) - 0.3).toFixed(2);
    const end = old[id] ? old[id].s + old[id].d : next ? next.s - 0.3 + 0.6 : (cs?.e ?? start + 4) + 1.8;
    t = end;
    return `      <section id="sc-${id}" class="clip" data-shot="${id}" data-start="${start}" data-duration="${(+(end - start)).toFixed(2)}" data-track-index="${i + 1}"></section>`;
  });
  const re = /( *<!-- cw:sections -->\n)[\s\S]*?( *<!-- \/cw:sections -->)/;
  if (!re.test(html)) throw new Error("index.html has no <!-- cw:sections --> markers");
  html = html.replace(re, `$1${rows.join("\n")}\n$2`);
  if (!voiced) {
    const total = +t.toFixed(2);
    for (const id of ["root", "stage", "captions", "chrome"]) html = html.replace(new RegExp(`(<div id="${id}"[^>]*data-duration=")[\\d.]+"`), `$1${total}"`);
    html = html.replace(/(<audio id="vo"[^>]*data-duration=")[\d.]+"/, `$1${total}"`);
  }
  if (args.silent) html = html.replace(/\s*<audio id="vo"[^>]*><\/audio>/, "");
  fs.writeFileSync(idx, html);
  console.log(`✓ ${ids.length} sections (${t.toFixed(2)} s): ${ids.join(", ")}`);
  return 0;
}
// genhaha:88aa269c9c45
