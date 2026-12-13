# Troubleshooting

Run `node "$SB" doctor` first (add `--online` to test edge-tts and which hosts are reachable).

## Black or empty picture / "scene not ready" / "SCENE has N error(s)"
- The scene is plain SVG + GSAP: no GPU or WebGL is needed. `check` / `snapshot` print the full list of named errors: unknown item type, sky / tree / person / mark kind, pose, hold, transition, ease, caption key, word that is not in the line, bad time string. Most carry "Did you mean …?" and the list of valid names. Fix them all; the page still opens with the bad items dropped, but `check` fails until the list is empty.
- `SCENE.shots` must list the shots in the same order as the `<section>` list in `index.html`, and every shot id needs a chunk in `captions.js` and a `<section id="sc-<id>" data-shot="<id>">`.
- A page that shows only paper: its `<section>` start / duration were not retimed (run `voice`), or the shot id differs between `captions.js`, the section and SCENE.
- Items missing in a shot: a time such as `"@a1:คำ"` whose word is not in the line (named error), or an item whose `t0` is later than the shot. Times are seconds from the shot start; `"@key"` / `"end-0.5"` are resolved for you.
- `option "xyz" is not read by item type "house"` (warning): a typo in an option name; the "Did you mean" names the real one.

## 9:16 vs 16:9
- The shape lives in `index.html` (`#root data-width/height`, `<body class="wide|tall">`) and `video.json` (`width`, `height`, `aspect`). `node "$SB" aspect` prints it; `node "$SB" aspect 9:16` switches (voice is kept). `check` fails when the two disagree or the size is not 1920x1080 / 1080x1920.
- In 9:16 the same SCENE is drawn in a vignette window and the camera crops the 1920x1080 world: anything outside the window is simply not seen. Frame it with `tallCam` (shot), `tall: { x, y, s, hide: true … }` (item) and `only: "tall"|"wide"`. Always LOOK at a 9:16 snapshot after switching.
- The page feels empty in 9:16: use `tallCam` zoom 1.1-1.3 on the subject, or `tall: { s: 1.4 }` on people and houses.

## Fonts and Thai text
- Text is Mali from `look.css` (local `assets/fonts`, SIL OFL). `hyperframes check` "font used without @font-face": an inline style names another font — remove it.
- A subtitle that is too long shrinks (9:16: 66 -> 40 px, 3 rows at the bottom of the range; 16:9: 62 -> 38 px, 2 rows). If it is still small, split the line into two chunks in `captions.js`. Spaces inside a line are phrase breaks: put them between meaning groups, not inside a word.
- Safe area failures (`check` / `safe`): 9:16 text must stay in y 250-1520 and left of x 960 below y 900; 16:9 in x 90-1830, y 60-1000. For handwritten `text` items, move them.

## Voice (edge-tts)
- `edge-tts failed … No audio was received`: the free Microsoft service throttles bursts or blocks the network. The script retries missing lines up to 3 times with pauses; run `voice` once more after a minute (finished lines are cached). If it keeps failing, use a provider key (`references/ai-providers.md`) or run on your own computer. Do not loop.
- English text with a Thai voice (or the reverse) gives silence or this same error: set `video.json -> voice.voice` and `voice.language` to match the captions, and `<html lang>`.
- `no <section data-shot="x">` / `no caption for shot "x"`: every shot id in captions.js needs a `<section id="sc-x" data-shot="x">` in index.html, in the same order.

## HyperFrames / Chrome
- `render` needs Chrome, Edge or Chromium (or HyperFrames' own headless shell). None found: `node "$SB" chrome` (about 100 MB download) or set `CHROME_PATH`.
- `audio_src_not_found assets/voice/voiceover.wav`: run `voice` first (or remove the `<audio>` for a silent clip).
- `check` hides HyperFrames' routine warnings (caption cross-fade overlap, nested #stage / #captions) and contrast notes. `check --verbose` shows them all.
- The render stops with "the render is WxH but the project is …": `#root` and `video.json` disagree; run `aspect`.
- The first run downloads HyperFrames through `npx` (internet once, then cached).

## Render time
- Measured on an Apple-silicon Mac: a 46 s clip = about 40 s check + 80 s render + 10 s mix, 16:9 and 9:16 alike. SVG filters (line boil, grain) are the cost; `--quality draft` is faster for tests. If the render crashes on a headless server, add `--software`.

## Sound
- Everything is synthesized by ffmpeg / JS (no samples). `node "$SB" sfx --list` names every sound. An unknown cue name in captions.js stops `sfx` / `render` with the list of valid names.
- The final has no audio? `render` warns when the mean level is below -60 dB; check `music.mood` and the voice step.

## Windows
- Use `node "%SB%" ...` from PowerShell or cmd. `npx` is started through the shell automatically (`winfix.mjs`). Windows is untested here.
<!-- genhaha:0569d641f1cf -->
