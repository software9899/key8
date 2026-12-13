// podcast new <slug> — scaffold a project into ./videos/<YYYY-MM-DD-HHMM>_<slug>/ (in the current directory).
//   podcast new ai-jobs --title "AI จะแย่งงานเราไหม"            the demo dialogue ต้น (host) + ฝน (guest), ~30 s — edit it
//   podcast new my-talk --blank --title "…" [--lang en]         a 3-line skeleton
//   options: [--dir videos] [--rate 14.4] [--host-voice <edge voice>] [--guest-voice <edge voice>] [--topic "label at the top"] [--cover "line 1|[accent line 2]"]
import fs from "node:fs";
import path from "node:path";
import { parseArgs, TEMPLATE } from "./lib/common.mjs";

// default casting: a man for the host, a woman for the guest (edge-tts, free)
const CAST = { th: ["th-TH-NiwatNeural", "th-TH-PremwadeeNeural"], en: ["en-US-GuyNeural", "en-US-AriaNeural"] };

export async function run(argv) {
  const args = parseArgs(argv);
  const slug = String(args._[0] || "").toLowerCase().replace(/[^a-z0-9-]+/g, "-").replace(/^-|-$/g, "");
  if (!slug) throw new Error('usage: podcast new <slug> --title "…" [--blank] [--lang th|en] [--host-voice <edge voice>] [--guest-voice <edge voice>] [--dir videos]');
  const blank = !!args.blank, lang = String(args.lang || "th");
  const d = new Date(), p = (n) => String(n).padStart(2, "0");
  const stamp = `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}-${p(d.getHours())}${p(d.getMinutes())}`;
  const root = path.resolve(String(args.dir || "videos"), `${stamp}_${slug}`);
  if (fs.existsSync(root)) throw new Error(`exists: ${root}`);
  fs.mkdirSync(path.join(root, "assets/fonts"), { recursive: true });
  fs.mkdirSync(path.join(root, "renders"), { recursive: true });
  const title = String(args.title || slug);
  const rate = args.rate !== undefined ? Number(args.rate) : lang === "th" ? 14.4 : null;
  const [va, vb] = [String(args["host-voice"] || (CAST[lang] || CAST.en)[0]), String(args["guest-voice"] || (CAST[lang] || CAST.en)[1])];
  const esc = (s) => JSON.stringify(s).slice(1, -1);
  const fill = (s) => s.replaceAll("{{SLUG}}", slug).replaceAll("{{TITLE_COVER}}", esc(String(args.cover || title))).replaceAll("{{TITLE}}", esc(title)).replaceAll("{{TOPIC}}", esc(String(args.topic || title))).replaceAll("{{LANG}}", lang)
    .replaceAll("{{VOICE_A}}", va).replaceAll("{{VOICE_B}}", vb).replaceAll("{{VOICE}}", va).replaceAll("{{RATE}}", rate == null ? "null" : String(rate)).replaceAll("{{DATE}}", stamp.slice(0, 10));
  const src = path.join(TEMPLATE, blank ? "blank" : "demo");
  for (const f of ["index.html", "captions.js", "video.json"]) fs.writeFileSync(path.join(root, f), fill(fs.readFileSync(path.join(src, f), "utf8")));
  fs.writeFileSync(path.join(root, "index.html"), fs.readFileSync(path.join(root, "index.html"), "utf8").replace(/<title>[^<]*<\/title>/, `<title>${title.replace(/</g, "&lt;")}</title>`));
  for (const f of ["podcast.js", "motion.js", "look.css", "gsap.min.js"]) fs.copyFileSync(path.join(TEMPLATE, f), path.join(root, f));
  for (const f of fs.readdirSync(path.join(TEMPLATE, "fonts"))) fs.copyFileSync(path.join(TEMPLATE, "fonts", f), path.join(root, "assets/fonts", f));
  const cfg = JSON.parse(fs.readFileSync(path.join(root, "video.json"), "utf8"));
  fs.writeFileSync(path.join(root, "timing.js"), `// written by \`podcast voice\`\nwindow.SPEAKERS = ${JSON.stringify(cfg.speakers)};\nwindow.TTS_TIMING = null;\n`);
  fs.writeFileSync(path.join(root, ".gitignore"), ".env\nassets/voice/line-*\nrenders/frames/\nrenders/*.raw.mp4\n.hyperframes/\n");
  console.log(`✓ ${path.relative(process.cwd(), root) || root}${blank ? " (blank skeleton)" : " (demo dialogue)"} · speakers: ${Object.entries(cfg.speakers).map(([k, v]) => `${k}=${v.name} (${v.voice})`).join(" · ")}`);
  console.log(`  next: podcast voice --project "${path.relative(process.cwd(), root)}"   (then check · frames · render)`);
  return root;
}
// genhaha:2358b87b825f
