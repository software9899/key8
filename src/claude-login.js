// Who pays for the server's AI (script writing + drawing): each member uses their own Claude, never a shared account.
//   1. own_key     the member's own Anthropic API key, pasted in the studio ("AI ไม่พร้อม - กดเพื่อ Login").
//                  Stored encrypted (AES-256-GCM) in DATA_DIR/ai_creds/<user>.json, used only for that member's requests.
//   2. server_key  ANTHROPIC_API_KEY in the server's .env, if the operator chooses to pay for everyone.
//   3. machine     admin only, on a machine with the claude CLI (your own Mac): the CLI's login, or a Claude account
//                  linked with the OAuth flow below (token in DATA_DIR/claude-oauth.json, passed as CLAUDE_CODE_OAUTH_TOKEN).
//                  A personal Claude plan is for its owner, so this route is never offered to other members.
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { config } from "./config.js";
import * as db from "./store.js";

const env = (k, d) => process.env[k] || d;
const fail = (status, msg) => Object.assign(new Error(msg), { status });
const b64u = (buf) => Buffer.from(buf).toString("base64url");

/* ---------- encryption for stored member keys ---------- */
let secretCache = null;
function secret() {
  if (secretCache) return secretCache;
  if (process.env.KANG_SECRET) return (secretCache = crypto.createHash("sha256").update(process.env.KANG_SECRET).digest());
  const f = path.join(config.dataDir, "secret.key");
  if (!fs.existsSync(f)) fs.writeFileSync(f, crypto.randomBytes(32).toString("hex"), { mode: 0o600, flag: "wx" });
  return (secretCache = Buffer.from(fs.readFileSync(f, "utf8").trim(), "hex"));
}
function seal(text) {
  const iv = crypto.randomBytes(12), c = crypto.createCipheriv("aes-256-gcm", secret(), iv);
  const enc = Buffer.concat([c.update(String(text), "utf8"), c.final()]);
  return [iv, c.getAuthTag(), enc].map((b) => b.toString("base64")).join(".");
}
function open(box) {
  try {
    const [iv, tag, enc] = String(box).split(".").map((s) => Buffer.from(s, "base64"));
    const d = crypto.createDecipheriv("aes-256-gcm", secret(), iv); d.setAuthTag(tag);
    return Buffer.concat([d.update(enc), d.final()]).toString("utf8");
  } catch { return ""; }
}

/* ---------- member's own API key ---------- */
const KEY_RE = /^sk-ant-[A-Za-z0-9_-]{20,200}$/;
const credsOf = (user) => (user?.id ? db.get("ai_creds", user.id) : null);
export const userKey = (user) => { const c = credsOf(user); return c?.key ? open(c.key) : ""; };
export function checkKeyShape(key) {
  key = String(key || "").trim();
  if (!KEY_RE.test(key)) throw fail(400, "รูปแบบ key ไม่ถูกต้อง (ต้องขึ้นต้นด้วย sk-ant-) สร้างได้ที่ console.anthropic.com → API keys");
  if (/^sk-ant-oat/.test(key)) throw fail(400, "นี่เป็น token ของแพ็กเกจ Claude ส่วนตัว ใช้กับเว็บนี้ไม่ได้ ใช้ API key จาก console.anthropic.com แทน");
  return key;
}
export function saveUserKey(user, key) {
  db.put("ai_creds", { id: user.id, key: seal(key), hint: `${key.slice(0, 10)}…${key.slice(-4)}`, saved: Date.now() });
  noteResult(`u:${user.id}`, true);
}
export function deleteUserKey(user) { db.del("ai_creds", user.id); results.delete(`u:${user.id}`); }

/* ---------- which credential a member's request uses ---------- */
export const machineAvailable = () => !!(config.helperUrl || config.claudeCli);
/** { kind, key?, slot, label } or null when this member has no way to reach Claude. */
export function route(user) {
  const own = userKey(user);
  if (own) return { kind: "own_key", key: own, slot: `u:${user.id}`, label: `API key ของคุณ (${credsOf(user)?.hint || ""})` };
  if (config.anthropicKey) return { kind: "server_key", key: config.anthropicKey, slot: "server", label: "API key ของเซิร์ฟเวอร์" };
  // local mock sign-in (see config.mockClaudeLogin): the "connected" member uses this Mac's Claude
  if (config.mockClaudeLogin && user?.mockClaude?.connected && machineAvailable()) return { kind: "machine", slot: "machine", label: "Claude (MOCKUP บนเครื่องนี้)" };
  // the server's Claude Code is signed in to its owner's own Claude account: only that member may use it
  if (config.claudeOwnerEmail && user?.email && user.email === config.claudeOwnerEmail && machineAvailable()) return { kind: "machine", slot: "machine", label: "Claude ของคุณ (Claude Code บนเซิร์ฟเวอร์)" };
  if (user?.admin && machineAvailable()) {
    const linked = !!loadToken()?.access_token;
    return { kind: "machine", slot: "machine", label: linked ? `บัญชี Claude ที่ login ไว้${loadToken()?.account ? ` (${loadToken().account})` : ""}` : "claude CLI ในเครื่อง", oauth: linked };
  }
  return null;
}

/* ---------- last outcome per credential (drives the status button) ---------- */
const results = new Map();
const AUTH_ERR = /\b401\b|\b403\b|authenticat|unauthori[sz]ed|oauth|token.*(expired|invalid|revoked)|invalid.*api.?key|x-api-key|please run \/login|not logged in|login required|credit balance|billing|permission/i;
export const isAuthError = (msg) => AUTH_ERR.test(String(msg || ""));
export function noteResult(slot, ok, message = "") { results.set(slot, { ok, message: String(message).slice(0, 240), at: Date.now() }); }
export const lastResult = (slot) => results.get(slot) || { ok: null, message: "", at: 0 };

/* ---------- machine login: Claude account via OAuth (admin, own Mac) ---------- */
const CLIENT_ID = env("CLAUDE_OAUTH_CLIENT_ID", "9d1c250a-e61b-44d9-88ed-5944d1962f5e");
const AUTH_URL = env("CLAUDE_OAUTH_AUTHORIZE_URL", "https://claude.ai/oauth/authorize");
const TOKEN_URL = env("CLAUDE_OAUTH_TOKEN_URL", "https://console.anthropic.com/v1/oauth/token");
const REDIRECT_URI = env("CLAUDE_OAUTH_REDIRECT_URI", "https://console.anthropic.com/oauth/code/callback");
const SCOPE = env("CLAUDE_OAUTH_SCOPE", "user:inference");
const FLOW_TTL = 10 * 60e3;
const tokenFile = () => path.join(config.dataDir, "claude-oauth.json");
function loadToken() { try { return JSON.parse(fs.readFileSync(tokenFile(), "utf8")); } catch { return null; } }
function saveToken(t) { const tmp = tokenFile() + ".tmp"; fs.writeFileSync(tmp, JSON.stringify(t), { mode: 0o600 }); fs.renameSync(tmp, tokenFile()); }
function fromTokenResponse(d, prev = {}) {
  if (!d?.access_token) throw fail(502, "ไม่ได้รับ access token จาก Claude");
  return { access_token: d.access_token, refresh_token: d.refresh_token || prev.refresh_token || null,
    expires_at: d.expires_in ? Date.now() + Number(d.expires_in) * 1000 : prev.expires_at || null,
    account: d.account?.email_address || d.account?.email || prev.account || null, saved_at: Date.now() };
}
async function postToken(body) {
  const res = await fetch(TOKEN_URL, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ client_id: CLIENT_ID, ...body }), signal: AbortSignal.timeout(30000) })
    .catch((e) => { throw fail(502, `ติดต่อเซิร์ฟเวอร์ Claude ไม่ได้: ${e.cause?.code || e.message}`); });
  const text = await res.text();
  if (!res.ok) throw fail(400, `Claude ปฏิเสธ (${res.status}): ${text.slice(0, 200)}`);
  try { return JSON.parse(text); } catch { throw fail(502, "คำตอบจาก Claude อ่านไม่ได้"); }
}
let refreshing = null;
/** OAuth access token for the machine route (refreshed near expiry), or "" to use the CLI's own login. */
export async function machineToken() {
  const t = loadToken();
  if (!t?.access_token) return "";
  if (t.expires_at && t.expires_at - Date.now() < 5 * 60e3 && t.refresh_token) {
    refreshing ||= postToken({ grant_type: "refresh_token", refresh_token: t.refresh_token })
      .then((d) => { const n = fromTokenResponse(d, t); saveToken(n); return n.access_token; })
      .catch((e) => { noteResult("machine", false, `ต่ออายุ token ไม่ได้: ${e.message}`); return t.access_token; })
      .finally(() => { refreshing = null; });
    return refreshing;
  }
  return t.access_token;
}
const flows = new Map();
export function startMachineLogin(user) {
  const now = Date.now();
  for (const [k, f] of flows) if (now - f.created > FLOW_TTL) flows.delete(k);
  const verifier = b64u(crypto.randomBytes(32)), state = b64u(crypto.randomBytes(32));
  const challenge = b64u(crypto.createHash("sha256").update(verifier).digest());
  const flowId = crypto.randomBytes(16).toString("hex");
  flows.set(flowId, { verifier, state, user: user.id, created: now });
  const q = new URLSearchParams({ code: "true", client_id: CLIENT_ID, response_type: "code", redirect_uri: REDIRECT_URI, scope: SCOPE, code_challenge: challenge, code_challenge_method: "S256", state });
  return { flow_id: flowId, oauth_url: `${AUTH_URL}?${q}`, message: "เปิดลิงก์แล้ว login บัญชี Claude จากนั้น copy code ที่ได้กลับมาวาง" };
}
export async function finishMachineLogin(user, { flow_id, code } = {}) {
  const f = flows.get(String(flow_id || ""));
  if (!f || Date.now() - f.created > FLOW_TTL || f.user !== user.id) throw fail(400, "ลิงก์ login หมดอายุ กดเริ่มใหม่อีกครั้ง");
  let raw = String(code || "").trim(), st = f.state;
  if (!raw) throw fail(400, "กรุณาวาง code");
  if (raw.includes("#")) [raw, st] = raw.split("#", 2);
  if (st !== f.state) throw fail(400, "code ไม่ตรงกับลิงก์นี้ กดเริ่มใหม่แล้วลองอีกครั้ง");
  const t = fromTokenResponse(await postToken({ grant_type: "authorization_code", code: raw, state: f.state, redirect_uri: REDIRECT_URI, code_verifier: f.verifier }));
  flows.delete(flow_id); saveToken(t); results.delete("machine");
  return { ok: true, message: "Login สำเร็จ เชื่อมบัญชี Claude แล้ว" };
}
export function machineLogout() { fs.rmSync(tokenFile(), { force: true }); results.delete("machine"); return { ok: true, message: "ออกจากบัญชี Claude แล้ว" }; }
