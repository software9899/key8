# Troubleshooting — cinematic-wall

## Data
- Every error from `sync` / `check` names the item ("cluster guns item gun (photo)"), what is wrong and a "did you mean". Fix the name; `node "$SK" catalog` lists every key, type, colour, look and the time syntax.
- `time "e2@คำ": "คำ" is not in line e2`: the word must be written exactly as in the subtitle text of that line (without the `[ ]`), not as it is spoken in `say`.
- `photo file not found`: put the file in `assets/photos/` (or `photos get … --as <name>`) and use `src: "assets/photos/<name>.jpg"`.
- `country "…" not in the map data (did you mean …)`: map regions use the Natural Earth English names ("United States of America", "Dem. Rep. Congo", "Czechia"). Places are `[lat, lon]` (latitude first).
- scene.js must be ONE statement `const SCENE = { … }`: no functions, no `=>`, no comments that contain code.

## Picture
- Something is half under the subtitle or cut at the frame edge: the automatic camera frames each line's hero plus what is already shown in that cluster. Move the extra item closer to its cluster centre, or write `shots` for that line (`{ at: "e5", on: "gun", zoom: 0.55 }`; smaller zoom = wider).
- The camera skims across the board at close range: two clusters that follow each other in the story are far apart. Reorder `clusters` in story order, or put the closing text in the last cluster.
- An empty board for a second: the hero appears late in its line (`at` on a late word). That is normal anticipation; if it is too long, anchor the item earlier (`"e3+0.3"`).
- A photo looks soft: the source is small (Commons often has 450–900 px). Use a bigger version (`photos search`, open the file's page) or show it smaller (`w: 1800`).
- Thai on the board: every item can carry Thai; long Thai labels on `marker` should stay short (the label grows to the side).

## Speed
- Render: about 1.3–2 s per second of clip on a laptop (measured 31.8 s for a 23.7 s clip on Apple silicon, HyperFrames render only). No GPU needed (2D canvas). A busy machine is slower; fast camera moves draw up to 5 sub-frames for motion blur.

## Voice
- edge-tts is free and unofficial: if it fails ("No audio was received"), wait a minute and run `voice` again once; cached lines are reused. Still failing: a Pro key (`references/ai-providers.md`) or a silent clip (`new --silent`).
- After any script change: `voice` again, then `sync` (word-anchored times follow the new voice).
<!-- genhaha:88aa269c9c45 -->
