// End-to-end check against a running server: script -> voice -> preview -> plan -> render -> download.
// Usage: KANG_URL=http://localhost:8787 KANG_API_KEY=dev-key node test/e2e.js
import fs from "node:fs";
const URL_ = process.env.KANG_URL || "http://localhost:8787", KEY = process.env.KANG_API_KEY || "dev-key";
const api = async (m, p, body) => { const r = await fetch(URL_ + p, { method: m, headers: { "x-api-key": KEY, "content-type": "application/json" }, body: body && JSON.stringify(body) });
  const ct = r.headers.get("content-type") || ""; const out = ct.includes("json") ? await r.json() : Buffer.from(await r.arrayBuffer());
  if (!r.ok) throw new Error(`${m} ${p} ${r.status} ${JSON.stringify(out)}`); return out; };
const script = JSON.parse(fs.readFileSync(new URL("./demo-script.json", import.meta.url)));
const { project_id } = await api("POST", "/api/projects", { title: script.title, style: "stickman", language: "th" });
console.log("project", project_id);
console.log("script", await api("PUT", `/api/projects/${project_id}/script`, script));
const v = await api("POST", `/api/projects/${project_id}/voice`, {}); console.log("voice", v.duration, "s", v.note || "");
fs.writeFileSync("/tmp/preview.png", await api("GET", `/api/projects/${project_id}/preview?t=2`)); console.log("preview -> /tmp/preview.png");
console.log("plan", (await api("POST", `/api/projects/${project_id}/plan`, {})).credit);
const { job_id } = await api("POST", `/api/projects/${project_id}/render`, { confirmed: true, music: "calm-warm-84" });
let j; do { j = await api("GET", `/api/jobs/${job_id}?wait=1`); console.log(j.state, j.step, j.progress); } while (j.state !== "done" && j.state !== "error");
if (j.state === "error") throw new Error(j.error);
console.log("page", j.page_url);
const mp4 = await fetch(j.url); console.log("mp4", mp4.status, (await mp4.arrayBuffer()).byteLength, "bytes");
