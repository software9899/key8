# Variety captions craft — loud captions that land on the spoken word (local skill)

Big Thai (or English) captions burst onto the screen exactly when the narrator says the word, over a flat colour background with cartoon stickers. Letters pop one by one, stamps slam, highlighters swipe, numbers count up, the camera punches in on every hit and a white flash lands with it. Everything is painted on one 2D canvas as a pure function of time (no GPU, no filter, no blend mode), so the render is steady and fast. No photos, no AI pictures, no emoji.
Good for 20–60 s shorts with one hit per line: "did you know" facts, lists of three, myths, tips, reactions, funny explainers. Not for calm essays or numeric charts. 9:16 only.

**You write only data:** `captions.js` (the spoken script) and `scene.js` (`window.VC_SCENE = {...}`, no functions). Every name is checked by `node "$VC" lint`: a mistake prints the path, the valid names and a "did you mean". `node "$VC" catalog` prints every palette, colour, kind, sticker, effect and camera. A new clip = rewrite `captions.js` and `scene.js`; never `vc-*.js`.

Style grammar after the LemoLab style prompts (MIT) bundled in sarpstar/cinecode.

## 1. Script (`captions.js`)
One chunk = one spoken line: 35–60 Thai characters, a unique `key` (`e1 e2 …`), SPOKEN Thai (numbers as words: "สามดวง"), `[gold word]` for the subtitle keyword (one per line), optional `sfx: "pop@w:คำ"`. One shot = one picture = usually one line, **3–5 s, never under 2.5 s**, 5–10 shots for 25–45 s. Thai ≈ 14.4 characters per second. Hook in the first line, a different natural closing every clip (no stock "comment below").
Put the **hit word** of each line (the word a caption or sticker lands on) into the text so `scene.js` can point at it: `"@e2:สามดวง"` = the moment that word is spoken (from the voice step's word timings).
Facts only when sure; "about" for approximate numbers; list every number and where it comes from in `video.json → story.fact_notes` / `publish.sources`.

## 2. Data (`scene.js`)
```js
window.VC_SCENE = {
  palette: "pop", bg: "rays", cam: "punch", seed: 11,
  lines: { e2: { cap: ["ข้อแรก มันมี", ["หัวใจ 3 ดวง", "หัวใจสามดวง"], "สองดวงสูบเลือดไปเหงือก"] } },
  shots: {
    e1: { items: [
      { art: "octopus", x: 540, y: 1030, s: 2.2, face: "wink", color: "pink", at: 0.1 },
      { cap: "ปลาหมึกสาย", kind: "bounce", y: 440, size: 200, color: "yellow", at: "@e1:ปลาหมึก" },
      { cap: "3 ความลับ!", kind: "tilt", y: 680, size: 120, color: "pink", at: "@e1:สามข้อ" } ] },
    e3: { cam: "whip", items: [
      { art: "drop", x: 540, y: 1000, s: 2.6, face: "shock", anim: "drop", at: "@e3:สีฟ้า-0.3" },
      { cap: "เลือดสีฟ้า", kind: "stamp", y: 460, size: 170, color: "blue", at: "@e3:สีฟ้า" } ] },
  },
};
```
**Scene level:** `palette` · `bg` · `cam` · `seed` · `flash: false` · `caption: { y: 1410, size: 58, show, en, max }` (the plain subtitle line) · `lines.<key>: { cap, en, hi }` (subtitle phrases in spoken order; `["shown", "as spoken"]` for digits; `hi` = gold words).
**Shot level:** `items` · `bg` · `cam` · `subs: false`.

### The 4 variety axes (change at least two per series so clips do not look alike)
| axis | choices |
| --- | --- |
| colour set (`palette`) | `pop` cyan-blue, yellow and pink · `candy` pink-lilac pastel · `night` indigo with neon · `sunny` orange-red sunset. Item colours `yellow pink blue lime red orange purple white` retune with the palette. |
| stickers (`art`) | 38 pieces: `heart star sparkle drop bolt flame question exclaim check cross arrow arrowcurve burst zigzag dots ring anger sweat smile speech crown bulb clock coin rocket cloud sun moon snowflake eye magnifier trophy gift bomb megaphone note brain octopus`; any can wear a `face` (`happy shock smirk cry dizzy angry wink`), enter with `anim` (`pop drop spin slide-l slide-r zoom none`) and move with `idle` (`bob pulse wiggle spin float none`). |
| caption kinds (`kind`) | `burst shake stamp swipe stack bounce tilt counter aside` (table below) |
| camera (`cam`) + `bg` | `punch drift push pull whip rock still` · backgrounds `rays dots stripes waves checker plain` |

### Caption kinds
| kind | look | use for | notes |
| --- | --- | --- | --- |
| `burst` | starburst behind, letters pop one by one, wiggle | hook / key word (default) | size 170–230, `burst: "<colour>"` recolours the star |
| `shake` | crashes in big, then jitters | shock, danger, anger | |
| `stamp` | slams down in a boxed stamp, impact ring | verdict words | `rot` default −6 |
| `swipe` | highlighter bar swipes across, dark text, wavy underline | a phrase to underline | |
| `stack` | lines split by `\|` pop one after another | lists of 2–3 | `at: ["@k:a", "@k:b", "@k:c"]` one time per line, `colors: [...]` |
| `bounce` | letters drop and bounce, then wave | playful titles | |
| `tilt` | tilted ribbon + 3D slab, spins in | labels ("ข้อ 1"), titles | |
| `counter` | number counts up, pulse, burst at the end | any big number | `from`, `to`, `dec`, `prefix`, `suffix`, `dur`; `cap` = the label under it |
| `aside` | small slanted hand-written remark | "by the way" above a big caption | size 60–90 |

### Effects and time specs
`{ fx: "confetti" | "sparkles" | "speed" | "shock", x, y, r, n, at }`: confetti once at the payoff, sparkles around a hero, speed lines on an action word, a shock ring on a hit.
`at` / `until`: seconds from shot start · `"@e1"` (line start) · `"@e1:คำ"` (the moment that word is spoken, copy it exactly) · `"@e1.end"` · `"end-0.8"` · `"40%"` · add `"+0.3"` / `"-0.1"`. Items without `at` appear at the start of the shot; without `until` they stay to the end, then a hard cut.

## 3. Layout (checked by `lint` / `check`)
- Frame 1080x1920. **Caption text inside y 250–1340** (the subtitle owns y 1360–1500; nothing important below y 1520) and, **below y 900, left of x 960**. Stickers stay above y 1340 (lint warns).
- 2–4 items per shot: one hero sticker (s 2–3) at y 950–1100, one big caption above it (y 400–650), one small helper. Never cover the hero with a caption (lint warns above a third).
- **A shot must not start empty:** hero sticker at the start plus a small `aside` / `tilt` at `at: 0.15` with `until` just before the big caption's word; the big caption lands on its spoken word.
- Two captions that both stay to the end of a shot must not overlap (error); give the first an `until`.
- Vary `kind`, `cam` and `bg` between neighbours; `whip` on a new topic, `push` on a reveal, `punch` for jokes; confetti once, at the end. Keep ONE palette per clip.
- Never: emoji, glass cards, name/slug chips, photos or AI pictures, real people or brands, an empty shot.

## 4. Sound
`music { mood: playful | bright | warm | calm | dark | none, level 0.1 }` in `video.json`; `sfx` cues on 3–6 key words in `captions.js` (`"pop@w:คำ"`, `"ding@w:คำ"`, `"boom@w:คำ"`, `"whoosh@0.05"`; `node "$VC" sfx --list`). Quiet beats loud: the voice is the lead. You cannot listen: tell the user which numbers, names and English words to check by ear.

## 5. Worked demo (bundled, real facts)
`template/demo`: "3 ความลับของปลาหมึกสาย", 7 shots, ~30 s. Facts used (only these): an octopus has three hearts (two pump blood to the gills, one to the body); its blue blood carries oxygen with copper (hemocyanin) instead of iron and works well in cold, low-oxygen water; one central brain, but about two thirds of its neurons are in the arms, which is why people joke about "nine brains". It uses all 9 caption kinds, stickers with faces, `whip`/`push`/`drift`/`pull` cameras and 4 backgrounds.
<!-- genhaha:22c63ae22be0 -->
