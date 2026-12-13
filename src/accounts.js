import crypto from "node:crypto";
import { config } from "./config.js";
import * as db from "./store.js";

const hash = (k) => crypto.createHash("sha256").update(k).digest("hex").slice(0, 32);
const today = () => new Date().toISOString().slice(0, 10); // resets at 00:00 UTC (07:00 Thai time)

export function ensureAdmin() {
  const uid = `u_${hash(config.adminKey).slice(0, 12)}`;
  if (!db.get("users", uid)) db.put("users", { id: uid, name: "admin", keyHash: hash(config.adminKey), admin: true, wallet: 100, daily: { day: today(), used: 0 }, created: Date.now() });
}

export function createUser(name, wallet = 0, profile = {}) {
  const key = `kv_${crypto.randomBytes(18).toString("base64url")}`;
  const u = db.put("users", { id: db.id("u"), name: String(name).slice(0, 80), keyHash: hash(key), admin: false, wallet, daily: { day: today(), used: 0 }, created: Date.now(),
    profile: cleanProfile(profile), stats: emptyStats() });
  return { user: u, apiKey: key };
}

/* ---------- customer profiles ---------- */
const PROFILE = { phone: 40, email: 120, line: 60, company: 120, notes: 2000 };
export function cleanProfile(p = {}, base = {}) {
  const out = { ...base };
  for (const [k, max] of Object.entries(PROFILE)) if (p[k] !== undefined) out[k] = String(p[k] ?? "").trim().slice(0, max);
  if (p.tags !== undefined) out.tags = [...new Set((Array.isArray(p.tags) ? p.tags : String(p.tags).split(",")).map((t) => String(t).trim().slice(0, 30)).filter(Boolean))].slice(0, 20);
  return out;
}
const emptyStats = () => ({ projects: 0, renders: 0, failed: 0, seconds: 0, creditsDaily: 0, creditsWallet: 0, firstVideo: null, lastVideo: null, topics: [], channels: {} });

/** Fill stats for accounts made before profiles existed, from the jobs still on disk. */
export function backfillStats() {
  for (const u of db.list("users", (x) => !x.stats)) {
    const s = emptyStats();
    for (const j of db.list("jobs", (x) => x.owner === u.id).sort((a, b) => a.created - b.created)) {
      if (j.state === "done") { s.renders++; s.seconds += j.duration || 0; s.firstVideo ??= j.finished || j.created; s.lastVideo = j.finished || j.created; s.topics = [j.title, ...s.topics.filter((t) => t !== j.title)].slice(0, 20); }
      if (j.state === "error") s.failed++;
      if (j.state === "done" && j.credit) s[j.credit.mode === "daily" ? "creditsDaily" : "creditsWallet"] += j.credit.cost;
    }
    s.projects = db.list("projects", (p) => p.owner === u.id).length + s.renders;
    db.put("users", { ...u, profile: u.profile || {}, stats: s });
  }
}

/** Remember when and how (web / mcp / api) a customer was last active. Writes at most once a minute per channel. */
export function touch(u, channel) {
  const now = Date.now(); u.stats ||= emptyStats(); u.stats.channels ||= {};
  if (u.lastSeen && now - u.lastSeen < 60e3 && u.stats.channels[channel]) return;
  u.lastSeen = now; u.stats.channels[channel] = now;
  db.put("users", u);
}

const bump = (uid, fn) => { const u = db.get("users", uid); if (!u) return; u.stats ||= emptyStats(); fn(u.stats); db.put("users", u); };
export const recordProject = (uid) => bump(uid, (s) => { s.projects++; });
export const recordRender = (uid, job) => bump(uid, (s) => {
  if (job.state === "error") { s.failed++; return; }
  s.renders++; s.seconds = +(s.seconds + (job.duration || 0)).toFixed(1);
  s[job.credit?.mode === "daily" ? "creditsDaily" : "creditsWallet"] += job.credit?.cost || 0;
  s.firstVideo ??= job.finished; s.lastVideo = job.finished;
  s.topics = [job.title, ...s.topics.filter((t) => t !== job.title)].slice(0, 20);
});

export function rotateKey(uid) {
  const u = db.get("users", uid); if (!u) return null;
  const key = `kv_${crypto.randomBytes(18).toString("base64url")}`;
  u.keyHash = hash(key); db.put("users", u);
  return key;
}

/** What the admin page shows for one customer. */
export function customerView(u) {
  const { keyHash, passHash, googleSub, ...rest } = u;
  return { ...rest, has_password: !!passHash, google: !!googleSub, profile: u.profile || {}, stats: u.stats || emptyStats(), credits: balance({ ...u }) };
}

export function userByKey(key) {
  if (!key) return null;
  const h = hash(String(key));
  return db.list("users", (u) => u.keyHash === h)[0] || null;
}

function refresh(u) { if (u.daily.day !== today()) u.daily = { day: today(), used: 0 }; return u; }

/** Unlimited package: the system owner (CLAUDE_OWNER_EMAIL / AUTOMATION_OWNER_ID), admins, or a member set to plan "unlimited".
 *  Renders and voices cost nothing and are never blocked by credits or clip length. */
export const isUnlimited = (u) => !!u && (u.admin === true || u.plan === "unlimited"
  || (!!config.claudeOwnerEmail && String(u.email || u.profile?.email || "").trim().toLowerCase() === config.claudeOwnerEmail.trim().toLowerCase())
  || (!!process.env.AUTOMATION_OWNER_ID && u.id === process.env.AUTOMATION_OWNER_ID));

export function balance(u) {
  refresh(u);
  if (isUnlimited(u)) return { free_today: { left: config.dailyFreeCredits, of: config.dailyFreeCredits, resets: "-" }, wallet: u.wallet, tier: "unlimited", unlimited: true };
  return { free_today: { left: Math.max(0, config.dailyFreeCredits - u.daily.used), of: config.dailyFreeCredits, resets: "00:00 UTC (07:00 เวลาไทย)" }, wallet: u.wallet, tier: u.wallet > 0 ? "paid" : "free" };
}

/** Credits for a render: style cost up to 2 min, then ×2 at 3 min, ×3 at 4 min ... */
export function costFor(styleCost, seconds) {
  const minutes = Math.ceil(seconds / 60);
  return styleCost * Math.max(1, minutes - 1);
}

/** Decide which credit kind pays and whether it fits. mode: "daily" | "premium" | undefined (auto) */
export function plan(u, styleCost, seconds, mode) {
  const b = balance(u);
  if (b.unlimited) return { mode: "unlimited", cost: 0, ok: true, why: "", balance: b, linkHours: config.paidLinkHours };
  const cost = costFor(styleCost, seconds);
  const dailyOk = seconds <= config.dailyMaxSeconds && b.free_today.left >= cost;
  const premOk = seconds <= config.premiumMaxSeconds && u.wallet >= cost;
  const chosen = mode || (dailyOk ? "daily" : premOk ? "premium" : "daily");
  const ok = chosen === "daily" ? dailyOk : premOk;
  let why = "";
  if (!ok) why = chosen === "daily"
    ? (seconds > config.dailyMaxSeconds ? `เครดิตรายวันใช้กับคลิปยาวไม่เกิน ${config.dailyMaxSeconds} วินาที` : "เครดิตรายวันหมดแล้ว")
    : (u.wallet < cost ? "เครดิตในกระเป๋าไม่พอ" : `ยาวเกิน ${config.premiumMaxSeconds} วินาที`);
  return { mode: chosen, cost, ok, why, balance: b, linkHours: chosen === "premium" ? config.paidLinkHours : config.freeLinkHours };
}

export function charge(u, mode, cost) {
  if (mode === "unlimited" || !cost) return;
  refresh(u);
  if (mode === "daily") u.daily.used += cost; else u.wallet -= cost;
  db.put("users", u);
}
export function refund(uid, mode, cost) {
  if (mode === "unlimited" || !cost) return;
  const u = db.get("users", uid); if (!u) return;
  refresh(u);
  if (mode === "daily") u.daily.used = Math.max(0, u.daily.used - cost); else u.wallet += cost;
  db.put("users", u);
}
