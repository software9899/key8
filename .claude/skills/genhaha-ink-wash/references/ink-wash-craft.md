# Ink wash craft: calm ink paintings on paper (local skill)

One slow painting per idea. Five ink tones on a paper texture made in code, wet edges that bleed, dry-brush strokes with the paper showing through, mist as bands of empty paper, lots of blank space and ONE vermilion accent (the red seal; in the `vermilion` palette also one red dot per shot). Titles, big words and numbers are brush lettering; subtitles are small inscriptions on a thin mist band. Shots join with an ink bloom, a brush wipe or a fade through mist. The camera moves slowly with three parallax planes.
Good for: calm 25–40 s explainers about nature, plants and animals, landscapes, travel, Asian history and culture, a reflective idea. Not for: breaking news, many numbers or charts, tech and products, fast pacing, characters that must act with emotion. Visual grammar after the LemoLab style prompts (MIT) bundled in sarpstar/cinecode; all code and drawings here are original.

You write only DATA: `captions.js` (the script) and `scene.js` (one `window.IW_SCENE = {…}`). No functions, no engine code. `lint` checks every name: a mistake prints the path, a "did you mean" and the valid names, and the page shows a red card until the list is empty.

## 1. Script (`captions.js`)
One chunk = one spoken line with a unique `key` (use the shot id: `s1 s2 …`). One shot = one painting = **3–5 s (never under 2.5 s)**, about 32–50 Thai characters at a calm 10.5 characters per second, usually ONE line per shot; 6–9 shots for 25–40 s. Numbers as Thai words in the spoken text; digits on screen go in `scene.js` `lines.<key>.cap` as `["shown", "as spoken"]`. At most one `[keyword]` per line (bold in the subtitle). Hook in the first line, a natural different ending each clip. Few words, long pauses.

| beat | shot type |
|---|---|
| opening, mood | `landscape` |
| one key word | `word` (≤ 8 characters, ink circle) |
| one thing, one number | `detail` (a big piece + brush number) |
| travel, a path | `journey` (camera scrolls, a walker follows) |
| this vs that | `compare` |
| 2–5 parts | `steps` |
| history, growth | `timeline` (shot of 5 s or more) |
| end | `finale` |

## 2. Data (`scene.js`)
See `template/demo/scene.js` (the bamboo demo) for a complete example with all 8 shot types.
```js
window.IW_SCENE = {
  palette: "vermilion", seal: "bamboo", transition: "bloom", reveal: "paint", seed: 3,
  lines: { s3: { cap: [["บางชนิดโตได้วันละ 91 เซนติเมตร", "บางชนิดโตได้วันละเก้าสิบเอ็ดเซนติเมตร"]], hi: ["91 เซนติเมตร"] } },
  shots: {
    s1: { type: "landscape", scape: "bamboo", title: "ไผ่", sub: "หุบเขาในหมอกยามเช้า", camera: "push", parts: [{ p: "sun", x: 0.74, y: 0.3, s: 0.8, red: true }] },
    s2: { type: "word", word: "หญ้า", mark: "enso", sub: "ไผ่ไม่ใช่ต้นไม้ แต่เป็นพืชวงศ์หญ้า", transition: "wipe" },
    s3: { type: "detail", subject: "shoot", value: "91", unit: "ซม. / วัน", label: "…", source: "…", camera: "push" },
  },
};
```
**Scene level:** `palette` (`sumi` classic black ink · `vermilion` black ink + one red dot allowed + bigger seal · `indigo` blue ink on cool paper · `tea` sepia ink on tea-stained paper) · `seal` (`bird mountain bamboo moon wave`, an abstract mark) · `transition`, `reveal` (defaults) · `seed` · `caption { size 36–64, max, show:false }` · `lines.<key> { cap, hi }`.
**Every shot:** `type` · `title` ≤ 22 · `sub` ≤ 60 · `scape` (`peaks river bamboo lake village cliff paper`) · `parts` · `camera` (`still push pull pan scroll drift`) · `transition` (`bloom wipe mist cut`) · `reveal` (`paint bloom none`) · `focus [x,y]` · `align` · `seal:false` · `subs:false` · `red` · `dur`.
`parts`: names or `{ p, x, y, s, z, flip, red, fly, walk, move:[dx,dy], n, k, wide }`; `x`/`y` fractions of the shot's world (`y` = base line), `z` 0 far · 1 middle · 2 near, `n` clump size, `move` drifts during the shot, `{ p: "mist", y }` a mist band; at most 14, fewer is better.

| type | fields |
|---|---|
| `landscape` | `title`, `sub`, `scape`, `parts` |
| `detail` | `subject`, `subjectS`, `value` ≤ 10, `unit` ≤ 16, `label`, `source` (**required with a value**) |
| `journey` | `walker` (`figure raft boat crane geese bird fish none`), `walkerS` |
| `word` | `word` ≤ 8, `mark` (`enso stroke splash none`) |
| `compare` | `left`, `right` `{ part, label, value, unit, s }`, `source` (required with values) |
| `steps` | `steps` 2–5 `{ part, label, s }` |
| `timeline` | `stages` 2–5 `{ part, label, time, s }` |
| `finale` | `title`, `sub`, `subject` |

### Pieces (40; `ink-wash catalog`)
**land** peak range rock cliff water ripple waterfall path · **plants** bamboo shoot pine plum willow lotus grass reeds blossom seeds · **creatures** crane bird geese fish · **sky** moon sun cloud rain mist · **people** figure sitter boat raft · **buildings** pavilion pagoda bridge hut village · **marks** enso stroke splash seal.

## 3. Layout (text inside y 250–1520, nothing right of x 960 below y 900)
Title y ~330–480 on the left (x 90) · big number y ~600 · picture y 600–1310 · "ที่มา" source line y ~1300 · subtitle centred y ~1428, ≤ 820 wide, ≤ 2 lines, no box (a thin mist band under it and a small red square leads the line) · below y 1520 only ground, water or rock. **All text is painted on a canvas, so no script measures it: `snapshot` and read the contact sheet.**

## 4. Facts and numbers
Every number needs `source`: the real source name, `"ความรู้ทั่วไป"` for common knowledge, or `"ตัวอย่างสมมติ"` for made-up numbers (drawn as "ที่มา: …"). Show your own arithmetic as arithmetic ("คำนวณ 91 ซม. × 7 วัน (อัตราสูงสุด)") and say "บางชนิด / อาจ / ประมาณ" for records and maxima. Never invent a source.
Facts in the bundled bamboo demo, as checked on 12 Nov 2026 (open the pages yourself if you reuse them): bamboo is in the grass family Poaceae and flowering time ranges from annual to after 120 years of vegetative growth, flowering is often synchronous over a large area and in many monocarpic bamboos followed by mass death and seed setting (Biswas et al., Frontiers in Plant Science 7, 2016, "Bamboo Flowering from the Perspective of Comparative Genomics and Transcriptomics"); "up to 91 cm (35 in) per day" for certain bamboo species comes from a world-record listing of the fastest-growing plant; "6.4 m in a week" is our own multiplication (91 × 7) that holds only at the record rate every day; the timeline labels "หน่อแทงขึ้นจากดิน / แตกกอ ยังไม่ออกดอก" are general knowledge and were not checked against a source.

## 5. Known weaknesses (say them to the user when they matter)
- `figure` (walker) is stiff: a box body, two-line legs; `sitter` is a pyramid. Keep them small and far, or use `raft`, `boat`, `crane`, `geese`.
- `shoot` at a large size looks more like a pine or a striped triangle than a bamboo shoot; in the demo its tip can touch the label above it.
- Bamboo leaves can look too straight; the `bamboo` landscape with a wide world gets crowded (against "empty paper"): use fewer `parts` or another scape.
- `blossom` is hard to read as a flower: say it in the label. `steps` pieces are small (≈ 200 px): 2–3 steps, short labels.
- `wipe` / `mist` into `steps` or `word` can leave almost empty paper for 0.3–0.5 s; `mist` pales the whole frame briefly.
- `timeline` moves fast on a short shot (3 stages in 3.3 s ≈ 1.1 s each, under the 2.5 s rule): give it 5 s or more.
- Looked at as stills once only: `cliff waterfall pagoda willow lotus bridge boat fish raft rain cloud`.
- The lettering is a brush font with dry ink over it (not traced in stroke order); mountains are a bit bottle-shaped. Nobody has listened to this skill's own edge-tts voice or watched its motion at speed unless the user says so: say that you could not check.
<!-- genhaha:a2da8ea518bc -->
