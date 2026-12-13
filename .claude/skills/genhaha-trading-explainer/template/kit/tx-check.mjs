// tx-check.mjs — check a trading-explainer project WITHOUT rendering: runs the same validators the page runs (tx-validate.js),
// builds the model (tx-lib.js) and reports what the browser cannot know up front: image files (exist? size? pixel size?), data rows,
// fills / triggers vs the narration, lesson cards shorter than 4 s. No network.
//   node tx-check.mjs            (in the project folder)        node tx-check.mjs path/to/project
// exit 1 when there is an error.
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";

const DIR = path.resolve(process.argv[2] || ".");
const sb = { window: {}, console: { log() {}, warn() {}, error() {} }, queueMicrotask }; sb.globalThis = sb; sb.window = sb; vm.createContext(sb);
for (const f of ["timing.js", "captions.js", "tx-lib.js", "tx-chart.js", "tx-media.js", "tx-book.js", "tx-lesson.js", "tx-mascot.js", "tx-validate.js", "scene.js", "tx-kit.js"]) {
  const p = path.join(DIR, f); if (!fs.existsSync(p)) { if (f === "timing.js") continue; console.error(`missing ${f}`); process.exit(1); }
  vm.runInContext(fs.readFileSync(p, "utf8"), sb, { filename: f });
}
const S = sb.TX_SCENE, CAP = sb.CAPTIONS || [], TOTAL = (sb.TTS_TIMING && sb.TTS_TIMING.duration) || (CAP.length ? CAP[CAP.length - 1].end + 1.6 : 20);
const issues = sb.TXV.validate(S, CAP).concat(sb.TXMV.validate(S, CAP, TOTAL));

// ---- image files: exist, inside the project, size, pixel size ----
function dims(buf, ext) {
  if (ext === ".png" && buf.readUInt32BE(0) === 0x89504e47) return [buf.readUInt32BE(16), buf.readUInt32BE(20)];
  if (ext === ".jpg" || ext === ".jpeg") { let i = 2; while (i < buf.length - 9) { if (buf[i] !== 0xff) { i++; continue; } const mk = buf[i + 1], len = buf.readUInt16BE(i + 2); if (mk >= 0xc0 && mk <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(mk)) return [buf.readUInt16BE(i + 7), buf.readUInt16BE(i + 5)]; i += 2 + len; } return null; }
  if (ext === ".webp" && buf.toString("ascii", 0, 4) === "RIFF") { const kind = buf.toString("ascii", 12, 16);
    if (kind === "VP8X") return [1 + buf.readUIntLE(24, 3), 1 + buf.readUIntLE(27, 3)]; if (kind === "VP8L") { const b = buf.readUInt32LE(21); return [1 + (b & 0x3fff), 1 + ((b >> 14) & 0x3fff)]; } if (kind === "VP8 ") return [buf.readUInt16LE(26) & 0x3fff, buf.readUInt16LE(28) & 0x3fff]; }
  if (ext === ".svg") { const s = buf.toString("utf8", 0, 4000); if (/<script|xlink:href=["']https?:|href=["']https?:/i.test(s)) return "unsafe";
    const w = /\swidth=["']([\d.]+)/.exec(s), h = /\sheight=["']([\d.]+)/.exec(s), vb = /viewBox=["'][\d.\s-]+?\s([\d.]+)\s+([\d.]+)["']/.exec(s); return w && h ? [+w[1], +h[1]] : vb ? [+vb[1], +vb[2]] : null; }
  return null;
}
const imgs = new Set(); for (const e of S.events || []) if (e.type === "image") imgs.add(e.src);
for (const id in S.lessons || {}) { const c = S.lessons[id]; for (const k of ["src", "before", "after"]) if (c[k]) imgs.add(c[k]); }
const err = (p, m, f) => issues.push({ level: "error", path: p, msg: m, fix: f }), warn = (p, m, f) => issues.push({ level: "warn", path: p, msg: m, fix: f });
for (const src of imgs) { if (!sb.TXI.okPath(src)) continue; const f = path.resolve(DIR, src);
  if (!f.startsWith(DIR + path.sep)) { err(src, "outside the project folder", "copy it into assets/"); continue; }
  if (!fs.existsSync(f)) { err(src, "file not found", `put the file at ${src}`); continue; }
  const size = fs.statSync(f).size, buf = fs.readFileSync(f), d = dims(buf, path.extname(f).toLowerCase());
  if (size > 1.5 * 1024 * 1024) warn(src, `${(size / 1048576).toFixed(1)} MB (over 1.5 MB slows the render)`, "resize to <= 1600 px on the long side / compress");
  if (d === "unsafe") err(src, "SVG has a script or a remote link", "remove it (images are drawn offline)");
  else if (!d) warn(src, "could not read the picture size", "check the file is a real png / jpg / webp / svg");
  else { const [w, h] = d; if (Math.max(w, h) < 500) warn(src, `${w}x${h} px is small (blurry when shown big)`, ">= 1000 px on the long side for full-bleed"); if (Math.max(w, h) > 4096) warn(src, `${w}x${h} px is huge`, "resize to <= 2400 px"); console.log(`image ${src}: ${w}x${h} px, ${(size / 1024).toFixed(0)} KB`); } }

// ---- model + story checks ----
let model = null;
if (!issues.some((i) => i.level === "error")) { try { model = sb.TXL.build(S, CAP, TOTAL); issues.push(...sb.TXV.check(model)); } catch (e) { err("build", String(e.message || e), "fix scene.js"); } }
const E = issues.filter((i) => i.level === "error"), Wn = issues.filter((i) => i.level === "warn");
for (const i of E) console.log(`ERROR ${i.path}: ${i.msg} -> ${i.fix}`);
for (const i of Wn) console.log(`warn  ${i.path}: ${i.msg} -> ${i.fix}`);
if (model) { const mk = model.M; console.log(`market ${S.market.kind || "futures"} · ${model.barMode ? (S.market.data ? `data ${model.N} rows` : `generated ${model.N} bars`) : "guide path"} · ${model.NV} candles replayed · ${TOTAL.toFixed(2)} s`);
  for (const o of model.orderList) console.log(`  ${o.kind} ${o.id}: ${o.filled != null ? "fills " + o.filled.toFixed(2) + " s @ " + o.fillPrice : o.triggered != null ? "triggers " + o.triggered.toFixed(2) + " s @ " + o.fillPrice : o.cancelled != null ? "cancelled" : "never"}`);
  for (const p of model.positions) console.log(`  position ${p.id} ${p.side} ${p.qty} @ ${p.entry}${p.close != null ? ` closed ${p.close.toFixed(2)} s @ ${p.exit} (${p.why}) P/L ${model.pnl(p, p.exit).toFixed(2)} ${mk.L.money}` : " open"}`); }
console.log(`${E.length} error(s), ${Wn.length} warning(s)`);
process.exit(E.length ? 1 : 0);
// genhaha:9a081f76eea2
