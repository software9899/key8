import fs from "node:fs";
import path from "node:path";
import { spawn } from "node:child_process";
import puppeteer from "puppeteer-core";
import { config } from "../config.js";
import { run } from "./proc.js";

let browserP = null;
// Chromium is only alive while something renders: on a shared server it must not sit on memory.
let busy = 0, idleTimer = null;
const IDLE_MS = Number(process.env.BROWSER_IDLE_MS || 60000);
function hold() { busy++; clearTimeout(idleTimer); }
function release() { busy = Math.max(0, busy - 1); if (!busy) { clearTimeout(idleTimer); idleTimer = setTimeout(() => { if (!busy) closeBrowser(); }, IDLE_MS); idleTimer.unref?.(); } }
function browser() {
  if (!browserP) {
    browserP = puppeteer.launch({
      executablePath: config.chromePath, headless: true,
      args: ["--no-sandbox", "--disable-dev-shm-usage", "--font-render-hinting=none", "--disable-gpu", "--disable-extensions", "--no-zygote", "--renderer-process-limit=2", "--js-flags=--max-old-space-size=192"],
    }).catch((e) => { browserP = null; throw e; });
  }
  return browserP;
}
export async function closeBrowser() { if (browserP) (await browserP).close().catch(() => {}); browserP = null; }

async function openComposition(data) {
  const b = await browser();
  const page = await b.newPage();
  await page.setViewport({ width: 1080, height: 1920, deviceScaleFactor: 1 });
  await page.goto(`http://127.0.0.1:${config.port}/kit/composition.html`, { waitUntil: "load" });
  await page.evaluate((d) => window.__init(d), data);
  return page;
}

export async function previewFrame(data, t) {
  hold();
  try {
    const page = await openComposition(data);
    try { return Buffer.from(await page.evaluate((tt) => window.__png(tt), t), "base64"); }
    finally { await page.close(); }
  } finally { release(); }
}

export const srtTime = (s) => { const ms = Math.round(s * 1000); const p = (n, w = 2) => String(n).padStart(w, "0"); return `${p(Math.floor(ms / 3600000))}:${p(Math.floor(ms / 60000) % 60)}:${p(Math.floor(ms / 1000) % 60)},${p(ms % 1000, 3)}`; };
const plain = (s) => String(s || "").replace(/[\[\]]/g, "");

/**
 * Render a project to MP4.
 * data: { script, timeline, total }   audio: narration wav or null
 * opts: { dir, music: {file, level} | null, onProgress(p, step), signal }
 */
// stickman videos open on a title card (kit/stickman.js TITLE_END = 1.5 s), so the poster shows the title like the platform covers do
const posterAt = (data) => !data.visual_style || data.visual_style === "stickman" ? Math.min(0.6, data.total / 2) : Math.min(1.6, data.total / 2);
export async function renderVideo(data, audio, opts) {
  const { dir } = opts;
  const fps = config.fps, frames = Math.ceil(data.total * fps);
  const silent = path.join(dir, "video-silent.mp4");
  hold();
  const page = await openComposition(data).catch((e) => { release(); throw e; });
  try {
    const ff = spawn(config.ffmpeg, ["-y", "-loglevel", "error", "-f", "image2pipe", "-framerate", String(fps), "-c:v", "mjpeg", "-i", "-",
      "-vf", "sidedata=mode=delete:type=ICC_PROFILE,scale=in_range=pc:out_range=tv,format=yuv420p", "-c:v", "libx264", "-preset", "veryfast", "-crf", "20", "-pix_fmt", "yuv420p",
      // Newer ffmpeg (the Mac worker) keeps JPEG full range (yuvj420p) and its ICC profile, which Instagram rejects as ProcessingFailedError.
      "-color_range", "tv", "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709", "-movflags", "+faststart", silent], { stdio: ["pipe", "ignore", "pipe"] });
    let ffErr = ""; ff.stderr.on("data", (d) => (ffErr += d));
    const done = new Promise((res, rej) => { ff.on("close", (c) => (c === 0 ? res() : rej(new Error(`ffmpeg frames: ${ffErr.slice(-400)}`)))); ff.on("error", rej); });
    for (let i = 0; i < frames; i++) {
      if (opts.signal?.aborted) { ff.kill("SIGKILL"); throw new Error("cancelled"); }
      const b64 = await page.evaluate((t) => window.__jpeg(t, 0.92), i / fps);
      if (!ff.stdin.write(Buffer.from(b64, "base64"))) await new Promise((r) => ff.stdin.once("drain", r));
      if (i % 15 === 0) opts.onProgress?.(0.05 + 0.8 * (i / frames), "render");
    }
    ff.stdin.end();
    await done;
    // poster
    fs.writeFileSync(path.join(dir, "video.jpg"), Buffer.from(await page.evaluate((t) => window.__jpeg(t, 0.9), posterAt(data)), "base64"));
  } finally { await page.close().catch(() => {}); release(); }

  opts.onProgress?.(0.88, "audio");
  const out = path.join(dir, "video.mp4");
  const args = ["-y", "-loglevel", "error", "-i", silent];
  const music = opts.music && fs.existsSync(opts.music.file) ? opts.music : null;
  let filter = null;
  if (audio) args.push("-i", audio);
  if (music) args.push("-stream_loop", "-1", "-i", music.file);
  const lvl = music ? Math.max(0.05, Math.min(0.4, music.level || 0.17)) * 2.2 : 0;
  // Music tracks are normalised first (they are generated quietly), then sit ~15 dB under the voice with gentle ducking.
  const mus = (i) => `[${i}:a]loudnorm=I=-18:TP=-2:LRA=11,volume=${lvl}`;
  if (audio && music) filter = `[1:a]asplit=2[v1][v2];${mus(2)}[m];[m][v1]sidechaincompress=threshold=0.05:ratio=2.5:attack=30:release=500[md];[v2][md]amix=inputs=2:normalize=0,loudnorm=I=-14:TP=-1.5:LRA=11[a]`;
  else if (audio) filter = `[1:a]loudnorm=I=-14:TP=-1.5:LRA=11[a]`;
  else if (music) filter = `${mus(1)},loudnorm=I=-14:TP=-1.5:LRA=11[a]`;
  if (filter) args.push("-filter_complex", filter, "-map", "0:v", "-map", "[a]", "-c:a", "aac", "-b:a", "160k", "-ar", "48000");
  else args.push("-map", "0:v");
  args.push("-c:v", "copy", "-t", String(data.total), "-movflags", "+faststart", out);
  await run(config.ffmpeg, args);
  fs.unlinkSync(silent);

  // side files
  const srt = data.timeline.map((l, i) => `${i + 1}\n${srtTime(l.start)} --> ${srtTime(l.end)}\n${plain(l.text)}\n`).join("\n");
  fs.writeFileSync(path.join(dir, "video.srt"), srt);
  const scriptTxt = `${data.script.title}\n\n` + data.timeline.map((l) => `[${srtTime(l.start).slice(3, 8)}] ${plain(l.text)}`).join("\n");
  fs.writeFileSync(path.join(dir, "video-script.txt"), scriptTxt);
  opts.onProgress?.(0.98, "upload");
  return { video: out, poster: path.join(dir, "video.jpg"), srt: path.join(dir, "video.srt"), script: path.join(dir, "video-script.txt") };
}
