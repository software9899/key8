# Stickman ink — script and scene craft

The look: a thick black-line stickman (white round head, one-line body, round black fists and feet) on a grey radial vignette with grain, plus cute flat side characters — a round black blob with big white eyes, a grey trash can with a hinged lid. Gags are physical and land on the spoken word. A white Kanit subtitle with a thick black stroke sits **under the feet** (from y 1335). A tiny silent-comedy story with a warm turn, 20–45 s, told by one narrator.

## Script (captions.js)
- **One narrator** (`th-TH-NiwatNeural` by default, or `th-TH-PremwadeeNeural`): third person, short, deadpan ("เขาแค่อยากทิ้งขยะ"). No `who` on narration lines. A character that speaks on screen gets `who` + `video.json → speakers` and its own `X.say(key)`.
- **Story shape:** a plain everyday wish → something odd appears → the same action repeats and escalates (rule of three, a loop) → a peak (rage, a fall, a grab) → a warm or absurd turn → a short closing line that explains why it ends happily. Every clip a different ending; no stock "เมนต์มาเลย".
- **Fiction is fine, but say it:** `ai_disclosure` "เรื่องแต่ง"; if a fact appears (an animal, a law, a number), it must be real and listed in `video.json → sources`.
- **Lines ≤ ~40 Thai characters:** the subtitle under the feet has room for only 2 rows before y 1520 (`check` warns over 44, the safe-area check fails on a 3rd row).
- **One shot = one gag beat, 3–9 s** (`check` warns under 3 s): lengthen the line, merge beats, or put a `pause` on the first line of the next shot to hold a reaction.
- Numbers as spoken, `[brackets]` = yellow accent, no emoji. Pace 14.4 Thai chars/s.

## Scenes (index.html)
- **Cast once at the top:** `S.char` (the man, `s: 1.0`, stands at y 1230), `S.can` and `S.blob` (put the blob in `can.slot` so it sits inside the can; move `blob.root` y between hidden −80 and popped −330). Keep each one on its side of the frame.
- **Gags on words:** `atW(key, "word")` for the exact moment (`sink(atW("q1", "กดมัน"))`); repeated gags in a `for` loop with times as fractions of the line (`r0 + k * (end("r1") - r0) / 4`) — no tokens needed.
- **Faces and poses carry the acting** (no mouth: the narrator speaks): neutral → worried → surprised → angry → happy. Poses with `{ L: [angle, elbow], R: [angle, elbow] }` for pressing, grabbing, giving; the kit swings ink arms outward by itself so they clear the one-line body.
- **Walks:** `walk(t0, t1, toX)` enters a character from off screen; legs are together again at `t1`.
- **Camera:** the demo's `cam(t, x, zoom, d)` keeps the feet at y 1300 so the subtitle stays under them; push in 1.15–1.4 on the gag, back to 1.0 for the warm end. One move at a time.
- **Icons on the head:** `S.icon("vein" | "sweat" | "bang" | "quest" | "heart", x, y, t)`; `S.shake` for the peak only, `S.flash` once.
- Props as svg strings (`add(S.world, svg)` or `man.hold("R", svg)`), thick black outline (`stroke-width` 5–9, `T.line`), flat fills, one or two accent colours.
- Text lanes: the hook title at y ≈ 290 (first 3 s), the subtitle from y 1335; everything readable stays in y 250–1520 and left of x 960 below y 900.

## Check loop
`voice` → `check` (missing keys, shot lengths, line length, safe area) → `frames` and **look at the sheet**: each gag visible on its line, faces readable, the blob inside the can when hidden, legs together when standing, subtitles under the feet. Fix and repeat. Then `cover`, `render`, `frames --video`.
<!-- genhaha:381a7fa71147 -->
