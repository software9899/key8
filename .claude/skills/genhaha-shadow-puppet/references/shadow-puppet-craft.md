# Shadow puppet — craft reference (scene data, puppets, backdrops, recipes)

The picture is **data**: one `const SCENE = { end?, shots: { <shotId>: {...} } }` in `index.html` (local skill) or in `scenes_js` (MCP style). No functions, no `Math.random`, no URLs. Every name is validated; a wrong name shows a red "SCENE data error" card (and `check` prints it) with a "Did you mean" guess and the valid list. Portrait 9:16 only. Subtitles are drawn by the platform / `motion.js` in a band at the top of the cloth (y 262–440, 2 rows max): never put anything of yours there.

## Look
A lit cloth screen (warm amber, brightest at the lamp below), a dark wooden frame with three oil lamps, leather puppets as dark brown silhouettes with PIERCED details (the holes show the lamp and warm up near it), far scenery lighter (low `op`). Puppets pose "on twos" (12 fps) like real jointed leather: stiff, not smooth. Shot changes: a wooden panel slides across the screen. The clip ends with an iris closing on "จบ" (`SCENE.end`, ≤ 12 chars) and the lamps snuffing out. Original puppet designs; the art is code in `engine/sp-art.js`.

## Time values
A number = seconds from the start of the shot. Or tie it to the voice: `"@a1"` line start · `"@a1:ยักษ์"` the moment that word is spoken (copy the word exactly) · `"@a1.end"` · `"end"` · any of them with `+0.3` / `-0.2`. Tracks and `anim` lists must be in time order.

## Shot
`{ layers, cast, fx?, cam?, shake?, zoom? }`
- `layers`: a preset name `"village"` (sea-side temple village, moon) · `"road"` (endless scrolling road, use with a following camera) · `"yard"` (still yard with a fence) · `"river"` (river night: far hut, boat, banyan) — or your own list of layers `{ par, base, op?, period?, items: [[type, x, size?, dy?]] }`. `par` 0..1 = how much the layer moves with the camera (0 fixed sky/moon, 1 foreground), `base` = y of the items' feet (1566 = ground, 0 for the moon with `dy` as height), `op` = opacity (far = 0.4–0.6), `period` = endless scroll width (every item x inside 0..period).
- Scenery types (12): `moon [r, dy]` · `cloud [w, dy]` · `mountains [[w,h]]` · `temple [scale]` · `palm [h]` · `banana [h]` · `bamboo [h]` · `boat [scale]` · `wave [w]` · `fence [w]` · `hut [scale]` · `banyan [h]`.
- `cast`: up to 8 puppets, drawn in array order (last = front). `{ id, who, scale?, face?, x, y?, rot?, sc?, anim }`
  - `who`: `clown` (ตัวตลก, scale 1.8) · `giant` (ยักษ์, 1.1–1.25, huge: only the giant and one more per shot) · `hero` (พระเอก with a sword, 1.5) · `hermit` (ฤๅษี with staff, 1.45) · `monkey` (ลิง, 1.9, comic relief).
  - `face`: 1 looks right, -1 looks left (or a track). `x`: px of the feet centre (screen 64–1016); a number, `{ from, vel }` (px/s, any shot length) or keys `[[t, value, "io"|"in"|"out"], …]`. `y`: offset up/down from the ground (negative = up). `rot`: degrees about the feet (a falling giant: 0 → 92). `sc`: extra scale track.
  - `anim`: one name or `[[t, "pose", rate?], …]`. Poses: `idle walk run scratch shiver roar dance fall lie hold wave clap laugh slash`. `rate` = steps per second (walk 1.4–2.4, run 3.2).
- `cam`: `{ follow: "<cast id>", off: -380 }` (the camera tracks that puppet, `off` px to the left of it; use with `"road"`) or a track of the camera x. Layers with `par` > 0 slide, so the camera needs scenery with depth.
- `zoom`: slow push-in `[from, to]` (default `[1, 1.05]`, `false` = still). Use `[1, 1.12]` on a threat, `[1.06, 1]` pulling back on a relief.
- `shake`: `[[t0, t1, amplitude]]` (amp 4–10; 12 steps/s). One per shock, not the whole clip.
- `fx`: `{ k: "bang", at: "<cast id>", dx, dy, t0, t1 }` an exclamation mark over a head · `{ k: "stars", at, dx, dy, oy?, t0, t1 }` dizzy stars · `{ k: "dust", x, t0, dur }` ground puff (put two a little apart) · `{ k: "rope", x, x2, y }` a rope between two posts (a trip wire).

## Screen map (1080×1920)
Cloth y 220–1640 (x 64–1016). Ground (feet) y 1566. Subtitle band y 262–440, top of the cloth: keep the sky there empty. Puppet heads: clown ≈ 560 tall at scale 1.8; hermit ≈ 700; hero ≈ 570; giant ≈ 800+ (reaches the band: fine, the subtitle outline keeps it readable). Phone safe area: nothing important below y 1520 (the lamps are decoration) or right of x 960 below y 900 (a puppet at x > 960 is partly hidden by the app buttons).

## Recipes
- **Entrance**: x track from off-screen (-200 / 1500) with `"io"`, `walk` anim, switch to `idle`/`scratch` when it arrives, on the spoken word.
- **Threat**: giant enters from the right (face -1) slowly, `roar` on the line end, `zoom [1,1.12]`, one `shake`, a `bang` over the clown who `shiver`s.
- **Chase**: `layers: "road"`, `cam: { follow: "clown", off: -380 }`, clown `{ from: 380, vel: 520 }` + `run`, giant `{ from: 150, vel: 505 }` + `walk` 2.4. Shake 4 for the whole shot.
- **Trip**: `layers: "yard"`, a `rope` fx; clown runs across and jumps over (`y` track up 250 then back), the giant arrives, `fall` on the word, `rot` 0 → 92 with `y` -140, then `lie`; two `dust` puffs just after.
- **Victory**: giant `lie` (x 100, y -140, rot 90), clown `dance` on top (y -245), monkey `clap` on a word, `stars` over the giant.
- **Calm close**: `"river"`, hermit `hold` → `wave`, clown `laugh`, hero `slash` on the closing question.

## Script rules
One idea per shot, 3–5 s, 1–3 lines. Hook in the first line. Put a **space every ≤ 9 Thai characters** inside a line (`"ตัวตลก เดินเล่น ริมวัดตอนค่ำ"`), keep lines ≤ ~24 characters: the platform wraps only at spaces / dictionary words, 2 rows max. Numbers in `say` as Thai words. A different natural closing every clip. Shots shorter than 2.5 s show only a wipe and a pose.

## Avoid
Modern things (phones, cars, screens, charts) · more than 3 characters in one shot (silhouettes merge) · every puppet facing the same way · a static shot longer than 4 s (use `zoom`, a walk or a `shake`) · real people or real private victims · emoji or any text of your own (the subtitles are the only text; `SCENE.end` is the one exception).

## Looks you do not get
Colour, faces with expressions (silhouettes), lip-sync, new puppets (5 only), 16:9, smooth in-between motion (the stiffness is the look).
<!-- genhaha:e7c3f6f7c9d4 -->
