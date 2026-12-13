// free music — optional free background bed: a simple procedurally generated chiptune loop (triangle bass, pulse arpeggio,
// soft noise hats), written as assets/music/bgm.wav for the length of the voice. No samples, no AI, deterministic.
// `free render` mixes it under the voice at video.json → music.level (default 0.10) with ducking while the narrator talks.
//
//   free music [--project <dir>] [--mood calm|bright|tense|none] [--bpm 104] [--seconds 60]
//   video.json → music: { mood: "calm" | "bright" | "tense" | "none", level: 0.10, bpm?: 104 }
// Prefer "none" when unsure: a quiet clip beats a distracting loop. Your own licensed track: put it at assets/music/bgm.wav
// (or .mp3) and set music.mood to "file".
import fs from "node:fs";
import path from "node:path";
import { parseArgs, projectDir, config, loadTiming, ff } from "./lib/common.mjs";

const SR = 44100;
const MOODS = {
  // chords as semitone offsets from the key root (midi), 1 bar each
  calm:   { bpm: 96,  root: 57, prog: [[0, 4, 7], [-3, 0, 4], [-7, -3, 0], [-5, -1, 2]], duty: 0.25, hats: 0.35, kick: 0.0 },   // A: I vi IV V
  bright: { bpm: 116, root: 55, prog: [[0, 4, 7], [7, 11, 14], [9, 12, 16], [5, 9, 12]], duty: 0.125, hats: 0.6, kick: 0.5 },  // G: I V vi IV
  tense:  { bpm: 128, root: 57, prog: [[0, 3, 7], [-4, 0, 3], [-2, 2, 5], [-5, -2, 2]], duty: 0.25, hats: 0.7, kick: 0.7 },   // Am: i VI VII v
};
const hz = (m) => 440 * Math.pow(2, (m - 69) / 12);

export function synth(mood, seconds, bpmOverride) {
  const M = MOODS[mood]; if (!M) throw new Error(`mood "${mood}" — use calm | bright | tense | none`);
  const bpm = bpmOverride || M.bpm, beat = 60 / bpm, bar = beat * 4, n = Math.ceil(seconds * SR);
  const out = new Float32Array(n);
  let seed = 12345; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647) * 2 - 1;
  for (let i = 0; i < n; i++) {
    const t = i / SR, b = Math.floor(t / bar), chord = M.prog[b % M.prog.length], inBar = t - b * bar;
    // bass: triangle, root on 8ths, octave jump on the off 8th
    const e8 = Math.floor(inBar / (beat / 2)), tb = inBar - e8 * (beat / 2);
    const bf = hz(M.root - 12 + chord[0] + (e8 % 2 ? 12 : 0)), ph = (t * bf) % 1;
    const bass = (4 * Math.abs(ph - 0.5) - 1) * Math.exp(-tb * 5) * 0.55;
    // arpeggio: pulse wave, chord tones up an octave on 16ths
    const s16 = Math.floor(inBar / (beat / 4)), ta = inBar - s16 * (beat / 4);
    const af = hz(M.root + 12 + chord[s16 % 3] + (Math.floor(s16 / 3) % 2 ? 12 : 0));
    const arp = ((t * af) % 1 < M.duty ? 1 : -1) * Math.exp(-ta * 14) * 0.16;
    // hats on the off-beat 8ths, kick on beats 1 and 3
    const hat = e8 % 2 ? rnd() * Math.exp(-tb * 60) * 0.12 * M.hats : 0;
    const tk = inBar % (beat * 2), kick = M.kick ? Math.sin(2 * Math.PI * (55 * tk + 60 * (1 - Math.exp(-tk * 30)) / 30)) * Math.exp(-tk * 9) * 0.5 * M.kick : 0;
    const fade = Math.min(1, t / 0.6, (seconds - t) / 2.0);
    out[i] = (bass + arp + hat + kick) * Math.max(0, fade) * 0.8;
  }
  const pcm = Buffer.alloc(n * 2);
  for (let i = 0; i < n; i++) pcm.writeInt16LE(Math.max(-32767, Math.min(32767, Math.round(out[i] * 32767))), i * 2);
  const h = Buffer.alloc(44); h.write("RIFF", 0); h.writeUInt32LE(36 + pcm.length, 4); h.write("WAVE", 8); h.write("fmt ", 12); h.writeUInt32LE(16, 16);
  h.writeUInt16LE(1, 20); h.writeUInt16LE(1, 22); h.writeUInt32LE(SR, 24); h.writeUInt32LE(SR * 2, 28); h.writeUInt16LE(2, 32); h.writeUInt16LE(16, 34); h.write("data", 36); h.writeUInt32LE(pcm.length, 40);
  return Buffer.concat([h, pcm]);
}

// path of the bed to mix, building it if needed (null = no music)
export function ensureMusic(root, { force = false } = {}) {
  const cfg = config(root), mood = cfg.music?.mood || "none";
  const dir = path.join(root, "assets/music");
  if (mood === "none") return null;
  if (mood === "file") { const f = ["bgm.wav", "bgm.mp3"].map((x) => path.join(dir, x)).find((x) => fs.existsSync(x)); if (!f) throw new Error("music.mood is \"file\" but assets/music/bgm.wav|mp3 is missing"); return f; }
  const T = loadTiming(root); if (!T) throw new Error("run free voice first (music follows the voice length)");
  const f = path.join(dir, `bgm-${mood}-${cfg.music?.bpm || MOODS[mood]?.bpm}-${Math.ceil(T.duration)}.wav`);
  if (!fs.existsSync(f) || force) {
    fs.mkdirSync(dir, { recursive: true });
    for (const old of fs.readdirSync(dir)) if (/^bgm-.*\.wav$/.test(old)) fs.rmSync(path.join(dir, old));
    const tmp = f + ".raw.wav"; fs.writeFileSync(tmp, synth(mood, Math.ceil(T.duration) + 0.5, cfg.music?.bpm));
    ff(["-i", tmp, "-af", "lowpass=f=6000,loudnorm=I=-20:TP=-3", "-ar", "44100", "-ac", "2", f]); fs.rmSync(tmp);
  }
  return f;
}

export async function run(argv) {
  const args = parseArgs(argv);
  const root = projectDir(args), cfgFile = path.join(root, "video.json"), cfg = config(root);
  if (args.mood) { cfg.music = { ...(cfg.music || {}), mood: String(args.mood) }; if (args.bpm) cfg.music.bpm = Number(args.bpm); fs.writeFileSync(cfgFile, JSON.stringify(cfg, null, 2) + "\n"); }
  const f = ensureMusic(root, { force: true });
  console.log(f ? `✓ ${path.relative(root, f)} · mood ${cfg.music.mood} · mixed at level ${cfg.music?.level ?? 0.1} by free render` : "music: none (set --mood calm|bright|tense)");
}
// genhaha:a1cec595132f
