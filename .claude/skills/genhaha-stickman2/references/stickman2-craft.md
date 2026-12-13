# Stick Man 2 craft — script and scenes

The look: hand-sketched whiteboard stickmen on off-white paper, wobbly marker line, flat spot colours (red hoodie, green money, wood), mostly white space. Two recurring characters: **hoodie** (everyman, red hoodie, black spiky hair) and **suit** (businessman, white shirt, black tie, confident brow). Good for money-habit arithmetic, "two habits side by side", small everyday decisions; 40–75 s. Not for news, horror, medical or legal claims, investment advice or product recommendations.

## Script

- **Events and arithmetic, not rules.** "ขนมวันละ 20 บาท → 20 × 365 = 7,300 บาทต่อปี". Only arithmetic the viewer can check and general statements. Never invent a statistic, study, quote, interest rate or return; no "you should invest in …". The numbers are examples: show a small neutral chip ("ตัวเลขเป็นตัวอย่างคำนวณ") when a number is only an illustration.
- **Hook in the first line**: a daily habit the viewer recognises. **One shot = one picture** of 3–6 s with 1–3 chunks ≤ ~55 Thai characters. Write numbers in `say` the way they are spoken ("เจ็ดพันสามร้อยบาท"), chips and subtitles may show digits.
- **Two characters, two roles:** everyman = the habit, the question, the surprise; businessman = the calm comparison, the "other way". Keep each on his own side.
- **Thai at ~14.4 chars/s** (50 s ≈ 720 chars). Do not slow the voice to fill time; add a shot.
- **A natural, different closing** that fits the topic (a question, a small invitation). No stock line twice. No emoji.

## Scene recipes (index.html)

```js
const EVERY = { base: "hoodie" }, BIZ = { base: "suit" };          // define once, reuse
{ const S = K.scene("calc", { bg: "paper" }), m = K.man(S.pop, EVERY), cal = K.prop(S.pop, "wallcal", { x: 740, y: 840, s: 1.3 });
  K.chip(CH, { lines: ["20 บาท × [365 วัน]"] }).show(tl, [atW("b1","365") - 0.1], hideOf("calc"));
  upd.calc = (t) => { m.at(280, FL, 1.05).face("think").pose("point", t); cal.pop(t, at("b1")); cal.api.ticks(K.ramp(t, at("b1"), at("b3")) * 20); }; }
{ const S = K.scene("total", { bg: "paper" }), n = K.num(S.pop, { x: 600, y: 860, size: 170 });   // upd: n.show(t, t0, { from: 0, to: 7300, dur: 1.6, suffix: " ฿" })
```
- **Split screen:** `K.scene(id,{bg:"paper", floor:false})` + prop `splitline` at (540, 1250) — red cross left (bad habit), green tick right (good habit); characters at x 270 / 810, scale 0.85, props at y ≈ 890.
- **Money props:** `jar` (`api.fill(f)`), `cash` (`n`), `coin`, `piggy`, `wallcal` (`api.ticks(n)`), `yearchip`, `desk`, `coffee`, `snack`, `arrowup`/`arrowdown`.
- **Faces** carry the acting: `wide`/`nervous` = shock, `confident` = the businessman's calm, `excited` = result, `flat` = unimpressed.
- **Cut time** = line start − 0.12 s. Chips at most 3, ≥ 0.6 + 0.08 × chars seconds on screen (the kit warns). Chip `small:true` = neutral note.
- **Lanes:** chips y 270–650 · props y 700–1000 · characters on y 1410 · subtitles y 1488+. The big number can sit at y 860, never over a chip or the subtitle.
- Everything is a pure function of `t`; the pen wobble is seeded per 1/6 s. `StickKit("#svg", { scan: true })` adds faint scan-lines; `{ wobble: 0 }` turns the wobble off.

## Pro plates

One AI picture per scene replaces the drawn characters (see [ai-prompts.md](ai-prompts.md)); overlays (chips, `K.num`, arrows, pops) stay code. Wrap with `K.plateOr(S, id, drawFallback)`. Keep a small neutral chip when numbers are examples.

## Review loop

`voice` → `check` → `frames` and **look at the sheet**: right picture per line, chip words match the spoken words, nothing overlapping chips or the subtitle lane, characters whole. Then `cover`, `render`, `frames --video`.
<!-- genhaha:ba95890b09fd -->
