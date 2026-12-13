# Troubleshooting

Run `node "$VX" doctor` first (add `--online` to test edge-tts and which hosts are reachable). It also says whether an image key is configured.

## Red "SCENE data error" card / black picture
- The scene is plain SVG + GSAP: no GPU or WebGL is needed. `check` / `snapshot` print the full list of named errors (unknown theme, shape, icon, anim, event, colour, a time string whose word is not in the line) with "Did you mean".
- Every shot id in `scene.js` needs a chunk in `captions.js` and a `<section id="sc-<id>" data-shot="<id>">` in `index.html` (`voice` rewrites the section times). `scene.js` must be one statement: `window.VX_SCENE = { theme, shots: [...] }`.
- A time such as `"@a1:คำ"` whose word is not in the line is a named error: copy the word exactly as written in `captions.js` (the square brackets are not part of it).
- A headline runs out of the frame: lower its `size` or split it into two lines with "|". A camera `push_in` zooms ≈ 1.12, keep margins.
- A shot shorter than 2.5 s: add `pause` on the first line of the NEXT shot (the silence is added before that line).

## Pictures (image model)
- `doctor` says "No image provider key found": the clip falls back to drawn paper (icons + shapes). To get photo cut-outs set `OPENAI_API_KEY` (recommended) in your shell or a project `.env`, then `vox-collage image --transparent …`. Never paste the key into the chat.
- `image` prints "No picture key is set": nothing was sent or billed. `HTTP 401/403`: the key is wrong or has no access to the model. `HTTP 429`: no credit or rate limit. `HTTP 400`: the model name is not valid for your account: set `VX_IMAGE_MODEL=<model>` or check the provider's docs.
- "The picture is drawn on plain white": Gemini / Cloudflare cannot output transparency. Remove the background yourself, save the PNG in `assets/gen/`, then `vox-collage cut <name>`; or use OpenAI.
- `check` says "image file(s) that do not exist": a `photo` item points to a file that is not in the project. Make it (`image`, `cut`) or replace the item with an `icon` / `paper` piece. Web addresses are refused: download the picture into `assets/img/`.
- `cut` warns "no transparency": the sticker would be a white rectangle. Use a transparent PNG.
- The limit "This project already has 12 generated pictures": reuse one, or raise it with `--cap 18`.
- The picture shows letters or a logo you did not ask for: reword the prompt without any text request (picture models invent text), generate once more with `--force`. The headline text is always drawn by the engine, never baked into a picture.

## HyperFrames / Chrome
- `render` needs Chrome, Edge or Chromium (or HyperFrames' own headless shell). None found: `node "$VX" chrome` (about 100 MB download) or set `CHROME_PATH`.
- `audio_src_not_found assets/voice/voiceover.wav`: run `voice` first (or remove the `<audio>` for a silent clip).
- `check` hides HyperFrames' routine notes: caption cross-fade overlap, nested #stage / #captions and contrast notes on flat colours (add `--verbose` to see them).
- `safe` ignores a text piece seen outside the safe area in ONE sample (the pop / slam overshoot); `--strict` counts it. Two samples in a row = it really sits outside: move it.
- The first run downloads HyperFrames through `npx` (internet once, then cached).

## Render time
- Measured on an Apple-silicon Mac: the 24 s drawn demo = 30 s for the whole `render` command (check 6 s, safe area 1 s, cover 1 s, HyperFrames render 18 s, mix 3 s). The page has no filter, blend mode or `z` tween, so HyperFrames' fast capture stays on: do not add them.

## Fonts and Thai text
- Text is Kanit from `look.css` (local `assets/fonts`, SIL OFL). `hyperframes check` "font used without @font-face": an inline style names another font — remove it.
- A long subtitle wraps to 2-3 rows at y ≈ 1310-1500; if it is longer than ~42 Thai letters split the line into two chunks in `captions.js`. Spaces inside a line are phrase breaks: put them between meaning groups, not inside a word.
- Safe area failures (`check` / `safe`): text must stay in y 250-1520 and left of x 960 below y 900. Move cards / chips that are outside.

## Voice (edge-tts)
- `edge-tts failed … No audio was received`: the free Microsoft service throttles bursts or blocks the network. The script retries missing lines up to 3 times with pauses; run `voice` once more after a minute (finished lines are cached). If it keeps failing, use a provider key (`references/ai-providers.md`) or run on your own computer. Do not loop.
- English text with a Thai voice (or the reverse) gives silence or this same error: set `video.json -> voice.voice` and `voice.language` to match the captions, and `<html lang>`.
- `no <section data-shot="x">` / `no caption for shot "x"`: every shot id in captions.js needs a `<section id="sc-x" data-shot="x">` in index.html, in the same order.

## Sound
- Everything is synthesized by ffmpeg / JS (no samples). `node "$VX" sfx --list` names every sound. An unknown cue name in captions.js stops `sfx` / `render` with the list of valid names.
- The final has no audio? `render` warns when the mean level is below -60 dB; check `music.mood` and the voice step.

## Windows
- Use `node "%SB%" ...` from PowerShell or cmd. `npx` is started through the shell automatically (`winfix.mjs`). Windows is untested here.
<!-- genhaha:529e22854d2a -->
