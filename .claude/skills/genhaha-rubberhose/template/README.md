# Rubber-hose kit — `hose-kit.js` (global `Hose`)

1930s cartoon on cream paper: noodle (bezier) limbs with no joints, white gloves, pie-cut eyes, toothy grins, everything bouncing on a ~0.5 s beat,
plus the old-film layer: line boil (8 fps), film grain (new every 1/12 s, `#hgrain`), seeded scratches and specks, flicker, vignette, iris-out.
SVG + GSAP only (no images, no WebGL, no CDN, no `Math.random` / `Date`), so every frame is a pure function of the paused timeline and HyperFrames can seek anywhere.
The man is an original design (white round face, black nightcap, bow tie) — do not copy anyone's characters.

Load order in `index.html`: `gsap.min.js` → `timing.js` → `captions.js` → `motion.js` → `hose-kit.js`, then `look.css` + `hose.css`; `<div id="stage">` must exist (the kit builds an `<svg>` in it). `<body class="theme-hose">`.

```js
const tl = gsap.timeline({ paused: true });
const M = Motion(tl);                                    // motion.js: at(key) line start · end(key) · atW(key, "word") when a word is spoken · subtitles()
const S = Hose(tl, M, { seed: 7 });                      // seed = where scratches / specks fall · boil: 7 (line wobble px) · grain: 0.5 (opacity) · palette: {…}
const { at, end, atW } = M, W = S.world, P = S.P, st = S.stroke, O = S.O;
const TOT = parseFloat(document.querySelector("#root").dataset.duration);
```

## The man — `S.char(o)`

```js
const man = S.char({ x: 540, y: 1250, s: 1.15, noLegs: true, noShadow: true });   // x, y = feet; noLegs = sitting in bed (draw the blanket over him AFTER)
```
Options: `x y s`, `noLegs`, `noShadow`, `cap: false`, `tie: false`, `flip: true` (look left), `rest` (start pose), `layer`.

| method | what |
| --- | --- |
| `faceTo(t, name)` | sleep grin shock angry cross sigh happy dizzy smug worry tender smirk pleased · also `eyes(t, n)` / `mouth(t, n)` |
| `pose(name, t, d = 0.3, ease)` | both arms: rest chest hold raise up swingBack swingFwd point fist wave pinch cheer flop stretch (left arm mirrored) |
| `arms[1].to(t, d, { rel: [dx, dy] \| abs: [x, y], b1, b2, rot }, ease)` | one arm (`arms[1]` = right, `arms[0]` = left); `b1 b2` bend the noodle, `rot` turns the glove; `P(dx, dy, b1, b2, rot)` builds one; `S.POSES.rest`, `S.mirror(p)` |
| `say(key, { rest, gest })` | mouth flaps on the real per-character voice timing of line `key` (two mouth shapes); `gest: ["wave", "rest"]` cycles poses every 1 s |
| `bounceBeat(t0, t1, period = 0.5, amt = 0.035)` | the whole body squashes on the beat, the cap bobble flops on the off-beat — call it over every calm stretch |
| `take(t, face = "shock")` | double-take: body stretches, eyes pop, jaw drops, elastic settle |
| `lean(t, deg, d)` · `tilt(t, deg, d)` · `squash(t, amt, d)` · `hop(t, h, d)` | body lean · head tilt · squash-and-stretch · little jump |
| `walk(t0, t1, toX, step = 0.4)` | noodle-leg walk (needs legs; less tested) |
| `hold("R" or "L", svg)` → `<g>` | a prop in the glove (coordinates relative to the hand, handle pointing up at rot 0); hide/show it with `tl.set(g, { opacity })` |
| `pt(x, y)` | a point in the man's own units → world (no lean / bounce), e.g. `man.pt(0, -470)` = head centre |
| `show(t)` · `hide(t)` | for cutaways |

## The mosquito — `S.bug(o)` (faces right)

```js
const bug = S.bug({ x: 1400, y: 300, s: 1.0 });
bug.fly([[0, 1400, 300], [at("w1"), 930, 650, -8], …]);   // waypoints [t, x, y, rot?] in TIME ORDER (smooth flight)
bug.buzz(t0, t1); bug.flip(t, -1); bug.faceTo(t, "smug"); bug.proboscis(t, 0.2, "out" | "down" | "in"); bug.scale(t, 0.5); bug.squash(t);
```
Keep it ≥ 0.4 of its size (a phone shows it small) — zoom the camera in for close-ups instead. It must not cover the man's eyes or mouth.

## Camera, cuts, gags

| call | what |
| --- | --- |
| `S.cam(t, fx, fy, zoom, d, ease)` | world point (fx, fy) to the screen centre; `d = 0` = instant jump (use behind an iris). Calls in TIME ORDER. Wide shots: the demo's `wide(t, fx, zoom, d)` keeps the bed above the subtitle |
| `S.cut(t, { type: "iris" \| "swipe" \| "cut", cx, cy })` | scene change: the iris closes on (cx, cy) ending at t, opens again (jump the camera / swap things at t) |
| `S.iris(t, cx, cy, d, "close" \| "open")` | the classic iris-out at the end: `S.iris(TOT - 0.9, x, y, 0.8, "close")` |
| `S.icon(kind, x, y, t, d, s)` | pop-in icon that floats up: bang quest sweat star zzz heart sting |
| `S.smear(t, "M… Q…", { w, dur })` | motion-smear arc for swings and fly-bys |
| `S.shake(t, amp, n)` · `S.flash(t, a)` | screen shake (hits only) · white flash |
| `S.pop(el, t, cx, cy)` · `S.squash(el, t, amt, d, ox, oy)` · `S.beat(el, t0, t1, ox, oy, { amt, rot, period })` | pop in · squash a prop · any prop bounces on the beat (clock, moon, lamp) |
| `S.add(parent, svg)` → `<g>` · `S.stroke(w, col)` · `S.O(x, y)` · `S.T` | raw svg (world coordinates; extend sets to −900 … 1980 for camera moves) · ink stroke attributes · svgOrigin · colours (paper ink tint shade warm) |

## Rules (learned the hard way)
- **Time order.** Every limb, the camera and the bug remember "where am I now" at build time: write each one's tweens top to bottom in time order. The kit prints a `hose:` warning (shown by `check`) when you do not.
- **Never move AND rotate/scale one group** (GSAP re-derives `svgOrigin` as it moves and the pivot drifts by hundreds of px when scale ≠ 1). Outer group: x, y only. Inner group: rotation / scale only. The kit's parts are built this way — do the same for props that fly and spin (the demo's planks).
- The camera tweens the world's `transform` attribute as a `matrix()` string — never GSAP transforms or onUpdate proxies on `#world`.
- `tl.set` with an svgOrigin shifts the origin: jump the camera with `S.cam(t, …, 0)` (a 1 ms tween).
- The film grain is `#hgrain`; never add an element with id `grain`.
- Props simple, thick black outlines, white fills (slipper, racket, mallet, tiny pillow in the demo). No emoji, no glass, no gradients beyond the paper glow.
- Subtitle: `M.subtitles()` (karaoke, from y 1320, 2 rows max). Words that must not break: `window.SUB_GLUE = ["ตัวเดียว"]` before it.
<!-- genhaha:71f0edee535c -->
