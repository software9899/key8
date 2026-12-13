# Swiss motion craft — geometric type and shapes on a 6-column grid (local skill)

Swiss / International Typographic Style in motion: flat colour, one accent, hard grid, big grotesque type, hairline rules. Text rises out of clip rects, bars and rings grow, a knife line cuts a statement, six column shutters wipe from one scene to the next. No gradients, no shadows, no grain, no glass cards, no emoji, no photos, no AI pictures. Every pixel is drawn in code on ONE 2D canvas as a pure function of time (GSAP clock), so it is fast and exact.
Good for: any topic that has one clear idea per picture: numbers and comparisons, rankings, cause and effect, steps, history, rules of thumb, explainers, news facts, promos. Not for: characters acting, footage, maps, 16:9 (9:16, 1080x1920 only). Thai or English; Thai text is IBM Plex Sans Thai, Latin and digits are Inter / Inter Tight (all SIL OFL).
Style grammar after the LemoLab style prompts (MIT) bundled in sarpstar/cinecode; all code, shapes and layouts here are original.

You write only DATA: `captions.js` (the script) and `scene.js` (one `window.SW_SCENE = {…}`). No functions, no engine code. Every name is checked by `lint`: a mistake prints the path, a "did you mean" and the valid names.

## 1. Script (`captions.js`)
One chunk = one spoken line, a unique `key` per line (`e1 e2 …`). One shot = one picture = **3–5 s (never under 2.5 s)**, 35–60 Thai characters, usually ONE line per shot; 6–10 shots for 25–40 s. Narration speed is 14.4 Thai characters per second (the default). Numbers are written as Thai words in `t` ("เจ็ดสิบเอ็ดเปอร์เซ็นต์"); digits are shown through `lines.<key>.cap`: `["พื้นผิวโลก", ["ราว 71%", "ราวเจ็ดสิบเอ็ดเปอร์เซ็นต์"], "เป็นน้ำ"]` (a phrase is either plain text from the line or `[shown, spoken]`). One `[keyword]` per line at most: it becomes the accent colour in the subtitle.

| beat | scene type |
|---|---|
| hook (shot 1) | `statement` (3-4 short lines, one on an accent block) or `number` |
| number | `number` (+ a `piece` that shows the share: `waffle`, `ring`, `gauge`, `dotgrid`) |
| this vs that | `compare` or `bars` |
| how / why | `diagram` (nodes, arrows, a few pieces) or `timeline` / `list` |
| end | `statement` or `quote`: the rule in one short line |

## 2. Data (`scene.js`)
```js
window.SW_SCENE = {
  palette: "paper", motion: "snap",              // palette: paper | ink | cobalt | moss · motion: the default for every shot
  lines: { e2: { cap: ["พื้นผิวโลก", ["ราว 71%", "ราวเจ็ดสิบเอ็ดเปอร์เซ็นต์"]], hi: ["71%"] } },
  shots: {
    e1: { type: "statement", lines: ["โลกมีน้ำ", "เยอะมาก", "แต่ดื่มได้", "นิดเดียว"], hi: [3], mark: "block", cut: 2 },
    e2: { type: "number", kicker: "พื้นผิวโลกที่เป็นน้ำ", value: "71", unit: "%", label: "ของพื้นผิวโลก", note: "ตัวเลขโดยประมาณ", piece: { shape: "waffle", on: 71 } },
  },
};
```
Scene level: `palette` · `motion` · `grid: false` (hide the faint grid) · `caption: { show, en, max, size }`. `lines.<key>`: `cap` (phrases in spoken order) · `en` (English line under each phrase) · `hi` (accent words). Shot level (all types): `type` (required) · `motion` (this shot only) · `at` (when a part appears) · `subs: false` · `kicker` (small label under the top rule).

### Scene types (8)
| type | fields | what it draws |
|---|---|---|
| `number` | kicker, **value**, unit, label, note, piece | giant number in the accent colour, a rule, label (2 lines), note (3 lines), an optional `piece` underneath (any shape below, sized to the free area) |
| `compare` | kicker, **a**, **b** (`{label, value, unit, note}`), winner `"a"|"b"|"none"`, ratio, max | two stacked blocks, each a big number with a bar in proportion to the other; the winner (default: the larger) is in the accent; `ratio: "×4"` adds a block between them |
| `statement` | kicker, **lines** (1-5 short strings), hi `[line index]`, mark `"color"|"block"`, cut (a line count), size | giant lines cut in one by one, the chosen lines in the accent colour or on an accent block, an optional accent knife line after line `cut` |
| `timeline` | kicker, **marks** (2-6: `{t, label, sub, hi}`) | vertical spine with square nodes, a short time label on the left, label + sub on the right; the last mark is in the accent |
| `list` | kicker, **items** (2-5: `{label, sub}`) | ruled rows with big accent numerals 01 02 03 |
| `quote` | kicker, **text**, by, of | a geometric quote mark, the text as large as fits (6 lines), a short accent rule, the source (`by`) and its role (`of`). Use only text you may quote |
| `bars` | kicker, **items** (2-7: `{label, value, text}`), unit, max, hi `[indexes]` (default: the longest), sort | ranked horizontal bars; `text` overrides the value label ("ราว 69%") |
| `diagram` | kicker, title, **pieces** (1-12) | free layout: pieces from the library placed on the grid with `box: [col, row, cols, rows]`; text, nodes, arrows, charts |

`at` is an object `{ <part>: <time> }` that starts a part on a spoken word: parts are named in `swiss-motion catalog` (`atRoles`): number → `kicker value unit rule label note piece`; compare → `a b ratio`; statement → `line1 … line5 cut`; timeline → `m1 … m6 spine`; list → `i1 … i5 end`; bars → `i1 … i7`; quote → `mark text by of`; diagram → `title p1 … p12`. Parts without `at` arrive in order, staggered by the motion.

### Pieces (32, drawn in code) — for `number.piece` and `diagram.pieces`
A piece fills its box: `box: [col 0-5, row 0-13, cols, rows]` on the grid (6 columns of 128 px with 24 px gutters from x 72 to 960; 14 rows of 70 px from y 360 to 1340; fractions allowed: `[4, 6.2, 2, 1.6]`) or `rect: [x, y, w, h]` in pixels. Common keys: `shape` · `box` · `col` (a palette colour: `ink accent mute faint bg panel on`) · `label` (small text under the box; `labelPos: "above"`, `labelSize`) · `at`.

| shape | kind | parameters |
|---|---|---|
| `bar` | bar | value 0-1 (share of the box width) · track: true draws the faint full-length track · col |
| `column` | bar | value 0-1 (share of the box height, grows up from the bottom) · track · col |
| `block` | solid | a filled rectangle · dir right|left|up|down (the side it grows from) · col |
| `box` | outline | an outlined rectangle drawn around its edge · th 2-16 (4) · col |
| `disc` | solid | a filled circle (the smaller side of the box) · col |
| `ring` | round | value 0-1 (share of the circle, from 12 o'clock) · th (box/7) · track: true · col |
| `dotgrid` | grid | cols (8) · rows (6) · on = how many dots are highlighted (counted row by row) · col · dim |
| `waffle` | grid | 10x10 squares, on = how many are filled (a share out of 100) · cols · rows · col · dim |
| `arrow` | line | dir right|left|up|down · th (7) · col |
| `rule` | line | a straight line across the box · dir h|v (h) · th (3) · col |
| `cross` | solid | a plus sign (x: true turns it into a multiplication cross) · th (a quarter of the size) · col |
| `triangle` | solid | a filled triangle pointing dir up|down|left|right (up) · col |
| `halfdisc` | solid | a semicircle on the box edge, dir up|down|left|right = the way it bulges (up) · col |
| `quarter` | solid | a quarter disc in a corner: corner tl|tr|bl|br (bl) · col |
| `stripes` | pattern | diagonal stripes clipped to the box · gap (22) · th (6) · col |
| `stack` | chart | values [..] shown as one 100% bar split into segments · cols [colour names] · gap |
| `ticks` | scale | a ruler: count ticks (21), every 5th is long · col |
| `gauge` | round | a half-ring dial: value 0-1 · th · col (the needle is the ink colour) |
| `steps` | chart | a staircase of columns: values [..] (1 2 3 4 5) · hi = index drawn in the accent (last) · col |
| `target` | round | concentric rings: count (4) · the centre disc is the accent · col |
| `pie` | chart | values [..] as wedges from 12 o'clock · cols [colour names] |
| `spark` | chart | a line chart: values [..] · th (7) · the last point is a disc · col |
| `numblock` | solid | a filled block with a number or short word inside: text · size (auto) · col (block) · the text uses the 'on' colour |
| `bracket` | line | a dimension line with end ticks and an optional label: dir h|v (h) · label · col |
| `checker` | pattern | a checkerboard: cols (8) · rows (6) · col |
| `orbit` | round | a thin circle with a disc travelling on it: value 0-1 (the angle) · col |
| `lines` | pattern | parallel lines: count (12) · dir h|v (h) · th (4) · col |
| `node` | label | a flow box with a label inside: text · fill: true makes it solid · th (4) · col · size (auto) |
| `qmark` | solid | a big geometric quotation mark (two squares with tails) · col |
| `wave` | line | a sine wave: cycles (3) · th (6) · col |
| `mesh` | pattern | a fine grid of lines: cols (6) · rows (4) · col (faint) |
| `text` | text | a line of text in a box: text · size (60) · weight 500-800 (700) · align left|center|right · col · display: true uses the tight display face |

### Palettes (one field: `palette`)
`paper` warm white + black + orange (default, light) · `ink` near-black + off-white + acid lime (dark) · `cobalt` deep blue + white + yellow (bold) · `moss` pale sage + forest green + green (calm). Keep the user's palette across their clips. Pieces and text only use palette colour names, never hex.

### Motions (one field: `motion`, per scene or per shot)
`snap` text rises out of clip rects, bars and rings grow (default) · `slide` items slide in from the left margin · `scale` scale-snap pop from each item's anchor · `cascade` revealed top to bottom like a blind · `wipe` six column shutters cover the old scene and open on the new one (the shot before it ends with the cover) · `cut` hard cut, items appear one by one on the beat. Mix 2–3 motions per clip, not all six; use `wipe` for the biggest change of idea and `cut` for a punchline.

## 3. Layout and safe area
- Frame 1080x1920. All text lives in y 250–1520 and left of x 960 below y 900. The picture area is y 360–1340 (rows 0–13); the subtitle owns y 1356–1500 (a faint rule above it). The kit does the layout; `lint` / `safe` check text against the safe area, the subtitle lane and each other, and `check` runs them before every render.
- One idea per scene. `number`: value up to ~9 characters; `statement` lines ≤ 10 Thai characters or ~14 Latin characters per line (it shrinks to fit, `lint` warns below 60 % size); `bars` labels ≤ 22 characters; `list` labels ≤ 22 characters and subs ≤ 30.
- Long Thai text wraps at word boundaries (ICU word segmentation); "too long" errors say which line and how many lines it needs.
- Accent = the one thing to look at. Do not colour everything.
- No emoji (rejected), no real brands or people drawn, only facts you can source; say "about" for approximate numbers.

## 4. Demo walk-through (`template/demo`, 30 s, "water on Earth")
statement (snap, cut line) → number 71 % with a waffle → compare 97 % / 3 % (slide) → bars of where fresh water is (cascade) → flow diagram with nodes, arrows, a disc, a half-disc and a dot grid (wipe) → list of three habits (scale) → closing statement (cut). Facts: about 71 % of the surface is water, about 97 % of Earth's water is salt water; of the fresh water about 69 % is ice, about 30 % groundwater and about 1 % surface water and other (USGS water science figures, rounded).
<!-- genhaha:f20b33ea5eae -->
