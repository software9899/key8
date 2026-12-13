// diorama-3d new <slug> — scaffold a project into ./videos/<YYYY-MM-DD-HHMM>_<slug>/ (in the current directory).
//   diorama-3d new my-pool --title "ศึกกระโดดตูม"     the working ~21 s demo (5 shots: a cannonball contest at a toy pool, narrated)
//   diorama-3d new my-story --blank --title "…" [--lang en]   a 2-shot skeleton to write your own story into
//   options: [--silent (music + SFX only, no voice)] [--dir videos] [--rate 14.4] [--voice <edge voice>] [--lang th|en]
// The project gets: index.html (page + <section> list) · scene.js (the picture as DATA) · captions.js (the script) · video.json · timing.js
//                   diorama-*.mjs + three-kit.mjs + pixel-tiles.mjs + motion.js + look.css + dio.css (the kit: do not edit)
//                   vendor/ (GSAP + three.js, local, no CDN) · fonts/ (Kanit, SIL OFL) · CREDITS.md · LICENSE-diorama-sloemo01.txt (MIT). Portrait 9:16 only.
import fs from "node:fs";
import path from "node:path";
import { parseArgs, TEMPLATE } from "./lib/common.mjs";
import { run as sync } from "./sync.mjs";

const VOICE = { th: "th-TH-NiwatNeural", en: "en-US-GuyNeural" };   // friendly man; th-TH-PremwadeeNeural = woman
export const ASPECTS = { "16:9": { w: 1920, h: 1080, orient: "wide", res: "landscape" }, "9:16": { w: 1080, h: 1920, orient: "tall", res: "portrait" } };
export const parseAspect = (v) => {
  const s = String(v ?? "9:16").trim().toLowerCase().replace(/[x×/]/, ":").replace(/^(wide|landscape|horizontal)$/, "16:9").replace(/^(tall|portrait|vertical)$/, "9:16");
  const a = { "16:9": "16:9", "1920:1080": "16:9", "9:16": "9:16", "1080:1920": "9:16" }[s];
  if (!a) throw new Error(`--aspect "${v}" — use 16:9 (wide, 1920x1080, YouTube / TV) or 9:16 (vertical, 1080x1920, TikTok / Reels / Shorts)`);
  return a;
};
const DISCLOSURE = { th: "เสียงพากย์สร้างด้วย AI · ภาพฉากจำลอง 3 มิติสร้างด้วยโค้ด", en: "AI-generated voice · 3D diorama picture made by code" };
const DISCLOSURE_SILENT = { th: "ภาพฉากจำลอง 3 มิติและเพลงสร้างด้วยโค้ด", en: "3D diorama picture and music made by code" };

export async function run(argv) {
  const args = parseArgs(argv);
  const slug = String(args._[0] || "").toLowerCase().replace(/[^a-z0-9-]+/g, "-").replace(/^-|-$/g, "");
  if (!slug) throw new Error('usage: diorama-3d new <slug> --title "…" [--blank] [--silent] [--lang th|en] [--voice <edge voice>] [--dir videos]');
  const blank = !!args.blank, silent = !!args.silent, lang = String(args.lang || "th"), aspect = parseAspect(args.aspect), A = ASPECTS[aspect];
  if (aspect !== "9:16") throw new Error("diorama-3d is portrait 9:16 only (1080x1920) — the diorama camera is solved for the tall frame");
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
    .replaceAll("{{RATE}}", rate == null ? "null" : String(rate)).replaceAll("{{DATE}}", stamp.slice(0, 10)).replaceAll("{{MODE}}", silent ? "silent" : "narrated").replaceAll("{{DISCLOSURE}}", esc((silent ? DISCLOSURE_SILENT : DISCLOSURE)[lang] || DISCLOSURE.en));
  const src = path.join(TEMPLATE, blank ? "blank" : "demo");
  for (const f of ["index.html", "captions.js", "scene.js"]) fs.writeFileSync(path.join(root, f), fill(fs.readFileSync(path.join(src, f), "utf8")));
  fs.writeFileSync(path.join(root, "video.json"), fill(fs.readFileSync(path.join(TEMPLATE, "video.json"), "utf8")));
  if (silent) { fs.writeFileSync(path.join(root, "index.html"), fs.readFileSync(path.join(root, "index.html"), "utf8").replace(/\s*<audio id="vo"[^>]*><\/audio>/, "")); }
  for (const f of fs.readdirSync(path.join(TEMPLATE, "kit"))) fs.copyFileSync(path.join(TEMPLATE, "kit", f), path.join(root, f));
  fs.cpSync(path.join(TEMPLATE, "vendor"), path.join(root, "vendor"), { recursive: true });
  fs.cpSync(path.join(TEMPLATE, "fonts"), path.join(root, "fonts"), { recursive: true });
  for (const f of ["CREDITS.md", "THIRD-PARTY.md", "LICENSE-diorama-sloemo01.txt"]) fs.copyFileSync(path.join(TEMPLATE, f), path.join(root, f));
  fs.writeFileSync(path.join(root, "timing.js"), "// written by `diorama-3d voice`\nwindow.TTS_TIMING = null;\n");
  fs.copyFileSync(path.join(TEMPLATE, "hyperframes.json"), path.join(root, "hyperframes.json"));
  fs.writeFileSync(path.join(root, "package.json"), JSON.stringify({ name: slug, private: true, type: "module", scripts: { check: "npx --yes hyperframes@0.8.153 check", render: "npx --yes hyperframes@0.8.153 render" } }, null, 2) + "\n");
  fs.copyFileSync(path.join(TEMPLATE, "gitignore"), path.join(root, ".gitignore"));
  const rel = path.relative(process.cwd(), root) || root;
  console.log(`✓ ${rel} (${blank ? "blank 2-shot skeleton" : "cannonball-contest demo, 5 shots"} · 9:16 1080x1920 · ${silent ? "silent (music + SFX)" : "narrated · voice " + voice})`);
  await sync(["--project", root, ...(silent ? ["--silent"] : [])]);   // checks the data, writes the <section> list from the captions.js estimates
  console.log(`  next: edit captions.js (script) and scene.js (the picture), then`);
  console.log(`        diorama-3d sync${silent ? " --silent" : ""} --project "${rel}"   → checks the data, writes the <section> list (again after adding or removing shots)`);
  console.log(`        diorama-3d snapshot --project "${rel}"   → look at renders/frames/sheet.jpg`);
  console.log(`        ${silent ? "" : "diorama-3d voice → "}diorama-3d check → diorama-3d snapshot → diorama-3d render`);
  return root;
}
// genhaha:75737766697d
