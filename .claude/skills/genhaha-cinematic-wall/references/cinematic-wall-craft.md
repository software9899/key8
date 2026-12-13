# cinematic-wall craft

One camera move over one wall. Every photo, clipping, number and map lives on one big board; the camera travels between them as the story moves, and every hit lands on the word the narrator says. (Rules adapted from cinematic-skill, MIT.)

## 1. Story
- 60–90 s ≈ 750–1,150 Thai characters at 13 chars/s; 25–30 s ≈ 300–380. One idea per line, 3–5 s per line.
- Shape for history / true crime: cold open (the strangest fact) → one bridge line back in time → events strictly forward → the twist or the cost → a closing question that differs every clip.
- Product / founder story: the moment that changed things → before → the turning point → the number that proves it → what it means now.
- Facts: write each with its source in `video.json → story.fact_notes`; say "ราว" for estimates; never invent quotes or numbers.

## 2. The wall (scene.js)
```js
const SCENE = {
  look: "wall", grade: "sepia",                                   // wall slate charcoal paper studio blueprint night · sepia bw natural
  hook: { lines: ["สงครามที่", "[นกชนะ]"], until: "e1>" },          // 1–2 short lines from frame 1 ("[word]" = accent)
  clusters: [                                                     // left to right in story order (or at: [x, y])
    { id: "war", items: [
      { id: "soldiers", type: "photo", src: "assets/photos/soldiers.jpg", w: 2700, rot: -1.2, at: "e1+0.3", label: "ทหารปืนใหญ่ออสเตรเลีย" },
      { type: "text", text: "WESTERN AUSTRALIA · 1932", y: -1900, size: 230, bar: "yellow", color: "ink", at: "e1+0.1", type_on: 0.5 },
      { type: "stamp", text: "ถอยทัพ", on: "soldiers", fx: 0.5, fy: 0.55, size: 330, at: "e6@เรียกกลับ" },
    ]},
    { id: "map", map: { center: [-27.5, 131], span: 46, w: 8200, look: "period", places: { Campion: [-31.3, 118.6] } }, items: [
      { type: "fill", regions: ["Australia"], color: "mustard", alpha: 0.55, at: "e3" },
      { type: "marker", place: "Campion", label: "CAMPION", at: "e3@ตะวันตก-0.2" },
      { type: "string", from: "map:Campion", to: "soldiers", at: "e3@ไร่+0.1", keep: true },
    ]},
  ],
};
```
- World units: 4K px at zoom 1. A photo `w` 2000–2800, big text `size` 230–900, counters 600–700, stamps 260–330. Items in a cluster are offsets (`x`, `y`) from its centre; `on` + `fx`/`fy` puts a stamp or pen on a fraction of another item.
- Times: `"e2"` line start · `"e2>"` line end · `"e2@word"` when the word is said (`#2` = second time) · `+0.3` / `-0.2` · `"end"`. The word is written as in the subtitle, not as in `say`.
- Map: `center` and `places` are `[lat, lon]`; `span` = degrees of longitude across the sheet (a country 10–50, a region 4–10); `fill.regions` are English country names.

## 3. Camera
- No `shots` = automatic: each line frames its heroes (and what is already shown in that cluster), lands ~0.3 s after the hero appears, pushes in, pulls back mid-way on far moves, and ends on the whole wall. Good default.
- Write `shots` only to fix a line: `{ at: "e5", on: "gun", zoom: 0.55 }`, `{ at: "e3", on: "map:Campion", zoom: 0.35 }`, `{ at: "end", wide: true }`. Zoom 0.1 ≈ whole wall, 0.3 a map, 0.5–0.7 one photo, 1.0+ a detail.
- Keep consecutive clusters close; the camera blurs on long whips.

## 4. Recipes: choose the look, layout and ending for the story
**Rule: vary the first picture, the hook wording shape and the ending between clips.** First picture: photo, huge counter, map, plate + ring of notes, headline strip, receipt. Hook shape: question, number, claim, name + years, contrast. Ending: whole wall, last cluster, summary `list`, `headline` question, solid `stamp`, badge `plate`.

| Story | look · grade | hook shape | first picture | layouts · items | ending |
| --- | --- | --- | --- | --- | --- |
| True crime / unsolved case | `casefile` · `noir` or `bw` | a date or "who?" | a `redact`ed `doc` or a `polaroid` | `stack` of polaroid / tape photos, `ring` of suspect `plate` badges, `string`, tag `plate` evidence | solid `stamp` "CLOSED" or an open-question `headline` (`end: "last"`) |
| History / war (real photos) | `wall` or `slate` · `sepia` | the strangest fact | a photo with a `headline` strip | free or `row`, `map` + `route`, `pen`, `counter`, `stamp` | `end: "wall"` in 16:9 with a big closing `text`; `last` in 9:16 |
| Brand / founder story | `studio` or `office` · `natural` or `warm-film` | a number | a huge `counter` | `timeline` layout of dates, `polaroid` photos with captions, name `plate` badge | a summary `list` with `mark: "check"` (`end: "<list id>"`) |
| Science mystery | `cyanotype` or `blueprint` · `natural` | a claim | a brass `plate` with a `ring` of `note`s | `ring`, `column`, `timeline` of values, `counter`, `pen` ellipse | the open question as a `headline` (`end: "last"`) |
| Product launch | `studio` · `warm-film` | the benefit in 3 words | big `text` with a `bar` | `grid` of feature cards / `list`, dymo `plate` "NEW", `receipt` for the price, `counter` | a `plate` badge or `list` end card |
| Travel route | `paper` · `natural` | two numbers | the `map` | `map` + `fill` + `route` + `marker`, `timeline` of tag `plate`s, `note`s | a badge `plate` |
| Money / finance case | `graphpaper` · `natural` | a question | a giant `counter` counting down | `row`, `timeline` of values, `receipt`, `list` ("not investment advice") | a `headline` question, `end: "last"` |
| Biography | `velvet` or `casefile` · `duotone` or `sepia` | name + years | a `polaroid` with a caption | `timeline` layout of life dates, `headline` strips with real quotes only, badge `plate` | one-line legacy `headline`, `end: "last"` |
| Fact-check / myth | `office` · `cold` | the claim, then "true?" | a `note` with the claim | `list` with `mark: "cross"` / `"check"`, dymo `plate` "MYTH", `receipt` | solid `stamp` "FACT" / "MYTH" |
| Event, minute by minute | `night` or `charcoal` · `noir` | a clock time | a `counter` (the time) | `timeline` (vertical in 9:16), dymo `plate`s, `redact` | solid `stamp` + `end: "last"` |

Demos that need no photos: `cinematic-wall new <slug> --demo money | science | route | art` (graphpaper money case, cyanotype science mystery, paper travel route with a map, studio drawn-art: street backdrop + shop sign + floor plan + bike as SVG). Checked as stills in 16:9 and 9:16; `route` also rendered once. The other rows are starting points built from items and looks that were checked individually.

**Choose the look by topic:** war / crime / strange true stories `wall`, `casefile`, `charcoal` · business / politics `slate`, `office` · products / brands `studio`, `office`, `velvet` · science / numbers `graphpaper`, `cyanotype`, `blueprint` · money / text-heavy explainers `graphpaper`, `paper` · tech / space / night `night` · travel `paper` with a `period` map.

**New options in one place.** `layout` (cluster or top): `row | column | grid | ring (hub: "<id>") | timeline | stack | scatter` (`pad`, `cols`, `step`); `row` stacks by itself in 9:16. `flow: "auto"`: clusters run top to bottom in 9:16. `end`: `wall | last | hero | <id>`. `subTop` (9:16 px) / `subBottom` (16:9 px). `hook: { pos: top-left | top-right | top | center | low, size }`. Photos: `frame: polaroid | tape | clip`, `caption`, own `grade`. Stamp: `solid: true`. Items: `note` `receipt` `headline` `timeline` `plate` `list` `redact` (keys: `node "$SK" catalog`). Grades: `duotone cold warm-film noir`. A map `marker` / `route` place must be in `map.places` (a country is not a place: `fill` it).

**Draw your own art (`art`).** Save an SVG as `assets/user/<name>.svg` (viewBox + width + height; flat vector, 4-6 colours, line >= 6 units on a 1000-wide box, no baked text) and place it: `{ id, type: "art", src: "assets/user/<name>.svg", w: 1800-3200, at, rot, shadow, frame: none|tape|pin|paper, label, labelAt }`; `tone` defaults to none (own colours; a grade name grades it like a photo and loses crispness). Cluster `backdrop: { src, w, x, y }` puts a drawn scene behind a cluster; `behind: true` does the same for a single item. Use it for plans, diagrams, signs, props, hypothetical places, backdrops; photos stay the evidence. Drawn art never stands in as proof of a real event or person: label it "ภาพวาดประกอบ" when it could be mistaken for real. Dark boards want light fills and a bright accent; light boards want deep navy / brown outlines. A missing file is reported by `sync` / `check`.

## 5. Known weaknesses
- The first 2–3 s can look sparse when the hook line has only text: put the first photo in at `"e1+0.3"`.
- Small archive photos (≤ 900 px) look soft in close-ups.
- On a long wall the default 16:9 ending (`end: "wall"`) is small: use `end: "last"` or an end card. A framed ending settles during the last line and fades over 0.9 s.
- Colour grades (`warm-film`, `duotone`, `cold`) need colour photos to show; the demo photos are black and white.
- A hero that lands late in its line is framed small first: time late items to the next line.
<!-- genhaha:88aa269c9c45 -->
