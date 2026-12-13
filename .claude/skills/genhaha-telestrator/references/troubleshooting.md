# Troubleshooting

| Symptom | Cause / fix |
| --- | --- |
| `edge-tts is not available` | `python3 -m pip install --user edge-tts`, or a venv + `TE_PYTHON=<venv>/bin/python`, or install `uv` (then nothing else: `telestrator.mjs` runs `uv run --with edge-tts`). `doctor` shows which one is used. |
| `edge-tts failed … No audio was received` | The free Edge read-aloud service is unofficial and drops a line now and then. `voice` already retries the missing lines 3 times; run it again. Cached lines (`assets/voice/line-*`) are reused. `pip install -U edge-tts` if Microsoft changed the protocol. |
| A name / number / English word is read wrong | Add `say` to that chunk with a phonetic spelling, re-run `voice`. English phrases: give the chunk `voice: "en"`. |
| Voice too fast / slow | `video.json → voice.rate` (target chars/s; Thai default 14.4; `null` = natural), re-run `voice`. |
| Clip too short | Add `pause` (seconds) to the line before a reveal, raise `gap_shot` or `tail`; do not slow the voice. |
| A circle lands before / after its word | `atW("key", "word")` uses the voice's word timings; `voice` prints how many lines got them. The word must be an exact substring of the line (brackets removed) — `check` lists words it cannot find. With OpenAI / Gemini / Cloudflare voices the timing is spread evenly (less exact). |
| `no caption key "b3"` in the browser / blank clip | `at("b3")`, `end("b3")` or `atW("b3", …)` names a key that is not in captions.js. `check` lists every missing key. |
| The camera / a zoomed thing lands in the wrong place | Never GSAP `scale` + `svgOrigin` or `x/y` on big SVG groups: use `T.cam`, `T.scl`, `T.pop` (they write matrices) and position with an outer `<g transform="translate(…)">`. |
| A mark shows up early when scrubbing back | A `fromTo` whose start state is visible. Start from `opacity: 0` (the kit's marks already do). |
| Marks pile up / a pin or label leaves the safe area after a zoom | Hide used marks before the next shot: `T.hide(el, at("next") - 0.05)`. |
| Safe-area hit on a pin, label or stamp | Pins not above screen y ≈ 310 (the digit box is ~60 px above the pin point); labels inside x 60–1020; the stamp at `y` ≥ 440 (it starts at 1.3×) and over the dark floor, not a light table (contrast). `check` samples every 0.1 s, so a 3-frame poke is caught. |
| Subtitle covers the scrubber | 9:16: lines ≤ ~46 Thai characters (2 rows from y 1228 end ≈ y 1420); `check` warns at > 50 and the safe-area pass flags any row below y 1460. 16:9: lines ≤ ~76 characters (2 rows from y 852 end ≈ y 1000); `check` warns at > 80, the pass flags rows below y 1010. Split the line. |
| I want the other shape (9:16 ↔ 16:9) | A project cannot switch: the scene is laid out by hand for each shape. Run `new <slug> --wide` (or without it) and copy the script (captions.js) over; re-flow the scene using `T.wide` / `T.W` / `T.AY`. |
| `dark flicker / blackout … lasts` warning | `T.flicker(t0, t1)` longer than 0.6 s (or a dark overlay left on). Keep the flicker ≤ 0.6 s and swap things on a dark step. |
| `timeline not registered` | A JavaScript error in index.html (the message lists it). |
| Chrome not found | Install Google Chrome / Chromium, or `CHROME_PATH=/path/to/chrome`, or `node "$TE" chrome`. |
| Render is slow | Neon glow filters cost time: about 1–2× real time on an Apple-silicon Mac (16:9 has 2.25× the pixels of 9:16, so expect it to take longer per clip second). `--quality draft` for test renders. |
| Audio silent | Look for `audio mean … dB` in the render output; `assets/voice/voiceover.wav` must exist (run `voice`). |
| Music too loud / not wanted | `video.json → music.level` (0.06–0.12) or `music.mood: "none"`, then `render --audio-only`. |
| Cue sounds missing / too loud | `sfx` fields in captions.js (`telestrator sfx` prints the cue list); gain with `"marker@w:word*0.7"`, then `render --audio-only`. |
| Your own track | Put a track you have the rights to at `assets/music/bgm.wav` (or `.mp3`), set `music.mood: "file"`. |
| A Thai word breaks across subtitle rows | Add it to `window.SUB_GLUE = ["รอยครีม", …]` before `M.subtitles()`, or put it in `[brackets]`. |
| HyperFrames `gsap_tween_tail` warning | Two tweens on the same element overlap (a camera move running into the next one). End the first earlier. Contrast warnings on neon labels are normal (the dark pill is not measured). |
<!-- genhaha:825b7c875374 -->
