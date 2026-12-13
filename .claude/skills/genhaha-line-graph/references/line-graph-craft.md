# Line graph — craft notes (script + scene.js)

## 1. The model in one paragraph
The script is split into SHOTS (`captions.js`). One shot = one BEAT of the chart. `beats` in `scene.js` is an object keyed by shot id: `s2: { to: 1980 }` = "while shot s2 is spoken, draw the line from the previous milestone to x = 1980 and land exactly when its speech ends"; `s4: {}` = hold (use it for a context sentence, a reference line or the payoff). The first shot is filled by an INTRO recipe (never empty axes); the last moment can carry a PAYOFF recipe. Everything topic-specific is DATA.

## 2. Data first
- Real numbers only, each series with a source line on screen (`source`). Keyless helpers: `line-graph data worldbank|openmeteo|csv`. The raw response is saved to `data/`; put the URL in `video.json → story.source_url`; list every figure you say in `story.fact_notes` (with the rounding).
- Never invent data. A fictional example (a demo of the look) must say so in `source` ("ตัวอย่างสมมติ"); `sync` warns on "TODO"/"สมมติ".
- Choose the series for the story: a long span of years → `line`/`area` (≤ 60 points); months or categories → `bars` (≤ 30); prices/rates that change on dates → `step`. Aggregate daily data to months first (`data openmeteo --monthly`).
- Say what is estimated ("ค่าประมาณ" for models, surveys and projections). The counting number between milestones is a position on the curve; it stops on the exact value at each milestone.

## 3. captions.js (one shot per milestone)
```js
{ id: "s2", start: 4, end: 8, chunks: [
  { t: "สิบปีต่อมา ขยับขึ้นเป็นยี่สิบสองเปอร์เซ็นต์", sub: "สิบปีต่อมา ขยับเป็น 22%", key: "a2", emo: "calm" } ] },
```
- `t` = SPOKEN Thai: numbers and years as Thai words ("สองพันยี่สิบ", "หนึ่งจุดสอง"), English words as they sound. `sub` = the caption on screen: digits, `%`, `\n` for a 2nd line (max 2 lines × ~34 Thai characters). `key` unique per line. The `start/end` numbers are estimates until `voice` writes the real timing (they ARE the timing for a silent clip).
- 3–5 s per shot (35–60 spoken characters at 14.4 chars/s); 3–7 shots; whole clip 20–40 s. Hook with the first figure, 1–3 turning points, the latest value, one closing line that says what it means (natural and different every clip, no "comment below" formula).
- Time anything to a spoken word with `"@key:word"` (word copied from `t`; the first occurrence is used, so choose a word that appears once in the line).
- A landing pop is written automatically from `scene.sfx.land` (one per milestone). Extra cues: `sfx: "tick@0.4"` on a line (names: `line-graph sfx --list`).

## 4. scene.js fields (all optional except `y` and `beats`)
| field | default | meaning |
|---|---|---|
| `y` | required | numbers, 2–120 points (≤ 60 reads best; ≤ 30 for bars) |
| `x` | 0..N-1 | array of the same length, or `{ from: 2000, to: 2024, step: 1 }`; years, `"2024-01"` months, or category strings |
| `beats` | required | `{ s1: { to: 2000 }, s2: { to: 2010 }, s3: {} }` one per shot in order; `to` is an x value; optional `from`, `land`, `count` time specs |
| `title` | none | what the number measures + unit, ≤ ~30 Thai chars |
| `source` | none | `"ที่มา: …"` always (no web address) |
| `unit` | `{prefix:"",suffix:"",decimals:0,scale:1}` | suffix longer than 2 chars (" ล้านคน") is drawn small; `scale: 1e6` divides |
| `theme` | `"light"` | light · dark · paper · accent · neon · `"auto"` (from seed) |
| `accent` | none | `#rrggbb`, recolours line/tip/dots in any theme |
| `kind` | `"line"` | line · step · area · bars · `"auto"` |
| `seed` | 1 | variation knob (same seed → same video); with "auto" values it picks theme / kind / intro / payoff, grid, tip, lit-cell scatter |
| `compare` | none | `{ y:[…], name:"โลก", dash:true, readout:true }` second series, muted colour (same x) |
| `intro` | `{mode:"auto"}` | see §5 |
| `refs` | none | `[{ y: 2.1, label: "ระดับทดแทน", at }]` horizontal dashed reference |
| `bands` | none | `[{ from: 2020, to: 2021, label: "ช่วงโควิด", at, out }]` shaded x range |
| `notes` | none | `[{ x: 1980, text: "หายไปครึ่งหนึ่ง", at, out, side }]` short label (≤ ~20 chars) + leader line |
| `payoff` | `{mode:"auto"}` | `{ mode, at, x, text, sub, scale }` see §5 |
| `ticks` / `readout` / `be` | auto | `"auto"` `"milestones"` `"none"` `[x values]` · readout prefix or `false` · `be: true` = Buddhist-era years |
| `ymin` `ymax` `grid` `smooth` `tip` `scatter` | seed | axis range · 0–6 grid lines · curve 0..1 · "ring"/"solid" · scattered lit cells |
| `sfx` | none | `{ land: "pop", mul: 0.45 }` one soft cue per landing (written by `sync` to assets/film.js) |

Times: a number = seconds from the shot start (intro: from the first shot; refs / bands / notes / payoff: from the video start). Strings: `"start"`, `"end"` (last spoken word of that shot), `"@key"`, `"@key:word"`, `"@key.end"`, plus `+0.3` / `-0.2`. Prefer word anchors: they follow the real voice.

## 5. Recipe catalog
**Themes** — light: white + black hairline (neutral facts) · dark: black + white (serious, night, tech) · paper: warm sepia + red compare (history, long spans, society) · accent: white + one coloured line, set `accent` (one bold claim) · neon: navy + cyan glow + pink compare (internet, energy, money, youth, seasons).
**Kinds** — line: smooth curve through every real point · step: holds then jumps · area: line + faint fill · bars: bars rise as the tip passes.
**Intros** (fill the first shot; fade out before the line moves on)
| mode | use when | params |
|---|---|---|
| people | "4 in every 100 people": a share of a population | `n` 100, `on`, `on_at`, `label`, `icon`, `cols` |
| waffle | percentages / shares, fractions ok (3.7) | `n` 100, `on`, `on_at`, `span`, `label` |
| pictogram | small counts ≤ 12 (6 children per woman) | `n` 1–12, `icon`, `hl`, `part`, `each`, `label` |
| bars | a comparison at the start (Thailand vs world) | `items:[{label,value,hl,text}]` 2–5, `label` |
| ticker | any series: "let's go back to…", the years rewind and the number counts back | `spacing` 170, `on_at` |
| none | only if the first shot is < 3 s | |
`auto` picks: % unit → people/waffle; first value ≤ 12 → pictogram; with compare → bars; else ticker. Icons: `line-graph catalog` (figure, person, baby, banknote, plane, building-2, droplets, factory, flask-conical, landmark, map-pin, motorbike, mountain, ruler, shield, train-front, vote, waves, wind …).
**Payoffs** — drop: dotted drop-line + bold x label (calm) · zoom: the chart zooms on the last (or `x`) point, `scale` 1.6, `text` · ratio: connector first→last + big "×{ratio}" / "−{pct}%" callout; placeholders {ratio} {pct} {first} {last} {delta} {from} {to} · none: the voice already ended on the number. `payoff.at` on a hold shot's line (`"@b7"`) so it appears while that line is spoken.

## 6. Variety menu (only when the user gave no look)
- Pick ONE mood, then theme + kind + intro + payoff that agree: growth / success → light or accent, line, people/waffle, ratio ×N · decline / warning → paper or dark, area, pictogram or bars, ratio −N% · seasonal / cycle → neon, bars, ticker, zoom on the peak · a turning point → dark, step, ticker, zoom · history over decades → paper, line, ticker, drop.
- Add exactly what the voice talks about: a `band` for a named period, a `ref` for a threshold (half, target, replacement level), a `note` for one event, each anchored to the word.
- `compare` makes any story twice as readable ("ไทย vs โลก"): one-word name. Use `seed` to try variants of the same data cheaply; an explicit field always wins.
- Hold beats (no `to`) are free picture changes. What makes it boring: > 8 milestones; every beat the same length; no intro; a title without the unit; a payoff that repeats the last caption; the same theme in every clip of a series.

## 6b. 16:9 (1920x1080) — `new --aspect 16:9`
Same data, same `scene.js`, same shots: the engine re-flows by frame (nothing to convert). Left column: `title`, the big number, the x readout (+ `compare` readout); right: the chart (x 880-1800, y 190-720, ticks below); bottom: caption lane (52 px, y 800-960) and the `source` line. Intro recipes fill the chart box (people / waffle / pictogram / bars / ticker); payoffs `drop` / `zoom` / `ratio` work as in 9:16 (the ratio callout sits top-left or top-right of the chart). Annotation text is 1.3x larger than in 9:16 (notes, refs, bands, tick labels, `intro.label` 34 -> 44 px), so keep `title` <= ~28 Thai chars, notes <= ~20 chars (the lint measures for the frame). 16:9 shows ~7 year ticks instead of 5. Look at `frames` after switching: a long title or note is the only thing that can collide.

## 7. No narrator (silent clip)
`new --silent`: no `voice` step; the length is the shot times in `captions.js` plus 1 s. The picture must carry the meaning: write every `sub` as a complete sentence with its number, keep `title` / `unit` / `source` clear, add notes / refs / bands for what a voice would have explained, lengthen the shots (4–6 s) for the key figure. Music (default level 0.5) and the soft landing pops stay on, they make a silent graph feel alive. No SRT timing from a voice: the SRT follows the shot times.

## 8. Pacing and text rules
- Safe area: 9:16 text inside y 250–1520 and left of x 960; 16:9 inside x 90–1830, y 80–1000 (the layout already respects both): `title` / `source` one line, notes ≤ ~20 chars, captions ≤ 2 lines; `check` / `safe` verify it at 39 sampled times.
- The lint warns when a shot holds > 6.5 s on one segment or is < 2.3 s, when a text is too wide, when 1 milestone only or > 8, and when the big number would shrink below 120 px (use `unit.scale`).
- Spoken numbers are Thai words in `t`; the screen shows digits in `sub` and the big number. Round in speech, exact on screen.

## 9. Common mistakes (and the lint message you will see)
- `beats.s2.to: x value 2019 is not in x` → use a value from `x` (check `x.from/to`). `beats.s9: no captions.js shot "s9"` → beats map 1:1 to captions.js shot ids, same order.
- `"สี่" is not in line a1` (warning) → anchor words are copied from the SPOKEN `t`, not from `sub`.
- `unknown value "bar"` → `bars` (every enum error lists the valid values and the nearest match).
- milestones going backwards in x → reorder; the line only moves forward. `compare.y` length ≠ `y` length → same x for both. Intro `none` on a long first shot → empty opening.

## 10. Credits
The idea of a self-drawing line with a counting number follows artemnovitckii/claude-animation-skills (MIT); the engine here is original. Icons: Lucide (ISC). Font: Kanit (SIL OFL). Example data: World Bank WDI (CC BY 4.0), Open-Meteo / ERA5 (CC BY 4.0). See `template/engine/THIRD-PARTY.md`.
<!-- genhaha:8a12695c43f7 -->
