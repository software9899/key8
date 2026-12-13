# Presenter

One presenter, half body, bottom centre (560×790 box, y 1130–1920). The mouth follows the loudness of the final voice track
(`timing.js → envelope`, 30 Hz → closed / half / open with a 2-frame minimum hold, leading the sound by one frame). The pose follows
`pose:` in `captions.js` (held until the next line that sets one); `act: "hop" | "jump" | "shake"` is a one-off move. A slow idle bob and
a blink (built-in only) keep it alive. No AI image service, no network.

## (a) Built-in vector presenter (default)

Generic cartoon person, drawn in code (`presenter.js`). Poses: `neutral`, `point` (raised finger), `open` (palms out), `think` (hand at
chin), `wave`. Colours: `--skin`, `--hair`, `--shirt` in `look.css`. It is nobody's likeness. To add a pose, add one entry to `SVG_POSES`
in `presenter.js` (an SVG snippet of the arms in the 560×790 box) and use its name in `pose:`.

## (b) The user's own PNGs

Put transparent PNGs in `<project>/assets/presenter/` (video.json → `presenter.mode` stays `"auto"`; `"svg"` forces the built-in one back):

| file | meaning |
| --- | --- |
| `neutral-closed.png` + `neutral-open.png` | **required pair**: same pose, mouth shut / mouth open |
| `point-closed.png` + `point-open.png` | optional gesture pair → `pose: "point"` (any pose name works) |
| `wave.png` | a file without `-closed` / `-open` is a still pose (no mouth change; a tiny talking pulse is added) |
| `closed.png`, `open.png` | shortcut for the neutral pair |

- Half body (head to waist), background removed, **every file on the same canvas size** (e.g. 800×1200, aspect ≈ 0.7); the head must not move between the closed and open image of a pair. Only the mouth differs.
- Run `node "$EX" presenter --project <slug>` (also run by `voice` and `render`): it lists the poses it found, warns about a missing `-closed`
  or mismatched sizes, writes `presenter-manifest.js` and the static `<img>` tags in `index.html` (the renderer only ships files it finds in the HTML).
- Mouth open ≈ half the time while speaking looks right. If the user has only one image, name it `neutral.png`: it shows as a still with a talking pulse.
- Make the images however the user likes (photo cut-out, their own drawing, a mascot). Use only a face the user owns or has permission to use. Do not commit or share someone else's photos.
<!-- genhaha:40b37daf5e7d -->
