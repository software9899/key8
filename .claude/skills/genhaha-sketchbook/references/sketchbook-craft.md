# Sketchbook craft — storybook narration drawn as sepia ink on old paper (16:9 and 9:16)

Every shot is a **page that is drawn stroke by stroke** (SVG `stroke-dashoffset`) on aged paper: grain, stains, a fold crease, a torn edge, a dark vignette. Lines wobble like a hand (a "boil" filter re-seeded 6x per second), sepia wash sits slightly off the lines, one accent colour (default terracotta `#a63d24`) marks bells, scarves, circles and the word being spoken. People are ink figures. No AI pictures, no emoji, no real people; the picture is code, so the cost is $0.

## The two shapes
| | 16:9 (default) | 9:16 |
|---|---|---|
| Size | 1920x1080 | 1080x1920 |
| Layout | the page is the picture; captions on a paper strip at y ~834 | a feathered, slightly ragged picture window (default x 50 y 130 w 980 h 1120) at the top, the caption block under it (y 1292-1520) |
| Camera | the whole 1920x1080 world | crops the same world through the window (z = 1 shows 980 x 1120 px of it) |
| Safe area | x 90-1830, y 60-1000 | y 250-1520, nothing right of x 960 below y 900 |
| Captions | 2 rows max, 62 -> 38 px | 2 rows at 66-56 px, 3 rows only for long lines |

`node "$SB" new my-tale --aspect 9:16` (or `16:9`); `node "$SB" aspect 9:16` switches an existing project. **The same SCENE and captions render in both.** The world is always 1920x1080 pixels. In 9:16 you frame it with data, not code:
- `shot.tallCam` / `shot.wideCam`: camera keys used only in that shape (fall back to `shot.cam`). 9:16 sees a 980 px wide slice at z 1: pan along a village with `tallCam: [{ t: 0, at: [600, 560] }, { t: "end", at: [1260, 560] }]`, or zoom (`z: 0.92` shows more, 1.2 less).
- `item.tall` / `item.wide`: option overrides merged over the item in that shape: `{ x: 1170 }`, `{ s: 1.4 }`, `{ hide: true }`, `{ pts: [...] }`.
- `item.only: "tall" | "wide"`: the item exists in one shape only.
- `SCENE.window = { x, y, w, h }` (9:16 picture window), `SCENE.windowSoft` (edge blur, default 9).
Keep the subject inside x ±490 of the camera centre for 9:16 (z 1). Always LOOK at a snapshot in each shape you ship. In 9:16, transitions (ink blot, page turn, wash, scribble) run inside the window only.

## Files in a project
`index.html` (SCENE = the picture), `captions.js` (the script), `video.json`, `timing.js` (written by `voice`), `look.css`, `engine/` (never edit), `vendor/gsap.min.js`, `assets/fonts` (Mali, SIL OFL). Nothing loads from the internet.

## Script (captions.js)
One chunk per spoken line, grouped by shot id: `{ t: "…", key: "a1", sfx, pause, say, sub }`. Rules: Thai about 14.4 characters per second (`voice` sets the tempo and prints the result); spaces between meaning groups (a phrase is kept whole in the subtitle); numbers as words; unique `key`; `[word]` shows a word in the accent colour; `say` = what the voice reads when it differs from the text; `pause` = seconds of silence before the line. Shots are 3-6 s, 12-15 shots for 45-60 s. Beat sheet for a tale: place, rule, object, stranger, doubt, storm, plea, the thing that happens, help, meaning, a closing line (different and natural each time, no stock "comment below").

## Time strings (anywhere a time is accepted: t0, t1, move, door, ring, act, cam t, events)
seconds from the shot start (`1.2`), `"@a1"` (the line starts), `"@a1:ประตู"` (that word is spoken), `"@a1.end"`, `"@a1+0.3"`, `"end"`, `"end-0.5"`. A wrong key or a word that is not in the line is a named error.

## SCENE
```js
const SCENE = { accent: "#a63d24", shots: [
  { shot: "village", trans: "turn", transAt: [0.5, 0.4], transDur: 0.5,
    cam: [{ t: 0, at: [960, 540], z: 1.0 }, { t: "end", at: [960, 550], z: 1.06, ease: "inOut" }],
    tallCam: [...], events: [{ type: "shake", t: "@f1:ลมแรง", amp: 8 }, { type: "flash", t: "@f1:ลมแรง", amp: 0.6 }],
    items: [ { type: "sky", kind: "day", h: 640, sun: [1540, 240, 54], clouds: 3, birds: 3, tall: { sun: [1290, 250, 54] } }, ... ] } ] };
Sketch(tl, M, SCENE);
```
`SCENE.shots` must be in the same order as the `<section>` list. Items draw back to front. Common item options: `x y s rot flip` (houses, trees, people: x,y = bottom centre), `t0 t1` (appear / disappear), `draw` (seconds to draw on), `in: "draw"|"fade"|"pop"|"none"`, `out: "fade"|"none"`, `move: { to: x | [x,y], t0, t1, ease }`, `fixed: true` (screen-fixed), `clip: [x,y,w,h]`, `seed`, `tall`, `wide`, `only`.
`trans` (how a page is entered): `cut | blot` (ink floods, use `transAt`) `| turn` (page turn) `| wash` (fade through paper) `| scribble` (pencil zig-zag). `events`: `shake` (amp, dur) and `flash` (amp, dur). `drift: n` makes a slow camera sway.

## Item catalog (names are validated)
- Scenery: `sky` (`kind` day dusk night storm dawn; `sun [x,y,r]`, `moon [x,y,r]`, `clouds`, `birds`, `stars`, `h`), `hills` (`y h amp color`), `ground` (`y h tufts stones color`), `river` (`y h flow rows`).
- Buildings: `house` (stilt house: `w h st roof door lit bell window`; `door` = 0 closed … 1 open or `{ from, to, t0, t1 }`; `bell: true | { ring: time, phase, s }`), `bell` (big bell: `size ring beam`), `door` (`w h open lit`), `room` (interior: `x0 x1 y0 floorY shelfX shelfY matX`), `fence` (`n gap h`), `boat` (`lantern awning`), `tree` (`kind` palm banana round; `h lean`).
- People: `person` (`kind` villager villagerF elder elderF child stranger; `act: [[time, pose], …]` poses stand walk hunch hunchwalk hold wave point cheer sit; `holds` lantern bowl blanket umbrella; `mood` worry o; `move`, `flip`, `s` about 1.5-2.2), `crowd` (`from: [[x,y],…]` doors, `to: [x,y]`, `n stagger dur spread depth s`).
- Effects: `rain` (`n len slant speed ramp w op x0 x1 y0 y1`), `ripples` (`x y w h n period`), `glow` (`r op color flicker`), `lantern` (`s cord glow`), `tone` (full-page colour wash for dusk / night / storm: `color op`), `scribble` (pencil shading: `w h`), `rings` (sound waves: `r0 r1 n period`).
- Marks and writing: `mark` (`kind` circle underline arrow x q bang spark heart; `w h lw color`), `line` (a pen line / rope: `pts`, `sag`, `w`), `text` (handwritten, written left to right: `text size anchor color`).
Add your own: `SK.def("name", (o, H, g) => (lt, P, abs) => {}, { draw: 1.2 })` in a script tag after `engine/sk-art.js` (see the header of `engine/sk-kit.js`). Names are then validated too.

## Sound
Synthesized, no samples: `node "$SB" sfx --list`. Folk-tale set: `wind_chime temple_bell rain_heavy wind_trees crowd page_turn creak footsteps footsteps_grass thunder heartbeat`; cue on a line with `sfx: "creak@0.2"` or `"wind_chime@w:เล็กๆ"` or `["rain_heavy", "thunder@2.2"]`; `|L`/`|R` pan, `*1.6` gain. `video.json → music { mood: warm|calm|dark|bright|playful|none, level 0.12 }`; `sfx { scene_cut: "page_turn" }` puts a page sound on every cut. Beds (`rain_heavy`, `wind_trees`) run to the end of the clip: start them on the line where the weather begins and keep them quiet.

## Look rules (editorial, no slop)
Sepia and paper only plus the one accent; no emoji, no glass cards, no neon; no real people, brands or faces; text on screen only as handwritten `text` or captions, inside the safe area; camera moves slow (z 1.0 -> 1.06); one idea per page; at most one shake per clip, on the shock beat. Every pixel is a function of time (no `Math.random`, `Date.now`, `requestAnimationFrame`; use the seeded `seed` options).

## Folk tales and history
A story that is clearly invented ("นิทานแต่งใหม่") is labelled so in `publish.ai_disclosure` and the post. For a real folk tale, legend or historical event: state facts only when you are confident, say "ตามตำนาน / เล่ากันว่า" for oral tradition, never present invented history as fact, put every claim you could not verify in `video.json → story.fact_notes` and in your reply to the user, and list sources in `publish.sources`.

## Lessons
- Draw time: big scenery 0.5-1.0 s (fast), houses and people 1.0-1.5 s; `draw` longer than the shot is never finished.
- Put the camera move in the data, not in the item positions: a 0.06 push-in is enough.
- For 9:16, a wide village is a pan; a close subject is a centred composition with `tall` overrides. Check both frames of a pan (start and end).
- Dark pages: add `{ type: "tone", color: "#4b3a28", op: 0.55 }` after the scenery and `glow` items after the tone so windows stay warm.
- Captions never need to be in SCENE: `M.subtitles()` draws them (Mali, ink, the spoken word turns accent).
<!-- genhaha:0569d641f1cf -->
