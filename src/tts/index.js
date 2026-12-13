import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";
import { config } from "../config.js";
import { run, probeDuration } from "../render/proc.js";
import { helper } from "../helper.js";
import { forMms, mmsPhrases } from "./thai-text.js";
import { synthEdgeMp3, isEdgeVoice } from "./edge.js";

const cacheDir = path.join(config.dataDir, "files", "tts-cache");
fs.mkdirSync(cacheDir, { recursive: true });

const LEAD = 0.3, GAP = 0.06, TAIL = 0.6;

async function synthGoogle(text, lang, voice, speed, out) {
  const res = await fetch(`https://texttospeech.googleapis.com/v1/text:synthesize?key=${encodeURIComponent(config.googleTtsKey)}`, {
    method: "POST", headers: { "content-type": "application/json" },
    body: JSON.stringify({
      input: { text },
      voice: { languageCode: lang === "th" ? "th-TH" : "en-US", name: voice },
      audioConfig: { audioEncoding: "LINEAR16", sampleRateHertz: 24000, speakingRate: speed },
    }),
  });
  if (!res.ok) throw new Error(`Google TTS ${res.status}: ${(await res.text()).slice(0, 200)}`);
  const { audioContent } = await res.json();
  fs.writeFileSync(out, Buffer.from(audioContent, "base64"));
}

async function synthEspeak(text, lang, _voice, speed, out) {
  const raw = `${out}.raw.wav`;
  await run("espeak-ng", ["-v", lang === "th" ? "th" : "en-us", "-s", String(Math.round(165 * speed)), "-w", raw, text]);
  await run(config.ffmpeg, ["-y", "-loglevel", "error", "-i", raw, "-ar", "24000", "-ac", "1", out]);
  fs.unlinkSync(raw);
}

// macOS built-in voices (`say`): free, offline, and far clearer for Thai than espeak.
async function synthMac(text, lang, _voice, speed, out) {
  const raw = `${out}.aiff`;
  if (config.helperUrl) fs.writeFileSync(raw, Buffer.from(await (await helper("/tts", { text, lang, speed })).arrayBuffer()));
  else await run("say", ["-v", lang === "th" ? config.macVoices.th : config.macVoices.en, "-r", String(Math.round(175 * speed)), "-o", raw, "--", text]);
  await run(config.ffmpeg, ["-y", "-loglevel", "error", "-i", raw, "-ar", "24000", "-ac", "1", out]);
  fs.unlinkSync(raw);
}

/* ---------- offline Thai voice: Meta MMS through sherpa-onnx (src/tts/mms-worker.cjs) ---------- */
const MMS_VERSION = "mms-2"; // phrase pauses, Thai digits, and natural speaking rate
let mmsChars = null;
const mmsAllowed = () => (mmsChars ||= new Set(fs.readFileSync(path.join(config.mmsDir, "model", "tokens.txt"), "utf8")
  .split("\n").map((l) => l.slice(0, l.lastIndexOf(" "))).filter(Boolean)));

/** Speak many lines in one worker process (the model loads once, and its memory is freed when the worker exits). */
function mmsWorker(items, onDone) {
  return new Promise((resolve, reject) => {
    const child = spawn(process.execPath, [fileURLToPath(new URL("./mms-worker.cjs", import.meta.url))], { stdio: ["pipe", "pipe", "pipe"] });
    let buf = "", err = "";
    const timer = setTimeout(() => { child.kill("SIGKILL"); reject(new Error("Thai voice (mms) timed out")); }, 15 * 60e3);
    child.stdout.on("data", (d) => { buf += d; let n; while ((n = buf.indexOf("\n")) >= 0) { const line = buf.slice(0, n); buf = buf.slice(n + 1); try { onDone?.(JSON.parse(line).i); } catch {} } });
    child.stderr.on("data", (d) => (err += d));
    child.on("error", (e) => { clearTimeout(timer); reject(e); });
    child.on("close", (code) => { clearTimeout(timer); code === 0 ? resolve() : reject(new Error(`Thai voice (mms) failed: ${(err || `exit ${code}`).trim().slice(-300)}`)); });
    child.stdin.end(JSON.stringify({ pkgDir: config.mmsDir, modelDir: path.join(config.mmsDir, "model"), items }));
  });
}

/* ---------- Microsoft Edge voices (Niwat / Premwadee): the default; the offline voice takes over if the service fails ---------- */
export const EDGE_VOICES = { th: { male: "th-TH-NiwatNeural", female: "th-TH-PremwadeeNeural" }, en: { male: "en-US-AndrewNeural", female: "en-US-AvaNeural" } };
/** "female" / "male" / an edge voice name -> the edge voice to use for this language */
export const edgeVoiceFor = (lang, voice) => isEdgeVoice(voice) && voice.startsWith(lang === "en" ? "en-" : "th-") ? voice
  : (EDGE_VOICES[lang] || EDGE_VOICES.th)[/female|หญิง|premwadee|ava/i.test(String(voice || "")) ? "female" : "male"];
async function synthEdge(text, lang, voice, speed, out) {
  const mp3 = `${out}.mp3`;
  fs.writeFileSync(mp3, await synthEdgeMp3(text, voice, { speed }));
  await run(config.ffmpeg, ["-y", "-loglevel", "error", "-i", mp3, "-ar", "24000", "-ac", "1", out]);
  fs.unlinkSync(mp3);
}
const edgeDown = new Map(); // voice -> until: after a failure that voice uses the offline voice for a while (others keep working)
const fallbackProvider = () => fs.existsSync(path.join(config.mmsDir, "model", "model.onnx")) ? "mms" : process.platform === "darwin" || config.helperUrl ? "macos" : "espeak";
// each run passes its provider down explicitly (voice runs can overlap: studio, batch, MCP)
const useMms = (lang, prov = config.ttsProvider) => prov === "mms" && lang === "th"; // the MMS model is Thai only; English falls back to espeak
const cachePath = (text, lang, voice, speed, prov = config.ttsProvider) => {
  const tag = useMms(lang, prov) ? MMS_VERSION : prov === "mms" ? "espeak" : prov;
  const key = crypto.createHash("sha1").update([tag, prov === "macos" ? config.macVoices[lang] : "", lang, voice, speed.toFixed(3), text].join("|")).digest("hex");
  return path.join(cacheDir, `${key}.wav`);
};

async function synthLine(text, lang, voice, speed, prov) {
  const out = cachePath(text, lang, voice, speed, prov);
  if (!fs.existsSync(out)) {
    if (prov === "edge") await synthEdge(text, lang, voice, speed, out);
    else if (prov === "google") await synthGoogle(text, lang, voice, speed, out);
    else if (prov === "macos") await synthMac(text, lang, voice, speed, out);
    else await synthEspeak(text, lang, voice, speed, out);
  }
  return { file: out, duration: await probeDuration(out) };
}

const plain = (s) => String(s || "").replace(/[\[\]]/g, "");

async function synthAll(script, lang, voice, speed, onProgress) {
  if (config.ttsProvider !== "edge") return synthAllWith(null, script, lang, voice, speed, onProgress);
  const ev = edgeVoiceFor(lang, voice);
  if (Date.now() >= (edgeDown.get(ev) || 0)) {
    try { return await synthAllWith("edge", script, lang, ev, speed, onProgress); }
    catch (e) { edgeDown.set(ev, Date.now() + 10 * 60e3); console.error(`edge voice ${ev} failed, using ${fallbackProvider()} for it for 10 min:`, e.message); }
  }
  const items = await synthAllWith(fallbackProvider(), script, lang, voice, speed, onProgress);
  items.fallback = true;
  return items;
}
async function synthAllWith(prov, script, lang, voice, speed, onProgress) {
  prov ||= config.ttsProvider;
  const items = [];
  script.shots.forEach((sh, si) => sh.lines.forEach((l, li) => items.push({ si, li, text: l.t, speak: plain(l.say || l.t) })));
  if (useMms(lang, prov)) return synthAllMms(items, lang, voice, speed, onProgress);
  let done = 0;
  // small parallelism keeps TTS quota friendly
  const pool = prov === "edge" ? 3 : 4; let next = 0;
  await Promise.all(Array.from({ length: pool }, async () => {
    while (next < items.length) {
      const it = items[next++];
      Object.assign(it, await synthLine(it.speak, lang, voice, speed, prov));
      onProgress?.(++done / items.length);
    }
  }));
  return items;
}

async function synthAllMms(items, lang, voice, speed, onProgress) {
  const allowed = mmsAllowed();
  items.forEach((it) => { it.file = cachePath(it.speak, lang, voice, speed, "mms"); });
  const todo = [...new Map(items.filter((it) => !fs.existsSync(it.file)).map((it) => [it.file, it])).values()];
  let done = items.length - todo.length;
  onProgress?.(done / items.length);
  if (todo.length) {
    const raw = (f) => `${f}.16k.wav`;
    await mmsWorker(todo.map((it) => ({ phrases: mmsPhrases(it.speak).map((phrase) => forMms(phrase, allowed)).filter(Boolean), speed, out: raw(it.file) })), () => onProgress?.(++done / items.length * 0.95));
    // same format as the other voices: 24 kHz mono
    for (const it of todo) {
      await run(config.ffmpeg, ["-y", "-loglevel", "error", "-i", raw(it.file), "-ar", "24000", "-ac", "1", it.file]);
      fs.rmSync(raw(it.file), { force: true });
    }
  }
  for (const it of items) it.duration = await probeDuration(it.file);
  onProgress?.(1);
  return items;
}

function layout(script, items) {
  let t = LEAD;
  const timeline = items.map((it) => { const start = t, end = t + it.duration; t = end + GAP; return { si: it.si, li: it.li, text: it.text, start: +start.toFixed(3), end: +end.toFixed(3), file: it.file }; });
  const shots = script.shots.map((sh, si) => {
    const ls = timeline.filter((x) => x.si === si);
    return { ...sh, start: ls[0].start, end: ls[ls.length - 1].end };
  });
  const total = +(timeline[timeline.length - 1].end + TAIL).toFixed(3);
  return { script: { ...script, shots }, timeline, total };
}

/**
 * Make the narration for a script.
 * opts: { lang, voice, speed (1 = normal), targetSeconds, maxSeconds, silent, dir, onProgress }
 * Returns { audio, timeline, total, speed, note }
 */
export async function generateVoice(script, opts) {
  const lang = opts.lang || "th";
  const voice = config.ttsProvider === "edge" ? edgeVoiceFor(lang, opts.voice) : config.ttsProvider === "macos" ? config.macVoices[lang] : opts.voice || config.voices[lang];
  if (opts.silent) {
    // no narration: each line stays up for reading time
    let t = LEAD;
    const items = [];
    script.shots.forEach((sh, si) => sh.lines.forEach((l, li) => { const d = Math.max(1.6, plain(l.t).length / (14 * (opts.speed || 1)) + 0.4); items.push({ si, li, text: l.t, duration: d }); t += d; }));
    const lay = layout(script, items);
    return { ...lay, audio: null, speed: opts.speed || 1, voice: null, note: "silent: no narration" };
  }
  let speed = opts.speed || 1;
  if (config.ttsProvider === "mms" && lang === "th") speed = Math.min(speed, 1);
  let items = await synthAll(script, lang, voice, speed, (p) => opts.onProgress?.(p * 0.5));
  let lay = layout(script, items);
  let note = items.fallback ? `เสียง ${voice} ใช้ไม่ได้ชั่วคราว ใช้เสียงสำรองแทน` : "";
  const goal = Math.min(opts.maxSeconds || Infinity, opts.targetSeconds ? opts.targetSeconds * 1.1 : Infinity);
  if (lay.total > goal) {
    // Auto speed-up stays small: Thai from `say` (Kanya) / espeak turns unintelligible past ~+10%; Google holds up a bit better.
    // Beyond that the note below asks for a shorter script instead of rushing the voice.
    const cap = config.ttsProvider === "mms" && lang === "th" ? speed : Math.max(speed, ["google", "edge"].includes(config.ttsProvider) ? 1.15 : 1.1);
    const want = Math.min(cap, Math.max(0.85, speed * (lay.total / Math.min(goal, opts.targetSeconds || goal))));
    if (want > speed + 0.01) {
      speed = +want.toFixed(3);
      items = await synthAll(script, lang, voice, speed, (p) => opts.onProgress?.(0.5 + p * 0.4));
      lay = layout(script, items);
      note = `speed adjusted to ${Math.round((speed - 1) * 100)}% to fit`;
    }
    if (lay.total > goal) {
      const over = Math.ceil((lay.total - goal) * 12.5);
      note += `${note ? "; " : ""}still ${Math.round(lay.total - goal)} s too long: cut about ${over} characters`;
    }
  }
  // Mix every line at its start time into one narration track.
  const audio = path.join(opts.dir, "narration.wav");
  const args = ["-y", "-loglevel", "error"];
  lay.timeline.forEach((l) => args.push("-i", l.file));
  const parts = lay.timeline.map((l, i) => `[${i}]adelay=${Math.round(l.start * 1000)}:all=1[a${i}]`);
  const mixIn = lay.timeline.map((_, i) => `[a${i}]`).join("");
  args.push("-filter_complex", `${parts.join(";")};${mixIn}amix=inputs=${lay.timeline.length}:normalize=0:dropout_transition=0,apad=whole_dur=${lay.total}[out]`,
    "-map", "[out]", "-ar", "48000", "-ac", "2", audio);
  await run(config.ffmpeg, args);
  opts.onProgress?.(1);
  lay.timeline.forEach((l) => delete l.file);
  // when the offline voice stood in, say so instead of naming the voice that was not used
  return { ...lay, audio, speed, voice: items.fallback ? fallbackProvider() : voice, note };
}
