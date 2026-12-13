# ASCII 3D — craft

Every frame is a real 3D scene (three.js) rendered tiny (about 90 x 96 cells); each cell becomes ONE character: brightness picks from a ramp (` .:-=+*#%@`), object edges become `/ \ | -`, colour follows the object. A CRT layer adds glow, scanlines and glitch cuts. Text that must be read (subtitles, numbers, labels, terminal lines) is drawn **crisp on top**; big titles can be built **out of glyphs**. You write data (`scene.js`) and the script (`captions.js`); the engine draws. `node "$SK" catalog` prints every valid name; `node "$SK" sync --lint` names every mistake with a "did you mean" and a fix.

Good for: 20-60 s hacker / cyber, space and astronomy, computers and data, sci-fi "what if", tech news, channel intros, silent space shorts. **Not for** people, faces, animals, food, cosy topics, fine detail (only about 90 x 96 cells), 16:9. Vertical 9:16 only. No photos, no AI pictures. This look is inspired by terminal / ASCII-art 3D clips; the code here is original.

## 1. Facts and honesty
- Numbers on screen are real or clearly labelled as illustrative. A claim carries a source line: `{ ui: "src", text: "NASA JPL · Voyager mission facts" }` (agency + topic). Put the same in `video.json -> story.fact_notes` and `publish.sources`.
- Names and brands: no real logos, no real people. Space and tech facts only from what you can name (agency, paper, standard). If unsure, leave the number out or say "about".
- The disclosure line in `video.json -> publish.ai_disclosure` stays in the post.

## 2. Script
`captions.js`: shots -> lines `{ t, key, sfx? }`. `t` is the **spoken Thai** (numbers as Thai words: "หกสิบเก้ากิโลไบต์"); the text shown on screen can differ: `SCENE.lines.<key>.cap` (digits, symbols). **A unique `key` per line** (scene times refer to it).
- One shot = one picture = one line, **3-5 s (never under 2.5 s)**, 30-60 Thai characters. **Thai ≈ 14.4 chars/s: a 29 s clip is about 390 characters.** Write to that length; `voice` keeps 14.4 chars/s, so cut words if it comes out long.
- 6-12 shots for 25-50 s. One `[keyword]` per line at most: it turns gold.
- Beats: **hook** with the surprising number (ASCII title) -> what it means (beam / stat) -> how (objects moving, labels) -> the twist number (`stat`, `bars`) -> an end line with an ASCII title or a natural, different closing question each clip (no repeated "comment below").
- Silent film: `SHOTS = []`, every shot in scene.js gets `dur`, `video.json -> mode: "silent"`, then `ascii-3d sync --silent`; drive the picture with `events`, `title`, `ui`.
- Sound: `sfx: "bit_zap@w:<word>"` fires on that word. Terminal-style names: `bit_zap`, `bit_warp`, `bit_boom`, `laser_blast`, `data_burst`, `space_hum` (bed), plus `riser`, `boom`, `whoosh`, `tick` (`ascii-3d sfx --list`). 2-5 per clip. Music mood `dark` (default) or `calm` / `bright`.

## 3. Scene data (`scene.js`)
```js
const SCENE = {
  look: { palette: "green", cell: 12, ramp: "classic", exposure: 1.4 },
  seed: 7,
  hud: { title: "voyager://link" },
  lines: { v1: { cap: [["ยานโวเอเจอร์ 1", "ยานโวเอเจอร์หนึ่ง"], "กำลังจะอยู่ไกลจากโลก"], en: ["Voyager 1", "is about to be"], hi: ["1 วันแสง"] } },
  shots: {
    v1: { set: "space", objects: [{ kind: "probe", id: "probe", pos: [0, 0, 0], spin: [0, 10, 0] }],
      cam: { preset: "orbit", target: "probe", dist: 11, height: 3, angle: 35, speed: 9 },
      title: { text: "1 วันแสง", sub: "ONE LIGHT-DAY FROM EARTH", mode: "ascii", y: 600, at: "@v1:ครบ" } },
  },
};
```
`shots` keys = the shot ids in captions.js, in the same order. `lines` keys = line keys (optional).
- **Scene level:** `look { palette: green|amber|cyan|white|magenta, cell: 10|12|15|18, ramp: classic|soft|binary|blocks, exposure (1.35; 1.6 brighter), cut: glitch|cut|dissolve|flash }` · `seed` · `lift` · `hud { title, right } | false` · `caption { y (1330), size (58), en: true|false, max (22 chars per phrase) }`.
- **`lines.<key>`:** `cap` on-screen phrases in spoken order: `"phrase"` or `["shown", "as spoken"]` · `en` English per phrase (array) or one string · `hi` gold words · `alert: true | "phrase"` red box.
- **Shot fields:** `set` · `setOpt` · `cam` · `objects[]` · `events[]` · `title` · `ui[]` · `rain` (true or 0.1-1: falling glyph rain) · `palette` · `exposure` · `out` (transition to the next shot) · `hud: false` · `subs: false` · `dur` (silent clip).
- **Sets:** `space` (stars follow the camera; `setOpt { warp, dust }`) · `city` (night blocks along -z, road, car lights) · `server-room` (rack corridor, blinking LEDs) · `terrain` (wire mountains, sun) · `tunnel` (rings + data rails) · `grid` (floor grid; stage for objects / bars) · `void` (black; use `rain`). City / server-room / terrain / tunnel without objects fly forward by themselves.
- **Objects** (world units, y up, camera usually at +z looking toward -z): `ship` (hero, raider, shuttle) · `probe` · `station` · `satellite` · `planet { r, land, ring, wire }` · `rocks` · `asteroid` · `cube` · `sphere` · `ring` · `chip` · `server` · `bars { values, labels, colors, height, grow }` (labels crisp over the bars) · `helix` · `atom` · `lock { open }` · `text3d { text, font, size, depth }` · `laser` · `beam { from, to, at, pulses, travel }` · `explosion`. Common: `id` (to aim cameras / events), `pos`, `path [[at, [x,y,z]], ...]`, `move`, `rot`, `spin`, `roll`, `scale`, `color: main|amber|red|cyan|green|magenta|white`, `face`, `at` / `until`.
- **Camera:** `orbit` (default) · `chase` · `front` · `side` · `top` · `flyby` · `dolly { dist -> to }` · `rise` · `fly` · `drift` · `still { pos, look }` · or free `{ from: { pos, look }, to: { ... }, at, dur, ease }`.
- **Events:** `fire` · `explode` · `glitch` · `flash` · `shake` · `show` / `hide`. **Title:** `{ text, sub, mode: ascii|crisp, y, size, font: thai|mono, color, at, until }`. **Overlays `ui[]`:** `stat` (counts up) · `term` (typed terminal) · `label` (callout from a 3D object) · `bar` · `tag` · `src`.
- **Time** (`at`, `until`, path keys): number = seconds from the shot start · `"@key"` · `"@key:word"` (copy the word exactly from the line) · `"@key.end"` · `"end-0.4"` · `"40%"` · suffix `+0.3`. Any number can move: `3` · `[[at, value, ease?], ...]` · `{ from, to, at, dur, ease }`.

## 4. Framing: keep the subject above the subtitles
The picture area is y 250-1290 (HUD above, subtitles from y ≈ 1290 to 1440). The 3D view is the whole frame, so the engine **lifts the view** by the scene option `lift` (0-0.2 of the frame height, default 0.09, per shot `cam.lift`; `0` = the old centred view). The default framing already puts the subject in the middle of the free area.
- **Do not push the subject down.** A positive `offset` y moves it down into the subtitles; a negative one moves it up. Use `offset` only for a nudge of ±3, never to "centre" something.
- Default `dist` frames the target big (about 4 x its radius); for a large object use a bigger `dist` so it does not run under the subtitles; for a small far object bring the camera close instead.
- Text rules: everything in y 250-1520, nothing right of x 960 below y 900 (`sync --lint` checks `title.y` and `ui.y`). HUD bar is y 252-310. Titles and stats above y 1200. Stats and the terminal go at the top (y 330-560) or the side, never over the subject's middle.
- Check with `ascii-3d snapshot` and LOOK at `renders/frames/sheet.jpg`: the subject must sit above the subtitle lane and the top third must not be a blank band.

## 5. Recipes
| beat | data |
| --- | --- |
| hero number as a glyph title | `title: { text: "69 KB", sub: "TOTAL MEMORY", mode: "ascii", at: "@k:หกสิบเก้า" }` |
| dogfight | two `ship`s on `path`s, `cam: { preset: "chase", target: "hero" }`, `events: fire -> explode` |
| hacker break-in | `set: "server-room"` or `void` + `rain: 0.5`, `lock { open: [[0, 0], ["@k:ปลดล็อก", 1]] }`, `term` lines |
| data compare | `set: "grid"`, `bars { values, labels }`, `cam: { preset: "orbit", target: "<id>", dist: 26 }` |
| signal / link | `beam { from: "earth", to: "probe" }` + `stat` |
| big reveal | `flash` event or `out: "flash"`, next shot `void` + ASCII title |

## 6. What looks bad
Two identical pictures in a row (move the camera, add an event, change the set) · more than 3 objects in frame · small far things (they vanish into a few dots) · Thai ASCII titles longer than about 10 characters per line (English up to about 12 letters) · long sentences as ASCII titles (use `mode: "crisp"`) · a subject pushed down behind the subtitles · a stat or terminal over the subject's middle · every shot the same palette change · emoji, glass cards, shake beyond the style's own glitch.

## 7. Variation levers (when the user gave no look)
Palette by mood: green = hacker / security, amber = retro / old computers, cyan = space / sci-fi, magenta = synthwave, white = clean data. Change set, camera preset and the title slot per topic so two clips never look alike. If the user named a look or channel colours, keep exactly that `look` across clips.

## 8. Speed
Render time is dominated by WebGL: `look.cell: 15` or `18` = fewer, bigger glyphs, faster, smaller file. Keep clips <= 60 s. A GPU Mac rendered 29 s of video in about 23 s (see SKILL.md).

## 9. Credits
three.js (MIT), GSAP (standard licence), IBM Plex Sans Thai and JetBrains Mono (SIL OFL 1.1): licence files ship in `template/vendor` and `template/fonts`.
<!-- genhaha:7522acb5ce63 -->
