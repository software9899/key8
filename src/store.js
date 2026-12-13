// Minimal durable store: one JSON file per record, atomic writes.
// Swap for Postgres/SQLite when you outgrow a single server.
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { config } from "./config.js";

const dirs = ["token_usage", "users", "projects", "jobs", "files", "art", "sessions", "oauth_clients", "oauth_codes", "oauth_tokens", "oauth_consents", "ai_creds", "batches"].map((d) => path.join(config.dataDir, d));
dirs.forEach((d) => fs.mkdirSync(d, { recursive: true }));

export const id = (prefix) => `${prefix}_${crypto.randomBytes(9).toString("base64url")}`;
export const token = () => crypto.randomBytes(24).toString("base64url");

const file = (kind, key) => {
  if (!/^[A-Za-z0-9_\-]+$/.test(key)) throw new Error("bad id");
  return path.join(config.dataDir, kind, `${key}.json`);
};

export function get(kind, key) {
  try { return JSON.parse(fs.readFileSync(file(kind, key), "utf8")); } catch { return null; }
}
const subscribers=new Set();
export function subscribeChanges(listener){subscribers.add(listener);return ()=>subscribers.delete(listener);}
function changed(kind,rec){if(!rec?.owner)return;for(const listener of subscribers)try{listener({kind,owner:rec.owner});}catch{}}
export function put(kind, rec) {
  const f = file(kind, rec.id);
  const tmp = `${f}.${process.pid}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(rec, null, 1));
  fs.renameSync(tmp, f);
  changed(kind,rec);
  return rec;
}
export function del(kind, key) { const record=get(kind,key);try { fs.unlinkSync(file(kind, key));changed(kind,record); } catch {} }
export function list(kind, filter = () => true) {
  let names;try{names=fs.readdirSync(path.join(config.dataDir, kind));}catch(e){if(e.code==='ENOENT')return [];throw e;}
  return names
    .filter((f) => f.endsWith(".json"))
    .map((f) => { try { return JSON.parse(fs.readFileSync(path.join(config.dataDir, kind, f), "utf8")); } catch { return null; } })
    .filter((r) => r && filter(r));
}
export const projectDir = (pid) => { const d = path.join(config.dataDir, "files", "p", pid); fs.mkdirSync(d, { recursive: true }); return d; };
export const jobDir = (jid) => { const d = path.join(config.dataDir, "files", "j", jid); fs.mkdirSync(d, { recursive: true }); return d; };
