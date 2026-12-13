// ascii-3d new <slug> — scaffold a project into ./videos/<YYYY-MM-DD-HHMM>_<slug>/ (in the current directory).
//   ascii-3d new voyager --title "ยานโวเอเจอร์ 1"     the working ~29 s demo (7 shots, narrated)
//   ascii-3d new my-story --blank --title "…" [--lang en]   a 2-shot skeleton to write your own story into
//   options: [--silent (music + SFX only, no voice)] [--dir videos] [--rate 14.4] [--voice <edge voice>] [--lang th|en]
// The project gets: index.html (page + <section> list) · scene.js (the picture as DATA) · captions.js (the script) · video.json · timing.js
//                   engine/ (ax-kit.mjs = the three.js glyph engine, ax-world / ax-ascii / ax-ui / ax-schema / ax-validate / ax-boot — do not edit)
//                   vendor/ (GSAP + three.js, local, no CDN) · ax.css · fonts/ (IBM Plex Sans Thai + JetBrains Mono, SIL OFL). Portrait 9:16 only.
import fs from "node:fs";
import path from "node:path";
import { parseArgs, TEMPLATE } from "./lib/common.mjs";

const VOICE = { th: "th-TH-NiwatNeural", en: "en-US-GuyNeural" };   // friendly man; th-TH-PremwadeeNeural = woman
export const ASPECTS = { "16:9": { w: 1920, h: 1080, orient: "wide", res: "landscape" }, "9:16": { w: 1080, h: 1920, orient: "tall", res: "portrait" } };
export const parseAspect = (v) => {
  const s = String(v ?? "9:16").trim().toLowerCase().replace(/[x×/]/, ":").replace(/^(wide|landscape|horizontal)$/, "16:9").replace(/^(tall|portrait|vertical)$/, "9:16");
  const a = { "16:9": "16:9", "1920:1080": "16:9", "9:16": "9:16", "1080:1920": "9:16" }[s];
  if (!a) throw new Error(`--aspect "${v}" — use 16:9 (wide, 1920x1080, YouTube / TV) or 9:16 (vertical, 1080x1920, TikTok / Reels / Shorts)`);
  return a;
};
const DISCLOSURE = { th: "เสียงพากย์สร้างด้วย AI · ภาพ 3 มิติวาดด้วยโค้ด", en: "AI-generated voice · 3D picture drawn by code" };
const DISCLOSURE_SILENT = { th: "ภาพ 3 มิติและเพลงสร้างด้วยโค้ด", en: "3D picture and music made by code" };

export async function run(argv) {
  const args = parseArgs(argv);
  const slug = String(args._[0] || "").toLowerCase().replace(/[^a-z0-9-]+/g, "-").replace(/^-|-$/g, "");
  if (!slug) throw new Error('usage: ascii-3d new <slug> --title "…" [--blank] [--silent] [--lang th|en] [--voice <edge voice>] [--dir videos]');
  const blank = !!args.blank, silent = !!args.silent, lang = String(args.lang || "th"), aspect = parseAspect(args.aspect), A = ASPECTS[aspect];
  if (aspect !== "9:16") throw new Error("ascii-3d is portrait 9:16 only (1080x1920) — the glyph grid is built for the tall frame");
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
  fs.cpSync(path.join(TEMPLATE, "engine"), path.join(root, "engine"), { recursive: true });
  fs.cpSync(path.join(TEMPLATE, "vendor"), path.join(root, "vendor"), { recursive: true });
  fs.copyFileSync(path.join(TEMPLATE, "ax.css"), path.join(root, "ax.css"));
  fs.cpSync(path.join(TEMPLATE, "fonts"), path.join(root, "fonts"), { recursive: true });
  fs.writeFileSync(path.join(root, "timing.js"), "// written by `ascii-3d voice`\nwindow.TTS_TIMING = null;\n");
  fs.copyFileSync(path.join(TEMPLATE, "hyperframes.json"), path.join(root, "hyperframes.json"));
  fs.writeFileSync(path.join(root, "package.json"), JSON.stringify({ name: slug, private: true, type: "module", scripts: { check: "npx --yes hyperframes@0.8.153 check", render: "npx --yes hyperframes@0.8.153 render" } }, null, 2) + "\n");
  fs.copyFileSync(path.join(TEMPLATE, "gitignore"), path.join(root, ".gitignore"));
  const rel = path.relative(process.cwd(), root) || root;
  console.log(`✓ ${rel} (${blank ? "blank 2-shot skeleton" : "Voyager 1 demo, 7 shots"} · 9:16 1080x1920 · ${silent ? "silent (music + SFX)" : "narrated · voice " + voice})`);
  console.log(`  next: edit captions.js (script) and scene.js (the picture), then`);
  console.log(`        ascii-3d sync${silent ? " --silent" : ""} --project "${rel}"   → checks the data, writes the <section> list`);
  console.log(`        ascii-3d snapshot --project "${rel}"   → look at renders/frames/sheet.jpg`);
  console.log(`        ${silent ? "" : "ascii-3d voice → "}ascii-3d check → ascii-3d snapshot → ascii-3d render`);
  return root;
}
// genhaha:7522acb5ce63
