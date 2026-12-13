// stop-motion new <slug> — scaffold a project into ./videos/<YYYY-MM-DD-HHMM>_<slug>/ (in the current directory).
//   stop-motion new honey --title "ผึ้งตัวเดียวทำน้ำผึ้งได้เท่าไหร่"          the working 26 s demo (a bee, honey, narrated) to edit
//   stop-motion new my-fact --blank --title "…"                             a 2-shot skeleton to write your own clip into
//   options: [--demo honey-bee|cell-division] [--silent] [--dir videos] [--rate 14.4] [--voice <edge voice>] [--lang th|en]
// The project gets: captions.js (the script) · scene.js (the scene DATA: tabletops, paper pieces, keyframes) · index.html (the page; <section> per shot) · video.json · timing.js
//                   engine/ (sm-kit/lib/pieces/validate + motion.js: do not edit) · vendor/ (GSAP, local, no CDN) · sm.css · fonts/ (IBM Plex Sans Thai + Mali, SIL OFL).
import fs from "node:fs";
import path from "node:path";
import { parseArgs, TEMPLATE } from "./lib/common.mjs";
import { syncSections } from "./sync.mjs";

const VOICE = { th: "th-TH-NiwatNeural", en: "en-US-GuyNeural" };   // friendly man; th-TH-PremwadeeNeural = woman
const DEMOS = { "honey-bee": "demo", "cell-division": "examples/cell-division" };

export async function run(argv) {
  const args = parseArgs(argv);
  const slug = String(args._[0] || "").toLowerCase().replace(/[^a-z0-9-]+/g, "-").replace(/^-|-$/g, "");
  if (!slug) throw new Error('usage: stop-motion new <slug> --title "…" [--blank] [--demo honey-bee|cell-division] [--silent] [--lang th|en] [--voice <edge voice>] [--dir videos]');
  const blank = !!args.blank, lang = String(args.lang || "th"), silent = !!args.silent;
  const d = new Date(), p = (n) => String(n).padStart(2, "0");
  const stamp = `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}-${p(d.getHours())}${p(d.getMinutes())}`;
  const root = path.resolve(String(args.dir || "videos"), `${stamp}_${slug}`);
  if (fs.existsSync(root)) throw new Error(`exists: ${root}`);
  const demoName = String(args.demo || "honey-bee");
  if (!blank && !DEMOS[demoName]) throw new Error(`unknown --demo ${demoName} (honey-bee | cell-division)`);
  fs.mkdirSync(path.join(root, "assets/voice"), { recursive: true }); fs.mkdirSync(path.join(root, "renders"), { recursive: true });
  const title = String(args.title || slug);
  const rate = args.rate !== undefined ? Number(args.rate) : lang === "th" ? 14.4 : null;
  const voice = String(args.voice || VOICE[lang] || VOICE.en);
  const esc = (s) => JSON.stringify(s).slice(1, -1);
  const fill = (s) => s.replaceAll("{{SLUG}}", slug).replaceAll("{{TITLE}}", esc(title).replace(/</g, "&lt;")).replaceAll("{{LANG}}", lang).replaceAll("{{VOICE}}", voice)
    .replaceAll("{{RATE}}", rate == null ? "null" : String(rate)).replaceAll("{{DATE}}", stamp.slice(0, 10));
  const src = path.join(TEMPLATE, blank ? "blank" : DEMOS[demoName]);
  fs.writeFileSync(path.join(root, "index.html"), fill(fs.readFileSync(path.join(TEMPLATE, blank ? "blank" : "demo", "index.html"), "utf8"))
    .replace(/( *<!-- sm:sections -->\n)[\s\S]*?( *<!-- \/sm:sections -->)/, "$1$2"));   // sync writes the sections
  for (const f of ["captions.js", "scene.js"]) fs.writeFileSync(path.join(root, f), fill(fs.readFileSync(path.join(src, f), "utf8")));
  const cfg = JSON.parse(fill(fs.readFileSync(path.join(TEMPLATE, "video.json"), "utf8")));
  if (silent) { cfg.mode = "silent"; delete cfg.voice; cfg.music.level = 0.5; }
  fs.writeFileSync(path.join(root, "video.json"), JSON.stringify(cfg, null, 2) + "\n");
  fs.cpSync(path.join(TEMPLATE, "engine"), path.join(root, "engine"), { recursive: true });
  fs.cpSync(path.join(TEMPLATE, "vendor"), path.join(root, "vendor"), { recursive: true });
  fs.cpSync(path.join(TEMPLATE, "fonts"), path.join(root, "fonts"), { recursive: true });
  fs.copyFileSync(path.join(TEMPLATE, "sm.css"), path.join(root, "sm.css"));
  fs.writeFileSync(path.join(root, "timing.js"), "// written by `stop-motion voice`\nwindow.TTS_TIMING = null;\n");
  fs.copyFileSync(path.join(TEMPLATE, "hyperframes.json"), path.join(root, "hyperframes.json"));
  fs.writeFileSync(path.join(root, "package.json"), JSON.stringify({ name: slug, private: true, type: "module", scripts: { check: "npx --yes hyperframes@0.8.153 check", render: "npx --yes hyperframes@0.8.153 render" } }, null, 2) + "\n");
  fs.copyFileSync(path.join(TEMPLATE, "gitignore"), path.join(root, ".gitignore"));
  const r = syncSections(root, { silent, quiet: true });
  if (!r.ok) throw new Error("the template scene did not lint: " + r.issues.filter((i) => i.level === "error").map((i) => i.path + " " + i.msg).join("; "));
  const rel = path.relative(process.cwd(), root) || root;
  console.log(`✓ ${rel} (${blank ? "blank 2-shot skeleton" : demoName + " demo, " + r.ids.length + " shots"} · ${silent ? "silent" : "narrated · voice " + voice})`);
  console.log(`  next: edit captions.js (script) and scene.js (data), then`);
  console.log(`        stop-motion voice --project "${rel}"${silent ? "   (skip: silent clip)" : ""}`);
  console.log(`        stop-motion check → frames → render`);
  return root;
}
// genhaha:46f49f85f614
