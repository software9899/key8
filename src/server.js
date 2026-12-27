import {mount as mountAssistant} from './assistant.js';
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import express from "express";
import { StreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/streamableHttp.js";
import { config } from "./config.js";
import * as db from "./store.js";
import * as acct from "./accounts.js";
import { workerAuth } from "./automation/engine.js";
import * as svc from "./service.js";
import { buildMcp } from "./mcp.js";
import { closeBrowser } from "./render/render.js";
import { helper } from "./helper.js";
import { sourceBuild, appVersion } from "./version.js";
import { seedLibrary, canAskClaude, probeClaude, suggestTopics } from "./script.js";
import * as batch from "./batch.js";
import * as claudeLogin from "./claude-login.js";
import * as members from "./auth.js";
import * as oauth from "./oauth.js";
import * as ownerClaude from "./owner-claude.js";
import * as ownerChatgpt from "./owner-chatgpt.js";
import * as social from "./social/index.js";
import * as library from "./social/library.js";
import * as genres from "./social/genres.js";
import * as channelGroups from "./social/groups.js";
import * as skills from "./skills.js";
import * as categories from "./categories.js";
import {startAnalysis,startBatch,batchStatus,stopBatch} from "./post-analysis.js";
import {report as socialReport} from "./social-report.js";
import { refreshPost } from "./automation/metrics.js";
import * as campaigns from "./social/campaigns.js";
import * as profiles from "./social/profiles.js";
import * as suggestions from "./social/suggestions.js";
import * as automation from "./automation/engine.js";
import { dailyBackup } from "./automation/store.js";
import * as automationMetrics from "./automation/metrics.js";
import * as stockOptimizer from './optimizer/index.js';
import { mount as mountAutomation } from "./automation/routes.js";
import * as news from "./news/engine.js";
import {mount as mountWorkflowTrial} from "./workflow-trial.js";
import { renderShell as baseRenderShell } from "./app-shell.js";
import {getBrand,saveBrand,brandHtml,brandText} from "./business-brand.js";
const renderShell=(...args)=>brandHtml(baseRenderShell(...args));

const BUILD = sourceBuild(), STARTED = new Date().toISOString();

acct.ensureAdmin();
acct.backfillStats();
seedLibrary();
batch.resume(); // pause auto-create batches that were running when the server stopped
social.setPublicationGuard(owner=>!automation.globalState({id:owner}).stopped);
const backgroundJobsEnabled=process.env.BACKGROUND_JOBS_ENABLED!=='false';
const localManualPosts=process.env.LOCAL_MANUAL_POSTS==='true'&&!backgroundJobsEnabled;
if(backgroundJobsEnabled||localManualPosts)social.start({localManualOnly:localManualPosts});
if(backgroundJobsEnabled)automation.recover();
setInterval(()=>stockOptimizer.tick().catch(()=>console.error('Stock optimizer scheduler failed')),60000).unref();
if(!backgroundJobsEnabled)setInterval(()=>automation.tick({stockOnly:true}).catch(()=>console.error('Stock production tick failed')),15000).unref();
ownerChatgpt.refresh().catch(()=>{});
try{dailyBackup();}catch(e){console.error('Automation backup:',e.message);}
setInterval(()=>{try{dailyBackup();}catch(e){console.error('Automation backup:',e.message);}},3600000).unref();
if(backgroundJobsEnabled)setInterval(()=>automation.tick().catch(e=>console.error('Automation:',e.message)),15000).unref();
if(backgroundJobsEnabled)setInterval(()=>news.tick().catch(e=>console.error('News:',e.message)),5*60000).unref();
if(backgroundJobsEnabled)setInterval(()=>automationMetrics.tick().catch(e=>console.error('Analytics:',e.message)),60000).unref();
if(backgroundJobsEnabled)campaigns.recover();
if(backgroundJobsEnabled)setInterval(() => campaigns.tick().catch(() => console.error('Campaign scheduler stopped')), 15000).unref();
if(backgroundJobsEnabled)setInterval(() => suggestions.autoTick().catch(() => console.error('Automatic channel matching stopped')), 15000).unref();
const app = express();
app.disable("x-powered-by");
app.set("trust proxy", "loopback, uniquelocal"); // behind nginx / Docker: real client IP for throttling
app.use(express.json({ limit: "2mb" }));
app.use(express.urlencoded({ extended: false, limit: "64kb" }));
// MCP clients (and their browser-based tools) call these cross-origin with Bearer tokens, never cookies.
const cors = (req, res, next) => {
  res.set({ "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Methods": "GET, POST, DELETE, OPTIONS",
    "Access-Control-Allow-Headers": "authorization, content-type, mcp-protocol-version, mcp-session-id, last-event-id", "Access-Control-Expose-Headers": "www-authenticate, mcp-session-id" });
  if (req.method === "OPTIONS") return res.status(204).end();
  next();
};
app.use(["/.well-known", "/oauth/token", "/oauth/register", "/oauth/revoke", "/mcp"], cors);

/* ---------- static ---------- */
const fontDir = (pkg) => path.join(config.root, "node_modules", "@fontsource", pkg, "files");
app.use("/fonts/mitr", express.static(fontDir("mitr"), { maxAge: "30d" }));
app.use("/fonts/plex", express.static(fontDir("ibm-plex-sans-thai"), { maxAge: "30d" }));
app.use("/kit", express.static(path.join(config.root, "kit")));
const pagePaths = { 'home.html':'/', 'studio.html':'/studio', 'login.html':'/login', 'my.html':'/my', 'admin.html':'/admin', 'auto.html':'/auto', 'channels.html':'/channels', 'automation.html':'/automation', 'news.html':'/news', 'workflow.html':'/workflow', 'dashboard.html':'/dashboard' };
const page = (f,active=pagePaths[f]) => (req, res) => {const user=members.sessionUser(req);res.set('Cache-Control','private, no-store');return res.type('html').send(renderShell(fs.readFileSync(path.join(config.root,'web',f),'utf8'),active,{visual:req.query.visual,clipGenres:user?genres.list(user):[],menuCounts:user?genres.counts(user):null,genrePreferences:user?genres.preferences(user):[],selectedGenre:req.query.genre}));};
for (const f of Object.keys(pagePaths)) app.get(`/${f}`, page(f));
app.get("/", page("home.html"));
app.get("/studio", page("studio.html"));
app.get("/login", page("login.html"));
app.get("/my", page("my.html"));
app.get("/admin", page("admin.html"));
app.get("/auto", page("auto.html"));
app.get("/channels", page("channels.html"));
app.get("/automation", page("automation.html"));
app.get("/news", page("news.html"));
app.get("/workflow", page("workflow.html"));
for(const type of ["stickman","illustration","kids","music","chat","english"])app.get("/create/"+type,page("create.html","/create/"+type));
app.get("/music", page("automation.html","/music"));
app.get("/skills", page("skills.html","/skills"));
app.get("/category/:id", (req,res)=>page("category.html","/category/"+req.params.id)(req,res));
app.get("/create/skill/:id", (req,res,next)=>skills.skillById(req.params.id)||req.params.id==='auto'?page("skills.html","/create/skill/"+req.params.id)(req,res):next());
app.get("/dashboard", page("dashboard.html"));
// Retired workspace links return to the working dashboard.
app.get(["/dashboard/team", "/dashboard/priorities", "/dashboard/strategy"], (_req,res)=>res.redirect(302,"/dashboard"));
app.use(["/api/business-team", "/api/business-workspace"], (_req,res)=>res.status(410).json({error:"ฟีเจอร์นี้ถูกนำออกแล้ว"}));
app.use("/", express.static(path.join(config.root, "web"), { index: false }));

/* ---------- auth ---------- */
function keyOf(req) {
  const h = req.get("authorization");
  if (h && /^Bearer\s+/i.test(h)) return h.replace(/^Bearer\s+/i, "");
  return req.get("x-api-key") || req.query.key;
}
function auth(req, res, next) {
  const key = keyOf(req);
  let u = acct.userByKey(key);
  if (!u && key) { const uid = oauth.userIdForToken(key); if (uid) u = db.get("users", uid); }
  if (!u) {
    u = members.sessionUser(req);
    // cookie sessions: state-changing calls must come from our own pages (custom header => no cross-site forms)
    if (u && req.method !== "GET" && !req.get("x-kang-client")) return res.status(403).json({ error: "missing x-kang-client header" });
  }
  if (!u) {
    if (req.path.startsWith("/mcp")) res.set("WWW-Authenticate", `Bearer resource_metadata="${oauth.resourceMetadataUrl()}"`);
    return res.status(401).json({ error: "please sign in (or send an API key)" });
  }
  try { acct.touch(u, req.path === "/mcp" ? "mcp" : req.get("x-kang-client") === "studio" ? "web" : "api"); } catch {}
  req.user = u; next();
}
const h = (fn) => async (req, res) => {
  try { const out = await fn(req, res); if (out !== undefined && !res.headersSent) res.json(out); }
  catch (e) { res.status(e.status || 500).json({ error: brandText(e.message), ...(e.extra || {}) }); }
};

/* ---------- REST API ---------- */
mountAssistant(app, auth, h);
mountAutomation(app,auth,h);
news.mount(app,auth,h);
mountWorkflowTrial(app,auth,h);
app.get("/api/business/settings",auth,h(req=>{automation.ownerOnly(req.user);return getBrand();}));
app.put("/api/business/settings",auth,h(req=>{automation.ownerOnly(req.user);return saveBrand(req.user,req.body||{});}));
skills.mount(app,auth,h,req=>members.sessionUser(req));
app.post('/api/library/finance/ensure', auth, h(req => library.ensureFinance(req.user)));
app.post('/api/library/finance', auth, h(req => library.importFinance(req.user)));
app.post('/api/library/production', auth, h(req => library.importProduction(req.user,{force:req.body?.force===true})));
app.get('/api/workspace/events', auth, (req,res)=>{
 res.set({'Content-Type':'text/event-stream','Cache-Control':'no-cache, no-transform','Connection':'keep-alive','X-Accel-Buffering':'no'});res.flushHeaders();res.write(': connected\n\n');
 const watched=new Set(['skill_jobs','clip_genres','social_channels','social_groups','social_posts','jobs','projects','automation_runs']);const pending=new Set();let timer;
 const unsubscribe=db.subscribeChanges(event=>{if(event.owner!==req.user.id||!watched.has(event.kind))return;pending.add(event.kind);if(!timer)timer=setTimeout(()=>{timer=null;if(!res.destroyed)res.write('event: change\ndata: '+JSON.stringify({kinds:[...pending]})+'\n\n');pending.clear();},150);});
 const heartbeat=setInterval(()=>{if(!res.destroyed)res.write(': heartbeat\n\n');},25000);
 res.on('close',()=>{unsubscribe();clearInterval(heartbeat);clearTimeout(timer);});
});
app.get('/api/clip-genres', auth, h(req=>({genres:genres.list(req.user),preferences:genres.preferences(req.user),sidebar_hidden:genres.sidebarHidden(req.user),counts:genres.counts(req.user)})));
app.put('/api/sidebar/categories', auth, h(req=>genres.setSidebarHidden(req.user,req.body||{})));
app.get('/api/social/report', auth, h(req=>socialReport(req.user,req.query)));
app.get('/api/social/analysis-batch', auth, h(req=>({batch:batchStatus(req.user)})));
app.post('/api/social/analysis-batch', auth, h(req=>({batch:startBatch(req.user,req.body.posts)})));
app.post('/api/social/analysis-batch/stop', auth, h(req=>({batch:stopBatch(req.user)})));
app.post('/api/social/posts/:id/analyze', auth, h(req=>startAnalysis(req.user,req.params.id)));
app.post('/api/social/posts/:id/metrics', auth, h(req=>refreshPost(req.user,req.params.id)));
app.get('/api/categories', h(()=>categories.taxonomy()));
app.get('/api/channel-groups/:key/clips', auth, h(req=>categories.groupClips(req.user,req.params.key)));
app.get('/api/categories/:id', auth, h(req=>{const g=db.get('clip_genres',req.params.id);return categories.page(req.user,req.params.id,g?.owner===req.user.id&&!g.builtin?g:null);}));
app.post('/api/categories/:id/channels', auth, h(req=>{const g=db.get('clip_genres',req.params.id);return {channels:genres.addChannel(req.user,{...(req.body||{}),...(g?.owner===req.user.id&&!g.builtin?{genre:g.id}:{category:req.params.id})})};}));
app.post('/api/categories/:id/channels/all', auth, h(req=>genres.addAllConcepts(req.user,req.params.id)));
app.post('/api/clip-genres/:id/restore', auth, h(req=>genres.restore(req.user,req.params.id)));
app.put('/api/social/channel-groups/:id/style', auth, h(req=>channelGroups.setStyle(req.user,req.params.id,req.body||{})));
app.post('/api/social/channel-groups/:id/move', auth, h(req=>channelGroups.moveGroup(req.user,req.params.id,req.body||{})));
app.get('/api/social/channel-groups/:id/clips', auth, h(req=>channelGroups.groupClips(req.user,req.params.id)));
app.post('/api/social/channel-groups/:id/assets/:assetId', auth, h(req=>channelGroups.attachAsset(req.user,req.params.id,req.params.assetId)));
app.delete('/api/social/channel-groups/:id/assets/:assetId', auth, h(req=>channelGroups.detachAsset(req.user,req.params.id,req.params.assetId)));
app.patch('/api/social/channel-groups/:id', auth, h(req=>channelGroups.renameGroup(req.user,req.params.id,req.body||{})));
app.delete('/api/social/channel-groups/:id', auth, h(req=>channelGroups.removeGroup(req.user,req.params.id)));
app.patch('/api/clip-genres/:id', auth, h(req=>genres.rename(req.user,req.params.id,req.body||{})));
app.delete('/api/clip-genres/:id', auth, h(req=>genres.remove(req.user,req.params.id)));
app.post('/api/clip-genres', auth, h(req=>genres.create(req.user,req.body||{})));
app.post('/api/clip-genres/channels', auth, h(req=>({channels:genres.addChannel(req.user,req.body||{})})));
app.get('/api/social', auth, h(req => social.dashboard(req.user)));
app.get('/api/social/catalog', auth, h(() => profiles.catalog()));
app.post('/api/social/templates', auth, h(req => profiles.instantiate(req.user, req.body)));
app.put('/api/social/channels/:id/profile', auth, h(req => profiles.update(req.user, req.params.id, req.body)));
app.get('/api/social/suggestions', auth, h(req => suggestions.list(req.user, req.query.job)));
app.put('/api/social/videos/:id/category', auth, h(req => suggestions.setCategory(req.user, req.params.id, req.body.category)));
app.post('/api/social/suggestions/schedule', auth, h(req => suggestions.enqueue(req.user, req.body)));
app.get('/api/social/campaigns', auth, h(req => campaigns.list(req.user)));
app.post('/api/social/campaigns', auth, h(req => campaigns.create(req.user, req.body)));
app.post('/api/social/campaigns/:id/:action', auth, h(req => campaigns.action(req.user, req.params.id, req.params.action)));
app.post('/api/social/channels', auth, h(req => social.createChannels(req.user, req.body)));
app.post('/api/social/channels/:id/connect', auth, h(req => social.connect(req.user, req.params.id, req.body)));
app.post('/api/social/channels/:id/disconnect', auth, h(req => social.disconnect(req.user, req.params.id)));
app.get('/api/social/channels/:id/creator', auth, h(req => social.creator(req.user, req.params.id)));
app.get('/api/social/channels/:id/token', auth, h(req => social.tokenStatus(req.user, req.params.id)));
app.post('/api/social/assets', auth, h(req => social.upload(req.user, req)));
app.get('/api/social/assets/:id/video', auth, h((req,res) => res.sendFile(social.media(req.user,req.params.id))));
app.delete('/api/social/assets/:id', auth, h(req => social.removeAsset(req.user,req.params.id)));
app.post('/api/social/posts', auth, h(req => social.schedule(req.user,req.body,{localManual:localManualPosts})));
app.post('/api/social/posts/:id/cancel', auth, h(req => social.cancel(req.user,req.params.id)));
app.post('/api/social/posts/:id/retry', auth, h(req => social.retry(req.user,req.params.id,req.body.confirmed,{localManual:localManualPosts})));
app.get("/api/me", auth, h((req) => {
  const conns = oauth.connections(req.user);
  return { id: req.user.id, name: req.user.name, email: req.user.email || req.user.profile?.email || null, via: req.user.via || "key", admin: !!req.user.admin, credits: acct.balance(req.user),
    claude: { connected: conns.length > 0, apps: conns.map((c) => c.name), app: conns[0]?.app || null, last: conns[0]?.last || null }, server_ai: canAskClaude(req.user),
    mock_login: config.mockClaudeLogin ? { connected: !!req.user.mockClaude?.connected } : null, claude_owner: ownerClaude.isOwner(req.user), chatgpt_owner: ownerChatgpt.isOwner(req.user), ai_provider: ownerChatgpt.isOwner(req.user) ? ownerChatgpt.provider() : "claude" };
}));

/* ---------- members ---------- */
const meOut = (u) => ({ id: u.id, name: u.name, email: u.email || null, admin: !!u.admin });
app.get("/auth/config", (_req, res) => res.json({ google: members.googleEnabled() }));
app.post("/auth/signup", h(async (req, res) => {
  members.throttle(req, req.body?.email);
  const u = await members.signup(req.body || {});
  members.createSession(res, u, req); acct.touch(u, "web");
  return { user: meOut(u) };
}));
app.post("/auth/login", h(async (req, res) => {
  members.throttle(req, req.body?.email);
  const u = await members.login(req.body || {});
  members.createSession(res, u, req); acct.touch(u, "web");
  return { user: meOut(u) };
}));
app.post("/auth/logout", (req, res) => { members.destroySession(req, res); res.json({ ok: true }); });
app.get("/auth/google", (_req, res) => members.googleEnabled() ? res.redirect(members.googleStart(res)) : res.redirect("/login?error=" + encodeURIComponent("ยังไม่ได้เปิดใช้การเข้าสู่ระบบด้วย Google")));
app.get("/auth/google/callback", async (req, res) => {
  try { const u = await members.googleFinish(req, res); members.createSession(res, u, req); acct.touch(u, "web"); res.redirect("/my"); }
  catch (e) { res.redirect("/login?error=" + encodeURIComponent(e.message)); }
});
app.patch("/api/me", auth, h((req) => {
  const n = String(req.body?.name ?? "").trim(); if (!n) throw new svc.ApiError(400, "ใส่ชื่อก่อน");
  req.user.name = n.slice(0, 80); db.put("users", req.user); return meOut(req.user);
}));

/* ---------- OAuth for the MCP connector ---------- */
app.get(["/.well-known/oauth-protected-resource", "/.well-known/oauth-protected-resource/mcp"], (_req, res) => res.json(oauth.protectedResourceMetadata()));
app.get(["/.well-known/oauth-authorization-server", "/.well-known/oauth-authorization-server/mcp", "/.well-known/openid-configuration"], (_req, res) => res.json(oauth.serverMetadata()));
const oauthErr = (res, e) => res.status(e.status || 400).json({ error: e.oauth || "server_error", error_description: e.message });
app.post("/oauth/register", (req, res) => { try { res.status(201).json(oauth.register(req.body, req.ip)); } catch (e) { oauthErr(res, e); } });
app.post("/oauth/token", (req, res) => { res.set("Cache-Control", "no-store"); try { res.json(oauth.token(req)); } catch (e) { oauthErr(res, e); } });
app.post("/oauth/revoke", (req, res) => { try { oauth.revoke(req); } catch {} res.status(200).end(); });

const escH = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const oauthPage = (title, body) => renderShell(`<!doctype html><html lang="th"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${escH(title)} · ก้างวิดีโอ</title><link rel="stylesheet" href="/site.css"><style>main{max-width:460px;margin:6vh auto 0}ul{padding-left:20px}.row{display:flex;gap:10px;flex-wrap:wrap;margin-top:18px}</style></head><body><div class="wrap"><div class="top"><a class="brand" href="/">ก้างวิดีโอ</a></div><main class="card">${body}</main></div></body></html>`, "/my");
app.get("/oauth/authorize", (req, res) => {
  const u = members.sessionUser(req);
  if (!u) return res.redirect(`/login?next=${encodeURIComponent(req.originalUrl)}`);
  try {
    const { consent, client } = oauth.startAuthorize(req.query, u);
    let host = ""; try { host = new URL(consent.redirect_uri).host; } catch {}
    res.set("Cache-Control", "no-store").type("html").send(oauthPage("อนุญาตการเชื่อมต่อ", `<h1 style="font-size:1.4rem">เชื่อม <strong>${escH(client.name)}</strong> กับบัญชีของคุณ?</h1>
      <p class="small">ลงชื่อเข้าใช้เป็น ${escH(u.name)}${u.email ? ` (${escH(u.email)})` : ""} · แอปจะส่งกลับไปที่ ${escH(host)}</p>
      <p>เมื่ออนุญาต แอปนี้จะทำสิ่งต่อไปนี้แทนคุณได้:</p>
      <ul><li>สร้างงาน ใส่บท พากย์เสียง และเรนเดอร์วิดีโอ (ใช้เครดิตของคุณ)</li><li>ดูงานและวิดีโอในบัญชีของคุณ</li></ul>
      <p class="small">แอปจะไม่เห็นรหัสผ่านของคุณ ยกเลิกการเชื่อมต่อได้ทุกเมื่อที่หน้า "ประวัติการสร้าง"</p>
      <form method="post" action="/oauth/authorize"><input type="hidden" name="consent" value="${escH(consent.id)}">
        <div class="row"><button class="btn" type="submit" name="action" value="allow">อนุญาต</button><button class="btn ghost" type="submit" name="action" value="deny">ไม่อนุญาต</button></div></form>`));
  } catch (e) {
    if (e.redirect) { const r = new URL(e.redirect); r.searchParams.set("error", e.oauth); if (e.state) r.searchParams.set("state", e.state); return res.redirect(r.toString()); }
    res.status(400).type("html").send(oauthPage("เชื่อมต่อไม่ได้", `<h1 style="font-size:1.3rem">เชื่อมต่อไม่ได้</h1><p class="err">${escH(e.message)}</p><p class="small">ลองลบ connector แล้วเพิ่มใหม่ในแอปของคุณ</p>`));
  }
});
app.post("/oauth/authorize", (req, res) => {
  const u = members.sessionUser(req);
  if (!u) return res.redirect("/login");
  try { res.redirect(oauth.finishAuthorize(req.body?.consent, u, req.body?.action === "allow")); }
  catch (e) { res.status(400).type("html").send(oauthPage("เชื่อมต่อไม่ได้", `<h1 style="font-size:1.3rem">เชื่อมต่อไม่ได้</h1><p class="err">${escH(e.message)}</p>`)); }
});
/* ---------- the owner signs the server's Claude Code in to their own Claude account (owner only) ---------- */
app.get("/api/claude/owner", auth, h((req) => ownerClaude.status(req.user)));
app.post("/api/claude/owner/start", auth, h((req) => ownerClaude.start(req.user)));
app.post("/api/claude/owner/code", auth, h(async (req) => { const r = await ownerClaude.submit(req.user, req.body?.code); claudeLogin.noteResult("machine", true); return r; }));
app.post("/api/claude/owner/cancel", auth, h((req) => ownerClaude.cancel(req.user)));
app.post("/api/claude/owner/logout", auth, h((req) => ownerClaude.logout(req.user)));
// owner's own ChatGPT account through the official Codex CLI (device code, or the localhost callback relayed by us)
app.get("/api/chatgpt/owner", auth, h((req) => ownerChatgpt.status(req.user)));
app.post("/api/chatgpt/owner/device", auth, h((req) => ownerChatgpt.startDevice(req.user)));
app.post("/api/chatgpt/owner/start", auth, h((req) => ownerChatgpt.startCallback(req.user)));
app.post("/api/chatgpt/owner/callback", auth, h((req) => ownerChatgpt.submitCallback(req.user, req.body?.url)));
app.post("/api/chatgpt/owner/cancel", auth, h((req) => ownerChatgpt.cancel(req.user)));
app.post("/api/chatgpt/owner/logout", auth, h((req) => ownerChatgpt.logout(req.user)));
app.put("/api/ai/provider", auth, h((req) => ownerChatgpt.setProvider(req.user, req.body?.provider)));

/* ---------- local MOCKUP of an orgpert-style Claude sign-in (localhost + MOCK_CLAUDE_LOGIN=1 only) ---------- */
const mockFlows = new Map();
const mockOnly = (req, res, next) => (config.mockClaudeLogin ? next() : res.status(404).json({ error: "not available" }));
app.post("/api/mock-claude/start", auth, mockOnly, h((req) => {
  const flow = crypto.randomBytes(12).toString("base64url"), code = `MOCK-${crypto.randomBytes(4).toString("hex").toUpperCase()}`;
  mockFlows.set(flow, { user: req.user.id, code, expires: Date.now() + 10 * 60e3 });
  return { flow_id: flow, login_url: `${config.publicUrl}/mock/claude-login?flow=${flow}` };
}));
app.get("/mock/claude-login", mockOnly, (req, res) => {
  const f = mockFlows.get(String(req.query.flow || ""));
  const body = !f || f.expires < Date.now() ? `<p class="err">ลิงก์หมดอายุ กลับไปกด "เปิดใน Browser" ใหม่</p>`
    : req.query.ok ? `<h1 style="font-size:1.3rem">Authorization code</h1><p class="small">คัดลอก code นี้กลับไปวางในหน้าต่างของก้างวิดีโอ</p><p style="font:600 1.6rem ui-monospace,Menlo,monospace;letter-spacing:.06em;background:var(--soft);border:1.5px dashed var(--line);border-radius:12px;padding:14px;text-align:center">${f.code}</p>`
    : `<h1 style="font-size:1.3rem">Sign in to Claude</h1><p class="small">ก้างวิดีโอขอเชื่อมกับบัญชี Claude ของคุณ</p><form method="get"><input type="hidden" name="flow" value="${escH(req.query.flow)}"><input type="hidden" name="ok" value="1"><button class="btn" style="width:100%;margin-top:14px">Authorize</button></form>`;
  res.type("html").send(oauthPage("MOCKUP Claude login", `<p style="background:#fef3c7;color:#92400e;border-radius:8px;padding:6px 10px;font-weight:600;text-align:center">MOCKUP สำหรับสาธิตบนเครื่องนี้ ไม่ใช่หน้าของ Claude จริง</p>${body}`));
});
app.post("/api/mock-claude/exchange", auth, mockOnly, h((req) => {
  const f = mockFlows.get(String(req.body?.flow_id || ""));
  if (!f || f.user !== req.user.id || f.expires < Date.now()) throw new svc.ApiError(400, "หมดเวลา กด 'เปิดใน Browser' ใหม่อีกครั้ง");
  if (String(req.body?.code || "").trim().toUpperCase() !== f.code) throw new svc.ApiError(400, "code ไม่ถูกต้อง");
  mockFlows.delete(req.body.flow_id);
  req.user.mockClaude = { connected: true, at: Date.now() }; db.put("users", req.user);
  return { ok: true };
}));
app.delete("/api/mock-claude", auth, mockOnly, h((req) => { delete req.user.mockClaude; db.put("users", req.user); return { ok: true }; }));

app.get("/api/connections", auth, h((req) => ({ connector_url: oauth.resourceUrl(), connections: oauth.connections(req.user) })));
app.delete("/api/connections/:id", auth, h((req) => oauth.disconnect(req.user, req.params.id)));

/* ---------- member history ---------- */
app.get("/api/projects", auth, h((req) => ({ projects: svc.myProjects(req.user) })));
app.delete("/api/projects/:id", auth, h((req) => svc.deleteProject(req.user, req.params.id)));
app.delete("/api/videos/:id", auth, h((req) => svc.deleteVideo(req.user, req.params.id)));
app.get("/api/styles", auth, h((req) => svc.listStyles(req.user)));
app.get("/api/styles/:id/guide", auth, h((req) => ({ guide: svc.styleGuide(req.params.id) })));
app.post("/api/projects", auth, h((req) => svc.createProject(req.user, req.body || {})));
app.get("/api/projects/:id", auth, h((req) => svc.getProject(req.user, req.params.id)));
app.put("/api/projects/:id/presentation", auth, h(req=>svc.setPresentation(req.user,req.params.id,req.body)));
app.put("/api/projects/:id/script", auth, h((req) => svc.setScript(req.user, req.params.id, req.body || {})));
app.post("/api/projects/:id/write-script", auth, h((req) => svc.writeScript(req.user, req.params.id, req.body || {})));
app.post("/api/projects/:id/art", auth, h((req) => svc.drawArt(req.user, req.params.id, req.body || {})));
app.post("/api/projects/:id/voice", auth, h((req, res) => {
  if (req.body?.background) {
    res.status(202);
    return svc.startVoice(req.user, req.params.id, req.body);
  }
  return svc.generateVoice(req.user, req.params.id, req.body || {});
}));
app.get("/api/projects/:id/voice-status", auth, h((req) => svc.voiceStatus(req.user, req.params.id)));
app.get("/api/projects/:id/audio", auth, h((req, res) => {
  const p = svc.getProject(req.user, req.params.id);
  const file = db.get("projects", p.project_id)?.voice?.audio;
  if (!file || !fs.existsSync(file)) return res.status(404).json({ error: "no narration yet" });
  res.sendFile(file);
}));
app.get("/api/projects/:id/preview", auth, h(async (req, res) => {
  const r = await svc.preview(req.user, req.params.id, req.query.t);
  res.type("png").send(r.png);
}));
app.post("/api/projects/:id/plan", auth, h((req) => svc.confirmPlan(req.user, req.params.id, req.body || {})));
app.post("/api/projects/:id/render", auth, h((req) => svc.render(req.user, req.params.id, req.body || {})));
/* studio renders waiting for the owner's Mac (see service.js remoteClaim); same worker token as the automation worker */
const renderWorker = (req, res, next) => { try { req.worker = workerAuth((req.get("authorization") || "").replace(/^Bearer\s+/i, "")); next(); } catch (e) { res.status(e.status || 401).json({ error: e.message }); } };
const lease = (req) => String(req.get("x-worker-lease") || "");
app.post("/api/render-worker/claim", renderWorker, h((req) => svc.remoteClaim(req.worker)));
app.get("/api/render-worker/jobs/:id/audio", renderWorker, h((req, res) => res.sendFile(path.resolve(svc.remoteAudio(req.worker, req.params.id, lease(req))))));
app.post("/api/render-worker/jobs/:id/heartbeat", renderWorker, h((req) => svc.remoteHeartbeat(req.worker, req.params.id, lease(req), req.body || {})));
app.put("/api/render-worker/jobs/:id/files/:name", renderWorker, h((req) => svc.remoteFile(req.worker, req.params.id, lease(req), req.params.name, req)));
app.post("/api/render-worker/jobs/:id/complete", renderWorker, h((req) => svc.remoteComplete(req.worker, req.params.id, lease(req))));
app.post("/api/render-worker/jobs/:id/fail", renderWorker, h((req) => svc.remoteFail(req.worker, req.params.id, lease(req), req.body || {})));
app.get("/api/jobs/:id", auth, h((req) => svc.jobStatus(req.user, req.params.id, req.query.wait ? 20000 : 0)));
// auto-create: Claude suggests topics, then a batch takes each one to a finished video
app.post("/api/ideas", auth, h(async (req) => { const b = req.body || {}; return suggestTopics({ count: b.count, theme: b.theme, language: b.language, seconds: b.seconds, avoid: Array.isArray(b.avoid) ? b.avoid : [], context: b.channel ? profiles.brief(req.user, String(b.channel)) : '', user: req.user }); }));
app.post("/api/batches", auth, h((req) => batch.start(req.user, req.body || {})));
app.get("/api/batches", auth, h((req) => ({ batches: batch.list(req.user) })));
app.get("/api/batches/:id", auth, h((req) => batch.get(req.user, req.params.id)));
app.post("/api/batches/:id/cancel", auth, h((req) => batch.cancel(req.user, req.params.id)));
app.post("/api/batches/:id/resume", auth, h((req) => batch.cont(req.user, req.params.id)));
app.get("/api/videos", auth, h((req) => ({ videos: svc.myVideos(req.user, 500) })));

/* ---------- admin ---------- */
const admin = (req, res, next) => (req.user.admin ? next() : res.status(403).json({ error: "admin only" }));
app.post("/api/admin/users", auth, admin, h((req) => {
  const b = req.body || {}; if (!String(b.name || "").trim()) throw new svc.ApiError(400, "name is required");
  const { user, apiKey } = acct.createUser(String(b.name).trim(), Math.max(0, Number(b.wallet || 0)), b);
  return { id: user.id, api_key: apiKey, customer: acct.customerView(user) };
}));

// Customer profiles
const custOr404 = (id) => { const u = db.get("users", id); if (!u) throw new svc.ApiError(404, "customer not found"); return u; };
app.get("/api/admin/customers", auth, admin, h((req) => {
  const q = String(req.query.q || "").trim().toLowerCase();
  const all = db.list("users").map(acct.customerView)
    .filter((c) => !q || [c.name, c.id, ...Object.values(c.profile).flat(), ...c.stats.topics].join(" ").toLowerCase().includes(q))
    .sort((a, b) => (b.lastSeen || b.created) - (a.lastSeen || a.created));
  const sum = (k) => all.reduce((a, c) => a + (c.stats[k] || 0), 0);
  return { customers: all, totals: { customers: all.length, renders: sum("renders"), seconds: +sum("seconds").toFixed(1), active7d: all.filter((c) => c.lastSeen > Date.now() - 7 * 864e5).length } };
}));
app.get("/api/admin/customers/:id", auth, admin, h((req) => {
  const u = custOr404(req.params.id);
  const videos = db.list("jobs", (j) => j.owner === u.id).sort((a, b) => b.created - a.created).slice(0, 100)
    .map((j) => ({ ...svc.jobView(j), created: j.created, credit: j.credit, purged: !!j.purged }));
  const projects = db.list("projects", (p) => p.owner === u.id).sort((a, b) => b.created - a.created)
    .map((p) => ({ id: p.id, title: p.title, language: p.language, created: p.created, shots: p.script?.shots.length || 0, voiced: !!p.voice }));
  return { customer: acct.customerView(u), videos, projects };
}));
app.patch("/api/admin/customers/:id", auth, admin, h((req) => {
  const u = custOr404(req.params.id), b = req.body || {};
  if (b.name !== undefined) { const n = String(b.name).trim(); if (!n) throw new svc.ApiError(400, "name is required"); u.name = n.slice(0, 80); }
  u.profile = acct.cleanProfile(b, u.profile || {});
  db.put("users", u); return { customer: acct.customerView(u) };
}));
app.delete("/api/admin/customers/:id", auth, admin, h((req) => svc.deleteCustomer(req.params.id)));
app.post("/api/admin/customers/:id/key", auth, admin, h((req) => {
  const u = custOr404(req.params.id); if (u.admin) throw new svc.ApiError(400, "the admin key comes from ADMIN_KEY; change it there");
  return { id: u.id, api_key: acct.rotateKey(u.id) };
}));
app.post("/api/admin/users/:id/credits", auth, admin, h((req) => {
  const u = db.get("users", req.params.id); if (!u) throw new svc.ApiError(404, "user not found");
  u.wallet += Number(req.body?.add || 0); db.put("users", u); return { id: u.id, wallet: u.wallet };
}));

/* ---------- each member's own Claude for the server's AI ("AI ไม่พร้อม - กดเพื่อ Login") ---------- */
const PROBE_EVERY = 10 * 60e3;
const probing = new Map();
async function claudeStatus(user, validate, force) {
  if (ownerChatgpt.active(user)) return { ready: true, method: "chatgpt", can_set_key: false, message: "พร้อมใช้งาน: ChatGPT ของคุณ (Codex CLI บนเซิร์ฟเวอร์)" };
  const r = claudeLogin.route(user);
  const base = { can_set_key: true, can_machine_login: !!user.admin && claudeLogin.machineAvailable(), own_key: !!claudeLogin.userKey(user) };
  if (!r) return { ...base, ready: false, method: "none", message: "ยังไม่ได้เชื่อม Claude ใส่ API key ของคุณเพื่อให้ระบบช่วยเขียนบทและวาดภาพ" };
  let last = claudeLogin.lastResult(r.slot);
  const retryFailed = force && last.ok === false && Date.now() - last.at > 15e3; // "ตรวจสอบอีกครั้ง" after signing in
  if (validate && (last.ok === null || retryFailed || Date.now() - last.at > PROBE_EVERY)) {
    if (!probing.has(r.slot)) probing.set(r.slot, probeClaude(user).then(() => {}, () => {}).finally(() => probing.delete(r.slot)));
    await probing.get(r.slot); last = claudeLogin.lastResult(r.slot);
  }
  const ready = last.ok !== false;
  return { ...base, ready, method: r.kind, oauth: !!r.oauth, checked_at: last.at || null, message: ready ? `พร้อมใช้งาน: ${r.label}` : `${r.label} ใช้งานไม่ได้: ${last.message || "ไม่ทราบสาเหตุ"}` };
}
app.get("/api/claude/status", auth, h(async (req) => claudeStatus(req.user, !!req.query.validate, !!req.query.force)));
// member's own Anthropic API key: checked with one tiny call before it is saved
const keyTries = new Map();
app.put("/api/claude/key", auth, h(async (req) => {
  const now = Date.now(), t = (keyTries.get(req.user.id) || []).filter((x) => now - x < 3600e3);
  if (t.length >= 10) throw new svc.ApiError(429, "ลองบ่อยเกินไป รอสักครู่แล้วลองใหม่");
  t.push(now); keyTries.set(req.user.id, t);
  const key = claudeLogin.checkKeyShape(req.body?.key);
  try { await probeClaude(req.user, key); }
  catch (e) { throw new svc.ApiError(400, claudeLogin.isAuthError(e.message) ? `key นี้ใช้ไม่ได้: ${e.message.slice(0, 200)}` : `ทดลองเรียก Claude ไม่สำเร็จ: ${e.message.slice(0, 200)}`); }
  claudeLogin.saveUserKey(req.user, key);
  return { ok: true, message: "บันทึก key แล้ว ใช้งานได้", status: await claudeStatus(req.user, false) };
}));
app.delete("/api/claude/key", auth, h(async (req) => { claudeLogin.deleteUserKey(req.user); return { ok: true, message: "ลบ key ของคุณแล้ว", status: await claudeStatus(req.user, true) }; }));
// admin on their own Mac: link a Claude account for the claude CLI (never offered to other members)
// No in-app Claude account sign-in: Anthropic does not allow third-party apps to collect or store Claude.ai
// credentials (code.claude.com/docs/en/legal-and-compliance). Members connect their own Claude via the MCP connector;
// an admin on their own Mac keeps using the claude CLI they signed in to in Terminal.

/* ---------- MCP (remote connector) ---------- */
app.post("/mcp", auth, async (req, res) => {
  const server = buildMcp(req.user);
  const transport = new StreamableHTTPServerTransport({ sessionIdGenerator: undefined });
  res.on("close", () => { transport.close(); server.close(); });
  try { await server.connect(transport); await transport.handleRequest(req, res, req.body); }
  catch (e) { if (!res.headersSent) res.status(500).json({ jsonrpc: "2.0", error: { code: -32603, message: e.message }, id: null }); }
});
app.get("/mcp", (_req, res) => res.status(405).set("Allow", "POST").end());

/* ---------- delivery ---------- */
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
app.get("/sm/:id/:exp/:sig.mp4", (req, res) => {
  const file = social.mediaFile(req.params.id, req.params.exp, req.params.sig);
  if (!file) return res.status(404).send("not found");
  res.sendFile(file, { headers: { "Content-Type": "video/mp4", "Cache-Control": "private, no-store", "X-Robots-Tag": "noindex" } });
});
app.get("/f/:token/:file", (req, res) => {
  const j = svc.jobByToken(req.params.token);
  if (!j || !Object.values(j.files).includes(req.params.file)) return res.status(404).send("ลิงก์หมดอายุหรือไม่มีไฟล์นี้");
  res.sendFile(path.join(db.jobDir(j.id), req.params.file), { headers: req.query.dl ? { "Content-Disposition": `attachment; filename*=UTF-8''${encodeURIComponent(j.title)}${path.extname(req.params.file)}` } : {} });
});
app.get("/v/:token", (req, res) => {
  const j = svc.jobByToken(req.params.token);
  const tpl = renderShell(fs.readFileSync(path.join(config.root, "web", "watch.html"), "utf8"), "/my");
  if (!j) return res.status(404).type("html").send(tpl.replace("{{BODY}}", `<h1>ลิงก์นี้หมดอายุแล้ว</h1><p>ไฟล์ถูกลบตามเวลาที่กำหนด ทำคลิปใหม่ได้จากสตูดิโอ</p>`).replace("{{TITLE}}", "ลิงก์หมดอายุ"));
  const f = (n) => `/f/${j.token}/${n}`;
  const exp = new Date(j.expires).toLocaleString("th-TH", { timeZone: "Asia/Bangkok", dateStyle: "medium", timeStyle: "short" });
  const body = `<h1>${esc(j.title)}</h1>
  <video controls playsinline preload="metadata" poster="${f("video.jpg")}" src="${f("video.mp4")}"></video>
  <div class="dl">
    <a class="primary" href="${f("video.mp4")}?dl=1">ดาวน์โหลดวิดีโอ</a>
    <a href="${f("video.jpg")}?dl=1">ภาพปก</a>
    <a href="${f("video.srt")}?dl=1">ซับ .srt</a>
    <a href="${f("video-script.txt")}?dl=1">บทพากย์</a>
    <a href="${f("video-summary.md")}?dl=1">สรุป</a>
  </div>
  <p class="note">ยาว ${Math.round(j.duration)} วินาที · ลิงก์ใช้ได้ถึง ${esc(exp)} น. (เวลาไทย)</p>`;
  res.type("html").send(tpl.replace("{{BODY}}", body).replace("{{TITLE}}", esc(j.title)));
});

app.get("/healthz", (_req, res) => res.json({ ok: true }));

// Which code is running, and is there newer code on disk? (container: asks the Mac helper; on the Mac: re-hashes the files)
let latestCache = { at: 0, v: null };
app.get("/api/version", h(async () => {
  if (Date.now() - latestCache.at > 10000) {
    let latest = null, helperOk = null;
    if (config.helperUrl) { try { latest = (await (await helper("/health", undefined, { timeout: 3000 })).json()).build; helperOk = true; } catch { helperOk = false; } }
    else { try { latest = sourceBuild(); } catch {} }
    latestCache = { at: Date.now(), v: { latest, helperOk } };
  }
  const { latest, helperOk } = latestCache.v;
  return { version: appVersion, build: BUILD, background_jobs:backgroundJobsEnabled, render: config.renderEnabled, ai: canAskClaude(), started: STARTED, container: !!config.helperUrl, helper: helperOk, latest, outdated: !!latest && latest !== BUILD };
}));

const server = app.listen(config.port, () => {
  console.error(`kang-video v${appVersion} build ${BUILD} on ${config.publicUrl}  (TTS: ${config.ttsProvider}, Claude: ${config.anthropicKey ? config.claudeModel : config.helperUrl ? "Mac helper " + config.helperUrl : config.claudeCli ? "claude CLI (" + config.claudeCli + ")" : "off"})`);
});
if(backgroundJobsEnabled)setInterval(() => { try { svc.cleanup(); members.cleanupSessions(); oauth.cleanup(); } catch (e) { console.error("cleanup", e.message); } }, 15 * 60e3).unref();
const stop = async () => { await closeBrowser(); server.close(() => process.exit(0)); };
process.on("SIGINT", stop); process.on("SIGTERM", stop);
export default app;
