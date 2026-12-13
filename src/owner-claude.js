// Sign the server's Claude Code in to its owner's own Claude account, from the web page.
// The unmodified Claude Code binary runs `claude auth login`; it prints Anthropic's sign-in URL and waits for the code.
// We only pass the URL to the owner's browser and their pasted code to the binary's stdin. Claude Code stores its own
// login in $HOME; this app never stores the code or any token. Only the member CLAUDE_OWNER_EMAIL can use this.
import { spawn } from "node:child_process";
import { config } from "./config.js";

const fail = (status, msg) => Object.assign(new Error(msg), { status });
const ANSI = /\x1b\[[0-9;?]*[A-Za-z]|\x1b\][^\x07]*\x07|\r/g;
let flow = null; // one sign-in at a time: { proc, out, url, user, timer }

export const isOwner = (user) => !!(config.claudeOwnerEmail && user?.email && user.email === config.claudeOwnerEmail && config.claudeCli);
const must = (user) => { if (!isOwner(user)) throw fail(403, "ใช้ได้เฉพาะเจ้าของบัญชี Claude ของเซิร์ฟเวอร์นี้"); };

function stop() { if (flow) { clearTimeout(flow.timer); try { flow.proc.kill("SIGTERM"); } catch {} flow = null; } }

function run(args, ms = 20000) {
  return new Promise((resolve) => {
    const p = spawn(config.claudeCli, args, { env: process.env, stdio: ["ignore", "pipe", "pipe"] });
    let out = ""; p.stdout.on("data", (d) => (out += d)); p.stderr.on("data", (d) => (out += d));
    const t = setTimeout(() => p.kill("SIGTERM"), ms);
    p.on("close", (code) => { clearTimeout(t); resolve({ code, out: out.replace(ANSI, "") }); });
    p.on("error", (e) => { clearTimeout(t); resolve({ code: -1, out: e.message }); });
  });
}

export async function status(user) {
  must(user);
  const r = await run(["auth", "status", "--json"]);
  let j = null; try { j = JSON.parse(r.out.slice(r.out.indexOf("{"), r.out.lastIndexOf("}") + 1)); } catch {}
  const loggedIn = !!(j && (j.loggedIn ?? j.logged_in ?? j.authenticated));
  return { logged_in: loggedIn, account: j?.email || j?.account?.email || null, method: j?.authMethod || j?.method || null, pending: !!flow };
}

/** Start `claude auth login` and return Anthropic's sign-in URL. */
export function start(user) {
  must(user); stop();
  return new Promise((resolve, reject) => {
    // `script` gives the CLI a terminal so it keeps waiting for the pasted code
    const proc = spawn("script", ["-q", "-f", "-c", `${config.claudeCli} auth login --claudeai`, "/dev/null"], { env: process.env, stdio: ["pipe", "pipe", "pipe"] });
    const f = { proc, out: "", url: null, user: user.id, timer: setTimeout(stop, 10 * 60e3) };
    flow = f;
    const onData = (d) => {
      f.out += d.toString().replace(ANSI, "");
      const m = !f.url && f.out.match(/https:\/\/\S+oauth\/authorize\?\S+/);
      if (m) { f.url = m[0]; resolve({ login_url: f.url, expires_in: 600 }); }
    };
    proc.stdout.on("data", onData); proc.stderr.on("data", onData);
    proc.on("close", () => { if (flow === f) { clearTimeout(f.timer); f.done = true; } if (!f.url) reject(fail(502, `Claude Code ไม่แสดงลิงก์ล็อกอิน: ${f.out.slice(-300)}`)); });
    proc.on("error", (e) => reject(fail(502, e.message)));
    setTimeout(() => { if (!f.url) { stop(); reject(fail(504, "Claude Code ไม่ตอบ ลองใหม่อีกครั้ง")); } }, 30000);
  });
}

/** Hand the pasted code to Claude Code and wait for it to finish signing in. */
export async function submit(user, code) {
  must(user);
  code = String(code || "").trim();
  if (!flow || flow.user !== user.id) throw fail(400, "ไม่มีการล็อกอินที่รออยู่ กด 'เชื่อมต่อ Claude Account' ใหม่");
  if (!code || code.length > 500 || /\s/.test(code)) throw fail(400, "code ไม่ถูกต้อง คัดลอกมาทั้งหมดจากหน้าเว็บของ Claude");
  const f = flow, before = f.out.length;
  f.proc.stdin.write(code + "\r");
  const ok = await new Promise((resolve) => {
    const t = setTimeout(() => resolve(false), 45000);
    const check = setInterval(() => {
      const tail = f.out.slice(before);
      if (f.done || /success|logged in|signed in/i.test(tail)) { clearInterval(check); clearTimeout(t); resolve(true); }
      else if (/invalid|error|failed|expired/i.test(tail)) { clearInterval(check); clearTimeout(t); resolve(false); }
    }, 500);
  });
  const msg = f.out.slice(before).replace(/\s+/g, " ").trim().slice(-200);
  stop();
  const st = await status(user);
  if (!st.logged_in) throw fail(400, `ล็อกอินไม่สำเร็จ${msg ? `: ${msg}` : ""} ลองกด 'เชื่อมต่อ Claude Account' ใหม่`);
  return { ...st, ok: ok || st.logged_in };
}

export async function logout(user) { must(user); stop(); await run(["auth", "logout"]); return status(user); }
export const cancel = (user) => { must(user); stop(); return { ok: true }; };
