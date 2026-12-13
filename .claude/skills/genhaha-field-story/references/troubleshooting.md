# Troubleshooting

Run `node "$FST" doctor` first (add `--online` to test edge-tts and which hosts are reachable).

## Black or empty picture / red "SCENE data error" card
- The scene is one 2D canvas + GSAP: no GPU or WebGL is needed. `check` / `snapshot` print the full list of named errors: unknown light, env, look, pose, prop, overlay, camera, a time such as `"@k3:คำ"` whose key or word is not in `captions.js`, a checklist tick with no such item. Most carry "did you mean". `node "$FST" catalog` lists every valid name.
- `shots` in `scene.js` is an array of `{ id, ... }`; every id needs a chunk in `captions.js` and a `<section id="sc-<id>" data-shot="<id>">` in `index.html`, in the same order.
- `scene.js` must be ONE statement: `window.FS_SCENE = { ... };` with plain data (no functions, no `Math.random`).
- A word in `"@key:word"` must appear exactly as written in that line (the square brackets are not part of it).
- A card hides behind the checklist: with the HUD on, keep cards at y >= 725 (the checklist ends near y 715) or set `hud: false` for that shot.
- A shot shorter than 2.5 s: lengthen its line or merge it with a neighbour; add `pause` on the first line of the NEXT shot to hold a picture longer.

## HyperFrames / Chrome
- `render` needs Chrome, Edge or Chromium (or HyperFrames' own headless shell). None found: `node "$FST" chrome` (about 100 MB download) or set `CHROME_PATH`.
- `audio_src_not_found assets/voice/voiceover.wav`: run `voice` first (or remove the `<audio>` for a silent clip).
- `check` hides HyperFrames' routine notes: caption cross-fade overlap, nested #stage / #captions, contrast notes on flat colours, and the `check --verbose` shows them all.
- The first run downloads HyperFrames through `npx` (internet once, then cached).

## Render time
- Measured on an Apple-silicon Mac: the 29 s demo clip = about 58 s for the whole `render` command (check 10 s, HyperFrames render 38 s, mix 7 s), roughly 2 s of work per video second. The kit redraws the canvas once per frame; keep scenes data-only.

## Fonts and Thai text
- Text is IBM Plex Sans Thai from `look.css` (local `assets/fonts`, SIL OFL). `hyperframes check` "font used without @font-face": an inline style names another font — remove it.
- Subtitles are shown one phrase at a time (Thai phrase at y ≈ 1250, English line under it). A phrase wider than the frame shrinks its font: write `cap: ["short phrase", ...]` with phrases of at most ~26 Thai letters. Spaces inside a line are phrase breaks: put them between meaning groups, not inside a word.
- Safe area failures (`check` / `safe`): every text the canvas draws must stay in y 250-1520, left of x 960 below y 900, and outside the subtitle lane (y ~1180-1375) unless it is the subtitle. Move cards / chips that are outside.

## Voice (edge-tts)
- `edge-tts failed … No audio was received`: the free Microsoft service throttles bursts or blocks the network. The script retries missing lines up to 3 times with pauses; run `voice` once more after a minute (finished lines are cached). If it keeps failing, use a provider key (`references/ai-providers.md`) or run on your own computer. Do not loop.
- English text with a Thai voice (or the reverse) gives silence or this same error: set `video.json -> voice.voice` and `voice.language` to match the captions, and `<html lang>`.
- `no <section data-shot="x">` / `no caption for shot "x"`: every shot id in captions.js needs a `<section id="sc-x" data-shot="x">` in index.html, in the same order.

## Sound
- Everything is synthesized by ffmpeg / JS (no samples). `node "$FST" sfx --list` names every sound. An unknown cue name in captions.js stops `sfx` / `render` with the list of valid names.
- The final has no audio? `render` warns when the mean level is below -60 dB; check `music.mood` and the voice step.

## Windows
- Use `node "%SB%" ...` from PowerShell or cmd. `npx` is started through the shell automatically (`winfix.mjs`). Windows is untested here.
<!-- genhaha:35fbd1a5dda6 -->
