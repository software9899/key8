# THIRD-PARTY — files shipped with this skill

| File | What | Licence | Checked how |
|---|---|---|---|
| `fonts/Kanit-ExtraBold.ttf`, `fonts/Kanit-SemiBold.ttf` | all text: titles, numbers, labels, subtitles (unmodified TTF, copied from `library/fonts`) | SIL Open Font License 1.1 — "Copyright 2020 The Kanit Project Authors (https://github.com/cadsondemak/kanit)" | **name table read** for both files on 2026-11-12 (IDs 0, 13, 14: copyright line above, "licensed under the SIL Open Font License, Version 1.1") · `fonts/OFL-Kanit.txt` shipped = that copyright line + the standard OFL 1.1 text (the standard OFL text) |
| `vendor/gsap.min.js` | GSAP 3.14.2 timeline (the clock tween only) | GreenSock standard "no charge" licence (same file every other template here ships) | header of the file |
| HyperFrames 0.8.153 | renderer, not bundled (`npx`) | Apache-2.0 | not re-checked |

Everything else (`sp-lib.js` textures and ink sets, `sp-art.js` — all 47 parts, `sp-kit.js`, `sp-validate.js`, `sp.css`) is written for this repo. No images, icon fonts, logos or emoji are used; the workbench, paper fibres, ink mottle and halftone tiles are generated in code at page load.
Style grammar after the LemoLab style prompts (MIT) bundled in sarpstar/cinecode — the spec was used as a visual grammar only; no code or artwork from it is included.
<!-- genhaha:5a664efb1cf8 -->
