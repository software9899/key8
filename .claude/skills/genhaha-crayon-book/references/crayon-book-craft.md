# Crayon picture book — craft notes (script, pages, pieces, known weaknesses)

One clip = a story told **one picture-book page at a time**. Each page is a sheet of grainy paper with big childlike crayon pictures and a few printed words. Pages turn like a book. Everything is painted live on one canvas from code: no photos, no AI pictures, no emoji, no existing characters, no real faces (a child is a round head with dot eyes).

Good for: bedtime stories, animal tales, easy how-tos for children (brush your teeth, wash your hands), counting 1–10, "this vs that". Not for: charts or real statistics, news, serious or scary topics, characters that must act with complex gestures.

## 1. Script (`captions.js`)
- One chunk = one spoken line = one page. The chunk `key` equals the page id (`s1 s2 …`). Pages are 2.8–5 s (never under 2.5 s), usually ONE line of 25–45 Thai characters.
- Child pace: at most about 11 Thai characters per second (the free edge-tts voice runs near 10.5). Short words, warm tone, a hook on page one, an ending that differs from clip to clip.
- Numbers are written as Thai words in the spoken line. If digits should be printed on the page, use `scene.js → lines.<key>.cap`.
- `[word]` marks one stressed word per line (printed in a stronger crayon colour).
- Fiction is fine for a bedtime tale, but never present made-up facts as real. No real brands, people or characters.

## 2. Page types (`scene.js → shots.<id>.type`)
| type | use it for | main fields |
| --- | --- | --- |
| `title` | the cover of the story | `title` ≤ 24, `sub` ≤ 30, `cast`, `ground`, `border` (stars by default) |
| `story` | picture plus a line of printed words | `cast` (≤ 6), `ground`, `motion` |
| `bigpic` | one picture across the full page | `cast`, `ground`, `focus` for a zoom |
| `compare` | this vs that, two panels side by side | `title`, `left` / `right` `{ label ≤ 14, part or cast, ground, tint }` |
| `count` | counting 1 to 10 | `title`, `part`, `n` 1–10, `from` (second when the first piece appears) |
| `steps` | 2–4 easy steps | `steps[2–4]` `{ label ≤ 18, part }` |
| `bedtime` | a sleepy page: blue wash, twinkling stars, gentle wobble, sleeping character | `cast` |
| `finale` | the last page, with a scalloped border | `title` ≤ 24, `sub`, `cast` |

Do not repeat one type more than twice in a row. Vary `ground`, `motion` and `transition`.

## 3. Scene data (`scene.js`)
One statement: `window.CB_SCENE = { ... }`. Plain data only: no functions, no `=>`, no variables, no `Math.random`.
- **Top level:** `palette` (`classic` crayon box, `pastel`, `bedtime` night blue with white and yellow titles, `autumn`), `motion` / `transition` / `border` (defaults for every page), `seed`, `caption: { show: false }` (hides the printed words everywhere), `lines`.
- **lines.<key>.cap:** the words printed on the page when they differ from the speech (at most 70 characters, `|` starts a new line).
- **Every page:** `type`, `title`, `sub`, `ground` (`plain meadow hills room sea night snow town`), `motion` (`scribble` draws outlines then colours each piece, `wobble` strong line shake, `bounce`, `sticker` white-edged sticker slides in, `zoom` toward `focus`; `zoom` does not work on compare / count / steps), `transition` (how THIS page is entered: `turn` page turn around the spine, `flip` flip up, `slide`, `cut`), `border` (`none dash scallop stars flowers zigzag`), `cast`, `focus` (index of the piece to zoom to), `subs: false` (hide the printed words on this page), `boil` (line shake strength), `palette` (for this page only).
- **cast (≤ 6):** a name or `{ part, x, y, s, flip, c, c2, pose, act, to, at }`. `x` / `y` are fractions of the picture frame (0–1), `s` 0.2–2.5, `c` / `c2` crayon colours, `act` = `still bounce wiggle walk wave sleep float` (`walk` needs `to`), `at` = second when the piece starts to be drawn. Pieces are auto-placed in a row when you give no `x`: **use 4 or fewer, or set `x` and `s` yourself** (5–6 pieces crowd and can fall off the edge).

## 4. The 40 pieces
**animals** rabbit cat dog bear duck bird fish turtle owl elephant · **people** kid kid2 · **nature** tree pine flower bush mushroom · **sky** sun moon cloud star rainbow · **buildings** house tent · **vehicles** car bus boat kite balloon · **food** apple carrot cake cup · **objects** book ball bed umbrella toothbrush gift heart.
Colours: red orange yellow green leaf sky blue purple pink brown tan peach gray white. Poses: `stand wave wave2 up sleep plain face` (kids wave with two poses; `sleep` for animals and kids; `moon` has `face`). `node "$CY" catalog` prints every valid name with the colours each piece accepts.

## 5. Layout and safe area
Frame 1080×1920. All printed text sits inside y 250–1520 and left of x 960 below y 900: title y about 352 (cover 470, finale 690), picture y 260/450–1270, the printed words on a torn paper strip x 96–952 and y about 1300–1472, compare labels y about 1222. Below y 1520 there is only picture (ground). The text is painted on the canvas, so no tool can measure it: look at the contact sheet.

## 6. Sound
Voice: edge-tts (free) or your own provider key. Music: `video.json → music { mood: "warm", level 0.2 }` is a soft lullaby bed; quiet is right. `node "$CY" sfx --list` has `page_turn`, `pop`, `plop`, `sparkle`, `wind_chime`, `chime`: one soft cue per page change or key moment is plenty.

## 7. Known weaknesses (said plainly)
- The lower half of many pages is a big flat ground colour; the scattered flowers help only a little. The night ground is a dense dark green.
- Characters are small compared with the frame (a bear on a bed is about 250 px) and move as a whole (bounce, wiggle, float, breathe): no arm or leg poses, except a child waving with two poses.
- Auto placement of 5 pieces crowds or falls off the edge (an elephant, an umbrella over other things): use 4 or fewer.
- `count`: the second row of stars can sit on the hill line, and the numbers 4–5 sit on dark green with lower contrast. The stars appear at times set by `from`, not read from the words "one two …".
- `steps`: the toothbrush is thin and small when scaled down.
- Mali sets spaces narrow, so "1 2 3 4 5" looks tight. The first ~0.5 s of each page has no printed words (on purpose); the last ~1.4 s of the clip has none either.
- The night wash looks blotchy, closer to velvet than watercolour; the wash is not truly resisted by wax (it is painted first); zoom does not cross-fade the paper grain.
- Not checked on your voice: the demo was timed to a Gemini voice; edge-tts and other speeds change the pace of the pages. The Thai word breaks of the printed words can be wrong: break lines yourself with `|`.
- The owner of the style reported listening to the demo audio and watching its motion on 2026-11-14; nobody has checked the edge-tts voice of this skill or the motion of your clip: look and listen before you post.
<!-- genhaha:9c69e6c2aece -->
