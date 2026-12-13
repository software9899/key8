// free sfx — sound effects synthesized with ffmpeg (soft_* = clean sine/noise for editorial looks; bit_* = 8-bit; free, no samples)
// + the cue list that `free render` mixes: a whoosh on every scene cut + `sfx` cues on caption lines.
//
//   free sfx [--project <dir>]          build the sounds into <project>/assets/sfx/ and print the cue list
//   free sfx --list                     the sounds and what they are for
//   free sfx --play bit_coin            (macOS afplay / ffplay) listen to one
//
// Cue syntax on a caption line:  sfx: "bit_coin@w:<word>"  ·  "bit_zap@0.4" (s after line start)  ·  ["a", "b@w:…"]
//                                add "|L" / "|R" / "|-0.5" to pan and "*1.6" for gain:  "bit_boom@w:ฟ้า|L*1.6"
// video.json → sfx: { scene_cut: "soft_swish" | "bit_whoosh" | null, scene_cut_gain: 0.8 }
import fs from "node:fs";
import path from "node:path";
import { execFileSync, spawnSync } from "node:child_process";
import { parseArgs, projectDir, config, loadCaptions, loadTiming, ff, volumedetect, which } from "./lib/common.mjs";

const sq = (f) => `sgn(sin(2*PI*(${f})*t))`;
const chirp = (f0, f1, d) => `sgn(sin(2*PI*(${f0}*t+(${f1 - f0})*t*t/(2*${d}))))`;
const steps = (notes, len) => notes.reduceRight((acc, f, i) => (i === notes.length - 1 ? `${f}` : `if(lt(t,${((i + 1) * len).toFixed(3)}),${f},${acc})`), "");
const decay = (k) => `exp(-${k}*t)`;
const crush = (e, n = 6) => `floor((${e})*${n})/${n}`;
const noise = "(random(0)*2-1)";

export const SOUNDS = {
  bit_blip:    { d: 0.07, e: `${sq(988)}*${decay(30)}`, gain: 0.22, use: "small label / number appears" },
  bit_select:  { d: 0.16, e: `${sq(steps([660, 990], 0.06))}*${decay(12)}`, gain: 0.24, use: "tag / chip appears, a question" },
  bit_coin:    { d: 0.45, e: `${sq(steps([988, 1319], 0.07))}*${decay(6)}`, gain: 0.26, use: "a fact lands, counter hits the target" },
  bit_tick:    { d: 0.035, e: `${crush(noise, 3)}*${decay(90)}`, gain: 0.2, use: "clock tick, small step" },
  bit_beep:    { d: 0.32, e: `${sq(1245)}*lt(mod(t,0.16),0.09)`, gain: 0.18, use: "device / sensor beep" },
  bit_error:   { d: 0.42, e: `${sq(steps([196, 147], 0.2))}*0.8`, gain: 0.22, use: "wrong / myth busted (error buzz)" },
  bit_zap:     { d: 0.18, e: `${chirp(1600, 250, 0.18)}*${decay(10)}`, gain: 0.2, use: "laser, light ray, spark" },
  bit_fall:    { d: 1.3, e: `${chirp(900, 120, 1.3)}*(1-t/1.4)`, gain: 0.2, use: "falling, dropping (descending slide)" },
  bit_stretch: { d: 1.0, e: `sgn(sin(2*PI*(220*t+500*t*t)+3*sin(2*PI*18*t)))*(1-t/1.1)`, gain: 0.2, use: "stretching / wobble up" },
  bit_warp:    { d: 1.1, e: `sgn(sin(2*PI*(500*t-150*t*t)+4*sin(2*PI*7*t)))*(0.4+0.6*t)*(1.1-t)`, gain: 0.2, use: "twist, new world (re-hook)" },
  bit_boom:    { d: 1.0, e: `(${crush(noise, 4)}*0.7+0.6*${chirp(110, 35, 1.0)})*${decay(4)}`, gain: 0.32, use: "big impact / reveal" },
  bit_powerup: { d: 0.62, e: `${sq(steps([523, 659, 784, 1047, 1319, 1568], 0.09))}*(1-t/0.7)`, gain: 0.22, use: "discovery, something grows" },
  bit_chime:   { d: 0.9, e: `(${sq(steps([1047, 1319, 1568, 2093], 0.11))}*0.7+0.3*sin(2*PI*2093*t))*${decay(3)}`, gain: 0.2, use: "wonder / final reveal" },
  // soft, natural-feeling sounds for editorial / brand looks (sine tones, filtered noise) — no 8-bit character
  soft_pop:    { d: 0.14, e: `sin(2*PI*(520+900*exp(-40*t))*t)*${decay(24)}`, gain: 0.34, use: "an item appears (card, number, tag)" },
  soft_tick:   { d: 0.05, e: `sin(2*PI*1800*t)*${decay(80)}`, gain: 0.22, use: "list step, counter tick, switch" },
  soft_ding:   { d: 0.9, e: `(sin(2*PI*1318*t)*0.6+sin(2*PI*1976*t)*0.25+sin(2*PI*2637*t)*0.1)*${decay(5.5)}`, gain: 0.26, use: "a result lands, check, saved money" },
  soft_swish:  { d: 0.42, e: `${noise}*sin(PI*t/0.42)*sin(PI*t/0.42)*0.6`, gain: 0.16, use: "a scene cut, a panel sliding in" },
  soft_thud:   { d: 0.35, e: `sin(2*PI*(70+90*exp(-30*t))*t)*${decay(9)}`, gain: 0.4, use: "a heavy word or title lands" },
  bit_whoosh:  { d: 0.32, e: `${crush(noise, 5)}*sin(PI*t/0.32)*0.7`, gain: 0.12, use: "scene cut (8-bit noise sweep)" },
};

export function buildSounds(dir, names = Object.keys(SOUNDS)) {
  fs.mkdirSync(dir, { recursive: true });
  let made = 0;
  for (const name of names) {
    const s = SOUNDS[name]; if (!s) throw new Error(`unknown sound "${name}" — known: ${Object.keys(SOUNDS).join(", ")}`);
    const out = path.join(dir, `${name}.wav`);
    if (fs.existsSync(out)) continue;
    const tmp = out + ".raw.wav";
    ff(["-f", "lavfi", "-i", `aevalsrc='0.5*(${s.e})':s=44100:d=${s.d}`, "-af", `lowpass=f=7000,afade=t=out:st=${Math.max(0, s.d - 0.02).toFixed(3)}:d=0.02`, tmp]);
    const { max } = volumedetect(tmp);
    ff(["-i", tmp, "-af", `volume=${(-3 - (isFinite(max) ? max : 0)).toFixed(2)}dB`, "-ar", "44100", "-ac", "2", out]);
    fs.rmSync(tmp); made++;
  }
  return made;
}

// every cue of the project: { t, name, pan, gain, why }
export function cueList(root) {
  const cfg = config(root), caps = loadCaptions(root), T = loadTiming(root) || {}, CH = T.chars || [];
  const html = fs.readFileSync(path.join(root, "index.html"), "utf8");
  const cues = [];
  const cut = cfg.sfx && "scene_cut" in cfg.sfx ? cfg.sfx.scene_cut : "soft_swish";
  if (cut) [...html.matchAll(/<section\b[^>]*\sdata-start="([\d.]+)"/g)].map((m) => +m[1]).sort((a, b) => a - b).slice(1)
    .forEach((t) => cues.push({ t: t + 0.3, name: cut, pan: 0, gain: SOUNDS[cut].gain * (cfg.sfx?.scene_cut_gain ?? 0.8), why: "scene cut" }));
  caps.forEach((c, li) => {
    const plain = c.text.replace(/[\[\]]/g, "");
    for (const spec of [].concat(c.sfx || [])) {
      const [head, panSpec = ""] = String(spec).split("|");
      const [name, off = ""] = head.split("@");
      let t = c.start;
      if (off.startsWith("w:")) {
        const word = off.slice(2), idx = plain.indexOf(word), cps = [...plain.slice(0, Math.max(0, idx))].length, times = CH[li];
        if (idx < 0) console.warn(`  ! sfx word "${word}" not found in line ${c.key}: ${plain}`);
        t = idx < 0 ? c.start : times && times.length === [...plain].length ? times[cps] : c.start + (cps / [...plain].length) * (c.end - c.start - 0.25);
      } else t = c.start + Number(off || 0);
      const [pp, gp] = panSpec.split("*");
      const pan = !pp ? 0 : pp === "L" ? -0.7 : pp === "R" ? 0.7 : Number(pp);
      if (!SOUNDS[name]) throw new Error(`line ${c.key}: unknown sfx "${name}" (free sfx --list)`);
      cues.push({ t, name, pan, gain: SOUNDS[name].gain * Number(gp || 1), why: `${c.key} ${plain.slice(0, 28)}` });
    }
  });
  return cues.sort((a, b) => a.t - b.t);
}

export async function run(argv) {
  const args = parseArgs(argv);
  if (args.list) { for (const [n, s] of Object.entries(SOUNDS)) console.log(`${n.padEnd(12)} ${String(s.d).padStart(5)} s  ${s.use}`); return; }
  if (args.play) {
    const dir = path.join(process.cwd(), ".fs-sfx-preview"); buildSounds(dir, [args.play]);
    const f = path.join(dir, `${args.play}.wav`), pl = which("afplay") ? ["afplay", [f]] : ["ffplay", ["-autoexit", "-nodisp", f]];
    spawnSync(pl[0], pl[1], { stdio: "ignore" }); fs.rmSync(dir, { recursive: true, force: true }); return;
  }
  const root = projectDir(args);
  const cues = cueList(root);
  const made = buildSounds(path.join(root, "assets/sfx"), [...new Set(cues.map((c) => c.name))]);
  for (const c of cues) console.log(`${c.t.toFixed(2).padStart(7)} s  ${c.name.padEnd(12)}${c.pan ? ` pan ${c.pan}` : ""}  ${c.why}`);
  console.log(`✓ ${cues.length} cues · ${made} sound(s) synthesized into assets/sfx`);
}
// genhaha:a1cec595132f
