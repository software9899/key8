// line-graph new <slug> — scaffold a project into ./videos/<YYYY-MM-DD-HHMM>_<slug>/ (in the current directory).
//   line-graph new fertility --title "…"                      the working ~27 s demo (Thai fertility 1960-2024 vs world, World Bank data, narrated)
//   line-graph new net --example internet --title "…"          other worked examples: fertility (default) · internet (light, line) · rain (neon, bars, months)
//   line-graph new my-story --blank --title "…" [--lang en]    a 3-shot skeleton to write your own story into (REAL data + source required)
//   options: [--aspect 16:9|9:16 (default 9:16; 16:9 = 1920x1080 YouTube / TV, the chart is re-flowed for the wide frame)] [--silent] no narrator (picture + music + SFX; length comes from the shot times in captions.js) · [--dir videos] [--rate 14.4] [--voice <edge voice>] [--lang th|en]
// The project gets: index.html (the shell) · captions.js (the script) · scene.js (the chart as DATA) · video.json · timing.js · data/ (the numbers + their source, for the demos) ·
//                   engine/ (lg-core / lg-kit / lg-intros / lg-icons, do not edit) · vendor/ (GSAP, local) · look.css · assets/fonts (Kanit, SIL OFL).
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { parseArgs, TEMPLATE } from "./lib/common.mjs";
import { syncProject } from "./sync.mjs";

export const ASPECTS = { "16:9": { w: 1920, h: 1080, res: "landscape" }, "9:16": { w: 1080, h: 1920, res: "portrait" } };
export const parseAspect = (v) => {
  const s = String(v ?? "9:16").trim().toLowerCase().replace(/[x×/]/, ":").replace(/^(wide|landscape|horizontal)$/, "16:9").replace(/^(tall|portrait|vertical)$/, "9:16");
  const a = { "16:9": "16:9", "1920:1080": "16:9", "9:16": "9:16", "1080:1920": "9:16" }[s];
  if (!a) throw new Error(`--aspect "${v}" — use 16:9 (wide, 1920x1080, YouTube / TV) or 9:16 (vertical, 1080x1920, TikTok / Reels / Shorts)`);
  return a;
};
const VOICE = { th: "th-TH-NiwatNeural", en: "en-US-GuyNeural" };   // friendly man; th-TH-PremwadeeNeural = woman
const DISCLOSURE = { th: "เสียงพากย์สร้างด้วย AI · กราฟเคลื่อนไหวสร้างด้วยโค้ด · ข้อมูลตามแหล่งที่ระบุในคลิป", en: "AI-generated voice · chart animated by code · data from the source shown in the clip" };
const DISCLOSURE_SILENT = { th: "กราฟเคลื่อนไหวสร้างด้วยโค้ด · ข้อมูลตามแหล่งที่ระบุในคลิป", en: "Chart animated by code · data from the source shown in the clip" };
export const EXAMPLES = ["fertility", "internet", "rain"];

export async function run(argv) {
  const args = parseArgs(argv);
  const slug = String(args._[0] || "").toLowerCase().replace(/[^a-z0-9-]+/g, "-").replace(/^-|-$/g, "");
  if (!slug) throw new Error('usage: line-graph new <slug> --title "…" [--example fertility|internet|rain | --blank] [--aspect 16:9|9:16] [--silent] [--lang th|en] [--voice <edge voice>] [--dir videos]');
  const blank = !!args.blank, silent = !!args.silent, lang = String(args.lang || "th");
  const example = String(args.example || "fertility");
  if (!blank && !EXAMPLES.includes(example)) throw new Error(`--example ${example}: choose ${EXAMPLES.join(" | ")} (or --blank)`);
  const aspect = parseAspect(args.aspect), A = ASPECTS[aspect];
  const d = new Date(), p = (n) => String(n).padStart(2, "0");
  const stamp = `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}-${p(d.getHours())}${p(d.getMinutes())}`;
  const root = path.resolve(String(args.dir || "videos"), `${stamp}_${slug}`);
  if (fs.existsSync(root)) throw new Error(`exists: ${root}`);
  fs.mkdirSync(path.join(root, "assets/fonts"), { recursive: true }); fs.mkdirSync(path.join(root, "assets/voice"), { recursive: true }); fs.mkdirSync(path.join(root, "renders"), { recursive: true });
  const src = path.join(TEMPLATE, blank ? "blank" : path.join("examples", example));
  // length of the clip before any voice: the last shot end of captions.js + 1 s (the voice command replaces it)
  const sb = { window: {}, module: undefined }; vm.runInNewContext(fs.readFileSync(path.join(src, "captions.js"), "utf8"), sb);
  const last = Math.max(...(sb.window.CAPTIONS || []).map((c) => c.end), 4), dur = +(last + 1).toFixed(2);
  const title = String(args.title || slug), rate = args.rate !== undefined ? Number(args.rate) : lang === "th" ? 14.4 : null, voice = String(args.voice || VOICE[lang] || VOICE.en);
  const story = !blank && fs.existsSync(path.join(src, "story.json")) ? JSON.parse(fs.readFileSync(path.join(src, "story.json"), "utf8")) : { logline: "", source: "", fact_notes: "" };
  delete story.title;
  const esc = (s) => JSON.stringify(s).slice(1, -1);
  const audio = silent ? "" : `<audio id="vo" src="assets/voice/voiceover.wav" data-start="0" data-duration="${dur}" data-track-index="20" data-volume="1"></audio>`;
  const fill = (s) => s.replaceAll("{{SLUG}}", slug).replaceAll("{{TITLE}}", esc(title).replace(/</g, "&lt;")).replaceAll("{{LANG}}", lang).replaceAll("{{VOICE}}", voice)
    .replaceAll("{{RATE}}", rate == null ? "null" : String(rate)).replaceAll("{{DATE}}", stamp.slice(0, 10)).replaceAll("{{ASPECT}}", aspect).replaceAll("{{W}}", String(A.w)).replaceAll("{{H}}", String(A.h)).replaceAll("{{RES}}", A.res)
    .replaceAll("{{DURATION}}", String(dur)).replaceAll("{{AUDIO}}", audio).replaceAll("{{MODE}}", silent ? "silent" : "narrated").replaceAll("{{MLEVEL}}", silent ? "0.5" : "0.12").replaceAll("{{THUMB}}", String(Math.max(1.2, +(last - 1.5).toFixed(1))))
    .replaceAll("{{SOURCES}}", JSON.stringify(story.source ? [story.source] : [])).replaceAll("{{STORY}}", JSON.stringify(story))
    .replaceAll("{{DISCLOSURE}}", esc((silent ? DISCLOSURE_SILENT : DISCLOSURE)[lang] || (silent ? DISCLOSURE_SILENT : DISCLOSURE).en));
  for (const f of ["captions.js", "scene.js"]) fs.copyFileSync(path.join(src, f), path.join(root, f));
  fs.writeFileSync(path.join(root, "index.html"), fill(fs.readFileSync(path.join(TEMPLATE, "index.html"), "utf8")));
  fs.writeFileSync(path.join(root, "video.json"), fill(fs.readFileSync(path.join(TEMPLATE, "video.json"), "utf8")));
  if (fs.existsSync(path.join(src, "data"))) fs.cpSync(path.join(src, "data"), path.join(root, "data"), { recursive: true });
  fs.cpSync(path.join(TEMPLATE, "engine"), path.join(root, "engine"), { recursive: true });
  fs.cpSync(path.join(TEMPLATE, "vendor"), path.join(root, "vendor"), { recursive: true });
  fs.copyFileSync(path.join(TEMPLATE, "look.css"), path.join(root, "look.css"));
  for (const f of fs.readdirSync(path.join(TEMPLATE, "fonts"))) fs.copyFileSync(path.join(TEMPLATE, "fonts", f), path.join(root, "assets/fonts", f));
  fs.writeFileSync(path.join(root, "timing.js"), "// written by `line-graph voice`\nwindow.TTS_TIMING = null;\n");
  fs.copyFileSync(path.join(TEMPLATE, "hyperframes.json"), path.join(root, "hyperframes.json"));
  fs.writeFileSync(path.join(root, "package.json"), JSON.stringify({ name: slug, private: true, type: "module", scripts: { check: "npx --yes hyperframes@0.8.153 check", render: "npx --yes hyperframes@0.8.153 render" } }, null, 2) + "\n");
  fs.copyFileSync(path.join(TEMPLATE, "gitignore"), path.join(root, ".gitignore"));
  const sy = syncProject(root, { quiet: true });   // writes the <section> list + landing cues (the lint result is shown by `line-graph sync`)
  const rel = path.relative(process.cwd(), root) || root;
  console.log(`✓ ${rel} (${blank ? "blank 3-shot skeleton" : example + " demo"} · ${aspect} ${A.w}x${A.h} · ${silent ? "SILENT clip (no narrator)" : "narrated · voice " + voice})`);
  console.log(`  next: edit captions.js (the script) and scene.js (the chart data + its real source), then`);
  console.log(`        line-graph sync --project "${rel}"    → lint again after your edits (named errors + fixes)`);
  console.log(`        line-graph ${silent ? "" : "voice → "}check → snapshot → render        (data helper: line-graph data worldbank|openmeteo …)`);
  return root;
}
// genhaha:8a12695c43f7
