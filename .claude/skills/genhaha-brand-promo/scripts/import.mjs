// bp import — bring the user's own logo / product photos / screenshots into the project (copied, never redrawn).
//   bp import <file> [<file> …] [--name logo] [--role logo|photo] [--max 2400] [--project <dir>]
//   • copies each file into <project>/assets/user/<name>.<ext>   (--name only with a single file; otherwise the file's name, slugified)
//   • checks format (png jpg webp svg; gif/heic/pdf/tiff are refused with a conversion hint), size (≤ 10 MB) and dimensions
//   • --max N  downsizes a raster image whose longer side is above N px (default 2400) with ffmpeg; the original file is untouched
//   • prints a ready <img> line, warns about a logo that is small / a JPEG (no transparency) / extreme aspect, and suggests an accent colour
//   • records everything in assets/user/manifest.json  (bp check reads it: logo on first + last scene, files exist)
//   The first file imported with --name logo (or --role logo) is the brand logo. Never recolour or distort it; keep its aspect ratio.
import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import { execFileSync } from "node:child_process";
import { parseArgs, projectDir, ff } from "./lib/common.mjs";

const OK = new Set([".png", ".jpg", ".jpeg", ".webp", ".svg"]);
const HINT = { ".heic": "macOS: sips -s format png in.heic --out out.png · or ffmpeg -i in.heic out.png", ".heif": "macOS: sips -s format png in.heif --out out.png",
  ".pdf": "export the page as PNG (macOS Preview: File → Export, or: pdftoppm -png -r 200 in.pdf out)", ".gif": "use a still frame: ffmpeg -i in.gif -frames:v 1 out.png",
  ".tif": "ffmpeg -i in.tif out.png", ".tiff": "ffmpeg -i in.tiff out.png", ".ai": "export as SVG or PNG from Illustrator", ".eps": "export as SVG or PNG", ".bmp": "ffmpeg -i in.bmp out.png" };

// width × height without dependencies (png / jpeg / webp / svg)
export function dims(file) {
  const b = fs.readFileSync(file), ext = path.extname(file).toLowerCase();
  if (b.length > 24 && b.readUInt32BE(0) === 0x89504e47) return { w: b.readUInt32BE(16), h: b.readUInt32BE(20), alpha: [4, 6].includes(b[25]) || b.includes("tRNS") };
  if (b[0] === 0xff && b[1] === 0xd8) { let i = 2; while (i < b.length - 9) { if (b[i] !== 0xff) { i++; continue; } const m = b[i + 1]; if (m >= 0xc0 && m <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(m)) return { w: b.readUInt16BE(i + 7), h: b.readUInt16BE(i + 5), alpha: false }; i += 2 + b.readUInt16BE(i + 2); } }
  if (b.toString("ascii", 0, 4) === "RIFF" && b.toString("ascii", 8, 12) === "WEBP") {
    const k = b.toString("ascii", 12, 16);
    if (k === "VP8X") return { w: 1 + b.readUIntLE(24, 3), h: 1 + b.readUIntLE(27, 3), alpha: !!(b[20] & 0x10) };
    if (k === "VP8L") { const v = b.readUInt32LE(21); return { w: (v & 0x3fff) + 1, h: ((v >> 14) & 0x3fff) + 1, alpha: true }; }
    if (k === "VP8 ") return { w: b.readUInt16LE(26) & 0x3fff, h: b.readUInt16LE(28) & 0x3fff, alpha: false };
  }
  if (ext === ".svg") {
    const s = b.toString("utf8"), vb = s.match(/viewBox="\s*[-\d.]+[ ,]+[-\d.]+[ ,]+([\d.]+)[ ,]+([\d.]+)/), wa = s.match(/<svg[^>]*\swidth="([\d.]+)/), ha = s.match(/<svg[^>]*\sheight="([\d.]+)/);
    if (vb) return { w: +vb[1], h: +vb[2], alpha: true, vector: true };
    if (wa && ha) return { w: +wa[1], h: +ha[1], alpha: true, vector: true };
  }
  return null;
}

// a brand-colour hint: the most saturated opaque colour of a raster logo (via ffmpeg, 24×24 sample) or the most common non-grey fill of an SVG
export function accentHint(file) {
  const ext = path.extname(file).toLowerCase();
  const score = (r, g, b) => { const mx = Math.max(r, g, b), mn = Math.min(r, g, b); return mx < 40 || (mn > 235) ? 0 : (mx - mn) / (mx || 1) * (0.4 + mx / 400); };
  const hex = (r, g, b) => "#" + [r, g, b].map((x) => x.toString(16).padStart(2, "0")).join("");
  try {
    if (ext === ".svg") {
      const cols = [...fs.readFileSync(file, "utf8").matchAll(/#([0-9a-fA-F]{6})\b/g)].map((m) => m[1]);
      const best = cols.map((c) => [c, score(parseInt(c.slice(0, 2), 16), parseInt(c.slice(2, 4), 16), parseInt(c.slice(4, 6), 16))]).sort((a, b) => b[1] - a[1])[0];
      return best && best[1] > 0.25 ? "#" + best[0].toLowerCase() : null;
    }
    const raw = execFileSync("ffmpeg", ["-v", "error", "-i", file, "-vf", "scale=24:24:flags=area,format=rgba", "-f", "rawvideo", "-pix_fmt", "rgba", "-"], { maxBuffer: 1 << 20 });
    let best = null;
    for (let i = 0; i + 3 < raw.length; i += 4) { if (raw[i + 3] < 200) continue; const s = score(raw[i], raw[i + 1], raw[i + 2]); if (!best || s > best.s) best = { s, c: hex(raw[i], raw[i + 1], raw[i + 2]) }; }
    return best && best.s > 0.25 ? best.c : null;
  } catch { return null; }
}

export async function run(argv) {
  const args = parseArgs(argv);
  const files = args._;
  if (!files.length) throw new Error('usage: bp import <file> [<file> …] [--name logo] [--role logo|photo] [--max 2400] [--project <dir>]');
  if (args.name && files.length > 1) throw new Error("--name works with a single file; import the others separately");
  const root = projectDir(args), dir = path.join(root, "assets/user"), mf = path.join(dir, "manifest.json");
  fs.mkdirSync(dir, { recursive: true });
  const manifest = fs.existsSync(mf) ? JSON.parse(fs.readFileSync(mf, "utf8")) : { files: [] };
  const MAX = Number(args.max ?? 2400);
  let bad = 0;
  for (const f of files) {
    const src = path.resolve(String(f)), ext = path.extname(src).toLowerCase();
    if (!fs.existsSync(src)) { console.log(`  ✗ ${f}: file not found`); bad++; continue; }
    if (!OK.has(ext)) { console.log(`  ✗ ${path.basename(src)}: ${ext || "unknown"} is not supported (use PNG, JPEG, WebP or SVG)${HINT[ext] ? ` — ${HINT[ext]}` : ""}`); bad++; continue; }
    const mb = fs.statSync(src).size / 1e6;
    if (mb > 10) { console.log(`  ✗ ${path.basename(src)}: ${mb.toFixed(1)} MB — over 10 MB; export a smaller copy (≤ 2400 px on the long side)`); bad++; continue; }
    const name = String(args.name || path.basename(src, ext)).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "image";
    const role = String(args.role || (name === "logo" || /^logo-/.test(name) ? "logo" : "photo"));
    let d = dims(src);
    if (!d) { console.log(`  ✗ ${path.basename(src)}: not a readable image (corrupt, or the extension does not match the content)`); bad++; continue; }
    const out = path.join(dir, `${name}${ext === ".jpeg" ? ".jpg" : ext}`);
    let resized = false;
    if (!d.vector && Math.max(d.w, d.h) > MAX) {   // shrink with ffmpeg (keeps the format); the user's file is not touched
      const long = d.w >= d.h ? `scale=${MAX}:-2` : `scale=-2:${MAX}`;
      ff(["-i", src, "-vf", long, ...(ext === ".png" ? [] : ["-q:v", "2"]), out]);
      d = dims(out); resized = true;
    } else fs.copyFileSync(src, out);
    for (const o of manifest.files.filter((x) => x.name === name && x.file !== `assets/user/${path.basename(out)}`)) fs.rmSync(path.join(root, o.file), { force: true });   // same name, other extension: replace
    const rel = `assets/user/${path.basename(out)}`, bytes = fs.statSync(out).size;
    const warn = [];
    if (role === "logo") {
      if (!d.vector && d.w < 400) warn.push(`logo is only ${d.w} px wide — it will look soft above ~${d.w} px on screen; ask for a bigger file or an SVG`);
      if (/\.jpe?g$/.test(out)) warn.push("a JPEG logo has no transparent background — on a coloured page it shows a white box; ask for a PNG/SVG with transparency, or keep the page white behind it");
      else if (!d.alpha) warn.push("this PNG seems to have no transparency; check it on the page colour");
    }
    if (d.w / d.h > 6 || d.h / d.w > 6) warn.push(`extreme aspect ratio ${d.w}×${d.h}; keep it undistorted (use width only)`);
    const entry = { name, file: rel, role, width: d.w, height: d.h, bytes, vector: !!d.vector, transparent: !!d.alpha, source: path.basename(src) };
    const accent = role === "logo" ? accentHint(out) : null; if (accent) entry.accent_hint = accent;
    manifest.files = manifest.files.filter((x) => x.name !== name).concat(entry);
    console.log(`  ✓ ${rel}  ${d.w}×${d.h}${d.vector ? " (vector)" : ""}  ${(bytes / 1024).toFixed(0)} KB${resized ? `  (shrunk to ${MAX} px, original untouched)` : ""}${d.alpha ? "  transparent" : ""}`);
    const wDefault = role === "logo" ? Math.min(360, Math.round(d.w)) : 700;
    console.log(`      <img class="asset" id="${name}" src="${rel}" style="left:…px;top:…px;width:${wDefault}px">   (aspect ${(d.w / d.h).toFixed(2)} — set width only, never both)`);
    if (accent) console.log(`      brand colour hint from the logo: ${accent}  (confirm with the user before using it as --accent)`);
    for (const w of warn) console.log(`      ! ${w}`);
  }
  fs.writeFileSync(mf, JSON.stringify(manifest, null, 2) + "\n");
  if (!manifest.files.some((x) => x.role === "logo")) console.log("  · no logo imported yet — the first and last scene need the user's real logo (bp import <file> --name logo)");
  return bad ? 1 : 0;
}
// genhaha:5d28f9f8c6b9
