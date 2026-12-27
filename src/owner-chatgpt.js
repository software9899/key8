// Sign the server's Codex CLI in to its owner's own ChatGPT account from the web page, and write scripts with it.
// The unmodified OpenAI Codex binary does the OAuth itself and stores its login in $CODEX_HOME (default ~/.codex);
// this app never reads, stores or forwards the ChatGPT tokens. Two ways to sign in:
//   device    `codex login --device-auth`: the page shows OpenAI's link + one-time code (recommended on a server)
//   callback  `codex login`: OpenAI redirects the browser to http://127.0.0.1:1455/auth/callback, which only exists inside
//             this server. The owner pastes that URL here and we relay its query string to the CLI's own listener
//             (the "OAuth proxy"). Only the exact port + state of the flow we started is accepted.
// A personal ChatGPT plan is for its owner: only the owner can sign in or use it; members never get this route.
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { config } from './config.js';
import { clear as clearQuotaWait } from './ai-quota.js';

const fail = (status, msg) => Object.assign(new Error(msg), { status });
const ANSI = /\x1b\[[0-9;?]*[A-Za-z]|\x1b\][^\x07]*\x07|\r/g;

function findCodex() {
 const v = process.env.CODEX_CLI || '';
 if (v === 'off') return '';
 if (v) return v;
 const dirs = [...(process.env.PATH || '').split(path.delimiter), path.join(os.homedir(), '.local', 'bin'), '/opt/homebrew/bin', '/usr/local/bin'];
 for (const d of dirs) { const f = path.join(d, 'codex'); try { fs.accessSync(f, fs.constants.X_OK); return f; } catch {} }
 return '';
}
export const codexCli = findCodex();
export const available = () => !!codexCli;

export function isOwner(user) {
 if (!user?.id) return false;
 if (config.claudeOwnerEmail) return String(user.email || "").trim().toLowerCase() === config.claudeOwnerEmail;
 if (process.env.AUTOMATION_OWNER_ID) return user.id === process.env.AUTOMATION_OWNER_ID;
 return !!user.admin;
}
const must = (user) => { if (!isOwner(user)) throw fail(403, 'ใช้ได้เฉพาะเจ้าของเซิร์ฟเวอร์ (บัญชี ChatGPT ส่วนตัว)'); };

/* ---------- which AI writes scripts for the owner ---------- */
const prefFile = () => path.join(config.dataDir, 'ai-provider.json');
export function provider() { try { const p = JSON.parse(fs.readFileSync(prefFile(), 'utf8')).provider; return p === 'chatgpt' ? 'chatgpt' : 'claude'; } catch { return 'claude'; } }
export function setProvider(user, p) {
 must(user);
 if (!['claude', 'chatgpt'].includes(p)) throw fail(400, 'เลือก claude หรือ chatgpt');
 if (p === 'chatgpt' && !login.ok) throw fail(409, 'เชื่อม ChatGPT ก่อน');
 clearQuotaWait(user.id, p); // choosing it again (e.g. after a plan upgrade) means: try it now, do not wait for the old reset time
 fs.writeFileSync(prefFile(), JSON.stringify({ provider: p, updated: Date.now() }), { mode: 0o600 });
 return { provider: p };
}
/** true when this user's script writing goes to ChatGPT (owner, ChatGPT chosen, signed in). */
export const active = (user) => available() && isOwner(user) && provider() === 'chatgpt' && login.ok !== false;

/* ---------- login ---------- */
const login = { ok: null, method: null, at: 0 }; // cached `codex login status`
let flow = null; // { proc, mode, user, url, code, state, port, done, error, timer }

function run(args, { input, ms = 20000, cwd } = {}) {
 return new Promise((resolve) => {
  const p = spawn(codexCli, args, { env: process.env, cwd, stdio: ['pipe', 'pipe', 'pipe'] });
  let out = '', err = '';
  p.stdout.on('data', (d) => (out += d)); p.stderr.on('data', (d) => (err += d));
  const t = setTimeout(() => p.kill('SIGTERM'), ms);
  p.on('close', (code) => { clearTimeout(t); resolve({ code, out: out.replace(ANSI, ''), err: err.replace(ANSI, '') }); });
  p.on('error', (e) => { clearTimeout(t); resolve({ code: -1, out: '', err: e.message }); });
  p.stdin.end(input ?? '');
 });
}
function stop() { if (flow) { clearTimeout(flow.timer); try { flow.proc.kill('SIGTERM'); } catch {} flow = null; } }

export async function refresh() {
 if (!available()) return login;
 const r = await run(['login', 'status']);
 const text = r.out + r.err;
 Object.assign(login, { ok: r.code === 0 && /logged in/i.test(text), method: /chatgpt/i.test(text) ? 'chatgpt' : /api key/i.test(text) ? 'api_key' : null, at: Date.now() });
 return login;
}

export async function status(user) {
 must(user);
 if (Date.now() - login.at > 30000 || flow?.done) await refresh();
 if (flow?.done) { const f = flow; flow = null; if (f.error && !login.ok) return { ...view(), error: f.error }; }
 return view();
}
const view = () => ({ available: available(), logged_in: !!login.ok, method: login.method, provider: provider(), pending: flow ? { mode: flow.mode, url: flow.url, code: flow.code || null } : null });

function spawnLogin(user, args, env) {
 if (!available()) throw fail(503, 'เซิร์ฟเวอร์ยังไม่ได้ติดตั้ง Codex สำหรับ Login ChatGPT กรุณาแจ้งผู้ดูแลระบบ');
 stop();
 const proc = spawn(codexCli, args, { env: { ...process.env, ...env }, stdio: ['ignore', 'pipe', 'pipe'] });
 const f = { proc, out: '', user: user.id, timer: setTimeout(stop, 15 * 60e3) };
 flow = f;
 proc.on('close', (code) => { if (flow !== f) return; clearTimeout(f.timer); f.done = true; if (code !== 0) f.error = 'ล็อกอินไม่สำเร็จ: ' + f.out.slice(-200).trim(); login.at = 0; });
 proc.on('error', (e) => { if (flow === f) { f.done = true; f.error = e.message; } });
 return f;
}
const waitFor = (f, test, ms = 30000) => new Promise((resolve, reject) => {
 const onData = (d) => { f.out += d.toString().replace(ANSI, ''); const v = test(f.out); if (v) { done(); resolve(v); } };
 const done = () => { clearTimeout(t); f.proc.stdout.off('data', onData); f.proc.stderr.off('data', onData); };
 const t = setTimeout(() => { done(); stop(); reject(fail(504, 'Codex ไม่ตอบ ลองใหม่อีกครั้ง')); }, ms);
 f.proc.stdout.on('data', onData); f.proc.stderr.on('data', onData);
 f.proc.on('close', () => { done(); if (!test(f.out)) reject(fail(502, 'Codex ไม่แสดงลิงก์ล็อกอิน: ' + f.out.slice(-300))); });
});

/** Device-code sign in: returns OpenAI's link and the one-time code; the CLI finishes by itself once the owner approves. */
export async function startDevice(user) {
 must(user);
 const f = spawnLogin(user, ['login', '--device-auth']);
 const v = await waitFor(f, (o) => { const url = o.match(/https:\/\/auth\.openai\.com\/\S*device\S*/)?.[0], code = o.match(/\b[A-Z0-9]{4}-[A-Z0-9]{4,6}\b/)?.[0]; return url && code ? { url, code } : null; });
 Object.assign(f, { mode: 'device', url: v.url, code: v.code });
 return { mode: 'device', verification_url: v.url, user_code: v.code, expires_in: 900 };
}

/** Browser sign in through the callback relay. */
export async function startCallback(user) {
 must(user);
 const f = spawnLogin(user, ['login'], { BROWSER: '/bin/true' }); // never try to open a browser on the server
 const url = await waitFor(f, (o) => o.match(/https:\/\/auth\.openai\.com\/oauth\/authorize\?\S+/)?.[0]);
 const q = new URL(url).searchParams, redirect = new URL(q.get('redirect_uri') || '');
 if (!['127.0.0.1', 'localhost'].includes(redirect.hostname) || !redirect.port) { stop(); throw fail(502, 'redirect_uri ของ Codex ไม่ใช่ localhost'); }
 Object.assign(f, { mode: 'callback', url, state: q.get('state'), port: Number(redirect.port) });
 return { mode: 'callback', login_url: url, expires_in: 900 };
}

/** The owner pastes the http://127.0.0.1:1455/auth/callback?code=…&state=… URL their browser could not open. */
export async function submitCallback(user, pasted) {
 must(user);
 const f = flow;
 if (!f || f.user !== user.id || f.mode !== 'callback') throw fail(400, 'ไม่มีการล็อกอินที่รออยู่ กดเชื่อมต่อ ChatGPT ใหม่');
 let u; try { u = new URL(String(pasted || '').trim()); } catch { throw fail(400, 'วางลิงก์ทั้งบรรทัดจากแถบที่อยู่ของเบราว์เซอร์'); }
 if (!['127.0.0.1', 'localhost'].includes(u.hostname) || Number(u.port) !== f.port || u.pathname !== '/auth/callback') throw fail(400, `ลิงก์ต้องขึ้นต้นด้วย http://localhost:${f.port}/auth/callback`);
 const code = u.searchParams.get('code'), state = u.searchParams.get('state');
 if (!code || code.length > 2000) throw fail(400, 'ไม่พบ code ในลิงก์ (ถ้ามี error แปลว่าล็อกอินถูกยกเลิก)');
 if (state !== f.state) throw fail(400, 'ลิงก์นี้ไม่ใช่ของการล็อกอินครั้งล่าสุด กดเชื่อมต่อใหม่');
 const relay = new URL(`http://127.0.0.1:${f.port}/auth/callback`);
 relay.search = new URLSearchParams({ code, state }).toString();
 await fetch(relay, { redirect: 'manual', signal: AbortSignal.timeout(20000) }).catch((e) => { throw fail(502, 'ส่งต่อให้ Codex ไม่ได้: ' + e.message); });
 for (let i = 0; i < 60 && !f.done; i++) await new Promise((r) => setTimeout(r, 500));
 await refresh(); if (flow === f) flow = null;
 if (!login.ok) throw fail(502, f.error || 'Codex ยังไม่ได้รับการล็อกอิน ลองใหม่อีกครั้ง');
 return view();
}

export function cancel(user) { must(user); stop(); return { ok: true }; }
export async function logout(user) {
 must(user); stop();
 await run(['logout']);
 try { fs.rmSync(prefFile(), { force: true }); } catch {}
 await refresh();
 return view();
}

/* ---------- writing with ChatGPT ---------- */
// codex exec is an agent. Scripts are written from untrusted text (news feeds, topics), so every tool is switched off:
// no shell, no browser, no apps/MCP, no web search, read-only sandbox, an empty working directory, no user config.
const LOCKDOWN = ['--skip-git-repo-check', '--sandbox', 'read-only', '--ephemeral', '--json', '--ignore-user-config', '--ignore-rules',
 '--disable', 'shell_tool', '--disable', 'unified_exec', '--disable', 'apps', '--disable', 'browser_use', '--disable', 'browser_use_external',
 '--disable', 'computer_use', '--disable', 'in_app_browser', '-c', 'web_search="disabled"'];
export const execArgs = (model) => ['exec', ...LOCKDOWN, ...(model ? ['-m', model] : []), ...(process.env.CODEX_REASONING ? ['-c', `model_reasoning_effort="${process.env.CODEX_REASONING.replace(/[^a-z]/g, '')}"`] : []), '-'];

/** Parse `codex exec --json` output. Refuses any run in which a tool was executed. */
export function parseExec(stdout) {
 let text = '', usage = null, error = null;
 for (const line of String(stdout).split('\n')) {
  if (!line.startsWith('{')) continue;
  let e; try { e = JSON.parse(line); } catch { continue; }
  const item = e.item;
  if (item && item.type && !['agent_message', 'reasoning', 'todo_list', 'error'].includes(item.type)) throw fail(502, `ChatGPT พยายามใช้เครื่องมือ (${String(item.type).slice(0, 40)}) จึงไม่ใช้ผลนี้`);
  if (e.type === 'item.completed' && item?.type === 'agent_message') text = String(item.text || '');
  if (e.type === 'turn.completed') usage = e.usage || null;
  if (e.type === 'error' || e.type === 'turn.failed') error = e.message || e.error?.message || 'ChatGPT failed';
 }
 if (error) throw fail(502, String(error).slice(0, 300));
 if (!text) throw fail(502, 'ChatGPT ไม่ได้ส่งข้อความกลับมา');
 return { text, usage };
}

export async function ask(prompt) {
 if (!available()) throw fail(501, 'ไม่พบ Codex CLI บนเซิร์ฟเวอร์');
 const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'kang-codex-'));
 try {
  const r = await run(execArgs(process.env.CODEX_MODEL || ''), { input: String(prompt), ms: 300000, cwd: dir });
  if (r.code !== 0) {
   const msg = (r.err || r.out).slice(-300);
   if (/log ?in|auth|401|403|unauthori/i.test(msg)) { login.ok = false; login.at = Date.now(); }
   throw fail(502, `ChatGPT (Codex) exit ${r.code}: ${msg}`);
  }
  const { text, usage } = parseExec(r.out);
  login.ok = true;
  return { text, model: process.env.CODEX_MODEL || 'codex-default', usage: usage ? { input_tokens: Math.max(0, (usage.input_tokens || 0) - (usage.cached_input_tokens || 0)), output_tokens: (usage.output_tokens || 0) + (usage.reasoning_output_tokens || 0), cache_read_input_tokens: usage.cached_input_tokens || 0 } : undefined };
 } finally { fs.rmSync(dir, { recursive: true, force: true }); }
}
