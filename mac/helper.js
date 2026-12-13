// Mac helper for the kang-video container.
// Runs on the Mac (not in Docker) and gives the container two things only a Mac has:
//   POST /tts     the built-in Thai voice (`say -v Kanya`)       -> AIFF bytes
//   POST /claude  the claude CLI already logged in on this Mac  -> { text }
//   GET  /health  status + build hash of the code on disk (used to spot an outdated container)
// Listens on 127.0.0.1 only and needs the token in data/helper.token (shared with the container via ./data).
import http from "node:http";
import { relayVideo } from "./social-relay.js";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import crypto from "node:crypto";
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";
import { sourceBuild, appVersion } from "../src/version.js";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const PORT = Number(process.env.HELPER_PORT || 8788);
const TOKEN_FILE = path.join(ROOT, "data", "helper.token");
const VOICES = { th: process.env.MAC_VOICE_TH || "Kanya", en: process.env.MAC_VOICE_EN || "Samantha" };

fs.mkdirSync(path.dirname(TOKEN_FILE), { recursive: true });
if (!fs.existsSync(TOKEN_FILE)) fs.writeFileSync(TOKEN_FILE, crypto.randomBytes(24).toString("hex"), { mode: 0o600 });
const TOKEN = fs.readFileSync(TOKEN_FILE, "utf8").trim();

function findClaude() {
  const dirs = [...(process.env.PATH || "").split(path.delimiter), path.join(os.homedir(), ".local", "bin"), "/opt/homebrew/bin", "/usr/local/bin"];
  for (const d of dirs) { const f = path.join(d, "claude"); try { fs.accessSync(f, fs.constants.X_OK); return f; } catch {} }
  return "";
}
const CLAUDE = process.env.CLAUDE_CLI || findClaude();

function exec(cmd, args, { input, timeout = 300000, env } = {}) {
  return new Promise((resolve, reject) => {
    const p = spawn(cmd, args, { env: env || process.env, cwd: os.tmpdir(), stdio: ["pipe", "pipe", "pipe"] });
    let out = "", err = "";
    const timer = setTimeout(() => { p.kill("SIGTERM"); reject(new Error(`${path.basename(cmd)} timed out`)); }, timeout);
    p.stdout.on("data", (d) => (out += d));
    p.stderr.on("data", (d) => (err += d));
    p.on("error", (e) => { clearTimeout(timer); reject(e); });
    p.on("close", (code) => { clearTimeout(timer); code === 0 ? resolve(out) : reject(new Error(`${path.basename(cmd)} exited ${code}: ${(err || out).slice(-300)}`)); });
    p.stdin.end(input || "");
  });
}

async function tts({ text, lang, speed }) {
  const file = path.join(os.tmpdir(), `kang-${crypto.randomBytes(6).toString("hex")}.aiff`);
  const rate = String(Math.round(175 * Math.max(0.5, Math.min(1.5, Number(speed) || 1))));
  try {
    await exec("say", ["-v", lang === "en" ? VOICES.en : VOICES.th, "-r", rate, "-o", file, "--", String(text || "").slice(0, 2000)], { timeout: 60000 });
    return fs.readFileSync(file);
  } finally { fs.rmSync(file, { force: true }); }
}

async function claude({ prompt, model, oauthToken }) {
  if (!CLAUDE) throw Object.assign(new Error("claude CLI not found on this Mac"), { status: 501 });
  const args = ["-p", "--output-format", "json", "--tools", "", "--strict-mcp-config", "--no-session-persistence"];
  if (model) args.push("--model", String(model));
  const env = { ...process.env }; delete env.ANTHROPIC_API_KEY;
  // account linked in the studio ("AI ไม่พร้อม - กดเพื่อ Login"); without it the Mac's own claude login is used
  if (typeof oauthToken === "string" && /^[\w.-]{20,4096}$/.test(oauthToken)) env.CLAUDE_CODE_OAUTH_TOKEN = oauthToken;
  const data=JSON.parse(await exec(CLAUDE,args,{input:String(prompt||""),env}));if(data.is_error)throw Error(data.result||"Claude failed");return {...data,text:data.result};
}

const readJson = (req) => new Promise((resolve, reject) => {
  let n = 0; const chunks = [];
  req.on("data", (c) => { n += c.length; if (n > 1e6) { req.destroy(); reject(new Error("body too large")); } else chunks.push(c); });
  req.on("end", () => { try { resolve(JSON.parse(Buffer.concat(chunks).toString("utf8") || "{}")); } catch (e) { reject(e); } });
  req.on("error", reject);
});
const send = (res, status, body, type = "application/json") => { res.writeHead(status, { "content-type": type }); res.end(type === "application/json" ? JSON.stringify(body) : body); };

http.createServer(async (req, res) => {
  try {
    const got = Buffer.from(String(req.headers["x-helper-token"] || "")), want = Buffer.from(TOKEN);
    if (got.length !== want.length || !crypto.timingSafeEqual(got, want)) return send(res, 401, { error: "bad helper token" });
    if (req.method === "GET" && req.url === "/health") return send(res, 200, { ok: true, version: appVersion, build: sourceBuild(), voices: VOICES, claude: !!CLAUDE, social_media_relay: true });
    if (req.method === "POST" && req.url === "/social-media") return send(res, 200, await relayVideo(ROOT, (await readJson(req)).post_id));
    if (req.method === "POST" && req.url === "/tts") return send(res, 200, await tts(await readJson(req)), "audio/aiff");
    if (req.method === "POST" && req.url === "/claude") return send(res, 200, await claude(await readJson(req)));
    send(res, 404, { error: "not found" });
  } catch (e) { send(res, e.status || 500, { error: e.message }); }
}).listen(PORT, "127.0.0.1", () => console.error(`kang-video Mac helper on 127.0.0.1:${PORT} (voice ${VOICES.th}, claude ${CLAUDE || "missing"}, code build ${sourceBuild()})`));
