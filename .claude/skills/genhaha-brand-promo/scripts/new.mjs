// bp new <slug> — scaffold a project from the template into ./videos/<YYYY-MM-DD-HHMM>_<slug>/ (in the current directory).
//   bp new lane-coffee --title "Lane Coffee" [--lang th|en] [--voice th-TH-PremwadeeNeural] [--dir videos] [--rate 14.4]
//        [--brand "Lane Coffee"] [--accent "#d9532b"] [--demo]
//   --demo   start from the finished sample (fictional café "Lane Coffee" with a code-drawn logo) instead of the blank skeleton
import fs from "node:fs";
import path from "node:path";
import { parseArgs, TEMPLATE } from "./lib/common.mjs";

const VOICES = { th: "th-TH-NiwatNeural", en: "en-US-GuyNeural" };
const copyDir = (from, to) => fs.cpSync(from, to, { recursive: true });

export async function run(argv) {
  const args = parseArgs(argv);
  const slug = String(args._[0] || "").toLowerCase().replace(/[^a-z0-9-]+/g, "-").replace(/^-|-$/g, "");
  if (!slug) throw new Error('usage: bp new <slug> --title "…" [--lang th|en] [--voice <edge voice>] [--brand "Name"] [--accent "#hex"] [--demo]');
  const lang = String(args.lang || "th");
  const d = new Date(), p = (n) => String(n).padStart(2, "0");
  const stamp = `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}-${p(d.getHours())}${p(d.getMinutes())}`;
  const root = path.resolve(String(args.dir || "videos"), `${stamp}_${slug}`);
  if (fs.existsSync(root)) throw new Error(`exists: ${root}`);
  fs.mkdirSync(path.join(root, "assets/user"), { recursive: true });
  fs.mkdirSync(path.join(root, "renders"), { recursive: true });
  const title = String(args.title || slug), brand = String(args.brand || title);
  const accent = /^#[0-9a-f]{6}$/i.test(String(args.accent || "")) ? String(args.accent) : "#d9532b";
  const rate = args.rate !== undefined ? Number(args.rate) : lang === "th" ? 14.4 : null;
  const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;");
  const fill = (s) => s.replaceAll("{{SLUG}}", slug).replaceAll("{{TITLE}}", JSON.stringify(title).slice(1, -1)).replaceAll("{{LANG}}", lang)
    .replaceAll("{{VOICE}}", String(args.voice || VOICES[lang] || VOICES.en)).replaceAll("{{RATE}}", rate == null ? "null" : String(rate))
    .replaceAll("{{DATE}}", stamp.slice(0, 10)).replaceAll("{{BRAND}}", esc(brand)).replaceAll("{{ACCENT}}", accent);
  const src = args.demo ? path.join(TEMPLATE, "demo") : TEMPLATE;
  for (const f of ["index.html", "captions.js", "video.json"]) fs.writeFileSync(path.join(root, f), fill(fs.readFileSync(path.join(src, f), "utf8")));
  fs.writeFileSync(path.join(root, "index.html"), fs.readFileSync(path.join(root, "index.html"), "utf8").replace(/<title>[^<]*<\/title>/, `<title>${esc(title)}</title>`));
  for (const f of ["motion.js", "svg-kit.js", "icons.js", "free-kit.js", "look.css"]) fs.copyFileSync(path.join(TEMPLATE, f), path.join(root, f));
  copyDir(path.join(TEMPLATE, "vendor"), path.join(root, "vendor"));
  copyDir(path.join(TEMPLATE, "assets/fonts"), path.join(root, "assets/fonts"));
  if (args.demo && fs.existsSync(path.join(src, "assets/user"))) copyDir(path.join(src, "assets/user"), path.join(root, "assets/user"));
  fs.writeFileSync(path.join(root, "timing.js"), "// written by `bp voice`\nwindow.TTS_TIMING = null;\n");
  fs.writeFileSync(path.join(root, ".gitignore"), "assets/voice/line-*\nrenders/frames/\nrenders/*.raw.mp4\n.hyperframes/\n.env\n");
  const rel = path.relative(process.cwd(), root) || root;
  console.log(`✓ ${rel}${args.demo ? "  (demo: fictional café — replace it with the real brand)" : ""}`);
  console.log(`  next: bp import <logo> --name logo   (and photos), then write captions.js + scenes in index.html, then  bp voice --project "${rel}"`);
  return root;
}
// genhaha:5d28f9f8c6b9
