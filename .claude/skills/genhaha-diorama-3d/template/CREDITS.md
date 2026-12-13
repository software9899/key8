# CREDITS: diorama-3d

## sloemo01/diorama (MIT, v5.7.0)
https://github.com/sloemo01/diorama - Copyright (c) 2026 Nehal Kanak / Sloemo01 - the full licence text is in `LICENSE-diorama-sloemo01.txt`.

Code and ideas adapted (rewritten for three r169 and a seeked HyperFrames timeline; each adapted file starts with an "Adapted from sloemo01/diorama (MIT)" line):

| Our file | What we took | What is ours |
|---|---|---|
| `diorama-post.mjs` | post-pass structure: coverage gather, gamma, grade, rim-suppressed luma ink, edge-gated 8x8 Bayer dither, weighted 64-colour palette snap with a lighter tie-break | sky-gradient "paper" and glow, filmic tone curve, alpha-step silhouette ink, swappable palettes, calmer wall dither, toon mode |
| `diorama-cast.mjs`, poses in `diorama-data.mjs` | body proportions, lathe torso / pelvis profiles, joint fillers, joint sign conventions | rig code, outfits, tilt, data-pose evaluator, gaits, every pose written as data |
| `diorama-stage.mjs` | stage / slab ideas: keyed scalar curve, contact shadows glued to the figures, soft sun shadow sized to the slab, clip planes on the slab edge | slab with strata sides and a pool hole, sets from data, moods, camera apply |
| `diorama-camera.mjs` | camera fit: fit-distance solve on fit points with fill margins | portrait 9:16 fit, presets and moves from data, the camera-inside-a-prop guard |
| `diorama-fx.mjs` | splash and wake effects (droplet burst, foam disc, expanding rings, foam trail), rewritten | closed form in time, water column, confetti, smoke, sparkle |
| `diorama-toon.mjs` | the stroked-toon ramp and the pixel-stroke idea (4-step ramp, toon replaces the pixel post) | material swap and our own post-pass ink |
| per-actor QA strip idea (research tool, not shipped in the skill's scripts) | one close camera on one actor, N frames, "every frame identical = frozen" | runs through HyperFrames snapshot |

Not used: their characters, example scenes, media, education / inspection UI, SKILL.md text.

## Ours
three-kit v2 (`three-kit.mjs`, `pixel-tiles.mjs`), `motion.js` + `look.css` (Thai karaoke subtitles), `diorama-lint.mjs` and `diorama-boot.mjs` (data check, red error card), safe-area layout, the HyperFrames timeline, all props, sets, palettes, poses and the example stories.

## Other third-party files
- `fonts/Kanit-ExtraBold.ttf`, `fonts/Kanit-Bold.ttf`: Kanit, SIL Open Font License 1.1 (`fonts/OFL-Kanit.txt`).
- `vendor/three/`: three.js r169, MIT (`vendor/three/LICENSE`).
- `vendor/gsap.min.js`: GSAP 3.14.2, GreenSock standard "no charge" licence (header of the file; https://gsap.com/standard-license).
<!-- genhaha:75737766697d -->
