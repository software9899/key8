# Stickman talk — script and scene craft

The look: two flat-colour big-head stickmen (round head with a soft shade, rounded shirt body, thin line legs) on a teal ground with paper grain and a soft vignette, talking. Mouths flap on the real voice, hands gesture while they speak, faces change on the words. A white Kanit subtitle with a thick black stroke sits **under their feet**. Funny, warm, quick: a fun fact or a myth checked in a short Q&A, 25–60 s. Not for news, horror or anything that needs real footage.

## Script (captions.js)
- **Dialogue, two people.** One asks, one explains — or both get it half right. Every chunk has `who: "<id>"`; `video.json → speakers` gives each id a name and its own edge voice (`th-TH-NiwatNeural` man, `th-TH-PremwadeeNeural` woman — the only two Thai edge voices, so a dialogue is always one man + one woman on the free voice). Write each person's lines in their own register (ครับ / ค่ะ, ผม / หนู) to match the voice.
- **Hook = a question or a claim in the first line** ("ลุงคะ น้ำผึ้งเปิดมาสามปียังกินได้ไหม"), the answer comes after a beat. Big title (`S.title`) only in the first 3 s.
- **Real facts only.** Checkable, hedged where the science is ("ว่ากันว่า"), no invented numbers, studies or quotes. Put the sources in `video.json → sources`. A safety caveat when it matters (honey: not for babies under one year).
- **One shot = one set or camera idea, 3–9 s** (`check` warns under 3 s), 1–3 lines. Lines ≤ ~55 Thai characters: the subtitle under the feet has room for 3 rows (talk) before y 1520.
- **Numbers as spoken** ("สามพันปี"), `[brackets]` = yellow accent words, `say` for names / English the voice reads wrong.
- **Natural, different closing:** a punchline between the two (the kid is thirty, "งั้นกินเลย"), or a small question that fits this topic. Never the same stock line twice, no "เมนต์มาเลย".
- No emoji anywhere. Pace 14.4 Thai chars/s (`voice.rate`); add a line or a `pause` instead of slowing the voice.

## Scenes (index.html)
- **Characters once, at the top**, named like the speaker ids (`const kid = S.char(...)`, `const prof = S.char(...)`), left and right of the frame (x ≈ 310 and 780, `s: 0.95`, the right one `flip: true`). They keep their side for the whole clip. Give each one a look that reads at a glance: skin/shirt colours, `hair: "einstein"`, `glasses`, `mustache`, or an svg in `parts.head` (the demo's bob + bow).
- **`X.say(key)` for every line** of that person (mouth + gestures). Add a face on the meaning word: `prof.face(atW("n1", "ไม่มีวัน"), "grin")`, a pose on the punch (`pointUp`, `shrug`, `facepalm`), and give the listener a reaction (`surprised`, `think`, `smug`) a beat after the line starts. `sway()` both for the whole clip so nobody is frozen.
- **Camera = who is talking.** Zoom 1.2–1.35 on the speaker at the start of their line, back to 1.0 for two-shots. Use the demo's `cam(t, x, zoom, d)` helper so the feet stay at y 1210 and the subtitle is always under them. One move at a time; end a long slow push before the next starts.
- **Sets** with `S.layer` + `S.cut(at(key) - 0.12, from, to)` for a change of place (a tomb, a lab, a kitchen) or a cutaway that explains the mechanism (the honey jar where germs die). In a cutaway `hide()` the characters and keep the voice-over (`X.say(key, { gest: false })`), `show()` them after.
- **Gags:** `S.icon` (bang, quest, sweat, vein, heart, zzz) near a head on the word, `S.shake` at most a few times per clip, `S.flash` for the ending, props in a hand with `hold()`.
- Text lanes: the hook title at y ≈ 290 (first 3 s), the subtitle from y 1245; everything readable stays in y 250–1520 and left of x 960 below y 900.

## Check loop
`voice` → `check` (missing keys, wrong mouth, shot lengths, safe area) → `frames` and **look at the sheet**: right faces on each line, a mouth open on the speaker, subtitles under the feet, nobody cut in half except on purpose during a zoom. Fix and repeat. Then `cover`, `render`, `frames --video`.
<!-- genhaha:a4065275ab64 -->
