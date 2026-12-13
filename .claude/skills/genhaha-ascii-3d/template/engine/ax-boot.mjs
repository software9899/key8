// ax-boot.mjs — ascii-3d page start: load fonts → check SCENE (ax-validate.js) → build the film (ax-kit.mjs) or show a red error card.
// Always resolves the HyperFrames ready signal (window.__axReady).
import { AX } from "./ax-kit.mjs";

const esc = (x) => String(x).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
export async function boot(tl) {
  const root = document.getElementById("root"), total = parseFloat(root.dataset.duration);
  const showProblems = (list) => {
    const d = document.createElement("div"); d.id = "axerr";
    d.innerHTML = `<b>SCENE data error (${list.length}) - fix scene.js</b>` + list.slice(0, 4).map((p) => typeof p === "string" ? `<p>${esc(p.slice(0, 520))}</p>` : `<p>${esc(p.path)}: ${esc(p.msg)}<i>fix: ${esc(String(p.fix || "").slice(0, 400))}</i></p>`).join("") + (list.length > 4 ? `<p>… and ${list.length - 4} more</p>` : "");
    root.appendChild(d);
    console.error("ascii-3d: " + list.map((p) => (typeof p === "string" ? p : `${p.path}: ${p.msg} (fix: ${p.fix})`)).join("\n"));
  };
  try {
    const probe = document.createElement("div"); probe.id = "ax-probe"; probe.innerHTML = "ทดสอบ <b>Aa0@#%</b>"; root.appendChild(probe);
    if (document.fonts && document.fonts.load) await Promise.all(["700 40px 'IBM Plex Sans Thai'", "600 40px 'IBM Plex Sans Thai'", "500 40px 'IBM Plex Sans Thai'", "700 20px 'JetBrains Mono'", "400 20px 'JetBrains Mono'"].map((f) => document.fonts.load(f, "ทดสอบ Aa0@#%")).map((p) => p.catch(() => null)));
    // SCENE is a global const from the scene script window.SCENE is accepted too
    const S = typeof SCENE !== "undefined" ? SCENE : window.SCENE;   // eslint-disable-line no-undef
    if (!S) throw Object.assign(new Error("no SCENE"), { problems: ["scene.js must be exactly one statement: const SCENE = { look: { palette: \"green\" }, shots: { <shotId>: { set: \"space\", objects: [] } } };" + (window.__sceneError ? " JavaScript error: " + window.__sceneError : "")] });
    const caps = window.CAPTIONS || [], ids = [...document.querySelectorAll("section[data-shot]")].map((s) => s.dataset.shot);
    const issues = window.AXV.validate(S, caps, ids), errs = issues.filter((p) => p.level === "error");
    window.__AX_VALIDATION = issues;
    issues.filter((p) => p.level !== "error").forEach((p) => console.warn(`[ascii-3d] ${p.path}: ${p.msg} (fix: ${p.fix})`));
    if (errs.length) throw Object.assign(new Error("invalid SCENE"), { problems: errs });
    await AX.build(tl, window.AXV.expand(S, ids, caps));
  } catch (e) {
    showProblems(e.problems || ["engine error: " + (e && e.message ? e.message : e)]);
    if (!tl.duration()) tl.to({}, { duration: total }, 0);
  } finally {
    tl.seek(0);
    if (window.__axReady) window.__axReady();
  }
}
// genhaha:7522acb5ce63
