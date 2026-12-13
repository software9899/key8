# Pen plotter craft — a plotter draws the explainer live, line by line (local skill)

A metal gantry and a pen head travel over cream paper, land (a small ink blob), draw one stroke, lift, travel to the next. Shapes get outlines first, then hatch or cross-hatch fills clipped to the shape, drawn back and forth like a real plotter. Lines wobble very slightly, ink is translucent and overlaps. Text is plotted as Thai / English letter outlines (big titles get hatched). Each shot is one sheet; the next sheet slides in from below (paper feed). Bold Thai subtitles sit at the bottom, keywords in gold.
Good for: 20-60 s explainers with one clear idea per shot: science ("why...", "how..."), history and dates, numbers and comparisons, how a thing works, health or money tips with a real number. Not for: action, characters acting out a story, horror, photos, 16:9. **Vertical 9:16 only** (1080x1920). Thai or English. No photos, no AI pictures.
**You write only data**: `captions.js` (the spoken script) and `scene.js` (`window.PP_SCENE = {...}`, no functions). Every name is checked by `node "$PPL" lint`: a mistake prints the path, a "did you mean" and the valid names (the page shows a red "SCENE data error" card until it is fixed). Never edit `pp-*.js`.

> **User look wins.** If the user names colours or paper, or says "same as before", keep `paper`, `pen`, `accent` across their clips. Otherwise choose: `cream` (default, warm), `grid` (maths, charts, engineering), `dots` (notes), `white` (clean), `kraft` (history, craft).
> **Facts.** Every number must be real and current; say "about" when it is approximate. Keep a note of where each number came from (`video.json -> story.fact_notes`, `publish.sources`). No real brands, people or addresses drawn.
> **Machine.** `machine: "full"` (default) shows the gantry rail + head + pen. If the user asks for **no machine**, "only the pen", "just the drawing" or a cleaner look, set `machine: "pen"` (only the pen moves over the paper) or `machine: "none"` (no machine at all, the lines simply appear as if being written). Otherwise leave it out.

## 1. Script (captions.js)
```js
const SHOTS = [
  { id: "e1", start: 0, end: 4.4, chunks: [{ t: "รู้ไหม [หอไอเฟล] สูงขึ้นได้จริงๆ ทุกครั้งที่ปารีสเข้าหน้าร้อน", key: "e1" }] },
  ...
];
```
One chunk = one spoken line: `{ t, key, sfx?, pause?, say?, hi?, cap?, en? }`. **Unique `key` per line** (`e1 e2 ...`); `scene.js` ties to them. One shot = one sheet = one picture, **3-5 s (never under 2.5 s)**, 35-60 Thai characters, usually ONE line per shot. 5-12 shots for 25-60 s. Thai speaks at 14.4 characters per second (`voice` fits the tempo to that). **Numbers as Thai words in `t`** ("เจ็ดพันสามร้อยตัน"): the voice reads `t`; show the digits through `lines.<key>.cap` and plotted text. One `[keyword]` per line at most: it turns gold in the subtitle. Hook in the first line; a natural, different closing every clip. `start` / `end` are estimates until `voice` retimes them.

| beat | picture |
| --- | --- |
| hook | a big plotted title (`text`, size 130-170) + the main object (icon at s 2.5-3.5) |
| number | the number as huge text (size 160-200, accent pen) + `underline` / `bars` |
| how | a cause and effect: two icons or `particles` with an `arrow` between, labels under them |
| detail | the object again with a `measure` / `ring` / dashed `line` marking the change |
| end | the rule in one short plotted line + one picture; the pen parks |

`sfx` (`node "$PPL" sfx --list`) is optional: a soft `tick`, `pop` or `blip` on 1-3 key words (`sfx: "pop@w:คำ"`). Music: `video.json -> music { mood: "calm", level: 0.1 }`.

## 2. Sections (index.html)
One empty `<section id="sc-e1" class="clip" data-shot="e1" data-start="0" data-duration="4" data-track-index="1"></section>` per shot, in script order, between the `<!-- pp:sections -->` markers. **Do not write them by hand: `node "$PPL" sync` writes them from `captions.js`**; `voice` retimes them to the voice. After adding or removing a shot: `sync` again.

## 3. Data (scene.js)
```js
window.PP_SCENE = {
  paper: "cream", pen: "black", accent: "red", seed: 11, frame: true,
  lines: {
    e2: { cap: ["เพราะทั้งหอเป็นโครงเหล็ก", ["หนักราว 7,300 ตัน", "หนักราวเจ็ดพันสามร้อยตัน"]], hi: ["7,300 ตัน"] },
  },
  shots: {
    e1: { items: [
      { text: "หอไอเฟล", y: 400, size: 160, at: 0.3 },
      { draw: "tower", x: 520, y: 945, s: 3.0, at: "@e1:สูงขึ้น" },
      { draw: "sun", x: 210, y: 640, s: 0.75, pen: "orange", at: "@e1:หน้าร้อน" },
      { draw: "arrow", x: 860, y: 1180, to: [860, 680], pen: "red" } ] },
    e2: { items: [
      { text: "7,300 ตัน", y: 960, size: 180, pen: "red", at: "@e2:เจ็ดพัน" },
      { draw: "underline", x: 540, y: 1090, w: 640, wavy: true, pen: "red" } ] },
  },
};
```
Keys of `shots` are the script's shot ids; keys of `lines` are line keys (optional).

**Scene level:** `paper` (`cream grid dots white kraft`) · `pen` (default ink) · `accent` (second pen used by icons' accent parts, line charts, default `red`) · `seed` · `frame: true` (pre-printed border + registration marks) · `lw` (line width, 2.6) · `wobble` (0-2, 0.75) · `speed` (pen speed x, 1) · `feed: "slide" | "cut"` (how a new sheet arrives) · **`machine: "full" | "pen" | "none"`** (see the Machine note above) · `caption: { y: 1410, size: 56, show: true, en: true, max: 26 }`.
**lines.<key>:** `cap` = on-screen phrases in spoken order, `"phrase"` or `["shown", "as spoken"]` (digits on screen, words in the voice) · `en` = English line(s) under the phrase · `hi` = gold words. `[word]` in the script line is gold too.
**Shot level:** `items: [...]` (plotted in this order) · `sheet: "keep"` (keep drawing on the previous shot's sheet instead of a new one: good for building one diagram over 2-3 shots) · `feed` · `cam` (`drift` default slow zoom over the sheet, `still`, `push`, `push-slow`, `pull`, `tilt-up`, `tilt-down`, or `{ from: { x, y, z }, to: { x, y, z } }` where x, y is the point at the screen centre) · `pen` / `accent` for the whole shot · `speed` · `subs: false`.

### Items: exactly one of `draw`, `text`, `path`
Common keys: `x, y` (centre, frame pixels) · `pen` (`black red blue green orange purple brown`) · `accent` · `fill` (`none hatch light dense cross h v back solid` or `{ ang: 30, gap: 8, cross: true }`) · `at` (when the pen starts this item) · `dur` (seconds to plot it; default fits the time left) · `label` (small text under a drawing; `labelPos: "above"`, `labelSize`).
- **Icons** (`draw`, drawn around x, y at about 200 px tall; `s` scales, `rot` degrees, `flip: true` mirrors):
  `check cross plus question house building factory tree pine leaf flower sun moon cloud rain snowflake drop flame bolt wave mountain globe planet heart bulb clock hourglass person people eye car rocket plane ship bike phone laptop coin money book flask atom molecule dna virus cell magnet gear battery thermometer key lock target magnifier cup apple fish bird birds tower bridge tooth pill cat dog`
  Extras: `clock { h, m }` · `flask / battery / thermometer { level: 0-1 }` · `coin / money { sym: "$" }` (default baht) · `building { floors }` · `bridge { gap: true }` (expansion joint). Icons with an accent part (flame core, bulb filament, thermometer liquid, flask liquid, magnet tips, rain, rocket exhaust, clock minute hand, dna strand) use `accent`. `node "$PPL" catalog` is the full, current list.
- **Marks** (`draw`, frame coordinates): `line { to, bend, dash }` · `arrow { to, bend, both, head: "solid", headSize }` · `box { w, h, r, label }` (label inside) · `circle { r, label }` · `ellipse { rx, ry, rot }` · `dot { r }` · `ring { rx, ry }` (a loop around something to point at it) · `underline { w, wavy, double }` · `measure { to, label, side }` (dimension arrows + value) · `grid { w, h, step }` · `star { r, points }` · `particles { cols, rows, gap, r, jiggle }` (atoms / molecules / a crowd of units) · `frame` (border on this sheet only).
- **Charts** (`draw`, x, y = centre of the chart box): `bars { w, h, values, labels, max, unit, pens }` · `linechart { w, h, values, labels, min, max, unit, valueLabels }` · `pie { r, values, labels, pens }` · `timeline { w, marks: [{ at: 0-1, label, sub }] }` · `axes { w, h, xLabel, yLabel }`. Keep 2-5 values; labels short (8 Thai characters at most).
- **Text** `{ text: "...", x: 540, y, size: 84, align: "center|left|right", maxW: 940, fill }`: plotted letter outlines; size 90 or more is hatched by default (`fill: "none"` for outline only). `\n` breaks lines. Shrinks itself to `maxW`.
- **Path** `{ path: [[x, y], ...], close: true, smooth: true, fill: "hatch" }` or a list of paths: anything the presets do not have (a coastline, a graph, a lattice beam).

### Time specs (`at`)
`1.2` (seconds from shot start) · `"@e1"` (line start) · `"@e1:คำ"` (the moment that word is spoken: copy it exactly from the line) · `"@e1.end"` · `"end-0.8"` · `"40%"` · add `"+0.3"`. Items without `at` follow the previous item. The pen speed adapts so each item ends before the next timed item; the last item ends about 0.6 s before the cut so the finished picture holds. A page warning "items 2-3 have 0.2 s to plot" means the next timed word comes too soon after: move that `at` to an earlier word or drop an item.

## 4. Layout rules
- Frame 1080x1920. **Plotted text and drawings in y 260-1320**; subtitles own y 1360-1500; nothing important below y 1520 (app caption area) or above y 250. Keep text inside x 80-1000, and below y 900 keep text left of x 960 (like / comment buttons). `check` measures this from the data.
- 2-5 items per shot. One hero (s 2.5-3.5, or text 150-190) + 1-3 helpers. Big hatched areas plot fast and look rich; dozens of tiny items look like noise.
- Hatched titles: size 120-180, at most 10 Thai characters per line. Long sentences: `fill: "none"`, size 70-100.
- Use colour with intent: black for the object, `red` for the change or the number, `blue` for cold or water, `orange` for heat or the sun, `green` for nature or good.
- Use `sheet: "keep"` to add to the same drawing on the next line (e.g. draw the tower, then the next shot marks its growth on the same sheet).
- No emoji (the plotter font has none: `lint` rejects them), no glass cards, no camera shake, no letter-spaced Thai.

## 5. Checklist before render
`lint` / `check` clean · every shot 3-5 s · `snapshot` (one frame near the END of every shot, when the drawing is complete) shows the complete picture and the subtitle not covered; also look at one frame mid-plot (`--at`) · numbers are real and sourced · no text outside y 250-1520 · you cannot listen: tell the user which numbers, names and English words to check by ear.

## 6. Worked shots (from the bundled demo, a real fact: the Eiffel Tower's iron expands in the summer heat, the top rises by up to about 15 cm; the metal structure weighs about 7,300 t)
- **Hook** `e1`: plotted title "หอไอเฟล" (size 160) + tower s 3 starting on the word "สูงขึ้น" + a red arrow up.
- **Number** `e2`: outline title "โครงเหล็ก" + a truss path + "7,300 ตัน" (size 180, red, starts on "เจ็ดพัน") + wavy underline.
- **How** `e3`: thermometer + two `particles` blocks (cold, close together; hot, jiggling, farther apart) with an arrow between.
- **Detail** `e4`: the tower again + a dashed red line at the top + `measure` "+15 ซม.".
- **End** `e7`: summer tower with a sun beside a shorter winter tower with a snowflake + one short plotted line.
<!-- genhaha:8a088b49e74b -->
