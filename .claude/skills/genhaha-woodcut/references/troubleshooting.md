# Troubleshooting

Run `node "$WC" doctor` first (add `--online` to test edge-tts and which hosts are reachable).

## Red "SCENE data error" card / blank paper / "scene not ready"
- The scene is plain SVG + a GSAP clock: no GPU or WebGL is needed. `node "$WC" lint` (also run by `check` and `sync`) prints every named error with the path (`shots.b2.pieces[1].draw`), what is wrong, the valid names and a one-line fix. The page shows a red card (and plots nothing) until the list is empty.
- `node "$WC" catalog` lists every palette, scene type, piece and camera name with its parameters.
- Every shot id in `scene.js` needs a chunk in `captions.js` and a `<section id="sc-<id>" data-shot="<id>">` in `index.html`: run `node "$WC" sync` after adding or removing shots.
- `scene.js` must be ONE assignment `window.WC_SCENE = { ... }` of plain data: no functions, no variables, no `Math.random`.
- Pieces missing in a shot: a time such as `"@b1:คำ"` whose word is not in the line (named error), or an `at` later than the shot. Times are seconds from the shot start; `"@key"` / `"end-0.5"` are resolved from the voice timing.
- `option "xyz" is not read by ...` (warning): a typo in an option name; the message names the real one.

## Colours and the accent plate
- One palette per clip (`palette: "ink" | "vermilion" | "prussian" | "night"` at the top of `scene.js`). The accent plate is for ONE thing per shot (a flame, a lit window, glowing eyes); `warm` / `lit` on a piece turn it on. If a picture looks like a flat black rectangle, add pieces or choose a `landscape` with `sky` and `ground`.

## Fonts and Thai text
- Carved titles and plates use Kanit ExtraBold (bundled in `fonts/`, SIL OFL); subtitles use Kanit SemiBold. There are no emoji in the font: `lint` rejects them.
- A subtitle line longer than about 26 Thai characters is split into phrases; give `lines.<key>.cap` the phrases you want, with `["shown", "as spoken"]` for digits.
- Safe area failures (`check` / `safe`): carved text must stay inside the printed block (y 250-1300), nothing right of x 960 below y 900; the subtitle owns the paper margin y 1330-1500.

## Voice (edge-tts)
- `edge-tts failed ... No audio was received`: the free Microsoft service throttles bursts or blocks the network. The script retries missing lines up to 3 times with pauses; run `voice` once more after a minute (finished lines are cached). If it keeps failing, use a provider key (`references/ai-providers.md`), make a silent clip (`new <slug> --silent`, or `sync --silent`), or run on your own computer. Do not loop.
- English text with a Thai voice (or the reverse) gives silence or this same error: set `video.json -> voice.voice` and `voice.language` to match the captions, and `<html lang>`.
- `no <section data-shot="x">` / `no caption for shot "x"`: every shot id in captions.js needs a `<section id="sc-x" data-shot="x">` in index.html, in the same order (`sync`).

## HyperFrames / Chrome
- `render` needs Chrome, Edge or Chromium (or HyperFrames' own headless shell). None found: `node "$WC" chrome` (about 100 MB download) or set `CHROME_PATH`.
- `audio_src_not_found assets/voice/voiceover.wav`: run `voice` first (or `sync --silent` for a silent clip).
- `check` hides HyperFrames' routine warnings (caption cross-fade overlap, nested #stage / #captions) and contrast notes. `check --verbose` shows them all.
- The first run downloads HyperFrames through `npx` (internet once, then cached).

## Render time
- Measured on an Apple-silicon Mac: a 27 s clip = about 8 s check + 26 s render + 5 s mix (about 1 s of render per second of video, 1.5 s with check and mix). If the render crashes on a headless server, add `--software`; `--quality draft` is faster for tests.

## Sound
- Everything is synthesized by ffmpeg / JS (no samples). `node "$WC" sfx --list` names every sound; the woodcut default has no scene-cut sound (set `sfx.scene_cut` in video.json to `"whoosh"` if you want one). An unknown cue name in captions.js stops `sfx` / `render` with the list of valid names.
- The final has no audio? `render` warns when the mean level is below -60 dB; check `music.mood` and the voice step.

## Windows
- Use `node "%PPL%" ...` from PowerShell or cmd. `npx` is started through the shell automatically (`winfix.mjs`). Windows is untested here.
<!-- genhaha:60dfda321e59 -->
