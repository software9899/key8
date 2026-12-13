# Troubleshooting

Run `node "$RT" doctor` first (add `--online` to test edge-tts and which hosts are reachable).

## Red error card / "scene not ready" / "SCENE data error"
- `check` / `frames` print the full list of named errors: unknown theme / mode / preset / cam / card type / icon, a time string whose caption key or word does not exist, legs not equal to stops - 1, text too long, a function inside the data. Most carry "did you mean ..." and a one-line fix. Fix them all; the page shows a red error card until the list is empty.
- `SCENE.shots` is an object keyed by shot id; every id needs a chunk in `captions.js` and a `<section id="sc-<id>" data-shot="<id>">` in the same order.
- A blank stage: the sections were not retimed (run `voice`), or the shot id differs between `captions.js`, the section and SCENE.
- "headless Chrome has no WebGL" (`doctor`): update Chrome / Edge; on a server use `--software` (SwiftShader) or install mesa / libvulkan. `--software` works on every machine but is slower.
- A pin never lands / the ETA stays: `arrive` points at a word that is not in the line, or `arrive` is less than 2 s after `start`.
- `boat` leg with no water: add `river: -3.5` (a z coordinate, use x.5) or use `route: { preset: "ferry" }`.

## Slow check / frames
- Each frame is a WebGL draw. On a machine with a GPU a frame takes well under a second; with software WebGL (`--software`) a few seconds. `frames` draws one frame per caption line, so it is fast enough either way. Fewer `--at` times = faster.

## Fonts and Thai text
- Text is Kanit from `look.css` (local `assets/fonts`, SIL OFL). `hyperframes check` "font used without @font-face": an inline style names another font — remove it.
- A subtitle that is too long shrinks (9:16: 66 -> 40 px, 3 rows at the bottom of the range; 16:9: 62 -> 38 px, 2 rows). If it is still small, split the line into two chunks in `captions.js`. Spaces inside a line are phrase breaks: put them between meaning groups, not inside a word.
- Safe area failures (`check` / `safe`): 9:16 text must stay in y 250-1520 and left of x 960 below y 900; 16:9 in x 90-1830, y 60-1000. For a callout that leaves the frame, change its `side` or the shot's `cam.focus`. The camera glides during the first 0.85 s of a shot; `safe` skips those frames.

## Voice (edge-tts)
- `edge-tts failed … No audio was received`: the free Microsoft service throttles bursts or blocks the network. The script retries missing lines up to 3 times with pauses; run `voice` once more after a minute (finished lines are cached). If it keeps failing, use a provider key (`references/ai-providers.md`) or run on your own computer. Do not loop.
- English text with a Thai voice (or the reverse) gives silence or this same error: set `video.json -> voice.voice` and `voice.language` to match the captions, and `<html lang>`.
- `no <section data-shot="x">` / `no caption for shot "x"`: every shot id in captions.js needs a `<section id="sc-x" data-shot="x">` in index.html, in the same order.

## HyperFrames / Chrome
- `render` needs Chrome, Edge or Chromium (or HyperFrames' own headless shell). None found: `node "$RT" chrome` (about 100 MB download) or set `CHROME_PATH`.
- `audio_src_not_found assets/voice/voiceover.wav`: run `voice` first (or remove the `<audio>` for a silent clip).
- `check` hides HyperFrames' routine warnings (caption cross-fade overlap, nested #stage / #captions) and contrast notes. `check --verbose` shows them all.
- The render stops with "the render is WxH but the project is …": `#root` and `video.json` disagree; run `aspect`.
- The first run downloads HyperFrames through `npx` (internet once, then cached).

## Render time
- Measured on an Apple-silicon Mac (12 cores), 27 s clip: with the GPU the HyperFrames render took 25 s (about 0.9 s per second of video; check + cover + mix bring the whole `render` command to 42 s). With `--software` (SwiftShader, no GPU) the render took 336 s (about 12 s per second of video; 359 s for the whole command), about 13x slower. Each extra second of video costs about the same, so a 35 s clip is roughly 5 min with software WebGL on this Mac; a computer with fewer cores will be slower still (not measured).
- `--software` also applies to `check`, `frames`, `cover` (they only draw a few frames). Soft shadows are about a third of the software cost; the picture quality is the same on both paths.

## Sound
- Everything is synthesized by ffmpeg / JS (no samples). `node "$RT" sfx --list` names every sound. An unknown cue name in captions.js stops `sfx` / `render` with the list of valid names.
- The final has no audio? `render` warns when the mean level is below -60 dB; check `music.mood` and the voice step.

## Windows
- Use `node "%SB%" ...` from PowerShell or cmd. `npx` is started through the shell automatically (`winfix.mjs`). Windows is untested here.
<!-- genhaha:24ef824db524 -->
