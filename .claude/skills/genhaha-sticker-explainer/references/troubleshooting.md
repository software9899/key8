# Troubleshooting

Run `node "$XS" doctor` first (add `--online` to test edge-tts and which hosts are reachable).

## Red "SCENE data error" card / empty sheet / "scene not ready"
- The scene is a plain 2D canvas + GSAP clock: no GPU or WebGL is needed. `node "$XS" lint` (also run by `check` and `sync`) prints every named error with the path (`shots.s2.items[1].icon`), what is wrong, a "did you mean" and the valid values.
- `node "$XS" catalog` lists every sheet, layout, icon, tint, shape, motion, exit and tone name.
- Every shot id in `scene.js` needs a chunk in `captions.js` and a `<section id="sc-<id>" data-shot="<id>">` in `index.html`: run `node "$XS" sync` after adding or removing shots.
- `scene.js` must be ONE assignment `window.ST_SCENE = { ... }` of plain data: no functions, no variables, no `Math.random`.
- A sticker that never shows: its time `"@key:word"` names a word that is not in the line (named error), or `at` is later than the shot.
- `"x" is not used by layout hero (ignored)` (warning): the field belongs to another layout; the message lists the real keys. Layouts and their fields: `references/sticker-explainer-craft.md`.

## Text outside the safe area / overlap (errors from `check` and `safe`)
- Text only inside y 250-1520, nothing right of x 960 below y 900, and nothing in the subtitle lane (text stays above y 1340). The numbers are computed from the same layout the page draws, so the error names the box ("title" y 1378).
- Fix with a shorter title (about 22 Thai characters), fewer checklist rows, or `dy: -60` on the shot. A title shrunk below about 70 % gives a warning: shorten it.
- Thai has no spaces: put a space between phrases in long `text`, so lines wrap between words.

## Timing
- A shot under 2.5 s on screen (warning): lengthen the sentence (40-65 Thai characters) or merge two shots. Steps of 3-5 s read best.
- A timer counts up faster than real time (it must finish before the shot ends). Say so in `sub`.
- The cover frame (`cover --at 2.4`) must be taken after the cover sticker is placed and before the first step starts; after `voice` the shot times move, so check `renders/cover.jpg`.

## Voice (edge-tts)
- `edge-tts failed ... No audio was received`: the free Microsoft service throttles bursts or blocks the network. The script retries missing lines up to 3 times with pauses; run `voice` once more after a minute.
- English text with a Thai voice (or the reverse) gives silence or this same error: set `video.json -> voice.voice` and `voice.language` to match the captions, and `<html lang>`.
- `no <section data-shot="x">` / `no caption for shot "x"`: every shot id in captions.js needs a `<section id="sc-x" data-shot="x">` in index.html, in the same order (`sync`).

## HyperFrames / Chrome
- `render` needs Chrome, Edge or Chromium (or HyperFrames' own headless shell). None found: `node "$XS" chrome` (about 100 MB download) or set `CHROME_PATH`.
- `audio_src_not_found assets/voice/voiceover.wav`: run `voice` first (or `sync --silent` for a silent clip).
- `check` hides HyperFrames' routine warnings (caption cross-fade overlap, nested #stage / #captions) and contrast notes. `check --verbose` shows them all.
- The first run downloads HyperFrames through `npx` (internet once, then cached).

## Render time
- Measured on an Apple-silicon Mac (macOS only): a 30 s clip = about 8 s check + 28 s render + 5 s mix (about 1 s of render per second of video, 1.5 s with check and mix).

## Sound
- Everything is synthesized by ffmpeg / JS (no samples). `node "$XS" sfx --list` names every sound; a soft `pop` plays when each step is placed (`video.json -> sfx.scene_cut`, set it to `null` for none).
- The final has no audio? `render` warns when the mean level is below -60 dB; check `music.mood` and the voice step.

## Other systems
- Only macOS was tested. Windows and Linux are untested here; on Windows use `node "%XS%" ...` and `npx` is started through the shell automatically (`winfix.mjs`).
<!-- genhaha:51a2907c7c1c -->
