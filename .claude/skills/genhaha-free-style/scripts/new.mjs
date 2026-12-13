// free new <slug> — scaffold a project from the template into ./videos/<YYYY-MM-DD-HHMM>_<slug>/ (in the current directory).
//   free new sky-blue --title "ทำไมท้องฟ้าเป็นสีฟ้า" [--lang th|en] [--voice th-TH-PremwadeeNeural] [--dir videos] [--rate 14.4]
import fs from "node:fs";
import path from "node:path";
import { parseArgs, TEMPLATE } from "./lib/common.mjs";

const VOICES = { th: "th-TH-NiwatNeural", en: "en-US-GuyNeural" };

export async function run(argv) {
  const args = parseArgs(argv);
  const slug = String(args._[0] || "").toLowerCase().replace(/[^a-z0-9-]+/g, "-").replace(/^-|-$/g, "");
  if (!slug) throw new Error('usage: free new <slug> --title "…" [--lang th|en] [--voice <edge voice>] [--dir videos]');
  const lang = String(args.lang || "th");
  const d = new Date(), p = (n) => String(n).padStart(2, "0");
  const stamp = `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}-${p(d.getHours())}${p(d.getMinutes())}`;
  const root = path.resolve(String(args.dir || "videos"), `${stamp}_${slug}`);
  if (fs.existsSync(root)) throw new Error(`exists: ${root}`);
  fs.mkdirSync(path.join(root, "assets/fonts"), { recursive: true });
  fs.mkdirSync(path.join(root, "renders"), { recursive: true });
  const title = String(args.title || slug);
  const rate = args.rate !== undefined ? Number(args.rate) : lang === "th" ? 14.4 : null;
  const fill = (s) => s.replaceAll("{{SLUG}}", slug).replaceAll("{{TITLE}}", JSON.stringify(title).slice(1, -1)).replaceAll("{{LANG}}", lang)
    .replaceAll("{{VOICE}}", String(args.voice || VOICES[lang] || VOICES.en)).replaceAll("{{RATE}}", rate == null ? "null" : String(rate))
    .replaceAll("{{DATE}}", `${stamp.slice(0, 10)}`).replaceAll("{{HOOK_LINE_1}}", lang === "th" ? "หัวเรื่อง" : "Headline").replaceAll("{{HOOK_LINE_2}}", lang === "th" ? "สั้นๆ" : "in one line");
  for (const f of ["index.html", "captions.js", "video.json"]) fs.writeFileSync(path.join(root, f), fill(fs.readFileSync(path.join(TEMPLATE, f), "utf8")));
  fs.writeFileSync(path.join(root, "index.html"), fs.readFileSync(path.join(root, "index.html"), "utf8").replace(/<title>[^<]*<\/title>/, `<title>${title.replace(/</g, "&lt;")}</title>`));
  for (const f of ["motion.js", "svg-kit.js", "icons.js", "free-kit.js", "look.css"]) fs.copyFileSync(path.join(TEMPLATE, f), path.join(root, f));
  fs.mkdirSync(path.join(root, "vendor"), { recursive: true }); fs.mkdirSync(path.join(root, "assets/user"), { recursive: true });
  fs.copyFileSync(path.join(TEMPLATE, "vendor/gsap.min.js"), path.join(root, "vendor/gsap.min.js"));
  for (const f of fs.readdirSync(path.join(TEMPLATE, "fonts"))) fs.copyFileSync(path.join(TEMPLATE, "fonts", f), path.join(root, "assets/fonts", f));
  fs.writeFileSync(path.join(root, "timing.js"), "// written by `free voice`\nwindow.TTS_TIMING = null;\n");
  fs.writeFileSync(path.join(root, ".gitignore"), "assets/voice/line-*\nrenders/frames/\nrenders/*.raw.mp4\n.hyperframes/\n");
  console.log(`✓ ${path.relative(process.cwd(), root) || root}`);
  console.log(`  next: write captions.js + scenes in index.html, then  free voice --project "${path.relative(process.cwd(), root)}"`);
  return root;
}
// genhaha:a1cec595132f
