# Troubleshooting

Run `node "$SW" doctor` first (add `--online` to test edge-tts and which hosts are reachable).

## Red "SCENE data error" card / blank page / "scene not ready"
- The scene is a plain 2D canvas + GSAP clock: no GPU or WebGL is needed. `node "$SW" lint` (also run by `check` and `sync`) prints every named error with the path (`shots.e2.piece.shape`), what is wrong, a "did you mean" and the valid names. The page shows a red card (and paints nothing) until the list is empty.
- `node "$SW" catalog` lists every scene type (fields, required fields, `at` parts), shape (with parameters), palette, motion and colour name.
- Every shot id in `scene.js` needs a chunk in `captions.js` and a `<section id="sc-<id>" data-shot="<id>">` in `index.html`: run `node "$SW" sync` after adding or removing shots.
- `scene.js` must be ONE assignment `window.SW_SCENE = { ... }` of plain data: no functions, no variables, no `Math.random`.
- A part missing in a shot: a time such as `"@e1:คำ"` whose word is not in the line (named error), or an `at` later than the shot. Times are seconds from the shot start; `"@key"` / `"end-0.5"` are resolved for you.
- `text "…" is wider than 888 px` / `needs 3 lines at the smallest size`: the text is too long for that part. Shorten it (statement lines ≤ 10 Thai characters, labels ≤ 22) or move it to a `diagram` text piece with a bigger box.
- `text … overlaps text …` or `sits in the subtitle lane`: a diagram piece or label runs into another text or below y 1340. Move the box up (rows 0-13) or shorten the label.

## Fonts and Thai text
- Thai is IBM Plex Sans Thai (Regular, SemiBold, Bold), Latin and digits are Inter (500-700) and Inter Tight (800 for big numbers), all from `fonts/` (SIL OFL 1.1, licence texts included). The page waits for the fonts before it lays out the text, so line breaks use real glyph widths. There are no emoji: `lint` rejects them.
- A subtitle line longer than about 26 Thai characters is split into phrases; give `lines.<key>.cap` the phrases you want, with `["shown", "as spoken"]` for digits.
- Safe area failures (`check` / `safe`): text must stay in y 250-1520, nothing right of x 960 below y 900, and the picture area ends at y 1340 because the subtitle owns y 1356-1500.

## Voice (edge-tts)
- `edge-tts failed ... No audio was received`: the free Microsoft service throttles bursts or blocks the network. The script retries missing lines up to 3 times with pauses; run `voice` once more after a minute (finished lines are cached). If it keeps failing, use a provider key (`references/ai-providers.md`), make a silent clip (`new <slug> --silent`, or `sync --silent`), or run on your own computer. Do not loop.
- English text with a Thai voice (or the reverse) gives silence or this same error: set `video.json -> voice.voice` and `voice.language` to match the captions, and `<html lang>`.
- `no <section data-shot="x">` / `no caption for shot "x"`: every shot id in captions.js needs a `<section id="sc-x" data-shot="x">` in index.html, in the same order (`sync`).

## HyperFrames / Chrome
- `render` needs Chrome, Edge or Chromium (or HyperFrames' own headless shell). None found: `node "$SW" chrome` (about 100 MB download) or set `CHROME_PATH`.
- `audio_src_not_found assets/voice/voiceover.wav`: run `voice` first (or `sync --silent` for a silent clip).
- `check` hides HyperFrames' routine warnings (caption cross-fade overlap, nested #stage / #captions) and contrast notes. `check --verbose` shows them all.
- The first run downloads HyperFrames through `npx` (internet once, then cached).

## Render time
- Measured on an Apple-silicon Mac: a 27 s clip = about 8 s check + 26 s render + 5 s mix (about 1 s of render per second of video, 1.5 s with check and mix). If the render crashes on a headless server, add `--software`; `--quality draft` is faster for tests.

## Sound
- Everything is synthesized by ffmpeg / JS (no samples). `node "$SW" sfx --list` names every sound; the default has no scene-cut sound (set `sfx.scene_cut` in video.json to `"whoosh"` if you want one; it fits the `wipe` motion). An unknown cue name in captions.js stops `sfx` / `render` with the list of valid names.
- The final has no audio? `render` warns when the mean level is below -60 dB; check `music.mood` and the voice step.

## Windows
- Use `node "%SW%" ...` from PowerShell or cmd. `npx` is started through the shell automatically (`winfix.mjs`). Windows is untested here.
<!-- genhaha:f20b33ea5eae -->
