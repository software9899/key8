# Troubleshooting

Run `node "$TW" doctor` first (add `--online` to test edge-tts and which hosts are reachable).

## Black or empty picture / red "SCENE data error" card
- The scene is plain SVG + GSAP: no GPU or WebGL is needed. `check` / `snapshot` print the full list of named errors: unknown set, prop, cast, pose, face, light, event, held item, caption key, word that is not in the line, bad time string. Most carry "Did you mean".
- `SCENE.shots` is keyed by shot id (`shots: { hook: {…}, next: {…} }`); every id needs a chunk in `captions.js` and a `<section id="sc-<id>" data-shot="<id>">` in `index.html`, in the same order.
- `edge-tts failed … No audio was received`: the free Microsoft service throttles bursts or blocks the network. The script retries missing lines up to 3 times with pauses; run `voice` once more after a minute, never loop.
- English text with a Thai voice (or the reverse) gives silence or this same error: set `video.json -> voice.voice` and `voice.language` to match the captions, and `<html lang>`.
- A time such as `"@a1:คำ"` whose word is not in the line is a named error: copy the word exactly as written in `captions.js` (the square brackets are not part of it).
- The ring or a card is missing: a `ring` is drawn in world coordinates under phone screens; to circle something ON a phone or card add `space: "screen"` and list the ring after the phone event.
- A very dark picture: raise the glow `a` of the lights or use `mood: "evening"`; `horror-dim` is the darkest.
- A shot shorter than 2.5 s: add `pause` on the first line of the NEXT shot (the silence is added before that line).

## HyperFrames / Chrome
- `render` needs Chrome, Edge or Chromium (or HyperFrames' own headless shell). None found: `node "$TW" chrome` (about 100 MB download) or set `CHROME_PATH`.
- `audio_src_not_found assets/voice/voiceover.wav`: run `voice` first (or remove the `<audio>` for a silent clip).
- `check` hides HyperFrames' routine notes: caption cross-fade overlap, nested #stage / #captions, contrast notes on flat colours, and the same overlay (CCTV label, time chip) in two consecutive shots while they cross-fade. `check --verbose` shows them all.
- The first run downloads HyperFrames through `npx` (internet once, then cached).

## Render time
- Measured on an Apple-silicon Mac: a 25 s demo clip = 32 s for the whole `render` command (check 8 s, HyperFrames render 19 s, mix 2 s). The page has no filter, blend mode or `z` tween, so HyperFrames' fast capture stays on: do not add them.

## Fonts and Thai text
- Text is Kanit from `look.css` (local `assets/fonts`, SIL OFL). `hyperframes check` "font used without @font-face": an inline style names another font — remove it.
- A long subtitle wraps to 2-3 rows at y ≈ 1310-1500; if it is longer than ~42 Thai letters split the line into two chunks in `captions.js`. Spaces inside a line are phrase breaks: put them between meaning groups, not inside a word.
- Safe area failures (`check` / `safe`): text must stay in y 250-1520 and left of x 960 below y 900. Move cards / chips that are outside.

## Voice (edge-tts)
- `edge-tts failed … No audio was received`: the free Microsoft service throttles bursts or blocks the network. The script retries missing lines up to 3 times with pauses; run `voice` once more after a minute (finished lines are cached). If it keeps failing, use a provider key (`references/ai-providers.md`) or run on your own computer. Do not loop.
- English text with a Thai voice (or the reverse) gives silence or this same error: set `video.json -> voice.voice` and `voice.language` to match the captions, and `<html lang>`.
- `no <section data-shot="x">` / `no caption for shot "x"`: every shot id in captions.js needs a `<section id="sc-x" data-shot="x">` in index.html, in the same order.

## Sound
- Everything is synthesized by ffmpeg / JS (no samples). `node "$TW" sfx --list` names every sound. An unknown cue name in captions.js stops `sfx` / `render` with the list of valid names.
- The final has no audio? `render` warns when the mean level is below -60 dB; check `music.mood` and the voice step.

## Windows
- Use `node "%SB%" ...` from PowerShell or cmd. `npx` is started through the shell automatically (`winfix.mjs`). Windows is untested here.
<!-- genhaha:2af91b8c41e8 -->
