// line-graph sync — lint scene.js against captions.js (+ timing.js), write the <section data-shot> list of index.html from the captions.js shots,
// and write assets/film.js with one soft SFX cue per milestone landing (scene.sfx.land). Errors name the path, say what is wrong and give a one-line fix.
//   line-graph sync [--project <dir>] [--json]       run it after editing captions.js / scene.js, and again after `line-graph voice`
//   line-graph catalog                                themes / kinds / intros / payoffs / icons / fields as JSON (to read when writing a scene)
// Exit 1 when there is any error. Warnings (too wide text, a missing source, > 6.5 s on one segment …) do not stop anything.
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { parseArgs, projectDir, TEMPLATE, config, dims } from "./lib/common.mjs";

const run_ = (files, win = {}) => { const ctx = { window: win, console, module: undefined }; for (const f of files) if (f && fs.existsSync(f)) vm.runInNewContext(fs.readFileSync(f, "utf8"), ctx, { filename: f }); return win; };

export function lint(root) {
  const eng = path.join(root, fs.existsSync(path.join(root, "engine/lg-core.js")) ? "engine" : path.relative(root, path.join(TEMPLATE, "engine")));
  const win = run_([path.join(eng, "lg-core.js"), path.join(eng, "lg-icons.js")]);
  const schemaFile = path.join(eng, "schema.json"), schema = fs.existsSync(schemaFile) ? JSON.parse(fs.readFileSync(schemaFile, "utf8")) : null;
  win.LGC.setWide(dims(root).w > dims(root).h);   // the layout limits (title / label widths) follow the project frame
  const cw = run_([path.join(root, "timing.js"), path.join(root, "captions.js")]);
  let scene; try { scene = run_([path.join(root, "scene.js")]).LG_SCENE; } catch (e) { return { win, errors: [{ path: "scene.js", msg: `does not parse: ${e.message}`, fix: "fix the JS syntax: one object literal  window.LG_SCENE = { … };" }], warnings: [] }; }
  if (!scene) return { win, errors: [{ path: "scene.js", msg: "does not set window.LG_SCENE", fix: "write  window.LG_SCENE = { … };" }], warnings: [] };
  const CAP = cw.CAPTIONS || [], TT = cw.TTS_TIMING || null;
  const total = TT && TT.duration ? TT.duration : CAP.length ? Math.max(...CAP.map((c) => c.end)) + 1 : 30;
  const r = win.LGC.check(scene, CAP, TT, total, schema);
  // honesty checks that the engine cannot know
  const src = String(scene.source || "");
  if (/TODO|สมมติ|fake|dummy|placeholder/i.test(src)) r.warnings.push({ path: "source", msg: `"${src}" marks this data as a placeholder`, fix: "replace the numbers with real data and write its real source (ที่มา: …) before publishing" });
  if (/https?:\/\//i.test(src)) r.warnings.push({ path: "source", msg: "the source line contains a web address", fix: "write the dataset name and code instead (World Bank WDI · SP.DYN.TFRT.IN); put the URL in video.json story.source_url" });
  return { win, scene, CAP, TT, total, ...r };
}

export function syncProject(root, { quiet = false, json = false } = {}) {
  const L = lint(root);
  if (json) console.log(JSON.stringify({ ok: !L.errors.length, errors: L.errors, warnings: L.warnings }, null, 1));
  else if (!quiet || L.errors.length) {
    console.log(`${L.errors.length ? "✗" : L.warnings.length ? "⚠" : "✓"} scene.js  ${L.errors.length} error(s), ${L.warnings.length} warning(s)`);
    for (const e of L.errors) console.log(`  ✗ ${e.path}: ${e.msg}\n      fix: ${e.fix}`);
    for (const w of L.warnings) console.log(`  ⚠ ${w.path}: ${w.msg}\n      fix: ${w.fix}`);
  }
  if (L.errors.length) return { ok: false, L };
  // ---- sections: one per captions.js shot (times kept if the section exists; else the captions.js range) ----
  const idx = path.join(root, "index.html");
  let html = fs.readFileSync(idx, "utf8");
  const old = {}; for (const m of html.matchAll(/<section[^>]*data-shot="([^"]+)"[^>]*>/g)) old[m[1]] = { s: +(m[0].match(/data-start="([\d.]+)"/) || [])[1], d: +(m[0].match(/data-duration="([\d.]+)"/) || [])[1] };
  const shots = []; for (const c of L.CAP) { let s = shots.find((x) => x.id === c.shot); if (!s) shots.push((s = { id: c.shot, s: c.start, e: c.end })); s.e = Math.max(s.e, c.end); }
  const rows = shots.map((s, i) => { const o = L.TT && old[s.id] ? old[s.id] : { s: +s.s.toFixed(2), d: +(s.e - s.s).toFixed(2) }; return `      <section id="sc-${s.id}" class="clip" data-shot="${s.id}" data-start="${o.s}" data-duration="${o.d}" data-track-index="${i + 1}"></section>`; });
  const re = /( *<!-- lg:sections -->\n)[\s\S]*?( *<!-- \/lg:sections -->)/;
  if (!re.test(html)) throw new Error("index.html has no <!-- lg:sections --> markers: copy them from the skill's template/index.html");
  html = html.replace(re, `$1${rows.join("\n")}\n$2`);
  if (!L.TT) {   // no voice yet / silent clip: the length is the last shot end + 1 s
    const total = +(Math.max(...shots.map((s) => s.e)) + 1).toFixed(2);
    for (const id of ["root", "stage", "vo"]) { const m = html.match(new RegExp(`<[a-z]+\\b[^>]*\\sid="${id}"[^>]*>`)); if (m) html = html.replace(m[0], m[0].replace(/data-duration="[\d.]+"/, `data-duration="${total}"`)); }
  }
  fs.writeFileSync(idx, html);
  // ---- landing cues → assets/film.js (read by `line-graph sfx` / render) ----
  const S = L.S, land = S.sfx && S.sfx.land, MS = L.plan.filter((p) => p.i != null);
  const film = path.join(root, "assets", "film.js");
  if (land) {
    const cues = MS.map((p) => ({ t: +p.e.toFixed(3), name: land, mul: S.sfx.mul ?? 0.5, why: `land ${L.win.LGC.xLabel(S, p.i)}` }));
    fs.mkdirSync(path.dirname(film), { recursive: true });
    fs.writeFileSync(film, `// written by line-graph sync: one cue per milestone landing (scene.sfx)\nwindow.FILM = window.FILM || {};\nwindow.FILM.sfx = ${JSON.stringify(cues)};\n`);
  } else fs.rmSync(film, { force: true });
  if (!quiet && !json) {
    console.log(`✓ ${shots.length} sections: ${shots.map((s) => s.id).join(", ")} · theme ${S.theme} · kind ${S.kind} · intro ${S.intro.mode} · payoff ${S.payoff.mode} · seed ${S.seed || 1}`);
    for (const p of L.plan) console.log(`  ${p.shot.padEnd(6)} ${p.i == null ? "hold".padEnd(12) : ("→ " + L.win.LGC.xLabel(S, p.i, true)).padEnd(12)} draw ${p.s.toFixed(2)}–${p.e.toFixed(2)} s`);
    console.log(land ? `  sfx: ${MS.length} × ${land} (landings) → assets/film.js${L.TT ? "" : " (times come from the captions.js estimates until you run the voice)"}` : "  sfx: none (scene.sfx.land not set)");
  }
  return { ok: true, L };
}

export async function run(argv) {
  const args = parseArgs(argv);
  if (args._[0] === "catalog" || args.catalog) {
    const s = JSON.parse(fs.readFileSync(path.join(TEMPLATE, "engine/schema.json"), "utf8"));
    console.log(JSON.stringify({ style: s.name, symbol: s.symbol, required: s.required, enums: s.enums, recipes: s.recipes, fields: s.fields, times: s.times }, null, 1));
    return 0;
  }
  const root = projectDir(args);
  return syncProject(root, { json: !!args.json }).ok ? 0 : 1;
}
// genhaha:8a12695c43f7
