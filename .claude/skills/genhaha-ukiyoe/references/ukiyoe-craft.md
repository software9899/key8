# Ukiyoe — craft guide

A new clip = rewrite `captions.js` (the script) and the `SCENE` object in `index.html` (+ one `<section data-shot="...">` per shot). Never edit `engine/*.js`. `ukiyoe layers` lists every layer type; wrong names make `ukiyoe check` / `snapshot` show a red error card that names the path and a "did you mean".
Look: Japanese woodblock print — every shape is a colour plate plus an ink line (colour 2-7 px off the line), stepped bokashi skies and seas, washi paper with fibres and a printed margin; layers are "pressed in" behind two indigo door leaves that open at every shot change. Good for calm travel tales, legends, folk stories, Thai scenery (temple, chedi, stilt house, long-tail boat, floating market, krathong, sky lanterns, a monk giving directions). Not for fast jokes, several people talking, dense data, close-up acting.

## 1. Script (captions.js)
One line = one subtitle = one voice line, <= ~22 visible Thai characters (two rows). 4-7 shots of 3-5 s. Speak slowly: `ukiyoe voice --rate 11`. Arc: leaving -> obstacle (weather, water) -> help (temple, monk) -> night -> arrival. Every line has a unique `key`. Real facts only; temples, monks and festivals are drawn plainly and respectfully (generic, no real temple, no logo, no jokes about the monk). No emoji.

## 2. SCENE (index.html)
`const SCENE = { seed?: 7, paper?: "#efe2c0", shots: { <shotId>: { sky: [hex, ...], sun?, push?, title?, seal?, titleAt?, layers: [{ t, ... }] } } };`
Time values (`at`, `out`, `titleAt`): seconds from the shot start, `"start"`, `"end-0.5"`, `"@a1"`, `"@a1.end"`, `"@a1:word"` (the moment that word is spoken), optional `+0.3` / `-0.2`. Every layer also takes `vx` (px/s drift), `at`, `out`, `bobY`/`bobT`, `swayX`.
```
sky: [hex top -> bottom, 2-6 stops]   sun: { x, y, r, c? } | { moon: true, phase?: "full"|"crescent", x, y, r }   push: 1.05 (slow zoom 1-1.2)
title: { x, y, lines: ["สู่","ภูเขา","ไกล"], size?, lh? }  seal: ["เดิน","ทาง"]  titleAt: "@a1:ภูเขา"      // vertical cartouche, one word per row, must end above y 1320
```

## 3. Layers (`t`)
| t | options |
|---|---|
| `mountain` | `x y w h` (y = base), `stops: [top, bottom]` or `fill`, `snow: false` |
| `clouds` | `y n gap c x` · `hills`: `y c amp` · `mist`: `y stops op` (default a blue-grey veil, op 0.6; on cream skies pass cream stops) |
| `sea` | `y rows crests gapx gapy cs stops`, `pat: "seigaiha"\|"lines"\|"ripple"`, `vs: [0,1,2]` wave kinds to alternate, `flip: false` |
| `crest` | one wave `x y s c flip`; `v: 0` great claw wave · `1` tall curl with foam fingers · `2` low swell with a foam row |
| `boat` `longtail` `fisher` `vendorboat` | `x y s`, `face: -1` mirrors. sailing junk · **Thai long-tail boat** · angler with a bobbing float · floating-market fruit boat. They bob on their own |
| `traveller` | `x y s`, `pose: walk\|stand\|sit\|wave\|point`, `look: calm\|smile\|worry\|shock`, `hat: false`, `walk: [x0, x1]` crosses the screen, `face: -1`, `robe` |
| `monk` | saffron robe, alms bowl: `pose: stand\|walk\|point`, `look` |
| `temple` `chedi` `stilthouse` `palm` `pine` `cherry` `bridge` | `x y s` (`bridge`: `x y w h`; `cherry`/`pine`: `c` colour) |
| `lanterns` | string of red lanterns between posts: `x y w n sag c`, `swayX` |
| `krathong` | `n y s` or `pts: [[x,y,s],…]` float left slowly; use `at: "@e1:กระทง"` |
| `khomloy` | `n s` sky lanterns rising (no loop); use `at` |
| `stars` `rain` `snow` `petals` | `stars`: `n y0 y1` · `rain`: `n slope op c` · `snow`: `n c` (white flakes with an indigo ring: visible on cream and dark skies) · `petals`: `n c` |
Names are exact; an unknown one lists all valid ones. A figure is about 230·s px tall.

## 4. The subtitle band (the one rule that matters)
Subtitles are burned in at **y ≈ 1330–1480** (a cream card, two rows). **Never put a head or a key prop in y 1320–1500.** Characters (`traveller`, `monk`, and the people in `fisher` / `vendorboat`) are checked; a head in the band makes `ukiyoe check` fail. Easiest: for `traveller` / `monk` write **`y: "below"`** (hat top at y 1510, feet around 1750–1830, so use `s` 0.9–1.35) or **`y: "above"`** (feet at y 1300, whole figure above the card). Boats with people: keep the boat at y ≤ ~1250 (s ≈ 0.5–1.0) or y ≥ ~1750. Backgrounds (hills, sea, trees, cherry crowns) may run behind the card. Title cartouches must end above y 1320 (checked). Text only in y 250–1520, nothing right of x 960 below y 900.

## 5. Shot recipes
| shot | layers |
|---|---|
| Leaving at dawn | 4-colour sky + `sun` + `mountain` + `mist` + 2× `hills` + `traveller walk`, `y:"below"` + `pine` + title on the key word |
| Crossing water in rain | grey sky + `clouds` + `mountain snow:false` + `hills` + `sea pat:"lines" vs:[1,2,0]` + `fisher` (far) + `longtail` + `traveller sit s:0.5` on it + `rain` |
| Great wave | `sea pat:"seigaiha" crests:0` + `crest v:0 s:330` + small `boat` + low `crest v:2/v:1` in the foreground |
| Temple | `mountain` + `hills` + `chedi` + `temple` + `palm` + `monk pose:"point"` + `traveller` |
| Festival night | navy sky + `sun moon` + `stars` + `mountain` + `lanterns` + `stilthouse` + `sea pat:"ripple" crests:0` + `krathong at:"@e1:word"` + `khomloy at:"@e2:word"` |
| Arrival | red-orange sky + big `sun` + large `mountain` + `traveller s:1.35 pose:"wave" look:"smile" hat:false` + `cherry` + `petals` + closing title |
One idea per shot. Change the sky colours and the main mass every shot; move something (drift `vx`, `walk`, a layer with `at`) so it is alive from the first frame.

## 6. Rules
- Everything is a pure function of time: no random, no timers. `seed` changes the look deterministically.
- Limits: ≤ 26 layers per shot; `petals` ≤ 40, `rain` ≤ 110, `snow` ≤ 80, `stars` ≤ 120, `krathong` ≤ 12, `khomloy` ≤ 24; title lines ≤ 9 characters, ≤ 5 rows.
- Colours are `#rgb` / `#rrggbb`. Keep the palette woodblock: indigo `#1f3a68 #16335c #3f5f8f`, vermilion `#d0452c`, ochre `#dba648`, greens `#86a57a #3f5f4c`, cream `#f7efd9`, peach `#f0c39b`, saffron `#e0842a`.
- Fix errors from the red card first (it lists four); re-run `set_scenes` and `preview_frame`.
- The first shot's doors open in 0.4 s: it is fine that frame 0 is a closed door.

## 7. Examples (the full 6-shot story is `demo.json`)
Script: `river`: b1 "ฝนโปรยลงมา เรือหางยาวพาข้ามน้ำ" · `night`: e1 "ค่ำนั้น กระทงลอยเต็มสายน้ำ" / e2 "โคมลอยเต็มท้องฟ้า".
```js
const SCENE = { seed: 7, shots: {
  river: { push: 1.06, sky: ["#4b5d78", "#8a98ad", "#c9c8bb"],
    layers: [
      { t: "clouds", y: 420, n: 3, gap: 100, c: "#aab4c4", vx: -22 },
      { t: "mountain", x: 760, y: 1010, w: 1000, h: 560, stops: ["#6f86a6", "#a9b8c8"], snow: false },
      { t: "hills", y: 1090, c: "#7e9a86", amp: 40, vx: -6 },
      { t: "sea", y: 1060, rows: 9, pat: "lines", crests: 3, vs: [1, 2, 0], gapx: 380, gapy: 190, cs: 150, stops: ["#5a7798", "#2c4a74", "#1f3a68"] },
      { t: "fisher", x: 230, y: 1190, s: 0.55, vx: 6, look: "calm" },
      { t: "longtail", x: 600, y: 1250, s: 0.95 },
      { t: "traveller", x: 640, y: 1244, s: 0.5, pose: "sit", look: "worry" },
      { t: "rain", n: 70, slope: 0.3 },
    ] },
  night: { push: 1.05, sky: ["#0d1b3a", "#16335c", "#3f5f8f"], sun: { moon: true, x: 770, y: 520, r: 120 },
    layers: [
      { t: "stars", n: 46, y0: 90, y1: 900 },
      { t: "mountain", x: 300, y: 1200, w: 1100, h: 620, stops: ["#0f2447", "#1f3a68"] },
      { t: "mist", y: 1150, stops: ["#3f5f8f", "#3f5f8f", "#3f5f8f"], vx: 8 },
      { t: "lanterns", x: 540, y: 820, w: 940, n: 6, sag: 70, swayX: 6 },
      { t: "stilthouse", x: 200, y: 1330, s: 0.8 },
      { t: "sea", y: 1330, rows: 6, pat: "ripple", crests: 0, stops: ["#2c4a74", "#16335c", "#0f2447"] },
      { t: "krathong", n: 5, y: 1545, s: 0.8, at: "@e1:กระทง" },
      { t: "khomloy", n: 10, s: 1.0, at: "@e2:โคม" },
      { t: "hills", y: 1700, c: "#1c3b34", amp: 50 },
      { t: "traveller", x: 860, y: "below", s: 1.1, pose: "stand", look: "smile" },
    ] },
} };
```
Single-shot opener with a title:
```js
dawn: { sky: ["#1f3a68", "#6c7fa0", "#f0c39b", "#f7e6c0"], sun: { x: 800, y: 760, r: 150 }, titleAt: "@a1:นักเดินทาง",
  title: { x: 900, y: 250, lines: ["ข้าม", "สาย", "น้ำ"] }, seal: ["เดิน", "ทาง"],
  layers: [{ t: "mountain", x: 540, y: 1240, w: 1250, h: 820, stops: ["#1f3a68", "#3f5f8f"] }, { t: "mist", y: 1180, vx: 10 },
    { t: "hills", y: 1480, c: "#3f5f4c", amp: 80, vx: 14 }, { t: "traveller", x: 400, y: "below", s: 0.95, walk: [-120, 260] }, { t: "snow", n: 46 }] }
```

## Known limits
People are ink figures: no fingers, mouths do not follow the syllables. Temples, chedi and houses are generic, not real buildings. The brush font is Sriracha (Thai handwriting, SIL OFL), not Chinese brush. 9:16 only.
<!-- genhaha:ced9e30192bd -->
