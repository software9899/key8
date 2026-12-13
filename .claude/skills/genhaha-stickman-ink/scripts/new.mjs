// stickman-ink new <slug> — scaffold a project into ./videos/<YYYY-MM-DD-HHMM>_<slug>/ (in the current directory).
//   stickman-ink new trash --title "ถังขยะมีคนอยู่"       the demo clip (6 shots, ~30 s, one narrator, a man + a blob in a trash can) — edit it
//   stickman-ink new my-clip --blank --title "…" [--lang en]     a 2-shot, one-narrator skeleton
//   options: [--dir videos] [--rate 14.4] [--voice <edge voice>] [--voice2 <edge voice of the 2nd speaker>] [--cover "line 1|[accent line 2]"]
import fs from "node:fs";
import path from "node:path";
import { parseArgs, TEMPLATE } from "./lib/common.mjs";

const VOICE = { th: "th-TH-NiwatNeural", en: "en-US-GuyNeural" };   // first speaker / narrator: a man
const VOICE2 = { th: "th-TH-PremwadeeNeural", en: "en-US-AriaNeural" };   // second speaker: a woman (edge-tts has only these two Thai voices)

export async function run(argv) {
  const args = parseArgs(argv);
  const slug = String(args._[0] || "").toLowerCase().replace(/[^a-z0-9-]+/g, "-").replace(/^-|-$/g, "");
  if (!slug) throw new Error('usage: stickman-ink new <slug> --title "…" [--blank] [--lang th|en] [--voice <edge voice>] [--dir videos]');
  const blank = !!args.blank, lang = String(args.lang || "th");
  const d = new Date(), p = (n) => String(n).padStart(2, "0");
  const stamp = `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}-${p(d.getHours())}${p(d.getMinutes())}`;
  const root = path.resolve(String(args.dir || "videos"), `${stamp}_${slug}`);
  if (fs.existsSync(root)) throw new Error(`exists: ${root}`);
  fs.mkdirSync(path.join(root, "assets/fonts"), { recursive: true });
  fs.mkdirSync(path.join(root, "renders"), { recursive: true });
  const title = String(args.title || slug);
  const rate = args.rate !== undefined ? Number(args.rate) : lang === "th" ? 14.4 : null;
  const voice = String(args.voice || VOICE[lang] || VOICE.en);
  const esc = (s) => JSON.stringify(s).slice(1, -1);
  const fill = (s) => s.replaceAll("{{SLUG}}", slug).replaceAll("{{TITLE_COVER}}", esc(String(args.cover || title))).replaceAll("{{TITLE}}", esc(title)).replaceAll("{{LANG}}", lang)
    .replaceAll("{{VOICE2}}", String(args.voice2 || VOICE2[lang] || VOICE2.en)).replaceAll("{{VOICE}}", voice).replaceAll("{{RATE}}", rate == null ? "null" : String(rate)).replaceAll("{{DATE}}", stamp.slice(0, 10));
  const src = path.join(TEMPLATE, blank ? "blank" : "demo");
  for (const f of ["index.html", "captions.js", "video.json"]) fs.writeFileSync(path.join(root, f), fill(fs.readFileSync(path.join(src, f), "utf8")));
  fs.writeFileSync(path.join(root, "index.html"), fs.readFileSync(path.join(root, "index.html"), "utf8").replace(/<title>[^<]*<\/title>/, `<title>${title.replace(/</g, "&lt;")}</title>`));
  for (const f of ["stick2d-kit.js", "stick.css", "motion.js", "look.css", "gsap.min.js", "hyperframes.json"]) fs.copyFileSync(path.join(TEMPLATE, f), path.join(root, f));
  for (const f of fs.readdirSync(path.join(TEMPLATE, "fonts"))) fs.copyFileSync(path.join(TEMPLATE, "fonts", f), path.join(root, "assets/fonts", f));
  fs.writeFileSync(path.join(root, "timing.js"), "// written by `stickman-ink voice`\nwindow.TTS_TIMING = null;\n");
  fs.writeFileSync(path.join(root, ".gitignore"), ".env\nassets/voice/line-*\nrenders/frames/\nrenders/*.raw.mp4\n.hyperframes/\n");
  console.log(`✓ ${path.relative(process.cwd(), root) || root}${blank ? " (blank skeleton)" : " (demo clip)"} · voice ${voice}`);
  console.log(`  next: stickman-ink voice --project "${path.relative(process.cwd(), root)}"   (then check · frames · render)`);
  return root;
}
// genhaha:381a7fa71147
