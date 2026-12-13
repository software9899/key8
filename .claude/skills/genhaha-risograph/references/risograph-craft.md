# Risograph craft — spot-ink print posters written as data (local skill)

Every shot is a **risograph print**: spot inks (yellow, red, pink, teal, blue) printed one plate at a time on uncoated paper, each plate a few pixels off register, halftone dots, paper grain. Thai street / market / neighbourhood scenes with flat chunky people, tuk-tuks, buses, stalls. No photos, no AI pictures. **You write only data**: one `const SCENE = {…}`. No functions, no engine code. Part, ink, pose and time names are checked: a mistake makes `check` show a **red "SCENE data error" card** with the bad path, a "did you mean" guess and the valid names. Fix and run `check` again.
Good for: light everyday stories, markets, neighbourhoods, food, shop jokes, funny what-ifs, poster-like facts. Not for dense data (use mystery-section), gradients, realistic people. Thai or English narration. The kit draws the subtitles from `captions.js` and the voice timing; you never write caption code.

**Frame:** `node "$RI" new <slug> --aspect 9:16|16:9`; `node "$RI" aspect 16:9` switches a project (then re-place the items for the new frame, section 6). Workflow: `new` → write `captions.js` + `SCENE` → `voice` → `check` → `snapshot --at 1.8,5,…` (≥ 1.2 s after a shot starts: the plates print during the first 0.8 s) → `cover` → `render`.

## 1. Script (captions.js)
One chunk per spoken line, grouped by shot id: `{ t, key, sfx?, pause?, say? }`. **Unique `key` per line** (`a1 a2 b1 …`). One shot = one picture, **3–5 s, 40–60 Thai characters** (14.4 chars/s); under 2.5 s the inks are still printing. 5–8 shots for 25–40 s. Numbers as Thai words in `t`; draw digits in a `text` item. Arc: place and time → who → what goes wrong → chase / haggle → resolution → a short warm close.

## 2. SCENE (index.html)
- One `<section id="sc-<shot>" class="clip" data-shot="<shot>" …>` per shot in `index.html` (same order as captions.js; `voice` retimes them) and one `SCENE.shots.<shot>` entry. Keep `const SCENE = { … };` pure data (plain JS loops that produce data are fine here, no randomness). Never edit `engine/*`.

```
SCENE = { palette?: "classic"|"pinkblue"|"yellowteal"|"sunset", paper?: "cream"|"white"|"kraft"|"mint"|"blush", seed?: 7,
  shots: { <shotId>: { items: [ {part, x, y, …} | {k, p, …} ], text?: [ {s, x, y, size?, in?} ], anims?: { <group>: {…} },
                       jitter?: 0-8 (misregistration px, 3-4), jolt?: [{ t, amp }], plateAt?: [t…], paper?, slide? } } }
```
Items are drawn back to front. **Inks (plates):** `y` yellow · `r` red · `p` pink · `t` teal · `b` blue; plates always print light to dark. A two-letter `p: "pb"` prints a shape on two plates (overprint, shown as the mixed colour). Palettes: `classic` (all 5, loudest), `pinkblue` (2 inks: use p and b), `yellowteal` (2 inks: y and t), `sunset` (y r p b, warm + indigo). Pick one palette per clip. Paper: `kraft` and `blush` print softer. Two-ink palettes look the most authentic.

### Time values
Seconds from the shot start (`1.5`) or a line reference: `"@a2"` (line start), `"@a2:ตลาด"` (the moment that word is spoken: copy the word exactly from the line text), `"@a2.end"`, `"end"`, with an optional offset: `"@a3:ผัก-0.3"`, `"end-0.1"`. Valid on every `in`, `fruitIn`, `anims.t`, `plateAt`, `jolt.t`.

## 3. Parts (`{ part: "name", x, y, s?, flip?, rot?, g?, in?, …options }`)
`x, y` = **feet / ground contact** (centre of the base); parts rise upward from y. `s` scale, `flip: true` faces left (default faces right), `g` group name for `anims`, `in` = time it pops in. Own options:
| part | options |
|---|---|
| `person` | `kind`: kid vendor uncle girl man · `pose`: stand walk run wave point shock carry sit ride cheer jump shrug hold · `walk: true` swings arms/legs (use with walk/run, `amp`, `cyc`) · `mood`: smile shock flat · `top bot hair skin cap`: ink letter. About 340 px tall at s 1 (kid 0.78×) |
| `tuktuk` `moto` `bus` `bicycle` | wheels spin by themselves (`still: true` stops, `dps` speed). `moto.rider`: `{kind}` · `bicycle.rider`: `{kind, pose}` or `false` (default a kid rides). Tuk-tuk ≈ 440 px long at s 1, bus 580 |
| `stall` | striped market stall 560 wide, `fruitIn` time, `a b` awning inks, `sign: true` |
| `shophouse` | `c c2` inks, `w h` |
| `skyline` | a row of shophouses for a scrolling backdrop: `y` (ground), `g` (default "bg"), `n gap x0` |
| `tree` `cat` | tree `kind: "palm"` + `sway`; cat `pose: "sit"|"walk"` |
| `sun` | `r` (required, 100–300), `ink` `dot` (default y + p), `rays`, `spin` |
| `cloud` `birds` `bunting` | cloud `ink op`; bunting `n w sag cols` (string of flags, x = left end) |
| `road` | ground band from `y` + dashed line group `dash` (set `dash: false` for plain floor). Always `y` = ground line |
| `hill` | wavy ground to the bottom: `y`, `p`, `dot` |
| `sky` | **fills the empty top**: tinted band + halftone fading towards the horizon: `h` (default 40 % of frame), `ink`, `dot`, `op` |
| `basket` `fruit` `melon` | fruit needs `kind: melon|lemon|leaf` and `r`; melon rolls (`dps`) |
| `bubble` | speech bubble `w h tail p`, x,y = top-left. Put a `text` item on it |
| `confetti` | `n ≤ 60`, `x0 x1 y0 y1`, `cols`, `in` (dots pop in one by one) |
**Raw shapes** (for anything else, ≤ 260 per shot): `{ k: "circle", cx, cy, r, p }`, `ellipse` (cx cy rx ry), `rect` (x y w h rx), `poly` (pts: [[x,y],…]), `path` (d), `line` (x1 y1 x2 y2, s), `dots` (halftone: cx cy r or x y w h, `step ≥ 14`, `ang`, `r0 r1`). Add `s` for an outline of that width, `col: "#rrggbb"` or `"mix:pb"` (pre-mixed overprint), `op` (ink strength), `in`, `g`.
**Text** (`text: [{ s, x, y, size, in, p, rot, anchor, col }]`): a printed word, `y` = baseline, default ink b, Kanit ExtraBold. `size` 60–260. Big word 150–220 for 1 short phrase, ≤ 12 Thai letters at 190. The subtitle already says the sentence: the printed word is a poster headline (one or two words), not the line.

## 4. Motion
`anims: { <group>: { x?: [from, to], y?, rot?, sc?, t: [start, end], cycle?, yoyo?, ease? } }` moves every item with that `g` (x y are offsets in px, relative to where you placed it; vehicles start off-screen: place at x 0 and move x from -420 to 1340). `cycle` repeats a movement every N s (scrolling skyline: `bg: { x: [0, -360], cycle: 0.9, t: [0, "end"] }`, the road `dash` group too); `yoyo` ping-pongs (two people bobbing: `y: [0, -20], cycle: 0.45, yoyo: true, ease: "sine.inOut"`). `jolt: [{ t: "@a7:พอดี", amp: 22 }]` makes the plates jump out of register on the punch word. Eases: none, linear, power1–3 in/out/inOut, sine.inOut, back.out(1.7), elastic.out(1,0.35), bounce.out. Every item `in` pops with an overshoot; **time the important pop to the spoken word**.

## 5. Look rules (what makes it good)
- **Never leave the top empty**: start every shot with a `sky` (h 600–900) or bunting + sun/clouds; the ground (road, hill) goes y 1235–1350; below y 1500 is the subtitle zone, so only floor colour there.
- Subtitles sit in a box at y 1330–1500 (portrait). Keep faces, hands, price words out of it; people stand with their feet at y 1300–1380 and the box covers their legs (fine).
- Text safe area: baseline y 250 + 0.8·size … 1500, nothing right of x 960 below y 900. The checker rejects the rest.
- A shot = one idea, 1 main word, 2–5 characters/props. People ≤ 6. The scene reads in 1 s.
- Vary: shot 1 sun + hill; shot 2 vehicles scrolling; shot 3 stall; shot 4 chase (run + melon + cat); a conversation with two bubbles; a close with confetti + basket. Do not repeat the same layout three times.
- Colour: classic = loud pop; pinkblue or yellowteal = disciplined. Make shots alternate sky ink (y, t, p) in classic.
- Original characters only; no real people, brands, logos. State facts only if you are sure; a made-up story is fiction. No emoji. Everything is a function of time, no randomness.
- Known limits: people are blocky, side view, no fingers, mouth not synced; overprint is a pre-mixed colour (edges keep a pure-ink fringe), not a true multiply.

## 6. 16:9 (1920x1080)
Same data, new coordinates. Ground line y 700–800 (`road`/`hill` y), sky h 350–450, people y ≈ ground + 60, s 0.8–1.1; sun x 1400, headline text baseline y 250–330 centred x 960; text y between 60+0.8·size and 800 (subtitles from y 860, over the ground), x 90–1830. Vehicles scroll x from -400 to 2300. Use the same `skyline`, `road` (they fit the width).

## 7. Examples
**A. Opening (portrait, classic)** — script `dawn`: a1 "ตีห้าครึ่ง ไก่ขันแล้ว ตลาดเช้าเรียกแล้วจ้า".
```js
const SCENE = { palette: "classic", paper: "cream", shots: {
  dawn: { items: [
    { part: "sky", h: 760, ink: "y" }, { part: "sun", x: 540, y: 900, r: 250, g: "sun" }, { part: "cloud", x: 190, y: 560, s: 1.3, g: "cl" }, { part: "birds", x: 620, y: 215, g: "birds" },
    { part: "hill", y: 1250, p: "p" }, { part: "tree", x: 930, y: 1250, s: 1.15 },
    { part: "person", kind: "vendor", pose: "wave", x: 330, y: 1320, s: 1.15, in: "@a1:ตลาด" }, { part: "cat", x: 690, y: 1350, in: 1.4 } ],
    anims: { sun: { y: [320, 0], t: [0.1, 1.7], ease: "power2.out" }, birds: { x: [-40, 200], t: [0.3, "end"] }, cl: { x: [0, 70], t: [0, "end"] } },
    text: [{ s: "ตีห้าครึ่ง", x: 540, y: 470, size: 190, in: "@a1:ตี" }] } } };
```
**B. Chase (scrolling)** — a4 "แต่แตงโมลูกโต กลิ้งหลุดจากแผง" a5 "ไล่กันวุ่นไปทั้งตลาด".
```js
chase: { jitter: 5, items: [
  { part: "sky", h: 700, ink: "y" }, { part: "sun", x: 220, y: 620, r: 130 }, { part: "skyline", g: "bg", y: 1235 }, { part: "road", y: 1235 },
  { part: "melon", x: 0, y: 1340, r: 125, g: "melon" },
  { part: "person", kind: "vendor", pose: "run", walk: true, x: 0, y: 1345, g: "chaser" }, { part: "cat", x: 0, y: 1355, pose: "walk", g: "cat1" } ],
  anims: { melon: { x: [-200, 1380], t: [0.3, "end-0.1"], ease: "power1.in" }, chaser: { x: [-760, 700], t: [0.3, "end-0.1"], ease: "power1.in" }, cat1: { x: [-430, 1050], t: [0.3, "end-0.1"], ease: "power1.in" },
           bg: { x: [0, -360], t: [0, "end"], cycle: 0.7 }, dash: { x: [0, -200], t: [0, "end"], cycle: 0.22 } },
  text: [{ s: "เฮ้ย! แตงโม!!", x: 540, y: 500, size: 150, in: "@a4:แตงโม" }] }
```
**C. Haggle (two-ink, bubbles)** — a6 "ต่อราคาหน่อยนะ ยี่สิบบาทแพงไป ขอสิบห้าได้ไหม". Set `palette: "pinkblue", paper: "kraft"` at the top of SCENE.
```js
deal: { items: [
  { part: "sky", h: 760, ink: "b" }, { part: "cloud", x: 190, y: 300, g: "cl" }, { part: "road", y: 1250, dash: false },
  { part: "bubble", x: 70, y: 470, w: 460, h: 210, tail: 330, p: "y", in: "@a6:ยี่สิบ" }, { part: "bubble", x: 560, y: 640, w: 440, h: 210, tail: 720, p: "p", in: "@a6:ขอสิบห้า" },
  { part: "person", kind: "vendor", pose: "point", x: 300, y: 1350, s: 1.25, g: "f1" }, { part: "person", kind: "kid", pose: "shock", mood: "shock", x: 790, y: 1355, s: 1.45, flip: true, g: "f2" } ],
  anims: { f1: { y: [0, -20], cycle: 0.45, yoyo: true, ease: "sine.inOut", t: [0, "end"] }, f2: { y: [-20, 0], cycle: 0.45, yoyo: true, ease: "sine.inOut", t: [0, "end"] } },
  text: [{ s: "฿20", x: 300, y: 610, size: 110, in: "@a6:ยี่สิบ" }, { s: "฿15?!", x: 780, y: 780, size: 110, in: "@a6:ขอสิบห้า", col: "mix:pb" }] }
```
(The full 6-shot story is the style's demo.)
<!-- genhaha:ae6fb57172bc -->
