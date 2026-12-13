# Troubleshooting

| Symptom | Cause / fix |
| --- | --- |
| `edge-tts is not available` | `python3 -m pip install --user edge-tts`, or a venv + `PW_PYTHON=<venv>/bin/python`, or install `uv` (then nothing else: `pw` runs `uv run --with edge-tts`). `pw doctor` shows which one is used. |
| `edge-tts failed … 403 / connect` | The free Edge read-aloud service is unofficial and needs internet; retry later. Cached lines (`assets/voice/line-*.mp3`) are reused, only new text is synthesized. Update the package (`pip install -U edge-tts`) if Microsoft changed the protocol. |
| A name / number / English word is read wrong | Add `say` to that chunk with a phonetic spelling (Thai script for English words), re-run `pw voice`. |
| Voice too fast / slow | `video.json → voice.rate` (target chars/s; Thai default 14.4; `null` = natural), or `edge_rate: "+10%"` (changes the synthesis itself). Re-run `pw voice`. |
| Karaoke words pop at the wrong time | `pw voice` prints how many lines got WordBoundary timings; lines below 50 % character match fall back to an even spread. Usually caused by a `say` that differs a lot from `t` — keep them close. |
| `section #sc-x: no caption for shot "x"` | Every `<section data-shot>` needs a shot with that id in captions.js (or remove the section). |
| `no caption key "b3"` in the browser | `B()/at()/atW()` key not in captions.js. |
| `atW: "word" not in line` / `sfx word … not found` | The word must be an exact substring of the line text (brackets removed). |
| `timeline not registered` | A JavaScript error in index.html (the message lists it), or the GSAP CDN is unreachable (offline). |
| Chrome not found | Install Google Chrome / Chromium, or `CHROME_PATH=/path/to/chrome`. After one `pw render`, HyperFrames' own chrome-headless-shell in `~/.cache/puppeteer` is found too. |
| Safe-area hits | Move the label down (`top ≥ 280px`), shorten it, or move it below the art; subtitles: keep `--sub-top ≈ 1290px` and lines ≤ ~60 chars (3 lines max). |
| Render is slow | ~0.7× realtime on an Apple-silicon Mac for a 180×320 canvas. Heavy per-pixel loops (`P.dither`, big `P.ring`) every frame cost most; draw fewer of them. `--quality draft` for test renders. |
| Black or frozen canvas in the MP4 | Drawing depends on something other than `t` (timers, random, async image loads). Draw only from `Pixel.clock`. |
| Audio silent | Look for `audio mean … dB` in the render output; `assets/voice/voiceover.wav` must exist (run `pw voice`). |
| Music too loud / not wanted | `video.json → music.level` (0.06–0.14) or `music.mood: "none"`, then `pw render --audio-only`. |
| Want your own track | Put a track you have the rights to at `assets/music/bgm.wav` (or `.mp3`), set `music.mood: "file"`. |
<!-- genhaha:54f65d2889b8 -->
