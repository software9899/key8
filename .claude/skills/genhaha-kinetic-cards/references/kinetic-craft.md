# Kinetic Cards craft — the SCENES data, the 5 scene types, both shapes, lessons

You write only two things: the script (`captions.js`) and the `SCENES` array inside `index.html` (+ one empty `<section data-shot>` per scene). Never edit `engine/*`. The engine draws giant Kanit ExtraBold words on colour cards (black / cream / orange) and lands **every word at the moment it is spoken**, so the clip reads with the sound off.

Look in one line: full-bleed colour card, a few giant words, one accent colour (orange), faint moving dots, a hard push-in, wipe cuts; a small spoken line at the bottom (sound-off subtitles), a thin progress rail and a `02 / 06` counter. No images, no emoji, no glass, no shadows.

## 1. Project files
| file | what | edit? |
| --- | --- | --- |
| `captions.js` | the script: shots → lines (`id`, `chunks[{ t, key, say?, pause?, sfx? }]`) | yes |
| `index.html` | `<section data-shot>` per scene + the `SCENES` array | SCENES + sections |
| `video.json` | title, **aspect / width / height**, voice, music, sfx, thumbnail, cover, `publish.ai_disclosure` | yes |
| `timing.js` | written by `voice` (line times, per-character times of every word) | no |
| `engine/` | `kc-kit.js` (layout + 5 scene types), `kc.css`, `motion.js` (`at`, `atW`), `validate.js` | no |
| `vendor/` `assets/fonts` | GSAP + Kanit, local (works offline) | no |

## 2. Two shapes, one script
`kinetic new <slug> --aspect 9:16|16:9` (default 9:16). The aspect lives in `video.json` (`aspect`, `width`, `height`) and in `index.html` (`#root data-width/height`, `:root --w/--h`); `snapshot`, `check`, `safe`, `cover`, `render` and `doctor` all read it. Switch an existing project with `kinetic aspect 16:9` (then `snapshot` and look). The same `SCENES` + `captions.js` render in both.

| | 9:16 · 1080×1920 (TikTok / Reels / Shorts) | 16:9 · 1920×1080 (YouTube / TV) |
| --- | --- | --- |
| type | centred, rows fitted to 940 px (810 px below y 830) | **left-aligned** at x 140, rows fitted to 1560 px, bigger (up to 520 px) |
| content block | y 325–1335 | y 125–775 |
| list | one column, steps/bubbles stacked | 1–2 items one column, **3+ items two columns** |
| number | label, number, meter centred | label top-left, number left, meter under it (1000 px) |
| summary | cards centred, title above | **title as a giant word on the left, cards stacked on the right** |
| spoken line | y ≈ 1385, centred, ≤ 2 rows | y ≈ 850, left-aligned |
| progress rail / counter | rail y 1362, counter top-left y 262 | rail y 990, counter top-right y 82 |
| safe area (`check` measures it) | text y 250–1520, nothing right of x 960 below y 900 | text x 90–1830, y 60–1000 |

The lower half of a vertical frame is no longer empty: the content block is centred at y 830 and the spoken line + progress rail fill the bottom; the hook is split into short lines (below).

## 3. Script rules (captions.js)
- One chunk = one spoken line = one voice line. Write the SPOKEN text (numbers as words: "หนึ่งเปอร์เซ็นต์"; the digits are drawn by a `number` scene). `say` = different pronunciation than the shown text, `pause` = seconds of silence before the line, `sfx` = cue(s) by name (`kinetic sfx --list`): `"slam"`, `"pop@w:อย่า"` (at a word), `"heartbeat@0.2"` (0.2 s after the line starts).
- **Hook = 3–4 short lines** (≤ ~13 Thai characters each, a slam every ~1.2 s), never two long lines on one card (the R&D clip had a 6.9 s hook with two lines: it felt dead). `check` warns when the first scene lasts > 5 s with < 3 lines.
- One scene per idea, **2.5–8 s** (3–6 s is right). A scene with several lines swaps them inside the same card. A very short sentence goes into the neighbour scene as an extra line.
- Every word drawn must be a substring of the spoken line it is tied to (`key`). Show something else than what is said with `shown|spoken`: `40%|สี่สิบเปอร์เซ็นต์`. `check` names the line and the part that matches.
- Narration 14.4 Thai characters per second (`voice` applies ffmpeg tempo 0.75–1.5 and prints the rate). 20 s ≈ 290 characters, 45 s ≈ 650, 60 s ≈ 860.
- A different, natural ending every clip: a small observation, a question, a callback — not a formula. Fiction is labelled (`publish.ai_disclosure`).

## 4. SCENES — the five types
```js
const SCENES = [ scene, … ];   // scene i  <->  shot i of captions.js, same order as the <section>s
// every scene:  shot: "id", type, bg?: "K|C|O", deco?: "dots|stripes|none", wipe?: "down|up|left|right|cut", push?: false,
//               fx?: [{ key, tok, do: "flash|shake|black", off?: 0, dur?: 0.5 }],  blackout?: { key, after?: 0.5 }
```
Backgrounds rotate K K C C O O (black black cream cream orange orange); `bg` forces one. Row / item text: words split on spaces, `*accent*` or `*two words*` in orange, `shown|spoken`.

| type | what it is for | data |
| --- | --- | --- |
| `opener` | the hook: giant words slam in one by one | `lines:[{ key, rows:["ตีสาม"], split?:true, bg? }]` — `split` = row 1 from the left, row 2 from the right |
| `punch` | verdict, twist, key phrase: `*accent*` rows huge, other rows small; accent flashes + shakes | `lines:[{ key, rows:["ต้อง","*ตบให้แรง*"], hit?:false }]` (`hit:false` = quiet) |
| `number` | ONE number counting up/down when `tok` is spoken, optional meter | `key, tok, from?, to, suffix?, label?, labelTok?, meter?:"battery"\|"bar", dur?, low?` |
| `list` | steps or messages that appear as spoken and stay | `style:"steps"\|"bubble", lines:[{ key, items:["เปิดคลิป"] }]`, item = `"text"` or `{ t, cap }` (`cap` = small line above) |
| `summary` | N rows, the one being spoken lights up, finished rows stay outlined | `title?, items:[{ t, key, tok? }]` |

Recipe: `opener` (3–4 lines) → `punch` → `number` → `list` → `punch` → `summary` → `punch` closing. Do not use the same type three times in a row. A `summary` row text may differ from the spoken words (`tok` is what triggers it).

Effects: `fx:[{ key:"e1", tok:"ดับ", do:"black", dur:0.55 }]` = a black frame when "ดับ" is spoken; `blackout:{ key:"f2", after:0.5 }` = hard cut to black that stays (closing). Use at most 2 per clip.

## 5. Sound
Synthesized (no samples): `slam`, `thud`, `boom`, `pop`, `tick`, `ding`, `riser`, `heartbeat`, `horror_hit`, `whoosh` … (`kinetic sfx --list`). `video.json → sfx.scene_cut` ("whoosh") on every cut, `music { mood: dark|calm|warm|bright|playful|none, level 0.12 }`. A `slam` on every giant word is too much: sound the 2–4 strongest.

## 6. Cover
`kinetic cover --at 4.0 [--title "ข้อความจาก|*เบอร์ตัวเอง*"]`. The final's first 0.1 s is this frame. **Pick a second when the words have fully landed** (look at the `snapshot` sheet): the first line of a hook is still fading at ~1 s. `--title` makes a clean black card with a giant title (`*word*` = orange), `|` = new line.

## 7. Lessons
- Words that slide in from the side (`split`, `left`, `right`) are only safe where the whole row fits; the kit fits every row to the safe width using the Kanit ExtraBold width table. Another font = wrong fitting.
- Landing is read from per-character edge-tts boundaries. If a line falls back to an estimate (`voice` prints "word timings on N/M lines") the words land by position in the line: re-run `voice` or reword.
- The number counts with a property setter (not `onUpdate`), so seeking works; do not add `Math.random` / `Date`.
- A flash on every accent is loud; `hit:false` for quiet, creepy or sad scenes.
- Names in SCENES are checked: a wrong type, background, wipe, key or word gives a named error with "Did you mean" and the valid list. `check` prints all of them.
- QA tools that judge "picture matches speech" often flag type-only clips as a mismatch: look at the frames yourself.
<!-- genhaha:59e457919da0 -->
