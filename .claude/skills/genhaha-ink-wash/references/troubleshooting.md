# Troubleshooting

Run `node "$IW" doctor` first (add `--online` to test edge-tts and which hosts are reachable).

## Red "SCENE data error" card / blank page / "scene not ready"
- The scene is a plain 2D canvas + GSAP clock: no GPU or WebGL is needed. `node "$IW" lint` (also run by `check` and `sync`) prints every named error with the path (`shots.s3.parts[1].p`), what is wrong, a "did you mean" and the valid names. The page shows a red card (and paints nothing) until the list is empty.
- `node "$IW" catalog` lists every shot type (with its fields), piece, scape, palette, camera, transition and seal name.
- Every shot id in `scene.js` needs a chunk in `captions.js` and a `<section id="sc-<id>" data-shot="<id>">` in `index.html`: run `node "$IW" sync` after adding or removing shots.
- `scene.js` must be ONE assignment `window.IW_SCENE = { ... }` of plain data: no functions, no variables, no `Math.random`.
- A shot that shows a number (`detail` with `value`, `compare` with values) needs `source`: the real source, `"ความรู้ทั่วไป"`, or `"ตัวอย่างสมมติ"` for made-up numbers. This is an error, not a warning.
- `title too long` / `label too long`: shorten it (title ≤ 22 characters, `word` ≤ 8, `sub` ≤ 60, label ≤ 44, source ≤ 60).
- Text touching a piece or the subtitle is NOT detected by a script (all text is painted on a canvas): run `snapshot`, open `renders/frames/sheet.jpg`, and move `focus`, shrink `subjectS`/`s`, or shorten the label.

## Fonts and Thai text
- Titles, big words and numbers are Sriracha, subtitles and labels are Noto Serif Thai, both from `fonts/` (SIL OFL 1.1, licence texts included). There are no emoji: `lint` rejects them.
- A subtitle line longer than about 26 Thai characters is split into phrases; give `lines.<key>.cap` the phrases you want, with `["shown", "as spoken"]` for digits.
- Safe area (`check` / `safe`) is only partly automatic: text must stay in y 250-1520, nothing right of x 960 below y 900; the layout keeps title y ~330-480, picture y 600-1310, source line y ~1300, subtitle y ~1428. The scripts check text lengths; the position is checked by eye on the contact sheet.

## Voice (edge-tts)
- `edge-tts failed ... No audio was received`: the free Microsoft service throttles bursts or blocks the network. The script retries missing lines up to 3 times with pauses; run `voice` once more after a minute (finished lines are cached). If it keeps failing, use a provider key (`references/ai-providers.md`), make a silent clip (`new <slug> --silent`, or `sync --silent`), or run on your own computer. Do not loop.
- English text with a Thai voice (or the reverse) gives silence or this same error: set `video.json -> voice.voice` and `voice.language` to match the captions, and `<html lang>`.
- `no <section data-shot="x">` / `no caption for shot "x"`: every shot id in captions.js needs a `<section id="sc-x" data-shot="x">` in index.html, in the same order (`sync`).

## HyperFrames / Chrome
- `render` needs Chrome, Edge or Chromium (or HyperFrames' own headless shell). None found: `node "$IW" chrome` (about 100 MB download) or set `CHROME_PATH`.
- `audio_src_not_found assets/voice/voiceover.wav`: run `voice` first (or `sync --silent` for a silent clip).
- `check` hides HyperFrames' routine warnings (caption cross-fade overlap, nested #stage / #captions) and contrast notes. `check --verbose` shows them all.
- The first run downloads HyperFrames through `npx` (internet once, then cached).

## Render time
- Measured on an Apple-silicon Mac: a 26 s clip = about 9 s check + 31 s render + 4 s mix (14 Nov 2026) (about 1.2 s of render per second of video for this look when nothing else is rendering; the contact sheet and the cover add a little). If the render crashes on a headless server, add `--software`; `--quality draft` is faster for tests.

## Sound
- Everything is synthesized by ffmpeg / JS (no samples). `node "$IW" sfx --list` names every sound; the default has no scene-cut sound (set `sfx.scene_cut` in video.json to `"whoosh"` if you want one; it fits the ink transitions). An unknown cue name in captions.js stops `sfx` / `render` with the list of valid names.
- The final has no audio? `render` warns when the mean level is below -60 dB; check `music.mood` and the voice step.

## Windows
- Use `node "%IW%" ...` from PowerShell or cmd. `npx` is started through the shell automatically (`winfix.mjs`). Windows is untested here.
<!-- genhaha:a2da8ea518bc -->
