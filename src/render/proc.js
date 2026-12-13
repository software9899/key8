import { spawn } from "node:child_process";
import { config } from "../config.js";

export function run(cmd, args, { input, timeout = 15 * 60e3, captureStderr = false } = {}) {
  return new Promise((resolve, reject) => {
    const p = spawn(cmd, args, { stdio: ["pipe", "pipe", "pipe"] });
    let out = "", err = "";
    const timer = setTimeout(() => { p.kill('SIGKILL'); reject(new Error(`${cmd} timed out`)); }, timeout);
    p.stdout.on("data", (d) => (out += d));
    p.stderr.on("data", (d) => { err = (err + d).slice(-2 * 1024 * 1024); });
    p.on("error", e => { clearTimeout(timer); reject(e); });
    p.on("close", (code) => { clearTimeout(timer); code === 0 ? resolve(captureStderr ? out + err : out) : reject(new Error(`${cmd} exited ${code}: ${err.slice(-600)}`)); });
    if (input) p.stdin.end(input); else p.stdin.end();
  });
}

export async function probeDuration(file) {
  const out = await run(config.ffprobe, ["-v", "error", "-show_entries", "format=duration", "-of", "default=nw=1:nk=1", file]);
  return Number(out.trim());
}
