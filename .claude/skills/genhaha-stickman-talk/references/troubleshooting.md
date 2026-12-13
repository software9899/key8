# Troubleshooting

| Symptom | Cause / fix |
| --- | --- |
| `edge-tts is not available` | `python3 -m pip install --user edge-tts`, or a venv + `TK_PYTHON=<venv>/bin/python`, or install `uv` (then nothing else: `stickman-talk.mjs` runs `uv run --with edge-tts`). `doctor` shows which one is used. |
| `edge-tts failed … No audio was received` | The free Edge read-aloud service is unofficial and drops a line now and then. `voice` already retries the missing lines 3 times; run it again. Cached lines (`assets/voice/line-*`) are reused. `pip install -U edge-tts` if Microsoft changed the protocol. |
| A name / number / English word is read wrong | Add `say` to that chunk with a phonetic spelling, re-run `voice`. English example sentences: give the chunk `voice: "en"`. |
| Voice too fast / slow | `video.json → voice.rate` (target chars/s; Thai default 14.4; `null` = natural), re-run `voice`. |
| Clip too short | Add `pause` (seconds) to the line before an example, raise `gap_shot` (0.6 s) or `tail`; do not slow the voice. |
| Karaoke words pop at the wrong time | `voice` prints how many lines got WordBoundary timings; lines below 50 % character match are spread evenly. Keep `say` close to `t`. |
| `no caption key "b3"` in the browser / blank clip | `X.say("b3")`, `at("b3")` or `atW("b3", …)` names a key that is not in captions.js. `check` lists every missing key. |
| `atW: "word" not in line` | The word must be an exact substring of the line (brackets removed). For a word that is also inside an earlier word (`or` inside `for`), pass a longer piece such as `" or"`. |
| The wrong mouth moves | `kid.say("n1")` but line n1 is `who: "prof"`. Name character variables like the speaker ids; `check` warns on a mismatch. |
| A mouth never moves | The line has no `X.say(key)`, or `timing.js` is empty (run `voice`). Narration lines (no `who`) move no mouth on purpose. |
| Subtitle covers the legs | The camera moved the floor below the subtitle. Use the demo's `cam(t, x, zoom)` helper (keeps the feet at y 1210 talk / 1300 ink) instead of raw `S.cam(t, x, y, zoom)`; zoom ≤ 1.4 or heads hit the top. |
| Unknown face or pose | Faces: neutral happy grin surprised sad angry smug worried shock think. Poses: idle talk1 talk2 talk3 point pointUp shrug hips up hold facepalm fist grab, or `{ L: [angle, elbow], R: [angle, elbow] }`. |
| Safe-area hits | All text between y 250 and 1520 and left of x 960 below y 900 — the subtitle too (talk from y 1245 = 3 rows, ink from y 1335 = 2 rows). Split long lines. |
| `timeline not registered` | A JavaScript error in index.html (the message lists it). |
| Chrome not found | Install Google Chrome / Chromium, or `CHROME_PATH=/path/to/chrome`. |
| Render is slow | About 1.5× faster than real time on an Apple-silicon Mac for a 40 s clip. `--quality draft` for test renders. |
| Audio silent | Look for `audio mean … dB` in the render output; `assets/voice/voiceover.wav` must exist (run `voice`). |
| Music too loud / not wanted | `video.json → music.level` (0.06–0.12) or `music.mood: "none"`, then `render --audio-only`. |
| Your own track | Put a track you have the rights to at `assets/music/bgm.wav` (or `.mp3`), set `music.mood: "file"`. |
| A Thai word breaks across subtitle rows | Add it to `window.SUB_GLUE = ["น้ำผึ้ง", …]` before `M.subtitles()`, or put it in `[brackets]`. |
| HyperFrames `gsap_tween_tail` warning | Two tweens on the same part overlap (a camera move running into the next one, a pose before the end pose of `say`). End the first earlier (the demo shows `Math.min(...)` durations). Contrast warnings on the yellow title are normal (the black stroke is not measured). |
<!-- genhaha:a4065275ab64 -->
