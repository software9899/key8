# Script and hook

## captions.js

```js
const SHOTS = [
  { id: "hook", start: 0, end: 1, chunks: [
    { t: "แสงอาทิตย์เป็น[สีขาว] แต่ท้องฟ้ากลับเป็นสีฟ้า", key: "a1", sfx: "bit_zap@w:สีขาว" },
    { t: "แล้ว[สีฟ้า]มาจากไหน?", key: "a2", sfx: "bit_select@w:สีฟ้า" },
  ]},
  { id: "white", start: 0, end: 1, chunks: [ … ] },
];
```

- **shot** (`id`) = one `<section id="sc-<id>" data-shot="<id>">` in index.html. `pw voice` starts each section 0.3 s before its first line. 6–12 shots per clip.
- **chunk** = one subtitle line = one voice line. Fields:
  - `t` subtitle text. `[brackets]` = accent colour words (keep one short phrase per line). No `<br>`, no emoji.
  - `key` unique id (`a1`, `a2`, `b1` …) used by `B("a1")` / `B("a1", "word")` in index.html.
  - `say` (optional) what the voice reads when it differs from `t`: numbers, units, English names read in Thai, an abbreviation spelled out.
  - `sfx` (optional) chip sound(s) — `"bit_coin@w:<word>"` (when that word is spoken), `"bit_zap@0.4"` (seconds after the line starts), an array for several. Pan / gain: `"bit_boom@w:ฟ้า|L*1.5"`. The word must be a substring of `t` (brackets removed). Sounds: `pw sfx --list`.
  - `pause` (optional) seconds of silence before the line, room for a wordless action.
- Lines inside a shot are separated by `gap_phrase` (0.03 s), shots by `gap_shot` (0.22 s) — `video.json`.

## Length (Thai at 14.4 chars/s; count characters without spaces)

| Target | Thai chars | Lines | Shots | Beats (canvas compositions) |
| --- | --- | --- | --- | --- |
| 45–60 s | ≈ 550–750 | 13–17 | 6–8 | 14–20 |
| 75–100 s | ≈ 950–1,300 | 20–24 | 10–12 | 24–32 |
| max 2:00 | ≈ 1,600 | — | — | — |

English with edge voices runs ≈ 15 chars/s (letters incl. spaces) at natural speed. `pw voice` prints the real duration — adjust and re-run.

## Writing

- Spoken, casual, short lines (≈ 25–60 Thai chars). One idea per line. Numbers in words in `say` if the voice reads them oddly.
- Every claim checkable: list sources (title + URL) in `video.json → sources`. Hedge what you cannot verify ("อาจ", "ราว").
- No greeting, no "วันนี้เราจะมาพูดถึง…", no definition or history first.
- Close with a natural, specific question or thought — different every clip.

## Hook (the first 1.5 s decide retention)

- **Frame 0 already moves**: the scene is drawn, something animates (stars, a beam travelling, the subject moving). The hook title slams in at 0.15 s (`slam("#h-t", 0.15)`) and hides when line 2 starts.
- **Line 1 ≤ ~2.5 s** (≈ 35–40 Thai chars) with ONE concrete surprise: a number, a contradiction ("แสงขาว แต่ฟ้าสีฟ้า"), a "you" scenario ("ถ้าคุณกระโดดลงดาวพฤหัส…"), or a real-world proof.
- **Line 2** asks the clip's question in plain words. **Line 3** (optional) opens a loop with a stake that the clip pays off later — never clickbait it does not pay off.
- Show the most spectacular picture (or a teaser of the payoff) inside the hook; cut at least once inside 3 s; one chip SFX on the first keyword.
- **Re-hook at 40–60 %**: a twist line ("แต่…", "ปัญหาคือ…") with a new visual world.

Checklist before `pw voice`:
- [ ] Line 1 ≤ ~40 chars and holds a number, contradiction, "you" scenario or real-world proof
- [ ] No greeting / definition / history before the surprise
- [ ] Line 2 is the question; any loop is paid off later
- [ ] A cut + one chip SFX in the first 3 s; title at 0.15 s; subject moving at frame 0
- [ ] Twist line with a new visual world at ≈ 40–60 %
- [ ] Hook claims are sourced

## SFX vocabulary (one cue per visual event)

| Sound | Use |
| --- | --- |
| bit_zap | light ray, spark, laser |
| bit_select | a question, a tag appears |
| bit_blip | small label / number appears |
| bit_coin | a fact lands, counter hits target |
| bit_tick | small step, clock |
| bit_beep | device, sensor |
| bit_error | myth busted, "wrong" |
| bit_powerup | discovery, something grows |
| bit_chime | wonder, final reveal |
| bit_warp | twist, new world |
| bit_stretch | stretching, longer path |
| bit_fall | falling, darkness |
| bit_boom | big impact (use rarely) |
| bit_whoosh | automatic on every section cut (`video.json → sfx.scene_cut`, `null` = off) |
<!-- genhaha:54f65d2889b8 -->
