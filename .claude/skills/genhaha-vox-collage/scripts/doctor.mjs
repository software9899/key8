// vox-collage doctor — is this machine ready? Only free local tools are needed; API keys are optional (providers section).
//   vox-collage doctor [--project <dir>] [--online]   --online also synthesizes one short edge-tts line and checks which hosts are reachable (needs internet)
// Checks: Node 22+, ffmpeg, the bundled engine, Chrome / Edge, HyperFrames (npx), edge-tts (python3 or uv).
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync, execFileSync } from "node:child_process";
import { parseArgs, which, HF, SCRIPTS, TEMPLATE } from "./lib/common.mjs";
import { edgePython, EDGE_HINT } from "./lib/python.mjs";
import { findChrome, browserName, launch } from "./lib/browser.mjs";
import { loadEnv, pickProvider, hasKeys, KEYS, PROVIDERS } from "./lib/tts.mjs";
import { proHint } from "./lib/pro/index.mjs";

export async function run(argv) {
  const args = parseArgs(argv);
  let fails = 0;
  const ok = (m) => console.log(`  ✓ ${m}`), bad = (m, fix) => { fails++; console.log(`  ✗ ${m}${fix ? `\n      → ${fix}` : ""}`); };
  const ver = (cmd, a) => { try { return execFileSync(cmd, a, { stdio: ["ignore", "pipe", "pipe"] }).toString().split("\n")[0].trim(); } catch { return null; } };
  const major = +process.versions.node.split(".")[0];
  major >= 22 ? ok(`Node ${process.versions.node}`) : bad(`Node ${process.versions.node} — need 22+ (built-in WebSocket + Intl.Segmenter)`, "https://nodejs.org");
  ver("ffmpeg", ["-version"]) ? ok(ver("ffmpeg", ["-version"]).slice(0, 48)) : bad("ffmpeg missing", "macOS: brew install ffmpeg · Ubuntu: sudo apt install ffmpeg · Windows: winget install ffmpeg");
  ver("ffprobe", ["-version"]) ? ok("ffprobe") : bad("ffprobe missing", "comes with ffmpeg");
  // the engine ships inside the skill: the kit + GSAP are local files (no CDN), so a project renders offline
  const need = ["engine/vx-kit.js", "engine/vx-themes.js", "engine/vx-icons.js", "engine/vx-validate.js", "engine/motion.js", "look.css", "vendor/gsap.min.js", "fonts/Kanit-ExtraBold.ttf", "fonts/Kanit-Bold.ttf", "fonts/Kanit-SemiBold.ttf", "demo/index.html", "demo/scene.js", "demo/captions.js", "blank/index.html", "blank/scene.js"];
  const missing = need.filter((f) => !fs.existsSync(path.join(TEMPLATE, f)));
  missing.length ? bad(`skill template incomplete: ${missing.join(", ")}`, "re-download the skill zip") : ok("vox-collage engine (paper pieces, headline chips, 28 icons, 7 themes, 9:16) + GSAP + Kanit font bundled in template/ (no CDN, offline-safe)");
  const ep = edgePython(); ep ? ok(`edge-tts via ${ep.how} (the narrator voice)`) : console.log(`  · edge-tts not importable — only needed for the narrator voice (a silent clip needs none). ${EDGE_HINT}`);
  which("npx") ? ok(`npx ${ver("npx", ["--version"])}`) : bad("npx missing", "comes with Node.js");
  const hf = ver("npx", [...HF, "--version"]); hf ? ok(`HyperFrames ${hf} (npx ${HF[1]}, Apache-2.0)`) : bad("HyperFrames could not start", `check the network, then: npx ${HF.join(" ")} --version`);
  const ch = findChrome(); ch ? ok(`Browser: ${browserName(ch)} — ${ch}`) : bad("No Chrome / Edge / Chromium found (needed by vox-collage check / safe / snapshot / cover and for the render)", `install Google Chrome or Microsoft Edge, or run: node "$VX" chrome  (downloads a ~100 MB headless Chrome, needs the internet), or set CHROME_PATH`);
  if (ch) {
    let b; try { b = await launch(); const okSvg = await b.evaluate(`!!document.createElementNS('http://www.w3.org/2000/svg','svg').createSVGMatrix || true`);
      okSvg ? ok("headless Chrome starts (the vox-collage scene is plain SVG: no GPU / WebGL needed; it renders 1080x1920)") : bad("headless Chrome did not answer", "set CHROME_PATH to a working Chrome / Edge"); }
    catch (e) { bad(`could not start Chrome: ${e.message.split("\n")[0]}`, "set CHROME_PATH to a working Chrome / Edge"); }
    finally { if (b) await b.close(); }
  }
  if (args.online && ep) {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "pc-doc-")), mp3 = path.join(tmp, "a.mp3"), js = path.join(tmp, "a.json");
    const r = spawnSync(ep.cmd, [...ep.pre, path.join(SCRIPTS, "edge_synth.py")], { input: JSON.stringify({ jobs: [{ voice: "th-TH-NiwatNeural", text: "ทดสอบเสียง", mp3, json: js }] }), encoding: "utf8" });
    r.status === 0 && fs.existsSync(js) ? ok(`edge-tts online: Thai voice works, ${JSON.parse(fs.readFileSync(js, "utf8")).length} word boundaries`) : bad("edge-tts online test failed", (r.stderr || "").trim().split("\n").pop());
    fs.rmSync(tmp, { recursive: true, force: true });
  }
  // which hosts this machine can reach (cloud sandboxes often allow only package registries): every ✗ names what to allow or why a step will fail
  if (args.online) {
    console.log("\nnetwork (hosts the skill talks to)");
    const hosts = [["registry.npmjs.org", "https://registry.npmjs.org/", "HyperFrames (npx)"], ["pypi.org", "https://pypi.org/simple/edge-tts/", "edge-tts install"],
      ["speech.platform.bing.com", "https://speech.platform.bing.com/", "free edge-tts voice"], ["storage.googleapis.com", "https://storage.googleapis.com/chrome-for-testing-public/", "headless Chrome download (not needed if Chrome / Edge is installed)"]];
    for (const [h, u, why] of hosts) {
      try { await fetch(u, { method: "HEAD", signal: AbortSignal.timeout(7000) }); console.log(`  ✓ ${h}  (${why})`); }
      catch (e) { console.log(`  ✗ ${h}  blocked or offline — ${why}`); }
    }
    console.log("  If a host is blocked, this environment's network-access setting must allow it (in claude.ai look under Settings → Capabilities), or run on your own computer.");
  }
  // optional AI providers: yes/no only, values are never printed. Missing keys are fine (free edge-tts is used).
  const env = loadEnv(process.cwd());
  console.log("\nproviders (optional — no key needed; see references/ai-providers.md)");
  for (const p of PROVIDERS.filter((x) => x !== "edge")) {
    const miss = KEYS[p].filter((k) => !env[k]);
    console.log(`  ${hasKeys(env, p) ? "✓" : "·"} ${p.padEnd(11)} ${KEYS[p].join(" + ")}: ${hasKeys(env, p) ? "configured" : miss.length === KEYS[p].length ? "not set" : `missing ${miss.join(", ")}`}`);
  }
  // THE IMAGE MODEL: this look is "real photo cut-outs inside a paper world". The drawn demo needs no key, but the photo look needs an image provider.
  const imgP = [["openai", ["OPENAI_API_KEY"], "OpenAI gpt-image (recommended: transparent cut-outs, low quality ≈ $0.004 per picture, estimate)"], ["gemini", ["GEMINI_API_KEY"], "Gemini image (no transparent background: needs a background remover)"], ["cloudflare", ["CLOUDFLARE_API_TOKEN", "CLOUDFLARE_ACCOUNT_ID"], "Cloudflare Workers AI (no transparent background: needs a background remover)"]];
  console.log("\nimage model (needed for the real-photo look — recommended: OpenAI gpt-image)");
  const have = imgP.filter(([, ks]) => ks.every((k) => !!env[k]));
  for (const [n, ks, why] of imgP) console.log(`  ${ks.every((k) => !!env[k]) ? "✓" : "·"} ${n.padEnd(11)} ${ks.join(" + ")}: ${ks.every((k) => !!env[k]) ? "configured" : "not set"} — ${why}`);
  if (!have.length) console.log("  ⚠ No image provider key found. The clip will use the drawn-paper fallback (icons and paper shapes only) — it works but looks flatter.\n    To get photo cut-outs: set OPENAI_API_KEY (https://platform.openai.com/api-keys), or put your own photos / free-licensed photos in assets/img/ (see references/ai-providers.md).");
  else if (!env.OPENAI_API_KEY) console.log("  · OPENAI_API_KEY is not set: other providers cannot output a transparent background; cut-outs then need a background remover step. OpenAI gpt-image is the recommended model for this look.");
  const pk = pickProvider(env);
  console.log(`  → voice provider in use: ${pk.provider}${pk.provider === "edge" ? " (free)" : " (paid, per character)"}${pk.note ? `\n    note: ${pk.note}` : env.VX_TTS ? "" : "  — set VX_TTS=elevenlabs|openai|gemini|cloudflare to change"}`);
  console.log(proHint());
  console.log(fails ? `\n${fails} problem(s) to fix.` : "\nReady. Cost per clip: $0 for the drawn-paper look (ffmpeg, HyperFrames and Chrome are free; so are edge-tts, the synthesized SFX and the music). The photo cut-out look adds your image provider's own charges (estimate: about 8–14 new pictures per 60 s clip).");
  return fails ? 1 : 0;
}
// genhaha:529e22854d2a
