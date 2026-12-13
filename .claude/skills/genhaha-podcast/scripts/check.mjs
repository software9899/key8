// podcast check — HyperFrames lint/layout check + phone safe-area check. Fix every error before rendering.
//   podcast check [--project <dir>]
import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { parseArgs, projectDir, HF, loadTiming, loadCaptions } from "./lib/common.mjs";
import { run as safe } from "./safe.mjs";

export async function run(argv) {
  const args = parseArgs(argv);
  const root = projectDir(args);
  if (!loadTiming(root)) console.log("  ⚠ no voice yet (timing.js empty) — run podcast voice; timings below are placeholders");
  const html = fs.readFileSync(path.join(root, "index.html"), "utf8").replace(/^\s*\/\/.*$/gm, "");
  if (/Math\.random|Date\.now|new Date\(/.test(html)) console.log("  ⚠ index.html uses Math.random / Date.now — every frame must be a pure function of time");
  if (/<img\b|url\(https?:/i.test(html)) console.log("  ⚠ external or raster images found — avatars are code-drawn (initials); use a photo only if the user supplied their own");
  // speakers: every caption has a speaker defined in video.json, and no two speakers share a voice
  try {
    const cfg = JSON.parse(fs.readFileSync(path.join(root, "video.json"), "utf8")), spk = cfg.speakers || {};
    const caps = loadCaptions(root) || [];
    const unknown = [...new Set(caps.map((c) => c.speaker).filter((s) => s && !spk[s]))];
    if (unknown.length) console.log(`  ✗ captions use speaker(s) not in video.json → speakers: ${unknown.join(", ")}`);
    if (caps.some((c) => !c.speaker)) console.log("  ⚠ some captions have no speaker (they use the main voice and no circle lights up)");
    const vf = path.join(root, "assets/voice/voices.json");
    if (fs.existsSync(vf)) {
      const v = JSON.parse(fs.readFileSync(vf, "utf8")), byVoice = new Map();
      for (const o of v.cast) byVoice.set(o.voice + (o.pitch ? ` ${o.pitch}` : ""), [...(byVoice.get(o.voice + (o.pitch ? ` ${o.pitch}` : "")) || []), o.name]);
      console.log(`  voices: ${v.cast.map((o) => `${o.name}=${o.voice}${o.pitch ? " " + o.pitch : ""}`).join(" · ")}`);
      for (const [voice, names] of byVoice) if (names.length > 1) console.log(`  ✗ ${names.join(" and ")} share the voice ${voice} — give each speaker their own`);
    }
    const long = caps.filter((c) => [...c.text.replace(/[\[\]\s]/g, "")].length > 62);
    if (long.length) console.log(`  ⚠ long subtitle line(s) (> 62 characters, may need 3 rows): ${long.map((c) => c.key).join(", ")} — split into two chunks`);
  } catch (e) { console.log(`  ⚠ speaker check skipped: ${e.message}`); }
  const r = spawnSync("npx", [...HF, "check"], { cwd: root, stdio: "inherit" });
  const s = await safe(["--project", root]);
  if (r.status !== 0) { console.log("✗ hyperframes check failed (see above)"); return 1; }
  return s;
}
// genhaha:2358b87b825f
