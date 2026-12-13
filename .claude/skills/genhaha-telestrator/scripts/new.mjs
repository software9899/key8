// telestrator new <slug> — scaffold a project into ./videos/<YYYY-MM-DD-HHMM>_<slug>/ (in the current directory).
//   telestrator new cake --title "ใครกินเค้กชิ้นสุดท้าย?"     the demo clip (6 shots, ~30 s, one analyst narrator, a comic case) — edit it
//   telestrator new my-clip --blank --title "…" [--lang en]     a 2-shot skeleton
//   telestrator new cake-wide --title "…" --wide                the same demo laid out for 1920×1080 (16:9, YouTube / TV); `--aspect 16:9|9:16` is the same switch
//   options: [--dir videos] [--rate 14.4] [--voice <edge voice>] [--cover "line 1|[accent line 2]"] [--wide | --aspect 16:9|9:16]
// The aspect is stored in video.json (aspect / width / height) and index.html (#root data-width / data-height, body class): every other command reads it from there.
// A project cannot switch aspect later (the scene is laid out by hand for each shape): make a new one with --wide.
import fs from "node:fs";
import path from "node:path";
import { parseArgs, TEMPLATE } from "./lib/common.mjs";

const ASPECTS = { "16:9": { w: 1920, h: 1080, res: "landscape", cls: " wide", coverTop: 720, coverSize: "84,84" }, "9:16": { w: 1080, h: 1920, res: "portrait", cls: "", coverTop: 1236, coverSize: "78,78" } };
const parseAspect = (v) => {
  const s = String(v ?? "9:16").trim().toLowerCase().replace(/[x×/]/, ":").replace(/^(wide|landscape|horizontal)$/, "16:9").replace(/^(tall|portrait|vertical)$/, "9:16");
  const a = { "16:9": "16:9", "1920:1080": "16:9", "9:16": "9:16", "1080:1920": "9:16" }[s];
  if (!a) throw new Error(`--aspect "${v}" — use 16:9 (wide, 1920x1080, YouTube / TV) or 9:16 (vertical, 1080x1920, default)`);
  return a;
};
const VOICE = { th: "th-TH-NiwatNeural", en: "en-US-GuyNeural" };   // the analyst narrator (th-TH-PremwadeeNeural = a woman analyst)

export async function run(argv) {
  const args = parseArgs(argv);
  const slug = String(args._[0] || "").toLowerCase().replace(/[^a-z0-9-]+/g, "-").replace(/^-|-$/g, "");
  if (!slug) throw new Error('usage: telestrator new <slug> --title "…" [--blank] [--wide | --aspect 16:9|9:16] [--lang th|en] [--voice <edge voice>] [--dir videos]');
  const blank = !!args.blank, lang = String(args.lang || "th"), aspect = args.wide ? "16:9" : parseAspect(args.aspect === true ? undefined : args.aspect), A = ASPECTS[aspect];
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
    .replaceAll("{{VOICE}}", voice).replaceAll("{{ASPECT}}", aspect).replaceAll("{{W}}", String(A.w)).replaceAll("{{H}}", String(A.h)).replaceAll("{{RES}}", A.res).replaceAll("{{WIDE_CLASS}}", A.cls).replaceAll("{{COVER_TOP}}", String(A.coverTop)).replaceAll("{{COVER_SIZE}}", A.coverSize).replaceAll("{{RATE}}", rate == null ? "null" : String(rate)).replaceAll("{{DATE}}", stamp.slice(0, 10));
  const src = path.join(TEMPLATE, blank ? "blank" : "demo");
  for (const f of ["index.html", "captions.js", "video.json"]) fs.writeFileSync(path.join(root, f), fill(fs.readFileSync(path.join(src, f), "utf8")));
  fs.writeFileSync(path.join(root, "index.html"), fs.readFileSync(path.join(root, "index.html"), "utf8").replace(/<title>[^<]*<\/title>/, `<title>${title.replace(/</g, "&lt;")}</title>`));
  for (const f of ["tele-kit.js", "tele.css", "motion.js", "look.css", "gsap.min.js", "hyperframes.json"]) fs.copyFileSync(path.join(TEMPLATE, f), path.join(root, f));
  for (const f of fs.readdirSync(path.join(TEMPLATE, "fonts"))) fs.copyFileSync(path.join(TEMPLATE, "fonts", f), path.join(root, "assets/fonts", f));
  fs.writeFileSync(path.join(root, "timing.js"), "// written by `telestrator voice`\nwindow.TTS_TIMING = null;\n");
  fs.writeFileSync(path.join(root, ".gitignore"), ".env\nassets/voice/line-*\nrenders/frames/\nrenders/*.raw.mp4\n.hyperframes/\n");
  console.log(`✓ ${path.relative(process.cwd(), root) || root}${blank ? " (blank skeleton)" : " (demo clip)"} · ${aspect} (${A.w}×${A.h}) · voice ${voice}`);
  console.log(`  next: telestrator voice --project "${path.relative(process.cwd(), root)}"   (then check · frames · render)`);
  return root;
}
// genhaha:825b7c875374
