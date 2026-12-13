# HyperFrames rules (the renderer)

HyperFrames (`npx --yes hyperframes@0.8.153`, Apache-2.0, by HeyGen) opens `index.html` in headless Chrome, seeks the paused GSAP timeline frame by frame and encodes MP4. `free.mjs` pins the version (override with `FS_HYPERFRAMES=hyperframes@x.y.z`). Docs: `npx --yes hyperframes@0.8.153 docs <topic>`.

## Contract

- Root: `<div id="root" data-composition-id="main" data-width="1080" data-height="1920" data-duration="…">`. One paused timeline registered **inline in index.html**: `window.__timelines["main"] = tl; tl.seek(0);` (the engine footer already does it).
- Timed elements = `class="clip"` + `data-start` + `data-duration` (+ `data-track-index`). `free voice` rewrites the numbers of every `<section data-shot>`; do not hand-edit them.
- **Never tween `opacity` / `visibility` of a `.clip` section itself.** The template wraps each section's content in `.scene-inner`, which the engine cross-fades; animate your own children.
- **Deterministic only**: every frame is a pure function of `t`. No `Math.random()` (use `K.prng(seed)` or `M.rnd()`), no `Date.now()`, no `fetch`, no timers, no `requestAnimationFrame`, no `innerHTML` at runtime. Build elements once at load; per-frame code only changes attributes / draws on the canvas.
- **No `<br>`** in text. Use `display:block` spans or separate `.lbl` blocks. Thai: `line-height ≥ 1.3`.
- Don't set a CSS `transform` on an element GSAP also transforms; give the start state in `fromTo`.
- Every `<audio>` needs an `id`; no `crossorigin`. `<video>` only as static elements in the HTML source.
- Named fonts need a local `@font-face` (the template ships Kanit, IBM Plex Sans Thai, Noto Serif Thai, Fraunces, Newsreader in `assets/fonts`, all OFL).
- Images: local files only (`assets/user/<name>.png`), loaded by `<img>` in the HTML; never create images from JavaScript.

## Expected check output

- `nested_structure_needs_subcomposition` warnings for `#stage` and sections — expected in this single-file layout; ignore.
- Contrast warnings at cut instants or on accent words over images — expected; real problems show mid-scene (fix the colours).
- `canvas_content_at_edge` is silenced by `data-layout-allow-overflow` on `#cv`.
- Errors must be 0 before rendering.

## Studio (optional, for the user)

`cd <project> && npx --yes hyperframes@0.8.153 preview` opens a scrubbing preview. Studio may stamp `data-hf-id` attributes into index.html — harmless; re-read the file before editing it.
<!-- genhaha:a1cec595132f -->
