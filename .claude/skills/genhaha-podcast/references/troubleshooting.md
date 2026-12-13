# Troubleshooting

| Symptom | Cause / fix |
| --- | --- |
| `edge-tts is not available` | `python3 -m pip install --user edge-tts`, or a venv + `PC_PYTHON=<venv>/bin/python`, or install `uv` (then nothing else: `podcast.mjs` runs `uv run --with edge-tts`). `doctor` shows which one is used. |
| `edge-tts failed … No audio was received` | The free Edge read-aloud service is unofficial and drops a line now and then. `voice` already retries the missing lines 3 times; run it again. Cached lines (`assets/voice/line-*`) are reused. `pip install -U edge-tts` if Microsoft changed the protocol. |
| A name / number / English word is read wrong | Add `say` to that chunk with a phonetic spelling, re-run `voice`. English example sentences: give the chunk `voice: "en"`. |
| Voice too fast / slow | `video.json → voice.rate` (target chars/s; Thai default 14.4; `null` = natural), re-run `voice`. |
| Clip too short | Add `pause` (seconds) to the line before an example, raise `gap_shot` (0.6 s) or `tail`; do not slow the voice. |
| Karaoke words pop at the wrong time | `voice` prints how many lines got WordBoundary timings; lines below 50 % character match are spread evenly. Keep `say` close to `t`. |
| `no caption key "b3"` in the browser | `B()` key not in captions.js. |
| `atW: "word" not in line` | The word must be an exact substring of the line (brackets removed). For a word that is also inside an earlier word (`or` inside `for`), pass a longer piece such as `" or"`. |
| `caption speaker "x" is not defined in video.json → speakers` | Every `speaker` in captions.js must be an id in `video.json → speakers` (or that speaker's `name`). |
| Two speakers sound the same | `voice` prints `⚠ … share the voice`. Give each speaker a different `voice` in `video.json → speakers`; pick one man and one woman (`voice --list th-TH`). `assets/voice/voices.json` lists the voice of every line. |
| A circle does not light up | The caption has no `speaker`, or the id is not in `speakers`. `check` reports both. |
| Subtitle line has 3 rows / collides with the note | Keep a chunk ≤ ~55 Thai characters; split a long sentence into two chunks of the same speaker. |
| Safe-area hits | Text only between y 250 and 1520; the subtitle lane starts at y 1268. Move a note up with `P.note(text, { y: 1080 })`. |
| `timeline not registered` | A JavaScript error in index.html (the message lists it). |
| Chrome not found | Install Google Chrome / Chromium, or `CHROME_PATH=/path/to/chrome`. |
| Render is slow | About 1.5× faster than real time on an Apple-silicon Mac for a 40 s clip. `--quality draft` for test renders. |
| Audio silent | Look for `audio mean … dB` in the render output; `assets/voice/voiceover.wav` must exist (run `voice`). |
| Music too loud / not wanted | `video.json → music.level` (0.06–0.12) or `music.mood: "none"`, then `render --audio-only`. |
| Your own track | Put a track you have the rights to at `assets/music/bgm.wav` (or `.mp3`), set `music.mood: "file"`. |
<!-- genhaha:2358b87b825f -->
