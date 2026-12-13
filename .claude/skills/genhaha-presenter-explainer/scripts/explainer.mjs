#!/usr/bin/env node
// genhaha-presenter-explainer — a 9:16 explainer with a lip-synced presenter, diagrams / map / phone mock and karaoke subtitles,
// made with open-source tools only: edge-tts (voice), HyperFrames (picture), ffmpeg (sound). No API key, no account, no AI image service.
//
//   node explainer.mjs doctor
//   node explainer.mjs new <slug> [--title "…"] [--lang th|en] [--voice th-TH-PremwadeeNeural] [--presenter svg|png]
//   node explainer.mjs presenter [--project <dir>]   scan assets/presenter/*.png → presenter-manifest.js (voice/render run it too)
//   node explainer.mjs voice  [--project <dir>] [--rate 14.4]   edge-tts per line → voiceover.wav, timing.js (lines, per-character
//                                                    karaoke times, mouth envelope), scenes retimed, renders/<slug>.<lang>.srt
//   node explainer.mjs image --prompt "…" --out assets/user/x.png [--shape square|portrait|landscape] [--quality low|medium|high]
//                                                    OPTIONAL generated insert picture (PE_IMAGE=openai|gemini|cloudflare + that key)
//   Optional keys (shell env or ./.env): PE_TTS=elevenlabs|openai|gemini|cloudflare for the voice — see references/ai-providers.md
//   node explainer.mjs render [--project <dir>]      HyperFrames → renders/<slug>.mp4 (1080×1920, 30 fps, voice mixed in)
//   node explainer.mjs frames [--project <dir>] [--at 1,8,15]   grab JPG frames from the render to look at
import "./winfix.mjs";   // Windows: lets "npx" be started (no effect elsewhere)
import { applyProviderFlag, reexecFree, proHint } from "./lib/pro/index.mjs";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync, execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { makeEnv, pick, hasKey, synthesize, ttsSettings, generateImage, sniff } from "./providers.mjs";

// ---- browser for the render: HyperFrames downloads its own chrome-headless-shell (~100 MB) on the first render. When that is not cached but this
// computer already has Chrome / Microsoft Edge / Chromium, HyperFrames is told to use it (HYPERFRAMES_BROWSER_PATH): nothing to download.
function findBrowser() {
  const env = process.env.CHROME_PATH; if (env && fs.existsSync(env)) return env;
  const home = process.env.HOME || process.env.USERPROFILE || "", la = process.env.LOCALAPPDATA;
  const fixed = ["/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", "/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge", "/Applications/Chromium.app/Contents/MacOS/Chromium",
    "/Applications/Brave Browser.app/Contents/MacOS/Brave Browser", `${home}/Applications/Google Chrome.app/Contents/MacOS/Google Chrome`, `${home}/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge`,
    "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe", "C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe", "C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe", "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe",
    ...(la ? [`${la}\\Google\\Chrome\\Application\\chrome.exe`, `${la}\\Microsoft\\Edge\\Application\\msedge.exe`] : []),
    "/usr/bin/google-chrome", "/usr/bin/google-chrome-stable", "/opt/google/chrome/chrome", "/usr/bin/microsoft-edge", "/usr/bin/microsoft-edge-stable", "/opt/microsoft/msedge/msedge", "/usr/bin/chromium", "/usr/bin/chromium-browser", "/snap/bin/chromium"];
  return fixed.find((f) => fs.existsSync(f)) ?? null;
}
const browserName = (exe) => /edge|msedge/i.test(exe) ? "Microsoft Edge" : /brave/i.test(exe) ? "Brave" : /chromium/i.test(exe) ? "Chromium" : "Google Chrome";
function hasCachedShell() {
  const home = process.env.HOME || process.env.USERPROFILE || "";
  return ["hyperframes/chrome/chrome-headless-shell", "puppeteer/chrome-headless-shell"].some((d) => { try { return fs.readdirSync(`${home}/.cache/${d}`).length > 0; } catch { return false; } });
}
(function useSystemBrowser() {
  if (process.env.HYPERFRAMES_BROWSER_PATH || process.env.PUPPETEER_EXECUTABLE_PATH || hasCachedShell()) return;
  const exe = findBrowser(); if (exe) process.env.HYPERFRAMES_BROWSER_PATH = exe;
})();

const HERE = path.dirname(fileURLToPath(import.meta.url)), TEMPLATE = path.join(HERE, "..", "template");
const HF = process.env.EXPLAINER_HYPERFRAMES || "hyperframes@0.8.153";
const VOICES = { th: "th-TH-NiwatNeural", en: "en-US-GuyNeural" };
const SRT_LANG = { th: "th_TH", en: "en_US" };
const args = (() => { const a = { _: [] }; const v = process.argv.slice(3); for (let i = 0; i < v.length; i++) { if (v[i].startsWith("--")) { const k = v[i].slice(2); a[k] = v[i + 1] && !v[i + 1].startsWith("--") ? v[++i] : true; } else a._.push(v[i]); } return a; })();
const has = (cmd, a = ["-version"]) => spawnSync(cmd, a, { stdio: "ignore" }).status === 0;
const die = (m) => { console.error(`✗ ${m}`); process.exit(1); };

function edgeCmd() {
  if (has("edge-tts", ["--help"])) return ["edge-tts"];
  for (const py of ["python3", "python"]) if (spawnSync(py, ["-c", "import edge_tts"], { stdio: "ignore" }).status === 0) return [py, "-m", "edge_tts"];
  if (has("uvx", ["--version"])) return ["uvx", "edge-tts"];
  return null;
}
const projectDir = () => {
  const d = path.resolve(String(args.project || "."));
  if (!fs.existsSync(path.join(d, "index.html")) || !fs.existsSync(path.join(d, "captions.js"))) die(`not an explainer project: ${d} (needs index.html + captions.js; pass --project <dir>)`);
  return d;
};
const loadCaptions = (root) => { const m = { exports: {} }; new Function("module", "window", fs.readFileSync(path.join(root, "captions.js"), "utf8"))(m, undefined); return m.exports.CAPTIONS; };
const probe = (f) => +execFileSync("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", f]).toString().trim();
const patch = (html, id, attrs) => html.replace(new RegExp(`<([a-z]+)\\b([^>]*\\sid="${id}"[^>]*)>`), (m, tag, rest) => {
  for (const [k, v] of Object.entries(attrs)) rest = new RegExp(`\\s${k}="[^"]*"`).test(rest) ? rest.replace(new RegExp(`\\s${k}="[^"]*"`), ` ${k}="${v}"`) : `${rest} ${k}="${v}"`;
  return `<${tag}${rest}>`;
});
const srtTime = (s) => { const ms = Math.round(s * 1000), p = (n, w = 2) => String(n).padStart(w, "0"); return `${p(Math.floor(ms / 3600000))}:${p(Math.floor(ms / 60000) % 60)}:${p(Math.floor(ms / 1000) % 60)},${p(ms % 1000, 3)}`; };

// ---- presenter: scan assets/presenter/*.png → presenter-manifest.js ----
function scanPresenter(root) {
  const dir = path.join(root, "assets/presenter"); fs.mkdirSync(dir, { recursive: true });
  const cfg = JSON.parse(fs.readFileSync(path.join(root, "video.json"), "utf8")), want = cfg.presenter?.mode || "auto";
  const poses = {};
  for (const f of fs.readdirSync(dir).filter((f) => /\.(png|webp)$/i.test(f)).sort()) {
    const stem = f.replace(/\.(png|webp)$/i, ""), m = stem.match(/^(.*?)[-_]?(closed|open)$/i);
    const pose = (m ? m[1] : stem) || "neutral", kind = m ? m[2].toLowerCase() : "still";
    (poses[pose] ||= {})[kind] = `assets/presenter/${f}`;
  }
  const names = Object.keys(poses), png = want !== "svg" && names.length > 0;
  if (png) {
    if (!poses.neutral) { const first = names[0]; poses.neutral = poses[first]; console.log(`  ! no "neutral" pose — using "${first}" as the default pose`); }
    for (const [n, p] of Object.entries(poses)) if (p.open && !p.closed) console.log(`  ! pose "${n}" has -open but no -closed: add ${n}-closed.png (mouth shut)`);
    const sizes = new Set();
    for (const p of Object.values(poses)) for (const f of Object.values(p)) { try { sizes.add(execFileSync("ffprobe", ["-v", "error", "-select_streams", "v:0", "-show_entries", "stream=width,height", "-of", "csv=p=0:s=x", path.join(root, f)]).toString().trim()); } catch {} }
    if (sizes.size > 1) console.log(`  ! sprites have different sizes (${[...sizes].join(", ")}) — export every pose on the same canvas so the head does not jump`);
  }
  // static <img> tags for the sprites (HyperFrames only ships files it finds in the HTML source)
  const ip = path.join(root, "index.html"), tags = png ? Object.entries(poses).flatMap(([n, p]) => Object.entries(p).map(([k, f]) => `<img class="spr" data-pose="${n}" data-kind="${k}" src="${f}" alt="" />`)).join("") : "";
  let html = fs.readFileSync(ip, "utf8"); const re = /<!--sprites:begin-->[\s\S]*?<!--sprites:end-->/;
  if (re.test(html)) fs.writeFileSync(ip, html.replace(re, () => `<!--sprites:begin-->${tags}<!--sprites:end-->`));
  else if (png) console.log("  ! index.html has no <!--sprites:begin--><!--sprites:end--> block inside #p-sprites — add it so your PNGs ship");
  fs.writeFileSync(path.join(root, "presenter-manifest.js"), `// written by explainer.mjs presenter — do not edit\nwindow.PRESENTER = ${JSON.stringify({ mode: png ? "png" : "svg", poses: png ? poses : {} })};\n`);
  console.log(png ? `✓ presenter: your sprites (${Object.keys(poses).join(", ")})` : "✓ presenter: built-in vector presenter (drop PNGs in assets/presenter/ to use your own)");
}

const cmd = process.argv[2];
applyProviderFlag(cmd, process.argv.slice(3));   // voice --provider gemini|openai|elevenlabs|cloudflare|edge (Pro mode, optional)
if (cmd === "keys" || cmd === "image") { const pro = await import("./lib/pro/index.mjs"); process.exit(await (cmd === "keys" ? pro.runKeys : pro.runImage)(process.argv.slice(3))); }
if (cmd === "doctor") {
  let bad = 0; const ok = (m) => console.log(`  ✓ ${m}`), no = (m, fix) => { bad++; console.log(`  ✗ ${m} — ${fix}`); };
  +process.versions.node.split(".")[0] >= 22 ? ok(`Node ${process.versions.node}`) : no(`Node ${process.versions.node}`, "install Node 22+ (https://nodejs.org)");
  has("ffmpeg") && has("ffprobe") ? ok("ffmpeg + ffprobe") : no("ffmpeg missing", "brew install ffmpeg · apt install ffmpeg · winget install ffmpeg");
  edgeCmd() ? ok(`edge-tts (${edgeCmd().join(" ")})`) : no("edge-tts missing", "python3 -m pip install --user edge-tts   (or install uv)");
  has("npx", ["--version"]) ? ok("npx (HyperFrames is fetched on first render, with its own headless Chrome)") : no("npx missing", "comes with Node");
  { const b = hasCachedShell() ? "HyperFrames' own headless Chrome (cached)" : findBrowser() ? `${browserName(findBrowser())} on this computer (used for the render)` : null; b ? ok(`browser: ${b}`) : console.log("  · browser: none found yet — HyperFrames downloads its own headless Chrome on the first render (needs the internet). To skip the download install Google Chrome or Microsoft Edge."); }
  const env = makeEnv(process.cwd()), yn = (p) => (hasKey(env, p) ? "yes" : "no");
  console.log("\n  providers (optional — keys are never shown; no key = free defaults)");
  console.log(`    ELEVENLABS_API_KEY ${yn("elevenlabs")} · OPENAI_API_KEY ${yn("openai")} · GEMINI_API_KEY ${yn("gemini")} · CLOUDFLARE_ACCOUNT_ID + CLOUDFLARE_API_TOKEN ${yn("cloudflare")}`);
  const t = pick(env, "tts"), im = pick(env, "image");
  console.log(`    voice  → ${t.provider} (${t.note})${t.provider !== "edge" ? ` · model ${ttsSettings(env, t.provider).model}` : ""}`);
  console.log(`    images → ${im.provider || "your own PNGs"} (${im.note})`);
  console.log("    presenter → built-in vector (or your PNGs) · render → local HyperFrames");
  console.log(proHint());
  console.log(bad ? `\n${bad} thing(s) to install.` : "\nReady — cost per video: $0. Presenter: built-in, or your own PNGs in assets/presenter/.");
  process.exit(bad ? 1 : 0);
}
if (cmd === "new") {
  const slug = String(args._[0] || "").toLowerCase().replace(/[^a-z0-9-]+/g, "-").replace(/^-|-$/g, "");
  if (!slug) die("usage: explainer.mjs new <slug> [--title …] [--lang th|en] [--presenter svg|png]");
  const lang = args.lang === "en" ? "en" : "th", title = String(args.title || slug), root = path.resolve(slug);
  if (fs.existsSync(root)) die(`${root} already exists`);
  for (const d of ["assets/fonts", "assets/voice", "assets/presenter", "assets/user"]) fs.mkdirSync(path.join(root, d), { recursive: true });
  for (const f of fs.readdirSync(TEMPLATE)) if (f !== "fonts") fs.copyFileSync(path.join(TEMPLATE, f), path.join(root, f));
  for (const f of fs.readdirSync(path.join(TEMPLATE, "fonts"))) fs.copyFileSync(path.join(TEMPLATE, "fonts", f), path.join(root, "assets/fonts", f));
  const rate = args.rate ? Number(args.rate) : lang === "th" ? 14.4 : null;   // Thai speaking-rate default 14.4 chars/s
  for (const f of ["index.html", "video.json"]) {
    const p = path.join(root, f);
    fs.writeFileSync(p, fs.readFileSync(p, "utf8").replaceAll("{{SLUG}}", slug).replaceAll("{{TITLE}}", title.replace(/[<"]/g, "")).replaceAll("{{LANG}}", lang)
      .replaceAll("{{VOICE}}", String(args.voice || VOICES[lang])).replaceAll("{{RATE}}", String(rate)).replaceAll("{{DATE}}", new Date().toISOString().slice(0, 10)));
  }
  if (args.presenter === "png") { const p = path.join(root, "video.json"), j = JSON.parse(fs.readFileSync(p, "utf8")); j.presenter.mode = "png"; fs.writeFileSync(p, JSON.stringify(j, null, 2) + "\n"); }
  fs.writeFileSync(path.join(root, "assets/presenter/README.txt"), "Drop your presenter here (transparent PNG, half body, every file the same canvas size, e.g. 800x1200):\n  neutral-closed.png  neutral-open.png        required pair (mouth shut / mouth open)\n  point-closed.png    point-open.png          optional gesture pairs: any pose name you then use as  pose: \"point\"  in captions.js\n  wave.png                                    a file without -closed/-open is a still pose (no mouth change)\nNo files here = the built-in vector presenter. Only use a face you own or have permission to use.\n");
  fs.writeFileSync(path.join(root, "timing.js"), "window.TTS_TIMING = null;\n");
  scanPresenter(root);
  console.log(`✓ ${root}\n  next: write captions.js + the scenes in index.html, then  node explainer.mjs voice --project "${slug}"`);
  process.exit(0);
}
if (cmd === "presenter") { scanPresenter(projectDir()); process.exit(0); }
if (cmd === "voice") {
  const root = projectDir(), cfg = JSON.parse(fs.readFileSync(path.join(root, "video.json"), "utf8"));
  const env = makeEnv(root, process.cwd()), sel = pick(env, "tts"), prov = sel.provider;
  if (sel.bad) console.log(`  ! ${sel.note} — using ${prov}`);
  const edge = prov === "edge" ? edgeCmd() : null; if (prov === "edge" && !edge) die("edge-tts missing — python3 -m pip install --user edge-tts");
  const CAP = loadCaptions(root); if (!CAP?.length) die("captions.js has no lines");
  const lang = cfg.voice?.language || "th";
  if (prov !== "edge" && args.voice) env.PE_TTS_VOICE = String(args.voice);
  const voice = prov === "edge" ? String(args.voice || cfg.voice?.voice || VOICES[lang] || VOICES.th) : `${prov}:${ttsSettings(env, prov).voice}:${ttsSettings(env, prov).model}`;
  const target = args.rate ? Number(args.rate) : cfg.voice?.rate ?? null;
  const dir = path.join(root, "assets/voice"); fs.mkdirSync(dir, { recursive: true });
  const GAP_PHRASE = Number(cfg.gap_phrase ?? 0.03), GAP_SHOT = Number(cfg.gap_shot ?? 0.22), TAIL = Number(cfg.tail ?? 1.4), LEAD = 0.3, SR = 24000, ENV = 30;
  scanPresenter(root);
  // 1. one clip per line (cached by text + voice)
  const clips = [];
  for (const [i, c] of CAP.entries()) {
    const text = (c.say ?? c.text).replace(/[\[\]]/g, "").trim(), mp3 = path.join(dir, `line-${String(i).padStart(2, "0")}.mp3`), tag = `${mp3}.txt`;
    if (!fs.existsSync(mp3) || !fs.existsSync(tag) || fs.readFileSync(tag, "utf8") !== `${voice}|${text}`) {
      if (prov === "edge") {
        const extra = cfg.voice?.edge_pitch && cfg.voice.edge_pitch !== "+0Hz" ? [`--pitch=${cfg.voice.edge_pitch}`] : [];
        const r = spawnSync(edge[0], [...edge.slice(1), "--voice", voice, ...extra, "--text", text, "--write-media", mp3], { encoding: "utf8" });
        if (r.status !== 0) die(`edge-tts failed on line ${c.key}: ${(r.stderr || "").trim().split("\n").pop()}`);
      } else {
        try {
          const raw = `${mp3}.raw`; fs.writeFileSync(raw, await synthesize(env, prov, text));
          // cloud voices pad each clip with silence — trim both ends so the 14.4 chars/s fit measures speech only
          const sil = "silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.05";
          try { execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-i", raw, "-af", `${sil},areverse,${sil},areverse`, "-c:a", "libmp3lame", "-q:a", "2", mp3]); } finally { fs.rmSync(raw, { force: true }); }
        } catch (e) { reexecFree(prov, e.message, fileURLToPath(import.meta.url), process.argv.slice(2)); }
      }
      fs.writeFileSync(tag, `${voice}|${text}`);
    }
    clips.push({ c, mp3, d0: probe(mp3), chars: [...(c.say ?? c.text).replace(/[\s\[\]]/g, "")].length });
  }
  // 2. speaking rate: scale every clip with atempo so the spoken rate (chars/s, no spaces) matches the target (Thai default 14.4)
  const natural = clips.reduce((n, cl) => n + cl.chars, 0) / clips.reduce((n, cl) => n + cl.d0, 0);
  const tempo = target ? Math.min(1.35, Math.max(0.8, target / natural)) : 1;
  console.log(`natural ${natural.toFixed(1)} chars/s${target ? ` → tempo ${tempo.toFixed(2)} (target ${target})` : ""}`);
  clips.forEach((cl) => { cl.d = cl.d0 / tempo; });
  // 3. timeline: a short gap inside a shot, a longer one between shots
  let t = LEAD;
  const chunks = clips.map((cl, i) => {
    if (i > 0) t += cl.c.shot !== clips[i - 1].c.shot ? GAP_SHOT : GAP_PHRASE;
    t += Number(cl.c.pause) || 0;
    const start = t; t += cl.d;
    return { start: +start.toFixed(3), end: +t.toFixed(3), said: +t.toFixed(3) };
  });
  chunks.forEach((c, i) => { const nx = chunks[i + 1]; c.end = nx && clips[i + 1].c.shot === clips[i].c.shot ? nx.start : +(c.end + 0.25).toFixed(3); });
  const duration = +(t + TAIL).toFixed(2);
  // 4. one wav: each clip tempo-adjusted and delayed to its start, mixed, loudness-normalised
  const inputs = clips.flatMap((cl) => ["-i", cl.mp3]);
  const parts = clips.map((cl, i) => `[${i}:a]aresample=${SR},${tempo !== 1 ? `atempo=${tempo.toFixed(4)},` : ""}adelay=${Math.round(chunks[i].start * 1000)}:all=1[a${i}]`);
  const filter = `${parts.join(";")};${clips.map((_, i) => `[a${i}]`).join("")}amix=inputs=${clips.length}:normalize=0:duration=longest,apad=whole_dur=${duration},atrim=0:${duration},loudnorm=I=-16:TP=-1.5[out]`;
  const wav = path.join(dir, "voiceover.wav");
  execFileSync("ffmpeg", ["-y", "-loglevel", "error", ...inputs, "-filter_complex", filter, "-map", "[out]", "-ac", "1", "-ar", String(SR), wav]);
  // 5. mouth envelope (30 Hz): RMS of the final wav, normalised to its 95th percentile, fast attack / slow release
  const pcm = execFileSync("ffmpeg", ["-v", "error", "-i", wav, "-f", "s16le", "-ac", "1", "-ar", String(SR), "-"], { maxBuffer: 1 << 28 });
  const smp = new Int16Array(pcm.buffer, pcm.byteOffset, Math.floor(pcm.length / 2)), win = Math.round(SR / ENV), rms = [];
  for (let i = 0; i < smp.length; i += win) { let s = 0; const e = Math.min(smp.length, i + win); for (let j = i; j < e; j++) s += smp[j] * smp[j]; rms.push(Math.sqrt(s / Math.max(1, e - i)) / 32768); }
  const ref = [...rms].sort((a, b) => a - b)[Math.floor(rms.length * 0.95)] || 1e-3;
  let cur = 0; const envelope = rms.map((r) => { const v = Math.pow(Math.min(1, Math.max(0, (r / ref - 0.1) / 0.75)), 0.8); cur += (v - cur) * (v > cur ? 0.85 : 0.45); return +cur.toFixed(2); });
  // 6. per-character karaoke times: inside each line, characters are spread by the cumulative loudness (words land where the voice is)
  const chars = clips.map((cl, i) => {
    const plain = [...cl.c.text.replace(/[\[\]]/g, "")], a = chunks[i].start, b = chunks[i].said, n = plain.length;
    const f0 = Math.floor(a * ENV), f1 = Math.max(f0 + 1, Math.ceil(b * ENV)), cum = [0];
    for (let f = f0; f < f1; f++) cum.push(cum[cum.length - 1] + 0.06 + (envelope[f] || 0));
    const tot = cum[cum.length - 1], out = []; let k = 0;
    for (let j = 0; j < n; j++) { const want = (j / n) * tot; while (k < cum.length - 2 && cum[k + 1] < want) k++; out.push(+Math.max(a, (f0 + k) / ENV).toFixed(3)); }
    return out;
  });
  envelope.rate = ENV;
  fs.writeFileSync(path.join(root, "timing.js"), `// explainer.mjs voice — ${prov} ${voice}, tempo ${tempo.toFixed(2)}\nwindow.TTS_TIMING = ${JSON.stringify({ duration, voice, chunks, chars })};\nwindow.TTS_TIMING.envelope = ${JSON.stringify(envelope)};\nwindow.TTS_TIMING.envelope.rate = ${ENV};\n`);
  // 7. retime the scenes: each <section data-shot> starts 0.3 s before its first line and overlaps the next by 0.6 s
  let html = fs.readFileSync(path.join(root, "index.html"), "utf8");
  const secs = [...html.matchAll(/<section\b[^>]*\sid="([^"]+)"[^>]*data-shot="([^"]+)"[^>]*>/g)].map((m) => ({ id: m[1], shot: m[2] }));
  const starts = secs.map((s, i) => { if (i === 0) return 0; const k = clips.findIndex((cl) => cl.c.shot === s.shot); if (k < 0) die(`section #${s.id}: no caption for shot "${s.shot}"`); return +Math.max(0, chunks[k].start - 0.3).toFixed(2); });
  secs.forEach((s, i) => { const e = i < secs.length - 1 ? Math.min(duration, starts[i + 1] + 0.6) : duration; html = patch(html, s.id, { "data-start": starts[i], "data-duration": +(e - starts[i]).toFixed(2) }); });
  for (const id of ["root", "captions", "vo", "presenter"]) html = patch(html, id, { "data-duration": duration });
  fs.writeFileSync(path.join(root, "index.html"), html);
  // 8. SRT
  fs.mkdirSync(path.join(root, "renders"), { recursive: true });
  fs.writeFileSync(path.join(root, "renders", `${cfg.name || "video"}.${SRT_LANG[lang] || lang}.srt`),
    CAP.map((c, i) => `${i + 1}\n${srtTime(chunks[i].start)} --> ${srtTime(Math.min(chunks[i].end, chunks[i].said + 0.25))}\n${c.text.replace(/[\[\]]/g, "")}\n`).join("\n"));
  const spoken = clips.reduce((n, cl) => n + cl.chars, 0);
  console.log(`✓ assets/voice/voiceover.wav ${duration} s · ${clips.length} lines · ${secs.length} scenes · ${(spoken / clips.reduce((n, cl) => n + cl.d, 0)).toFixed(1)} chars/s (${voice})`);
  process.exit(0);
}
if (cmd === "render") {
  const root = projectDir(), cfg = JSON.parse(fs.readFileSync(path.join(root, "video.json"), "utf8"));
  if (!fs.existsSync(path.join(root, "assets/voice/voiceover.wav"))) die("no voice yet — run: node explainer.mjs voice");
  scanPresenter(root);
  fs.mkdirSync(path.join(root, "renders"), { recursive: true });
  const raw = path.join(os.tmpdir(), `explainer-${process.pid}.mp4`), out = path.join(root, "renders", `${cfg.name || "video"}.mp4`);
  console.log("rendering with HyperFrames (first run downloads it and a headless Chrome)…");
  const r = spawnSync("npx", ["--yes", HF, "render", "-o", raw, "--fps", "30"], { cwd: root, stdio: "inherit" });
  if (r.status !== 0) die("HyperFrames render failed — read the error above (often a scene code error: open index.html in Chrome to see it)");
  execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-i", raw, "-i", path.join(root, "assets/voice/voiceover.wav"), "-map", "0:v", "-map", "1:a", "-c:v", "copy", "-c:a", "aac", "-b:a", "192k", "-shortest", "-movflags", "+faststart", out]);
  fs.rmSync(raw, { force: true });
  console.log(`✓ ${out} (${probe(out).toFixed(1)} s)`);
  process.exit(0);
}
if (cmd === "frames") {
  const root = projectDir(), cfg = JSON.parse(fs.readFileSync(path.join(root, "video.json"), "utf8")), mp4 = path.join(root, "renders", `${cfg.name || "video"}.mp4`);
  if (!fs.existsSync(mp4)) die("no render yet — run: node explainer.mjs render");
  const d = probe(mp4), ts = args.at ? String(args.at).split(",").map(Number) : [0.6, d * 0.45, d - 1.2];
  for (const s of ts) { const f = path.join(root, `frame-${s.toFixed(1)}.jpg`); execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-ss", String(s), "-i", mp4, "-frames:v", "1", "-vf", "scale=540:960", f]); console.log(f); }
  process.exit(0);
}
console.log("usage: node explainer.mjs doctor | new <slug> | presenter | voice | image | render | frames   (see SKILL.md)");
// genhaha:40b37daf5e7d
