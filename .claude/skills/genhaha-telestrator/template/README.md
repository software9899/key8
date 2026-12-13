# Telestrator kit — `tele-kit.js` (global `Tele`)

A still top-down scene drawn in SVG, and an analyst **draws on it** as they speak: hand-drawn neon circles, arrows, dotted trails,
line-of-sight cones, distance rulers, numbered pins, spotlights, a freeze frame and a rubber stamp — like a football replay on TV.
Broadcast chrome is built in: a "REPLAY ▶ 0.25×" bug top-left (y 276–338), a scrubber at y 1470 with keyframe ticks, scanlines,
a vignette and a soft VHS tracking band. SVG + GSAP only (no images, no WebGL, no CDN); every frame is a pure function of the paused
GSAP timeline (hand-drawn wobble comes from a seeded PRNG), so HyperFrames can seek anywhere.

Load order in `index.html`: `gsap.min.js` → `timing.js` → `captions.js` → `motion.js` → `tele-kit.js`, then `look.css` + `tele.css`; `<div id="stage">` must exist.

```js
const tl = gsap.timeline({ paused: true });
const M = Motion(tl);                                   // motion.js: at(key) line start · end(key) · atW(key, "word") when a word is spoken · TOTAL · subtitles()
const { at, end, atW, TOTAL } = M;
const SH = ["hook", "reach", "cat"].map((id) => parseFloat(document.querySelector("#sc-" + id).dataset.start));
const T = Tele(tl, M, { total: TOTAL, cuts: SH });   // cuts → ticks on the scrubber · the frame size comes from #root (T.W, T.H, T.wide, T.AY = screen y the camera focus lands on)
const { add, C, scene } = T;                            // C = colours: yellow #ffe600 · cyan #19e3ff · red #ff3b4f · floor #1d3a42
add(scene, `<rect x="-1600" y="-1600" width="4800" height="4800" fill="${C.floor}"/> …`);   // draw the scene in world coordinates (= screen at zoom 1)
```
Options: `total`, `cuts`, `anchorY` (default 760 in 9:16, 450 in 16:9), `bug` ("REPLAY"), `speed` ("0.25×"), `palette` (override any of `C`).

## Marks — all go into `T.ov` (world space, so they follow the camera); `t` = start time, `d` = draw time; each returns its element

| call | what |
| --- | --- |
| `T.mark(cx, cy, rx, ry, t, { color, w, d, seed })` | hand-drawn circle / ellipse that overshoots a little; same `seed` = same wobble |
| `T.arrow([[x,y],…], t, { color, w, d, head })` | curved arrow through the points (Catmull-Rom), dash-reveal, head pops at the end |
| `T.dots([[x,y],…], t, { color, gap, d, r })` | dotted trajectory, dots pop one by one along the path |
| `T.cone(ox, oy, tx, ty, spreadDeg, t, { color, d })` | line-of-sight cone from an eye to a target |
| `T.ruler(x1, y1, x2, y2, "0.5 ม.", t, { color, d, side })` → `{ line, label }` | distance ruler with end ticks and a label pill (`side` ±1 = which side of the line) |
| `T.pin(n, x, y, t, { color })` | numbered pin that drops in with a bounce (its digit box is ~60 px above `y`) |
| `T.label("text", x, y, t, stay, { color, anchor })` | callout tag, text on a dark pill; `stay` seconds (≥ 90 = until hidden) |
| `T.pulse(cx, cy, r, t, { n, color })` | expanding rings ("this one!") |
| `T.spot(cx, cy, r, t0, t1, { dim })` | spotlight: everything outside the circle dims between t0 and t1 |
| `T.hide(el, t)` · `T.show(el, t)` | remove / bring back a mark (opacity) |
| `T.scl(el, t, d, from, to, cx, cy, ease, yoyo)` · `T.pop(el, t, cx, cy, d, from)` | scale about a point / pop-in — use these, never GSAP `scale` + `svgOrigin` on SVG groups |

## Screen-space effects

| call | what |
| --- | --- |
| `T.cam(t, fx, fy, zoom, d, ease)` | camera: world point (fx, fy) moves to screen (W/2, anchorY) at `zoom` (written as a `matrix()`, exact at any zoom) |
| `T.freeze(t0, t1, "❚❚ FREEZE FRAME")` | freeze frame: cyan tint + a red tag instead of the REPLAY bug, white flash on entry |
| `T.flicker(t0, t1, [0.9, 0.2, …])` | lights flicker (black overlay steps over t0–t1); swap things with `tl.set` on a dark step — keep t1 − t0 ≤ 0.6 s |
| `T.stamp("คดีปิด", t, { x, y, rot, color })` | rubber stamp slams in (lands at t + 0.2 with a shake and a flash) |
| `T.shake(t, amp, n)` · `T.flash(t, a)` | screen shake (rarely) · white flash |
| `T.curve(pts, per)` · `T.rng(seed)` | sampled smooth curve through points · seeded random (use instead of Math.random) |

## Recipes from the demo (`demo/index.html`)
- People seen from above: a `<g transform="translate(x y) rotate(a)">` with shoulders (ellipse), head (circle + hair path), arms as `<line>`s; reach by tweening the line's `x2/y2` attributes (`reach()` in the demo).
- A thing that vanishes in the dark: `T.flicker(t, t + 0.55, FL)` and `tl.set(el, { opacity: 0 }, t + 2 * 0.55 / FL.length)` (a dark step).
- An x-ray look under a table: fade the table and people to 0.1–0.3 opacity, pop paw prints along `T.curve(...)`, trace them with `T.dots`.
- The reveal: `T.cam(t, x, y, 2.0)` on the culprit + `T.spot` + `T.mark(..., { color: C.red })` + `T.stamp("คดีปิด", …)`.

## Rules
- Times only from `at / end / atW` (+ small offsets); marks land on the word that names them (`atW("r1", "คนที่สาม")`). No `Math.random` / `Date.now`.
- Hide the marks of a shot (`T.hide(el, at(next) - 0.05)`) before the next shot: clutter, and pins / labels drift out of the safe area after a zoom.
- Camera: never GSAP `svgOrigin` on big groups (positions drift by hundreds of px at zoom ≥ 2) — `T.cam`, `T.scl`, `T.pop` write matrices themselves. Position things with an outer `<g transform="translate(…)">`, not GSAP `x/y`.
- A `fromTo` whose start state is visible shows up early when the timeline is seeked back — start from `opacity: 0`.
- Pins not above y ≈ 310 on screen (the digit box reaches 60 px higher; the safe line is y 250). The stamp starts at 1.3× (not more) for the same reason.
- Subtitle: `M.subtitles()` (karaoke, from y 1228, 2 rows end ≈ y 1420, above the scrubber). Words that must not break: `window.SUB_GLUE = ["รอยครีม"]` before it.
- Flicker / blackout ≤ 0.6 s (`check` warns on longer dark stretches).

## 16:9 (1920x1080)
`telestrator new <slug> --wide` scaffolds a landscape project (the scene is laid out by hand for each shape; a project cannot switch later). `T.wide` is true; the kit moves the REPLAY / FREEZE chip to top-left (x 96, y 84), the scrubber to y 1036 (under the subtitle), the subtitle to y 852 (60 px, up to 1500 px wide), the camera anchor to y 450 and the stamp default to (960, 420). Draw the scene around `CX = T.W / 2`, `CY = T.AY` in a world about 1920 x 780 above the subtitle; labels are 44 px; no phone safe area: text stays inside x 90-1830, y 60-1000. The demo shows one way to re-flow the same case (table left of centre, the cat on a rug at the right, the trail running sideways).
<!-- genhaha:825b7c875374 -->
