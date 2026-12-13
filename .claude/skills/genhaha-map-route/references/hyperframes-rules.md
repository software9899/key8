# HyperFrames rules (the renderer)

HyperFrames (`npx --yes hyperframes@0.8.153`, Apache-2.0, by HeyGen) opens `index.html` in headless Chrome, seeks the paused GSAP timeline frame by frame and encodes MP4. this skill pins the version (override with `MR_HYPERFRAMES=hyperframes@x.y.z`). Docs: `npx --yes hyperframes@0.8.153 docs <topic>`.

## Contract

- Root: `<div id="root" data-composition-id="main" data-width="1080" data-height="1920" data-duration="…">`. One paused timeline registered **inline in index.html**: `window.__timelines["main"] = tl; tl.seek(0);` (check looks for it there).
- Timed elements = `class="clip"` + `data-start` + `data-duration` (+ `data-track-index`). `route.mjs voice` rewrites these; do not hand-edit the numbers.
- **Never tween `opacity` / `visibility` of a `.clip` itself** — animate a child (the `.lbl` inside a section).
- **Deterministic only**: every frame must be a pure function of `t`. No `Math.random()` (use `hash(i, j)` or `M.rnd()`), no `Date.now()`, no `fetch`, no timers, no `requestAnimationFrame` loops. The WebGL canvas is drawn from `Three3D.clock`, a tween on the timeline that calls `scene(t)` and then renders.
- **No `<br>`** in text — use `<span class="l2">` (display: block) for a second line.
- Don't set a CSS `transform` on an element GSAP also transforms; give initial state in `fromTo`.
- Every `<audio>` needs an `id`; no `crossorigin`. `<video>` only as static elements in the HTML source (videos created from JavaScript render frozen).
- **Map specifics:** `window.__timelines["main"] = tl` is set in a classic `<script>`; the map code is a `<script type="module">` that adds the clock tween afterwards. The satellite layers load asynchronously: index.html registers `window.__hf.buildReady.map` and resolves it after `await MK.ready()` (already in the template; keep it). Three.js and GSAP load from `./vendor` via an import map — no CDN. Build every overlay once at load; `SCENE[shot](t)` only sets values.
- Named fonts need a local `@font-face` (Kanit is in `assets/fonts`, OFL).
- Thai tone marks are tall: `line-height ≥ 1.3` where lines stack.

## Expected check output

- `nested_structure_needs_subcomposition` warnings for `#stage` and sections with labels — expected in this single-file layout; ignore.
- Contrast warnings at cut instants or on accent words over bright sky — expected; real problems show mid-scene (fix with a darker scene or the outline).
- `canvas_content_at_edge` is silenced by `data-layout-allow-overflow` on `#gl` (full-bleed art is intended).
- Errors must be 0 before rendering.

## Studio (optional, for the user)

`cd <project> && npx --yes hyperframes@0.8.153 preview` opens a scrubbing preview. Studio may stamp `data-hf-id` attributes into index.html — harmless; re-read the file before editing it.
<!-- genhaha:915fb0ee0889 -->
