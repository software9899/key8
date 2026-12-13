# Troubleshooting

Run `node "$VC" doctor` first (add `--online` to test edge-tts and which hosts are reachable).

## Red "SCENE data error" card / blank paper / "scene not ready"
- The scene is a plain 2D canvas + GSAP clock: no GPU or WebGL is needed. `node "$VC" lint` (also run by `check` and `sync`) prints every named error with the path (`shots.e2.items[3].draw`), what is wrong, the valid names and a one-line fix. The page shows a red card (and plots nothing) until the list is empty.
- `node "$VC" catalog` lists every drawing, pen, paper, fill, camera name with its parameters.
- Every shot id in `scene.js` needs a chunk in `captions.js` and a `<section id="sc-<id>" data-shot="<id>">` in `index.html`: run `node "$VC" sync` after adding or removing shots.
- `scene.js` must be ONE assignment `window.PP_SCENE = { ... }` of plain data: no functions, no variables, no `Math.random`.
- A caption or sticker never appears: its `at` is `"@e1:คำ"` with a word that is not in the line (named error), or a number later than the shot. Times are seconds from the shot start; `"@key"` / `"end-0.5"` are resolved for you.
- `option "xyz" is not read by ...` (warning): a typo in an item key; the message names the real one ("did you mean").
- A caption comes late: the word you pointed at is spoken late in the line. Point at an earlier word, or put a small `aside` / `tilt` label at `at: 0.15` so the shot never starts empty.
- Page warning `shot e2: no line with key "x"`: the `@key` in an `at` does not exist in captions.js.
- `overlaps` error: two captions that both stay until the end of the shot share space. Move one (`y`) or give the first an `until`.

## Fonts and Thai text
- Captions use Kanit ExtraBold and the hand-written asides use Mali Bold, both SIL OFL, loaded from `fonts/` (local, no CDN). There are no emoji in these fonts: they are rejected by `lint`.
- Thai letters pop as syllables (consonant + vowel + tone mark stay together), so a long caption never tears a word apart. A caption wider than its box shrinks itself (about 900 px; 840 px below y 900).
- A subtitle line longer than about 22 Thai characters is split at word boundaries; give `lines.<key>.cap` the phrases you want, with `["shown", "as spoken"]` for digits.
- Safe area failures (`check` / `safe`): caption text must stay in y 250-1340 (the subtitle owns y 1360-1500), nothing right of x 960 below y 900. The message gives the y or x that fits.

## Voice (edge-tts)
- `edge-tts failed ... No audio was received`: the free Microsoft service throttles bursts or blocks the network. The script retries missing lines up to 3 times with pauses; run `voice` once more after a minute (finished lines are cached). If it keeps failing, use a provider key (`references/ai-providers.md`), make a silent clip (`new <slug> --silent`, or `sync --silent`), or run on your own computer. Do not loop.
- English text with a Thai voice (or the reverse) gives silence or this same error: set `video.json -> voice.voice` and `voice.language` to match the captions, and `<html lang>`.
- `no <section data-shot="x">` / `no caption for shot "x"`: every shot id in captions.js needs a `<section id="sc-x" data-shot="x">` in index.html, in the same order (`sync`).

## HyperFrames / Chrome
- `render` needs Chrome, Edge or Chromium (or HyperFrames' own headless shell). None found: `node "$VC" chrome` (about 100 MB download) or set `CHROME_PATH`.
- `audio_src_not_found assets/voice/voiceover.wav`: run `voice` first (or `sync --silent` for a silent clip).
- `check` hides HyperFrames' routine warnings (caption cross-fade overlap, nested #stage / #captions) and contrast notes. `check --verbose` shows them all.
- The first run downloads HyperFrames through `npx` (internet once, then cached).

## Render time
- Measured on an Apple-silicon Mac (30.4 s demo, 7 shots): about 11 s check + 54 s render + 6 s mix (about 1.8 s of render per second of video, 2.4 s with check and mix). If the render crashes on a headless server, add `--software`; `--quality draft` is faster for tests.

## Sound
- Everything is synthesized by ffmpeg / JS (no samples). `node "$VC" sfx --list` names every sound; this look has no scene-cut sound (the white flash on a caption hit is a picture effect) (set `sfx.scene_cut` in video.json to `"whoosh"` if you want one). An unknown cue name in captions.js stops `sfx` / `render` with the list of valid names.
- The final has no audio? `render` warns when the mean level is below -60 dB; check `music.mood` and the voice step.

## Windows
- Use `node "%VC%" ...` from PowerShell or cmd. `npx` is started through the shell automatically (`winfix.mjs`). Windows is untested here.
<!-- genhaha:22c63ae22be0 -->
