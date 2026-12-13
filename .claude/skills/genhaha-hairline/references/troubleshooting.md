# Troubleshooting

Run `node "$HL" doctor` first (add `--online` to test edge-tts and which hosts are reachable).

## Red error card / "scene not ready" / "SCENE data error"
- The picture is plain SVG + GSAP: no GPU or WebGL is needed. `check` / `frames` print the named errors: unknown recipe / theme / field, a beat whose key is not a line of `captions.js`, a script line without a beat, a text of more than 3 lines, a bad time string. Each carries the valid names, the nearest one and a `Fix:` line. Fix them all; the page shows a red error card until the list is empty.
- `SCENE.beats` is an object keyed by shot id (`b1: {}`); every id needs one chunk in `captions.js` (key = shot id) and a `<section id="sc-<id>" data-shot="<id>">` in the same order.
- A blank stage: the sections were not retimed (run `voice`), or the shot id differs between `captions.js`, the section and SCENE.
- A beat does nothing visible: it is `dot: "stay"` (by design the dot only ripples) or the recipe has no more stations (max 12-15; `check` says so).
- Run `node "$HL" catalog` to list every recipe / theme / payoff / param the engine accepts.

## Crowded or cut-off picture
- `check` / `frames` print engine warnings: graphics reaching outside the safe area (fewer stations, smaller `params.width` / `size` / `height`), a payoff radius that had to shrink (use `payoff.kind: "fade"` or a smaller radius), a beat held under 2.5 s or over 6.5 s.
- 16:9: `new --aspect 16:9` (or `aspect 16:9` on an existing project) renders 1920x1080; the SCENE data is the same, the engine re-flows the drawing. Re-run `frames` after switching and look: a 3-line text or a long label may wrap differently. `rings` and `ladder` stay compact in the middle of the wide frame (by design).
- `check` cannot judge pacing from pixel differences (thin lines change little): open `frames` and look: every beat needs a new station, a new line and a dot move, 3-5 s each.

## Fonts and Thai text
- Text is Kanit from `look.css` (local `assets/fonts`, SIL OFL). `hyperframes check` "font used without @font-face": an inline style names another font — remove it.
- The on-screen text is `beats.<id>.line`: at most 3 lines (about 26 Thai characters each, `\n` breaks the line; `text-wrap: balance` can split a Thai word in the wrong place, so break long lines yourself).
- Safe area failures (`check` / `safe`): 9:16 text must stay in y 250-1520 and left of x 960 below y 900; 16:9 in x 90-1830, y 60-1000. The text box is placed inside the safe area by the engine (9:16: top 290-560 or bottom 1215-1485; 16:9: top 90-310 or bottom 790-1010); `safe` skips the first 0.9 s of a beat while the text crossfades.

## Voice (edge-tts)
- `edge-tts failed … No audio was received`: the free Microsoft service throttles bursts or blocks the network. The script retries missing lines up to 3 times with pauses; run `voice` once more after a minute (finished lines are cached). If it keeps failing, use a provider key (`references/ai-providers.md`) or run on your own computer. Do not loop.
- English text with a Thai voice (or the reverse) gives silence or this same error: set `video.json -> voice.voice` and `voice.language` to match the captions, and `<html lang>`.
- `no <section data-shot="x">` / `no caption for shot "x"`: every shot id in captions.js needs a `<section id="sc-x" data-shot="x">` in index.html, in the same order.

## HyperFrames / Chrome
- `render` needs Chrome, Edge or Chromium (or HyperFrames' own headless shell). None found: `node "$HL" chrome` (about 100 MB download) or set `CHROME_PATH`.
- `audio_src_not_found assets/voice/voiceover.wav`: run `voice` first (or remove the `<audio>` for a silent clip).
- `check` hides HyperFrames' routine warnings (caption cross-fade overlap, nested #stage / #captions) and contrast notes. `check --verbose` shows them all.
- The render stops with "the render is WxH but the project is …": `#root` and `video.json` disagree; run `aspect`.
- The first run downloads HyperFrames through `npx` (internet once, then cached).

## Render time
- Measured on an Apple-silicon Mac: a 46 s clip = about 40 s check + 80 s render + 10 s mix, 16:9 and 9:16 alike. SVG filters (line boil, grain) are the cost; `--quality draft` is faster for tests. If the render crashes on a headless server, add `--software`.

## Sound
- Everything is synthesized by ffmpeg / JS (no samples). `node "$HL" sfx --list` names every sound. An unknown cue name in captions.js stops `sfx` / `render` with the list of valid names.
- The final has no audio? `render` warns when the mean level is below -60 dB; check `music.mood` and the voice step.

## Windows
- Use `node "%SB%" ...` from PowerShell or cmd. `npx` is started through the shell automatically (`winfix.mjs`). Windows is untested here.
<!-- genhaha:821d400e91b5 -->
