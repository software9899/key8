# Troubleshooting

| Symptom | Cause / fix |
| --- | --- |
| `edge-tts is not available` | `python3 -m pip install --user edge-tts`, or a venv + `SK_PYTHON=<venv>/bin/python`, or install `uv` (then nothing else: `stickman.mjs` runs `uv run --with edge-tts`). `doctor` shows which one is used. |
| `edge-tts failed … No audio was received` | The free Edge read-aloud service is unofficial and drops a line now and then. `voice` already retries the missing lines 3 times; run it again. Cached lines (`assets/voice/line-*`) are reused. `pip install -U edge-tts` if Microsoft changed the protocol. |
| A name / number / English word is read wrong | Add `say` to that chunk with a phonetic spelling, re-run `voice`. English example sentences: give the chunk `voice: "en"`. |
| Voice too fast / slow | `video.json → voice.rate` (target chars/s; Thai default 14.4; `null` = natural), re-run `voice`. |
| Clip too short | Add `pause` (seconds) to the line before an example, raise `gap_shot` (0.6 s) or `tail`; do not slow the voice. |
| Karaoke words pop at the wrong time | `voice` prints how many lines got WordBoundary timings; lines below 50 % character match are spread evenly. Keep `say` close to `t`. |
| `no caption key "b3"` in the browser | `B()` key not in captions.js. |
| `atW: "word" not in line` | The word must be an exact substring of the line (brackets removed). For a word that is also inside an earlier word (`or` inside `for`), pass a longer piece such as `" or"`. |
| Chip warning `stays 1.1s, needs 1.9s` (`check`) | A chip must stay on screen 0.6 + 0.08 × characters seconds. Shorten the chip text, show it earlier (`at(key)+0.05`), or move its trigger to an earlier word. |
| Character covers a chip / the subtitle lane | Keep the floor at y 1410 and props in y 700–1000; at scale 1.05 the head starts near y 940, so chips (y 270–650) stay clear. `frames` then look at the sheet. |
| A prop is missing / blank | Check the name in `stickman2 cast` (page 4–5) and the options (`label`, `kind`). `check` prints the kit's own warnings. |
| Safe-area hits | Text only between y 250 and 1520; the white subtitle lane starts at y 1488 and is allowed down to 1700 in this look. Chips live at y 270–650. |
| `timeline not registered` | A JavaScript error in index.html (the message lists it). |
| Chrome not found | Install Google Chrome / Chromium, or `CHROME_PATH=/path/to/chrome`. |
| Render is slow | About 1.5× faster than real time on an Apple-silicon Mac for a 40 s clip. `--quality draft` for test renders. |
| Audio silent | Look for `audio mean … dB` in the render output; `assets/voice/voiceover.wav` must exist (run `voice`). |
| Music too loud / not wanted | `video.json → music.level` (0.06–0.12) or `music.mood: "none"`, then `render --audio-only`. |
| Your own track | Put a track you have the rights to at `assets/music/bgm.wav` (or `.mp3`), set `music.mood: "file"`. |
| Lines look straight, not hand-drawn | The wobble filter is off (`StickKit("#svg", { wobble: 0 })`) or the scene was built without `bg: "paper"`; remove the option. |
| `plate` says "did not work this time" / exit 3 | No key, wrong key, no credit or a rate limit: that shot keeps its code-drawn scene. Fix the key (`keys`) and run `plate --all` again; it only makes missing plates. Do not loop. |
| Plate has letters, a third character or a grey background | Reword only the SCENE sentence (no words in quotes, one or two characters), regenerate once. White background is blended away by *multiply*; grey is not. |
| Plate too big or too close to the number | The kit fits plates at 86 % size (`K.plate(S, src, {x,y,w,h})` to change). Put numbers in `S.top` (fixed layer, y ≈ 510) and keep the plate prompt's empty top. |
| Gemini picture "400 mime_type" | Fixed in this skill (JPEG is requested and converted to PNG). Update the skill if you still see it. |
<!-- genhaha:ba95890b09fd -->
