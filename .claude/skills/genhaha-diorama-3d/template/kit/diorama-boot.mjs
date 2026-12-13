// diorama-boot.mjs — page start for diorama-3d: load fonts -> check SCENE (diorama-lint.mjs, the same code the skill runs in Node) -> build the film
// (diorama-kit.mjs) or paint a red "SCENE data error" card. Always calls window.__dioReady(issues) so the render waits for it and never hangs.
// SCENE is the global const written by scene.js / scenes_js: ONE statement, plain data, shots keyed by the script's shot id.
import { Diorama } from "./diorama-kit.mjs";
import { lintData, toKitScene } from "./diorama-lint.mjs";

const esc = (x) => String(x).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const txt = (p) => (typeof p === "string" ? p : `${p.path}: ${p.msg}${p.fix ? `  (fix: ${p.fix})` : ""}`);

export async function boot(tl, M) {
  const root = document.getElementById("root"), total = parseFloat(root.dataset.duration);
  const issues = { errors: [], warnings: [] };
  const card = (list) => {
    const d = document.createElement("div");
    d.id = "dioerr";
    d.style.cssText = "position:absolute;left:60px;right:60px;top:300px;z-index:200;padding:34px 38px;background:rgba(120,16,28,.97);color:#fff;font:700 34px/1.35 Kanit,sans-serif;border-radius:14px";
    d.innerHTML = `<b style="font-size:42px">SCENE data error (${list.length}) - fix scene data</b>` + list.slice(0, 4).map((p) => `<p style="margin:14px 0 0;font-weight:500;font-size:30px">${esc(txt(p).slice(0, 520))}</p>`).join("") + (list.length > 4 ? `<p style="margin:14px 0 0;font-size:28px">... and ${list.length - 4} more</p>` : "");
    root.appendChild(d);
    console.error("diorama-3d: " + list.map(txt).join("\n"));
  };
  try {
    if (document.fonts && document.fonts.load) await Promise.all(["800 72px Kanit", "800 52px Kanit", "700 40px Kanit"].map((f) => document.fonts.load(f).catch(() => {})));
    const S = typeof SCENE !== "undefined" ? SCENE : window.SCENE;   // eslint-disable-line no-undef
    if (!S) throw Object.assign(new Error("no SCENE"), { problems: ["scene data must be ONE statement: const SCENE = { set: \"pool\", cast: { … }, shots: { <shotId>: { cam: \"hero\", actors: [ … ] } } }"] });
    const caps = window.CAPTIONS || [];
    const starts = {};
    for (const s of document.querySelectorAll("section[data-shot]")) starts[s.dataset.shot] = parseFloat(s.dataset.start);
    const r = lintData(S, caps, { TT: window.TTS_TIMING || null, starts });
    issues.errors = r.errors.map(txt); issues.warnings = r.warnings.map(txt);
    r.warnings.forEach((p) => console.warn(`[diorama-3d] ${txt(p)}`));
    if (r.errors.length) throw Object.assign(new Error("invalid SCENE"), { problems: r.errors });
    window.DIO_SCENE = toKitScene(S);
    await Diorama.build(tl, window.DIO_SCENE, M);
  } catch (e) {
    const list = e.problems || ["engine error: " + (e && e.message ? e.message : e)];
    if (!issues.errors.length) issues.errors = list.map(txt);
    card(list);
    if (!tl.duration()) tl.to({}, { duration: total }, 0);
  } finally {
    tl.seek(0);
    if (window.__dioReady) window.__dioReady(issues);
  }
}
// genhaha:75737766697d
