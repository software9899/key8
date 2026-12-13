import fs from "node:fs";
import { config } from "./config.js";

// Client for the Mac helper (mac/helper.js) used when the server runs in a container.
const token = () => { try { return fs.readFileSync(config.helperTokenFile, "utf8").trim(); } catch { return ""; } };

export async function helper(pathname, body, { timeout = 310000 } = {}) {
  const res = await fetch(config.helperUrl + pathname, {
    method: body === undefined ? "GET" : "POST",
    headers: { "content-type": "application/json", "x-helper-token": token() },
    body: body === undefined ? undefined : JSON.stringify(body),
    signal: AbortSignal.timeout(timeout),
  }).catch((e) => { throw Object.assign(new Error(`Mac helper not reachable at ${config.helperUrl} (start it with: npm run up): ${e.cause?.code || e.message}`), { status: 503 }); });
  if (!res.ok) throw Object.assign(new Error(`Mac helper ${res.status}: ${(await res.text()).slice(0, 300)}`), { status: res.status === 501 ? 501 : 502 });
  return res;
}
