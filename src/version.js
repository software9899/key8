import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { fileURLToPath } from "node:url";

// Version = package.json version + a short hash of the app's own source files.
// The same function runs in the container (code baked into the image) and in the Mac helper
// (code on disk), so comparing the two tells whether the running container is out of date.
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const PARTS = ["package.json", "package-lock.json", "Dockerfile", "src", "kit", "web", "scripts"];

function files(rel) {
  const abs = path.join(ROOT, rel);
  let st; try { st = fs.statSync(abs); } catch { return []; }
  if (st.isFile()) return [rel];
  return fs.readdirSync(abs).sort().flatMap((n) => (n.startsWith(".") ? [] : files(path.join(rel, n))));
}

export function sourceBuild(root = ROOT) {
  const h = crypto.createHash("sha1");
  for (const rel of PARTS.flatMap(files)) { h.update(rel.split(path.sep).join("/")); h.update("\0"); h.update(fs.readFileSync(path.join(root, rel))); h.update("\0"); }
  return h.digest("hex").slice(0, 7);
}

export const appVersion = JSON.parse(fs.readFileSync(path.join(ROOT, "package.json"), "utf8")).version;
