// field-story new <slug> — scaffold a project into ./videos/<YYYY-MM-DD-HHMM>_<slug>/ (in the current directory).
//   field-story new pan-fire --title "ไฟไหม้กระทะ"     the working ~28 s demo (oil-pan fire, 7 shots, narrated)
//   field-story new my-story --blank --title "…" [--lang en]                    a 2-shot skeleton to write your own story into
//   options: [--dir videos] [--rate 14.4] [--voice <edge voice>] [--lang th|en]   (vertical 9:16 only: 1080x1920)
// The project gets: index.html (page shell) · scene.js (FS_SCENE: the pictures as data) · captions.js (the script) · video.json · timing.js · engine/ (fs-*.js = sets, light, people, props, overlays; fs-validate.js; motion.js — do not edit)
//                   vendor/ (GSAP, local — no CDN) · look.css · assets/fonts (IBM Plex Sans Thai, SIL OFL).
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
const DISCLOSURE = { th: "เสียงพากย์สร้างด้วย AI · ภาพวาดเคลื่อนไหวด้วยโค้ด · ข้อมูลตามแหล่งอ้างอิงที่ระบุในคลิป", en: "AI-generated voice · illustrations animated by code · facts per the sources shown in the clip" };

export async function run(argv) {
  const args = parseArgs(argv);
  const slug = String(args._[0] || "").toLowerCase().replace(/[^a-z0-9-]+/g, "-").replace(/^-|-$/g, "");
  if (!slug) throw new Error('usage: field-story new <slug> --title "…" [--blank] [--lang th|en] [--voice <edge voice>] [--dir videos]');
  const blank = !!args.blank, lang = String(args.lang || "th"), aspect = parseAspect(args.aspect), A = ASPECTS[aspect];
  if (aspect !== "9:16") throw new Error("field-story is vertical 9:16 only (1080x1920) — the lights, phone screens and camera are laid out for that frame");
  const d = new Date(), p = (n) => String(n).padStart(2, "0");
  const stamp = `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}-${p(d.getHours())}${p(d.getMinutes())}`;
  const root = path.resolve(String(args.dir || "videos"), `${stamp}_${slug}`);
  if (fs.existsSync(root)) throw new Error(`exists: ${root}`);
  fs.mkdirSync(path.join(root, "assets/fonts"), { recursive: true }); fs.mkdirSync(path.join(root, "assets/voice"), { recursive: true }); fs.mkdirSync(path.join(root, "renders"), { recursive: true });
  const title = String(args.title || slug);
  const rate = args.rate !== undefined ? Number(args.rate) : lang === "th" ? 14.4 : null;
  const voice = String(args.voice || VOICE[lang] || VOICE.en);
  const esc = (s) => JSON.stringify(s).slice(1, -1);
  const fill = (s) => s.replaceAll("{{SLUG}}", slug).replaceAll("{{TITLE}}", esc(title).replace(/</g, "&lt;")).replaceAll("{{LANG}}", lang).replaceAll("{{VOICE}}", voice)
    .replaceAll("{{RATE}}", rate == null ? "null" : String(rate)).replaceAll("{{DATE}}", stamp.slice(0, 10)).replaceAll("{{ASPECT}}", aspect).replaceAll("{{W}}", String(A.w)).replaceAll("{{H}}", String(A.h))
    .replaceAll("{{SUBTOP}}", A.w > A.h ? "860" : "1310").replaceAll("{{ORIENT}}", A.orient).replaceAll("{{RES}}", A.res).replaceAll("{{DISCLOSURE}}", esc(DISCLOSURE[lang] || DISCLOSURE.en));
  const src = path.join(TEMPLATE, blank ? "blank" : "demo");
  for (const f of ["index.html", "captions.js", "scene.js"]) fs.writeFileSync(path.join(root, f), fill(fs.readFileSync(path.join(src, f), "utf8")));
  fs.writeFileSync(path.join(root, "video.json"), fill(fs.readFileSync(path.join(TEMPLATE, "video.json"), "utf8")));
  fs.cpSync(path.join(TEMPLATE, "engine"), path.join(root, "engine"), { recursive: true });
  fs.cpSync(path.join(TEMPLATE, "vendor"), path.join(root, "vendor"), { recursive: true });
  fs.copyFileSync(path.join(TEMPLATE, "look.css"), path.join(root, "look.css"));
  for (const f of fs.readdirSync(path.join(TEMPLATE, "fonts"))) fs.copyFileSync(path.join(TEMPLATE, "fonts", f), path.join(root, "assets/fonts", f));
  fs.writeFileSync(path.join(root, "timing.js"), "// written by `field-story voice`\nwindow.TTS_TIMING = null;\n");
  fs.copyFileSync(path.join(TEMPLATE, "hyperframes.json"), path.join(root, "hyperframes.json"));
  fs.writeFileSync(path.join(root, "package.json"), JSON.stringify({ name: slug, private: true, type: "module", scripts: { check: "npx --yes hyperframes@0.8.153 check", render: "npx --yes hyperframes@0.8.153 render" } }, null, 2) + "\n");
  fs.copyFileSync(path.join(TEMPLATE, "gitignore"), path.join(root, ".gitignore"));
  const rel = path.relative(process.cwd(), root) || root;
  console.log(`✓ ${rel} (${blank ? "blank 2-shot skeleton" : "oil-pan-fire demo, 7 shots"} · ${aspect} ${A.w}x${A.h} · narrated · voice ${voice})`);
  console.log(`  next: edit captions.js (script) and scene.js (pictures); the <section data-shot> list in index.html needs one per shot id, then`);
  console.log(`        field-story snapshot --project "${rel}"   → look at renders/frames/sheet.jpg`);
  console.log(`        field-story voice → check → snapshot → render`);
  return root;
}
// genhaha:35fbd1a5dda6
