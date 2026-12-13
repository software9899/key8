# Troubleshooting

Run `node "$UK" doctor` first (add `--online` to test edge-tts and which hosts are reachable).

## Black or empty picture
- The picture is plain SVG: no GPU and no WebGL needed (`--software` is not needed either). `doctor` checks that headless Chrome starts.
- `snapshot` / `check` print a page error: read the text. A typo in the SCENE gives a named error with the valid choices and a "did you mean" (`check` lists every one at once). A JavaScript syntax error in `index.html` shows as "Unexpected token": run `node --check` on a copy of the script.
- The first 0.4 s of every shot shows the two indigo door leaves opening: a dark/closed frame there is normal (snapshot at 0.8 s or later).
- Part appears too early / never: its time is wrong. `"@key"` = start of that caption line, `"@key:word"` = that word spoken, plain numbers = seconds from the shot start.
- A head hidden behind the subtitle card: keep people out of y 1320-1500 (`y: "below"` / `y: "above"`); `check` fails when a head is inside the band.

## Fonts and Thai text
- Subtitles are HTML in Kanit (`look.css`, local); the title cartouche and its seal are SVG text in Sriracha (OFL, Thai handwriting). Each title row must be one short word (<= 9 characters).
- `hyperframes check` "font used without @font-face: kanit": the inline `<style>` of `index.html` names Kanit — remove it; the font is inherited from `look.css`.

## Voice (edge-tts)
- `edge-tts failed … No audio was received`: the free Microsoft service throttles bursts or blocks the network. The script retries missing lines up to 3 times with pauses; run `voice` once more after a minute (finished lines are cached). If it keeps failing, use another network, a provider key (references/ai-providers.md), or render silent (`"mode": "silent"` in video.json, no `<audio>`, `#root data-duration` set by you).
- English text with a Thai voice (or Thai text with an English voice) gives silence or this same error: set `video.json → voice.voice` and `voice.language` to match the captions.
- `no <section data-shot="x">` / `no caption for shot "x"`: every key in `SCENE.shots` needs a `<section data-shot>` in index.html and at least one line with that `id` in captions.js (the red card lists the script shots).

## HyperFrames / Chrome
- `render` needs Chrome, Edge or Chromium (or HyperFrames' own headless shell). None found → `node "$UK" chrome` (about 100 MB download) or set `CHROME_PATH`.
- `audio_src_not_found assets/voice/voiceover.wav`: run `voice` first (or remove the `<audio>` for a silent clip).
- `check` hides HyperFrames' routine warnings (caption cross-fade overlap, full-screen SVG layer). `check --verbose` shows them all.
- The first run downloads HyperFrames through `npx` (internet once, then cached).

## Long render times
- Ukiyoe scenes are light (flat SVG, no filters): measured about 0.8 s of render per second of video on a laptop with a GPU; a 22 s clip makes a ~8 MB file at crf 21.

## Sound
- Everything is synthesized by ffmpeg / JS (no samples). `node "$UK" sfx --list` names every sound. An unknown cue name in captions.js stops `sfx` / `render` with the list of valid names.
- The final has no audio? `render` warns when the mean level is below -60 dB; check `music.mood` and the voice step.
- Loops (ambience beds, see `sfx --list`) play from their cue to the end of the clip; start them on the line where they should begin and keep them out of scenes where they would be wrong (a rain bed under a dry dawn scene).

## Windows
- Use `node "%MS%" …` from PowerShell or cmd. `npx` is started through the shell automatically (`winfix.mjs`). Windows is untested here.
<!-- genhaha:ced9e30192bd -->
