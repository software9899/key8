# Telestrator — script and scene craft

The look: a still **top-down scene** (a table, a pitch, a road crossing, a kitchen) on a dark teal floor, and an analyst who **draws on it while
talking** — hand-drawn neon circles, arrows, dotted trails, line-of-sight cones, distance rulers, numbered pins, a spotlight, a freeze frame and a
rubber stamp at the end. Broadcast chrome sells it: "REPLAY ▶ 0.25×" bug, a scrubber with keyframe ticks, scanlines, a vignette and a soft VHS band.
One narrator, quick and a little dramatic, like a TV football pundit. 25–45 s. Good for "who did it?", "what really happened in that second?",
comic household cases, a famous play or moment explained step by step, a myth checked frame by frame. Not for news footage or real accidents.

## Script (captions.js)

- **Hook in the first line:** the situation and the question ("ที่โต๊ะนี้ เหลือเค้กอยู่ชิ้นเดียว · ใครกินเค้กชิ้นสุดท้าย"). The freeze frame holds until the replay starts.
- **Shots = steps of the analysis.** 4–7 shots, each one idea, 3–9 s, 1–3 lines: the suspects / the setup → the first lead (and why it is wrong) →
  the second lead (measured) → the twist (lights out, an angle we missed) → the evidence (x-ray, zoom) → the verdict + stamp.
- **Name what you draw.** Every mark has a word in the line that names it: "**คนที่สาม**เอื้อมมือ" → the circle lands on `atW("r1", "คนที่สาม")`.
  A mark nobody names is clutter; a named thing nobody marks is a missed beat.
- **Real facts only.** A true event (a famous goal, a historic moment, how a trick works) must be told as it happened — real names, real
  numbers, no invented quotes, statistics or "experts"; hedge what is uncertain; sources in `video.json → sources`. A **comic case** (the cake and the
  cat) is fine when it is obviously made up — then nothing in it pretends to be a fact. Never accuse a real private person.
- **Measurements on rulers** are either real (a real pitch is 105 × 68 m, a penalty spot is 11 m from the goal line) or obviously part of the joke.
- **Thai at ~14.4 chars/s** (30 s ≈ 400 chars). Lines ≤ ~46 Thai characters (2 subtitle rows). Numbers as Thai words in `t` when they are spoken.
- **Natural, different closing:** the verdict line, a tiny twist, or a question that fits this case ("คุณว่าแมวผิดคนเดียวไหม?") — never the same
  stock line every clip. One short stamp word ("คดีปิด", "ล้ำหน้า", "ประตู!") is the visual ending.

## Scene (index.html)

- Draw the scene once in `T.scene`, world coordinates = screen at zoom 1, centred around (540, 760) in 9:16 and (CX, CY) = (`T.W / 2`, `T.AY`) = (960, 450) in 16:9. Extend the floor far (−1600…3200) for camera moves.
- Things that appear later (the culprit, crumbs, paw prints) are drawn at the start with `opacity: 0` and shown with `T.pop` / `tl.set`.
- **Camera:** `T.cam(t, fx, fy, zoom, d)` puts the focus on screen y 760 (`T.AY`; 450 in 16:9), above the subtitle (y 1228; 852 in 16:9). One move at a time;
  zoom 1.0–1.3 for overviews, up to 2.1 for the reveal. A slow creep (`T.cam(t, …, 1.05, 4, "none")`) keeps still shots alive.
- **Marks in order of the words:** circle (`mark`) → what it did (`arrow` / `dots` / `cone`) → how far (`ruler`) → the verdict tag (`label`).
  Colours: yellow = the lead, cyan = measurements and paths, red = wrong / gone / the culprit.
- **Hide used marks** before the next shot (`T.hide(el, at(next) - 0.05)`), keep pins only while they matter.
- **Freeze frame** on the hook (`T.freeze(0.05, at(firstReplayLine) - 0.05)`); the REPLAY bug returns after it.
- **Flicker / blackout ≤ 0.6 s** (`T.flicker(t, t + 0.55, FL)`); swap the scene on a dark step. Longer black reads as a broken video — `check` warns.
- **Stamp** once, at the end, `y` 440–520 over the dark floor (red on a light table fails the contrast check), rotation −6…−10°.
- **Safe area:** 9:16: all text y 250–1520, nothing right of x 960 below y 900; pins not above screen y ≈ 310; labels inside x 60–1020 after zoom. 16:9: all text x 90–1830, y 60–1000; the subtitle from y 852 (≤ 2 rows of ~40 Thai characters, 60 px). `check` samples every 0.1 s.
- **16:9 (`new --wide`):** the world above the subtitle is ~1920 × 780 px, so re-flow the scene rather than scale it: the table and guests are smaller (seat radius ~315), the evidence (the cat, a rug) sits to one side, and the trail / ruler run sideways. Offset the overview camera (`T.cam(0, CX + 250, …)`) so the table sits left of centre and the rest of the set stays in frame. Labels are 44 px; keep the stamp on the dark floor away from the final zoomed mark (`T.stamp(…, { x: 500, y: 440 })`). Decide the shape before drawing: a project cannot switch aspect later.
- No emoji, no glass cards, no letter-spaced Thai; Latin chrome text (REPLAY, FREEZE) is fine. No `Math.random` / `Date.now` — use `seed` / `T.rng`.

## Sound

- Cue sounds come from the `sfx` fields in captions.js, placed on the same words as the marks: `marker@w:<word>` for a circle / arrow / ruler,
  `shutter` on the freeze frame, `buzz@w:<word>` on a flicker, `whoosh@-0.2` before a big camera move, `pop` / `blip` / `tick` for pins and tags,
  `stamp@0.18` (the stamp lands 0.2 s after its `t`). 1–2 cues per line at most.
- Music: `tense` (light pulse in a minor key, default) at level 0.06–0.1, ducked under the voice; `none` is always fine.

## Example beats (the demo, 30 s)

| shot | line | marks |
| --- | --- | --- |
| hook | ที่โต๊ะนี้ เหลือเค้กอยู่ชิ้นเดียว · ผู้ต้องสงสัยห้าคน… | freeze frame, pulse on the slice, label, five pins drop |
| reach | ดูรีเพลย์ช้าๆ คนที่สามเอื้อมมือก่อนใคร · แต่…ยังไม่ถึงเค้ก | circle guest 3, arm reaches + cyan arrow, red dotted gap, "ยังไม่ถึง!" |
| sight | ส่วนคนที่ห้า จ้องเค้กไม่วางตาเลย · ห่าง…ครึ่งเมตร | spotlight, cyan circle, yellow sight cone, ruler "0.5 ม." |
| dark | แล้วไฟก็กะพริบ · แค่พริบตาเดียว… เค้กก็หายไปแล้ว | 0.55 s flicker, slice gone on a dark step, everyone jumps, "หายไปแล้ว!" |
| trail | ซูมเข้าไปใต้โต๊ะ มีรอยครีม… · เล็กเกินกว่า… | table fades (x-ray), paw prints pop, dotted trail, ruler "3 ซม." |
| cat | ผู้ร้ายตัวจริง คือเจ้าอ้วน… · คดีปิด! | zoom 2×, spotlight, red circle, pulse, stamp "คดีปิด" |
<!-- genhaha:825b7c875374 -->
