# Kit API (what index.html can use)

`bp new` copies the kit next to `index.html`: `motion.js` (timeline helpers + karaoke subtitles), `svg-kit.js` (`K`, SVG scenes and the per-frame clock), `free-kit.js` (`F`, canvas and lucide icons), `icons.js`, `look.css`, `vendor/gsap.min.js`, fonts in `assets/fonts`. The demo (`bp new x --demo`) is the best example; the skeleton has the same structure with placeholders.

## Page structure

- One `<section id="sc-<shot>" class="clip" data-shot="<shot>" data-start data-duration data-track-index="1|2">` per shot in `captions.js` (same order, alternate track 1 / 2). `bp voice` rewrites `data-start` / `data-duration`; never hand-edit them.
- Everything inside a section is plain HTML with absolute positions in px: `.lbl` (label, starts hidden), `.mk > .rl` (text-rise mask), `.tag` (pill), `.box` (flat card, hairline border), `.rule` (accent bar), `.nb` (big Latin numeral), `<img class="asset">` (the user's files). Define your own classes in the `<style>` block and start animated ones at `opacity: 0`.
- Not allowed in sections: `<script> <iframe> <video> <audio> <br>`, inline event handlers, remote URLs. Use separate blocks instead of `<br>`.
- Reserved ids: `root stage svg cv grain captions vo`; avoid ids starting `cap-`.

## Brand tokens (`body.theme-free` in the `<style>`)

`--bg --fg --muted --accent --card --line --font --font-head --font-latin --sub-top --sub-color --sub-shadow`. Light page → dark subtitles with a light halo (`--sub-color: #1b1a17; --sub-shadow: rgba(246,242,234,.92)`); dark page → white subtitles and a dark shadow. Thai text needs `line-height ≥ 1.3`; mask heights must include it.

## Time and motion (from `Motion(tl)`)

- Times: `at("key")` line start · `end("key")` · `atW("key", "word")` when that word is spoken (the word must be an exact substring of `t`, brackets removed) · `S("shot")` / `D("shot")` section start / duration.
- Helpers: `reveal(sel, t, d)` rise + fade · `pop` · `slam` (avoid in this style: too loud) · `hide(sel, t)` · `punch` · `count(sel, from, to, t, d, decimals, suffix)` · `meter` / `bar` (progress bars) · `parallax(sel, {scale:[1,1.06]}, t, d)` slow move on a photo · `wipe(sel, t, d)` left-to-right reveal · `drawOn(sel, t, d)` SVG stroke draws itself.
- Any GSAP call on the timeline: `tl.fromTo(sel, {…}, {…, duration, ease}, t)`. Never tween a `.clip` section's own opacity or visibility; animate its children.
- Local helpers in the demo: `rise(sel, t)` (text slides up in its mask), `grow(sel, w, t)` (rule draws), `out("shot", t)` (fade a scene's children as the next starts).
- Subtitles: `M.subtitles({ avTop: null })` once at the end; `window.SUB_GLUE = ["ต่อคิว"]` keeps a phrase on one line.
- Per-frame drawing (`SCENE[shot](t, u)`): `F.clear()` first, then `X` (canvas 2D, 1080×1920): `X.fillStyle = ACCENT; X.beginPath(); X.arc(x, y, r, 0, 6.2832); X.fill();`. Clear the canvas in every shot that does not draw. Helpers `ease clamp lerp` come from `K`; write `ramp(t, a, b)` as in the demo.
- Icons: `F.icon(K.g(parent), "map-pin", x, y, size, color, strokeWidth)` for lucide names in `F.icons` (arrow-down banknote building-2 map-pin motorbike person plane shield train-front …) — only inside an SVG scene built once with `K.scene`; the editorial look rarely needs them.

## Determinism (HyperFrames renders frame by frame)

Everything is a pure function of `t`: no `Math.random` (use `K.prng(seed)`), no `Date.now`, timers, `fetch`, `requestAnimationFrame`, no images loaded from the internet. Build elements once; never create elements per frame.

## Images from the user

`bp import <file> --name logo|<name>` → `assets/user/<name>.<ext>` and `assets/user/manifest.json`. Place with `<img class="asset" id="logo" src="assets/user/logo.png" style="left:80px;top:290px;width:110px">` (width only). Animate: `reveal("#logo", t, 0.5)`, slow push `tl.to("#photo", { scale: 1.06, duration: D("shot"), ease: "none" }, S("shot"))`, rounded corners via CSS `border-radius`. Never recolour (`filter`, `mix-blend-mode`), stretch or crop a logo.

## Limits

index.html ≤ ~60 KB of markup + script; fonts and GSAP are local; render ≈ real time or faster for this style (the 28 s demo renders in ~20 s on an Apple-silicon Mac).
<!-- genhaha:5d28f9f8c6b9 -->
