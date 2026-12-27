// Remembers, per owner and per AI company, until when its subscription quota is used up, and picks who makes the next clip.
// The owner's chosen company (ai-provider.json) is never rewritten: when its wait is over the next claim uses it again.
import fs from 'node:fs';
import path from 'node:path';
import { config } from './config.js';
import * as db from './store.js';

const KIND = 'ai_quota', MINUTE = 60_000, MAX_WAIT = 45 * 86400_000;
export const NAMES = { chatgpt: 'ChatGPT', claude: 'Claude' };
export const other = (p) => (p === 'chatgpt' ? 'claude' : 'chatgpt');
fs.mkdirSync(path.join(config.dataDir, KIND), { recursive: true });

const read = (owner) => db.get(KIND, owner) || { id: owner, owner };
/** The running wait of one company, or null when it can be used. */
export function waiting(owner, provider, now = Date.now()) { const w = read(owner)[provider]; return w && w.until > now ? w : null; }

/** A run stopped because the plan was used up. Unknown reset time: look again after 15 min (paid credits: 60), doubling up to 6 h. */
export function exhausted(owner, provider, { until, paid } = {}, now = Date.now()) {
  if (!NAMES[provider]) return null;
  const rec = read(owner), old = rec[provider], live = old && old.until > now;
  const known = Number.isFinite(until) && until > now && until < now + MAX_WAIT;
  // Two parallel clips reporting the same exhaustion are one strike.
  const strikes = live ? old.strikes || 1 : Math.min(8, (old && now - old.until < 12 * 3600_000 ? old.strikes || 0 : 0) + 1);
  const guess = now + Math.min(6 * 3600_000, (paid ? 60 : 15) * MINUTE * 2 ** (strikes - 1));
  // A stated reset that is moments away, right after a wait that did not help, must not become a fast retry loop.
  let next = { until: known && !(strikes > 1 && until < guess) ? until : guess, exact: known, strikes, paid: !!paid, at: now };
  if (live && (old.exact && !known || old.exact === known && old.until >= next.until)) next = old;
  db.put(KIND, { ...rec, [provider]: next });
  return next;
}
export function clear(owner, provider) { const rec = db.get(KIND, owner); if (rec?.[provider]) db.put(KIND, { ...rec, [provider]: null }); }
/** A finished clip proves the plan works again, unless a parallel clip just reported it used up. */
export function succeeded(owner, provider, now = Date.now()) { if (!waiting(owner, provider, now)) clear(owner, provider); }

/** ready: { claude, chatgpt } sign-ins the worker checked. Switches only for quota, never for a missing sign-in of the chosen one. */
export function choose(owner, primary, ready, now = Date.now()) {
  const spent = waiting(owner, primary, now);
  if (!spent) return ready[primary] ? { provider: primary } : { provider: null, login: primary };
  const alt = other(primary), altSpent = waiting(owner, alt, now);
  if (ready[alt] && !altSpent) return { provider: alt, switched_from: primary, until: spent.until };
  return { provider: null, primary, until: spent.until, alt, alt_until: altSpent?.until || null, alt_login: !ready[alt] };
}

export const when = (t) => new Date(t).toLocaleString('th-TH', { timeZone: 'Asia/Bangkok', day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }) + ' น.';
/** One plain Thai line for the queue, or null when nothing is unusual. */
export function explain(c) {
  if (!c) return null;
  if (c.switched_from) return `โควตา ${NAMES[c.switched_from]} หมดถึง ${when(c.until)} · จะใช้ ${NAMES[c.provider]} แทน`;
  if (c.provider) return null;
  if (c.login) return `รอเข้าสู่ระบบ ${NAMES[c.login]} บนเครื่องผลิต`;
  if (c.alt_login) return `รอโควตา ${NAMES[c.primary]} ถึง ${when(c.until)} · ${NAMES[c.alt]} ยังไม่ได้เข้าสู่ระบบ`;
  const [a, b] = c.until <= c.alt_until ? [[c.primary, c.until], [c.alt, c.alt_until]] : [[c.alt, c.alt_until], [c.primary, c.until]];
  return `โควตาหมดทั้งสองค่าย · รอ ${NAMES[a[0]]} ถึง ${when(a[1])} (${NAMES[b[0]]} ถึง ${when(b[1])})`;
}
