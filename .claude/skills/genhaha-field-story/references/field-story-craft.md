# Field story craft — script and scene for calm "what to do if..." survival shorts

Every shot is one picture on a single canvas: layered paper-cut scenery (far / mid / ground layers blurred by depth) under warm film light, grain and a dark fade at the bottom. Slim round-headed people with dot eyes turn smoothly (side, three-quarter, front). Props act: a pan catches fire, a lid slides on, a tap runs. Overlays carry the facts: a HUD **clock** racing a deadline, a **checklist** that ticks as the line is spoken, cream **fact cards** with a green tag and a source line, big-number and bar cards, a full-screen **moral card** with one word struck out. Subtitles are bold Thai phrases (gold keywords, the warning phrase in a red box) with an English line under each phrase.

Good for: 25-60 s second-person survival, everyday-safety and "what to do if..." tips with a real-fact twist (stray dog, oil-pan fire, heat stroke, flood, electric shock, a snake in the bathroom). Not for: action, crowds, horror, fiction drama, data-heavy charts, 16:9. Vertical 9:16 only (1080x1920). Thai or English. No photos, no AI pictures. The people are "you" plus invented extras: no real people, brands, logos or addresses.

You write two files of **data**: `captions.js` (the script) and `scene.js` (`window.FS_SCENE = {...}`; no functions). Names are checked: a mistake shows a red "SCENE data error" card in the frames and `check` prints the path, a "did you mean" and the valid names. `node "$FST" catalog` lists every valid name.

## 0. Facts first (this look teaches safety)
- Every number and every rule must be real and current. Take it from WHO, the Thai Ministry of Public Health (กระทรวงสาธารณสุข, กรมควบคุมโรค), the Thai Red Cross, the national fire service (กรมป้องกันและบรรเทาสาธารณภัย) or NFPA / a national first-aid guide. If you cannot name the source, do not use the fact.
- Every `fact`, `big`, `bars`, `stat` card carries `src: "Organisation · topic"` (`check` fails without it). Rounded or approximate numbers say so ("มากกว่า", "ราว", `approx: true`).
- Write what you checked and when in `video.json -> story.fact_notes` and the links in `publish.sources`; the summary prints them.
- End with the action when it applies: Thailand emergency numbers (check they are still current): **1669** medical emergency, **199** fire, **191** police; "go to the hospital today" for animal bites, burns, head injury, chest pain.
- Facts that are stable and widely published (still re-check before you post): rabies wound care = wash with soap and clean water for at least 15 minutes, then see a doctor / get vaccinated the same day (WHO rabies fact sheet); a cooking-oil fire = turn off the heat, smother with a lid, never pour water, keep the lid on until cool (NFPA cooking safety); an electric-shock victim = switch off the power before touching them (national first-aid guides); CPR compressions 100-120 per minute (Red Cross / resuscitation councils).
- No medical claims beyond the sources. No invented statistics, quotes or "doctors say". No real brands, people, plates or addresses.

## 1. Script (`captions.js`)
```js
{ id: "k1", start: 0, end: 5.2, chunks: [
  { t: "ถ้ากระทะน้ำมันลุกเป็นไฟ ตอนคุณทำกับข้าว", key: "k1", cap: ["ถ้ากระทะน้ำมันลุกเป็นไฟ", "ตอนคุณทำกับข้าว"], en: ["If a pan of oil catches fire", "while you're cooking,"], sfx: "fire_crackle@w:ลุก" },
  { t: "อย่าเอาน้ำสาด", key: "k2", en: "don't throw water on it.", alert: true },
]},
```
- One shot = one picture, **3-5 s (never under 2.5 s)**, 30-55 Thai characters in the shot. 7-12 shots for 30-60 s. `start` / `end` are estimates; `field-story voice` replaces them with the real voice times and retimes the `<section>`s.
- `t` is the SPOKEN Thai: numbers as Thai words ("สามสิบกิโลเมตรต่อชั่วโมง"). `cap` is what is shown, in spoken order: `"phrase"` or `["shown", "as spoken"]` so digits can be on screen while the voice says words. Omit `cap` and the line splits at spaces (~24 letters per phrase). Keep every phrase under ~26 Thai letters.
- `en` is the English line under each phrase (one string per phrase, or one string for the whole line). `hi: ["คำ"]` draws words gold (a `[bracket]` word inside `t` does too): one or two per line, never every line. `alert: true | "phrase"` puts the phrase in a red box: only for the one thing people get wrong ("อย่าวิ่งหนี", "อย่าเอาน้ำสาด").
- Unique `key` per line (`k1`, `k2`...). `scene.js` points at lines with `"@key"`, `"@key:word"` (copy the word exactly), `"@key.end"`.
- Pace 14.4 Thai characters per second (the default `voice.rate`); calm, steady, second person ("คุณ"). Hook in the first line.

| beat | how |
| --- | --- |
| hook (1-2 shots) | "ถ้า... ตอนคุณ..." + the counter-intuitive order at once ("อย่าวิ่งหนี ให้หยุดนิ่ง"), that phrase as `alert` |
| why (1-2) | one real number on a `big` / `bars` card with `src` |
| do (2-4) | second person, one action per line; the checklist ticks on the action word |
| twist (1-2) | "you made it, but..." the thing people get wrong, on a `fact` card with `src` |
| action | the number to call or "go to the hospital today" when it applies |
| end (1) | a short sharp rule: `moral` card striking the wrong word, then `outro`. A natural, different closing each clip; no stock "comment below" |

Sfx (`field-story sfx --list`): `fire_crackle` (the fire sound; there is no "fireball"), `boom`, `pot_lid`, `water_tap`, `gas_hiss`, `run_steps`, `footsteps`, `siren`, `heartbeat`, `ding`, `notif`, `thud`. Use 2-4 per clip, on a spoken word: `"fire_crackle@w:ลุก"`. Leave most lines silent. `video.json -> music { mood: "warm" | "calm" | "none", level 0.12 }`.

## 2. Sections (`index.html`)
One empty section per shot, in script order: `<section id="sc-k1" class="clip" data-shot="k1" data-start="0" data-duration="5" data-track-index="1"></section>` (track-index 1, 2, 3...). Times come from the voice. `new` writes these for the demo; for your own clip edit the list.

## 3. Scene (`scene.js`)
```js
window.FS_SCENE = {
  light: "dawn", env: "soi", seed: 3, handheld: 1,
  hud: { clock: { label: "ออกวิ่ง" }, list: { title: "เจอหมาไล่", items: ["หยุดนิ่ง", "ยืนหันข้าง", "ไม่จ้องตา"] } },
  outro: { name: "ชื่อช่องของคุณ", line: "หนึ่งบรรทัดปิดท้าย", handle: "" },
  shots: [
    { id: "h1", fg: ["plant"], cam: { from: { x: 520, z: 1 }, to: { x: 600, z: 1.06 } }, hud: { clock: "05:42" },
      actors: [
        { kind: "person", look: "runner", x: [[0, 120], ["end", 470]], y: 1470, pose: "jog" },
        { kind: "dog", look: "stray", x: [[0, 1260], ["@h1:เห่า", 880]], y: 1520, poses: [[0, "trot"], ["@h1:เห่า", "bark"]] } ] },
    { id: "h2", hud: { list: true, tick: 1, tickAt: "@h2:หยุดนิ่ง" }, actors: [ ... ] },
    { id: "s1", blur: 12, dim: 0.32, cam: "still", hud: false,
      ui: [{ ui: "bars", y: 560, title: "ความเร็ววิ่ง (โดยประมาณ)", max: 32, approx: true, src: "ค่าทั่วไป · ขึ้นกับสายพันธุ์",
        rows: [{ label: "คนวิ่งจ๊อกกิ้ง", value: 10, unit: "กม./ชม.", color: "#3a8fc9" }, { label: "หมาทั่วไป", value: 30, unit: "กม./ชม.", color: "#d63c3c" }] }] },
    { id: "e2", env: "dark", hud: false, subs: false,
      ui: [{ ui: "moral", lines: ["อย่าวัดแผลจาก"], strike: "เลือด", word: "สิ่งที่ข่วน", strikeAt: "@e2:ให้วัด", wordAt: "@e2:สิ่งที่", en: "Judge a wound by what scratched you.", at: 0.1, until: "@e2.end-0.2" },
           { ui: "outro", at: "@e2.end+0.1" }] },
  ],
};
```
(The example numbers are illustrative: check the real ones before you use them.) The demo in `template/demo/` is a complete working clip: copy its patterns.

**Scene level:** `light` · `env` · `seed` · `handheld` (slow camera sway in px, default 2.2; the demo uses 1; never a shake: keep it 0-1.5) · `hud { clock: { label }, list: { title, items[] } }` (shown in every shot unless a shot says `hud: false`) · `outro` · `caption { y (1250), size (66), en: true|false, max (24) }`.
**Shot fields:** `id` · `env` · `light` · `envOpt { tiles, windowX, clock, clockX, clockY, blur: [far, mid, ground] }` · `fg` (blurred foreground layer) · `cam` preset or `{ from:{x,y,z}, to:{...}, ease, at, dur }`, `follow: <actor index>` · `actors[]` · `props[]` · `ui[]` · `hud` · `blur`, `dim` (whole picture, under the cards) · `look: "sepia"` (flashback) · `out: fade|black|wipe` (default hard cut) · `subs: false` · `dur` (seconds, only before there is a voice).

**Valid names** (always run `field-story catalog` for the live list):
- `light`: dawn morning noon dusk night indoor dark
- `env`: soi (shophouses, poles, wires, road; floor y about 1290-1530) · field (karst hills, trees, fence, grass) · room (wall, window, wood floor; `envOpt.tiles` = kitchen) · closeup (soft surface, for body close-ups) · dark (card backdrop)
- `fg`: soi: plant plantR pole · field: grass fence · room: plant
- `cam`: still drift push push-slow pull pan-l pan-r tilt-up tilt-down
- person `look`: runner farmer aunt office student elder doctor seller; `pose`: stand idle walk jog run still tense point reach crouch phone look lookUp wave hold shrug
- dog `look`: stray black spotty tan; state (`pose`): idle wag bark growl walk trot run sniff
- `props[].p`: tap(`on`) soap bin sign(`text`) gate plant tree stool scratch(`draw`, `red`) shoe house clinic(`text`) calf counter(`w`) stove(`gas`) pan(`fire`, `lid`, `smoke`) flame; `front: true` draws it over the actors
- `ui[].ui`: pill chip fact stat bars notif big eyeline measure arrow timer moral outro

**Actor:** `{ kind: "person"|"dog", look, x, y, s, alpha, pose | poses: [[at, name], ...] (0.28 s blend), face, speed, shadow: false, mouth: true }`. `face`: `1` right, `-1` left, `0` front, `0.5` three-quarter, keyframes `[[0, 1], ["@k:word", -1]]` (turns through the front view); omitted = faces where it walks.
**Any number can move:** `3` · keyframes `[[at, value, ease?], ...]` · `{ from, to, at, dur, ease }` (x, y, s, fire, lid, gas, on, draw, dim ...).
**Time** (`at`, `until`, `tickAt`, `strikeAt`, `wordAt`, keyframe times): number = seconds from the shot start · `"@key"` · `"@key:word"` · `"@key.end"` · `"end"` / `"end-0.4"` · `"40%"` · suffix `+0.3`.

**Overlays** (`ui[]`, screen space 1080x1920 unless `anchor: "world"`; all take `at`, `until`):
- `pill { text, x, y, tail: "down"|"up" }` (sticks to the scene by default; `anchor: "screen"` pins it) · `chip { text, kind: yellow|red|green|dark, icon: "x"|"check", size, x, y }`
- `fact { tag, title, body, src, y, w }` · `big { value | from, to, unit, label, src, y, size, plate: true }` · `bars { title, rows: [{ label, value, unit, color }], max, src, y }` · `stat { title, rows: [{ label, n, of, icon, color }], src }`
- `notif { app, title, body, time, y }` · `timer { x, y, r, text, label, dur }` · `eyeline { from: [x,y], to: [x,y], mark: "x"|"check" }` · `measure { from, to, text }` · `arrow { from, to, bend }`
- `moral { lines: [..], strike, word, en, strikeAt, wordAt }` (full screen; use `env: "dark"`, `subs: false`) · `outro` (uses `outro` of the scene). The clip ends about 1.5 s after the last spoken word: end the moral at `"@<lastKey>.end-0.2"` and start the outro at `"@<lastKey>.end+0.1"`, never later.
**HUD per shot:** `hud: { clock: "05:47", list: true, tick: 2, tickAt: "@r1:หันข้าง" }` or several ticks in one shot `tick: [[1, "@k5:ปิดแก๊ส"], [2, "@k5:ปิดทับ"]]` · `hud: false` hides it · `show: true` forces it on closeup / dark shots. Every tick number must be an item of `hud.list.items`.

## 4. Recipes
| beat | data |
| --- | --- |
| freeze on the action word | `poses: [[0, "jog"], ["@h2:หยุด", "still"]]` |
| turn to the camera, then away | `face: [[0, 1], ["@k:word", 0], ["@k:word2", -1]]` |
| fact over the last picture | same actors / props as the previous shot + `blur: 12, dim: 0.32, hud: false` + one card |
| body close-up | `envOpt: { blur: [14, 14, 14] }, cam: "push", hud: false, props: [{ p: "calf", x: 560, y: 1100 }]` |
| fire grows on a word | `fire: [[0, 1.4], ["@k3:ไอ", 1.4], ["@k3:ไอ+0.4", 3.2]]` |
| lid slides on, flame dies | `lid: { from: 0, to: 1, at: "@k5:ปิดทับ-0.2", dur: 0.6 }`, `fire: [[0, 1.4], ["@k5:ปิดทับ+0.9", 0]]`, `smoke` after |
| clock jumps forward | next shot `hud: { clock: "06:20" }` (the digits roll) |
| a number to call | `fact` card with the number in `title`, the source in `src`, placed at y >= 725 when the HUD is on |

## 5. Rules
- Text and cards in y 250-1520, nothing right of x 960 below y 900. Subtitles sit at y about 1250-1375: keep faces and cards above 1200 (`check` reports any other text in that lane).
- With the HUD on, the clock and checklist occupy x < 530, y 260-715: put cards at y >= 725 or use `hud: false` for that shot.
- 3-5 s per picture; never two identical pictures in a row (move the camera, add a card, change pose).
- No emoji, no glass cards, no camera shake, no letter-spaced Thai, no name tags on characters unless asked. Named animals ("เจ้าส้ม") are fine in the voice, not as labels.
- Everything is a function of time: no `Math.random`, `Date.now`, `requestAnimationFrame`; keep GSAP and fonts local.
- Mild content only: no gore, no injuries shown, no children in danger. Say what to do, not how bad it can get.

## 6. Look at it
`node "$FST" frames --at 1.5,4,7,...` (a time inside each shot, also one inside every card) then Read `renders/frames/sheet.jpg` and a single `renders/frames/f-*.jpg` for detail: a card hiding behind the checklist, a face under a card, a subtitle over a number, an empty shot. Fix, then `check`.
<!-- genhaha:35fbd1a5dda6 -->
