// stickman2 plate — Pro mode (optional): one AI sketch-style picture ("plate") per shot, drawn with the user's own image key, then animated by the clip.
//   stickman2 plate --shot hook --scene "the everyman in the red hoodie holds a bag of chips and looks happy" [--cast everyman|businessman|both|none]
//                   [--provider openai|gemini|cloudflare] [--quality low|medium] [--project <dir>] [--dry-run]
//   stickman2 plate --all                 every shot in plates.json  { "hook": { "scene": "…", "cast": "everyman" }, … } (stops at the first failure — no loops)
//   stickman2 plate --sync                rewrite plates.js from the files that exist (a shot without a plate uses the code-drawn scene automatically)
//   stickman2 plate --list                print the locked style / cast / negative blocks (same text as references/ai-prompts.md)
// A plate is a full-bleed 9:16 picture on a pure white page: numbers, chips, subtitles and moving props are laid over it by code.
import fs from "node:fs";
import path from "node:path";
import { runImage } from "./lib/pro/index.mjs";

export const STYLE = "Hand-drawn whiteboard doodle illustration in vertical 9:16 portrait format. Simple stick-figure characters with a perfectly round white head, wobbly black marker pen outlines of slightly uneven thickness, expressive faces (eyebrows, small mouth, wide round eyes), flat spot colours only with no shading and no gradients, pure white background with lots of empty white space. Mostly empty page: keep the top 26 percent and the bottom 22 percent of the picture completely empty white, keep everything inside the middle 70 percent of the width. Simple doodle props only and one tiny sketchy ground scribble under the feet.";
export const CAST = {
  everyman: "EVERYMAN: a stick figure with a round white head, a few short black spiky hair strokes, wearing a bright RED hooded sweatshirt (hood down, drawstrings, front pocket), dark blue trousers, black shoes.",
  businessman: "BUSINESSMAN: a stick figure with a round white head, neat short black hair, wearing a plain WHITE dress shirt and a BLACK necktie, dark grey trousers, black shoes, confident half-lidded eyes, one raised eyebrow and a small smirk.",
};
export const NEG = "Pure white background, no text, no letters, no numbers, no logos, no watermark. Only these colours: black marker line, red hoodie, green banknotes, wood brown, soft yellow coin. No 3D, no photo, no realistic anatomy, no shadows, no gradients, no copyrighted characters.";

const flag = (a, n) => { const i = a.indexOf(`--${n}`); return i < 0 ? undefined : a[i + 1] && !a[i + 1].startsWith("--") ? a[i + 1] : true; };
const projectOf = (a) => path.resolve(typeof flag(a, "project") === "string" ? flag(a, "project") : ".");

export function sync(proj) {
  const dir = path.join(proj, "assets/gen"), map = {};
  if (fs.existsSync(dir)) for (const f of fs.readdirSync(dir)) { const m = /^plate-(.+)\.(png|jpg|jpeg|webp)$/i.exec(f); if (m) map[m[1]] = `assets/gen/${f}`; }
  fs.writeFileSync(path.join(proj, "plates.js"), `// written by \`stickman2 plate\` — shots listed here use an AI picture plate, every other shot uses the code-drawn scene\nwindow.PLATES = ${JSON.stringify(map, null, 2)};\n`);
  return map;
}
export const buildPrompt = (scene, cast = "both") => {
  const c = cast === "none" ? [] : cast === "both" ? [CAST.everyman, CAST.businessman] : [CAST[cast] || CAST.everyman];
  return [STYLE, ...c, `Scene: ${scene.replace(/[.\s]+$/, "")}.`, NEG].join(" ");
};

export async function run(argv) {
  const proj = projectOf(argv);
  if (flag(argv, "list")) { console.log(`STYLE:\n${STYLE}\n\nCAST (paste the matching block into every prompt):\n${Object.values(CAST).join("\n")}\n\nNEGATIVE:\n${NEG}`); return 0; }
  if (flag(argv, "sync")) { const m = sync(proj); console.log(`plates.js: ${Object.keys(m).length} plate(s) ${Object.keys(m).join(", ")}`); return 0; }
  const pass = ["provider", "quality", "dry-run", "cap"].flatMap((n) => { const v = flag(argv, n); return v === undefined ? [] : v === true ? [`--${n}`] : [`--${n}`, String(v)]; });
  const one = async (shot, scene, cast) => {
    const code = await runImage(["--prompt", buildPrompt(scene, cast), "--name", `plate-${shot}`, "--shape", "portrait", "--project", proj, ...pass]);
    sync(proj); return code;
  };
  if (flag(argv, "all")) {
    const f = path.join(proj, "plates.json"); if (!fs.existsSync(f)) throw new Error("no plates.json in the project");
    const spec = JSON.parse(fs.readFileSync(f, "utf8"));
    for (const [shot, v] of Object.entries(spec)) {
      if (fs.existsSync(path.join(proj, "assets/gen", `plate-${shot}.png`)) && !flag(argv, "force")) { console.log(`· ${shot}: already made`); continue; }
      const code = await one(shot, v.scene, v.cast || "both");
      if (code === 3) { console.log("Stopping here: the remaining shots use the free code-drawn pictures. Nothing else changes."); return 0; }
      if (code) return code;
    }
    return 0;
  }
  const shot = flag(argv, "shot"), scene = flag(argv, "scene");
  if (typeof shot !== "string" || typeof scene !== "string") { console.error('usage: stickman2 plate --shot <id> --scene "<english scene>" [--cast everyman|businessman|both|none] | --all | --sync | --list'); return 1; }
  return one(shot, scene, typeof flag(argv, "cast") === "string" ? flag(argv, "cast") : "both");
}
// genhaha:ba95890b09fd
