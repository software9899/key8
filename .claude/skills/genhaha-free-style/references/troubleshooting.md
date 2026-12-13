# Troubleshooting

| Symptom | Cause / fix |
| --- | --- |
| `edge-tts is not available` | `python3 -m pip install --user edge-tts`, or a venv + `FS_PYTHON=<venv>/bin/python`, or install `uv` (then nothing else: `free.mjs` runs `uv run --with edge-tts`). `free doctor` shows which one is used. |
| `edge-tts failed … 403 / connect` | The free Edge read-aloud service is unofficial and needs internet; retry later. Cached lines (`assets/voice/line-*.mp3`) are reused, only new text is synthesized. Update the package (`pip install -U edge-tts`) if Microsoft changed the protocol. |
| A name / number / English word is read wrong | Add `say` to that chunk with a phonetic spelling (Thai script for English words), re-run `free voice`. |
| Voice too fast / slow | `video.json → voice.rate` (target chars/s; Thai default 14.4; `null` = natural), or `edge_rate: "+10%"` (changes the synthesis itself). Re-run `free voice`. |
| Karaoke words pop at the wrong time | `free voice` prints how many lines got WordBoundary timings; lines below 50 % character match fall back to an even spread. Usually caused by a `say` that differs a lot from `t` — keep them close. |
| `section #sc-x: no caption for shot "x"` | Every `<section data-shot>` needs a shot with that id in captions.js (or remove the section). |
| `no caption key "b3"` in the browser | `B()/at()/atW()` key not in captions.js. |
| `atW: "word" not in line` / `sfx word … not found` | The word must be an exact substring of the line text (brackets removed). |
| `timeline not registered` | A JavaScript error in index.html (the message lists it), or the GSAP CDN is unreachable (offline). |
| Chrome not found | Install Google Chrome / Chromium, or `CHROME_PATH=/path/to/chrome`. After one `free render`, HyperFrames' own chrome-headless-shell in `~/.cache/puppeteer` is found too. |
| Safe-area hits | Move the label down (`top ≥ 280px`), shorten it, or move it below the art; subtitles: keep `--sub-top ≈ 1290px` and lines ≤ ~60 chars (3 lines max). |
| Render is slow | Roughly real time on an Apple-silicon Mac. Big canvas loops (thousands of particles per frame) and blur filters cost most; keep them small. `--quality draft` for test renders. |
| Black or frozen canvas in the MP4 | Drawing depends on something other than `t` (timers, random, async image loads). Draw only inside `SCENE[shot](t, u)`. |
| Audio silent | Look for `audio mean … dB` in the render output; `assets/voice/voiceover.wav` must exist (run `free voice`). |
| Music too loud / not wanted | `video.json → music.level` (0.06–0.14) or `music.mood: "none"`, then `free render --audio-only`. |
| Want your own track | Put a track you have the rights to at `assets/music/bgm.wav` (or `.mp3`), set `music.mood: "file"`. |
| `No audio was received` from edge-tts | The free service sometimes refuses a single line or voice for a while. `free voice` retries; just run it again (cached lines are kept), or try the other voice (`--voice th-TH-NiwatNeural`). |
| A user image does not show | Path must be `assets/user/<name>.png` (copy the file there), the `<img class="asset">` needs `left/top/width` in its style and an animation that sets opacity to 1. |
<!-- genhaha:a1cec595132f -->
