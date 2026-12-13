// bp summary — what the finished clip is: renders/<slug>-summary.md + .json (bp render writes it automatically). All free: $0.
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { parseArgs, projectDir, config, slugOf, loadCaptions, loadTiming, probeDuration, volumedetect } from "./lib/common.mjs";
import { cueList } from "./sfx.mjs";
const fmt = (n) => Math.round(n).toLocaleString("en-US");
const mmss = (s) => `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, "0")}`;

export async function writeSummary(root, { steps = [], wall_s = null } = {}) {
  const slug = slugOf(root), cfg = config(root), T = loadTiming(root), CAP = loadCaptions(root);
  const final = path.join(root, "renders", `${slug}-final.mp4`);
  if (!fs.existsSync(final)) throw new Error(`no ${path.relative(process.cwd(), final)} yet — run bp render`);
  const lines = CAP, shots = new Set(CAP.map((c) => c.shot)).size, chars = lines.reduce((a, c) => a + [...(c.say ?? c.text).replace(/[\[\]\s]/g, "")].length, 0);
  const D = probeDuration(final), v = volumedetect(final), bytes = fs.statSync(final).size;
  const [w, h, fps] = execFileSync("ffprobe", ["-v", "error", "-select_streams", "v:0", "-show_entries", "stream=width,height,r_frame_rate", "-of", "csv=p=0", final]).toString().trim().split(",");
  let brandFiles = "none imported"; try { const m = JSON.parse(fs.readFileSync(path.join(root, "assets/user/manifest.json"), "utf8")); brandFiles = m.files.map((f) => `${f.name} (${f.role})`).join(", ") || brandFiles; } catch {}
  let sfx = 0; try { sfx = cueList(root).length; } catch {}
  const S = {
    title: cfg.title, file: path.relative(root, final), created: new Date().toISOString(),
    video: { duration_s: +D.toFixed(2), size_mb: +(bytes / 1e6).toFixed(1), resolution: `${w}×${h}`, fps: +(fps.split("/").reduce((a, b) => a / b)).toFixed(2), shots, lines: lines.length,
      audio_mean_db: v.mean, audio_peak_db: v.max },
    voice: { engine: "edge-tts", voice: cfg.voice?.voice, language: cfg.voice?.language, chars, chars_per_s: T ? +(chars / T.duration).toFixed(1) : null },
    sound: { sfx_cues: sfx, music: cfg.music?.mood || "none" },
    time: { render_total_s: wall_s, steps },
    cost_usd: { voice: 0, music_sfx: 0, render: 0, total_cash: 0, note: "edge-tts, procedural music/SFX and a local render are free" },
  };
  const md = [
    `# ${S.title} — summary`, "",
    `| | |`, `|---|---|`,
    `| File | \`${S.file}\` |`,
    `| Duration | ${mmss(D)} (${D.toFixed(1)} s) · ${S.video.resolution} · ${S.video.fps} fps · ${S.video.size_mb} MB |`,
    `| Script | ${S.video.shots} shots · ${S.video.lines} lines · ${fmt(chars)} chars · ${S.voice.chars_per_s ?? "–"} chars/s |`,
    `| Voice | ${S.voice.engine} \`${S.voice.voice}\` (${S.voice.language}) |`,
    `| Sound | ${sfx} SFX cues · music: ${S.sound.music} · mean ${v.mean} dB / peak ${v.max} dB |`,
    `| Brand files | ${brandFiles} |`,
    wall_s != null ? `| Render time | ${wall_s.toFixed(0)} s${steps.length ? ` (${steps.map((s) => `${s.step} ${s.s.toFixed(1)} s`).join(" · ")})` : ""} |` : null,
    `| **Cash cost** | **$0.00** (free voice, music, SFX, local render) |`,
  ].filter((x) => x != null).join("\n") + "\n";
  fs.writeFileSync(path.join(root, "renders", `${slug}-summary.json`), JSON.stringify(S, null, 2) + "\n");
  fs.writeFileSync(path.join(root, "renders", `${slug}-summary.md`), md);
  return { S, md };
}


export async function run(argv) {
  const args = parseArgs(argv);
  const { md } = await writeSummary(projectDir(args));
  console.log(md);
}
// genhaha:5d28f9f8c6b9
