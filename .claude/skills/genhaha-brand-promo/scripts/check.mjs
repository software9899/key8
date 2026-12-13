// bp check — brand-promo rules + HyperFrames lint/layout check + phone safe-area check. Fix every error before rendering.
//   bp check [--project <dir>]
// Promo rules (warnings, exit 0): every <img src="assets/…"> exists; the user's logo is on the first and the last scene; the last scene (CTA card)
// stays ≥ 2.5 s; no emoji; no shake/confetti calls; each manifest image is used.
import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { parseArgs, projectDir, HF, loadTiming } from "./lib/common.mjs";
import { run as safe } from "./safe.mjs";

export function promoRules(root) {
  const html = fs.readFileSync(path.join(root, "index.html"), "utf8"), out = [];
  const secs = [...html.matchAll(/<section\b[^>]*\sdata-shot="([^"]+)"[^>]*>([\s\S]*?)<\/section>/g)].map((m) => ({ shot: m[1], tag: m[0].match(/<section[^>]*>/)[0], body: m[2] }));
  for (const m of html.matchAll(/<img\b[^>]*\ssrc="([^"]+)"/g)) if (!/^(https?:|data:)/.test(m[1]) && !fs.existsSync(path.join(root, m[1]))) out.push(`✗ <img src="${m[1]}"> — file is missing (bp import it, then use assets/user/<name>.<ext>)`);
  if (/<img\b[^>]*\ssrc="https?:/.test(html)) out.push("✗ an <img> loads from the internet — import the file with bp import so the render is offline-safe and the asset is the user's real file");
  let manifest = null; try { manifest = JSON.parse(fs.readFileSync(path.join(root, "assets/user/manifest.json"), "utf8")); } catch {}
  const logo = manifest?.files.find((f) => f.role === "logo");
  if (!logo) out.push("⚠ no logo imported (assets/user/manifest.json) — promo clips carry the user's real logo on the first and last scene; if the user has none, say so and use the brand name set in type");
  else if (secs.length) {
    const has = (s) => s.body.includes(logo.file);
    if (!has(secs[0])) out.push(`⚠ the logo (${logo.file}) is not on the first scene "${secs[0].shot}"`);
    if (!has(secs[secs.length - 1])) out.push(`⚠ the logo (${logo.file}) is not on the last scene "${secs[secs.length - 1].shot}"`);
  }
  const last = secs.length ? Number((secs[secs.length - 1].tag.match(/data-duration="([\d.]+)"/) || [])[1]) : 0;
  const T = loadTiming(root);
  if (T && last && last < 2.5) out.push(`⚠ the call-to-action scene lasts ${last.toFixed(1)} s — hold it ≥ 2.5 s (video.json → tail ≥ 2.6)`);
  if (manifest) for (const f of manifest.files) if (!html.includes(f.file)) out.push(`· ${f.file} is imported but not used in index.html`);
  const code = html.replace(/^\s*\/\/.*$/gm, "");
  if (/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/u.test(code)) out.push("✗ emoji in index.html — editorial look uses none");
  if (/\b(shake|confetti|sparkle)\s*\(/.test(code.replace(/const \{[^}]*\} = M;/, ""))) out.push("✗ shake / confetti in scenes — this style has none (smooth slides and fades only)");
  if (/backdrop-filter|glass/i.test(html)) out.push("✗ glassy card (backdrop-filter) — use a flat card with a hairline border");
  return out;
}

export async function run(argv) {
  const args = parseArgs(argv);
  const root = projectDir(args);
  if (!loadTiming(root)) console.log("  ⚠ no voice yet (timing.js empty) — run bp voice; timings below are placeholders");
  const rules = promoRules(root);
  for (const r of rules) console.log("  " + r);
  if (!rules.length) console.log("✓ promo rules: logo on first + last scene, assets exist, CTA held");
  const r = spawnSync("npx", [...HF, "check"], { cwd: root, stdio: "inherit" });
  const s = await safe(["--project", root]);
  if (r.status !== 0) { console.log("✗ hyperframes check failed (see above)"); return 1; }
  return rules.some((x) => x.startsWith("✗")) ? 1 : s;
}
// genhaha:5d28f9f8c6b9
