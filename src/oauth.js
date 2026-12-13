// OAuth 2.1 authorization server for the MCP connector (Claude.ai / ChatGPT custom connectors and other MCP clients).
// Members sign in with their key8 account and allow the client; the client then calls /mcp with a Bearer token.
// Spec pieces: RFC 9728 protected-resource metadata, RFC 8414 server metadata, RFC 7591 dynamic registration,
// authorization code + PKCE (S256), refresh-token rotation.
import crypto from "node:crypto";
import { config } from "./config.js";
import * as db from "./store.js";

const sha = (s) => crypto.createHash("sha256").update(String(s)).digest("hex");
const rand = (n = 32) => crypto.randomBytes(n).toString("base64url");
const ACCESS_TTL = 3600e3, REFRESH_TTL = 60 * 864e5, CODE_TTL = 10 * 60e3, CONSENT_TTL = 15 * 60e3;
const err = (status, error, description) => Object.assign(new Error(description || error), { status, oauth: error });

export const issuer = () => config.publicUrl;
export const resourceUrl = () => `${config.publicUrl}/mcp`;
export const resourceMetadataUrl = () => `${config.publicUrl}/.well-known/oauth-protected-resource`;

export function protectedResourceMetadata() {
  return { resource: resourceUrl(), authorization_servers: [issuer()], scopes_supported: ["mcp"], bearer_methods_supported: ["header"], resource_name: "ก้างวิดีโอ" };
}
export function serverMetadata() {
  const b = issuer();
  return {
    issuer: b, authorization_endpoint: `${b}/oauth/authorize`, token_endpoint: `${b}/oauth/token`, registration_endpoint: `${b}/oauth/register`,
    revocation_endpoint: `${b}/oauth/revoke`, response_types_supported: ["code"], grant_types_supported: ["authorization_code", "refresh_token"],
    code_challenge_methods_supported: ["S256"], token_endpoint_auth_methods_supported: ["none", "client_secret_post", "client_secret_basic"], scopes_supported: ["mcp"],
  };
}

/* ---------- dynamic client registration ---------- */
const okRedirect = (u) => { try { const x = new URL(u); return x.protocol === "https:" || (x.protocol === "http:" && ["localhost", "127.0.0.1", "[::1]"].includes(x.hostname)); } catch { return false; } };
const regs = new Map();
export function register(body, ip) {
  const now = Date.now(), t = (regs.get(ip) || []).filter((x) => now - x < 3600e3);
  if (t.length >= 30) throw err(429, "too_many_requests", "too many registrations from this address");
  t.push(now); regs.set(ip, t);
  const uris = Array.isArray(body?.redirect_uris) ? body.redirect_uris.map(String) : [];
  if (!uris.length || uris.length > 10 || !uris.every(okRedirect)) throw err(400, "invalid_redirect_uri", "redirect_uris must be https (or http on localhost)");
  const method = ["none", "client_secret_post", "client_secret_basic"].includes(body?.token_endpoint_auth_method) ? body.token_endpoint_auth_method : "none";
  const id = `c_${rand(18)}`, secret = method === "none" ? null : rand(32);
  const c = db.put("oauth_clients", { id, name: String(body?.client_name || "MCP client").slice(0, 80), uri: String(body?.client_uri || "").slice(0, 200), redirect_uris: uris, method, secretHash: secret ? sha(secret) : null, created: now });
  return { client_id: c.id, ...(secret ? { client_secret: secret, client_secret_expires_at: 0 } : {}), client_id_issued_at: Math.floor(now / 1000), client_name: c.name, redirect_uris: uris,
    token_endpoint_auth_method: method, grant_types: ["authorization_code", "refresh_token"], response_types: ["code"], scope: "mcp" };
}
const clientOf = (id) => (/^c_[A-Za-z0-9_-]{10,40}$/.test(String(id || "")) ? db.get("oauth_clients", id) : null);

/* ---------- authorize: validate, remember the request, ask the member ---------- */
export function startAuthorize(q, user) {
  const c = clientOf(q.client_id);
  if (!c) throw err(400, "invalid_client", "unknown client_id");
  if (!c.redirect_uris.includes(String(q.redirect_uri || ""))) throw err(400, "invalid_request", "redirect_uri is not registered for this client");
  // from here on, errors go back to the client
  const back = (e) => Object.assign(err(400, e), { redirect: q.redirect_uri, state: q.state });
  if (q.response_type !== "code") throw back("unsupported_response_type");
  if (!q.code_challenge || q.code_challenge_method !== "S256") throw back("invalid_request");
  const consent = db.put("oauth_consents", { id: sha(rand()), user: user.id, client: c.id, redirect_uri: q.redirect_uri, state: q.state ? String(q.state).slice(0, 500) : null,
    challenge: String(q.code_challenge).slice(0, 128), scope: "mcp", resource: q.resource ? String(q.resource) : null, expires: Date.now() + CONSENT_TTL });
  return { consent, client: c };
}

export function finishAuthorize(consentId, user, allow) {
  const k = /^[a-f0-9]{64}$/.test(String(consentId || "")) ? db.get("oauth_consents", consentId) : null;
  if (!k || k.user !== user.id || k.expires < Date.now()) throw err(400, "invalid_request", "คำขออนุญาตหมดเวลาแล้ว กลับไปเชื่อมต่อจาก Claude หรือ ChatGPT ใหม่อีกครั้ง");
  db.del("oauth_consents", k.id);
  const u = new URL(k.redirect_uri);
  if (k.state) u.searchParams.set("state", k.state);
  if (!allow) { u.searchParams.set("error", "access_denied"); return u.toString(); }
  const code = rand();
  db.put("oauth_codes", { id: sha(code), user: user.id, client: k.client, redirect_uri: k.redirect_uri, challenge: k.challenge, scope: k.scope, expires: Date.now() + CODE_TTL });
  u.searchParams.set("code", code);
  u.searchParams.set("iss", issuer());
  return u.toString();
}

/* ---------- token endpoint ---------- */
function authClient(req, body) {
  let id = body.client_id, secret = body.client_secret;
  const h = req.get("authorization");
  if (h && /^Basic /i.test(h)) { const [a, b] = Buffer.from(h.slice(6), "base64").toString().split(":"); id = decodeURIComponent(a || ""); secret = decodeURIComponent(b || ""); }
  const c = clientOf(id);
  if (!c) throw err(401, "invalid_client");
  if (c.method !== "none") { const got = Buffer.from(sha(secret || "")), want = Buffer.from(c.secretHash || ""); if (got.length !== want.length || !crypto.timingSafeEqual(got, want)) throw err(401, "invalid_client"); }
  return c;
}
function issue(user, client, scope) {
  const access = `ka_${rand()}`, refresh = `kr_${rand()}`, now = Date.now();
  db.put("oauth_tokens", { id: sha(access), kind: "access", user, client, scope, expires: now + ACCESS_TTL, created: now });
  db.put("oauth_tokens", { id: sha(refresh), kind: "refresh", user, client, scope, expires: now + REFRESH_TTL, created: now });
  return { access_token: access, token_type: "Bearer", expires_in: ACCESS_TTL / 1000, refresh_token: refresh, scope };
}
export function token(req) {
  const body = req.body || {};
  const c = authClient(req, body);
  if (body.grant_type === "authorization_code") {
    const rec = body.code ? db.get("oauth_codes", sha(body.code)) : null;
    if (rec) db.del("oauth_codes", rec.id); // single use
    if (!rec || rec.client !== c.id || rec.expires < Date.now()) throw err(400, "invalid_grant", "code is invalid or expired");
    if (String(body.redirect_uri || "") !== rec.redirect_uri) throw err(400, "invalid_grant", "redirect_uri mismatch");
    const want = crypto.createHash("sha256").update(String(body.code_verifier || "")).digest("base64url");
    if (!body.code_verifier || want !== rec.challenge) throw err(400, "invalid_grant", "PKCE verification failed");
    return issue(rec.user, c.id, rec.scope);
  }
  if (body.grant_type === "refresh_token") {
    const rec = body.refresh_token ? db.get("oauth_tokens", sha(body.refresh_token)) : null;
    if (!rec || rec.kind !== "refresh" || rec.client !== c.id || rec.expires < Date.now()) throw err(400, "invalid_grant", "refresh token is invalid or expired");
    db.del("oauth_tokens", rec.id); // rotate
    return issue(rec.user, c.id, rec.scope);
  }
  throw err(400, "unsupported_grant_type");
}
export function revoke(req) {
  const t = String(req.body?.token || "");
  if (t) { const rec = db.get("oauth_tokens", sha(t)); if (rec) db.del("oauth_tokens", rec.id); }
}

/** Bearer access token -> user id (or null). */
export function userIdForToken(tok) {
  if (!/^ka_[A-Za-z0-9_-]{20,}$/.test(String(tok || ""))) return null;
  const rec = db.get("oauth_tokens", sha(tok));
  return rec && rec.kind === "access" && rec.expires > Date.now() ? rec.user : null;
}

/* ---------- member side: connected apps ---------- */
/** Which AI app a registered client is, from where it sends members back (its redirect host), not from its self-chosen name. */
export function clientApp(c) {
  const hosts = (c?.redirect_uris || []).map((u) => { try { return new URL(u).hostname; } catch { return ""; } });
  const is = (...ds) => hosts.some((h) => ds.some((d) => h === d || h.endsWith(`.${d}`)));
  return is("chatgpt.com", "openai.com") ? "chatgpt" : is("claude.ai", "claude.com", "anthropic.com") ? "claude" : "other";
}
export function connections(user) {
  const by = new Map();
  for (const t of db.list("oauth_tokens", (x) => x.user === user.id && x.expires > Date.now())) {
    const c = db.get("oauth_clients", t.client); if (!c) continue;
    const e = by.get(c.id) || { client_id: c.id, name: c.name, app: clientApp(c), since: t.created, last: t.created };
    e.since = Math.min(e.since, t.created); e.last = Math.max(e.last, t.created); by.set(c.id, e);
  }
  return [...by.values()].sort((a, b) => b.last - a.last);
}
export function disconnect(user, clientId) {
  let n = 0;
  for (const t of db.list("oauth_tokens", (x) => x.user === user.id && x.client === clientId)) { db.del("oauth_tokens", t.id); n++; }
  return { disconnected: clientId, tokens: n };
}
export function cleanup() {
  const now = Date.now();
  for (const kind of ["oauth_tokens", "oauth_codes", "oauth_consents"]) db.list(kind, (x) => x.expires < now).forEach((x) => db.del(kind, x.id));
}
