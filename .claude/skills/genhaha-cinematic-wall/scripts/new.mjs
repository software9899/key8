// cinematic-wall new <slug> — scaffold a project into ./videos/<YYYY-MM-DD-HHMM>_<slug>/ (in the current directory).
//   cinematic-wall new emu-war --title "สงครามที่นกชนะ"   the working ~25 s demo (3 shots: the 1932 Emu War, 4 public-domain photos, a map, narrated)
//   cinematic-wall new my-story --blank --title "…" [--lang en]   a 2-shot skeleton (text, card, stamp, counter) to write your own story into
//   cinematic-wall new my-clip --demo money|science|route|art   a recipe demo that needs NO photos (cards, notes, counters, timeline, receipt, list, map): money case (graphpaper) · science mystery (cyanotype) · travel route (paper + map) · art = drawn SVG pictures (assets/user/*.svg: street backdrop, shop sign, floor plan, bike)
//   options: [--aspect 16:9|9:16 (default 16:9)] [--silent (music + SFX only, no voice)] [--dir videos] [--rate 12] [--voice <edge voice>] [--lang th|en]
// The project gets: index.html (page + <section> list) · scene.js (the picture as DATA) · captions.js (the script) · video.json · timing.js
//                   cw-kit.js + cw-plan.js + cw-validate.js + cw-world.js + motion.js + look.css + cw.css (the kit: do not edit)
//                   vendor/ (GSAP, local, no CDN) · fonts/ + assets/fonts/ (SIL OFL) · assets/photos/ (your pictures; the demo ships 4 public-domain ones)
//                   THIRD-PARTY.md · LICENSE-cinematic-skill.txt (MIT). 16:9 (1920x1080) or 9:16 (1080x1920).
import fs from "node:fs";
import path from "node:path";
import { parseArgs, TEMPLATE } from "./lib/common.mjs";
import { run as sync } from "./sync.mjs";

const VOICE = { th: "th-TH-NiwatNeural", en: "en-US-GuyNeural" };   // calm narrator; th-TH-PremwadeeNeural = woman
export const ASPECTS = { "16:9": { w: 1920, h: 1080, orient: "wide", res: "landscape" }, "9:16": { w: 1080, h: 1920, orient: "tall", res: "portrait" } };
export const parseAspect = (v) => {
  const s = String(v ?? "16:9").trim().toLowerCase().replace(/[x×/]/, ":").replace(/^(wide|landscape|horizontal)$/, "16:9").replace(/^(tall|portrait|vertical)$/, "9:16");
  const a = { "16:9": "16:9", "1920:1080": "16:9", "9:16": "9:16", "1080:1920": "9:16" }[s];
  if (!a) throw new Error(`--aspect "${v}" — use 16:9 (wide, 1920x1080, YouTube / TV) or 9:16 (vertical, 1080x1920, TikTok / Reels / Shorts)`);
  return a;
};
const DISCLOSURE = { th: "เสียงพากย์สร้างด้วย AI · ภาพเคลื่อนไหวสร้างด้วยโค้ด · ภาพถ่ายตามเครดิต", en: "AI-generated voice · motion made by code · photos as credited" };
const DISCLOSURE_SILENT = { th: "ภาพเคลื่อนไหวและเพลงสร้างด้วยโค้ด · ภาพถ่ายตามเครดิต", en: "motion and music made by code · photos as credited" };

export async function run(argv) {
  const args = parseArgs(argv);
  const slug = String(args._[0] || "").toLowerCase().replace(/[^a-z0-9-]+/g, "-").replace(/^-|-$/g, "");
  if (!slug) throw new Error('usage: cinematic-wall new <slug> --title "…" [--blank] [--silent] [--lang th|en] [--voice <edge voice>] [--dir videos]');
  const blank = !!args.blank, silent = !!args.silent, lang = String(args.lang || "th"), aspect = parseAspect(args.aspect), A = ASPECTS[aspect];
  const d = new Date(), p = (n) => String(n).padStart(2, "0");
  const stamp = `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}-${p(d.getHours())}${p(d.getMinutes())}`;
  const root = path.resolve(String(args.dir || "videos"), `${stamp}_${slug}`);
  if (fs.existsSync(root)) throw new Error(`exists: ${root}`);
  fs.mkdirSync(path.join(root, "assets/voice"), { recursive: true }); fs.mkdirSync(path.join(root, "renders"), { recursive: true });
  const title = String(args.title || slug);
  const rate = args.rate !== undefined ? Number(args.rate) : lang === "th" ? 13 : null;   // documentary pace: a little slower than the 14.4 explainer default (edge-tts reads ~16 chars/s)
  const voice = String(args.voice || VOICE[lang] || VOICE.en);
  const esc = (s) => JSON.stringify(s).slice(1, -1);
  const fill = (s) => s.replaceAll("{{SLUG}}", slug).replaceAll("{{TITLE}}", esc(title).replace(/</g, "&lt;")).replaceAll("{{LANG}}", lang).replaceAll("{{VOICE}}", voice)
    .replaceAll("{{RATE}}", rate == null ? "null" : String(rate)).replaceAll("{{DATE}}", stamp.slice(0, 10)).replaceAll("{{MODE}}", silent ? "silent" : "narrated").replaceAll("{{DISCLOSURE}}", esc((silent ? DISCLOSURE_SILENT : DISCLOSURE)[lang] || DISCLOSURE.en));
  const demoName = args.demo ? String(args.demo).toLowerCase() : null;
  if (demoName && !fs.existsSync(path.join(TEMPLATE, "demos", demoName))) throw new Error(`--demo "${demoName}": one of ${fs.readdirSync(path.join(TEMPLATE, "demos")).join(", ")}`);
  const src = path.join(TEMPLATE, blank ? "blank" : "demo"), body = demoName ? path.join(TEMPLATE, "demos", demoName) : src;   // recipe demos share the demo page; only captions.js + scene.js differ
  for (const f of ["index.html", "captions.js", "scene.js"]) fs.writeFileSync(path.join(root, f), fill(fs.readFileSync(path.join(f === "index.html" ? src : body, f), "utf8")));
  fs.writeFileSync(path.join(root, "video.json"), fill(fs.readFileSync(path.join(TEMPLATE, "video.json"), "utf8")));
  if (aspect === "9:16") {
    const f = path.join(root, "index.html");
    fs.writeFileSync(f, fs.readFileSync(f, "utf8").replace('data-resolution="landscape"', 'data-resolution="portrait"').replace("width=1920, height=1080", "width=1080, height=1920").replace('data-width="1920" data-height="1080"', 'data-width="1080" data-height="1920"'));
    const vj = path.join(root, "video.json"), cfg = JSON.parse(fs.readFileSync(vj, "utf8")); Object.assign(cfg, { aspect, width: A.w, height: A.h }); fs.writeFileSync(vj, JSON.stringify(cfg, null, 2) + "\n");
  }
  if (silent) { fs.writeFileSync(path.join(root, "index.html"), fs.readFileSync(path.join(root, "index.html"), "utf8").replace(/\s*<audio id="vo"[^>]*><\/audio>/, "")); }
  for (const f of fs.readdirSync(path.join(TEMPLATE, "kit"))) fs.copyFileSync(path.join(TEMPLATE, "kit", f), path.join(root, f));
  fs.cpSync(path.join(TEMPLATE, "vendor"), path.join(root, "vendor"), { recursive: true });
  fs.cpSync(path.join(TEMPLATE, "fonts"), path.join(root, "fonts"), { recursive: true });
  fs.cpSync(path.join(TEMPLATE, "assets/fonts"), path.join(root, "assets/fonts"), { recursive: true });
  fs.mkdirSync(path.join(root, "assets/photos"), { recursive: true });
  if (!blank && !demoName) fs.cpSync(path.join(TEMPLATE, "assets/photos"), path.join(root, "assets/photos"), { recursive: true });
  if (demoName && fs.existsSync(path.join(TEMPLATE, "demos", demoName, "assets"))) fs.cpSync(path.join(TEMPLATE, "demos", demoName, "assets"), path.join(root, "assets"), { recursive: true });   // a demo may ship its own files (art: assets/user/*.svg)
  fs.mkdirSync(path.join(root, "assets/user"), { recursive: true });
  for (const f of ["THIRD-PARTY.md", "LICENSE-cinematic-skill.txt"]) fs.copyFileSync(path.join(TEMPLATE, f), path.join(root, f));
  fs.writeFileSync(path.join(root, "timing.js"), "// written by `cinematic-wall voice`\nwindow.TTS_TIMING = null;\n");
  fs.copyFileSync(path.join(TEMPLATE, "hyperframes.json"), path.join(root, "hyperframes.json"));
  fs.writeFileSync(path.join(root, "package.json"), JSON.stringify({ name: slug, private: true, type: "module", scripts: { check: "npx --yes hyperframes@0.8.153 check", render: "npx --yes hyperframes@0.8.153 render" } }, null, 2) + "\n");
  fs.copyFileSync(path.join(TEMPLATE, "gitignore"), path.join(root, ".gitignore"));
  const rel = path.relative(process.cwd(), root) || root;
  console.log(`✓ ${rel} (${blank ? "blank 2-shot skeleton" : demoName ? `recipe demo "${demoName}", 3 shots, no photos` : "Emu War demo, 3 shots"} · ${aspect} ${A.w}x${A.h} · ${silent ? "silent (music + SFX)" : "narrated · voice " + voice})`);
  await sync(["--project", root, ...(silent ? ["--silent"] : [])]);   // checks the data, writes the <section> list from the captions.js estimates
  console.log(`  next: edit captions.js (script) and scene.js (the picture), then`);
  console.log(`        cinematic-wall sync${silent ? " --silent" : ""} --project "${rel}"   → checks the data, writes the <section> list (again after adding or removing shots)`);
  console.log(`        cinematic-wall snapshot --project "${rel}"   → look at renders/frames/sheet.jpg`);
  console.log(`        ${silent ? "" : "cinematic-wall voice → "}cinematic-wall check → cinematic-wall snapshot → cinematic-wall render`);
  return root;
}
// genhaha:88aa269c9c45
