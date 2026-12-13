# Troubleshooting

Run `node "$LG" doctor` first (add `--online` to test edge-tts and which hosts are reachable).

## Red error card / "scene not ready" / "SCENE data error"
- The scene is plain SVG + GSAP: no GPU or WebGL is needed. `sync` / `check` print the full list of named errors (path, problem, fix): unknown theme / kind / intro / payoff / icon, an x value that is not in `x`, a beat whose shot is not in captions.js, an anchor word that is not in the line, a bad time string, `compare.y` of the wrong length. Most carry "did you mean …?" and the list of valid values. Fix them all; the page shows a red error card until the list is empty.
- `beats` is an object keyed by shot id (`s1: { to: 2000 }`); every id needs a chunk in `captions.js` and a `<section id="sc-<id>" data-shot="<id>">` (`sync` writes the sections).
- A blank stage: the sections were not retimed (run `sync`, then `voice`), or the shot id differs between `captions.js`, the section and `beats`.
- The number looks wrong: it counts along the curve and stops on the real value at each milestone; a milestone `to` that is not the x you meant lands on a different value. Check `renders/frames/sheet.jpg` at the landing frames against your data file.
- `data worldbank` prints `✗ missing values`: the indicator has gaps for those years; cut the range with `--from/--to` or ask the user.

## Layout warnings and a crowded picture
- `check` prints `[lg]` warnings from the engine: a text too wide (shorten it or add "\n"), > 8 milestones, a shot that holds > 6.5 s, a big number that shrinks (use `unit.scale` and a word suffix). HyperFrames may warn about a label overlapping for a few frames while the intro fades: that is the cross-fade, not a layout bug.
- 16:9: `new --aspect 16:9` or `aspect 16:9`. The layout is chosen from #root data-width/height; `frames` then shows a 4-per-row sheet. A 16:9 render has 2.25x the pixels, so it takes longer (see SKILL.md).

## Fonts and Thai text
- Text is Kanit from `look.css` (local `assets/fonts`, SIL OFL). `hyperframes check` "font used without @font-face": an inline style names another font — remove it.
- The caption (`sub`) is 46 px in 9:16 (max 2 lines of ~34 Thai characters) and 52 px in 16:9 (2 lines of ~60): a longer one wraps to a third line and `check` warns. Shorten it.
- Safe area failures (`check` / `safe`): 9:16 text must stay in y 250-1520 and left of x 960 below y 900; 16:9 in x 90-1830, y 60-1000. A note that leaves the frame: shorten it or change its `side`. The chart does not move, but `safe` skips the first 0.9 s of each shot while the intro fades.

## Voice (edge-tts)
- `edge-tts failed … No audio was received`: the free Microsoft service throttles bursts or blocks the network. The script retries missing lines up to 3 times with pauses; run `voice` once more after a minute (finished lines are cached). If it keeps failing, use a provider key (`references/ai-providers.md`) or run on your own computer. Do not loop.
- English text with a Thai voice (or the reverse) gives silence or this same error: set `video.json -> voice.voice` and `voice.language` to match the captions, and `<html lang>`.
- `no <section data-shot="x">` / `no caption for shot "x"`: every shot id in captions.js needs a `<section id="sc-x" data-shot="x">` in index.html, in the same order.

## HyperFrames / Chrome
- `render` needs Chrome, Edge or Chromium (or HyperFrames' own headless shell). None found: `node "$LG" chrome` (about 100 MB download) or set `CHROME_PATH`.
- `audio_src_not_found assets/voice/voiceover.wav`: run `voice` first (or remove the `<audio>` for a silent clip).
- `check` hides HyperFrames' routine warnings (caption cross-fade overlap, nested #stage / #captions) and contrast notes. `check --verbose` shows them all.
- The render stops with "the render is WxH but the project is …": `#root` and `video.json` disagree; run `aspect`.
- The first run downloads HyperFrames through `npx` (internet once, then cached).

## Render time
- Measured on an Apple-silicon Mac: a 46 s clip = about 40 s check + 80 s render + 10 s mix, 16:9 and 9:16 alike. SVG filters (line boil, grain) are the cost; `--quality draft` is faster for tests. If the render crashes on a headless server, add `--software`.

## Sound
- Everything is synthesized by ffmpeg / JS (no samples). `node "$LG" sfx --list` names every sound. An unknown cue name in captions.js stops `sfx` / `render` with the list of valid names.
- The final has no audio? `render` warns when the mean level is below -60 dB; check `music.mood` and the voice step.

## Windows
- Use `node "%SB%" ...` from PowerShell or cmd. `npx` is started through the shell automatically (`winfix.mjs`). Windows is untested here.
<!-- genhaha:8a12695c43f7 -->
