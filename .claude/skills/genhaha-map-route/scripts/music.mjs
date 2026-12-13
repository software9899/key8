// music.mjs — free background bed, procedurally generated (sine pads + soft plucks, no samples, no AI, no licence, deterministic).
//   node route.mjs music [--project <dir>] [--mood warm|calm|bright|playful|dark|none] [--level 0.12]
// Writes assets/music/bgm.wav for the length of the voice; `render` mixes it under the narration (ducks while the voice talks).
// video.json -> music: { mood: "warm", level: 0.12 }. "none" = no music. Your own licensed track: put it at assets/music/bgm.wav and set mood "file".
import fs from "node:fs";
import path from "node:path";

const SR = 44100;
const MOODS = {
  // chords as semitone offsets from the key root (midi), 1 bar each — soft sine pad + sparse pluck + very light tick
  calm:   { bpm: 84,  root: 57, prog: [[0, 4, 7, 11], [-3, 0, 4, 7], [-7, -3, 0, 4], [-5, -1, 2, 5]], pluck: 0.5, tick: 0.0 },    // A: Imaj7 vi IV V
  playful: { bpm: 96, root: 60, prog: [[0, 4, 7, 11], [-3, 0, 4, 7], [-7, -3, 0, 4], [-5, -1, 2, 5]], pluck: 1.0, tick: 0.5 },   // C: light marimba-like plucks + soft off-beat tick (the Cutout explainer default)
  warm:   { bpm: 72,  root: 53, prog: [[0, 4, 7, 11], [-5, -1, 2, 5], [-3, 0, 4, 7], [-7, -3, 0, 4]], pluck: 0.7, tick: 0.0 },   // F: slow, soft, daylight / campfire
  dark:   { bpm: 40,  root: 33, dark: true },                                                                                // A1 drone: see synthDark()
  bright: { bpm: 104, root: 55, prog: [[0, 4, 7, 11], [7, 11, 14, 17], [9, 12, 16, 19], [5, 9, 12, 16]], pluck: 0.8, tick: 0.6 }, // G
};
const hz = (m) => 440 * Math.pow(2, (m - 69) / 12);

// dark: two detuned low sines + a fifth, slow swell (~13 s), sparse low piano-like notes from A minor pentatonic (seeded, so the same every time),
// everything rising in level toward the end; a short reverb is added in ensureMusic.
function synthDark(seconds, M) {
  const n = Math.ceil(seconds * SR), out = new Float32Array(n);
  let seed = 4242; const r01 = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const scale = [0, 3, 5, 7, 10];                       // A minor pentatonic
  const notes = []; let tn = 1.6;
  while (tn < seconds - 1.5) { const deg = scale[Math.floor(r01() * scale.length)], oct = r01() < 0.3 ? 12 : 0; notes.push({ t: tn, f: hz(M.root + 24 + deg + oct), v: 0.5 + 0.5 * r01() }); tn += 2.6 + r01() * 3.6; }
  for (let i = 0; i < n; i++) {
    const t = i / SR, ramp = 0.55 + 0.45 * Math.min(1, t / Math.max(8, seconds));
    const swell = 0.55 + 0.45 * Math.sin(2 * Math.PI * t / 13 - 1.2);
    const f0 = hz(M.root), f1 = hz(M.root + 7);
    let d = (Math.sin(2 * Math.PI * f0 * t) + Math.sin(2 * Math.PI * (f0 * 1.004) * t) * 0.8 + 0.5 * Math.sin(2 * Math.PI * (f0 * 2.003) * t) + 0.35 * Math.sin(2 * Math.PI * f1 * t + 0.4 * Math.sin(2 * Math.PI * 0.11 * t))) * 0.13 * swell * ramp;
    let p = 0;
    for (const nt of notes) { const dt = t - nt.t; if (dt < 0 || dt > 6) continue; p += (Math.sin(2 * Math.PI * nt.f * t) + 0.4 * Math.sin(4 * Math.PI * nt.f * t) * Math.exp(-dt * 3) + 0.15 * Math.sin(6 * Math.PI * nt.f * t) * Math.exp(-dt * 6)) * Math.exp(-dt * 0.9) * Math.min(1, dt * 400) * 0.1 * nt.v; }
    out[i] = (d + p) * Math.max(0, Math.min(1, t / 2.5, (seconds - t) / 2.5));
  }
  return out;
}

function toWav(out) {
  const n = out.length, pcm = Buffer.alloc(n * 2);
  for (let i = 0; i < n; i++) pcm.writeInt16LE(Math.max(-32767, Math.min(32767, Math.round(out[i] * 32767))), i * 2);
  const h = Buffer.alloc(44); h.write("RIFF", 0); h.writeUInt32LE(36 + pcm.length, 4); h.write("WAVE", 8); h.write("fmt ", 12); h.writeUInt32LE(16, 16);
  h.writeUInt16LE(1, 20); h.writeUInt16LE(1, 22); h.writeUInt32LE(SR, 24); h.writeUInt32LE(SR * 2, 28); h.writeUInt16LE(2, 32); h.writeUInt16LE(16, 34); h.write("data", 36); h.writeUInt32LE(pcm.length, 40);
  return Buffer.concat([h, pcm]);
}

export function synth(mood, seconds, bpmOverride) {
  const M = MOODS[mood]; if (!M) throw new Error(`mood "${mood}" — use dark | warm | calm | bright | playful | none`);
  if (M.dark) return toWav(synthDark(seconds, M));
  const bpm = bpmOverride || M.bpm, beat = 60 / bpm, bar = beat * 4, n = Math.ceil(seconds * SR);
  const out = new Float32Array(n);
  let seed = 12345; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647) * 2 - 1;
  for (let i = 0; i < n; i++) {
    const t = i / SR, b = Math.floor(t / bar), chord = M.prog[b % M.prog.length], inBar = t - b * bar;
    // pad: sine chord, slow swell inside each bar
    const swell = Math.sin(Math.PI * Math.min(1, inBar / bar)) * 0.7 + 0.3;
    let pad = 0; for (const c of chord) pad += Math.sin(2 * Math.PI * hz(M.root + c) * t) + 0.3 * Math.sin(2 * Math.PI * hz(M.root + c + 12) * t);
    pad *= 0.07 * swell;
    // bass: sine root, one long note per bar
    const bass = Math.sin(2 * Math.PI * hz(M.root - 12 + chord[0]) * t) * Math.exp(-inBar * 0.9) * 0.28;
    // pluck: sine + soft octave on every 8th, walking up the chord
    const e8 = Math.floor(inBar / (beat / 2)), te = inBar - e8 * (beat / 2);
    const pf = hz(M.root + 12 + chord[e8 % chord.length] + (e8 > 3 ? 12 : 0));
    const pl = (Math.sin(2 * Math.PI * pf * t) + 0.25 * Math.sin(4 * Math.PI * pf * t)) * Math.exp(-te * 7) * 0.13 * M.pluck * (e8 % 2 ? 0.6 : 1);
    // light tick on the off-beats
    const tk = M.tick && e8 % 2 ? rnd() * Math.exp(-te * 90) * 0.06 * M.tick : 0;
    const fade = Math.min(1, t / 1.2, (seconds - t) / 2.0);
    out[i] = (pad + bass + pl + tk) * Math.max(0, fade);
  }
  return toWav(out);
}


export function writeBed(root, mood, seconds, ffmpeg) {
  const dir = path.join(root, "assets/music"); fs.mkdirSync(dir, { recursive: true });
  const tmp = path.join(dir, "raw.wav"), out = path.join(dir, "bgm.wav");
  fs.writeFileSync(tmp, synth(mood, Math.ceil(seconds) + 0.5));
  ffmpeg(["-i", tmp, "-af", `lowpass=f=${mood === "dark" ? 3500 : 5000},loudnorm=I=-20:TP=-3`, "-ar", "44100", "-ac", "2", out]); fs.rmSync(tmp);
  return out;
}
// genhaha:915fb0ee0889
