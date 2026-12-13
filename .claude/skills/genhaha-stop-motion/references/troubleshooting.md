# Troubleshooting

Run `node "$SMO" doctor` first (add `--online` to test edge-tts and which hosts are reachable).

## Red "scene.js data error" card, black or empty picture, "scene not ready"
- The scene is a plain 2D canvas painted by `engine/sm-kit.js`: no GPU or WebGL is needed. A wrong name (tabletop, piece, parameter, entry move, `@key:word`, shot id) shows a red card with the path, the valid names and a one-line fix; `check` and `sync` print the same list. Fix the data, run `check` again.
- `scene.js did not set window.SM_SCENE` / `cannot run`: scene.js must be ONE assignment `window.SM_SCENE = { ... }` with plain data (no functions, no variables outside it). A syntax error shows as "Unexpected token": run `node --check scene.js`.
- A shot is missing or the picture stays on the first shot: the shot ids of `scene.js`, `captions.js` and the `<section data-shot>` list in `index.html` must match. `node "$SMO" sync` rewrites the sections from scene.js; `voice` retimes them. Never edit the sections by hand.
- `@key:word` did not resolve: copy the word exactly as it is written in that line's `t` (spoken Thai, numbers as words); the key must exist in captions.js. Times without `@` are seconds from the start of the shot.
- Items are missing from a shot: the piece's `at` is later than the shot (shot lengths come from the voice), or `until` came first. `check` warns about pieces that never show.

## Text outside the safe area / on the subtitle lane
- `safe` (also run by `check` and `render`) reads every string the canvas paints, with its real position. A message "under the subtitle lane" means piece text ends below y 1330: move the piece up, shrink `size`, or shorten the words. Text must sit in y 250-1320 (subtitles use y 1350-1490); nothing right of x 960 below y 900.
- Pieces that slide or drop in cross the unsafe zone for a moment: only text that stays there for 1 s or more is reported.

## Fonts and Thai text
- Fonts are IBM Plex Sans Thai (subtitles) and Mali (hand-lettered tags), local files in `fonts/`, SIL OFL. `hyperframes check` "font used without @font-face": do not name another font in `index.html`; keep `sm.css`.
- Subtitle phrases are never split across rows: spaces inside a line are phrase breaks, put them between meaning groups, not inside a word. A phrase over about 26 characters without a space is reported by `check`.

## Voice (edge-tts)
- `edge-tts failed ... No audio was received`: the free Microsoft service throttles bursts or blocks the network. `voice` retries missing lines up to 3 times with pauses and caches finished lines; run it once more after a minute. If it keeps failing, use another network, a provider key (references/ai-providers.md), or make a silent clip: `new <slug> --silent` (video.json `"mode": "silent"`, no voice; the subtitles carry the story).
- English text with a Thai voice (or the reverse) gives silence or the same error: set `video.json -> voice.voice` and `voice.language` to match the captions.
- `no caption for shot "x"` / `no <section data-shot="x">`: every shot id in scene.js needs lines in captions.js (same id), and the other way round. Run `sync`.
- Changed the script or the shots? Run `voice` again (it retimes everything), then `check`.

## HyperFrames / Chrome
- `render` needs Chrome, Edge or Chromium (or HyperFrames' own headless shell). None found: `node "$SMO" chrome` (about 100 MB download) or set `CHROME_PATH`.
- `audio_src_not_found assets/voice/voiceover.wav`: run `voice` first (or make the clip silent).
- `check` hides HyperFrames' routine warnings. `check --verbose` shows them all.
- The first run downloads HyperFrames through `npx` (internet once, then cached).

## Render time
- Measured on an Apple-silicon Mac with Chrome: a 26 s clip took about 55 s from `render` to the finished file (check 11 s, picture 34 s, sound mix 7 s), roughly 2 s of work per second of video. The look draws the scene only 12 times per second of video, so it is light. If the render crashes on a headless server, add `--software`.

## Sound
- Everything is synthesized by ffmpeg / JS (no samples). `node "$SMO" sfx --list` names every sound. An unknown cue name in captions.js stops `sfx` / `render` with the list of valid names.
- The final has no audio? `render` warns when the mean level is below -60 dB; check `music.mood` and the voice step.
- You cannot hear the result in the terminal: listen to the finished file once (voice, English words, level of the music under the voice).

## Windows
- Use `node "%SMO%" ...` from PowerShell or cmd. `npx` is started through the shell automatically (`winfix.mjs`). Windows is untested here.
<!-- genhaha:46f49f85f614 -->
