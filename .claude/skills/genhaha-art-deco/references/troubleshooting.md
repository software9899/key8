# Troubleshooting

Run `node "$AD" doctor` first (add `--online` to test edge-tts and which hosts are reachable).

## Red "SCENE data error" card / empty picture / "scene not ready"
- The scene is plain SVG + a GSAP clock: no GPU or WebGL is needed. `node "$AD" lint` (also run by `check` and `sync`) prints every named error with the path (`shots.a2.type`), what is wrong, a "did you mean" and the valid names. The page shows a red card until the list is empty.
- `node "$AD" catalog` lists every palette, layout type, background, prop (with parameters), camera move and scene change.
- Every shot id in `scene.js` needs a chunk in `captions.js` and a `<section id="sc-<id>" data-shot="<id>">` in `index.html`: run `node "$AD" sync` after adding or removing shots.
- `scene.js` must be ONE assignment `window.AD_SCENE = { ... }` of plain data: no functions, no variables, no `Math.random`.
- A piece appears late or never: a time such as `"@a1:คำ"` whose word is not in the line (named error), or an `at` later than the shot. Times are seconds from the shot start; `"@key"` / `"end-0.5"` are resolved for you.
- A field is ignored (warning): a typo in a field name; the message names the real one.

## Look
- One palette per clip (`palette` at the top of `scene.js`); a single shot may override it, but mixing palettes in one clip looks restless.
- Text is never allowed above y 250, below y 1520 or right of x 960 below y 900; the subtitle bar owns y 1300-1520, so text props belong above y 1290 (`check` / `safe` fail otherwise).
- A long label shrinks to fit and gets small: `lint` warns when it is over the advised length. Shorten the text instead.

## Fonts
- Thai is Kanit (bold subtitles, plaques); numerals and signs use Limelight, Poiret One and Italiana. All four are SIL OFL and ship in `fonts/` (licence texts next to them). Emoji are rejected by `lint`.

## Voice (edge-tts)
- `edge-tts failed ... No audio was received`: the free Microsoft service throttles bursts or blocks the network. The script retries missing lines up to 3 times with pauses; run `voice` once more after a minute (finished lines are cached). If it keeps failing, use a provider key (`references/ai-providers.md`), make a silent clip (`new <slug> --silent`, or `sync --silent`), or run on your own computer. Do not loop.
- English text with a Thai voice (or the reverse) gives silence or this same error: set `video.json -> voice.voice` and `voice.language` to match the captions, and `<html lang>`.
- `no <section data-shot="x">` / `no caption for shot "x"`: every shot id in captions.js needs a `<section id="sc-x" data-shot="x">` in index.html, in the same order (`sync`).

## HyperFrames / Chrome
- `render` needs Chrome, Edge or Chromium (or HyperFrames' own headless shell). None found: `node "$AD" chrome` (about 100 MB download) or set `CHROME_PATH`.
- `audio_src_not_found assets/voice/voiceover.wav`: run `voice` first (or `sync --silent` for a silent clip).
- `check` hides HyperFrames' routine warnings (caption cross-fade overlap, nested #stage / #captions) and contrast notes. `check --verbose` shows them all.
- The first run downloads HyperFrames through `npx` (internet once, then cached).

## Render time
- Measured on an Apple-silicon Mac: a 27 s clip = about 8 s check + 26 s render + 5 s mix (about 1 s of render per second of video, 1.5 s with check and mix). If the render crashes on a headless server, add `--software`; `--quality draft` is faster for tests.

## Sound
- Everything is synthesized by ffmpeg / JS (no samples). `node "$AD" sfx --list` names every sound; the default has no scene-cut sound (set `sfx.scene_cut` in video.json to `"whoosh"` if you want one). An unknown cue name in captions.js stops `sfx` / `render` with the list of valid names.
- The final has no audio? `render` warns when the mean level is below -60 dB; check `music.mood` and the voice step.

## Windows
- Use `node "%AD%" ...` from PowerShell or cmd. `npx` is started through the shell automatically (`winfix.mjs`). Windows is untested here.
<!-- genhaha:a56843e0cdf2 -->
