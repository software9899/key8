import {projectUsage} from './usage.js';
import {isMusic,channelContent} from './content.js';
import crypto from "node:crypto";
import fs from "node:fs";
import { pipeline } from "node:stream/promises";
import { Transform } from "node:stream";
import path from "node:path";
import { config } from "./config.js";
import { markWorker } from "./worker-presence.js";
import * as db from "./store.js";
import * as acct from "./accounts.js";
import { STYLES, styleById, sanitize, charCount, writeScript as claudeWrite, drawArt as claudeDraw, GUIDE, ART_RULES, canAskClaude } from "./script.js";
import { generateVoice as tts } from "./tts/index.js";
import { previewFrame, renderVideo } from "./render/render.js";
import { createVoiceQueue } from "./voice-queue.js";
import { brief as channelBrief } from "./social/profiles.js";

const queueVoice = createVoiceQueue();
const voiceTasks = new Map();

export function startVoice(user, pid, opts = {}) {
  must(!isMusic(own(user,pid).content_type),409,"ช่องเพลงใช้ขั้นสร้างเพลงในระบบอัตโนมัติ ไม่ใช้เสียงพูด TTS");
  const previous = voiceTasks.get(pid);
  if (previous && ["queued", "running"].includes(previous.state)) return { ...previous };
  for (const [id, task] of voiceTasks) {
    if (["done", "error"].includes(task.state) && Date.now() - task.updated > 3600e3) voiceTasks.delete(id);
  }
  const task = { state: "queued", progress: 0, updated: Date.now() };
  voiceTasks.set(pid, task);
  generateVoice(user, pid, { ...opts, onProgress: (progress) => {
    Object.assign(task, { state: "running", progress: Math.min(0.99, progress), updated: Date.now() });
  } }).then((result) => Object.assign(task, { state: "done", progress: 1, result, updated: Date.now() }),
    (error) => Object.assign(task, { state: "error", error: error.message, updated: Date.now() }));
  return { ...task };
}

export function voiceStatus(user, pid) {
  own(user, pid);
  const task = voiceTasks.get(pid);
  must(task, 404, "ไม่พบงานสร้างเสียง เซิร์ฟเวอร์อาจรีสตาร์ต กรุณาสร้างเสียงใหม่");
  return { ...task };
}

// Fingerprint of the drawing + mixing code, so re-rendering after an engine update is allowed.
const RENDERER = crypto.createHash("sha1").update(["kit/stickman.js", "src/render/render.js"].map((f) => fs.readFileSync(path.join(config.root, f))).join("\0")).digest("hex").slice(0, 8);
export class ApiError extends Error { constructor(status, message, extra) { super(message); this.status = status; this.extra = extra; } }
const must = (cond, status, msg) => { if (!cond) throw new ApiError(status, msg); };

/* ---------- music library ---------- */
export function musicList() {
  try { return JSON.parse(fs.readFileSync(path.join(config.musicDir, "tracks.json"), "utf8")); } catch { return []; }
}

/* ---------- projects ---------- */
function own(user, pid) {
  const p = db.get("projects", pid);
  must(p && p.owner === user.id, 404, "project not found");
  return p;
}
export function listStyles(user) {
  return { styles: STYLES, credits: acct.balance(user), limits: { daily_max_seconds: config.dailyMaxSeconds, premium_max_seconds: config.premiumMaxSeconds }, music: musicList().map(({ id, moods, seconds }) => ({ id, moods, seconds })) };
}
export const styleGuide = (style) => { must(styleById(style), 404, "unknown style");
  return `${GUIDE}

# Illustrations (shot.art)
You can draw them yourself and pass them in set_script as art (one SVG per shot). ${ART_RULES}`; };
export const capabilities = (user) => ({ server_ai: canAskClaude(user), render: config.renderEnabled });

export function createProject(user, { style = "stickman", title, language = "th", credit, channel }) {
  must(styleById(style), 400, `unknown style "${style}"`);
  must(title && String(title).trim(), 400, "title is required");
  if (channel) channelBrief(user, channel);
  const p = db.put("projects", { id: db.id("p"), owner: user.id, style, title: String(title).slice(0, 120), language: language === "en" ? "en" : "th", credit: credit || null,
    channel: channel || null, presenter:channel?db.get("social_channels",channel)?.presenter||null:null, content_type:channel?channelContent(db.get("social_channels",channel)):"narration", script: null, voice: null, created: Date.now(), expires: Date.now() + config.projectTtlHours * 3600e3 });
  acct.recordProject(user.id);
  return { project_id: p.id, presenter:projectPresenter(p), style, language: p.language, next: "set_script (or write_script with a topic)" };
}

const K_plainSay = (l) => (l.say || l.t);
export function setScript(user, pid, raw) {
  const p = own(user, pid);
  const { script, warnings } = sanitize(raw);
  must(script.shots.length, 400, "the script has no usable shots");
  if (!raw.title) script.title = p.title;
  // Only a change in what is spoken invalidates the voice; pictures, labels and colours keep it.
  const spoken = (sc) => JSON.stringify(sc?.shots.map((sh) => sh.lines.map((l) => K_plainSay(l))) || null);
  const keepVoice = p.voice && spoken(p.script) === spoken(script);
  p.script = script; if (!keepVoice) p.voice = null;
  p.updated = Date.now(); touchProject(p);
  db.put("projects", p);
  const chars = charCount(script);
  return { project_id: p.id, shots: script.shots.map((s) => ({ id: s.id, lines: s.lines.length })), chars, estimated_seconds: +(chars / 12.5 + 1).toFixed(1), warnings, voice_kept: !!keepVoice, next: keepVoice ? "preview_frame (voice kept: narration unchanged)" : "generate_voice" };
}

export async function writeScript(user, pid, { topic, seconds }) {
  const p = own(user, pid);
  must(topic, 400, "topic is required");
  const { script, warnings } = await claudeWrite({ usageProject:pid, visualStyle:p.style, topic, seconds: seconds || 45, language: p.language, user, channelBrief: (p.channel ? channelBrief(user, p.channel) : '')+(p.style==='chat'?'\nWrite a two-person conversation. Every line MUST contain speaker, using two consistent names.':'') });
  return { ...setScript(user, pid, script), script, warnings };
}

/** Draw custom illustrations for the shots (all, or only ids). Keeps the voice: pictures do not change timing. */
export async function drawArt(user, pid, { ids, topic, fresh } = {}) {
  const p = own(user, pid);
  must(p.script, 409, "set the script first");
  const { art, reused, drawn } = await claudeDraw({ script: p.script, topic: topic || p.title, ids, fresh: fresh !== false, user, visualStyle:p.style, usageProject:pid });
  const now = own(user, pid); // re-read: the script may have changed while drawing
  let n = 0;
  now.script?.shots.forEach((sh) => { if (art[sh.id]) { sh.art = art[sh.id]; n++; } });
  db.put("projects", now);
  return { project_id: p.id, drawn: n, reused_from_library: reused, newly_drawn: drawn, art, missing: p.script.shots.filter((sh) => (!ids || ids.includes(sh.id)) && !art[sh.id]).map((sh) => sh.id), next: "preview_frame to look at them" };
}

export function getProject(user, pid) {
  const p = own(user, pid);
  return { project_id: p.id, presenter:projectPresenter(p), content_type:p.content_type||"narration", channel: p.channel || null, title: p.title, style: p.style, language: p.language, script: p.script, voice: p.voice && { duration: p.voice.total, speed: p.voice.speed, note: p.voice.note, timeline: p.voice.timeline } };
}

export function generateVoice(user, pid, opts = {}) {
  must(!isMusic(own(user,pid).content_type),409,"ช่องเพลงใช้ขั้นสร้างเพลงในระบบอัตโนมัติ ไม่ใช้เสียงพูด TTS");
  return queueVoice(pid, () => makeVoice(user, pid, opts));
}

async function makeVoice(user, pid, opts) {
  const p = own(user, pid);
  must(p.script, 409, "set the script first");
  const pl = acct.plan(user, styleById(p.style).credits_per_render, 1, p.credit || undefined);
  const maxSeconds = pl.mode === "premium" ? config.premiumMaxSeconds : config.dailyMaxSeconds;
  const dir = db.projectDir(p.id);
  opts.onProgress?.(0);
  const originalScript = JSON.stringify(p.script);
  const v = await tts(p.script, { lang: p.language, voice: opts.voice, speed: parseSpeed(opts.speed), targetSeconds: opts.target_seconds, maxSeconds, silent: !!opts.silent, dir, onProgress: opts.onProgress });
  const current = own(user, pid);
  must(JSON.stringify(current.script) === originalScript, 409, "บทเปลี่ยนระหว่างสร้างเสียง กรุณาสร้างเสียงใหม่");
  Object.assign(p, current);
  p.updated = Date.now(); touchProject(p);
  p.voice = { audio: v.audio, timeline: v.timeline, total: v.total, speed: v.speed, voice: v.voice, note: v.note, shots: v.script.shots.map(({ start, end }) => ({ start, end })) };
  db.put("projects", p);
  return { project_id: p.id, duration: v.total, voice: v.voice, speed: v.speed, note: v.note || undefined,
    lines_timing: v.timeline.map(({ si, li, start, end }) => ({ key: `${p.script.shots[si].id}.${li + 1}`, start, end })), next: "preview_frame at 2-4 times, then confirm_plan" };
}
function parseSpeed(s) { if (s == null) return 1; const n = parseFloat(String(s)); return Number.isFinite(n) ? Math.max(0.5, Math.min(1.5, 1 + n / 100)) : 1; }

function projectPresenter(p) {
  const c = p.channel && db.get("social_channels", p.channel);
  return p.presenter !== undefined ? p.presenter : c?.owner === p.owner ? c.presenter || null : null;
}
export function renderData(p) {
  const shots = p.script.shots.map((sh, i) => ({ ...sh, lines: sh.lines.map((l) => l.t), speakers:sh.lines.map(l=>l.speaker||""), ...p.voice.shots[i] }));
  const brand = (p.channel && (db.get("social_channels", p.channel)?.name || db.get("social_groups", p.channel)?.name)) || "";
  return { visual_style:p.style, presenter:projectPresenter(p), brand: String(brand).slice(0, 40), script: { title: p.script.title, shots }, timeline: p.voice.timeline, total: p.voice.total };
}
export async function preview(user, pid, t) {
  must(config.renderEnabled, 503, config.renderOffMessage);
  const p = own(user, pid);
  must(p.script && p.voice, 409, "generate the voice first (it sets the timing)");
  const tt = Math.max(0, Math.min(p.voice.total, Number.isFinite(+t) ? +t : 2.5));
  return { png: await previewFrame(renderData(p), tt), t: tt, duration: p.voice.total };
}

export function confirmPlan(user, pid, { credit } = {}) {
  const p = own(user, pid);
  must(p.script, 409, "set the script first");
  must(p.voice, 409, "generate the voice first");
  if (credit) { p.credit = credit; db.put("projects", p); }
  const style = styleById(p.style);
  const pl = acct.plan(user, style.credits_per_render, p.voice.total, p.credit || undefined);
  return { title: p.script.title, style: style.title, length_s: p.voice.total, lines: p.voice.timeline.length, voice: p.voice.voice || "none", speed: p.voice.speed,
    credit: { mode: pl.mode, cost: pl.cost, fits: pl.ok, why: pl.why || undefined, balance: pl.balance },
    ask_user: "Show the user title, length and cost in one short message and ask whether to render now. Call render with confirmed:true only after a clear yes." };
}

/* ---------- render queue ---------- */
const queue = []; let running = 0;
const controllers = new Map();

export function render(user, pid, { confirmed, music, music_level, credit } = {}) {
  const p = own(user, pid);
  const remote = !config.renderEnabled; // this server cannot run Chromium: the owner's Mac worker renders it (remoteClaim below)
  must(!remote || config.remoteRender, 503, config.renderOffMessage);
  must(confirmed === true, 412, "show the plan to the user (confirm_plan) and call render with confirmed:true after they say yes");
  must(p.script && p.voice, 409, "script and voice are required");
  must(p.style!=="kids"||p.script.shots.every(s=>s.art),409,"การ์ตูนเด็กต้องสร้างภาพให้ครบทุกฉากก่อนเรนเดอร์");
  const sig = JSON.stringify([p.style, p.script, p.voice.total, music || null, RENDERER]); // a new drawing engine is a new version
  const dup = db.list("jobs", (j) => j.project === p.id && j.sig === sig && j.state !== "error")[0];
  must(!dup, 409, `this exact version was already rendered (job ${dup?.id}); change something first`);
  const style = styleById(p.style);
  const pl = acct.plan(user, style.credits_per_render, p.voice.total, credit || p.credit || undefined);
  must(pl.ok, 402, pl.why || "not enough credit");
  acct.charge(user, pl.mode, pl.cost);
  const track = music && music !== "none" ? musicList().find((m) => m.id === music) : (music === "none" ? null : musicList()[0]);
  const job = db.put("jobs", { id: db.id("j"), owner: user.id, project: p.id, title: p.script.title, sig, state: remote ? REMOTE_WAITING : "queued", progress: 0, step: remote ? "รอเครื่อง Mac เรนเดอร์" : "queued", remote: remote ? { attempts: 0 } : undefined,
    workflow_trial:p.workflow_trial||null,
    cover: p.script.shots.find((sh) => sh.art)?.art || null, // first scene picture: the history keeps a cover after the video file expires
    visual_style:p.style,channel:p.channel,token_cost:projectUsage(user.id,pid), credit: { mode: pl.mode, cost: pl.cost }, linkHours: pl.linkHours, music: track ? { id: track.id, level: music_level || 0.17 } : null, created: Date.now() });
  if (remote) return { job_id: job.id, state: REMOTE_WAITING, message: "ส่งไปเรนเดอร์บนเครื่อง Mac แล้ว วิดีโอจะขึ้นเมื่อเครื่อง Mac (worker) ทำเสร็จ", next: "call job_status" };
  queue.push(job.id); pump();
  return { job_id: job.id, state: "queued", queue_position: queue.length - 1, next: "call job_status" };
}

function pump() {
  while (running < config.renderConcurrency && queue.length) {
    const jid = queue.shift(); running++;
    work(jid).finally(() => { running--; pump(); });
  }
}

async function work(jid) {
  const job = db.get("jobs", jid); if (!job) return;
  const p = db.get("projects", job.project);
  const ctl = new AbortController(); controllers.set(jid, ctl);
  const save = (patch) => db.put("jobs", Object.assign(job, patch));
  try {
    save({ state: "running", step: "render", progress: 0.02, started: Date.now() });
    const dir = db.jobDir(jid);
    const track = job.music && musicList().find((m) => m.id === job.music.id);
    const files = await renderVideo(renderData(p), p.voice.audio, {
      dir, signal: ctl.signal,
      music: track ? { file: path.join(config.musicDir, track.file), level: job.music.level } : null,
      onProgress: (pr, step) => save({ progress: +pr.toFixed(3), step }),
    });
    completeJob(job, p, dir, files);
  } catch (e) {
    failJob(job, e.message || e);
  } finally { controllers.delete(jid); }
}

/** A rendered job: links, summary, files. Shared by the local renderer and the Mac worker upload. */
function completeJob(job, p, dir, files) {
  const save = (patch) => db.put("jobs", Object.assign(job, patch));
  {
    const tok = db.token();
    const expires = Date.now() + job.linkHours * 3600e3;
    const summary = `# ${p.script.title}\n\n| | |\n|---|---|\n| ความยาว | ${p.voice.total.toFixed(1)} วินาที |\n| รูปแบบ | แนวตั้ง 1080×1920 (9:16) |\n| เนื้อหา | ${p.script.shots.length} ฉาก · ${p.voice.timeline.length} ประโยค |\n| ลิงก์ใช้ได้ถึง | ${new Date(expires).toISOString()} |\n`;
    fs.writeFileSync(path.join(dir, "video-summary.md"), summary);
    save({ state: "done", step: "done", progress: 1, token: tok, expires, finished: Date.now(), duration: p.voice.total,
      files: Object.fromEntries(Object.entries({ ...files, summary: path.join(dir, "video-summary.md") }).map(([k, v]) => [k, path.basename(v)])) });
    acct.recordRender(job.owner, job);
  }
}
function failJob(job, message) {
  acct.refund(job.owner, job.credit.mode, job.credit.cost);
  db.put("jobs", Object.assign(job, { state: "error", step: "error", error: String(message || "render failed").slice(0, 500), refunded: true }));
  acct.recordRender(job.owner, job);
}

/* ---------- render on the owner's Mac when this server cannot (RENDER_ENABLED=false) ----------
   The worker (worker/start.js) claims a job with a short lease, downloads the narration, renders the project's own
   script + pictures, uploads video.mp4 / video.jpg / video.srt / video-script.txt, then completes. */
export const REMOTE_WAITING = "waiting_mac";
const REMOTE_LEASE = 120000, REMOTE_TRIES = 3;
const REMOTE_FILES = { "video.mp4": 300 * 1024 * 1024, "video.jpg": 10 * 1024 * 1024, "video.srt": 2 * 1024 * 1024, "video-script.txt": 2 * 1024 * 1024 };
const leaseHash = (s) => crypto.createHash("sha256").update(String(s)).digest("hex");
function remoteLeased(w, jid, lease) {
  const j = db.get("jobs", jid);
  must(j && j.owner === w.owner, 404, "ไม่พบงาน");
  must(j.state === "running" && j.remote?.worker === w.id && j.remote.lease_hash === leaseHash(lease) && j.remote.until > Date.now(), 409, "สิทธิ์ทำงานนี้หมดแล้ว");
  return j;
}
export function remoteClaim(w) {
  markWorker(w.owner);
  for (const j of db.list("jobs", (j) => j.owner === w.owner && j.state === "running" && j.remote?.worker && j.remote.until < Date.now()))
    db.put("jobs", { ...j, state: REMOTE_WAITING, step: "รอเครื่อง Mac เรนเดอร์ (ลองใหม่)", remote: { ...j.remote, worker: null } }); // worker vanished
  const j = db.list("jobs", (j) => j.owner === w.owner && j.state === REMOTE_WAITING).sort((a, b) => a.created - b.created)[0];
  if (!j) return null;
  const p = db.get("projects", j.project);
  if (!p?.voice?.audio || !fs.existsSync(p.voice.audio)) { failJob(j, "ไม่พบไฟล์เสียงพากย์ของงานนี้ สร้างเสียงใหม่แล้วเรนเดอร์อีกครั้ง"); return null; }
  const lease = crypto.randomBytes(24).toString("base64url");
  db.put("jobs", { ...j, state: "running", step: "เรนเดอร์บนเครื่อง Mac", progress: 0.02, started: j.started || Date.now(), remote: { worker: w.id, lease_hash: leaseHash(lease), until: Date.now() + REMOTE_LEASE, attempts: (j.remote?.attempts || 0) + 1 } });
  const track = j.music && musicList().find((m) => m.id === j.music.id);
  return { id: j.id, lease, data: renderData(p), duration: p.voice.total, music: track ? { file: track.file, level: j.music.level } : null };
}
export function remoteAudio(w, jid, lease) { const j = remoteLeased(w, jid, lease); return db.get("projects", j.project).voice.audio; }
export function remoteHeartbeat(w, jid, lease, { progress, step } = {}) {
  markWorker(w.owner);
  const j = remoteLeased(w, jid, lease), pr = Number(progress);
  db.put("jobs", { ...j, progress: Number.isFinite(pr) ? Math.max(0.02, Math.min(0.98, pr)) : j.progress, step: step ? `Mac: ${String(step).slice(0, 40)}` : j.step, remote: { ...j.remote, until: Date.now() + REMOTE_LEASE } });
  return { ok: true };
}
export async function remoteFile(w, jid, lease, name, req) {
  remoteLeased(w, jid, lease);
  const max = REMOTE_FILES[name]; must(max, 400, "ไฟล์ไม่ถูกต้อง");
  must(Number(req.headers["content-length"] || 0) <= max, 413, "ไฟล์ใหญ่เกิน");
  const out = path.join(db.jobDir(jid), name), tmp = `${out}.part`; let bytes = 0;
  try {
    await pipeline(req, new Transform({ transform(chunk, _e, cb) { bytes += chunk.length; cb(bytes > max ? Object.assign(Error("ไฟล์ใหญ่เกิน"), { status: 413 }) : null, chunk); } }), fs.createWriteStream(tmp, { mode: 0o600 }));
    fs.renameSync(tmp, out);
  } catch (e) { fs.rmSync(tmp, { force: true }); throw e; }
  remoteHeartbeat(w, jid, lease, {});
  return { ok: true, bytes };
}
export function remoteComplete(w, jid, lease) {
  const j = remoteLeased(w, jid, lease), dir = db.jobDir(jid), p = db.get("projects", j.project);
  for (const name of Object.keys(REMOTE_FILES)) must(fs.existsSync(path.join(dir, name)) && fs.statSync(path.join(dir, name)).size > 0, 409, `ยังไม่ได้ส่ง ${name}`);
  const files = { video: path.join(dir, "video.mp4"), poster: path.join(dir, "video.jpg"), srt: path.join(dir, "video.srt"), script: path.join(dir, "video-script.txt") };
  completeJob(j, p, dir, files);
  db.put("jobs", { ...db.get("jobs", jid), remote: { ...j.remote, worker: null, until: 0, done: Date.now() } });
  return { ok: true };
}
export function remoteFail(w, jid, lease, { error, permanent } = {}) {
  const j = remoteLeased(w, jid, lease);
  if (!permanent && (j.remote?.attempts || 0) < REMOTE_TRIES) db.put("jobs", { ...j, state: REMOTE_WAITING, step: "รอเครื่อง Mac เรนเดอร์ (ลองใหม่)", error: String(error || "").slice(0, 300), remote: { ...j.remote, worker: null, until: 0 } });
  else failJob(j, `เรนเดอร์บนเครื่อง Mac ไม่สำเร็จ: ${error || ""}`);
  return { ok: true };
}

export function jobView(job) {
  const p=db.get("projects",job.project);
  const out = { visual_style:job.visual_style||p?.style||"stickman", channel:job.channel||p?.channel, token_cost:job.token_cost||null, job_id: job.id, project_id: job.project, title: job.title, state: job.state, progress: job.progress, step: job.step };
  if (job.state === "error") out.error = job.error;
  if (job.state === "done") {
    const base = `${config.publicUrl}/f/${job.token}`;
    Object.assign(out, { page_url: `${config.publicUrl}/v/${job.token}`, url: `${base}/video.mp4`, poster_url: `${base}/video.jpg`,
      subtitles_url: `${base}/video.srt`, script_url: `${base}/video-script.txt`, summary_url: `${base}/video-summary.md`,
      ...(job.files?.audio?{audio_url:`${base}/${job.files.audio}`} : {}), duration_s: job.duration, expires_at: new Date(job.expires).toISOString(),
      reply_rule: "Give the user page_url as a link first, one line on what the video shows, and until when the link works." });
  }
  return out;
}

export async function jobStatus(user, jid, waitMs = 0) {
  const t0 = Date.now();
  let job = db.get("jobs", jid);
  must(job && job.owner === user.id, 404, "job not found");
  const p0 = job.progress;
  while (waitMs && job.state !== "done" && job.state !== "error" && Date.now() - t0 < waitMs && job.progress === p0) {
    await new Promise((r) => setTimeout(r, 500));
    job = db.get("jobs", jid);
  }
  return jobView(job);
}

export function myVideos(user, limit = 50) {
  return db.list("jobs", (j) => j.owner === user.id && !j.deleted).sort((a, b) => b.created - a.created).slice(0, limit)
    .map((j) => ({ ...jobView(j), created: j.created, purged: !!j.purged, credit: j.credit, cover_art: j.cover || null }));
}

/** Remove a member and everything they own (admin only). Rendering jobs must be finished first. */
export function deleteCustomer(uid) {
  const u = db.get("users", uid); must(u, 404, "customer not found"); must(!u.admin, 400, "the admin account cannot be deleted");
  const jobs = db.list("jobs", (j) => j.owner === uid);
  must(!jobs.some((j) => j.state === "queued" || j.state === "running"), 409, "this customer has a video rendering; try again when it finishes");
  const n = { projects: 0, videos: 0, sessions: 0, tokens: 0 };
  for (const p of db.list("projects", (x) => x.owner === uid)) { fs.rmSync(db.projectDir(p.id), { recursive: true, force: true }); db.del("projects", p.id); n.projects++; }
  for (const j of jobs) { fs.rmSync(db.jobDir(j.id), { recursive: true, force: true }); db.del("jobs", j.id); n.videos++; }
  for (const s of db.list("sessions", (x) => x.user === uid)) { db.del("sessions", s.id); n.sessions++; }
  for (const t of db.list("oauth_tokens", (x) => x.user === uid)) { db.del("oauth_tokens", t.id); n.tokens++; }
  db.del("ai_creds", uid); // the member's own Claude API key goes with the account
  for (const k of ["oauth_codes", "oauth_consents"]) db.list(k, (x) => x.user === uid).forEach((x) => db.del(k, x.id));
  db.del("users", uid);
  return { deleted: uid, ...n };
}

/* ---------- member history ---------- */
const touchProject = (p) => { p.expires = Date.now() + config.projectTtlHours * 3600e3; p.archived = false; };
export function myProjects(user) {
  const jobs = db.list("jobs", (j) => j.owner === user.id && !j.deleted);
  return db.list("projects", (p) => p.owner === user.id && !p.superseded_by).sort((a, b) => (b.updated || b.created) - (a.updated || a.created)).map((p) => {
    const js = jobs.filter((j) => j.project === p.id).sort((a, b) => b.created - a.created);
    return { project_id: p.id, channel:p.channel, content_category:p.content_category, visual_style:p.style||"stickman", title: p.script?.title || p.title, language: p.language, created: p.created, updated: p.updated || p.created,
      shots: p.script?.shots.length || 0, has_art: !!p.script?.shots.some((s) => s.art), voiced: !!p.voice, duration: p.voice?.total || null,
      archived: !!p.archived, videos: js.length, last_video: js[0] ? jobView(js[0]) : null,
      cover_art: p.script?.shots.find((sh) => sh.art)?.art || null,
      poster: js.find((j) => j.state === "done" && !j.purged) ? `${config.publicUrl}/f/${js.find((j) => j.state === "done" && !j.purged).token}/video.jpg` : null };
  });
}
export function deleteProject(user, pid) {
  const p = own(user, pid);
  fs.rmSync(db.projectDir(p.id), { recursive: true, force: true });
  db.del("projects", p.id);
  return { deleted: p.id };
}
export function deleteVideo(user, jid) {
  const j = db.get("jobs", jid);
  must(j && j.owner === user.id && !j.deleted, 404, "video not found");
  must(j.state === "done" || j.state === "error", 409, "this video is still rendering");
  fs.rmSync(db.jobDir(j.id), { recursive: true, force: true });
  db.put("jobs", { ...j, deleted: true, purged: true, token: null });
  return { deleted: j.id };
}

export function jobByToken(tok) {
  const j = db.list("jobs", (x) => x.token === tok)[0];
  if (!j || j.state !== "done" || j.expires < Date.now()) return null;
  return j;
}

/* ---------- housekeeping ---------- */
export function cleanup() {
  const now = Date.now();
  db.list("jobs", (j) => j.expires && j.expires < now && !j.purged).forEach((j) => { fs.rmSync(db.jobDir(j.id), { recursive: true, force: true }); db.put("jobs", { ...j, purged: true }); });
  // Old projects stay in the member's history (script kept); only their audio files are removed.
  db.list("projects", (p) => p.expires < now && !p.archived).forEach((p) => { fs.rmSync(db.projectDir(p.id), { recursive: true, force: true }); db.put("projects", { ...p, voice: null, archived: true }); });
}

export function setPresentation(user,pid,{style}){const p=own(user,pid);must(styleById(style),400,'รูปแบบภาพไม่ถูกต้อง');p.style=style;db.put('projects',p);return {style};}
