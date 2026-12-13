// Generates two original, royalty-free background loops with ffmpeg (no samples, no third-party audio),
// so the server has music out of the box. Replace or add your own licensed tracks in music/tracks.json.
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { config } from "../src/config.js";

fs.mkdirSync(config.musicDir, { recursive: true });
const hz = (n) => 440 * Math.pow(2, (n - 69) / 12);
function track(id, bpm, chords, moods) {
  const beat = 60 / bpm, bar = beat * 4, len = bar * chords.length;
  // soft pad: each chord = 3 sine voices with a slow attack/decay inside its bar; plus a gentle pluck on every beat
  const pad = chords.map((ch, i) => ch.map((n) => `between(mod(t,${len}),${i * bar},${(i + 1) * bar})*sin(2*PI*${hz(n).toFixed(3)}*t)*0.07*sin(PI*(mod(t,${len})-${i * bar})/${bar})`).join("+")).join("+");
  const pluck = chords.map((ch, i) => `between(mod(t,${len}),${i * bar},${(i + 1) * bar})*sin(2*PI*${hz(ch[2] + 12).toFixed(3)}*t)*0.05*exp(-6*mod(t,${beat}))`).join("+");
  const out = path.join(config.musicDir, `${id}.m4a`);
  execFileSync(config.ffmpeg, ["-y", "-loglevel", "error", "-f", "lavfi", "-i", `aevalsrc='${pad}+${pluck}':s=44100:d=${len.toFixed(2)}`,
    "-af", "aecho=0.8:0.6:180:0.25,lowpass=f=3500,afade=t=in:d=0.05", "-ac", "2", "-c:a", "aac", "-b:a", "128k", out]);
  return { id, file: `${id}.m4a`, moods, bpm, seconds: Math.round(len) };
}
const tracks = [
  track("calm-warm-84", 84, [[57, 60, 64], [53, 57, 60], [55, 59, 62], [52, 55, 59]], ["calm", "warm", "explainer"]),
  track("playful-light-108", 108, [[60, 64, 67], [57, 60, 64], [62, 65, 69], [55, 59, 62]], ["playful", "happy", "light"]),
];
fs.writeFileSync(path.join(config.musicDir, "tracks.json"), JSON.stringify(tracks, null, 1));
console.log("music ready:", tracks.map((t) => t.id).join(", "));
