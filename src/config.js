import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const env = (k, d) => (process.env[k] === undefined || process.env[k] === "" ? d : process.env[k]);
const num = (k, d) => Number(env(k, d));

function findClaudeCli() {
  const v = env("CLAUDE_CLI", "");
  if (v === "off") return "";
  if (v) return v;
  const dirs = [...(process.env.PATH || "").split(path.delimiter), path.join(os.homedir(), ".local", "bin"), "/opt/homebrew/bin", "/usr/local/bin"];
  for (const d of dirs) { const f = path.join(d, "claude"); try { fs.accessSync(f, fs.constants.X_OK); return f; } catch {} }
  return "";
}

export const config = {
  root,
  port: num("PORT", 8787),
  publicUrl: env("PUBLIC_URL", `http://localhost:${num("PORT", 8787)}`).replace(/\/$/, ""),
  dataDir: path.resolve(root, env("DATA_DIR", "data")),
  musicDir: path.resolve(root, env("MUSIC_DIR", "music")),
  chromePath: env("CHROME_PATH", "/usr/bin/chromium"),
  ffmpeg: env("FFMPEG_PATH", "ffmpeg"),
  ffprobe: env("FFPROBE_PATH", "ffprobe"),
  fps: num("FPS", 30),
  renderConcurrency: num("RENDER_CONCURRENCY", 1),
  // false on a machine too small to run Chromium: the site works, render/preview answer "not available yet"
  renderEnabled: env("RENDER_ENABLED", "true") !== "false",
  // when this server cannot render, studio renders wait for the owner's Mac worker (worker/start.js) instead of failing
  remoteRender: env("REMOTE_RENDER", "true") !== "false",
  renderOffMessage: env("RENDER_OFF_MESSAGE", "ระบบเรนเดอร์วิดีโอยังไม่เปิดให้บริการบนเซิร์ฟเวอร์นี้ เตรียมบทและเสียงไว้ได้ งานจะเก็บไว้ในหน้าประวัติการสร้าง"),

  // Script writing (Claude API)
  anthropicKey: env("ANTHROPIC_API_KEY", ""),
  claudeModel: env("CLAUDE_MODEL", "claude-sonnet-5-5"),
  // Fallback when there is no API key: the local Claude Code CLI ("claude -p") with its own login. Set CLAUDE_CLI=off to disable.
  claudeCli: findClaudeCli(),
  claudeCliModel: env("CLAUDE_CLI_MODEL", ""),
  // In a container: Mac helper (mac/helper.js) that provides the Mac voice and the Mac's claude CLI.
  // Google sign-in (optional): OAuth client from Google Cloud Console, redirect URI = PUBLIC_URL/auth/google/callback
  googleClientId: env("GOOGLE_CLIENT_ID", ""),
  googleClientSecret: env("GOOGLE_CLIENT_SECRET", ""),
  helperUrl: env("HOST_HELPER_URL", "").replace(/\/$/, ""),
  // Local demo only: an orgpert-style "Claude Account" sign-in that is a MOCK (no real Claude login, no tokens).
  // Once "connected", the member's script writing uses this Mac's claude CLI / helper. Never on a public URL.
  // The one member whose own Claude Code login (on this server) writes scripts for them. Personal use only.
  claudeOwnerEmail: env("CLAUDE_OWNER_EMAIL", "").trim().toLowerCase(),
  mockClaudeLogin: env("MOCK_CLAUDE_LOGIN", "") === "1" && /^http:\/\/(localhost|127\.0\.0\.1)(:|\/|$)/.test(env("PUBLIC_URL", "http://localhost")),
  helperTokenFile: path.resolve(root, env("DATA_DIR", "data"), "helper.token"),

  // TTS: "google" (needs GOOGLE_TTS_API_KEY), "macos" (built-in `say`, default on a Mac), "mms" (offline Thai voice,
  // Meta MMS through sherpa-onnx; used when MMS_DIR holds the model) or "espeak" (offline, robotic, unusable for Thai)
  mmsDir: path.resolve(root, env("MMS_DIR", "mms")),
  // edge = Microsoft Niwat/Premwadee (free, online; falls back to the offline voices below when it fails)
  ttsProvider: env("TTS_PROVIDER", "edge"),
  macVoices: { th: env("MAC_VOICE_TH", "Kanya"), en: env("MAC_VOICE_EN", "Samantha") },
  googleTtsKey: env("GOOGLE_TTS_API_KEY", ""),
  voices: {
    th: env("VOICE_TH", "th-TH-Standard-A"),
    en: env("VOICE_EN", "en-US-Standard-C"),
  },

  // Accounts and credits
  adminKey: env("ADMIN_KEY", "dev-key"),
  dailyFreeCredits: num("DAILY_FREE_CREDITS", 2),
  dailyMaxSeconds: num("DAILY_MAX_SECONDS", 75),
  premiumMaxSeconds: num("PREMIUM_MAX_SECONDS", 600),
  freeLinkHours: num("FREE_LINK_HOURS", 24),
  paidLinkHours: num("PAID_LINK_HOURS", 168),
  projectTtlHours: num("PROJECT_TTL_HOURS", 72),
};
