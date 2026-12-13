# Art direction (pixel look v4) + pixel.js API

## The look

- One `<canvas id="px" width="180" height="320">` scaled ×6 to 1080×1920 with `image-rendering: pixelated`. Canvas pixel (x, y) = screen (6x, 6y).
- **Two pixel sizes**: planets, props, effects on the fine grid; characters chunky with `s: 2` (each cell 2×2).
- **4–5 tones per object**, never one flat colour: `P.tones(c)` → `{ hi, base, sh, deep, line }` (highlights warmer, shadows cooler). Base + shade side + 1-px highlight + darker outline.
- **Composition**: horizon `GY = 208` (65 %), characters stand on it (`KY = GY + 8` = feet), subtitles sit on the flat ground below (`--sub-top: 1290px`). Upper part = sky / space / a room with ONE clear subject. **No empty top half**: fill it with the world (sun, clouds, skyline) or an instrument (gauge, counter, spectrum).
- **Full-bleed environments** (sky gradient + clouds, sea, soil cross-section, planet surface, nebula, a navy "infographic room"), not small props on empty navy. Big subjects.
- **Always moving**: secondary motion (twinkle, drift, bob, orbit), something new at least every second, slow push-ins by animating sizes/positions in code.
- **Cut every 2–4 s**: a new composition per line or per keyword; 0.15 s `P.dither` dissolve between beats (already in the template's clock).
- **The subject is the hero, no characters by default.** Every beat shows the thing being explained, big and *doing* something (light travels, molecules scatter, the sun sinks, a bar fills). An observer becomes an object: a big pixel eye, a camera, a window, a rocket. Life comes from the world (drifting clouds, waves, birds, boats, stars).
- **Characters only on request** (`video.json → "characters": true`): `P.kid` (small astronaut, antenna blinks while the narrator talks via `talk(t)`) or `P.person`, acting in the beat — looking up, pointing, walking, reacting (`eyes: "wide"`).
- **Attach props to what they belong to**: compute anchors from the object's own geometry (a beam ends where the eye is), never place by eye.
- **Show, don't tag**: no text that restates the picture. ≤ 1 HTML label per beat, usually a number (`≈ 6 เท่า`). Keep numbers out of the art (beside a bar, under a ruler) and check them in a snapshot.
- Palette: dark navy space `#0a0f24`, cream text `#f3ead6`, accent orange/amber `#f4b434`; day sky `#2a6ad0 → #b8e0fa`, grass `#4f9a4c`, navy room `#1c2457`.

## Scene pattern (index.html)

```js
const BEATS = [ [0, "hookSun"], [B("a1", "แต่ท้องฟ้า"), "hookSky"], [B("a2"), "hookQ"], … ];   // times from the voice
const SCENE = {
  hookSun(t, u) { /* t = clip time, u = seconds since this beat started */ P.clear("#05081a"); P.stars(t); sun(146, 112, 16 + u, t); beam(…, ramp(t, 0.2, 1.4)); },
};
Pixel.clock(tl, TOTAL, (t) => { /* picks the beat, calls SCENE[id](t, u), dithers the first 0.15 s */ });
```

- Animate with `ramp(t, a, b)` (smoothstep 0→1), `lerp`, `Math.sin(t * k)`; seed variation with `hash(i, j)` (0–1). Land actions on keywords: `ramp(t, B("b2", "สีฟ้า") - 0.2, B("b2", "สีฟ้า") + 0.3)`.
- Labels: `<div class="lbl mid num" id="c-l" style="top: 300px"><span class="acc">≈ 6</span> เท่า</div>` inside its section; `slam("#c-l", t)` and `hide("#c-l", B(nextKey) - 0.15)`. Classes: `.lbl.big` (96 px, hook), `.lbl.mid` (76 px), `.acc` accent, `.l2` second line.
- Test a new prop quickly: `pw frames --at <t>` and Read the JPG.

## pixel.js API (P = Pixel("#px"); colours are hex strings or palette keys from P.C)

Basics
- `P.clear(c)`, `P.px(x, y, c)`, `P.rect(x, y, w, h, c)`, `P.line(x0, y0, x1, y1, c, dash)`, `P.disc(cx, cy, r, c)`, `P.odisc(cx, cy, r, c, outline)`
- `P.ring(cx, cy, r, c, th = 1, a0 = -π, a1 = π, ry = r)` — arcs and ellipses; `P.dots(cx, cy, r, c, step, ry, phase)` dotted circle; `P.dotted(x0, y0, x1, y1, c, gap)`
- `P.gradient([[y, c], [y, c], …])` dithered vertical sky; `P.checker(x, y, w, h, c, level)`, `P.dither(u, c)` dissolve (u 0→1)
- `P.speckle(x, y, w, h, [colours], density, seed)` texture; `P.panel(x, y, w, h, fill, edge)` rounded diagram box
- `P.clipCircle(cx, cy, r, fn)`, `P.clipRect(x, y, w, h, fn)` — draw `fn()` clipped (portholes, insets)
- `P.tilt(deg, zoom)` camera rotate/zoom (call `P.tilt(0)` every frame first — the template does), `P.iris(f, cx, cy)` iris wipe
- `P.tones(c)` → `{ hi, base, sh, deep, line }`; `P.col(key)` resolves palette keys

Worlds
- `P.stars(t, { zoom, cx, cy })` twinkling star field
- `P.ground(yTop, { c, seed, amp, hill })` hill line + noisy soil from `tones(c)`
- `P.cloud2(x, y, w, c)` shaded cloud; `P.cloud(x, y, w, c, c2)` flat cloud; `P.drops(t, { n, c, speed })` rain
- `P.ball(cx, cy, r, base, { light: [lx, ly], surf, rim, outline })` shaded sphere; `P.planet(cx, cy, r, "earth" | "mars" | "moon" | "sun", t)`
- `P.blackHole(cx, cy, r, t, { disk, tilt, spin })`, `P.earth(cx, cy, R, rot)`, `P.orbit(cx, cy, r, a, c, { ry, trail })`
- `P.rocket(x, yBottom, t, { flame, s, angle })`, `P.dome(cx, yBottom, r)`, `P.bubble(x, y, w, h)` thought bubble

Characters (only when `"characters": true`)
- `P.kid(x, yFeet, t, o)` the mascot (astronaut helmet) · `P.person(x, yFeet, t, o)` a person. Options: `s` (scale, 2 default; 3–7 for close-ups), `eyes` (`open | blink | look | wide | up | closed | dizzy`), `pose` (`stand | walk | hold | armsUp`), `phase` (walk cycle, e.g. `t * 6`), `flip`, `angle` (radians, rotates around the feet), `tall`, `talk`, `helmet`, `shirt`, `pants`, `hair`, `skin`, `mono` (single-colour body diagram). Returns the height in px.
- `P.mascot(x, y, s, t, { eyes, talk, arm })` older small astronaut sprite.

Infographics
- `P.cells(x, yBottom, n, filled, c, { w, h, gap })` segmented bar; `P.bar(x, y, v, maxW, c, h)`
- `P.chevrons(cx, y, n, t, c, { dir, w, th, gap, speed })` animated arrows
- `P.clockFace(cx, cy, r, angle, { face, rim, hand })`, `P.heart`, `P.bone`, `P.spine`
- `P.subGuard(y0, h)` darkens the subtitle band only when it is bright/busy (skip on grass; it leaves a dither band)
<!-- genhaha:54f65d2889b8 -->
