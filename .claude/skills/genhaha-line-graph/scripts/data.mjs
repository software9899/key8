// line-graph data — get REAL numbers for scene.js from open sources that need no key, or turn the user's own table into arrays. Never invent data.
//   line-graph data worldbank --country THA [--country WLD] --indicator SP.DYN.TFRT.IN --from 1960 --to 2024 [--project <dir>] [--out data/x.json]
//       World Bank Indicators API (api.worldbank.org, no key). Prints y (and compare.y for a 2nd country), the x range, the exact indicator name, lastupdated and a source line.
//   line-graph data openmeteo --lat 13.75 --lon 100.5 --year 2024 [--var precipitation_sum|temperature_2m_mean|…] [--agg sum|mean|max] [--monthly]
//       Open-Meteo historical archive (ERA5 reanalysis, no key). Daily values, or monthly with --monthly. Model estimates, not station records: say "ค่าประมาณ".
//   line-graph data csv <file.csv> [--x 0] [--y 1]     the user's own table: prints x and y arrays (header row skipped; the user must tell you where the numbers come from)
// Every command saves the raw response under <project>/data/ when run inside a project (or at --out) so the source can be checked later, and prints a ready-to-paste snippet.
import fs from "node:fs";
import path from "node:path";
import { parseArgs } from "./lib/common.mjs";

const get = async (url) => { const r = await fetch(url, { headers: { "user-agent": "genhaha-line-graph" } }); if (!r.ok) throw new Error(`${url} -> HTTP ${r.status}`); return r.json(); };
const inProject = (args) => fs.existsSync(path.resolve(String(args.project || "."), "video.json"));
const save = (args, name, obj) => {
  const f = args.out ? path.resolve(String(args.out)) : inProject(args) ? path.join(path.resolve(String(args.project || ".")), "data", name) : null;
  if (!f) return null;
  fs.mkdirSync(path.dirname(f), { recursive: true });
  fs.writeFileSync(f, JSON.stringify(obj, null, 1) + "\n"); return f;
};
const arr = (a) => `[${a.join(", ")}]`;

async function worldbank(args) {
  const ind = String(args.indicator || "");
  if (!ind) throw new Error("--indicator is required, e.g. SP.DYN.TFRT.IN (fertility), IT.NET.USER.ZS (internet users %), NY.GDP.PCAP.CD (GDP per person)");
  const countries = [].concat(args.country || "THA").map(String), from = Number(args.from || 2000), to = Number(args.to || new Date().getFullYear() - 1);
  const out = [];
  for (const c of countries) {
    const url = `https://api.worldbank.org/v2/country/${encodeURIComponent(c)}/indicator/${encodeURIComponent(ind)}?format=json&date=${from}:${to}&per_page=500`;
    const j = await get(url);
    if (!Array.isArray(j) || !Array.isArray(j[1])) throw new Error(`World Bank returned no data for ${c} / ${ind}: ${JSON.stringify(j).slice(0, 200)}`);
    const rows = j[1].map((r) => ({ year: +r.date, v: r.value })).sort((a, b) => a.year - b.year);
    out.push({ c, url, meta: j[0], name: j[1][0]?.indicator?.value, country: j[1][0]?.country?.value, rows });
    save(args, `worldbank_${c}_${ind}.json`, j);   // --out <file> is for ONE country
  }
  const years = out[0].rows.map((r) => r.year), nulls = out.flatMap((o) => o.rows.filter((r) => r.v == null).map((r) => `${o.c} ${r.year}`));
  console.log(`indicator  ${ind}: ${out[0].name}\nsource     World Bank World Development Indicators · lastupdated ${out[0].meta.lastupdated} · ${out[0].url}`);
  if (nulls.length) console.log(`✗ missing values (the chart needs a number for every x: cut the range or tell the user): ${nulls.join(", ")}`);
  console.log(`x          { from: ${years[0]}, to: ${years.at(-1)} }   (${years.length} points)`);
  out.forEach((o, i) => console.log(`${i === 0 ? "y" : "compare.y"} (${o.country || o.c})  ${arr(o.rows.map((r) => (r.v == null ? "null" : +(+r.v).toPrecision(5))))}`));
  console.log(`source line  source: "ที่มา: World Bank WDI · ${ind} · ${out.map((o) => o.country || o.c).join(" และ ")}"   (the indicator name above says what the unit is)`);
}

async function openmeteo(args) {
  const lat = Number(args.lat), lon = Number(args.lon), year = Number(args.year || new Date().getFullYear() - 1), v = String(args.var || "precipitation_sum");
  if (!isFinite(lat) || !isFinite(lon)) throw new Error("--lat and --lon are required, e.g. --lat 13.75 --lon 100.5 (Bangkok)");
  const agg = String(args.agg || (/sum/.test(v) ? "sum" : "mean"));
  const url = `https://archive-api.open-meteo.com/v1/archive?latitude=${lat}&longitude=${lon}&start_date=${year}-01-01&end_date=${year}-12-31&daily=${v}&timezone=auto`;
  const j = await get(url);
  const days = j.daily?.time || [], vals = j.daily?.[v] || [];
  if (!days.length) throw new Error(`no data: ${JSON.stringify(j).slice(0, 200)}`);
  save(args, `openmeteo_${lat}_${lon}_${year}_${v}.json`, j);
  console.log(`source     Open-Meteo Historical Weather API (ERA5 reanalysis, model estimate) · ${v} (${j.daily_units?.[v] || "?"}) · ${lat}N ${lon}E · ${year} · ${url}`);
  if (vals.some((x) => x == null)) console.log(`⚠ ${vals.filter((x) => x == null).length} missing days are skipped in the aggregate`);
  if (args.monthly) {
    const m = Array.from({ length: 12 }, () => []); days.forEach((d, i) => { if (vals[i] != null) m[+d.slice(5, 7) - 1].push(vals[i]); });
    const f = (a) => (agg === "sum" ? a.reduce((s, x) => s + x, 0) : agg === "max" ? Math.max(...a) : a.reduce((s, x) => s + x, 0) / Math.max(1, a.length));
    console.log(`x  [${Array.from({ length: 12 }, (_, i) => `"${year}-${String(i + 1).padStart(2, "0")}"`).join(", ")}]\ny  ${arr(m.map((a) => +f(a).toFixed(1)))}   (monthly ${agg})`);
  } else console.log(`x  { from: "${days[0]}", to: "${days.at(-1)}" }  (daily: ${days.length} points, too many for a clean chart: prefer --monthly)\ny  ${arr(vals.map((x) => (x == null ? "null" : x)))}`);
  console.log(`source line  source: "ที่มา: Open-Meteo (ERA5 ค่าประมาณจากแบบจำลอง) ${lat}N ${lon}E"`);
}

function csv(args) {
  const f = args._[1];
  if (!f) throw new Error("usage: line-graph data csv <file.csv> [--x 0] [--y 1]");
  const rows = fs.readFileSync(path.resolve(f), "utf8").split(/\r?\n/).filter(Boolean).map((l) => l.split(/[,;\t]/).map((c) => c.trim().replace(/^"|"$/g, "")));
  const xi = Number(args.x ?? 0), yi = Number(args.y ?? 1), body = isFinite(+rows[0][yi].replace(/,/g, "")) ? rows : rows.slice(1);
  const x = body.map((r) => r[xi]), y = body.map((r) => +r[yi].replace(/,/g, ""));
  const bad = y.map((v, i) => (isFinite(v) ? null : `row ${i + 1} "${body[i][yi]}"`)).filter(Boolean);
  if (bad.length) throw new Error(`not numbers: ${bad.join(", ")}`);
  const years = x.every((v) => /^\d{4}$/.test(v));
  console.log(`rows  ${y.length}\nx  ${years ? `{ from: ${x[0]}, to: ${x.at(-1)} }` : arr(x.map((v) => JSON.stringify(v)))}\ny  ${arr(y)}\nAsk the user where these numbers come from and write it in scene.js source: "ที่มา: …"`);
}

export async function run(argv) {
  const args = parseArgs(argv), kind = args._[0];
  if (kind === "worldbank") return worldbank(args);
  if (kind === "openmeteo") return openmeteo(args);
  if (kind === "csv") return csv(args);
  throw new Error("usage: line-graph data worldbank|openmeteo|csv … (see the header of scripts/data.mjs). No key needed; nothing is invented.");
}
// genhaha:8a12695c43f7
