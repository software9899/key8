# Route 3D — craft

The picture is one fictional toy city that the camera travels through. You write data, the engine draws. Read this before writing the script and the `SCENE`. The valid names are listed below; `node "$SK" check` prints the exact list (with a "did you mean") for any wrong name.

## 1. Story shape (25-35 s, 6-9 shots)
1. **Hook** (shot 1, 3-4 s): the promise or the surprise, with a `hook` card ("แอปบอก 25 นาที").
2. **The trip** (2-3 shots): the leg starts, the camera follows, one `landmark` card, the ETA counts down, a `minimap` once.
3. **Arrival** (1 shot): the pin lands on the word "ถึง" (`arrive: "@c1:ถึง"`), camera `pin`.
4. **Twist** (1-2 shots): `eta.twist` (struck-through ETA + a red "real life" line), a `compare` card (app vs real), or a `stat` (price, calories, steps). Put `at` on the exact surprising word.
5. **Closing** (last shot): a `question` card; a natural, different question every clip, not a repeated "comment below".

Script: Thai ≈ 14.4 chars/s; 35-55 characters per shot; **a 28 s clip is about 380 characters** (count `say` when you use it). The voice step keeps 14.4 chars/s: if the clip comes out too long, cut words, do not speed the voice up. Numbers as Thai words in `say` ("ยี่สิบห้านาที"), digits in `t` for the subtitle. `[word]` in `t` = accent colour.

## 2. The data (`SCENE` in index.html)
```js
const SCENE = {
  theme: "day", recipe: "commute", seed: 7, mode: "car",
  route: { preset: "commute" },                                   // or { points: [[x,z],...] } on integer street coordinates
  stops: [ { name: "คอนโด อารีย์", icon: "house", sub: "07:30 ออกจากบ้าน" }, { name: "ออฟฟิศ สีลม", icon: "briefcase" } ],
  legs: [ { mode: "car", minutes: 25, km: 12, start: "@b1-0.15", arrive: "@c1:ถึง" } ],      // one per hop
  labels: [ { text: "สยาม", at: [2, -2.5] } ],                    // decorative, 3-5
  eta: { twist: { at: "@d1:ชั่วโมงครึ่ง", text: "ชีวิตจริง 1 ชม. 30 นาที" } },
  shots: { hook: { cam: "establish" }, go: { cam: "follow" } },   // keyed by shot id; list every shot (empty {} is fine)
  cards: [ { type: "hook", at: 0.3, until: "@b1", title: "…", sub: "…", icon: "navigation" } ],
};
```
Everything is optional; the smallest scene is `stops` + `legs` + one card. Time specs: seconds, `"@key"`, `"@key:word"` (the word must be in the line), `"@key.end"`, `"#shot"`, `"end"`, each with `+0.3` / `-0.2`.
- **themes** `day` `night` `blueprint` `pastel` `dusk` · **modes** `walk` `bike` `car` `train` `boat` (`boat` needs a river: preset `ferry` or `river: -3.5`) · **presets** `commute` `L` `zigzag` `river-crossing` `loop` `highway` `errands` `ferry` · **recipes** `commute` `tour` `drama` `calm` · **cams** `establish` `follow` `chase` `top` `tilt` `orbit` `low` `pin` `overview` `crane` · `in`: `cut` `glide` `whip` · **cards** `hook` `landmark` `compare` `stat` `list` `question` `note` `minimap`.
- Limits: stop name <= 20 chars, hook / question title <= 40, landmark <= 22, row label <= 22, eta twist <= 26.
- English clip: set `ui: { min: "min", hr: "h", km: "km", m: "m", arrived: "Arrived", left: "left", in: "in", overview: "Overview" }` and `voice.language` en.

## 3. Variation levers (when the user gave no look)
- **Mood first**: daily rant -> `day` + `drama`; cosy / foodie -> `pastel` + `calm`; late night, "took the boat" -> `night` + `tour`; how it works, planning -> `blueprint` + `commute`; nostalgia, going home -> `dusk` + `calm`.
- **Route by the story's point**: a detour -> `zigzag`; river or bridge -> `river-crossing` / `ferry`; "faster than driving" -> `highway` with `branches`; a day of errands -> `errands`; a jog -> `loop` + `walk`.
- Mix modes across legs; change `seed`, `route.mirror`, `recipe`; vary which cards carry the twist (`compare` / `stat` / `eta.twist`). Do not reuse the same theme + recipe + preset in a series unless the user asked for one look.

## 4. What looks bad
One camera angle for more than 5 s; a hook with no card; a leg that starts long after the clip begins; 6+ labels; every card in the same slot; `low` camera right after a pin lands (the red pin fills the screen); long titles; a route that wanders outside about 10 x 15 blocks; numbers shown as facts that nobody measured.

## 5. Honesty
The city is procedural. Place names are decoration. Minutes, km and prices are the user's numbers or "สมมติ"; write the label on screen ("ตัวเลขสมมติ") and in `video.json -> story.fact_notes`. If the user needs the real streets or imagery, use `genhaha-map-route`.
<!-- genhaha:24ef824db524 -->
