# Sticker explainer craft — peel-and-stick stickers placed step by step (local skill)

Each step of a procedure is ONE sticker (or a small set): it is peeled off the sheet, floats over its spot, and is pressed down with a small impact ring. A big number badge and a progress bar say which step it is. The next step's stickers arrive while the previous ones roll or fall away; the film ends on the finished sticker sheet (every step's icon in a grid). Calm sticker-sheet surface, flat code-drawn icons with an ink outline, white die-cut borders and soft shadows, one accent colour.
Good for: evergreen how-to and procedure content with 3-6 clear steps: washing hands, making instant noodles safely, changing a bike tyre, setting up a device, a recipe, a morning routine, a checklist. Not for: stories, action, charts with many numbers (use a chart style), anything that needs photos. **Vertical 9:16 only** (1080x1920). Thai or English.
**You write only data**: `captions.js` (the spoken script) and `scene.js` (`window.ST_SCENE = {...}`, no functions). Every name is checked by `node "$XS" lint`: a mistake prints the path, a "did you mean" and the valid names. Text that would leave the safe area or overlap other text is an error too.

> **Facts.** Every number and step must be real; say "about" when approximate. Keep a note of where each fact came from (`video.json -> story.fact_notes`, `publish.sources`). Health and safety procedures: follow what an official public page states, add nothing, and keep the line "general information, not advice" in the notes. No real brands, logos, people.
> **User look wins.** If the user names a surface or colours, or says "same as before", keep `sheet` across their clips. Otherwise: `desk` (default, neutral), `kitchen` (food, cleaning), `craft` (DIY, handmade), `fabric` (bold, sewing, night look).

## 1. Script (captions.js)
```js
const SHOTS = [
  { id: "c1", start: 0, end: 3.4, chunks: [{ t: "[ล้างมือ]ให้ถูกวิธี ทำได้ในหกขั้นตอน มาดูกันเลย", key: "c1" }] },
  { id: "s1", start: 3.4, end: 7, chunks: [{ t: "ขั้นแรก เปิดน้ำสะอาด ทำให้[มือเปียก]ทั้งสองข้าง", key: "s1" }] },
  ...
];
```
One chunk = one spoken line: `{ t, key, sfx?, pause?, say?, hi?, cap?, en? }`. **Unique `key` per line** (`c1 s1 s2 ... r1`); `scene.js` ties to them. One shot = one step = **3-5 s (never under 2.5 s)**, 40-65 Thai characters (about 14.4 per second). Numbers as Thai words in `t` ("ยี่สิบวินาที"); show digits through `lines.<key>.cap`. One `[keyword]` per line at most.

| beat | layout |
| --- | --- |
| cover (first shot) | `cover`: title + the main icon + an automatic "N steps" pill |
| a plain step | `hero`: one big icon + a label (title, sub) |
| several parts of one step | `checklist` (2-4 rows, each ticked on its spoken word) |
| a duration | `timer`: ring or bar counting up to `seconds` |
| a mistake to avoid / a danger | `warning`: hazard stripe, tone `warn`, `stop` or `ok` |
| wrong -> right, before -> after | `versus`: two stickers, an arrow, a label under each |
| a number that matters | `number`: burst badge, e.g. "3" + "นาที" |
| a hint | `tip`: sticky note with tape |
| end (last shot) | `recap`: the finished sheet, every step's icon in a grid |

`sfx` (`node "$XS" sfx --list`) is optional: a soft `pop` already plays on every new step. Music: `video.json -> music { mood: "playful", level: 0.1 }`.

## 2. Sections (index.html)
One empty `<section id="sc-s1" class="clip" data-shot="s1" data-start="0" data-duration="4" data-track-index="1"></section>` per shot, in script order, between the `<!-- st:sections -->` markers. **Do not write them by hand**: `node "$XS" sync` writes them from `captions.js`, `voice` retimes them to the voice.

## 3. Data (scene.js)
```js
window.ST_SCENE = {
  sheet: "desk", lang: "th", seed: 5, progress: "bar",
  lines: {
    s3: { cap: ["ถูให้ทั่วอย่างน้อย", ["20 วินาที", "ยี่สิบวินาที"], "ลองนับในใจช้าๆ"], hi: ["20 วินาที"] },
  },
  shots: {
    c1: { layout: "cover", title: "ล้างมือ ให้ถูกวิธี", sub: "คู่มือสติกเกอร์", icon: "hands-rub", deco: ["bubbles", "sparkle"] },
    s1: { layout: "hero", icon: "faucet", title: "เปิดน้ำให้มือเปียก", sub: "น้ำสะอาดไหลผ่านมือ", motion: "peel", hand: true, deco: ["drop"] },
    s2: { layout: "checklist", title: "ถูสบู่ให้ทั่ว", items: [ { icon: "hand", label: "ฝ่ามือ", at: "@s2:ฝ่ามือ" }, { icon: "hand-back", label: "หลังมือ", at: "@s2:หลังมือ" } ] },
    s3: { layout: "timer", seconds: 20, icon: "stopwatch", title: "ถูมือให้นานพอ", sub: "ตัวจับเวลานี้เร่งความเร็ว" },
    r1: { layout: "recap", title: "ล้างมือเสร็จแล้ว", done: "เปียก ถู ล้าง เช็ด" },
  },
};
```
Keys of `shots` are the script's shot ids; keys of `lines` are line keys (optional).

**Scene level:** `sheet` (`desk kitchen craft fabric`) · `lang` (`th` or `en`: the built-in words "ขั้นที่ n จาก N", "N ขั้นตอน", "เสร็จแล้ว") · `progress` (`bar dots count none`) · `seed` · `caption: { y: 1415, size: 56, show: true, en: true, max: 26 }`.
**lines.<key>:** `cap` = on-screen phrases in spoken order, `"phrase"` or `["shown", "as spoken"]` (digits on screen, words in the voice) · `en` = English line(s) under the Thai · `hi` = words highlighted in the subtitle.

**Every shot (all layouts):**
- `layout` (default `hero`) · `title` · `sub` · `icon` · `shape` (`card circle tag ticket`) · `tint` (`sky sun mint rose sand lilac white`)
- `motion` (how the sticker arrives) and `exit` (how it leaves), see section 5 · `hand: true` (a finger presses the sticker down; best on `peel` / `slap`)
- `n` (step number override, `false` hides the badge) · `at` (when the main sticker lands: `"@key:word"`, seconds, `"40%"`) · `deco: ["bubbles", "sparkle"]` (up to 3 small stickers that pop in after the main one) · `dx`, `dy` (nudge the whole layout; the checker keeps it inside the safe area) · `subs: false` (hide the subtitle in this shot)

## 4. Layouts (8 + recap)
| layout | needs | fields | picture |
| --- | --- | --- | --- |
| `cover` | `title` | `sub`, `icon`, `deco`, `pill` (string, or `false`) | title sticker (2 lines max), icon circle on the corner, "N ขั้นตอน" pill, loose deco stickers |
| `hero` | `icon`, `title` | `sub`, `shape`, `tint`, `hand`, `deco` | big icon sticker, number badge on its corner, dark label tag under it |
| `versus` | `a`, `b` | `a: { icon, label, tint }`, `b: { ... }`, `mid` (icon, default `arrow`), `title` | two stickers side by side with an arrow circle between, a label under each |
| `checklist` | `items` (2-4) | `items: [{ icon, label, tint?, at? }]`, `title` | stacked rows, icon + label, a green tick lands on each row (on its `at` word) |
| `timer` | `seconds` | `unit`, `ring: "ring" or "bar"`, `icon`, `title`, `sub`, `tint2` | big circle, number counts up to `seconds` and pops on the last one, icon sticker, label |
| `warning` | `icon`, `title` | `tone: warn / stop / ok`, `sub` | white card with a hazard-stripe header, icon, a tone sticker (triangle / cross / check), coloured tag |
| `tip` | `text` | `title` (heading, default "เคล็ดลับ"), `icon` (default `lightbulb`) | yellow sticky note with tape and a folded corner, up to 4 lines |
| `number` | `value` (up to 4 characters) | `unit`, `icon`, `title`, `sub` | burst badge with a huge number, unit under it, label tag |
| `recap` | - | `title`, `done` | white sheet with a dashed cut line, every step's icon with its number (up to 8), a pill |

Choose by what the step *is*, not for variety's sake, but do not repeat one layout more than twice in a row: a list of six `hero` steps is dull. Mix: a `hero`, a `checklist`, a `timer`, a `warning`, a `versus`, a `tip`.

## 5. Motion presets (4-6 axes of variety)
`motion` (arrival): `peel` (corner peels off, the sticker floats larger over its spot, is pressed down, ring) · `slap` (drops in big and is slapped down) · `wobble` (falls from above, wobbles to rest) · `curl` (rolled out diagonally) · `pop` (bounces up from nothing) · `slide` (slides in from the side). Default per layout: cover peel, hero peel, versus slide, checklist pop, timer slap, warning wobble, tip curl, number pop, recap pop.
`exit` (how the previous step leaves while the next arrives, 0.42 s): `curl` (default, rolls away), `drop`, `slide`, `shrink`.
Each element of a layout arrives a little after the previous one (badge, label, deco); if a shot is short the delays are compressed so everything is placed before the shot ends.

## 6. Icons (60, all drawn by code)
- **hands**: hand, hand-back, hands-rub, fingers-between, nails, thumbs-up, hand-point, hand-wave
- **water / bathroom**: faucet, soap, pump-bottle, towel, drop, bubbles, toothbrush, toothpaste, sink, shower
- **kitchen / food**: pot, kettle, bowl, noodle-block, egg, mug, fork-spoon, pan, flame, apple, cutting-board
- **office / tools**: clipboard, laptop, paper, envelope, calendar, pencil, ruler, scissors, wrench, screwdriver, key, lightbulb, plug
- **general**: heart, bandage, thermometer, glass, moon, stopwatch, clock, check, cross, warn, star, sparkle, sun, snowflake, hourglass, lock, bin, arrow
Some icons move a little once placed (water runs, steam rises, a clock ticks). No emoji, no photos, no AI pictures, no real brands. If the right object is missing, pick the closest icon and say what it is in the label.

## 7. Time specs (`at`)
number = seconds from the shot start · `"@key"` = the start of that script line · `"@key:word"` = the moment that word is spoken (the word must be in the line, copy it exactly) · `"@key.end"` · `"end-0.4"` · `"40%"` · any of them `+0.3`. A checklist row with `at` lands on its word; rows without `at` land 0.55 s apart.

## 8. Rules of the look
- Phone safe area: text only inside y 250-1520, nothing right of x 960 below y 900, text above y 1340 (the subtitle owns y 1360-1500). The checker computes the box of every title, label and number.
- One idea per step; titles about 22 Thai characters at most, labels about 12; `sub` is a short second line.
- A timer is illustrative; mark it ("ตัวจับเวลานี้เร่งความเร็ว") unless the step really takes that long.
- Closing: a natural, different sentence each clip (the recap `done` text can carry the rule in four words).
- Style grammar after the LemoLab style prompts (MIT) bundled in sarpstar/cinecode (white die-cut borders and soft shadow, calm ground with a faint grid, counters that land on the real figure, pop-ins with a small overshoot, one accent colour).
<!-- genhaha:51a2907c7c1c -->
