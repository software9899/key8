# Paper stop-motion — script and scene craft

You write only **data**: the script `captions.js` and the scene `scene.js` (`window.SM_SCENE = { ... }`, no functions). Never edit `engine/*` (kit, validator, motion, `sm.css`). Names are validated: a mistake gives a named error with the path, a "did you mean" and the valid values (`check`, `sync`, and a red card in the picture). List everything with `node "$SMO" sync --catalog --compact`.

The look in one sentence: every shot is a tabletop photographed by hand; paper cut-outs with white cut edges and soft shadows lie on a set (wooden desk, green cutting mat, chalkboard, kraft paper, night paper, sky diorama). The file is 30 fps but **everything moves on 12 poses per second**: each piece is re-placed by hand every pose (its own small jitter, a harder bump now and then), the lamp flickers, the paper grain boils. Subtitles are drawn at the real time and **never shake**.

Good for: 20-90 s facts, science, how-it-works, "how much / how many", comparisons with numbers, simple stories with paper-doll people and animals. Not for: realistic footage, fast action, horror, 16:9. Vertical 9:16 only. Thai or English. No photos, no AI pictures.

> **User look wins.** If the user names colours, a tabletop or says "same as before", keep the same set, caption style and palette across their clips. Otherwise vary the set per shot to fit the line (desk for objects, mat for diagrams, chalk for formulas, kraft for nature, night for space, sky for outdoors), never one set for the whole clip.

> **Facts.** Every number must be real and current. Put the source in a comment at the top of `captions.js` and name it in your reply to the user (organisation + topic). Round honestly ("ราว", "เกือบ"). No real brands, people or logos. If you could not verify a claim, drop it or tell the user.

## 1. Script (`captions.js`)
One `SHOTS` list: `{ id, start, end, chunks: [ { t, key, ... } ] }`. `start`/`end` are only estimates; `voice` replaces them with the real voice times. Copy the shape of the demo.

| Field of a line | Meaning |
|---|---|
| `t` | the SPOKEN Thai. Numbers as Thai words ("หนึ่งในสิบสองช้อนชา"). 30-55 characters per line, usually one line per shot |
| `key` | unique id of the line (`h1 a1 l1 ...`); scene.js points at it with `"@key"`, `"@key:word"`, `"@key.end"` |
| `cap` | the on-screen phrases in spoken order: `"phrase"` or `["shown", "as spoken"]` (digits on screen, words in the voice). Leave it out to split `t` at the spaces |
| `en` | English line under the Thai, one string or one per phrase (optional but recommended: it feeds the English subtitle) |
| `hi` | words drawn on a gold highlighter band (copy exactly from `cap`) |
| `alert` | `true` or a phrase: red strip for a warning |
| `sfx` | `"pop@w:<word>"` fires on that spoken word; 2-4 per clip. Good here: `pop`, `ding`, `paper`, `whoosh`, `tick`, `chime`, `coin` (`node "$SMO" sfx --list`) |
| `pause` | seconds of silence before the line |

One shot = one picture, **3-5 s (never under 2.5 s)**. 6-8 shots for 25-35 s. Thai speech is about 14.4 characters per second (`voice` applies it), so 350-420 characters is 25-30 s. Hook in the first line: a question with one surprising object on the table.

| Beat | How |
|---|---|
| hook (1 shot) | a question with one surprising object ("ผึ้งหนึ่งตัว ทำงานทั้งชีวิต ได้น้ำผึ้งเท่าไหร่") |
| answer (1) | the number on a `card` that flips in on the spoken number |
| why (1-2) | a `calendar`, `bars`, `many` (counts) or a diagram made of pieces |
| scale (1-2) | compare with something known (Earth laps, a stadium, a teaspoon) |
| end (1) | bring it back to the viewer's hand ("ครั้งหน้าที่..."), worded differently every clip, no stock "comment below" |

Subtitle styles: `caption: { style: "tag" }` (cream paper strip, gold keywords; default) or `"crisp"` (outlined text) or `"none"`. The English line is kept left of the phone's like-button column automatically.

## 2. Scene (`scene.js`)
```js
window.SM_SCENE = {
  seed: 3, fps: 12, set: "kraft", caption: { style: "tag" },
  shots: [
    { id: "h1", set: "kraft", out: "sheet", pieces: [
      { p: "flower", id: "fl1", x: 210, y: 1100, col: "pink", in: "slide-d", at: 0.1 },
      { p: "jar", id: "jar", x: 790, y: 650, s: 0.9, fill: 0.05, label: "น้ำผึ้ง", at: "@h1:น้ำผึ้ง-0.3", in: "drop" },
      { p: "bee", id: "bee", x: [[0, -160], [1.3, 300], [2.3, 470, "easeOut"]], y: [[0, 760], [0.7, 640], [2.3, 950]], s: 1.2, hop: 12, in: "none" },
    ]},
    { id: "a1", set: "desk", cam: "push", pieces: [ /* ... */ ] },
  ],
};
```
The `id` of each shot equals the shot id in captions.js. `node "$SMO" sync` writes the matching `<section data-shot>` list into `index.html` (the other commands do it for you).

**Scene level:** `set` (default tabletop) · `light` · `seed` · `fps` (poses per second; 12 = "on twos", 8 choppier, 15 smoother) · `jitter` (1 = about 3 px and 1 degree while moving) · `boil` (0.6 = how much resting pieces still twitch) · `caption { style, y: 1390, size: 58, en: true, max: 22 chars per auto phrase, font: "sans" | "hand" }`.
**Shot fields:** `id` · `set` · `light` · `cam` · `out` · `subs: false` · `pieces: [ ... ]` (drawn in order; `z` reorders).

**Every piece:** `{ p, id, x, y, rot, s, alpha, z, at, until, in, out, inDur, outDur, flipAt, hop, jit, lift, ...params }`
- `x, y` = the centre of the piece in the 1080x1920 frame. `rot` in **degrees**. `s` scale. `id` keeps the same piece (and its jitter) across shots.
- `at` appears (default 0) with `in`; `until` leaves with `out`. `flipAt` turns a tag / card / note / calendar / coin over to its `back` text.
- `in`: pop (default) · slide-l · slide-r · slide-u · slide-d · drop · flip · grow · draw (arrow / trail / bars draw out) · none
- `out`: peel (default: lifted off and carried away) · slide-l · slide-r · slide-u · slide-d · pop · flip · none
- `hop: 12` = the piece hops while it moves (flying bee, walking dog) · `jit: 0.3` calmer hands · `lift: 2` = held higher (bigger shadow).

**Any number can move:** `3` · keyframes `[[time, value, ease?], ...]` (ease: ease easeOut easeIn backOut sine linear step). `to: [x, y]` of a fibre animates as a pair; `pts` and `rows` never animate.
**Time** (`at`, `until`, `flipAt`, keyframe times): a number = seconds from the shot start · `"@key"` · `"@key:word"` (copy the word exactly from the line's `t`) · `"@key.end"` · `"end"` / `"end-0.4"` · `"40%"` · suffix `+0.3`.

**Valid names (validated):**
- `set`: `desk` wooden table · `mat` green cutting mat with grid · `chalk` chalkboard (`ink` writes in chalk, bar labels turn white) · `kraft` brown kraft paper · `night` navy paper with paper stars (light labels) · `sky` diorama: pinned sky sheet, paper hills, table edge at y 1420
- `light`: warm · day · cool · dim (default comes from the set)
- `cam`: still (default; real stop-motion cameras are locked) · push · pull · pan-l · pan-r · tilt-up · tilt-down, or `{ from: { x, y, z }, to: { ... }, ease, at, dur }` (z >= 1)
- `out` (shot transition): cut (default) · sheet (a big paper sheet is pushed across) · black (lamp off for a beat)
- colours: hex or cream white red tomato orange gold yellow lemon green mint teal sky blue navy purple lilac pink rose peach brown kraft grey black ink

## 3. Pieces (`p`) and their parameters (defaults)
**shape** `rect` (w=300, h=200, col=cream, text, size, fg, font) · `circle` (r=120, col=gold, text) · `triangle` (w, h, col=tomato) · `star` (r, points=5) · `heart` · `blob` (organic torn-paper blob, r=130, col=mint) · `tape` (a strip of masking tape: pins things down, decorates corners)
**line** `arrow` (len, w, col=red, bend, k 0..1 = how much is drawn) · `trail` (dashed marker route through `pts` local to x,y; k 0..1)
**label** `tag` (cut-paper tag, `text`, small English `en`, `back` + `flipAt` turns it over) · `card` (big number card: `text` where `{n}` is replaced by `n` which can count; `sub`, `band` header colour, `dp` decimals, `sep` thousands comma; `back`/`backSub` for the flip) · `note` (sticky note, wrapped text) · `ink` (text written on the set, chalk on `chalk`) · `check` · `cross`
**chart** `bars` (rows `[{ label, value, col, text }]`, `dir` v|h, bars slide out of a slot as `grow` goes 0 to 1; `in: "draw"` does it)
**people** `person` (paper doll with split-pin joints; `pose` stand|wave|point|cheer|shrug|think|hold, or `armL`/`armR` degrees; `face` 1 right / -1 left; `col skin hair pants`)
**animals** `cat` `dog` (face -1 flips) · `bird` (wings flap every pose) · `fish` (tail swishes) · `bee` (striped body, wings flutter)
**nature** `flower` `tree` `sun` (face: true draws a smile) `moon` `cloud` `drop` `bolt` `globe` `planet` (ring)
**objects** `house` `building` `car` (wheels spin by pose) `rocket` (fire: true) `jar` (`fill` 0..1, `label`) `spoon` (`fill` 0..1) `calendar` (`text` `sub`) `clock` (`h` `m` animate the hands) `bulb` (`on`) `coin` (`text`)
**biology** `cell` (`split` 0..1 pinches it into two, `nuc`) `nucleus` `chromosome` (kind X|I, `sep` pulls sister chromatids apart) `chromatin` `pin` `fibre` (thread to `to`) `egg` `sperm`
**meta** `many`: `n` copies of piece `of` packed into a w x h grid (n can count or step: 1, 2, 4 ...); the grid is laid out for `cap` copies (default: the largest n in the keyframes; `cap: 0` = refit as n grows); `pal: [colours]` cycles `col`; `text: "{i}"` numbers them.

The complete list with every parameter: `node "$SMO" sync --catalog --compact`.

## 4. Recipes
| Beat | Data |
|---|---|
| number lands on the word | `{ p: "card", text: "1/12", sub: "ช้อนชา", at: "@a1:ราว-0.15", in: "flip" }` |
| number counts up | `{ p: "card", text: "{n}", n: [[0.3, 0], ["@f1:สองล้าน", 2000000]], sub: "ดอก" }` |
| card turns over | `{ p: "card", text: "?", back: "6", backSub: "สัปดาห์", flipAt: "@l1:หก" }` |
| counting things | `{ p: "many", of: "bee", n: [[0.3, 0], ["@e1:สิบสอง", 12]], x: 540, y: 660, w: 920, h: 440 }` · numbered dots: `of: "circle", text: "{i}"` |
| doubling | `n: [[0, 1], [0.5, 2, "step"], [1, 4, "step"], [1.5, 8, "step"]]` |
| bar chart grows on a word | `{ p: "bars", dir: "h", rows: [{ label, value, text, col }], at: "@k:word-0.3", in: "draw", inDur: 1.4 }` |
| something flies a route | a `trail` with `pts` + `k: [[0.3, 0], [3.7, 1, "linear"]]`, and the flyer's `x`/`y` keyframes along the same points |
| take a piece away | `until: "@k:word", out: "peel"` |
| person reacts | `{ p: "person", pose: "wave" }` then next shot `pose: "cheer"` |
| cell divides | `{ p: "cell", r: 280, split: [[0, 0], ["@k:word", 0], ["@k:word+1.4", 1]] }` (+ `nucleus`, `chromosome`, `pin`, `fibre`; see `template/examples/cell-division`) |

## 5. Rules
- Keep words and cards in **y 250-1320**; subtitles sit at y 1350-1490. Nothing important under y 1520, nothing right of x 960 below y 900. `check` measures it.
- 3-5 s per picture; every shot must look different from the last (new set or new pieces, not only a new tag). Something should move in every shot (slide, drop, flip, hop, count, draw).
- Give the main pieces an `id`; reuse it when the same object continues into the next shot.
- 3-8 pieces per shot reads best; big pieces (s 1-2.5) beat many tiny ones. Use `many` for crowds.
- One `tag` title per shot at most; no paragraph text on the table. No emoji, no glass cards, no name tags on characters unless asked.
- The first frame of the final file is the cover (`cover --at <s>`): pick a second where the pieces are in place.
- Silent clips (`new <slug> --silent`): keep `cap` / `en`; the subtitles still carry the story.

## 6. Lessons
- `many` must be laid out for the final count (`cap` is taken from the keyframes), otherwise pieces shrink as the count grows; for a doubling use `cap: 0`.
- A number on a bar that touches the edge is drawn inside the bar in a dark ink (night set uses a light ink).
- Piece text must end above y 1330 or the subtitle lies on it (`safe` reports it as "under the subtitle lane").
- After changing the script or the shots, run `voice` again (retimes every shot), then `check` and `frames`.
- Look at the contact sheet: a piece that is only a tag on an empty table is a weak shot; add a moving object.

## Credits and licences
Design: the handmade paper-cut stop-motion look (cut-outs on a tabletop, 12 poses per second) is common in explainer videos; the pieces, kit and code here are original. Inspiration for pacing from the "on twos" convention of stop-motion animation. IBM Plex Sans Thai (IBM) and Mali (Cadson Demak): SIL Open Font License 1.1, texts in `template/fonts/`. GSAP 3: GreenSock standard licence (https://gsap.com/standard-license), bundled unmodified as `template/vendor/gsap.min.js`. HyperFrames (HeyGen): Apache-2.0, run through `npx`. Facts in the demo: National Honey Board "Honey Fun Facts"; Penn State Extension, honey bee biology; OpenStax Biology 2e, chapter 10 (cell-division example).
<!-- genhaha:46f49f85f614 -->
