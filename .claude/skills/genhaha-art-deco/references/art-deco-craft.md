# Art deco — craft guide (script + scene data)

A 1930s poster that moves: metal keylines on a warm lacquer ground, symmetric architecture, tube-light signs, a clock that ticks. Every picture is drawn from code (SVG), 30 fps, vertical 9:16 only. You write two files per clip: `captions.js` (the spoken script) and `scene.js` (`window.AD_SCENE`, **plain data, no functions**). Never edit `ad-*.js`.

Good for: facts with a number ("how tall", "how long", "how many"), comparisons, short histories, countdowns, how-it-works in 3 steps, quotes, hotel / cafe / retro promos. Not for: dense data tables, action, many characters talking, 16:9.

## 1. Variety — four axes, all from data
| axis | choices |
|---|---|
| palette (one field, `palette`) | `gold` (gold on lacquer black), `emerald` (emerald ground + gold), `silver` (black + silver, ice-blue accent), `rose` (plum ground + gold, pink accent) |
| layout (`type`) | `title` `bignum` `compare` `timeline` `steps` `quote` `skyline` `gauge` + `canvas` (free: only props) |
| props (30) | skyline tower arch fishscale chevrons column spire elevator zeppelin car plane sign lamp clock dial ticker fan sunburst sparkle stars medallion rings laurel frame divider gem key plaque badge stamp |
| camera (`cam`) | `push` `pull` `drift-left` `drift-right` `rise` `still`, or `{ from: { s, x, y }, to: { s, x, y } }` (s 0.8-1.6, x 0-1080, y 0-1920) |
Also: `bg` (background: `rays` `skyline` `hall` `arches` `scales` `night` `plain`), `enter` (scene change: `doors` `iris` `fan` `cut`; default cycles doors, iris, fan), `flash: ["@a1:word"]` (a white beat), `outro: "doors"` at scene level (closes the doors on the last shot).
**Rule for a series:** change the palette, the layout order, the background and the camera between clips so two clips never look alike; keep ONE palette inside a clip. If the user named a colour, keep it across their clips.

## 2. Script (`captions.js`)
One chunk = one spoken line, **35-60 Thai characters**, unique `key` (`a1 a2 ...`), numbers as Thai words (`สามร้อยแปดสิบเอ็ด`), one `[keyword]` at most (bright in the subtitle). One shot = one picture = **3-5 s (never under 2.5 s)**. 5-10 shots for 25-45 s. Hook in the first line, a natural different closing each clip. Digits on screen come from the scene fields (`value: "381"`); `lines.<key>.show` overrides the subtitle text (`show: "สูง 381 เมตร"`).

| beat | layout |
|---|---|
| hook | `title` (tube-light sign, 1-3 short lines, Latin caps look best) |
| the number | `bignum` (count-up) or `gauge` (clock / dial) |
| versus | `compare` (two arches, bars, a gem on the winner) |
| when | `timeline` (2-5 marks) |
| how / rules | `steps` (2-4 numbered plaques) |
| saying | `quote` (<= 90 characters) |
| a place / a build-up | `skyline` (towers rise one by one, airship passes) |
| anything else | `canvas` + `props` |

## 3. Layouts (fields)
- `title`: `title` (string or up to 3 lines), `sub` (plaque under the sign), `size` (84), `chase` (time to start the chasing bulbs), `deco: false`. `at: [t_line1, t_line2, ...]` lights each line on its word.
- `bignum`: `value` ("1,250" counts up from 0; `count: false` to stop), `unit`, `label` (plaque above), `sub` (plaque below), `laurel: false`. `at: [medal, number, unit, sub]`.
- `compare`: `title`, `unit`, `win: "a"|"b"`, `vs` ("VS"), `a` / `b`: `{ label, value, note }` (bars are scaled to the numbers).
- `timeline`: `title`, `marks: [{ year, label, sub }]` (max 5), `at: [one time per mark]`.
- `steps`: `title`, `items: [{ title, sub }]` (max 4), `at: [one time per step]`.
- `quote`: `text` (wraps itself), `by`, `size` (58).
- `skyline`: `title`, `label`, `n` (3-11 towers), `seed`, `rise: [start, end]` (default 0.3 s to 62 % of the shot).
- `gauge`: `kind: "clock"` (`from`, `to` as `"23:50:00"` -> `"24:00:04"`; crosses midnight) or `"dial"` (`v0`, `v1` 0-1, `unit` printed on the face), `label`, `sub`, `ticker: ["a", "b"]` (scrolling strip).
- Every shot also takes `props: [ { prop: "gem", x, y, s, rot, flip, t, in, d, out, ...params } ]` (at most 6; one hero + helpers), `at` (list of time specs, one per piece in order), `cam`, `bg`, `palette`, `enter`, `flash`.

## 4. Props
`prop` name + `x, y` (centre; `fan` anchors at its apex and opens upward) + `s` (scale) + `rot` (deg) + `flip` + `t` (start) + `in` (`pop draw fade drop rise none`) + `d` (seconds) + `out` (disappears) + the prop's own parameters (`node "$AD" catalog` prints them all):
skyline `{ w h n seed rise }` · tower `{ w h steps spire }` · arch `{ w h n gap }` · fishscale `{ w h r }` · chevrons `{ w h n gap }` · column `{ w h }` · spire `{ w h }` · elevator `{ w h open floor }` (doors slide open on `open`) · zeppelin / car / plane `{ w drift dur }` (move across while on screen) · sign `{ words: [[text, time, row]], w h size bulbs chase }` · lamp `{ h }` · clock `{ r from to t0 t1 }` · dial `{ r v0 v1 t0 t1 label }` · ticker `{ w h items speed size }` · fan `{ r n span }` · sunburst `{ r n spin }` · sparkle `{ r }` · stars `{ w h n seed }` · medallion `{ rx ry }` · rings `{ r n }` · laurel `{ r n }` · frame `{ w h }` · divider `{ w }` · gem `{ r }` · key `{ w }` · plaque `{ text size w h }` · badge `{ text sub r size }` · stamp `{ text r rot }`.

## 5. Time specs
`1.2` (seconds from the shot start) · `"@a1"` (line start) · `"@a1:คำ"` (the moment that word is spoken: copy it exactly from the line) · `"@a1.end"` · `"end-0.5"` · `"40%"` · add `"+0.3"`. `lint` checks that the key exists and the word is in the line.

## 6. Frame and safe area (1080x1920)
Text only in y 250-1520 and never right of x 960 below y 900. The subtitle bar owns y 1300-1520, so text props belong in y 260-1290. The layouts already keep to this; free props with `text` are checked (`check` / `safe`). No emoji, no glass cards, no camera shake, no letter-spaced Thai. Art (towers, rays, floors) may run full-bleed.

## 7. Worked example (the bundled demo, 28 s)
```js
window.AD_SCENE = { palette: "gold", shots: {
  a1: { type: "title", title: ["EMPIRE", "STATE"], sub: "นิวยอร์ก 1931", at: [0.4, "@a1:นิวยอร์ก"], cam: "push" },
  a2: { type: "bignum", value: "381", unit: "เมตร", label: "ความสูงถึงหลังคา", at: [0.2, "@a2:สามร้อย", "@a2:เมตร", "@a2:หลังคา"] },
  a3: { type: "compare", title: "ใครสูงกว่า", unit: "เมตร", win: "a", a: { label: "เอ็มไพร์สเตต", value: "381" }, b: { label: "ไครสเลอร์", value: "319" } },
  a4: { type: "timeline", title: "เส้นเวลา", marks: [{ year: "1930", label: "เริ่มก่อสร้าง" }, { year: "1931", label: "เปิดใช้งาน" }], at: ["@a4:มีนาคม", "@a4:พฤษภาคม"] },
  a8: { type: "canvas", bg: "hall", props: [ { prop: "sign", x: 540, y: 380, words: [["OPEN", 0.4, 0], ["DAILY", "@a8:ทุกวัน", 1]], w: 600, h: 190, size: 56, in: "none", t: 0 }, { prop: "elevator", x: 540, y: 890, s: 0.95, open: "@a8:ต้อนรับ" } ] },
} };
```
Every name is checked: a mistake in `lint` / `check` names the path, a "did you mean" and the valid names.

## 8. Checklist before render
`lint` has no errors or warnings · every shot 3-5 s · each shot has one clear hero · numbers are real and sourced (`video.json -> story.fact_notes`) · `frames` sheet looked at (nothing under the subtitle bar, no empty shot) · palette consistent · text inside the safe area.

Credit: style grammar after the LemoLab style prompts (MIT) bundled in sarpstar/cinecode. The kit code and every picture are original Genhaha work.
<!-- genhaha:a56843e0cdf2 -->
