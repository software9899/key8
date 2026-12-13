// cinematic-wall photos — real archive photos from Wikimedia Commons, with their licence and credit (free, no key).
//   cinematic-wall photos search "emu war 1932" [--limit 12]          list matches: [free]/[NOT FREE], size, licence, author, date, description
//   cinematic-wall photos category "Category:Emu War" [--limit 40]    files of a Commons category (open the category of a good hit)
//   cinematic-wall photos get "File:Lewis Gun during Emu War.jpg" --as lewis-gun [--project <dir>]
//        → assets/photos/lewis-gun.jpg (max 2000 px) + a row in assets/photos/CREDITS.md; then use src: "assets/photos/lewis-gun.jpg" in scene.js
// Only public domain, CC0, CC BY and CC BY-SA are downloaded (anything else is refused). Put the credits from CREDITS.md in the post description.
// Your own photos: just copy them into assets/photos/ (you own the rights question). AI pictures may illustrate, never stand in as evidence of a real event or person.
// Search tips: Commons matches file names and descriptions, so search the archive's own words ("first flight 1903", "Joconde 1911"), then list the category of a good hit.
// Logic ported from cinematic-skill scripts/fetch_commons.py (MIT, github.com/Moh4696/cinematic-skill).
import fs from "node:fs";
import path from "node:path";
import { parseArgs, projectDir } from "./lib/common.mjs";

const API = "https://commons.wikimedia.org/w/api.php";
const UA = "genhaha-cinematic-wall/1.0 (video skill; https://videos.genhaha.com)";
const FREE = /public domain|^pd\b|^pd-|cc0|cc[- ]by(?!.*\bnc\b)(?!.*\bnd\b)/i;
const text = (v) => String(v || "").replace(/<[^>]+>/g, "").replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#039;/g, "'").replace(/\s+/g, " ").trim();

async function api(params) {
  const u = API + "?" + new URLSearchParams({ ...params, format: "json", formatversion: "2", origin: "*" });
  for (let i = 0; i < 4; i++) {
    const r = await fetch(u, { headers: { "User-Agent": UA } }).catch(() => null);
    if (r && r.ok) return r.json();
    await new Promise((res) => setTimeout(res, 1500 * (i + 1)));
  }
  throw new Error("Wikimedia Commons did not answer (check the internet connection)");
}
const INFO = { prop: "imageinfo", iiprop: "url|size|extmetadata", iiurlwidth: "2000" };
function info(p) {
  const ii = (p.imageinfo || [])[0] || {}, m = ii.extmetadata || {};
  const lic = text(m.LicenseShortName?.value) || text(m.License?.value);
  return { title: p.title, w: ii.width, h: ii.height, url: ii.thumburl || ii.url, page: ii.descriptionurl, license: lic, free: FREE.test(lic),
           author: text(m.Artist?.value).replace(/^(.+?)\1$/, "$1").slice(0, 80) || "unknown", date: text(m.DateTimeOriginal?.value).replace(/date QS:.*$/, "").slice(0, 30), desc: text(m.ImageDescription?.value).slice(0, 140) };
}
const show = (list) => { for (const f of list) console.log(`[${f.free ? "free    " : "NOT FREE"}] ${f.title}\n           ${f.w}x${f.h}  ${f.license || "?"}  ${f.author}  ${f.date}\n           ${f.desc}`); if (!list.length) console.log("no images found — try the archive's own words, another language, or a category"); };

export async function run(argv) {
  const args = parseArgs(argv), [sub, q] = args._;
  if (sub === "search") {
    if (!q) throw new Error('usage: cinematic-wall photos search "words" [--limit 12]');
    const j = await api({ action: "query", generator: "search", gsrsearch: `filetype:bitmap ${q}`, gsrnamespace: "6", gsrlimit: String(args.limit || 12), ...INFO });
    show((j.query?.pages || []).sort((a, b) => a.index - b.index).map(info)); return 0;
  }
  if (sub === "category") {
    if (!q) throw new Error('usage: cinematic-wall photos category "Category:…" [--limit 40]');
    const j = await api({ action: "query", generator: "categorymembers", gcmtitle: q.startsWith("Category:") ? q : `Category:${q}`, gcmtype: "file", gcmlimit: String(args.limit || 40), ...INFO });
    show((j.query?.pages || []).map(info)); return 0;
  }
  if (sub === "get") {
    if (!q || !args.as) throw new Error('usage: cinematic-wall photos get "File:…jpg" --as <name> [--project <dir>]');
    const root = projectDir(args), name = String(args.as).toLowerCase().replace(/[^a-z0-9-]+/g, "-");
    const j = await api({ action: "query", titles: q.startsWith("File:") ? q : `File:${q}`, ...INFO });
    const p = (j.query?.pages || [])[0];
    if (!p || p.missing) throw new Error(`not found on Commons: ${q}`);
    const f = info(p);
    if (!f.free && !args["allow-nonfree"]) throw new Error(`refused: licence "${f.license || "unknown"}" is not public domain / CC0 / CC BY / CC BY-SA (${f.page})`);
    const r = await fetch(f.url, { headers: { "User-Agent": UA } });
    if (!r.ok) throw new Error(`download failed (${r.status}): ${f.url}`);
    const buf = Buffer.from(await r.arrayBuffer()), ext = /png$/i.test(f.url) ? "png" : "jpg";
    const dir = path.join(root, "assets/photos"); fs.mkdirSync(dir, { recursive: true });
    const out = path.join(dir, `${name}.${ext}`); fs.writeFileSync(out, buf);
    const cred = path.join(dir, "CREDITS.md");
    if (!fs.existsSync(cred)) fs.writeFileSync(cred, "# Photo credits (paste into the post description)\n\n| file | what | author | licence | source |\n|---|---|---|---|---|\n");
    const rows = fs.readFileSync(cred, "utf8").split("\n").filter((l) => !l.startsWith(`| ${name}.${ext} |`));
    rows.splice(rows.length - 1, 0, `| ${name}.${ext} | ${(f.desc || f.title).replace(/\|/g, "/").slice(0, 90)} | ${f.author.replace(/\|/g, "/")} | ${f.license} | ${f.page} |`);
    fs.writeFileSync(cred, rows.join("\n").replace(/\n*$/, "\n"));
    console.log(`✓ assets/photos/${name}.${ext} (${(buf.length / 1024).toFixed(0)} KB, ${f.license}, ${f.author}) — use src: "assets/photos/${name}.${ext}" · credit added to assets/photos/CREDITS.md`);
    return 0;
  }
  throw new Error('usage: cinematic-wall photos search "words" | category "Category:…" | get "File:…" --as <name>');
}
// genhaha:88aa269c9c45
