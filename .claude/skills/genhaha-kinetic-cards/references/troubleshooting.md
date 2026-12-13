# Troubleshooting

Run `node "$KC" doctor` first (add `--online` to test edge-tts and which hosts are reachable).

## Black or empty picture / "scene not ready" / "SCENES has N error(s)"
- The scene is plain HTML + CSS + GSAP: no GPU or WebGL is needed. `snapshot` / `check` print "scene not ready after 20 s" or a page error: read the text. A wrong name in SCENES (scene type, shot id, background letter, wipe, fx, anim, meter, list style, caption key) gives a named error with "Did you mean …" and the valid list; `check` prints every one at once. A JavaScript syntax error in `index.html` shows as "Unexpected token …": copy the `<script>` body to a file and run `node --check` on it.
- `SCENES has N error(s)` comes from `KCFinish()` — keep it as the LAST line of the page script, after `window.__timelines["main"] = tl; tl.seek(0);`.
- A scene that shows only a background colour or is missing: its `<section id="sc-<shot>">` was not retimed (run `voice`), the shot id in captions.js differs from `data-shot`, or the scene has an error (it is drawn empty until fixed).
- "the word X is not said in line K": every word on screen must be part of the spoken line. Fix the spelling, or write `shown|spoken` (e.g. `40%|สี่สิบเปอร์เซ็นต์`).

## Wrong size / wrong shape
- The size comes from `video.json` (`aspect`, `width`, `height`) and must match `index.html` (`#root data-width/height`). `check` says "aspect mismatch" when they differ: run `kinetic aspect 9:16` (or `16:9`), which patches both. `render` ffprobes the result and stops if it is not 1080×1920 / 1920×1080.
- After changing the aspect always `snapshot` and look: the layout is recomputed (left-aligned type and two-column lists in 16:9).
- A hand-edited `look.css` must keep `html, body { width: var(--w, 1080px); height: var(--h, 1920px) }` — the sizes come from the `:root` style in `index.html`.

## Fonts and Thai text
- Text is Kanit from `look.css` (local `assets/fonts`). `hyperframes check` "font used without @font-face: kanit": the inline `<style>` of `index.html` names Kanit — remove it.
- Rows are fitted with a Kanit ExtraBold width table. A row that looks too wide or too narrow means another font is in use.
- The small spoken line wraps to 2 rows at most; a line longer than ~34 Thai glyphs gets 3 rows and leaves the safe area: split it into two chunks.

## Safe area
- `check` / `render` measure every visible text every 0.5 s: 9:16 text must be inside y 250–1520 and not right of x 960 below y 900; 16:9 inside x 90–1830, y 60–1000. Words still sliding or scaling in are skipped. Big words are measured by their line box plus a small tone-mark allowance above.
- A violation names the time, the card and the text: shorten the row, or move words (`split` rows only slide in where they fit).

## Voice (edge-tts)
- `edge-tts failed … No audio was received`: the free Microsoft service throttles bursts or blocks the network. The script retries missing lines up to 3 times with pauses; run `voice` once more after a minute (finished lines are cached). If it keeps failing, use another network, a provider key (references/ai-providers.md), or render silent (`"mode": "silent"` in video.json, no `<audio>`, `#root data-duration` set by you).
- English text with a Thai voice (or the reverse) gives silence or this same error: set `video.json -> voice.voice` and `voice.language` to match the captions, and `<html lang>`.
- `no <section data-shot="x">` / `no caption for shot "x"`: every shot id in captions.js needs a `<section id="sc-x" data-shot="x">` in index.html, in the same order.
- Words land late or early: `voice` prints "word timings on N/M lines". A line that fell back to an estimate lands by position; re-run `voice --force` or reword.

## HyperFrames / Chrome
- `render` needs Chrome, Edge or Chromium (or HyperFrames' own headless shell). None found: `node "$KC" chrome` (about 100 MB download) or set `CHROME_PATH`.
- `audio_src_not_found assets/voice/voiceover.wav`: run `voice` first (or remove the `<audio>` for a silent clip).
- `content_overlap` on a counter or word during a wipe: a card that is leaving overlaps the next one for 0.28 s; the kit hides the outgoing counter, so this means an own overlay element was added.
- `check` hides HyperFrames' routine info/warnings; `check --verbose` shows them all.
- The first run downloads HyperFrames through `npx` (internet once, then cached).

## Render time
- Measured on an Apple-silicon Mac: a 27 s clip = about 6 s check + 16 s render + 3 s mix, both shapes. If the render crashes on a headless server, add `--software`.

## Sound
- Everything is synthesized by ffmpeg / JS (no samples). `node "$KC" sfx --list` names every sound. An unknown cue name in captions.js stops `sfx` / `render` with the list of valid names.
- The final has no audio? `render` warns when the mean level is below -60 dB; check `music.mood` and the voice step.

## Windows
- Use `node "%KC%" ...` from PowerShell or cmd. `npx` is started through the shell automatically (`winfix.mjs`). Windows is untested here.
<!-- genhaha:59e457919da0 -->
