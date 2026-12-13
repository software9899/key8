// Optional AI providers for genhaha-presenter-explainer. Dependency-free (Node built-in fetch).
// No key = nothing here is used: voice is edge-tts, pictures are the user's own PNGs.
// Keys come from the shell environment or a git-ignored ./.env (never printed, never written anywhere).
// Every key is sent only to its own provider's API host.
import fs from "node:fs";
import path from "node:path";

export const TTS_PROVIDERS = ["edge", "elevenlabs", "openai", "gemini", "cloudflare"];
export const IMAGE_PROVIDERS = ["openai", "gemini", "cloudflare"];
const NEEDS = {
  elevenlabs: ["ELEVENLABS_API_KEY"], openai: ["OPENAI_API_KEY"], gemini: ["GEMINI_API_KEY"],
  cloudflare: ["CLOUDFLARE_ACCOUNT_ID", "CLOUDFLARE_API_TOKEN"],
};

// ---- env: process env first, then ./.env of the project (and the current folder) ----
export function readDotEnv(...dirs) {
  const out = {};
  for (const d of dirs) {
    const f = path.join(d, ".env");
    if (!fs.existsSync(f)) continue;
    for (const line of fs.readFileSync(f, "utf8").split(/\r?\n/)) {
      const m = line.match(/^\s*(?:export\s+)?([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*?)\s*$/);
      if (!m || m[1] in out) continue;
      out[m[1]] = m[2].replace(/^(['"])(.*)\1$/, "$2");
    }
  }
  return out;
}
export function makeEnv(...dirs) {
  const dot = readDotEnv(...dirs), env = { ...dot, ...process.env };
  if (!env.CLOUDFLARE_API_TOKEN && env.CLOUDFLARE_API_KEY) env.CLOUDFLARE_API_TOKEN = env.CLOUDFLARE_API_KEY; // accepted alias
  return env;
}
export const hasKey = (env, p) => (NEEDS[p] || []).every((k) => !!env[k]);
export const missingKeys = (env, p) => (NEEDS[p] || []).filter((k) => !env[k]);

// Which provider a step will use. Falls back to the free default (and says why) when the key is missing.
export function pick(env, kind) {
  const want = String(env[kind === "tts" ? "PE_TTS" : "PE_IMAGE"] || (kind === "tts" ? "edge" : "")).toLowerCase();
  const list = kind === "tts" ? TTS_PROVIDERS : IMAGE_PROVIDERS;
  if (!want) return { provider: null, note: "none — supply your own picture (or set PE_IMAGE)" };
  if (!list.includes(want)) return { provider: kind === "tts" ? "edge" : null, note: `PE_${kind === "tts" ? "TTS" : "IMAGE"}="${want}" is not one of ${list.join(" | ")}`, bad: true };
  if (want === "edge") return { provider: "edge", note: "free, no key" };
  if (!hasKey(env, want)) return { provider: kind === "tts" ? "edge" : null, note: `${want} selected but ${missingKeys(env, want).join(" + ")} not set`, bad: true };
  return { provider: want, note: "key found" };
}

const sniff = (b) => b.slice(0, 4).toString("latin1") === "RIFF" ? "wav" : b.slice(0, 3).toString("latin1") === "ID3" || (b[0] === 0xff && (b[1] & 0xe0) === 0xe0) ? "mp3" : b[0] === 0x89 && b.slice(1, 4).toString("latin1") === "PNG" ? "png" : b[0] === 0xff && b[1] === 0xd8 ? "jpg" : b.slice(0, 4).toString("latin1") === "RIFF" ? "wav" : "bin";
export { sniff };

async function http(url, init, label) {
  let res;
  try { res = await fetch(url, init); } catch (e) { throw new Error(`${label}: network error (${e.cause?.code || e.message})`); }
  if (!res.ok) {
    let body = ""; try { body = (await res.text()).slice(0, 300); } catch {}
    const hint = res.status === 401 || res.status === 403 ? " — key rejected or no access to this model" : res.status === 429 ? " — rate limit or no credit left" : "";
    throw new Error(`${label}: HTTP ${res.status}${hint} ${body.replace(/\s+/g, " ")}`.trim());
  }
  return res;
}
const b64 = (s) => Buffer.from(String(s).replace(/^data:[^,]+,/, ""), "base64");
const cfRun = (env, model, body) => http(`https://api.cloudflare.com/client/v4/accounts/${env.CLOUDFLARE_ACCOUNT_ID}/ai/run${model.startsWith("@") ? "/" + model : ""}`, {
  method: "POST", headers: { Authorization: `Bearer ${env.CLOUDFLARE_API_TOKEN}`, "Content-Type": "application/json" },
  body: JSON.stringify(model.startsWith("@") ? body : { model, input: body }),
}, "cloudflare");

// ---------------- TTS: returns a Buffer (mp3 or wav; ffmpeg reads either) ----------------
export const TTS_DEFAULTS = {
  elevenlabs: { model: "eleven_v3", voice: "JBFqnCBsd6RMkjVDRZzb" },
  openai: { model: "gpt-4o-mini-tts", voice: "coral" },
  gemini: { model: "gemini-3.8-flash-tts", voice: "Kore" },
  cloudflare: { model: "google/gemini-3.8-flash-tts", voice: "Kore" },
};
export function ttsSettings(env, provider) {
  const d = TTS_DEFAULTS[provider];
  return { model: env.PE_TTS_MODEL || d.model, voice: env.PE_TTS_VOICE || d.voice };
}
export async function synthesize(env, provider, text) {
  const { model, voice } = ttsSettings(env, provider);
  if (provider === "elevenlabs") {
    const r = await http(`https://api.elevenlabs.io/v1/text-to-speech/${encodeURIComponent(voice)}?output_format=mp3_44100_128`, {
      method: "POST", headers: { "xi-api-key": env.ELEVENLABS_API_KEY, "Content-Type": "application/json" }, body: JSON.stringify({ text, model_id: model }) }, "elevenlabs");
    return Buffer.from(await r.arrayBuffer());
  }
  if (provider === "openai") {
    const body = { model, input: text, voice, response_format: "mp3" };
    if (env.PE_TTS_STYLE) body.instructions = env.PE_TTS_STYLE;
    const r = await http("https://api.openai.com/v1/audio/speech", { method: "POST", headers: { Authorization: `Bearer ${env.OPENAI_API_KEY}`, "Content-Type": "application/json" }, body: JSON.stringify(body) }, "openai");
    return Buffer.from(await r.arrayBuffer());
  }
  if (provider === "gemini") {
    const ann = env.PE_TTS_STYLE ? [{ type: "speech_metadata", style: env.PE_TTS_STYLE }] : undefined;
    const r = await http("https://generativelanguage.googleapis.com/v1beta/interactions", { method: "POST", headers: { "x-goog-api-key": env.GEMINI_API_KEY, "Content-Type": "application/json" },
      body: JSON.stringify({ model, input: [{ type: "user_input", content: [{ type: "text", text, ...(ann ? { annotations: ann } : {}) }] }], response_format: { type: "audio" }, generation_config: { speech_config: [{ voice }] } }) }, "gemini");
    const j = await r.json(), blocks = (j.steps || []).flatMap((s) => s.content || []).filter((c) => c.type === "audio");
    if (!blocks.length) throw new Error("gemini: no audio in the answer");
    return b64(blocks[blocks.length - 1].data);
  }
  if (provider === "cloudflare") {
    const body = model.startsWith("@") ? { text, ...(env.PE_TTS_VOICE ? { speaker: voice } : {}) } : { text, voice };
    const r = await cfRun(env, model, body), ct = r.headers.get("content-type") || "";
    if (/^audio\//.test(ct)) return Buffer.from(await r.arrayBuffer());
    const j = await r.json(), a = j.result?.audio ?? j.result?.result?.audio;
    if (!j.success || !a) throw new Error(`cloudflare: ${JSON.stringify(j.errors ?? "no audio").slice(0, 200)}`);
    return a.startsWith("http") ? Buffer.from(await (await http(a, {}, "cloudflare audio")).arrayBuffer()) : b64(a);
  }
  throw new Error(`unknown TTS provider ${provider}`);
}

// ---------------- images: returns a Buffer (png or jpg) ----------------
export const IMAGE_DEFAULTS = {
  openai: { model: "gpt-image-2.5-sunburst" },
  gemini: { model: "gemini-3.1-flash-lite-image" },
  cloudflare: { model: "@cf/black-forest-labs/flux-1-schnell" },
};
const SHAPES = { square: ["1024x1024", "1:1"], portrait: ["1024x1536", "2:3"], landscape: ["1536x1024", "3:2"] };
export async function generateImage(env, provider, prompt, { shape = "square", quality = "low" } = {}) {
  const model = env.PE_IMAGE_MODEL || IMAGE_DEFAULTS[provider].model, [px, ratio] = SHAPES[shape] || SHAPES.square;
  if (provider === "openai") {
    const r = await http("https://api.openai.com/v1/images/generations", { method: "POST", headers: { Authorization: `Bearer ${env.OPENAI_API_KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify({ model, prompt, size: px, quality, n: 1 }) }, "openai");
    const j = await r.json(), d = j.data?.[0];
    if (d?.b64_json) return b64(d.b64_json);
    if (d?.url) return Buffer.from(await (await http(d.url, {}, "openai image")).arrayBuffer());
    throw new Error("openai: no image in the answer");
  }
  if (provider === "gemini") {
    const r = await http("https://generativelanguage.googleapis.com/v1beta/interactions", { method: "POST", headers: { "x-goog-api-key": env.GEMINI_API_KEY, "Content-Type": "application/json" },
      body: JSON.stringify({ model, input: [{ type: "text", text: prompt }], response_format: { type: "image", aspect_ratio: ratio } }) }, "gemini");
    const j = await r.json(), blocks = (j.steps || []).flatMap((s) => s.content || []).filter((c) => c.type === "image");
    if (!blocks.length) throw new Error("gemini: no image in the answer");
    return b64(blocks[blocks.length - 1].data);
  }
  if (provider === "cloudflare") {
    const r = await cfRun(env, model, { prompt, steps: 4 }), ct = r.headers.get("content-type") || "";
    if (/^image\//.test(ct)) return Buffer.from(await r.arrayBuffer());
    const j = await r.json(), a = j.result?.image;
    if (!j.success || !a) throw new Error(`cloudflare: ${JSON.stringify(j.errors ?? "no image").slice(0, 200)}`);
    return b64(a);
  }
  throw new Error(`unknown image provider ${provider}`);
}
// genhaha:40b37daf5e7d
