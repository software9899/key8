// trading-explainer sync — lint scene.js (+ captions.js) and write the <section data-shot> clips of index.html from the captions.js shot ranges.
//   trading-explainer sync [--project <dir>] [--silent]   lint, then write sections (existing times kept; `voice` retimes them to the voice)
//                                                          --silent: no voice — times from the captions.js estimates, the <audio> tag removed, video.json mode "silent"
//   trading-explainer lint [--project <dir>]              lint only (kit/tx-check.mjs: validator + image files + data rows + simulated fills; exit 1 on errors)
//   trading-explainer catalog [--compact]                 every theme, palette, market, chart style, event, lesson card, diagram, panel preset, mascot name
// Errors name the exact path (events[4].price), what is wrong, a "did you mean" and a one-line fix. Finance-safety rules are part of the validator.
import fs from "node:fs";
import path from "node:path";
import { parseArgs, projectDir, config, writeJson } from "./lib/common.mjs";
import { txCheck, loadCaps, shotIds, catalog } from "./lib/tx.mjs";

export function lintProject(root, label = "scene.js") {
  const caps = loadCaps(root), ids = shotIds(caps), r = txCheck(root);
  console.log(`${r.errors.length || r.code ? "✗" : r.warnings.length ? "⚠" : "✓"} ${label}: ${ids.length} shots · ${r.errors.length} errors · ${r.warnings.length} warnings`);
  for (const l of r.lines) if (!/error\(s\), \d+ warning/.test(l)) console.log(`  ${l.startsWith("ERROR") ? "✗" : l.startsWith("warn") ? "⚠" : "·"} ${l.replace(/^(ERROR|warn)\s+/, "")}`);
  const span = {}; for (const c of caps) { const x = (span[c.shot] ||= { s: 1e9, e: 0 }); x.s = Math.min(x.s, c.start); x.e = Math.max(x.e, c.end); }
  for (const [id, x] of Object.entries(span)) if (x.e - x.s < 3) console.log(`  ⚠ shot ${id}: ${(x.e - x.s).toFixed(1)} s on screen (< 3 s; teaching clips read better at 6-10 s per idea) — merge the line into a neighbour`);
  const errors = r.errors.length || (r.code && !r.lines.length) ? Math.max(1, r.errors.length) : 0;
  return { caps, ids, errors: Array(errors).fill(0), warnings: r.warnings };
}

export async function runCatalog(argv) { const a = parseArgs(argv); console.log(JSON.stringify(catalog(), null, a.compact ? 0 : 1)); }
export async function runLint(argv) { const root = projectDir(parseArgs(argv)); return lintProject(root).errors.length ? 1 : 0; }

export async function run(argv) {
  const args = parseArgs(argv), root = projectDir(args);
  const { caps, errors, ids } = lintProject(root);
  if (errors.length && !args.force) throw new Error("stopped: fix the errors above (or --force)");
  const idx = path.join(root, "index.html");
  let html = fs.readFileSync(idx, "utf8");
  const old = {}; for (const m of html.matchAll(/<section[^>]*data-shot="([^"]+)"[^>]*>/g)) old[m[1]] = { s: +(m[0].match(/data-start="([\d.]+)"/) || [])[1], d: +(m[0].match(/data-duration="([\d.]+)"/) || [])[1] };
  const capShots = {}; for (const c of caps) { const r = (capShots[c.shot] ||= { s: 1e9, e: 0 }); r.s = Math.min(r.s, c.start); r.e = Math.max(r.e, c.end); }
  if (args.silent) for (const k of Object.keys(old)) delete old[k];
  let t = 0;
  const rows = ids.map((id, i) => {
    const o = old[id] || (capShots[id] ? { s: i === 0 ? 0 : +(capShots[id].s - 0.3).toFixed(2), d: +(capShots[id].e - capShots[id].s + (i === 0 ? capShots[id].s : 0.3) + 0.6).toFixed(2) } : null);
    const start = o ? o.s : t, dur = o ? o.d : 4; t = Math.max(t, start + dur);
    return `      <section id="sc-${id}" class="clip" data-shot="${id}" data-start="${start}" data-duration="${dur}" data-track-index="${(i % 2) + 1}"></section>`;
  });
  const re = /( *<!-- tx:sections -->\n)[\s\S]*?( *<!-- \/tx:sections -->)/;
  if (!re.test(html)) throw new Error("index.html has no <!-- tx:sections --> markers");
  html = html.replace(re, `$1${rows.join("\n")}\n$2`);
  if (args.silent || !Object.keys(old).length) {
    const total = +((caps.length ? caps[caps.length - 1].end : t) + (args.silent ? 2.2 : 1.6)).toFixed(2);
    for (const id of ["root", "stage", "captions", "chrome", "mascot"]) html = html.replace(new RegExp(`(<div id="${id}"[^>]*data-duration=")[\\d.]+"`), `$1${total}"`);
    html = html.replace(/(<audio id="vo"[^>]*data-duration=")[\d.]+"/, `$1${total}"`);
    if (args.silent) html = html.replace(/<audio id="vo"[^>]*><\/audio>\n?\s*/, "");
  }
  if (!args.silent && !/<audio id="vo"/.test(html) && fs.existsSync(path.join(root, "assets/voice/voiceover.wav"))) {
    const total = (html.match(/<div id="root"[^>]*data-duration="([\d.]+)"/) || [])[1] || t.toFixed(2);
    html = html.replace(/( *)<div id="captions"/, `$1<audio id="vo" src="assets/voice/voiceover.wav" data-start="0" data-duration="${total}" data-track-index="30" data-volume="1"></audio>\n$1<div id="captions"`);
  }
  fs.writeFileSync(idx, html);
  if (args.silent) { const cfg = config(root); cfg.mode = "silent"; cfg.music = { ...(cfg.music || {}), level: cfg.music?.level >= 0.3 ? cfg.music.level : 0.5 }; writeJson(path.join(root, "video.json"), cfg); }
  console.log(`✓ ${ids.length} shots (${t.toFixed(2)} s): ${ids.join(", ")}${args.silent ? " · silent clip (no voice)" : ""}`);
}
// genhaha:9a081f76eea2
