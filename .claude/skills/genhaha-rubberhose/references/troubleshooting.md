# Troubleshooting

| Symptom | Cause / fix |
| --- | --- |
| `edge-tts is not available` | `python3 -m pip install --user edge-tts`, or a venv + `RH_PYTHON=<venv>/bin/python`, or install `uv` (then nothing else: `rubberhose.mjs` runs `uv run --with edge-tts`). `doctor` shows which one is used. |
| `edge-tts failed … No audio was received` | The free Edge read-aloud service is unofficial and drops a line now and then. `voice` already retries the missing lines 3 times; run it again once. Cached lines (`assets/voice/line-*`) are reused. `pip install -U edge-tts` if Microsoft changed the protocol. |
| A name / number / English word is read wrong | Add `say` to that chunk with a phonetic spelling, re-run `voice`. |
| Voice too fast / slow | `video.json → voice.rate` (target chars/s; Thai default 14.4; `null` = natural), re-run `voice`. |
| Clip too long (> 30 s) | Cut a line or merge two beats; this look is a gag, it plays best at ≤ 30 s. Never speed the voice past 14.4 chars/s to fit. |
| `no caption key "b3"` in the browser / blank clip | `say("b3")`, `at("b3")`, `end("b3")`, `atW("b3", …)` or `["b3", …].map(at)` names a key that is not in captions.js. `check` lists every missing key. |
| `atW: "word" not in line` | The word must be an exact substring of the line (brackets removed). |
| `hose: a limb tween at … is written after one at …` | Each arm / leg / the proboscis remembers where it ended at build time. Write that character's `.to()` / `pose()` / `say(..., { gest })` calls in time order, top to bottom. An arm jumps or snaps back when this is ignored. |
| `hose: S.cam at … is written after one at …` | Camera calls in time order too (one block, like the demo). |
| `hose: bug.fly waypoint … comes before …` | Waypoints `[t, x, y, rot]` in time order. Busy moves between two key times: spread them with a fraction of the gap (`mix(a, b, 0.5)` in the demo), not with fixed offsets — a faster voice moves the key times closer. |
| `hose: bug.scale(…) makes the bug tiny` | Keep the bug ≥ 0.4 of its size; for a close-up zoom the camera in (`S.cam(t, x, y, 2.3, 0)` behind an iris) instead of shrinking the bug. |
| The bug covers the man's eyes or mouth | Land it lower or to the side (the demo lands it at scale 0.5 on the tip of the nose, below the eye line, under a 2.3× close-up). |
| Something drifts hundreds of pixels when it scales | A group was both moved (x, y) and rotated / scaled (svgOrigin). Use two nested groups: the outer only moves, the inner only rotates / scales (the kit's characters, bug, gloves and icons are built this way). |
| The camera jumps wrong on a hard cut | Use `S.cam(t, …, 0)` (the kit turns d = 0 into a 1 ms tween) — never `tl.set` with an svgOrigin. |
| Double grain / grey haze | Something uses `#grain` (look.css styles that id). The kit's grain is `#hgrain`; `check` warns. Strength: `Hose(tl, M, { grain: 0.35 })`. |
| Subtitle covers the scene | On wide shots use the demo's `wide(t, fx, zoom, d)` camera helper: the bed / floor bottom lands at screen y 1310, just above the subtitle (from y 1320). Close-ups may sit behind the subtitle. |
| Long subtitle line | `check` warns above 40 characters (a 3rd row would run past y 1520). Split into two chunks. |
| Safe-area hits | All text between y 250 and 1520 and left of x 960 below y 900 (`check` samples every 0.1 s). |
| `timeline not registered` | A JavaScript error in index.html (the message lists it). |
| Chrome not found | Install Google Chrome / Chromium, or `CHROME_PATH=/path/to/chrome`, or `node "$RH" chrome`. |
| Final file too big | Film grain (12×/s) and line boil (8×/s) are expensive to encode. `render` caps the bitrate (`video.json → encode: { crf: 27, maxrate: "5M" }` ≈ 16 MB for 26 s). Lower `maxrate` to `"4M"` or the grain (`Hose(tl, M, { grain: 0.35 })`) if a platform asks for less. |
| Render is slow | About 40 s of rendering for a 26 s clip on an Apple-silicon Mac, plus ~25 s for the final encode (`preset: "slow"`; `"medium"` is faster, a bit bigger). |
| Audio silent | Look for `audio mean … dB` in the render output; `assets/voice/voiceover.wav` must exist (run `voice`). |
| Music too loud / not wanted | `video.json → music.level` (0.06–0.12) or `music.mood: "none"`, then `render --audio-only`. |
| Your own track | Put a track you have the rights to at `assets/music/bgm.wav` (or `.mp3`), set `music.mood: "file"`. |
| A Thai word breaks across subtitle rows | Add it to `window.SUB_GLUE = ["ตัวเดียว", …]` before `M.subtitles()`, or put it in `[brackets]`. |
| HyperFrames `gsap_tween_tail` warning | Two tweens on the same part overlap (a camera move running into the next one). End the first earlier. |
<!-- genhaha:71f0edee535c -->
