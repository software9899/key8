# Troubleshooting

Run `node "$PPL" doctor` first (add `--online` to test edge-tts and which hosts are reachable).

## Red "SCENE data error" card / blank paper / "scene not ready"
- The scene is a plain 2D canvas + GSAP clock: no GPU or WebGL is needed. `node "$PPL" lint` (also run by `check` and `sync`) prints every named error with the path (`shots.e2.items[3].draw`), what is wrong, the valid names and a one-line fix. The page shows a red card (and plots nothing) until the list is empty.
- `node "$PPL" catalog` lists every drawing, pen, paper, fill, camera name with its parameters.
- Every shot id in `scene.js` needs a chunk in `captions.js` and a `<section id="sc-<id>" data-shot="<id>">` in `index.html`: run `node "$PPL" sync` after adding or removing shots.
- `scene.js` must be ONE assignment `window.PP_SCENE = { ... }` of plain data: no functions, no variables, no `Math.random`.
- Items missing in a shot: a time such as `"@e1:คำ"` whose word is not in the line (named error), or an `at` later than the shot. Times are seconds from the shot start; `"@key"` / `"end-0.5"` are resolved for you.
- `option "xyz" is not read by ...` (warning): a typo in an option name; the message names the real one.
- Page warning `shot e2: items 1-3 have 0.2 s to plot`: the next timed item starts almost at once, so the pen must move very fast. Give the shot more time (longer line), move the `at` word earlier, or drop an item.

## What the viewer sees of the machine
- `machine: "full"` (default) shows the gantry rail, the head and the pen; `"pen"` only the pen; `"none"` no machine at all (lines just appear). Set it at the top of `scene.js`, next to `paper`. A clip that should look like a plain hand-drawn animation: `machine: "none"`.

## Fonts and Thai text
- Plotted Thai is the outline of IBM Plex Sans Thai Bold (embedded in `pp-font.js`, SIL OFL) read by opentype.js; subtitles use the same family from `fonts/` (local). There are no emoji in the plotter font: they are rejected by `lint`.
- A subtitle line longer than about 26 Thai characters is split into phrases; give `lines.<key>.cap` the phrases you want, with `["shown", "as spoken"]` for digits.
- Safe area failures (`check` / `safe`): plotted text and charts must stay in y 250-1520, nothing right of x 960 below y 900; plotted text is best above y 1320 because the subtitle owns y 1360-1500.

## Voice (edge-tts)
- `edge-tts failed ... No audio was received`: the free Microsoft service throttles bursts or blocks the network. The script retries missing lines up to 3 times with pauses; run `voice` once more after a minute (finished lines are cached). If it keeps failing, use a provider key (`references/ai-providers.md`), make a silent clip (`new <slug> --silent`, or `sync --silent`), or run on your own computer. Do not loop.
- English text with a Thai voice (or the reverse) gives silence or this same error: set `video.json -> voice.voice` and `voice.language` to match the captions, and `<html lang>`.
- `no <section data-shot="x">` / `no caption for shot "x"`: every shot id in captions.js needs a `<section id="sc-x" data-shot="x">` in index.html, in the same order (`sync`).

## HyperFrames / Chrome
- `render` needs Chrome, Edge or Chromium (or HyperFrames' own headless shell). None found: `node "$PPL" chrome` (about 100 MB download) or set `CHROME_PATH`.
- `audio_src_not_found assets/voice/voiceover.wav`: run `voice` first (or `sync --silent` for a silent clip).
- `check` hides HyperFrames' routine warnings (caption cross-fade overlap, nested #stage / #captions) and contrast notes. `check --verbose` shows them all.
- The first run downloads HyperFrames through `npx` (internet once, then cached).

## Render time
- Measured on an Apple-silicon Mac: a 27 s clip = about 8 s check + 26 s render + 5 s mix (about 1 s of render per second of video, 1.5 s with check and mix). If the render crashes on a headless server, add `--software`; `--quality draft` is faster for tests.

## Sound
- Everything is synthesized by ffmpeg / JS (no samples). `node "$PPL" sfx --list` names every sound; the plotter default has no scene-cut sound (set `sfx.scene_cut` in video.json to `"whoosh"` if you want one). An unknown cue name in captions.js stops `sfx` / `render` with the list of valid names.
- The final has no audio? `render` warns when the mean level is below -60 dB; check `music.mood` and the voice step.

## Windows
- Use `node "%PPL%" ...` from PowerShell or cmd. `npx` is started through the shell automatically (`winfix.mjs`). Windows is untested here.
<!-- genhaha:8a088b49e74b -->
