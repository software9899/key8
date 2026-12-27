// What the skill worker knows about the two AI subscriptions: is it signed in, did THIS run stop because the plan's
// quota ran out, and when does it come back. No network and no credentials: only CLI status and the CLI's own JSON events.
import { execFile } from 'node:child_process';

export const NAMES = { chatgpt: 'ChatGPT', claude: 'Claude' };
const MINUTE = 60_000, MAX_WAIT = 45 * 86400_000;

// Keys that would move a run from the owner's subscription to a separately billed API.
const BILLED = /^(ANTHROPIC_API_KEY|ANTHROPIC_AUTH_TOKEN|ANTHROPIC_BASE_URL|CLAUDE_CODE_USE_(BEDROCK|VERTEX|FOUNDRY)|OPENAI_API_KEY|OPENAI_BASE_URL|CODEX_API_KEY)$/;
export function subscriptionEnv(env) { return Object.fromEntries(Object.entries(env).filter(([k]) => !BILLED.test(k))); }

const cli = (bin, args, env) => new Promise((resolve) => execFile(bin, args, { env, timeout: 15000, encoding: 'utf8' }, (e, out, err) => resolve({ ok: !e, out: String(out || ''), err: String(err || '') })));
/** Which subscriptions are signed in. API-key logins count as not ready, because they are billed per use. */
export async function readiness({ claudeBin, codexBin, env = process.env }) {
  const clean = subscriptionEnv(env);
  const [c, g] = await Promise.all([cli(claudeBin, ['auth', 'status'], clean), cli(codexBin, ['login', 'status'], clean)]);
  let claude = false;
  try { const s = JSON.parse(c.out); claude = c.ok && s.loggedIn === true && ['claude.ai', 'oauth_token'].includes(s.authMethod); } catch {}
  return { claude, chatgpt: g.ok && /logged in using chatgpt/i.test(g.out + g.err) };
}

/* ---------- reset times ---------- */
const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
function wallClock(at, tz) {
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-US', { timeZone: tz, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric', second: 'numeric' }).formatToParts(at).map((x) => [x.type, Number(x.value)]));
  return { y: p.year, m: p.month - 1, d: p.day, utc: Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second) };
}
function toEpoch(y, m, d, h, min, tz) {
  const want = Date.UTC(y, m, d, h, min); let t = want;
  for (let i = 0; i < 2; i++) t += want - wallClock(t, tz).utc;
  return t;
}
/** "try again at Jan 26th, 2027 1:10 PM", "resets 1pm (Asia/Bangkok)", "try again in 2 hours 5 minutes" → epoch ms or null. */
export function parseReset(text, now = Date.now(), localZone = Intl.DateTimeFormat().resolvedOptions().timeZone) {
  const s = String(text || '');
  const epoch = s.match(/limit reached\|(\d{10})\b/); if (epoch) return Number(epoch[1]) * 1000;
  const rel = s.match(/try again in ((?:\d+\s*(?:days?|hours?|minutes?|seconds?)[\s,and]*)+)/i);
  if (rel) { let ms = 0; for (const [, n, u] of rel[1].matchAll(/(\d+)\s*(day|hour|minute|second)/gi)) ms += n * { day: 86400_000, hour: 3600_000, minute: MINUTE, second: 1000 }[u.toLowerCase()]; return now + ms; }
  const m = s.match(/(?:try again at|resets(?: at)?)\s+(?:([A-Za-z]{3})[a-z]*\.?\s+(\d{1,2})(?:st|nd|rd|th)?(?:,?\s+(\d{4}))?(?:,|\s+at)?\s+)?(\d{1,2})(?::(\d{2}))?\s*([ap])\.?m\b\.?(?:\s*\(([A-Za-z_]+(?:\/[A-Za-z_+\-0-9]+)*)\))?/i);
  if (!m) return null;
  const hour = Number(m[4]) % 12 + (m[6].toLowerCase() === 'p' ? 12 : 0), min = Number(m[5] || 0);
  let tz = m[7] || localZone, today;
  try { today = wallClock(now, tz); } catch { tz = localZone; today = wallClock(now, tz); }
  if (!m[1]) {
    const t = toEpoch(today.y, today.m, today.d, hour, min, tz);
    return t > now - 10 * MINUTE ? t : toEpoch(today.y, today.m, today.d + 1, hour, min, tz);
  }
  const month = MONTHS.indexOf(m[1].toLowerCase()); if (month < 0) return null;
  const t = toEpoch(Number(m[3] || today.y), month, Number(m[2]), hour, min, tz);
  return !m[3] && t < now - 86400_000 ? toEpoch(today.y + 1, month, Number(m[2]), hour, min, tz) : t;
}
const sane = (t, now) => Number.isFinite(t) && t > now - 10 * MINUTE && t < now + MAX_WAIT ? Math.max(t, now + MINUTE) : null;

/* ---------- did the plan run out? ---------- */
const EXHAUSTED = /usage_limit_reached|insufficient_quota|usage limit (?:reached|exceeded)|hit your .{0,24}limit|quota exceeded/i;
const THROTTLED = /rate_limit_error|rate_limit_exceeded|rate limit/i;

/** Reads the CLI's own events only. Words such as "usage limit" inside a script or a tool result never count. */
export function quotaTracker(provider, clock = Date.now) {
  let text = '', throttled = false, paid = false, until = null, windowReset = null;
  const problem = (message, code = '') => {
    if (EXHAUSTED.test(code + ' ' + message)) text = String(message || code); else if (THROTTLED.test(code + ' ' + message)) throttled = true;
  };
  return {
    feed(m) {
      if (!m || typeof m !== 'object') return;
      if (provider === 'chatgpt') { if (m.type === 'error' || m.type === 'turn.failed') problem(m.message || m.error?.message || '', m.code || m.error?.code || ''); return; }
      if (m.type === 'result' && m.is_error) problem(m.result || (m.errors || []).join(' '), [m.api_error, m.api_error_type].filter(Boolean).join(' '));
      if (m.type === 'rate_limit_event') {
        const i = m.rate_limit_info || {}, reset = Number(i.resetsAt) * 1000 || null;
        if (i.rateLimitType !== 'overage') { windowReset = reset; if (i.status === 'rejected') until = reset; }
        // The plan is used up and Claude carried on with paid usage credits: the owner never agreed to that.
        if (i.isUsingOverage === true || i.overageInUse === true || (i.rateLimitType === 'overage' && /^allowed/.test(i.status || ''))) paid = true;
      }
    },
    /** Non-JSON output of the CLI itself (stderr). */
    note(line) { if (/^\s*(error|claude ai|you.ve hit)/i.test(line)) problem(line); },
    get paid() { return paid; },
    result() {
      const now = clock();
      if (text || paid) return { exhausted: true, paid, until: sane(until, now) || sane(parseReset(text, now), now) || (paid ? sane(windowReset, now) : null) };
      return throttled ? { throttled: true } : null;
    },
  };
}
