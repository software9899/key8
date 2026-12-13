# Stickman craft — script and scenes

The look: a round white-headed stick figure ("ก้าง", red scarf) on a flat coloured ground, thin black outline, no shadows, no grain. White rounded chips with one red word at the top, a white subtitle with a thick black stroke at the bottom. Friendly, a little funny, for everyday knowledge and behaviour explainers of 30–75 s. Not for horror, news or anything that needs real footage.

## Script

- **Events, not rules.** Tell what happens ("คุณบอกตัวเองว่าจะนอนห้าทุ่ม แต่ตีหนึ่งนิ้วยังเลื่อนอยู่") instead of "กฎข้อ 1 …". Numbered chips are only for "ลองทำ" steps.
- **Hook in the first line**, a situation the viewer recognises; the answer comes after.
- **Facts must be checkable.** Say the idea in general words ("ฟีดไม่มีจุดจบ", "ความเหนื่อยทำให้คุมตัวเองยาก"); never invent a statistic, a study, a quote or a name. If the clip needs a number, it must be a real one with its source in `video.json → sources`. Bars and icons are illustrations: never put made-up figures on them.
- **One shot = one picture** of 3–5 s (never under 2.5 s, rarely over 7 s) with 1–2 subtitle chunks of ≤ ~55 Thai characters. Numbers are written the way they are spoken ("ห้าทุ่ม"), chips may use digits.
- **Thai at ~14.4 chars/s** (45 s ≈ 650 chars, 60 s ≈ 860). Do not slow the voice to fill time; add a shot.
- **A natural, different closing**: a question or a small invitation that fits this topic. Never the same stock line twice ("เมนต์มาเลย" every clip is not allowed).
- No emoji in the script, subtitles or chips.

## Scenes (index.html)

```js
const K = StickKit("#svg"), FL = 1410;                          // floor line of every character
const HERO = { base: "hero" };                                  // define a person ONCE, reuse it in every scene
{ const S = K.scene("hook", { bg: "cream" }), m = K.man(S.pop, HERO), clk = K.prop(S.pop, "clock", { x: 780, y: 850, s: 1.3 });
  K.chip(CH, { lines: ["ตั้งใจนอน · [5 ทุ่ม]"] }).show(tl, [atW("a1", "ห้าทุ่ม") - 0.15], hideOf("hook"));
  upd.hook = (t) => { m.at(360, FL, 1.05).face("happy").pose("wave", t); clk.pop(t, 0.3); clk.api.set(23, 0); }; }
```

- **Backgrounds** (`bg`): `cream`, `sky` (green hill, sun, clouds), `night` (moon, stars, brown floor), `split` (dark wall / light floor). Alternate them from shot to shot; cuts are hard.
- **Cut time** = line start − 0.12 s (`at(key) - 0.12`); chips and props are triggered by the spoken word with `atW("key","word")`.
- **Motion inside one picture**: counting numbers, a clock running, a scrolling phone (`api.scroll`), a battery draining (`api.level`), bars growing (`K.bars(...).grow`), a 5 % push-in (the template does it).
- **Chips**: at most 3 on screen, at most one new chip per ~1.2 s, each stays 0.6 + 0.08 × characters seconds (the kit warns, `check` prints it). `[word]` = red. No chip with a name or place unless the story needs it.
- **Layout lanes**: chips y 270–650 · props y 700–1000 (≤ y 820 when 3 chips) · characters stand at y 1410 (head starts near y 940 at scale 1.05) · subtitles from y 1488. A character never covers a chip or the subtitle lane.
- **Poses** `stand wave point shrug cheeks hold scroll sit walk jump lie` (+ `wave2 point-up sitchair run think facepalm clap carry bow lean arms-cross cheer fall`), **faces** `neutral happy sad worried surprised think angry tired sleep` (+ `smirk shout cry sleepy blush-love sweat-smile wink laugh`). `lie` needs its height tuned to the bed every time.
- **Props** that never pop use `.static()`. Do not mirror (`flip`) a prop that has text.
- **Thai segmentation**: a subtitle word split wrongly (e.g. ซีรีส์) goes into `window.SUB_GLUE = ["ซีรีส์"]` before motion.js.
- Everything is a pure function of `t` (no `Math.random`, no `Date.now`); build once, update in `upd[id](t)`.

## Review loop

`stickman voice` → `stickman check` → `stickman frames` and **look at the sheet**: right picture per line, chip words match the spoken words, nothing overlapping the chips or subtitles, characters not cut off. Fix and repeat. Then `cover`, `render`, `frames --video`.
<!-- genhaha:918e567437d5 -->
