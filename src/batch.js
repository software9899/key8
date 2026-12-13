// Auto-create: a batch of topics, each taken from topic -> script -> pictures -> voice -> render, one item at a time.
// Runs on the server so the member can close the page. Only one item is worked on across the whole server at once:
// the production machine is small, and every step talks to Claude or the voice engine.
import * as db from "./store.js";
import * as acct from "./accounts.js";
import * as svc from "./service.js";
import { config } from "./config.js";
import { canAskClaude } from "./script.js";

const MAX_ITEMS = 20;
const ACTIVE = ["script", "art", "voice", "render"];
const fail = (status, msg) => Object.assign(new Error(msg), { status });
const must = (c, status, msg) => { if (!c) throw fail(status, msg); };

const queue = []; let working = false;
// Batches whose state could not be saved (disk full): shown as paused from memory until the member continues.
const stalled = new Map();
const STALL_MSG = "บันทึกงานไม่ได้ (พื้นที่ดิสก์ของเซิร์ฟเวอร์เต็ม) หยุดไว้ก่อน กดทำต่อเมื่อแก้แล้ว";

export function start(user, { topics, seconds = 45, language = "th", art = true, render = true, music, channel, voice } = {}) {
  must(canAskClaude(user), 402, "ยังไม่ได้เชื่อม Claude: เชื่อมก่อนจึงจะสร้างอัตโนมัติได้");
  const list = (Array.isArray(topics) ? topics : []).map((t) => String(t || "").trim().slice(0, 200)).filter(Boolean);
  must(list.length, 400, "เลือกอย่างน้อยหนึ่งหัวข้อ");
  must(list.length <= MAX_ITEMS, 400, `สร้างได้ครั้งละไม่เกิน ${MAX_ITEMS} หัวข้อ`);
  must(!db.list("batches", (b) => b.owner === user.id && b.state === "running").length, 409, "มีชุดที่กำลังสร้างอยู่ รอให้เสร็จหรือกดหยุดก่อน");
  const b = db.put("batches", {
    id: db.id("b"), owner: user.id, created: Date.now(), state: "running",
    seconds: Math.max(15, Math.min(180, Number(seconds) || 45)), language: language === "en" ? "en" : "th",
    art: art !== false, render: render !== false, music: music || null, channel: channel || null, voice: voice === "female" ? "female" : "male",
    items: list.map((topic) => ({ topic, state: "waiting" })),
  });
  enqueue(b.id);
  return view(b);
}

export function cancel(user, bid) {
  const b = mine(user, bid);
  if (b.state !== "running" && b.state !== "paused") return view(b);
  if (stalled.has(b.id)) b.items.forEach((it) => { if (ACTIVE.includes(it.state)) { it.lastStep = it.state; it.state = "error"; it.error = "บันทึกงานไม่ได้ระหว่างทำหัวข้อนี้"; } });
  b.cancelled = true;
  b.items.forEach((it) => { if (it.state === "waiting") it.state = "cancelled"; });
  if (!b.items.some((it) => ACTIVE.includes(it.state))) b.state = "done";
  db.put("batches", b);
  stalled.delete(b.id);
  return view(b);
}

/** Continue a batch that was paused (after a restart or a full disk). */
export function cont(user, bid) {
  const b = mine(user, bid);
  const wasStalled = stalled.has(b.id) && b.state === "running";
  must(b.state === "paused" || wasStalled, 409, "ชุดนี้ไม่ได้หยุดชั่วคราวอยู่");
  if (wasStalled) b.items.forEach((it) => { if (ACTIVE.includes(it.state)) { it.lastStep = it.state; it.state = "error"; it.error = "บันทึกงานไม่ได้ระหว่างทำหัวข้อนี้"; } });
  must(canAskClaude(user), 402, "ยังไม่ได้เชื่อม Claude: เชื่อมก่อนจึงจะสร้างต่อได้");
  must(!db.list("batches", (x) => x.id !== b.id && x.owner === user.id && x.state === "running").length, 409, "มีชุดที่กำลังสร้างอยู่ รอให้เสร็จก่อน");
  b.state = "running"; b.paused_reason = null;
  try { db.put("batches", b); } catch (e) { throw noSpace(e) ? fail(507, "พื้นที่ดิสก์ของเซิร์ฟเวอร์ยังเต็ม ลองใหม่ภายหลัง") : e; }
  stalled.delete(b.id);
  enqueue(b.id);
  return view(b);
}

export const list = (user) => db.list("batches", (b) => b.owner === user.id).sort((a, b) => b.created - a.created).slice(0, 20).map(view);
export const get = (user, bid) => view(mine(user, bid));

function mine(user, bid) {
  const b = db.get("batches", bid);
  must(b && b.owner === user.id, 404, "batch not found");
  return b;
}

// Items that have a render job show the job's live state, cover and link.
function view(b) {
  const items = b.items.map((it) => {
    const out = { ...it };
    if (it.job_id) {
      const j = db.get("jobs", it.job_id);
      if (j && !j.deleted) out.video = { ...svc.jobView(j), purged: !!j.purged };
    }
    if (it.project_id) out.cover_art = db.get("projects", it.project_id)?.script?.shots.find((sh) => sh.art)?.art || null;
    return out;
  });
  const n = (s) => b.items.filter((it) => s.includes(it.state)).length;
  const stall = stalled.has(b.id) && b.state === "running";
  return { batch_id: b.id, created: b.created, state: stall ? "paused" : b.state, paused_reason: stall ? STALL_MSG : b.paused_reason || undefined, seconds: b.seconds, language: b.language, art: b.art, render: b.render,
    counts: { total: b.items.length, done: n(["rendering", "ready"]), failed: n(["error"]), waiting: n(["waiting"]), cancelled: n(["cancelled"]) }, items };
}

function enqueue(bid) { if (!queue.includes(bid)) queue.push(bid); pump(); }

async function pump() {
  if (working) return;
  working = true;
  try {
    while (queue.length) {
      const bid = queue[0];
      const b = db.get("batches", bid);
      const i = b ? b.items.findIndex((it) => it.state === "waiting") : -1;
      if (!b || b.cancelled || b.state !== "running" || i < 0) {
        queue.shift();
        if (b && b.state === "running") { b.state = "done"; b.finished = Date.now(); db.put("batches", b); }
        continue;
      }
      await runItem(bid, i);
    }
  } catch (e) {
    // the store itself failed (e.g. disk full): stop working on batches instead of crashing the whole server
    console.error("batch worker stopped:", e.message);
    if (queue[0]) stalled.set(queue[0], e.message);
    queue.length = 0;
  } finally { working = false; }
}

const noSpace = (e) => e?.code === "ENOSPC" || /ENOSPC|no space left/i.test(e?.message || "");

async function runItem(bid, i) {
  // Re-read before every write: the member may have pressed stop meanwhile.
  const patch = (p) => { const b = db.get("batches", bid); Object.assign(b.items[i], p); db.put("batches", b); return b; };
  const b = db.get("batches", bid);
  const it = b.items[i];
  const user = () => db.get("users", b.owner); // fresh each time: credits change as items render
  try {
    must(user(), 404, "account removed");
    patch({ state: "script", started: Date.now() });
    const { project_id } = svc.createProject(user(), { title: it.topic, language: b.language, channel: b.channel });
    patch({ project_id });
    await svc.writeScript(user(), project_id, { topic: it.topic, seconds: b.seconds });
    if (b.art) {
      patch({ state: "art" });
      try { const r = await svc.drawArt(user(), project_id, {}); if (r.missing?.length) patch({ note: `วาดภาพไม่ครบ ${r.missing.length} ฉาก ใช้ภาพพื้นฐานแทน` }); }
      catch (e) { patch({ note: `วาดภาพไม่สำเร็จ ใช้ภาพพื้นฐานแทน (${e.message})` }); }
    }
    patch({ state: "voice" });
    const v = await svc.generateVoice(user(), project_id, { target_seconds: b.seconds, voice: b.voice || "male" });
    patch({ duration: v.duration });
    if (!b.render) return patch({ state: "ready", note: "เตรียมไว้แล้ว กดเรนเดอร์ได้ในสตูดิโอ", finished: Date.now() });
    if (!config.renderEnabled) return patch({ state: "ready", note: config.renderOffMessage, finished: Date.now() });
    const plan = svc.confirmPlan(user(), project_id);
    if (!plan.credit.fits) return patch({ state: "ready", note: `${plan.credit.why || "เครดิตไม่พอ"}: เตรียมบทและเสียงไว้แล้ว เติมเครดิตแล้วกดเรนเดอร์ในสตูดิโอ`, finished: Date.now() });
    patch({ state: "render" });
    const job = svc.render(user(), project_id, { confirmed: true, music: b.music || undefined });
    patch({ state: "rendering", job_id: job.job_id, finished: Date.now() });
  } catch (e) {
    const was = db.get("batches", bid)?.items[i]?.state;
    const full = noSpace(e);
    const nb = patch({ state: "error", lastStep: ACTIVE.includes(was) ? was : "script", error: full ? "พื้นที่ดิสก์ของเซิร์ฟเวอร์เต็ม" : e.message, finished: Date.now() });
    // a full disk fails every following item too: pause, so the member can continue once there is space
    if (full) { nb.state = "paused"; nb.paused_reason = "พื้นที่ดิสก์ของเซิร์ฟเวอร์เต็ม หยุดไว้ก่อน กดทำต่อเมื่อแก้แล้ว"; db.put("batches", nb); }
  }
}

/** After a restart: the item that was mid-way is marked failed and the batch is paused, not continued.
 *  If the server died because of the batch (out of memory, full disk), continuing on its own would crash it again;
 *  the member presses "ทำต่อ" when ready. */
export function resume() {
  for (const b of db.list("batches", (x) => x.state === "running")) {
    b.items.forEach((it) => { if (ACTIVE.includes(it.state)) { it.lastStep = it.state; it.state = "error"; it.error = "ระบบหยุดทำงานระหว่างทำหัวข้อนี้"; } });
    if (b.items.some((it) => it.state === "waiting")) { b.state = "paused"; b.paused_reason = "ระบบรีสตาร์ทระหว่างสร้าง หยุดไว้ก่อน กดทำต่อเพื่อสร้างหัวข้อที่เหลือ"; }
    else { b.state = "done"; b.finished = Date.now(); }
    try { db.put("batches", b); } catch (e) { console.error("batch resume:", e.message); }
  }
}
