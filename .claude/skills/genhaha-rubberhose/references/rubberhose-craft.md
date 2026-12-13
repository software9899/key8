# Rubber-hose — script and scene craft

The look: a 1930s cartoon on cream paper. Black ink, white gloves, noodle arms with no elbows, pie-cut eyes, a toothy grin, everything squashing on a steady ~0.5 s beat, and an old film over it all — lines that boil, grain, scratches and specks, a flicker, a vignette, and an iris-out at the end. One narrator (an old-time announcer) tells a short comic story; a character may lip-sync a line. A white Kanit subtitle with a thick black stroke sits **under the scene** (from y 1320). Best for a slapstick gag, a comic little story, a "how it really goes" moment, a fable with a twist — **≤ 30 s** (the demo is 26 s). Not for news, data or anything that needs real footage.

## Script (captions.js)
- **One narrator, no `who`.** Short, punchy, announcer-style lines (≤ ~40 Thai characters each, one or two subtitle rows). The character may say ONE short line himself (`man.say("p2")`) — usually the last.
- **Shape of a gag:** calm setup (2 lines) → the trouble arrives → three escalating tries that fail (slipper → racket ×10 → giant mallet) → the twist → a soft, different ending. Each try = one shot.
- **≤ 30 s.** About 300–350 Thai characters at 14.4 chars/s. A shorter clip is also a smaller file. Never slow or speed the voice to fit; cut a line or add a `pause`.
- **One shot = one beat, ≥ 3 s on screen** (`check` warns under 3 s), 2 lines per shot is the norm. A dramatic `pause: 0.35` before a reveal line ("ยุง ตัวเดียว!") also keeps a short shot ≥ 3 s.
- **Facts:** a comic story can be invented (say so in `video.json → story`); if the clip states a fact (mosquitoes find you by CO2 and warmth, only females bite …), it must be real and checkable — sources in `video.json → sources`, no invented numbers, studies or quotes.
- **Numbers as spoken** ("สิบรอบ"), `[brackets]` = yellow accent words (one or two per clip), `say` for words the voice reads wrong.
- **SFX on the words:** `sfx: "bonk@w:ข้างหู"`, `"swish@0.55"`, `"crash@w:โครม"`, `"buzz@0.1"`, `"slide@w:ถอนหายใจ"`, `"boing@0.05"`, `"slideup@w:ยิ้มเยาะ"`, `"pop@w:หมอน"` (`sfx --list`). One sound per gag, not on every line.
- **Natural, different closing:** a sweet or absurd twist that fits this story (he gives the mosquito a tiny pillow, "ราตรีสวัสดิ์ ยุงตัวเดียว", then one last double-take), never a stock line, no "เมนต์มาเลย".
- No emoji anywhere. Pace 14.4 Thai chars/s (`voice.rate`).

## Scenes (index.html)
- **Write in time order, per mover.** Each arm, leg, the proboscis, the camera and the bug's flight path remember where they ended at build time, so a tween written "earlier in time but later in the file" starts from the wrong place and the limb snaps. Keep each character's calls top to bottom by time; keep camera calls in one block in time order; give `bug.fly` waypoints in time order. `check` shows a `hose:` warning for each slip.
- **Times only from the voice:** `at(key)`, `end(key)`, `atW(key, "word")` (+ small offsets). Busy moves between two key times: spread them by a fraction of the gap (`mix(a, b, 0.5)` in the demo), so a faster or slower voice never puts a waypoint before the previous one.
- **Bounce on the beat:** `man.bounceBeat(t0, t1)` over every calm stretch, `S.beat(prop, …)` for the clock, the moon, a lamp. Stop the beat for a big action, restart it after.
- **The double-take** `man.take(t)` on the surprise word (eyes pop, body stretches, jaw drops). Faces on the meaning word: `faceTo(atW(...), "angry")`. Icons near the head (`star` on a hit, `sweat` on a sigh, `zzz` asleep, `bang` on the last surprise).
- **Hits:** wind-up pose → fast swing (0.1–0.14 s, `power3.in`) → `S.smear` arc → `S.shake` + `S.icon("star")` + a short `S.flash` on contact. Use shake only on hits.
- **The bug** stays readable: scale ≥ 0.4, faces the man (`flip`), buzzes while flying. For a close-up, cut with an iris and zoom the camera in (`S.cut(t, { type: "iris" })` + `S.cam(t, x, y, 2.3, 0)`), do not shrink the bug. **Never cover the nose or mouth** of the man with the bug or a prop when he talks; land it below the eye line.
- **Props simple, thick outlines, white fill:** a slipper, a racket, a mallet, a tiny pillow — a few svg paths each, held with `man.hold("R", svg)` and shown / hidden with `tl.set(g, { opacity })`.
- **Camera:** wide shots with the demo's `wide(t, fx, zoom, d)` (the bed / floor bottom stays at screen y 1310, the subtitle below it); zoom in for the surprise, out for the big swing; one move at a time. Close-ups (zoom 2+) after an iris.
- **Iris-out at the end** on the character's face: `S.iris(TOT - 0.9, x, y, 0.8, "close")`. An iris also hides a hard cut (camera jump, a teleport of the bug) between shots.
- **Old film is automatic.** Do not add another grain; the kit's is `#hgrain` (`Hose(tl, M, { grain: 0.35 })` to soften).
- Text lanes: the subtitle from y 1320 (2 rows end ≈ y 1490), an optional title card `.hl` at y ≈ 300 only in the first 3 s; everything readable stays in y 250–1520 and left of x 960 below y 900.

## Check loop
`voice` → `check` (missing keys, out-of-order tweens, shot lengths, emoji / images / CDN, safe area every 0.1 s) → `frames` and **look at the sheet**: the right face on each line, the bug readable and not over the face, the subtitle under the bed, props in the glove. `frames --at` several times 0.12 s apart across the lip-synced line to see the mouth open and close. Fix and repeat. Then `cover`, `render` (prints the file size: ~16 MB for 26 s), `frames --video … --every 2`.

## File size
Grain changes 12×/s and the lines boil 8×/s, so an uncapped encode is ~30 Mbit/s (the R&D clip: 119 MB for 34 s). `render` encodes h264 high at CRF 27 with a 5 Mbit/s cap (`video.json → encode`), ≈ 0.6 MB per second — the grain and the line wobble stay visible. Do not raise the cap for a phone clip.
<!-- genhaha:71f0edee535c -->
