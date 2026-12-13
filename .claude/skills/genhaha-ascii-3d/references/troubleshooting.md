# Troubleshooting

Run `node "$SK" doctor` first (add `--online` to test edge-tts and which hosts are reachable).

## Red error card / "scene not ready" / "SCENE data error"
- `sync --lint` (and `check`) print the full list of named errors: unknown set / object kind / camera preset / event / ui / palette, a time string whose caption key or word does not exist, text outside y 250-1520, a function inside the data. Most carry "did you mean" and a one-line fix. Fix them all; the page shows a red error card until the list is empty.
- `SCENE.shots` is an object keyed by shot id; every shot id needs a chunk in `captions.js` (or a `dur` in a silent film) and a `<section id="sc-<id>" data-shot="<id>">` in index.html (`ascii-3d sync` writes them).
- A blank or black picture: the sections were not retimed (run `voice`), or the shot id differs between captions.js, the section and scene.js.
- "headless Chrome has no WebGL" (`doctor`): update Chrome / Edge; on a server use `--software` (SwiftShader) or install mesa / libvulkan. `--software` works on every machine but is slower.
- The subject sits behind the subtitles: do not use a positive camera `offset`; keep the default `lift` (0.09) and a bigger `dist`; see references/ascii-3d-craft.md section 4.

## Slow check / frames
- Each frame is a WebGL draw. With a GPU a frame takes well under a second (a 7-frame sheet took about 1.4 s on the Apple-silicon Mac used for testing); with software WebGL (`--software`) a few seconds each. Fewer `--at` times = faster.

## Fonts and Thai text
- Text is IBM Plex Sans Thai / JetBrains Mono from `ax.css` (local `fonts/`, SIL OFL), drawn on the canvas. `hyperframes check` "font used without @font-face": an inline style names another font; remove it.
- ASCII (glyph) titles must be big and short: Thai up to about 10 characters per line. Long lines: `mode: "crisp"`.
- Subtitles are cut into phrases of about 22 characters automatically; set them by hand with `SCENE.lines.<key>.cap`.

## Voice (edge-tts)
- `edge-tts failed … No audio was received`: the free Microsoft service throttles bursts or blocks the network. The script retries missing lines up to 3 times with pauses; run `voice` once more after a minute (finished lines are cached). If it keeps failing, use a provider key (`references/ai-providers.md`) or run on your own computer. Do not loop.
- English text with a Thai voice (or the reverse) gives silence or this same error: set `video.json -> voice.voice` and `voice.language` to match the captions, and `<html lang>`.
- `no <section data-shot="x">` / `no caption for shot "x"`: every shot id in captions.js needs a `<section id="sc-x" data-shot="x">` in index.html, in the same order.

## HyperFrames / Chrome
- `render` needs Chrome, Edge or Chromium (or HyperFrames' own headless shell). None found: `node "$SK" chrome` (about 100 MB download) or set `CHROME_PATH`.
- `audio_src_not_found assets/voice/voiceover.wav`: run `voice` first (or remove the `<audio>` for a silent clip).
- `check` hides HyperFrames' routine warnings (caption cross-fade overlap, nested #stage / #captions) and contrast notes. `check --verbose` shows them all.
- The render stops with "the render is WxH but the project is …": `#root` and `video.json` disagree; run `aspect`.
- The first run downloads HyperFrames through `npx` (internet once, then cached).

## Render time
- Measured on an Apple-silicon Mac (12 cores), 27 s clip: with the GPU the HyperFrames render took 25 s (about 0.9 s per second of video; check + cover + mix bring the whole `render` command to 42 s). With `--software` (SwiftShader, no GPU) the render took 336 s (about 12 s per second of video; 359 s for the whole command), about 13x slower. Each extra second of video costs about the same, so a 35 s clip is roughly 5 min with software WebGL on this Mac; a computer with fewer cores will be slower still (not measured).
- `--software` also applies to `check`, `frames`, `cover` (they only draw a few frames). Soft shadows are about a third of the software cost; the picture quality is the same on both paths.

## Sound
- Everything is synthesized by ffmpeg / JS (no samples). `node "$SK" sfx --list` names every sound. An unknown cue name in captions.js stops `sfx` / `render` with the list of valid names.
- The final has no audio? `render` warns when the mean level is below -60 dB; check `music.mood` and the voice step.

## Windows
- Use `node "%SB%" ...` from PowerShell or cmd. `npx` is started through the shell automatically (`winfix.mjs`). Windows is untested here.
<!-- genhaha:7522acb5ce63 -->
