#!/usr/bin/env node
// genhaha-map-route — free toolset: a 9:16 satellite-map story video (real Sentinel-2 imagery from EOX, free, no key) drawn from code with
// Three.js; edge-tts for the voice, HyperFrames + headless Chrome/WebGL for the picture, ffmpeg for the sound. No API key, no account.
//
//   node route.mjs doctor                        check Node 22+, ffmpeg, edge-tts, npx, bundled kit, EOX reachability (--net)
//   node route.mjs new <slug> [--blank] [--title "…"] [--lang th|en] [--voice th-TH-PremwadeeNeural]   (default = the working Bangkok -> Chiang Mai train demo; --blank = a 2-stop skeleton)
//   node route.mjs layers [--project <dir>] [--add name=west,south,east,north] [--force]   download the satellite layers listed in layers.json
//   node route.mjs box --center lon,lat --width-deg 3 [--aspect 1.78]    print a bbox around a place (for layers.json)
//   node route.mjs dist lon,lat lon,lat          great-circle distance in km (same formula as the kit's distKm)
//   node route.mjs voice  [--project <dir>]      one edge-tts clip per caption line → assets/voice/voiceover.wav + timing.js, scenes retimed
//   node route.mjs check  [--project <dir>]      HyperFrames lint of index.html (errors must be 0)
//   node route.mjs frames [--project <dir>] [--at 1,6,12]   PNG snapshots at those seconds
//   node route.mjs music  [--project <dir>] [--mood warm|calm|bright|playful|dark|none]   free synthesized background bed (assets/music/bgm.wav), mixed by render
//   node route.mjs render [--project <dir>] [--software]    HyperFrames → renders/<slug>.mp4 with the voice mixed in
//   Everything is free and local: no API key, no account.
//
// Cloud version (more styles, better voices, nothing to install): https://videos.genhaha.com
import "./winfix.mjs";   // Windows: lets "npx" be started (no effect elsewhere)
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync, execFileSync } from "node:child_process";
import { writeBed } from "./music.mjs";
import { fileURLToPath } from "node:url";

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
const HF = process.env.MR_HYPERFRAMES || "hyperframes@0.8.153";
const VOICES = { th: "th-TH-NiwatNeural", en: "en-US-GuyNeural" };
const args = (() => { const a = { _: [] }; const v = process.argv.slice(3); for (let i = 0; i < v.length; i++) { if (v[i].startsWith("--")) { const k = v[i].slice(2); a[k] = v[i + 1] && !v[i + 1].startsWith("--") ? v[++i] : true; } else a._.push(v[i]); } return a; })();
const has = (cmd, a = ["-version"]) => spawnSync(cmd, a, { stdio: "ignore" }).status === 0;
const die = (m) => { console.error(`✗ ${m}`); process.exit(1); };

// edge-tts: the `edge-tts` command, else `python3 -m edge_tts`, else uvx
function edgeCmd() {
  if (has("edge-tts", ["--help"])) return ["edge-tts"];
  for (const py of ["python3", "python"]) if (spawnSync(py, ["-c", "import edge_tts"], { stdio: "ignore" }).status === 0) return [py, "-m", "edge_tts"];
  if (has("uvx", ["--version"])) return ["uvx", "edge-tts"];
  return null;
}
const projectDir = () => {
  const d = path.resolve(String(args.project || "."));
  if (!fs.existsSync(path.join(d, "index.html")) || !fs.existsSync(path.join(d, "captions.js"))) die(`not a map-route project: ${d} (needs index.html + captions.js; pass --project <dir>)`);
  return d;
};
const loadCaptions = (root) => { const m = { exports: {} }; new Function("module", "window", fs.readFileSync(path.join(root, "captions.js"), "utf8"))(m, undefined); return m.exports.CAPTIONS; };
const probe = (f) => +execFileSync("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", f]).toString().trim();
// set data-* attributes on the tag with this id
const patch = (html, id, attrs) => html.replace(new RegExp(`<([a-z]+)\\b([^>]*\\sid="${id}"[^>]*)>`), (m, tag, rest) => {
  for (const [k, v] of Object.entries(attrs)) rest = new RegExp(`\\s${k}="[^"]*"`).test(rest) ? rest.replace(new RegExp(`\\s${k}="[^"]*"`), ` ${k}="${v}"`) : `${rest} ${k}="${v}"`;
  return `<${tag}${rest}>`;
});

const cmd = process.argv[2];
const UA = { "User-Agent": "genhaha-map-route/1 (video explainer maps; cached, few requests; https://videos.genhaha.com)" };
const EOX = (bbox, w, h) => `https://tiles.maps.eox.at/wms?service=WMS&version=1.1.1&request=GetMap&layers=s2cloudless&styles=&srs=EPSG:4326&bbox=${bbox}&width=${w}&height=${h}&format=image/jpeg`;
const redact = (m) => String(m).replace(/key=[^&\s"]+/g, "key=***");
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const CACHE = process.env.MR_CACHE || path.join(process.env.HOME || process.env.USERPROFILE || os.tmpdir(), ".cache", "genhaha-map");
const haversine = ([a, b], [c, d]) => { const R = 6371.0088, r = Math.PI / 180, dl = (c - a) * r, dp = (d - b) * r, h = Math.sin(dp / 2) ** 2 + Math.cos(b * r) * Math.cos(d * r) * Math.sin(dl / 2) ** 2; return 2 * R * Math.asin(Math.sqrt(h)); };
const num = (x) => String(x).split(",").map(Number);
if (cmd === "dist") {
  const P = args._.map(num); if (P.length < 2 || P.some((a) => a.length !== 2 || a.some(isNaN))) die("usage: route.mjs dist lon,lat lon,lat [lon,lat …]   (e.g. 98.99,18.79 100.50,13.75; with more points it prints each leg and the total along them)");
  let tot = 0; P.slice(1).forEach((b, i) => { const d = haversine(P[i], b); tot += d; if (P.length > 2) console.log(`  leg ${i + 1}: ${d.toFixed(1)} km`); });
  console.log(`${tot.toFixed(1)} km ${P.length > 2 ? "along these points (straight pieces, shorter than the real track)" : "straight line"}`); process.exit(0);
}
if (cmd === "box") {
  const c = num(args.center || ""), wd = Number(args["width-deg"] || 3), asp = Number(args.aspect || 1.78);
  if (c.length !== 2 || c.some(isNaN)) die("usage: route.mjs box --center lon,lat [--width-deg 3] [--aspect 1.78]   (aspect = height / width in degrees; 1.78 = phone portrait)");
  const hd = wd * asp; console.log([c[0] - wd / 2, c[1] - hd / 2, c[0] + wd / 2, c[1] + hd / 2].map((x) => +x.toFixed(3)).join(",")); process.exit(0);
}
if (cmd === "layers") {
  const root = projectDir(), lf = path.join(root, "layers.json"), L = fs.existsSync(lf) ? JSON.parse(fs.readFileSync(lf, "utf8")) : [];
  if (args.add) { const [n, b] = String(args.add).split("="); const bb = num(b || ""); if (!n || bb.length !== 4 || bb.some(isNaN)) die("--add name=west,south,east,north"); L.push({ name: n, bbox: bb }); fs.writeFileSync(lf, JSON.stringify(L, null, 2) + "\n"); }
  if (!L.length) die("layers.json is empty — add boxes: [{ \"name\": \"base\", \"bbox\": [west, south, east, north] }, …] or --add name=w,s,e,n");
  if (L.length > 10) console.log(`! ${L.length} layers — keep to ~8; more is slower and rarely needed`);
  fs.mkdirSync(path.join(root, "assets/gen"), { recursive: true }); fs.mkdirSync(path.join(CACHE, "eox"), { recursive: true }); 
  const out = []; let fetched = 0;
  for (const l of L) {
    if (!/^[a-z0-9-]+$/.test(l.name || "")) die(`layer name "${l.name}": use a-z 0-9 -`);
    let bbox = l.bbox; 
    const file = `assets/gen/${l.name}.jpg`, dest = path.join(root, file);
    let key, url, headers = UA;
    {
      if (!bbox || bbox.length !== 4) die(`layer ${l.name}: needs bbox [west,south,east,north]`);
      const [w0, s0, e0, n0] = bbox, ratio = (n0 - s0) / (e0 - w0);
      const W = l.width || Math.round(Math.min(1536, ratio > 1 ? 1536 / ratio : 1536)), H = l.height || Math.round(Math.min(1536, W * ratio));
      key = `${bbox.join("_")}_${W}x${H}.jpg`; url = EOX(bbox.join(","), W, H);
    }
    const cf = path.join(CACHE, "eox", key);
    if (!fs.existsSync(cf) || args.force) {
      if (fetched++) await sleep(1200);   // be polite: one request at a time, a pause between, cached afterwards
      let buf = null, err = "";
      for (let a = 0; a < 3 && !buf; a++) {
        try { const r = await fetch(url, { headers }); const ct = r.headers.get("content-type") || ""; if (r.ok && ct.includes("image")) buf = Buffer.from(await r.arrayBuffer()); else err = `HTTP ${r.status} ${ct} ${redact((await r.text()).slice(0, 160))}`; }
        catch (e) { err = redact(e.message); }
        if (!buf) await sleep(2000 * (a + 1));
      }
      if (!buf) die(`layer ${l.name}: download failed (${err}). Check the internet and the box; try again later.`);
      fs.writeFileSync(cf, buf);
    }
    fs.copyFileSync(cf, dest);
    console.log(`✓ ${file}  EOX ${bbox.join(",")}${fs.existsSync(cf) ? "" : ""}`);
    out.push({ name: l.name, file, bbox });
  }
  fs.writeFileSync(path.join(root, "layers.js"), `// written by route.mjs layers — the page loads these with MK.layer()\nwindow.MAP_LAYERS = ${JSON.stringify(out)};\n`);
  const cfgf = path.join(root, "video.json"), cfg = JSON.parse(fs.readFileSync(cfgf, "utf8"));
  cfg.sources = [...new Set([...(cfg.sources || []), "Sentinel-2 cloudless – https://s2maps.eu by EOX IT Services GmbH (Contains modified Copernicus Sentinel data 2016), CC BY 4.0"])];
  fs.writeFileSync(cfgf, JSON.stringify(cfg, null, 2) + "\n");
  console.log(`\n${out.length} layer(s) ready (cache: ${CACHE}). Credit line is added to the clip by MK.credits().`); process.exit(0);
}
if (cmd === "doctor") {
  let bad = 0; const ok = (m) => console.log(`  ✓ ${m}`), no = (m, fix) => { bad++; console.log(`  ✗ ${m} — ${fix}`); };
  +process.versions.node.split(".")[0] >= 22 ? ok(`Node ${process.versions.node}`) : no(`Node ${process.versions.node}`, "install Node 22+ (https://nodejs.org)");
  has("ffmpeg") && has("ffprobe") ? ok("ffmpeg + ffprobe") : no("ffmpeg missing", "brew install ffmpeg · apt install ffmpeg · winget install ffmpeg");
  edgeCmd() ? ok(`edge-tts (${edgeCmd().join(" ")})`) : no("edge-tts missing", "python3 -m pip install --user edge-tts   (or install uv)");
  has("npx", ["--version"]) ? ok("npx (HyperFrames is fetched on first render, with its own headless Chrome)") : no("npx missing", "comes with Node")
  { const b = hasCachedShell() ? "HyperFrames' own headless Chrome (cached)" : findBrowser() ? `${browserName(findBrowser())} on this computer (used for the render)` : null; b ? ok(`browser: ${b}`) : console.log("  · browser: none found yet — HyperFrames downloads its own headless Chrome on the first render (needs the internet). To skip the download install Google Chrome or Microsoft Edge."); };
  fs.existsSync(path.join(TEMPLATE, "vendor/three.module.min.js")) && fs.existsSync(path.join(TEMPLATE, "map-kit.mjs")) && fs.existsSync(path.join(TEMPLATE, "route-kit.mjs")) && fs.existsSync(path.join(TEMPLATE, "demo/index.html")) && fs.existsSync(path.join(TEMPLATE, "map-data.js")) && fs.existsSync(path.join(TEMPLATE, "vendor/gsap.min.js")) ? ok("Three.js r158 + GSAP + map kit + borders (world + Thailand 77 provinces) bundled in template (no CDN)") : no("template/vendor missing", "re-download the skill zip");
  console.log("\n  satellite     -> EOX Sentinel-2 cloudless, free, no key\n  voice         -> edge-tts, free, no key");
  if (args.net) { try { const r = await fetch(EOX("96,4,97,5", 64, 64), { headers: UA }); console.log(r.ok && /image/.test(r.headers.get("content-type") || "") ? "  ✓ EOX WMS reachable" : `  ✗ EOX WMS answered ${r.status}`); } catch (e) { console.log(`  ✗ EOX WMS not reachable (${e.message}) — layers need the internet`); } }
  console.log(bad ? `\n${bad} thing(s) to install.` : "\nReady — cost per video: $0.");
  process.exit(bad ? 1 : 0);
}
if (cmd === "new") {
  const slug = String(args._[0] || "").toLowerCase().replace(/[^a-z0-9-]+/g, "-").replace(/^-|-$/g, "");
  if (!slug) die("usage: route.mjs new <slug> [--title …] [--lang th|en]");
  const lang = args.lang === "en" ? "en" : "th", title = String(args.title || slug), root = path.resolve(slug);
  if (fs.existsSync(root)) die(`${root} already exists`);
  fs.mkdirSync(path.join(root, "assets/voice"), { recursive: true });
  fs.cpSync(TEMPLATE, root, { recursive: true, filter: (src) => !/[\\/]template[\\/](demo|blank)$/.test(src) });   // shared kit: vendor/ (Three.js, GSAP), fonts/, map-kit, route-kit
  fs.cpSync(path.join(TEMPLATE, args.blank ? "blank" : "demo"), root, { recursive: true });
  fs.renameSync(path.join(root, "fonts"), path.join(root, "assets/fonts"));
  for (const f of ["index.html", "video.json"]) {
    const p = path.join(root, f);
    fs.writeFileSync(p, fs.readFileSync(p, "utf8").replaceAll("{{SLUG}}", slug).replaceAll("{{TITLE}}", title.replace(/[<"]/g, "")).replaceAll("{{LANG}}", lang)
      .replaceAll("{{VOICE}}", String(args.voice || VOICES[lang])).replaceAll("{{RATE}}", "null").replaceAll("{{DATE}}", new Date().toISOString().slice(0, 10))
      );
  }
  fs.writeFileSync(path.join(root, "timing.js"), "window.TTS_TIMING = null;\n");
  fs.writeFileSync(path.join(root, "layers.js"), "window.MAP_LAYERS = [];\n");
  console.log(`✓ ${root}\n  next: edit layers.json (bounding boxes), run  node route.mjs layers --project "${slug}" , write captions.js + the scenes in index.html, then  node route.mjs check && node route.mjs voice --project "${slug}"`);
  process.exit(0);
}
if (cmd === "voice") {
  const root = projectDir(), cfg = JSON.parse(fs.readFileSync(path.join(root, "video.json"), "utf8"));
  const prov = "edge", edge = prov === "edge" ? edgeCmd() : null; if (prov === "edge" && !edge) die("edge-tts missing — python3 -m pip install --user edge-tts");
  const CAP = loadCaptions(root); if (!CAP?.length) die("captions.js has no lines");
  const voice = String(args.voice || cfg.voice?.voice || VOICES[cfg.voice?.language] || VOICES.th);
  const dir = path.join(root, "assets/voice"); fs.mkdirSync(dir, { recursive: true });
  const GAP_PHRASE = Number(cfg.gap_phrase ?? 0.03), GAP_SHOT = Number(cfg.gap_shot ?? 0.22), TAIL = Number(cfg.tail ?? 1.4), LEAD = 0.3;
  // 1. one clip per line (cached by text + voice)
  const clips = [];
  for (const [i, c] of CAP.entries()) {
    const text = (c.say ?? c.text).replace(/[\[\]]/g, "").trim(), ext = prov === "edge" ? "mp3" : prov === "gemini" ? "wav" : "mp3";
    const mp3 = path.join(dir, `line-${String(i).padStart(2, "0")}.${ext}`), tag = `${mp3}.txt`, want = `${prov}|${voice}|${text}`;
    if (!fs.existsSync(mp3) || !fs.existsSync(tag) || fs.readFileSync(tag, "utf8") !== want) {
      if (prov === "edge") {
        let r; for (let k = 0; k < 3; k++) {   // the free service sometimes answers "NoAudioReceived": retry with a pause
          r = spawnSync(edge[0], [...edge.slice(1), "--voice", voice, "--text", text, "--write-media", mp3], { encoding: "utf8" });
          if (r.status === 0) break; Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 1500 * (k + 1));
        }
        if (r.status !== 0) die(`edge-tts failed on line ${c.key}: ${(r.stderr || "").trim().split("\n").pop()}\n  The free service refuses some exact sentences for some voices (th-TH-PremwadeeNeural most often). Reword that line a little (or give it a "say"), or run again with --voice th-TH-NiwatNeural.`);
      }
      fs.writeFileSync(tag, want);
    }
    clips.push({ c, mp3, d: probe(mp3) });
  }
  // 2. lay the lines on a timeline: a short gap inside a shot, a longer one between shots
  let t = LEAD;
  const chunks = clips.map((cl, i) => {
    if (i > 0) t += cl.c.shot !== clips[i - 1].c.shot ? GAP_SHOT : GAP_PHRASE;
    t += Number(cl.c.pause) || 0;
    const start = t; t += cl.d;
    return { start: +start.toFixed(3), end: +t.toFixed(3), said: +t.toFixed(3) };
  });
  chunks.forEach((c, i) => { const nx = chunks[i + 1]; c.end = nx && clips[i + 1].c.shot === clips[i].c.shot ? nx.start : +(c.end + 0.25).toFixed(3); });
  const duration = +(t + TAIL).toFixed(2);
  // 3. one wav: each clip delayed to its start, mixed, loudness-normalised
  const inputs = clips.flatMap((cl) => ["-i", cl.mp3]);
  const parts = clips.map((cl, i) => `[${i}:a]aresample=24000,adelay=${Math.round(chunks[i].start * 1000)}:all=1[a${i}]`);
  const filter = `${parts.join(";")};${clips.map((_, i) => `[a${i}]`).join("")}amix=inputs=${clips.length}:normalize=0:duration=longest,apad=whole_dur=${duration},atrim=0:${duration},loudnorm=I=-16:TP=-1.5[out]`;
  execFileSync("ffmpeg", ["-y", "-loglevel", "error", ...inputs, "-filter_complex", filter, "-map", "[out]", "-ac", "1", "-ar", "24000", path.join(dir, "voiceover.wav")]);
  fs.writeFileSync(path.join(root, "timing.js"), `// route.mjs voice — ${prov} ${voice}\nwindow.TTS_TIMING = ${JSON.stringify({ duration, voice, chunks })};\n`);
  // 4. retime the scenes: each <section data-shot> starts 0.3 s before its first line and overlaps the next by 0.6 s
  let html = fs.readFileSync(path.join(root, "index.html"), "utf8");
  const secs = [...html.matchAll(/<section\b[^>]*\sid="([^"]+)"[^>]*data-shot="([^"]+)"[^>]*>/g)].map((m) => ({ id: m[1], shot: m[2] }));
  const starts = secs.map((s, i) => { if (i === 0) return 0; const k = clips.findIndex((cl) => cl.c.shot === s.shot); if (k < 0) die(`section #${s.id}: no caption for shot "${s.shot}"`); return +Math.max(0, chunks[k].start - 0.3).toFixed(2); });
  secs.forEach((s, i) => { const e = i < secs.length - 1 ? Math.min(duration, starts[i + 1] + 0.6) : duration; html = patch(html, s.id, { "data-start": starts[i], "data-duration": +(e - starts[i]).toFixed(2) }); });
  for (const id of ["root", "stage", "captions", "vo"]) html = patch(html, id, { "data-duration": duration });
  fs.writeFileSync(path.join(root, "index.html"), html);
  console.log(`✓ assets/voice/voiceover.wav ${duration} s · ${clips.length} lines · ${secs.length} scenes (${prov}: ${voice})`);
  process.exit(0);
}
const hf = (sub, extra = [], o = {}) => spawnSync("npx", ["--yes", HF, sub, ...extra], { cwd: o.cwd, stdio: o.stdio || "inherit", encoding: "utf8" });
if (cmd === "check") {
  const root = projectDir(); console.log("HyperFrames check (nested_structure / contrast warnings are expected; errors must be 0)…");
  process.exit(hf("check", [], { cwd: root }).status === 0 ? 0 : 1);
}
if (cmd === "frames") {
  const root = projectDir(), ts = String(args.at || "1,5,10").split(",").map((x) => x.trim()).filter(Boolean);
  const r = hf("snapshot", ["--at", ts.join(",")], { cwd: root }); process.exit(r.status === 0 ? 0 : 1);
}
if (cmd === "music") {
  const root = projectDir(), cf = path.join(root, "video.json"), cfg = JSON.parse(fs.readFileSync(cf, "utf8"));
  if (args.mood) { cfg.music = { ...(cfg.music || {}), mood: String(args.mood) }; if (args.level) cfg.music.level = Number(args.level); fs.writeFileSync(cf, JSON.stringify(cfg, null, 2) + "\n"); }
  const mood = cfg.music?.mood || "none"; if (mood === "none") { console.log("music: none (use --mood warm|calm|bright|playful|dark)"); process.exit(0); }
  const dur = fs.existsSync(path.join(root, "assets/voice/voiceover.wav")) ? probe(path.join(root, "assets/voice/voiceover.wav")) : 30;
  const f = writeBed(root, mood, dur, (a) => execFileSync("ffmpeg", ["-y", "-loglevel", "error", ...a]));
  console.log(`✓ ${path.relative(root, f)} · mood ${mood} · level ${cfg.music?.level ?? 0.12} (mixed under the voice by render)`); process.exit(0);
}
if (cmd === "render") {
  const root = projectDir(), cfg = JSON.parse(fs.readFileSync(path.join(root, "video.json"), "utf8"));
  if (!fs.existsSync(path.join(root, "assets/voice/voiceover.wav"))) die("no voice yet — run: node route.mjs voice");
  fs.mkdirSync(path.join(root, "renders"), { recursive: true });
  const raw = path.join(os.tmpdir(), `map-${process.pid}.mp4`), out = path.join(root, "renders", `${cfg.name || "video"}.mp4`);
  console.log("rendering with HyperFrames + WebGL (first run downloads it and a headless Chrome; a map takes ~2–4× the clip length)…");
  const r = hf("render", ["-o", raw, "--fps", "30", ...(args.software ? ["--no-browser-gpu"] : [])], { cwd: root });
  if (r.status !== 0) die("HyperFrames render failed — read the error above (scene code error: run `route.mjs frames` or open index.html through `npx hyperframes preview`; no GPU: add --software)");
  const vo = path.join(root, "assets/voice/voiceover.wav"), mood = cfg.music?.mood || "none";
  let bed = null; if (mood === "file") bed = ["bgm.wav", "bgm.mp3"].map((x) => path.join(root, "assets/music", x)).find((x) => fs.existsSync(x)) || null;
  else if (mood !== "none") bed = writeBed(root, mood, probe(vo), (a) => execFileSync("ffmpeg", ["-y", "-loglevel", "error", ...a]));
  if (bed) {   // bed under the voice, ducked while the voice talks
    const lv = Number(cfg.music?.level ?? 0.12);
    execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-i", raw, "-i", vo, "-i", bed, "-filter_complex", `[1:a]asplit=2[v][k];[2:a]aresample=44100,volume=${lv}[b];[b][k]sidechaincompress=threshold=0.02:ratio=6:attack=30:release=500[d];[v]aresample=44100[v2];[v2][d]amix=inputs=2:normalize=0:duration=first[a]`, "-map", "0:v", "-map", "[a]", "-c:v", "copy", "-c:a", "aac", "-b:a", "192k", "-shortest", "-movflags", "+faststart", out]);
  } else execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-i", raw, "-i", vo, "-map", "0:v", "-map", "1:a", "-c:v", "copy", "-c:a", "aac", "-b:a", "192k", "-shortest", "-movflags", "+faststart", out]);
  fs.rmSync(raw, { force: true });
  console.log(`✓ ${out} (${probe(out).toFixed(1)} s)`);
  process.exit(0);
}
console.log("usage: node route.mjs doctor | new <slug> | layers | voice | music | check | frames | render   (see SKILL.md)");
// genhaha:915fb0ee0889
