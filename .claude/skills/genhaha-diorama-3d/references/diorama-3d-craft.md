# Diorama 3D: craft

A toy-scale 3D scene on a small slab, seen from a three-quarter angle. The people have real joints (torso, head, arms, legs), soft light and shadow, then the picture is "printed": snapped to a 64-colour palette with ordered dither and an ink contour (look `pixel`), or kept smooth with ink lines (`toon`, `pixel-toon`). Subtitles and the shot stamp are crisp text on top. Every frame is a pure function of time. `node "$SK" catalog` prints every valid name; `node "$SK" sync` names every mistake with a did-you-mean and a fix.

Good for: 20-40 s funny what-if stories, sports and contests, scenes in a city, a pool or a night market, zombie and adventure pieces played like toys. Not for: charts or lots of numbers, faces that must show subtle emotion (faces are small boxes), realistic pictures, real news.

## 1. Facts and honesty
- The demo stories are fiction. A made-up story is fine; a real claim in the narration needs a source you can name. The picture never shows a real person, brand or logo, and the toy figures never portray a real person.
- `video.json -> publish.ai_disclosure` (AI voice, picture made by code) stays in the post.
- Credits: the post pass, body proportions and joint conventions, stage and camera-fit ideas are adapted from sloemo01/diorama (MIT). `CREDITS.md` and `LICENSE-diorama-sloemo01.txt` stay in the project.

## 2. Script
`captions.js`: shots -> lines `{ t, key }`. `t` is the **spoken Thai** (numbers as Thai words). One shot = one picture = one line, **3-5 s (never under 2.5 s)**, 35-60 Thai characters. Thai is about 14.4 characters per second. 5-8 shots for 20-35 s. One `[keyword]` per line at most (accent colour). Hook in the first line. `key` is unique per line; scene.js uses it to tie an event to a spoken word: `"@k1:ตูม"`.
Beats that work: set the scene (wide) -> one character does the thing (medium) -> a second does it bigger -> the reaction (judges, crowd) -> a deadpan twist (the winner is the rubber duck).

## 3. Scene data (`scene.js`)
ONE statement, plain data, no functions:
```js
const SCENE = {
  set: "pool", palette: "day", mood: "day", look: "pixel",
  glue: ["กระโดดตูม"],                                  // words the subtitle must never split across lines
  cast: { kid: { outfit: "swim", pants: "#3a8ef0", hairStyle: "short", scale: 0.72 } },
  poses: { bow: { j: { torso: [0.8, 0, 0], head: [0.3, 0, 0] }, o: [["torso", 0, 0.05, 3]] } },   // a new pose is data too
  shots: {
    hook: { stamp: "รอบชิง", cam: { preset: "hero", move: "orbit", amount: 14 }, actors: [{ who: "kid", at: [-3.5, 1.8], pose: "cheer" }] },
    kid:  { cam: { tg: [-1.3, 0.8, 0.6], az: 30, el: 14, dist: 15, fov: 22, move: "push", amount: 0.1 },
      actors: [{ who: "kid", at: [-2.3, 0.6, 0.4], path: [[-1.75, 0.6, 0.4]], pose: "ready",
        jump: { at: "@k1:ตูม-0.75", to: [-0.8, 0.6], dur: 0.75, height: 1, pose: "tuck" } }] },   // landing in water = splash + sound
  },
};
```
`shots` is an object keyed by the shot ids of captions.js, in script order (an id is not only digits; do not write `id` inside a shot). Run `node "$SK" sync` after every edit. The full list of keys, props, poses and limits is in `references/scene-schema.json` (or `node "$SK" catalog`).

- **Sets**: `pool` (diving board, lifeguard chair, deck chairs, palms), `street` (shop, road, lamp, car, cones), `market` (three stalls, lanterns, tables, food cart). The scene has one `set`; a shot may switch with its own `set`. The slab is about 11 x 11 m with the centre at [0, 0]; `at: [x, z]` on the ground or `[x, y, z]`. Beyond about 5.5 m from the centre it is clipped at the slab edge.
- **Palettes**: `day` `dusk` `neon` `pastel`. **Moods** (light): `day` `golden` `dusk` `night` `party`. **Looks**: `pixel` (default), `toon`, `pixel-toon`. `quality`: `draft` / `normal` / `high` (drawn at 360 / 540 / 720 px wide, then scaled up).
- **Cast**: `outfit` casual | swim | swimsuit | zombie, `hairStyle` short | cap | bun | messy | long | ponytail | none, colours `skin` `shirt` `pants` `shoes` `hair` `hat` `vest` `apron` `helmet` `goggles` as `"#rrggbb"`, `sleeves`, `belly`, `torn`, `scale` (0.7 = child, 1 = adult).
- **Actors**: `who`, `at`, `yaw` (degrees, 0 faces the default camera), `pose` (a name or `[[time, "pose"], ...]`), `path` + `gait` (`walk` `run` `shamble` `carry` `old` `waddle` `swim`) + `speed`, `jump` (an arc; into the pool it makes a splash and a sound), `hold: { r: "trophy" }` for hand props, `show: [from, to]`.
- **Poses** (28): stand wave hi cheer clap point proud whistle shrug laugh sheepish recoil ready tuck dive starfish tread float lounge sit sitEat sitGround crouch holdUp dance hammer claw flail.
- **Props** (38): each set comes furnished; add with `props: [{ kind: "crate", at: [0.8, 0] }]`, remove with `hide: ["umbrella"]`.
- **FX** (6): `splash` `ripples` `wake` `confetti` `smoke` `sparkle`, e.g. `fx: [{ kind: "confetti", t: "@t1:เป็ดยาง", at: [-0.6, -0.5] }]`.
- **Time specs**: seconds from the shot start, `"@key"` (line start), `"@key:word"` (when that word is spoken), each with `+0.3` / `-0.8`. Tie the jump, the cheer and the confetti to words so they land on the beat.
- **Sound**: you do not place the splash (a jump into water), the confetti pop or the sparkle ding: `sfx` and `render` do it. Extra per shot: `sfx: ["whistle@0.4"]` (names: `node "$SK" sfx --list`, e.g. whistle, crowd, thud, pop, ding, boom, footsteps).

## 4. Camera: framing that works
The frame is tall (9:16) with a narrow lens (fov about 20), so a person is small unless the camera is aimed at them. Measured on the demos:
- `hero` / `wide` / `top` fit the whole slab into the frame: right for the opening shot, but a person is only 60-80 px tall. Use one, then cut closer. Do not tell a whole story from `hero`.
- **Close and medium shots: aim with `tg`, `fov: 22`, `dist` 15-22.** One person in a close shot: `dist` about 22; two people or a jump: 15-17; a group behind a table: 11 with `fov: 24`. The `close` preset (dist 6) and `low` (dist 7) are too near for a moving actor and cut heads or feet. `mid` (dist 13) works for one person standing still.
- The market `hero` shot leaves the vendors tiny. Open on a market with `cam: { tg: [1.2, 0.4, -0.6], az: 30, el: 26, dist: 40, fov: 22, move: "orbit", amount: 12 }`, then cut to `dist` 22 shots aimed at one stall (`tg: [-3.0, 1.0, -2.4]`).
- `tg` is the look-at point in metres [x, y, z]: put `y` at chest height (0.8-1.5) of the person you follow. `az` is the angle around the slab (0 = front), `el` the height angle: 10-26 reads well for people, 55+ is a map.
- Moves: `push` / `pull` (`amount` 0.08-0.18 of the distance), `orbit` (degrees, 10-18), `rise` / `drop`, `pan` (metres), `track` with `follow: "who"`, `to`, `still`, `shake`. A small `push` on each shot keeps it alive; one move per shot.
- **The camera must not sit inside a prop** (a palm, a stall, a car): `sync` and `check` stop with an error naming the prop; fix with `hide: ["name"]` or another `az` / `dist`.
- Actors waiting off-screen give "starts outside the frame" warnings: fine when on purpose. "only about 60 px tall" means the camera is too far for that actor.

## 5. Layout and safe area
Subtitles grow upward from y 1500 (never below 1520). The stamp (a short label, at most 22 characters) sits near the top, below y 250. There is no other text: put words in the script and the stamp. No emoji, no glass cards, no name chips unless the user asks.

## 6. Variety
Palette x mood x look x set: `pool` + `day` + `pixel` is the happy default; `market` + `neon` + `party` for night scenes; `street` + `dusk` for spooky; `pastel` for cute. Change cast colours and hair every clip. Do not reuse the demo cast (kid, uncle, mom, guard, judges) unless asked.

## 7. Known weaknesses (say so when it matters)
- Faces are small boxes (no subtle emotion), hands have no fingers, and a person in the water shows only the upper half (the water is solid).
- In low-camera shots the slab edge at the bottom of the frame is coarse dither.
- A shot over about 6 s feels static; under 2.5 s the picture changes too fast.
- Render speed on the test machine: about 0.8-1.0 s per second of clip with a GPU; software WebGL (`--software`) is 5-20 times slower.

## 8. Music
`render` mixes a free **synthesized** music bed (`video.json -> music.mood`: playful (default) | calm | warm | bright | dark | none, level 0.12 under a voice). It never calls a paid music service. For your own licensed track put it at `assets/music/bgm.wav` (or `.mp3`) and set `music.mood` to `"file"`.
<!-- genhaha:75737766697d -->
