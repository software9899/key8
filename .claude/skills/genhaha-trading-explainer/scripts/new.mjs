// trading-explainer new <slug> — scaffold a project into ./videos/<YYYY-MM-DD-HHMM>_<slug>/ (in the current directory).
//   trading-explainer new pip-spread --title "พิปกับสเปรด"                 the working ~30 s demo (forex, paper theme, no mascot: pip, spread, zone + Fibonacci, glossary)
//   trading-explainer new short-basics --example crypto --title "…"       the crypto demo (dark terminal, short position, picture-in-picture, liquidation line, quiz, mascot ON)
//   trading-explainer new my-topic --blank --title "…"                     a 2-shot skeleton (concept card + chart) to write your own clip into
//   options: [--dir videos] [--rate 14.4] [--voice <edge voice>] [--lang th|en] [--silent]
// The project gets: index.html · captions.js (the script) · scene.js (window.TX_SCENE: what is drawn, data only) · video.json · timing.js
//   tx-*.js + tx.css (the kit — do not edit) · tx-check.mjs (checker) · tx-import.mjs (your own CSV/JSON prices → scene.js, offline)
//   vendor/ (GSAP, local) · fonts/ (IBM Plex Sans Thai + Mono, SIL OFL) · assets/samples/ (two drawn sample pictures)
// Every price in the demos is SIMULATED; the education line "ข้อมูลจำลอง · เพื่อการศึกษา · ไม่ใช่คำแนะนำการลงทุน" is on by default.
import fs from "node:fs";
import path from "node:path";
import { parseArgs, TEMPLATE } from "./lib/common.mjs";
import { run as sync } from "./sync.mjs";

const VOICE = { th: "th-TH-PremwadeeNeural", en: "en-US-AriaNeural" };   // calm teacher voice; th-TH-NiwatNeural = man
const DISCLOSURE = { th: "เสียงพากย์สร้างด้วย AI · กราฟวาดด้วยโค้ด ข้อมูลจำลอง · เพื่อการศึกษา ไม่ใช่คำแนะนำการลงทุน", en: "AI-generated voice · charts drawn by code with simulated data · education only, not investment advice" };

export async function run(argv) {
  const args = parseArgs(argv);
  const slug = String(args._[0] || "").toLowerCase().replace(/[^a-z0-9-]+/g, "-").replace(/^-|-$/g, "");
  if (!slug) throw new Error('usage: trading-explainer new <slug> --title "…" [--blank | --example crypto] [--lang th|en] [--voice <edge voice>] [--silent] [--dir videos]');
  const ex = args.blank ? "blank" : args.example ? String(args.example) : "demo", lang = String(args.lang || "th"), silent = !!args.silent;
  const src = ex === "blank" || ex === "demo" ? path.join(TEMPLATE, ex) : path.join(TEMPLATE, "examples", ex);
  if (!fs.existsSync(path.join(src, "scene.js"))) throw new Error(`unknown example "${ex}" (examples: ${fs.readdirSync(path.join(TEMPLATE, "examples")).filter((d) => fs.existsSync(path.join(TEMPLATE, "examples", d, "scene.js"))).join(", ")})`);
  const d = new Date(), p = (n) => String(n).padStart(2, "0");
  const stamp = `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}-${p(d.getHours())}${p(d.getMinutes())}`;
  const root = path.resolve(String(args.dir || "videos"), `${stamp}_${slug}`);
  if (fs.existsSync(root)) throw new Error(`exists: ${root}`);
  fs.mkdirSync(path.join(root, "assets/voice"), { recursive: true }); fs.mkdirSync(path.join(root, "renders"), { recursive: true });
  const title = String(args.title || slug);
  const rate = args.rate !== undefined ? Number(args.rate) : lang === "th" ? 14.4 : null;
  const voice = String(args.voice || VOICE[lang] || VOICE.en);
  const esc = (s) => JSON.stringify(s).slice(1, -1);
  const fill = (s) => s.replaceAll("{{SLUG}}", slug).replaceAll("{{TITLE}}", esc(title).replace(/</g, "&lt;")).replaceAll("{{LANG}}", lang).replaceAll("{{VOICE}}", voice)
    .replaceAll("{{RATE}}", rate == null ? "null" : String(rate)).replaceAll("{{DATE}}", stamp.slice(0, 10)).replaceAll("{{DISCLOSURE}}", esc(DISCLOSURE[lang] || DISCLOSURE.en));
  fs.writeFileSync(path.join(root, "index.html"), fill(fs.readFileSync(path.join(TEMPLATE, "demo", "index.html"), "utf8")));
  for (const f of ["captions.js", "scene.js"]) fs.writeFileSync(path.join(root, f), fill(fs.readFileSync(path.join(src, f), "utf8")));
  fs.writeFileSync(path.join(root, "video.json"), fill(fs.readFileSync(path.join(TEMPLATE, "video.json"), "utf8")));
  for (const f of fs.readdirSync(path.join(TEMPLATE, "kit"))) fs.copyFileSync(path.join(TEMPLATE, "kit", f), path.join(root, f));
  for (const dir of ["vendor", "fonts"]) fs.cpSync(path.join(TEMPLATE, dir), path.join(root, dir), { recursive: true });
  fs.cpSync(path.join(TEMPLATE, "assets/samples"), path.join(root, "assets/samples"), { recursive: true });
  fs.writeFileSync(path.join(root, "timing.js"), "// written by `trading-explainer voice`\nwindow.TTS_TIMING = null;\n");
  fs.copyFileSync(path.join(TEMPLATE, "hyperframes.json"), path.join(root, "hyperframes.json"));
  fs.writeFileSync(path.join(root, "package.json"), JSON.stringify({ name: slug, private: true, type: "module", scripts: { check: "npx --yes hyperframes@0.8.153 check", render: "npx --yes hyperframes@0.8.153 render" } }, null, 2) + "\n");
  fs.copyFileSync(path.join(TEMPLATE, "gitignore"), path.join(root, ".gitignore"));
  const rel = path.relative(process.cwd(), root) || root;
  console.log(`✓ ${rel} (${ex === "blank" ? "blank 2-shot skeleton" : ex === "demo" ? "forex demo (pip, spread, zone + Fibonacci, glossary), paper theme, no mascot" : `example "${ex}"`} · 9:16 1080x1920 · ${silent ? "silent" : "narrated · voice " + voice})`);
  await sync(["--project", root, ...(silent ? ["--silent"] : [])]);
  console.log(`  next: edit captions.js (script) and scene.js (what is drawn; prices are simulated unless you import your own with tx-import.mjs --source), then`);
  console.log(`        trading-explainer sync --project "${rel}"  →  voice → check → snapshot (look at renders/frames/sheet.jpg) → render`);
  return root;
}
// genhaha:9a081f76eea2
