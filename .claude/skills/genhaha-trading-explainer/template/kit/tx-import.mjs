// tx-import.mjs — turn the creator's own OHLC(V) file (CSV or JSON they downloaded) into the DATA-ONLY block scene.js wants.
// Offline: reads a local file, never fetches anything. Checks every row (high >= low, high >= open/close, times increasing, ...).
//   node tx-import.mjs prices.csv --source "ที่มา เช่น เว็บที่ดาวน์โหลด, 12 พ.ย. 2026" [--last 80] [--interval 1d] [--decimals 2] [--write scene.js]
//   node tx-import.mjs prices.json --cols ohlcv                       (JSON: [{date, open, high, low, close, volume}] or [[t, o, h, l, c, v]])
// CSV: a header row with any of date/time/timestamp/datetime, open, high, low, close, volume/vol (case-insensitive, any order,
// "," or ";" or tab). Without --write it prints the block; with --write scene.js it replaces the text between the markers
//   // <data>   and   // </data>   (put them inside market: { ... } once).
import fs from "node:fs";
import path from "node:path";

const argv = process.argv.slice(2), opt = {}; const files = [];
for (let i = 0; i < argv.length; i++) { if (argv[i].startsWith("--")) { const k = argv[i].slice(2); opt[k] = argv[i + 1] && !argv[i + 1].startsWith("--") ? argv[++i] : true; } else files.push(argv[i]); }
if (!files[0]) { console.error("usage: node tx-import.mjs <file.csv|file.json> [--source \"...\"] [--last N] [--interval 1d] [--decimals N] [--write scene.js]"); process.exit(2); }
if (/^[a-z]+:\/\//i.test(files[0])) { console.error("give a local file (this tool never downloads)"); process.exit(2); }
const raw = fs.readFileSync(files[0], "utf8").replace(/^﻿/, "");
const num = (v) => { if (v == null || v === "") return null; const n = Number(String(v).replace(/[,\s]/g, "")); return isFinite(n) ? n : NaN; };
let rows = [];
if (/\.json$/i.test(files[0]) || /^\s*[[{]/.test(raw)) {
  let j = JSON.parse(raw); if (!Array.isArray(j)) j = j.data || j.rows || j.candles || [];
  rows = j.map((r) => { if (Array.isArray(r)) { const hasT = r.length >= 6 || typeof r[0] === "string" || r[0] > 1e8; const o = hasT ? 1 : 0; return { t: hasT ? r[0] : null, o: num(r[o]), h: num(r[o + 1]), l: num(r[o + 2]), c: num(r[o + 3]), v: num(r[o + 4]) }; }
    const g = (...ks) => { for (const k of Object.keys(r)) if (ks.includes(k.toLowerCase())) return r[k]; return null; };
    return { t: g("date", "time", "timestamp", "datetime", "t"), o: num(g("open", "o")), h: num(g("high", "h")), l: num(g("low", "l")), c: num(g("close", "c", "adj close")), v: num(g("volume", "vol", "v")) }; });
} else {
  const lines = raw.split(/\r?\n/).filter((l) => l.trim()), sep = [",", ";", "\t"].sort((a, b) => lines[0].split(b).length - lines[0].split(a).length)[0];
  const head = lines[0].split(sep).map((h) => h.trim().toLowerCase().replace(/^"|"$/g, "")), col = (...ks) => head.findIndex((h) => ks.includes(h));
  const it = col("date", "time", "timestamp", "datetime"), io = col("open"), ih = col("high"), il = col("low"), ic = col("close", "adj close", "price"), iv = col("volume", "vol");
  if ([io, ih, il, ic].some((x) => x < 0)) { console.error(`CSV header needs open, high, low, close (got: ${head.join(", ")})`); process.exit(2); }
  rows = lines.slice(1).map((ln) => { const c = ln.split(sep).map((x) => x.trim().replace(/^"|"$/g, "")); return { t: it >= 0 ? c[it] : null, o: num(c[io]), h: num(c[ih]), l: num(c[il]), c: num(c[ic]), v: iv >= 0 ? num(c[iv]) : null }; });
}
// order oldest -> newest, drop exact duplicates, keep the last N
const tOf = (t) => (t == null ? null : typeof t === "number" ? t : Date.parse(String(t).replace(" ", "T")));
if (rows.length && rows[0].t != null && rows.length > 1 && tOf(rows[0].t) > tOf(rows[rows.length - 1].t)) rows.reverse();
const seen = new Set(); rows = rows.filter((r) => { const k = String(r.t); if (r.t != null && seen.has(k)) return false; seen.add(k); return true; });
if (opt.last) rows = rows.slice(-Number(opt.last));
const dec = opt.decimals != null ? Number(opt.decimals) : Math.min(5, Math.max(0, ...rows.slice(0, 50).map((r) => ((String(r.c).split(".")[1] || "").length))));
const fix = (x) => (x == null || isNaN(x) ? x : +x.toFixed(dec));
const bad = [];
rows.forEach((r, i) => { if (![r.o, r.h, r.l, r.c].every((x) => typeof x === "number" && isFinite(x))) bad.push(`row ${i}: open/high/low/close not numbers`);
  else { if (r.h < r.l) bad.push(`row ${i}: high < low`); if (r.h < Math.max(r.o, r.c) - 1e-9) bad.push(`row ${i}: high below open/close`); if (r.l > Math.min(r.o, r.c) + 1e-9) bad.push(`row ${i}: low above open/close`); }
  if (r.v != null && (isNaN(r.v) || r.v < 0)) bad.push(`row ${i}: bad volume`);
  if (r.t != null && !isFinite(tOf(r.t))) bad.push(`row ${i}: time "${r.t}" is not a date`);
  if (i && r.t != null && rows[i - 1].t != null && tOf(r.t) <= tOf(rows[i - 1].t)) bad.push(`row ${i}: time not increasing`); });
if (bad.length) { console.error(bad.slice(0, 12).join("\n") + (bad.length > 12 ? `\n… ${bad.length - 12} more` : "")); process.exit(1); }
const hasT = rows.some((r) => r.t != null), hasV = rows.some((r) => r.v != null);
const cols = (hasT ? "t" : "") + "ohlc" + (hasV ? "v" : "");
const tStr = (t) => (typeof t === "number" ? t : JSON.stringify(String(t)));
const body = rows.map((r) => `[${[hasT ? tStr(r.t) : null, fix(r.o), fix(r.h), fix(r.l), fix(r.c), hasV ? (r.v == null ? 0 : +(+r.v).toFixed(4)) : null].filter((x) => x !== null).join(", ")}]`);
const src = opt.source ? JSON.stringify(String(opt.source)) : "null"; // null = the chart keeps saying ข้อมูลจำลอง
const block = `    data: { source: ${src}, interval: ${JSON.stringify(String(opt.interval || "1d"))}, cols: "${cols}", rows: [\n      ${body.join(",\n      ")},\n    ] },`;
if (opt.write) { const f = path.resolve(String(opt.write)), s = fs.readFileSync(f, "utf8"), re = /(\/\/ <data>[^\n]*\n)([\s\S]*?)(\s*\/\/ <\/data>)/;
  if (!re.test(s)) { console.error(`${opt.write}: no // <data> … // </data> markers`); process.exit(2); }
  fs.writeFileSync(f, s.replace(re, (_, a, _b, c) => `${a}${block}${c}`)); console.log(`wrote ${rows.length} rows (${cols}, ${dec} decimals) into ${opt.write}`); }
else console.log(block);
if (!opt.source) console.error("note: no --source given; the chart will keep saying ข้อมูลจำลอง until data.source is filled in");
// genhaha:9a081f76eea2
