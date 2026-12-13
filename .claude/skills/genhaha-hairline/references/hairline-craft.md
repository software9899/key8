# Hairline — craft

One dot, thin lines, one quiet sentence at a time. You write the script (`captions.js`) and the picture as DATA (`SCENE` in `index.html`); the engine draws it. Read this before writing either. `node "$HL" catalog` prints every option as JSON.

## 1. Story shape (25-40 s, 5-9 beats)
- **Beat** = one spoken line = one shot (shot id = line key = beat key). Every beat moves the picture: the dot travels to the next **station** of the metaphor and that station's lines draw themselves.
- Hook first (a question or a surprising claim), one thought per beat, the takeaway last. Use `dot: "stay"` for a pause (a doubt, a missed day): the dot ripples instead of moving, it reads as a breath.
- Script: Thai at 14.4 chars/s (the `voice` command sets the tempo), 32-48 characters per line, `pause: 0.6` before every line but the first, so each picture lasts 3-5 s. Numbers as Thai words in `captions.js`; digits are fine in the on-screen `line`. End in a way that fits the clip; do not reuse the same closing sentence in every clip.
- On-screen `line` is the essence, not a copy of the voice: <= 2 lines of <= ~26 Thai characters, `\n` to break, `[word]` for ONE accent word.

## 2. The variety lever: recipe x theme x payoff x text x seed
**If the user asked for a look (colour, mood, metaphor, "like my last clip"), use exactly that and keep it for the whole clip / series. Everything below only applies when they did not.** Then pick by the topic and change at least the recipe or the theme from the previous clip. Never default to `stairs` + `ink` + `orbit`.

| recipe | meaning | default move / ending |
|---|---|---|
| `stairs` | progress, small steps, compounding | hop / orbit |
| `path` | a journey, learning curve, slow climb (shape hill, wave, switchback) | roll / orbit |
| `bridge` | a gap between two states: problem to solution, A to B (style arch, sag, flat) | roll / orbit |
| `rings` | growth over years, patience, layers of experience | hop / burst |
| `bars` | a dip then a comeback, a small series (values + labels; never invent data for a real topic) | hop / orbit |
| `tally` | counting days, tries, reasons, streaks, a countdown (mode up / down; <= 15 marks) | hop / burst |
| `blocks` | building piece by piece: skills, savings, a team (layout tower, wall, pyramid) | hop / orbit |
| `constellation` | connecting dots, ideas that add up (shape zigzag, arc, dipper, spiral, scatter; best on `night`) | slide / burst |
| `ladder` | climbing levels, a ranked list, a career | hop / orbit |
| `door` | a threshold: a decision, a new chapter | slide / burst |

Themes: `ink` black/white (quotes, essays) · `white` clean editorial · `paper` warm bookish (habits, history) · `night` navy + one amber accent (dreams, hope) · `slate` graphite + mint (tech, calm science) · `invert` black that flips to white at the payoff. Any theme can be `{ base, bg, fg, soft, acc }`.
Payoffs: `orbit`, `burst`, `fade` (quietest), `loop` (seamless loop), `none`. More knobs: `text.pos` top/bottom, `text.align` left, `camera.drift` in/out/up/down, `bg` dots/grid, `line` 1.6-4, `dot.hop`, `seed`.
Starting points: progress = stairs-ink-orbit · fact + quiet ending = tally-paper-fade · career = ladder-white-orbit (text bottom) · decision = door-slate-burst · dreams = constellation-night-burst · comeback = bars-white-orbit · patience = rings-paper-burst · loop-able quote = path-ink-loop.

## 3. The data
```js
const SCENE = {
  recipe: { name: "stairs", style: "outline" }, theme: "paper", seed: 5, payoff: { kind: "orbit" },
  text: { pos: "top" }, camera: { drift: "in", amt: 0.05 },
  beats: {
    b1: { line: "ทุกอย่างที่ใหญ่\nเริ่มจากก้าวเล็กๆ ก้าวเดียว" },
    b2: { line: "...", dot: "stay" },
    b3: { label: "ปีที่ 3", textPos: "dot" },
    b4: { at: "@b4:ทัก" },          // when the dot lands: line start by default; "@b4:word" = when that word is spoken
  },
};
```
Beat fields: `line` `dot` (appear hop roll slide drop stay) `step` `draw` (next none all) `textPos` (top bottom center dot) `label` (<= 12 chars) `at` `hop` `dur` `cam` {zoom follow dx dy}. Top-level: `recipe` (or `{ name, ...params }`) `theme` `seed` `payoff` `text` `camera` `dot` `line` `bg` `params` `subtitles`. Misspelt names are reported with the nearest valid one and a `Fix:` line.

## 4. Looking (do this, it is the pacing check)
`node "$HL" frames` takes one frame per line (1.4 s after it starts) plus one near the end (the payoff). Read `renders/frames/sheet.jpg`: text readable and not clipped, the drawing still reads as the metaphor, the dot has moved to a new station on every beat that is not `stay`, the payoff is whole. `check` cannot judge pacing from pixel differences (thin lines change little, so such a tool calls this style static): judge by eye, 3-5 s per picture.
After the render: `frames --video renders/<slug>-final.mp4 --every 3`. You cannot listen: tell the user which words to check in the voice (English words, names).

## 5. Facts
Real numbers only, with a source in `video.json` (`story.fact_notes`, `publish.sources`) and in your message; or clearly illustrative. `bars` values for a real topic must come from a source.

## 6. No voice
If the user wants no narration: write each `line` as a full short sentence (it carries the meaning), keep 3.5-5 s per beat, keep the payoff, and still add the calm music. `video.json -> mode: "silent"` (see the skill's main SKILL.md).

## 7. 16:9 (1920x1080)
`hairline new <slug> --aspect 16:9` (or `hairline aspect 16:9` on a project): the same SCENE data, no new fields; the engine reads the frame from `#root data-width/height` and re-flows the drawing (not a scaled portrait): stations run left to right across a 1600 px wide box (x 160-1760), the text line sits above (y 90-310, graphics y 330-1000) or below (text y 790-1010, graphics y 80-760), `text.size` defaults to 60, a line can hold up to ~36 Thai characters per line (3 lines max), labels are 40 px (<= 12 characters), `subtitles: true` sits at y 860 (do not combine with `text.pos: "bottom"`).
Wide-frame behaviour per recipe: `stairs` `bars` `path` `constellation` `bridge` use the full width; `blocks` = a row of blocks; `tally` = up to four 5-mark groups side by side; `door` = a long floor; `rings` and `ladder` stay compact in the middle (generous empty space, by design: pick them for short lists). All 10 recipes x 6 themes x 5 payoffs give 0 layout warnings at default params for 3-12 stations. Look at `frames` after choosing 16:9; for a series keep the aspect the same.
<!-- genhaha:821d400e91b5 -->
