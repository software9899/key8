# Script and hook

## captions.js

```js
const SHOTS = [
  { id: "hook", start: 0, end: 1, chunks: [
    { t: "ค่าไฟเดือนนี้พุ่ง? ลอง [5 ข้อ] นี้ดู", key: "a1", say: "ค่าไฟเดือนนี้พุ่ง ลองห้าข้อนี้ดู" },
    { t: "ทำได้เลย ไม่ต้องซื้ออะไรเพิ่ม", key: "a2" },
  ]},
  { id: "t1", start: 0, end: 1, chunks: [ … ] },
];
```

- **shot** (`id`) = one `<section id="sc-<id>" data-shot="<id>">` in index.html. `free voice` starts each section 0.3 s before its first line. 6–12 shots per clip.
- **chunk** = one subtitle line = one voice line. Fields:
  - `t` subtitle text. `[brackets]` = accent colour words (keep one short phrase per line). No `<br>`, no emoji.
  - `key` unique id (`a1`, `a2`, `b1` …) used by `at("a1")` / `atW("a1", "word")` in index.html.
  - `say` (optional) what the voice reads when it differs from `t`: numbers, units, English names read in Thai, an abbreviation spelled out.
  - `sfx` (optional) sound cue(s) (sparing) — `"soft_pop@w:<word>"` (when that word is spoken), `"soft_ding@0.4"` (seconds after the line starts), an array for several. Pan / gain: `"soft_thud@w:ราคา|L*1.5"`. The word must be a substring of `t` (brackets removed). Sounds: `free sfx --list`.
  - `pause` (optional) seconds of silence before the line, room for a wordless action.
- Lines inside a shot are separated by `gap_phrase` (0.03 s), shots by `gap_shot` (0.22 s) — `video.json`.

## Length (Thai at 14.4 chars/s; count characters without spaces)

| Target | Thai chars | Lines | Shots | Visual moments |
| --- | --- | --- | --- | --- |
| 45–60 s | ≈ 550–750 | 13–17 | 6–8 | 14–20 |
| 75–100 s | ≈ 950–1,300 | 20–24 | 10–12 | 24–32 |
| max 2:00 | ≈ 1,600 | — | — | — |

English with edge voices runs ≈ 15 chars/s (letters incl. spaces) at natural speed. `free voice` prints the real duration — adjust and re-run.

## Writing

- Spoken, casual, short lines (≈ 25–60 Thai chars). One idea per line. Numbers in words in `say` if the voice reads them oddly.
- Every claim checkable: list sources (title + URL) in `video.json → sources`. Hedge what you cannot verify ("อาจ", "ราว").
- No greeting, no "วันนี้เราจะมาพูดถึง…", no definition or history first.
- Close with a natural, specific question or thought — different every clip.

## Hook (the first 1.5 s decide retention)

- **Frame 0 is already designed and starts moving**: the title animates in by 0.2 s (`slam` / `tl.fromTo`), never a blank paper for the first second. Hide or replace it when line 2 starts if it competes with the next picture.
- **Line 1 ≤ ~2.5 s** (≈ 35–40 Thai chars) with ONE concrete surprise: a number, a contradiction ("แสงขาว แต่ฟ้าสีฟ้า"), a "you" scenario ("ถ้าคุณกระโดดลงดาวพฤหัส…"), or a real-world proof.
- **Line 2** asks the clip's question in plain words. **Line 3** (optional) opens a loop with a stake that the clip pays off later — never clickbait it does not pay off.
- Show the most spectacular picture (or a teaser of the payoff) inside the hook; cut at least once inside 3 s; at most one soft SFX in the first 3 s.
- **Re-hook at 40–60 %**: a twist line ("แต่…", "ปัญหาคือ…") with a new visual world.

Checklist before `free voice`:
- [ ] Line 1 ≤ ~40 chars and holds a number, contradiction, "you" scenario or real-world proof
- [ ] No greeting / definition / history before the surprise
- [ ] Line 2 is the question; any loop is paid off later
- [ ] A cut or a clear change in the first 3 s; title in by 0.2 s; something moving at frame 0
- [ ] Twist line with a new visual world at ≈ 40–60 %
- [ ] Hook claims are sourced

## SFX vocabulary (one cue per visual event, fewer is better)

Soft sounds (default for brand / editorial looks): `soft_pop` an item appears · `soft_tick` list step, counter tick · `soft_ding` a result lands ·
`soft_thud` a heavy word or title lands · `soft_swish` automatic on every section cut (`video.json → sfx.scene_cut`, `null` = off).
Retro `bit_*` sounds also exist (`bit_coin`, `bit_zap`, `bit_blip`, `bit_boom`, `bit_chime` …) for game-like looks only; list them all with `free sfx --list`.
<!-- genhaha:a1cec595132f -->
