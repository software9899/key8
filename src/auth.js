// Member accounts: email + password, Google sign-in, and cookie sessions.
// API keys (studio key field, MCP, REST) keep working alongside sessions.
import crypto from "node:crypto";
import { promisify } from "node:util";
import { config } from "./config.js";
import * as db from "./store.js";
import * as acct from "./accounts.js";

const scrypt = promisify(crypto.scrypt);
const COOKIE = "kang_session";
const SESSION_DAYS = 30;
const sha = (s) => crypto.createHash("sha256").update(String(s)).digest("hex");

/* ---------- passwords ---------- */
export async function hashPassword(pw) {
  const salt = crypto.randomBytes(16);
  const key = await scrypt(String(pw), salt, 64);
  return `scrypt$${salt.toString("base64")}$${key.toString("base64")}`;
}
export async function checkPassword(pw, stored) {
  const [alg, salt, key] = String(stored || "").split("$");
  if (alg !== "scrypt" || !salt || !key) return false;
  const want = Buffer.from(key, "base64");
  const got = await scrypt(String(pw), Buffer.from(salt, "base64"), want.length);
  return crypto.timingSafeEqual(got, want);
}

/* ---------- users ---------- */
export const normEmail = (e) => String(e || "").trim().toLowerCase();
const EMAIL_RE = /^[^\s@]{1,64}@[^\s@]{1,190}\.[^\s@]{2,}$/;
export const userByEmail = (email) => db.list("users", (u) => u.email === normEmail(email))[0] || null;

export async function signup({ email, password, name }) {
  email = normEmail(email);
  if (!EMAIL_RE.test(email)) throw Object.assign(new Error("อีเมลไม่ถูกต้อง"), { status: 400 });
  if (String(password || "").length < 8) throw Object.assign(new Error("รหัสผ่านต้องยาวอย่างน้อย 8 ตัว"), { status: 400 });
  if (userByEmail(email)) throw Object.assign(new Error("อีเมลนี้สมัครไว้แล้ว ลองเข้าสู่ระบบ"), { status: 409 });
  const { user } = acct.createUser(String(name || "").trim() || email.split("@")[0], 0, { email });
  user.email = email; user.passHash = await hashPassword(password); user.via = "email";
  return db.put("users", user);
}

export async function login({ email, password }) {
  const u = userByEmail(email);
  // same work and same message whether or not the email exists
  const ok = await checkPassword(password, u?.passHash || "scrypt$AAAAAAAAAAAAAAAAAAAAAA==$" + "A".repeat(86) + "==");
  if (!u || !u.passHash || !ok) throw Object.assign(new Error("อีเมลหรือรหัสผ่านไม่ถูกต้อง"), { status: 401 });
  return u;
}

export function googleUser({ sub, email, name, email_verified }) {
  let u = db.list("users", (x) => x.googleSub === sub)[0];
  if (!u && email && email_verified) {
    u = userByEmail(email);
    if (u) { u.googleSub = sub; db.put("users", u); } // link to the existing email account
  }
  if (!u) {
    ({ user: u } = acct.createUser(String(name || "").trim() || normEmail(email).split("@")[0] || "สมาชิก", 0, { email: normEmail(email) }));
    Object.assign(u, { email: normEmail(email) || undefined, googleSub: sub, via: "google" });
    db.put("users", u);
  }
  return u;
}

/* ---------- sessions (stored hashed; the cookie holds the only copy of the token) ---------- */
export function createSession(res, u, req) {
  const tok = crypto.randomBytes(32).toString("base64url");
  db.put("sessions", { id: sha(tok), user: u.id, created: Date.now(), expires: Date.now() + SESSION_DAYS * 864e5, ua: String(req.get("user-agent") || "").slice(0, 200) });
  setCookie(res, COOKIE, tok, SESSION_DAYS * 86400);
}
export function sessionUser(req) {
  const tok = cookies(req)[COOKIE];
  if (!tok) return null;
  const s = db.get("sessions", sha(tok));
  if (!s || s.expires < Date.now()) return null;
  return db.get("users", s.user);
}
export function destroySession(req, res) {
  const tok = cookies(req)[COOKIE];
  if (tok) db.del("sessions", sha(tok));
  setCookie(res, COOKIE, "", 0);
}
export function cleanupSessions() { db.list("sessions", (s) => s.expires < Date.now()).forEach((s) => db.del("sessions", s.id)); }

export function cookies(req) {
  const out = {};
  for (const part of String(req.get("cookie") || "").split(";")) { const i = part.indexOf("="); if (i > 0) out[part.slice(0, i).trim()] = decodeURIComponent(part.slice(i + 1).trim()); }
  return out;
}
export function setCookie(res, name, value, maxAge) {
  const secure = config.publicUrl.startsWith("https://") ? "; Secure" : "";
  res.append("Set-Cookie", `${name}=${encodeURIComponent(value)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAge}${secure}`);
}

/* ---------- login throttling: 10 tries per 15 min per IP + email ---------- */
const tries = new Map();
export function throttle(req, email) {
  const k = `${req.ip}|${normEmail(email)}`, now = Date.now();
  const t = (tries.get(k) || []).filter((x) => now - x < 15 * 60e3);
  if (t.length >= 10) throw Object.assign(new Error("ลองหลายครั้งเกินไป รอ 15 นาทีแล้วลองใหม่"), { status: 429 });
  t.push(now); tries.set(k, t);
}

/* ---------- Google sign-in (OAuth 2.0 authorization code) ---------- */
export const googleEnabled = () => !!(config.googleClientId && config.googleClientSecret);
const redirectUri = () => `${config.publicUrl}/auth/google/callback`;
export function googleStart(res) {
  const state = crypto.randomBytes(16).toString("base64url");
  setCookie(res, "kang_oauth_state", state, 600);
  const q = new URLSearchParams({ client_id: config.googleClientId, redirect_uri: redirectUri(), response_type: "code", scope: "openid email profile", state, prompt: "select_account" });
  return `https://accounts.google.com/o/oauth2/v2/auth?${q}`;
}
export async function googleFinish(req, res) {
  const state = cookies(req).kang_oauth_state;
  setCookie(res, "kang_oauth_state", "", 0);
  if (!state || state !== req.query.state) throw Object.assign(new Error("การเข้าสู่ระบบหมดเวลา ลองใหม่อีกครั้ง"), { status: 400 });
  if (!req.query.code) throw Object.assign(new Error("ยกเลิกการเข้าสู่ระบบด้วย Google"), { status: 400 });
  const tr = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST", headers: { "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ code: String(req.query.code), client_id: config.googleClientId, client_secret: config.googleClientSecret, redirect_uri: redirectUri(), grant_type: "authorization_code" }),
  });
  if (!tr.ok) throw Object.assign(new Error("Google ไม่ยืนยันการเข้าสู่ระบบ"), { status: 502 });
  const { access_token } = await tr.json();
  const ur = await fetch("https://openidconnect.googleapis.com/v1/userinfo", { headers: { authorization: `Bearer ${access_token}` } });
  if (!ur.ok) throw Object.assign(new Error("อ่านข้อมูลบัญชี Google ไม่ได้"), { status: 502 });
  return googleUser(await ur.json());
}
