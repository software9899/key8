# Stick2D kit — `stick2d-kit.js` (global `Stick2D`)

SVG + GSAP only (no images, no WebGL, no CDN). Every frame is a pure function of the paused GSAP timeline, so HyperFrames can seek anywhere.
Mouths flap on the real per-character voice timing that `voice` writes to `timing.js` (`window.TTS_TIMING.chars`).
Load order in `index.html`: `gsap.min.js` → `timing.js` → `captions.js` → `motion.js` → `stick2d-kit.js`, then `look.css` + `stick.css`; `<div id="stage">` must exist.

```js
const tl = gsap.timeline({ paused: true });
const M = Motion(tl);                                   // motion.js: at(key) line start · end(key) · atW(key, "word") when a word is spoken · TOTAL · subtitles()
const S = Stick2D(tl, M, { theme: "ink" });             // "ink" = thick black line on grey vignette · "talk" = flat big-head dialogue on teal
const { at, end, atW, TOTAL } = M, { T, O, add, stroke } = S, FLOOR = 1230;   // ink floor 1230 · talk floor 1210
const cam = (t, fx, z = 1, d = 0.6, ease) => S.cam(t, fx, FLOOR - (1300 - 960) / z, z, d, ease);   // feet stay on screen y 1300 (talk: 1210) at any zoom
```

## Characters — `S.char(o)`

```js
const man  = S.char({ x: 380, y: FLOOR, s: 1.0, face: "neutral" });          // ink: white head, black line body, round black fists and feet
const bin  = S.can({ x: 800, y: FLOOR, s: 1.15 });
const blob = S.blob({ layer: bin.slot, x: 0, y: -60, s: 1.15 });              // lives inside the can: tween blob.root y to pop it up
```
Options: `x y` (feet), `s` scale (0.85–1.0 for two people), `skin`, `shirt` (talk), `face`, `flip` (look left), `hair: "einstein"`, `glasses`, `mustache`, `brows: "bushy"`, `layer` (draw inside a layer), `noShadow`, `style: "talk"|"ink"` (mix looks), `lw` line width.
Anything else (a bob haircut, a bow, a cap) = an svg string added to `kid.parts.head` with `add(kid.parts.head, svg)` — head centre is `(0, kid.G.hy)`, radius `kid.G.R`.

| method | what |
| --- | --- |
| `say(key, { gestures, end, offset, gest })` | mouth flaps on the real timing of caption `key` + hand gestures cycle every ~1.15 s; `end` = pose after the line (default `idle`); `gest: false` = mouth only |
| `face(t, name)` | neutral happy grin surprised sad angry smug worried shock think |
| `pose(name or { L: [angle, elbow], R: [angle, elbow] }, t, d = 0.32)` | idle talk1 talk2 talk3 point pointUp shrug hips up hold facepalm fist grab |
| `lean(t, deg, d)` · `head(t, deg, d)` · `hop(t, h, d)` · `wave(t, n, a)` | body tilt · head tilt · a little jump · waving forearm |
| `walk(t0, t1, toX)` | walk to x with swinging legs (legs back together at t1) |
| `sway(t0, t1, amp, per)` | gentle idle head sway — call once per character for the whole clip |
| `hold("R" or "L", svg)` · `hand(side)` | a prop that follows the hand (coordinates relative to the hand) |
| `show(t)` · `hide(t)` | for cutaways where the characters leave the frame |

## Sets, camera, gags

| call | what |
| --- | --- |
| `S.layer(name)` → `<g>` | a set behind the characters (hidden until shown); draw into it with `add(layer, svg)` in world coordinates (1080 × 1920, extend to −400 / 1500 for camera moves) |
| `S.cut(t, from, to, { swipe, color })` | swap sets with a dark diagonal swipe (`swipe: false` = hard cut); `null` = no set |
| `S.cam(t, fx, fy, zoom, d, ease)` | camera: world point (fx, fy) to the screen centre at `zoom`; use the `cam()` helper above so the feet never drop under the subtitle; zoom ≤ 1.4 |
| `S.icon(kind, x, y, t, d, s)` | pop-in icon that floats up: bang quest sweat vein heart zzz |
| `S.title("ข้อความ<em>เน้น</em>", t0, t1)` | big hook title at y ≈ 290, `<em>` yellow (first 3 s only) |
| `S.shake(t, amp, n)` · `S.flash(t, a)` · `S.pop(el, t, cx, cy)` | shake (use rarely) · white flash · pop an element in with a bounce |
| `S.blob({ x, y, s, layer, fill })` → `look(t, dx, dy)` `mood(t, "sad"/"smile")` `wiggle(t, n, a)` | ink extra: round black blob with big eyes |
| `S.can({ x, y, s })` → `lidTo(t, deg)` `bump(t)` `slot` | ink extra: trash can (put a blob in `slot` so it sits inside) |
| `add(parent, svg)` · `stroke(w, col)` · `O(x, y)` · `T` | raw svg helper · stroke attributes in the look's line style · svgOrigin for rotations · theme colours |

## Rules
- Times only from `at / end / atW` (+ small offsets); no `Math.random` / `Date.now`.
- One camera move at a time: end a long move before the next starts (HyperFrames warns `gsap_tween_tail`).
- Dialogue: character variable names = speaker ids (`who` in captions.js); every spoken line gets exactly one `X.say(key)`.
- Subtitle: `M.subtitles()` (karaoke, under the feet). Words that must not break: `window.SUB_GLUE = ["น้ำผึ้ง"]` before it.
<!-- genhaha:381a7fa71147 -->
