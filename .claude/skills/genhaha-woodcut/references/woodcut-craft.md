# Woodcut craft — carved woodblock-print stories (local skill)

Every shot is ONE printed plate: a dark block of wood with a ragged ink edge on cream paper. Light exists only where the knife cut it away, so pictures are made of knife cuts (rays, hatching, outlines, hollow eyes), plus **one accent plate** printed on carved light to mark the single thing that matters (a flame, a lit window, the key word). New shot = new impression (two frames of mis-registration, or a jolt with `cam: "shake"`). Subtitles sit on the paper margin below the block, the key word in the accent colour.
Good for: **ghost stories, folk tales and legends, history and "what happened here", cautionary tales, ballads and proverbs**, 20–60 s. Not for: charts and numbers, product demos, comedy, anything modern and bright, 16:9. **Vertical 9:16 only** (1080x1920). Thai or English. No stock photos or AI pictures; everything is drawn by code.
**You write only data**: `captions.js` (the spoken script) and `scene.js` (`window.WC_SCENE = {...}`, no functions, no comments needed). Every name is checked by `node "$WC" lint` (also run by `sync` and `check`): a mistake prints the path (`shots.b1.pieces[0].draw`), the valid names and a "did you mean"; the page shows the same list on a red card instead of a picture. `node "$WC" catalog` lists every palette, scene type, piece (with its parameters) and camera.

> **Content rules.** Nothing gory or sexual; spirits are pale sheets, long hair, lanterns, masks, hollow eyes, never wounds. Real private people never (no names, no faces, no accusations); public history is fine if it is true and sourced (`video.json → publish.sources`). A tale that is fiction should sound like fiction ("เล่ากันว่า…").
> **User look wins.** If the user names a colour or says "same as before", keep `palette` and `seed` across their clips. Otherwise pick by mood (section 4). One clip = one palette.

Workflow: `new` → write `captions.js` + `scene.js` → `sync` → `voice` → `check` → `snapshot` (Read `renders/frames/sheet.jpg`) → `cover` → `render`. Silent clip: `new --silent` / `sync --silent`.

## 1. Script (`captions.js`)
Shots → chunks `{ t, key, sfx?, pause? }`. **Unique `key` per line** (`b1 b2 …`); `scene.js` ties to them. One shot = one plate = one picture, **3–5 s (never under 2.5 s)**, 35–60 Thai characters, usually ONE line per shot. 5–12 shots for 25–60 s. One `[keyword]` per line at most → accent-colour subtitle. Numbers as Thai words in `t` ("สองพันสามร้อยสิบ"); show digits through `lines.<key>.cap`.

| beat | plate |
| --- | --- |
| hook | `landscape` with a moon or sun, a big `title` (130–150), one clear place (village, bridge, temple) |
| place | `landscape` + 2–4 `pieces`, a slow `cam` (`push`, `pan`) |
| the thing | `portrait` (a mask, a ghost, a spirit) or `burst` (a lantern, a door, a window, a flame) |
| the rule / the date | `plate` (big carved words) or `timeline` |
| the turn | `burst` or `landscape` with `cam: "shake"` |
| end | `quote` (a saying, a proverb, who said it) or a quiet `landscape` |

Different types and cameras from shot to shot: **never three plates of the same `type` in a row**, use at least 3 types and 3 cameras in a clip. Sfx (`node "$WC" sfx --list`) are optional: one soft sound on 1–3 key words (`sfx: "name@w:คำ"`). Natural, different closing each clip; no stock "comment below".

## 2. Page (`index.html`)
Nothing to edit: `node "$WC" sync` writes one `<section data-shot>` per shot from `captions.js`, and `voice` retimes them to the narration.

## 3. Data: `scene.js` (`window.WC_SCENE = {…}`, one assignment, plain data)
```js
window.WC_SCENE = {
  palette: "ink", seed: 6,
  lines: {
    b4: { cap: ["ผู้ใหญ่บ้านจึงตั้งกฎไว้ข้อเดียว", "ห้ามข้ามสะพานหลังเที่ยงคืน"] },
  },
  shots: {
    b1: { type: "landscape", sky: "moon", warm: true, sx: 770, sy: 690, ground: "hills", horizon: 1010,
      title: "คืนเดือนเพ็ญ", titleY: 480, titleSize: 130, cam: "push",
      pieces: [
        { draw: "village", x: 540, y: 1060, n: 4, w: 640, lit: 2 },
        { draw: "pine", x: 140, y: 1130, h: 400 } ] },
    b2: { type: "landscape", sky: "stars", ground: "sea", horizon: 1000, warm: true, cam: "pan",
      pieces: [
        { draw: "moon", x: 300, y: 520, r: 90, phase: "crescent" },
        { draw: "bridge", x: 540, y: 990, w: 760, h: 190 },
        { draw: "lantern", x: 560, y: 820, s: 1.3, at: "@b2:ลอย" } ] },
    b3: { type: "portrait", hero: "spirit", light: "rays", y: 1160, s: 2.3, cam: "push" },
    b4: { type: "plate", text: "ห้ามข้ามสะพาน\nหลังเที่ยงคืน", size: 125, sub: "กฎข้อเดียวของหมู่บ้าน", cam: "drift" },
    b5: { type: "burst", hero: "lantern", y: 960, s: 1.7, cam: "shake" },
    b7: { type: "quote", text: "ของที่ไม่ใช่ของเรา\nอย่าเพิ่งไปแตะ", by: "คำสอนของยาย", cam: "drift" },
  },
};
```
Keys of `shots` are the script's shot ids; keys of `lines` are line keys (optional).

**Scene level:** `palette` · `seed` (any number; changes the cuts, keep it for a series) · `caption: { y: 1372, size: 54, show: true, en: true, max: 24 }`.
**lines.<key>:** `cap` = on-screen phrases in spoken order, `"phrase"` or `["shown", "as spoken"]` (digits on screen, words in the voice) · `en` = English line(s) under the phrase · `hi` = accent words. `[word]` in the script line is accent too.
**Shot level (any type):** `type` · `cam` · `title` (a big carved title, x 540, `titleY` 420, `titleSize` 150) · `pieces: [ … ]` · `subs: false` · plus the type's own parameters.

### Palettes (`palette`, one field re-prints the whole clip)
`ink` black block, cream cuts, copper plate (default, ghost and night tales) · `vermilion` red block, saffron plate (legends, festivals, war, warning) · `prussian` blue block, ochre plate (sea, history, long ago, quiet sadness) · `night` near-black blue block, moonlight cuts, dark margin, lamp-gold plate (the scariest, midnight).

### Scene types (`type`)
- `landscape` — wide establishing plate: `sky` none|moon|crescent|sun|stars · `ground` none|hills|sea|city · `horizon` (y, 1000) · `warm` (accent plate behind moon/sun, glow on the sea) · `sx sy` (moon/sun position) · `lines` (carved sky strokes, default on) · `amp` (hill height). Add trees, houses, boats in `pieces`.
- `portrait` — close-up: `hero` = any piece (mask, ghost, spirit, person, crowd, lantern …) big in the middle with carved light behind: `light` rays|rings|none · `mood` calm|grim|smile (mask) · `warm` · `s` (2.5) · `y` (1090 = where its feet / chin sit).
- `burst` — reveal: a smaller `hero` (lantern, candle, door, window, fire, ghost) low in the middle, a huge burst of carved light cuts: `s` (1.5) · `y` (900) · `n` (120) · `warm` (share of rays in the accent plate, 0.35).
- `plate` — big caption: `text` (1–3 lines, `\n`) · `sub` (small line under a rule) · `size` · `color` cut|accent · `ornament` frame|rule|none.
- `timeline` — vertical: `marks: [{ label, sub?, draw? }]` 2–5, `draw` = a piece shown small at the right; the last mark is in the accent plate.
- `map` — `land` island|coast|river · `route: [[x, y], …]` dotted line with arrowhead · `marks: [{ x, y, label }]` X marks with names (keep x ≤ 780) · `compass` (true).
- `quote` — `text` (break lines with `\n`, 2–4 lines) · `by` (source, accent plate).
- `split` — two pieces stacked: `a: { draw, label?, …piece params }`, `b: { … }`, `vs` (the word between). Before/after, two sides.
- `free` (default) — nothing but your `pieces`.

### Pieces (`pieces: [ { draw: "<name>", x, y, s, flip, z, at, …params } ]`)
`x, y` = where it stands (ground contact, bottom centre; sky things at their centre) · `s` scale (1 ≈ 300 px tall) · `flip: true` mirrors · `z` depth 0 (far) – 10 (near): pieces are painted far to near, then in list order, and `cam: "pan"` moves far things less · `at` = when the carving starts (default: one after another).
- **Sky:** `stars { n, w, h }` · `sky { w, h, n }` (carved strokes) · `moon { r, phase: full|crescent|half, warm, halo }` · `sun { r, rays, warm }` · `rays { n, len, r0, core, warm, a0, a1 }` (carved light from a point) · `rings { n, r0, step }` · `cloud { w }` · `birds { n, w }` · `bird` · `crow { branch }`
- **Land and water:** `pine { h, tiers }` · `forest { w, n, h }` · `tree { h, bare }` · `mountain { w, h, snow }` · `hills { w, amp, h, n }` · `sea { w, h, rows, glow }` · `wave { glow }`
- **Built:** `hut { lit }` · `village { n, w, lit }` · `temple { lit }` · `chedi { h }` · `shrine { lit }` (spirit house) · `bridge { w, h }` · `city { w, hmin, hmax, lit, seed }` · `train { smoke }` · `window { w, h, lit, candle }` · `door { open, w, h }`
- **Craft:** `boat { lantern, vendor, cargo }` · `ship { sails }`
- **Light:** `lantern { glow, rays, h }` · `candle { h, rays }` · `fire { h }`
- **People and spirits:** `person { pose: stand|walk, hat: cone|hood|none, lantern }` · `crowd { n, w }` · `ghost { eyes: hollow|glow, arms }` · `spirit` (long hair, seen from behind) · `mask { mood: calm|grim|smile, warm }`
- **Things and marks:** `scroll { w, h }` · `stone { h }` · `frame { w, h }` · `rule { w }` · `line { dx, dy, w, warm }` · `dot { r, warm }` · `mark { r }` · `compass { r }` · `land { shape, w, h }` · `route { pts }` · `quotemark`
Accent plate: lit windows, flames, lanterns, glowing eyes, route and X marks use it by themselves; use `warm` / `lit` where a piece has it. Keep it to ONE thing per plate.

### Text items (in `pieces`)
`{ text: "…", x: 540, y: 700, size: 90, align: "center|left|right", color: "cut|accent|block", weight: 800, reg: true, maxW: 860, at }` — carved letters, Kanit. `reg` prints a mis-registered accent shadow. Lines break at `\n`; a line wider than `maxW` shrinks (a warning says so).

### Cameras (`cam`)
`drift` (default, slow push + sideways) · `still` · `push` · `pull` · `pan` / `pan-back` (parallax: near pieces move more than far ones — set `z`) · `rise` (tilt up) · `shake` (hard cut with a damped jolt, then a slow push: one per clip, for the scare). Or `{ s: [1, 1.2], x: [0, -40], y: [0, 0] }` (from → to). The paper margin never moves.

### Time specs (`at`)
`1.2` (seconds from shot start) · `"@b2"` (line start) · `"@b2:ลอย"` (the moment that word is spoken — copy it exactly from the line) · `"@b2.end"` · `"end-0.8"` · `"40%"` · add `"+0.3"`. Items without `at` come one after another (every shot is fully drawn about 2 s before its end).

## 4. Variety and layout rules
- Mood → palette: ghost / night `ink` or `night` · legend, festival, warning `vermilion` · sea, history, farewell `prussian`. Same story in another palette is a different clip.
- Frame 1080x1920. The printed block is y 150–1290 (picture may fill it); **carved text only inside y 250–1300** and left of x 960 below y 900; subtitles own the paper margin y 1330–1500. Nothing important below y 1520. The check names every text that leaves the area.
- 2–6 pieces per shot. One hero (a piece at s 1.5–2.5, or a title of 130–190) + 1–3 helpers. Sky and ground come from the type, not from extra pieces.
- Titles: ≤ 10 Thai characters per line at 130–190; longer words: `size` 100–125 and `\n`. The camera scales the plate around its centre, so with `push` / `shake` / `rise` keep `titleY` ≥ 470 (a still or `drift` plate may use 420); `lint` tells you the exact y.
- Standing pieces sit on `horizon` + 20–120 px (y 1030–1130 for the default horizon 1000); things in the sky stay above it.
- No emoji (the font has none; they are rejected). No letter-spaced Thai.

## 5. Checklist before render
`woodcut lint` / `check` show no warnings · every shot 3–5 s · at least 3 scene types and 3 cameras · `woodcut snapshot` (frames near the end of each shot) shows the complete plate and the subtitle clear of it · one accent thing per plate · numbers real · nothing gory · no text outside y 250–1300.

Style grammar after the LemoLab style prompts (MIT) bundled in sarpstar/cinecode; the kit and every drawing are original code.

## 6. Worked demo (the bundled one, an original folk tale, fiction)
`node "$WC" new bridge --title "สะพานโคมไฟ"` gives a 29 s clip of 7 shots: `landscape` (moon, hills, village, big title, `push`) → `landscape` (stars, sea, bridge, a lantern that starts on the word "ลอย", `pan`) → `portrait` (spirit with rays, `push`) → `plate` (the one rule of the village, `drift`) → `burst` (a lantern, copper rays, `shake`) → `landscape` (a walking person and a pine forest, crescent moon, `pan-back`) → `quote` (a proverb and who said it). Read its `scene.js` next to `captions.js`, change the story, keep the rhythm.

Style grammar after the LemoLab style prompts (MIT) bundled in sarpstar/cinecode; the kit and every drawing are original code.
<!-- genhaha:60dfda321e59 -->
