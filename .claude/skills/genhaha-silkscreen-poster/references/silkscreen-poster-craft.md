# Silkscreen poster craft — one screen-printed poster per shot (local skill)

One poster per idea, lying on a wooden bench. It is printed in front of the camera, one ink at a time: the squeegee (blade, wooden handle, round blob of ink) pulls the background, then the art, a bold title on the sky, a dark info band at the bottom, the info printed left to right, and a stamp slams down. Five opaque spot inks plus ONE transparent ink that mixes a third colour where it overlaps; each ink slips 1–3 px out of register, with stacked ink shadow, mottle and pinholes on ink only, and paper fibre. Trim marks, registration targets and a colour test strip sit on the paper edge. Subtitles are a printed paper strip. Posters change by a diagonal squeegee wipe, a sliding sheet, a lifting sheet or a cut.

Style grammar after the LemoLab style prompts (MIT) bundled in sarpstar/cinecode, used as visual grammar only; all code and art here are original. Font: Kanit (SIL OFL 1.1). See `template/THIRD-PARTY.md`.

**Differs from risograph:** riso = translucent fluorescent ink on every layer, grain over the whole picture, story illustration. Silkscreen = flat opaque ink (one transparent ink only to mix), no all-over grain, a real poster layout (big title, hero picture, info band), trim marks, the squeegee on camera, one shot = one sheet.

## Pick the poster type by the idea
| Idea | Type |
|---|---|
| title or place, the first shot | `hook` (big art centre, title, info band with up to 3 `stats`) |
| one number that matters | `number` (digits printed one by one; opaque ink plus a transparent ink slipped over it) |
| this vs that (2–4 values) | `compare` (`mode: "bars"` height by value or `"discs"` area by value) |
| steps over time | `timeline` (2–5 steps, dashed accent line stamped step by step) |
| a saying | `quote` (big quote marks, text line by line; no title needed) |
| N things | `list` (2–5 rows: numbered disc, art, label) |
| a journey | `route` (2–5 stops on a zigzag path stamped stop by stop) |
| the end | `finale` (`wall: true` = a small wall of every earlier poster hung with tape, or one big art piece; add a `stamp`) |

## scene.js (data only, one assignment `window.SP_SCENE = {...}`)
```js
window.SP_SCENE = {
  palette: "dusk", tone: "day", camera: "lock", transition: "wipe", border: "rule", misreg: 1, seed: 11,
  lines: { s2: { cap: ["ห่างจากโลกเฉลี่ย", ["384,400 กิโลเมตร", "สามแสนแปดหมื่นสี่พันกิโลเมตร"]], hi: ["384,400"] } },
  shots: {
    s1: { type: "hook", palette: "midnight", tone: "night", bg: "sun", camera: "slam", kicker: "Poster No.01", title: "ดวงจันทร์", sub: "…", art: "moon", stats: [{ k: "ระยะทาง", v: "384,400 กม." }] },
    s2: { type: "number", bg: "bands", camera: "drop", title: "ไกลแค่ไหน", value: 384400, unit: "กิโลเมตร", art: "earth", source: "NASA Moon Fact Sheet" },
  },
};
```
Every name in `node "$SK" catalog` (types, ink sets, parts by group, cameras, transitions). Wrong names get a "did you mean" error.

| Level | Key | Values |
|---|---|---|
| top (default for every shot) | `palette` | `dusk` (apricot, vermilion, navy, yellow + transparent sea-green) · `harbour` (dusty blue, sea, navy, signal red + transparent amber) · `jungle` (lime, leaf, forest black, orange + transparent pink) · `midnight` (lavender, indigo, ink, gold + transparent rose) |
| | `tone` | `day` (light sky) · `night` (dark sky; dark art inks turn light automatically) |
| | `bg` | `bands` (stepped bands instead of a gradient) · `sun` (rings) · `burst` (rays) · `halftone` (4 coarse dot sizes) · `stripes` · `plain` |
| | `camera` | `lock` · `slam` (punch in, plates slip then snap) · `slide` (sheet slides in) · `drop` (starts 2.3× on the hero, pulls back) · `track` (pans with the squeegee) · `zoom` (slow 1.09→1). All end at a rest position, so text is inside the safe area |
| | `transition` | entering this poster by `wipe` · `slide` · `lift` · `cut` |
| | `border` | `rule` · `double` · `perf` · `none`; `misreg` 0–3; `marks: false` hides trim marks and ink strip; `seed`; `caption: { size, max, show: false }` |
| | `lines.<key>` | `cap` (subtitle phrases; `["shown", "as spoken"]` shows digits), `hi` (highlight words, underlined in the accent ink) |
| every poster | `type` `kicker`/`tag` ≤ 32 · `title` ≤ 30 · `sub` ≤ 44 (in the info band) · `source` ≤ 60 · `stats` ≤ 3 `{k, v}` · `stamp` (text ≤ 16 or `{ text, part: stamp-round|stamp-rect|seal, ink, at, x, y, size, rot }`) · `art` · `subs: false` |
| `hook` | `art` `size` 200–620 `art2` (small piece top right) |
| `number` | `value` (number or text ≤ 9 such as "1/6") `unit` `label` `art` |
| `compare` | `items[2–4]` `{ label, value, unit, art, ink }` `unit` `mode` |
| `timeline` | `steps[2–5]` `{ time, label, art }` |
| `quote` | `quote` ≤ 90 `by` `art` |
| `list` | `items[2–5]` `{ label, art }` |
| `route` | `stops[2–5]` `{ label, art }` |
| `finale` | `wall` `art` `size` |

**Numbers need `source`** (number, compare): the real source, or `"ตัวอย่างสมมติ"`. Without it you get a red card.

## Art pieces (47, drawn in code; `catalog` lists them)
space: moon crescent earth sun star sparkle planet rocket helmet flag footprint crater · nature: mountain pine wave cloud leaf · travel: lighthouse ship plane train house ticket compass · objects: clock calendar book bulb weight key camera (film camera) · symbols: arrow burst heart check cross quote · stamps: stamp-round stamp-rect seal · textures: tex-halftone tex-stripes tex-bands · marks: reg-target trim-corner colour-bar border. 37 can be used as `art`.

## Layout (text inside y 250–1520)
Paper x 40–1040, y 58–1862 · print area x 66–1014, y 104–1804 · kicker y 286 · title y 318–566 · art stage y 590–1182 (centre 540, 886) · info band y 1196–1382 · subtitle strip y 1398–1496 (screen space, does not follow the camera) · below y 1520 only plain colour and printer marks. Text below y 900 stays left of x 960 (the big number is capped at 800 px wide). `safe` checks from the scene data because the text is canvas, not DOM.

## Script rules
- 3–5 s per poster, never under 2.5 s; 40–60 Thai characters per line at 14.4 chars/s; `key` = shot id; numbers written as Thai words in the spoken text, shown as digits through `lines.<key>.cap`.
- Hook in the first line; one idea per poster; a natural, different closing; end on a `finale` with a `stamp`.
- Quotes: say who and when; label your own translation (`source: "… (แปลเป็นไทยโดยผู้ทำคลิป)"`). Real people appear only as a quoted name in the info band, never drawn.
- Vary `palette`, `camera`, `transition`, `bg` between posters; do not use the same combination twice in a row.

## Known weaknesses (say them to the user)
- A `compare` poster can be short on screen when the voice line is short: keep the line 40+ characters.
- A big `number` with a transparent ink slipped over it reads muddy (brown on grey-green): intended to show the ink mixing, but check the frame; try another ink set.
- `lift` squashes the old sheet vertically (no 3D fold); `slide` moves the whole frame including the bench.
- The first poster starts as blank paper for about 0.3 s: use a frame near 2.5 s for the cover.
- A `quote` poster has empty space between the quote marks and the text; a poster with no `sub`, `source` or `stats` leaves an empty dark band with an accent line.
- Art in the same ink as what it sits on sinks (a `sun` on the accent disc in `discs`): choose a different `ink` per item.
- One font (Kanit, no condensed cut); the ink mottle can look like clouds on a light sky.
- The `finale` wall bakes about 6 thumbnails the first time it is reached; it is not timed on slow machines.
- Facts: check every number against its source; "the sky stays black in the daytime" style statements that are general knowledge must be labelled as such on screen.
<!-- genhaha:5a664efb1cf8 -->
