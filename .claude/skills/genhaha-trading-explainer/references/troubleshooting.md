# Troubleshooting

Run `node "$TX" doctor` first (add `--online` to test edge-tts and which hosts are reachable).

## Red "scene.js error" card / "scene not ready"
- The scene is a plain 2D canvas + GSAP clock: no GPU or WebGL is needed. `node "$TX" lint` (also run by `check` and `sync`) runs `tx-check.mjs`: every unknown name or key gets the path (`events[4].price`), what is wrong, a "did you mean" and a one-line fix. It also checks your picture files, your data rows and prints when each simulated order fills.
- `node "$TX" catalog` lists every theme, palette, market, chart style, event, lesson card, diagram, panel preset and mascot name.
- `scene.js` must be ONE assignment `window.TX_SCENE = { ... }` of plain data: no functions, no variables, no `Math.random`.
- Times are caption keys: `"b1+0.4"` = 0.4 s after line `b1` starts, `"b1.said"` = when its voice ends. A key that does not exist is an error.
- An order that "never" fills: the simulated price never touched its level; move the price, the level or `replayAt` (lint prints the fill times).
- Finance-safety errors: a clip that shows a position, order, P/L, margin or leverage must keep the education line (`edu: false` is refused); a custom `edu.text` must contain เพื่อการศึกษา, ไม่ใช่คำแนะนำการลงทุน and (without a data source) ข้อมูลจำลอง. A warning about words like "ซื้อเลย", "เป้าราคา", "กำไรแน่นอน" means the line sounds like a signal or a promise: rewrite it as an explanation.
- Your own prices: `node tx-import.mjs prices.csv --source "<where from>" --last 80 --write scene.js` (in the project folder, offline). Rows are checked (high >= low, open/close inside the range, times increasing).
- Pictures: put the file in `assets/` and use a relative path (`assets/me.jpg`); URLs, `/abs` and `../` are refused; over 1.5 MB slows the render.
- Overlaps the kit does not dodge for you: a callout on a Fibonacci label, a liquidation line far from the price (it squeezes the scale). Move the callout (`dx`, `side`) or leave the liquidation line out.

## Fonts and Thai text
- Fonts are IBM Plex Sans Thai + IBM Plex Mono from `fonts/` (SIL OFL, local). No emoji.
- Subtitles are 46 px in the lane next to the mascot (or full width with `mascot.mode: "none"`); keep a line short (about 30 characters), one `[keyword]` per line, `{words}` keep together.
- Axis, legend and volume numbers on the chart are small (17-19 px): do not rely on them to tell the lesson; say the number and show it on a card.

## Voice (edge-tts)
- `edge-tts failed ... No audio was received`: the free Microsoft service throttles bursts or blocks the network. The script retries missing lines up to 3 times with pauses; run `voice` once more after a minute (finished lines are cached). If it keeps failing, use a provider key (`references/ai-providers.md`), make a silent clip (`new <slug> --silent`, or `sync --silent`), or run on your own computer. Do not loop.
- English text with a Thai voice (or the reverse) gives silence or this same error: set `video.json -> voice.voice` and `voice.language` to match the captions, and `<html lang>`.
- `no <section data-shot="x">` / `no caption for shot "x"`: every shot id in captions.js needs a `<section id="sc-x" data-shot="x">` in index.html, in the same order (`sync`).

## HyperFrames / Chrome
- `render` needs Chrome, Edge or Chromium (or HyperFrames' own headless shell). None found: `node "$TX" chrome` (about 100 MB download) or set `CHROME_PATH`.
- `audio_src_not_found assets/voice/voiceover.wav`: run `voice` first (or `sync --silent` for a silent clip).
- `check` hides HyperFrames' routine warnings (caption cross-fade overlap, nested #stage / #captions) and contrast notes. `check --verbose` shows them all.
- The first run downloads HyperFrames through `npx` (internet once, then cached).

## Render time
- Measured on an Apple-silicon Mac: a 20 s clip = about 5 s check + 13 s render + 2 s mix (about 0.7 s of render per second of video, about 1.1 s with check and mix). If the render crashes on a headless server, add `--software`; `--quality draft` is faster for tests.

## Sound
- Everything is synthesized by ffmpeg / JS (no samples). `node "$TX" sfx --list` names every sound; the default has no scene-cut sound (set `sfx.scene_cut` in video.json to `"whoosh"` if you want one); cues come from `sfx:` on caption lines, e.g. `"pop@0.5"`. An unknown cue name in captions.js stops `sfx` / `render` with the list of valid names.
- The final has no audio? `render` warns when the mean level is below -60 dB; check `music.mood` and the voice step.

## Windows
- Use `node "%TX%" ...` from PowerShell or cmd. `npx` is started through the shell automatically (`winfix.mjs`). Windows is untested here.
<!-- genhaha:9a081f76eea2 -->
