import {presenterBrief} from './presenters.js';
// Skill styles: every installed genhaha-* skill is a clip type on the site. The public server only queues the order;
// the owner's Mac worker (worker/skill-runner.js) makes the clip with the real skill in Claude Code and uploads it.
import fs from 'node:fs';
import * as chatgpt from './owner-chatgpt.js';
import * as quota from './ai-quota.js';
import path from 'node:path';
import crypto from 'node:crypto';
import { pipeline } from 'node:stream/promises';
import { Transform } from 'node:stream';
import { config } from './config.js';
import * as db from './store.js';
import { ownerOnly, workerAuth } from './automation/engine.js';

const KIND = 'skill_jobs';
// Shared owner limit also covers overlapping workers during a graceful restart.
const configuredConcurrency = Number(process.env.KANG_SKILL_CONCURRENCY || 2);
const MAX_PARALLEL = Number.isInteger(configuredConcurrency) && configuredConcurrency >= 1 && configuredConcurrency <= 4 ? configuredConcurrency : 2;
fs.mkdirSync(path.join(config.dataDir, KIND), { recursive: true });
const staging = (id) => { const d = path.join(config.dataDir, 'files', 'skill', id); fs.mkdirSync(d, { recursive: true }); return d; };
const fail = (status, message) => Object.assign(Error(message), { status });
const must = (ok, status, message) => { if (!ok) throw fail(status, message); };
const LEASE_MS = 15 * 60 * 1000, MAX_BYTES = 300 * 1024 * 1024;
const FILES = { 'video.mp4': 'video/mp4', 'video.jpg': 'image/jpeg', 'video.srt': 'application/x-subrip', 'video-script.txt': 'text/plain' };
const VOICES = ['th-TH-NiwatNeural', 'th-TH-PremwadeeNeural', 'en-US-GuyNeural', 'en-US-AriaNeural'];

let cache;
export function catalog() {
  const file = path.join(config.root, 'web', 'skill-catalog.json');
  const mtime = fs.statSync(file).mtimeMs;
  if (!cache || cache.mtime !== mtime) cache = { mtime, data: JSON.parse(fs.readFileSync(file, 'utf8')) };
  return cache.data;
}
export const skillById = (id) => catalog().skills.find((s) => s.id === id);

const canOrder = (user) => { try { ownerOnly(user); return true; } catch { return false; } };
const workerSeen = (owner) => db.list(KIND + '_workers', (w) => w.owner === owner).reduce((t, w) => Math.max(t, w.seen || 0), 0);
fs.mkdirSync(path.join(config.dataDir, KIND + '_workers'), { recursive: true });

// Which AI makes this owner's next clip. A worker that does not report its sign-ins (older build) keeps the chosen AI.
const primaryAi = (owner) => (chatgpt.isOwner(db.get('users', owner)) ? chatgpt.provider() : 'claude');
function nextAi(owner, ready) {
  if (!ready) return { provider: primaryAi(owner) };
  // The ChatGPT plan is personal: only its owner's clips may ever use it.
  return quota.choose(owner, primaryAi(owner), chatgpt.isOwner(db.get('users', owner)) ? ready : { ...ready, chatgpt: false });
}
const lastReady = (owner) => db.list(KIND + '_workers', (w) => w.owner === owner).sort((a, b) => (b.seen || 0) - (a.seen || 0))[0]?.providers || null;
const queueNote = (owner) => quota.explain(nextAi(owner, lastReady(owner)));
const switchNote = (j) => `สลับจาก ${quota.NAMES[j.ai_switched_from]} มา ${quota.NAMES[j.ai_provider]} เพราะโควตาหมด`;

function view(j, note = j.state === 'queued' ? queueNote(j.owner) : null) {
  const { lease, ...rest } = j;
  if (j.state === 'queued' && note) rest.step = note;
  if (j.ai_switched_from && j.state !== 'queued') { rest.ai_switch_note = switchNote(j); if (j.state === 'running') rest.step = `${rest.ai_switch_note} · ${j.step}`; }
  const done = j.job ? db.get('jobs', j.job) : null;
  return { ...rest, ...(done?.token ? { page_url: `${config.publicUrl}/v/${done.token}`, video_url: `/f/${done.token}/video.mp4`, poster_url: done.files?.poster ? `/f/${done.token}/${done.files.poster}` : null } : {}) };
}

export function overview(user) {
  const seen = user ? workerSeen(user.id) : 0;
  return { ...catalog(), can_order: !!user && canOrder(user), worker_online: Date.now() - seen < 90_000, worker_seen: seen || null, max_parallel: MAX_PARALLEL, ai_note: user && canOrder(user) ? queueNote(user.id) : null };
}

export function create(user, b = {}) {
  must(canOrder(user), 403, 'สไตล์จาก Skill ใช้ได้กับบัญชีเจ้าของระบบ เพราะงานจะไปรันบนเครื่อง Mac ของเจ้าของ');
  const skill = b.skill === 'auto' ? null : skillById(String(b.skill || ''));
  must(b.skill === 'auto' || skill, 400, 'ไม่พบสไตล์นี้');
  const topic = String(b.topic || '').trim();
  must(topic.length >= 3 && topic.length <= 600, 400, 'ใส่หัวข้อ 3–600 ตัวอักษร');
  const seconds = Math.min(180, Math.max(15, Math.round(Number(b.seconds) || 45)));
  const aspect = b.aspect === '16:9' && (skill?.landscape || b.skill === 'auto') ? '16:9' : '9:16';
  const voice = VOICES.includes(b.voice) ? b.voice : 'th-TH-NiwatNeural';
  let channel = null;
  if (b.channel) { const c = db.get('social_channels', String(b.channel)); must(c?.owner === user.id, 404, 'ไม่พบช่อง'); channel = c.id; }
  must(db.list(KIND, (j) => j.owner === user.id && ['queued', 'running'].includes(j.state)).length < 400, 429, 'มีงานรอคิวครบ 400 งานแล้ว');
  return view(db.put(KIND, { id: db.id('sk'), owner: user.id, skill: skill?.id || 'auto', skill_name: skill?.name || 'ให้ AI เลือกสไตล์', topic, seconds, aspect, voice,
    language: /^en-/.test(voice) ? 'en' : 'th', replaces_project: (() => { const p = b.replaces_project ? db.get('projects', String(b.replaces_project)) : null; return p?.owner === user.id ? p.id : undefined; })(), notes: String(b.notes || '').trim().slice(0, 1500), channel, priority: Math.max(0, Math.min(9, Number(b.priority) || 0)), state: 'queued', progress: 0, step: 'รอเครื่องผลิต', created: Date.now() }));
}

export function list(user) {
  const note = queueNote(user.id);
  return db.list(KIND, (j) => j.owner === user.id && !j.dismissed).sort((a, b) => b.created - a.created).slice(0, 100).map((j) => view(j, j.state === 'queued' ? note : null));
}

export function cancel(user, id) {
  const j = db.get(KIND, id); must(j?.owner === user.id, 404, 'ไม่พบงาน');
  must(['queued', 'running', 'error'].includes(j.state), 409, 'งานนี้เสร็จแล้ว');
  return view(db.put(KIND, { ...j, state: 'cancelled', lease: null, finished: Date.now() }));
}

export function retry(user, id) {
  const j = db.get(KIND, id); must(j?.owner === user.id, 404, 'ไม่พบงาน');
  must(['error', 'cancelled'].includes(j.state), 409, 'ลองใหม่ได้เฉพาะงานที่ล้มเหลวหรือยกเลิก');
  return view(db.put(KIND, { ...j, state: 'queued', error: null, progress: 0, step: 'รอเครื่องผลิต', lease: null, attempts: (j.attempts || 0) }));
}

/** Remove a cancelled / failed job from the lists (the record is kept, only hidden). */
export function dismiss(user, id) {
  const j = db.get(KIND, id); must(j?.owner === user.id, 404, 'ไม่พบงาน');
  must(['error', 'cancelled'].includes(j.state), 409, 'ลบได้เฉพาะงานที่ยกเลิกหรือล้มเหลว');
  db.put(KIND, { ...j, dismissed: Date.now() });
  return { ok: true, id: j.id };
}

/* ---------- worker side (Bearer worker token from /automation) ---------- */
export const auth = (token) => workerAuth(token);
const sha = (s) => crypto.createHash('sha256').update(s).digest('hex');
function leased(w, id, lease) {
  const j = db.get(KIND, id);
  must(j && j.owner === w.owner, 404, 'ไม่พบงาน');
  must(j.state === 'running' && j.lease && lease && j.lease === sha(lease), 409, 'งานนี้ถูกยกเลิกหรือย้ายไปเครื่องอื่นแล้ว');
  return j;
}

export function claim(w, b = {}) {
  db.put(KIND + '_workers', { id: w.id, owner: w.owner, seen: Date.now(), skills: Array.isArray(b.skills) ? b.skills.slice(0, 100).map(String) : [],
    ...(b.providers ? { providers: { claude: b.providers.claude === true, chatgpt: b.providers.chatgpt === true } } : {}) });
  const now = Date.now();
  // A job whose worker stopped sending heartbeats goes back to the queue (at most 2 tries).
  for (const j of db.list(KIND, (j) => j.owner === w.owner && j.state === 'running' && j.lease_until < now))
    db.put(KIND, { ...j, state: (j.attempts || 0) >= 2 ? 'error' : 'queued', error: (j.attempts || 0) >= 2 ? 'เครื่องผลิตหยุดตอบหลายครั้ง' : null, lease: null });
  if (db.list(KIND, (j) => j.owner === w.owner && j.state === 'running').length >= MAX_PARALLEL) return null;
  const have = new Set(b.skills || []);
  const next = db.list(KIND, (j) => j.owner === w.owner && j.state === 'queued' && (j.skill === 'auto' || !have.size || have.has(j.skill))).sort((a, b) => (b.priority || 0) - (a.priority || 0) || a.created - b.created)[0];
  if (!next) return null;
  const ai = nextAi(w.owner, b.providers ? { claude: b.providers.claude === true, chatgpt: b.providers.chatgpt === true } : null);
  if (!ai.provider) return null; // both used up, or not signed in: the job waits in the queue and says why
  const aiProvider = ai.provider;
  const lease = crypto.randomBytes(24).toString('base64url');
  const j = db.put(KIND, { ...next, ai_provider:aiProvider, ai_switched_from: ai.switched_from || null, state: 'running', worker: w.id, lease: sha(lease), lease_until: now + LEASE_MS, attempts: (next.attempts || 0) + 1, started: now, step: 'เริ่มงาน', progress: 0.02 });
  const skill = skillById(j.skill);
  return { id: j.id, lease, ai_provider:aiProvider, ai_switched_from: j.ai_switched_from, skill: j.skill, skill_dir: skill?.skill || null, topic: j.topic, seconds: j.seconds, aspect: j.aspect, voice: j.voice, language: j.language, notes: j.notes,
    channel: j.channel ? channelBrief(db.get('social_channels', j.channel) || {}) : null };
}

export function channelBrief(c) {
  let concept = null, category = null;
  try {
    const tax = JSON.parse(fs.readFileSync(path.join(config.root, 'web', 'channel-taxonomy.json'), 'utf8'));
    const cat = tax.categories.find((x) => x.id === c.category); category = cat?.name || null;
    concept = cat?.channels.find((x) => x.id === c.concept) || null;
  } catch {}
  const recent = db.list('jobs', (j) => j.channel === c.id && j.state === 'done').sort((a, b) => b.created - a.created).slice(0, 8).map((j) => j.title);
  return { presenter:presenterBrief(c), description:c.description||null, editorial_style:c.editorial_style||null, name: db.get('social_groups', c.group_id)?.name || c.name, category, concept: concept?.concept || c.niche || null, theme: concept?.theme ? (c.skill_style && c.skill_style !== concept.style ? (({ look, ...rest }) => rest)(concept.theme) : concept.theme) : null, audience: c.audience || concept?.audience || null, tone: c.tone || null, recent_titles: recent };
}

export function heartbeat(w, id, lease, b = {}) {
  const j = leased(w, id, lease);
  db.put(KIND, { ...j, lease_until: Date.now() + LEASE_MS, step: String(b.step || j.step).slice(0, 160), progress: Math.max(0, Math.min(0.98, Number(b.progress) || j.progress || 0)),
    ...(b.skill && skillById(b.skill) ? { skill: b.skill, skill_name: skillById(b.skill).name } : {}) });
  return { ok: true };
}

export function workerFail(w, id, lease, b = {}) {
  const j = leased(w, id, lease);
  db.put(KIND, { ...j, state: 'error', error: String(b.error || 'ทำคลิปไม่สำเร็จ').slice(0, 1500), lease: null, finished: Date.now() });
  return { ok: true };
}

export function release(w, id, lease, b = {}) {
  const j = leased(w, id, lease);
  // The record says which AI ran, so a worker cannot mark the other one as used up.
  if (b.quota && j.ai_provider) quota.exhausted(j.owner, j.ai_provider, { until: Number(b.quota.until) || null, paid: b.quota.paid === true });
  db.put(KIND, { ...j, state: 'queued', lease: null, worker: null, ...(b.quota ? { ai_provider: null, ai_switched_from: null } : {}), attempts: Math.max(0, (j.attempts || 1) - 1), step: String(b.reason || 'รอเครื่องผลิต').slice(0, 160), progress: 0 });
  return { ok: true, ...(b.quota ? { quota_recorded: true } : {}) };
}

export async function receiveFile(w, id, lease, name, req) {
  leased(w, id, lease);
  must(FILES[name], 400, 'ชื่อไฟล์ไม่รองรับ');
  must(Number(req.headers['content-length'] || 0) <= MAX_BYTES, 413, 'ไฟล์ใหญ่เกิน 300 MB');
  const file = path.join(staging(id), name), tmp = file + '.part'; let size = 0;
  try {
    await pipeline(req, new Transform({ transform(chunk, _e, cb) { size += chunk.length; cb(size > MAX_BYTES ? fail(413, 'ไฟล์ใหญ่เกิน 300 MB') : null, chunk); } }), fs.createWriteStream(tmp, { mode: 0o600 }));
    if (name === 'video.mp4') { const head = Buffer.alloc(12); const fd = fs.openSync(tmp, 'r'); fs.readSync(fd, head, 0, 12, 0); fs.closeSync(fd); must(head.toString('latin1', 4, 8) === 'ftyp', 400, 'ไฟล์ไม่ใช่ MP4'); }
    fs.renameSync(tmp, file);
  } catch (e) { fs.rmSync(tmp, { force: true }); throw e; }
  return { ok: true, size };
}

export function complete(w, id, lease, b = {}) {
  const j = leased(w, id, lease), dir = staging(id);
  must(fs.existsSync(path.join(dir, 'video.mp4')), 400, 'ยังไม่ได้ส่งไฟล์วิดีโอ');
  const cover=path.join(dir,'video.jpg');must(fs.existsSync(cover)&&fs.statSync(cover).size>=100,400,'ยังไม่ได้ส่งภาพปก video.jpg ที่สมบูรณ์');const jpeg=fs.readFileSync(cover);must(jpeg[0]===255&&jpeg[1]===216&&jpeg[jpeg.length-2]===255&&jpeg[jpeg.length-1]===217,400,'ภาพปกต้องเป็น JPEG ที่สมบูรณ์');
  const skill = skillById(String(b.skill||'').replace(/^genhaha-/,'')) || skillById(j.skill);
  const jid = db.id('j'), out = db.jobDir(jid), files = {};
  for (const [name, key] of [['video.mp4', 'video'], ['video.jpg', 'poster'], ['video.srt', 'subtitles'], ['video-script.txt', 'script']])
    if (fs.existsSync(path.join(dir, name))) { fs.renameSync(path.join(dir, name), path.join(out, name)); files[key] = name; }
  fs.rmSync(dir, { recursive: true, force: true });
  const sources = (Array.isArray(b.sources) ? b.sources : []).slice(0, 30).map((s) => ({ name: String(s?.name || s || '').slice(0, 200), url: /^https?:\/\//.test(s?.url || '') ? String(s.url).slice(0, 500) : undefined }));
  const now = Date.now(), title = String(b.title || j.topic).slice(0, 120);
  db.put('jobs', { id: jid, project: null, owner: j.owner, title, visual_style: 'skill:' + (skill?.id || j.skill), skill: skill?.id || j.skill, channel: j.channel, state: 'done', progress: 100,
    created: now, finished: now, expires: now + 3650 * 86400_000, token: db.token(), duration: Number(b.duration) || null, files,
    summary: String(b.summary || '').slice(0, 2000), sources, ai_provider:j.ai_provider||null, ...(j.ai_switched_from ? { ai_switched_from: j.ai_switched_from, ai_switch_reason: 'quota' } : {}), skill_job: j.id });
  if (j.ai_provider) quota.succeeded(j.owner, j.ai_provider);
  if (j.replaces_project) { const p = db.get('projects', j.replaces_project); if (p?.owner === j.owner) db.put('projects', { ...p, superseded_by: jid }); }
  db.put(KIND, { ...j, state: 'done', job: jid, skill: skill?.id || j.skill, skill_name: skill?.name || j.skill_name, lease: null, progress: 1, step: 'เสร็จแล้ว', finished: now, title, duration: Number(b.duration) || null, summary: String(b.summary || '').slice(0, 2000), sources, checks: (Array.isArray(b.checks) ? b.checks : []).slice(0, 20).map((c) => String(c).slice(0, 200)) });
  return { ok: true, job: jid };
}

export function mount(app, authMw, h, sessionUser = () => null) {
  app.get('/api/skills', h((req) => overview(sessionUser(req) || null)));
  app.get('/api/skills/jobs', authMw, h((req) => ({ jobs: list(req.user) })));
  app.post('/api/skills/jobs', authMw, h((req) => create(req.user, req.body || {})));
  app.post('/api/skills/jobs/:id/cancel', authMw, h((req) => cancel(req.user, req.params.id)));
  app.post('/api/skills/jobs/:id/retry', authMw, h((req) => retry(req.user, req.params.id)));
  app.post('/api/skills/jobs/:id/dismiss', authMw, h((req) => dismiss(req.user, req.params.id)));
  const worker = (req, res, next) => { try { req.worker = auth((req.get('authorization') || '').replace(/^Bearer\s+/i, '')); next(); } catch (e) { res.status(e.status || 401).json({ error: e.message }); } };
  const lease = (req) => req.get('x-worker-lease');
  app.post('/api/skills/worker/claim', worker, h((req) => claim(req.worker, req.body || {})));
  app.post('/api/skills/worker/jobs/:id/heartbeat', worker, h((req) => heartbeat(req.worker, req.params.id, lease(req), req.body || {})));
  app.post('/api/skills/worker/jobs/:id/release', worker, h((req) => release(req.worker, req.params.id, lease(req), req.body || {})));
  app.post('/api/skills/worker/jobs/:id/fail', worker, h((req) => workerFail(req.worker, req.params.id, lease(req), req.body || {})));
  app.post('/api/skills/worker/jobs/:id/files/:name', worker, h((req) => receiveFile(req.worker, req.params.id, lease(req), req.params.name, req)));
  app.post('/api/skills/worker/jobs/:id/done', worker, h((req) => complete(req.worker, req.params.id, lease(req), req.body || {})));
}
