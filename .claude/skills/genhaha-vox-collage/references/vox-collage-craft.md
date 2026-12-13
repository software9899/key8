# Vox collage craft — an explainer written as data (local skill)

Every shot is a paper-collage poster built from code: torn-edge paper pieces with offset shadows, tape, halftone dots, newspaper clippings, stamps, code-drawn icons and a headline where each word sits on its own tilted paper chip. The **real-photo cut-outs** (made with your image model, see `ai-providers.md`) are the heroes; the engine never touches their colours. Everything else is paper.
Good for: "why does…", myth-busters, how-it-works, timelines, short facts of 25–60 s. Not for: dense charts, long narrated stories with characters, 16:9.
Ideas (beat map, hook in 3 s, two shots per beat, camera rhythm, theme presets) are inspired by Advibly's "Vox explainer" skill; the code and every picture here are original.

Workflow: `new` → `captions.js` + `scene.js` → pictures (`image`, `cut`) → `voice` → `check` → `snapshot` (Read `renders/frames/sheet.jpg`) → `cover` → `render`.

## 1. Beat map → shots
- Arcs: `myth_buster` (fact → common belief → what is wrong → what holds), `how_it_works`, `pas` (problem → agitate → solve), `timeline`, `man_in_hole`.
- Shot 1 lands in under 3 s and carries the headline with the payoff or the surprising fact. Never spend it on setup.
- One beat = a wide shot with the big headline, then a detail cut-in without it; the spoken line may span both. 3-5 s per picture, never under 2.5 s, rarely over 7 s.
- Camera rhythm: no two adjacent shots share a move. `static` is the payoff. Example: `push_in · pan · pull_out · parallax · push_in · tilt · static`.
- Big moves (`build:"assemble"`, confetti, shake) only on the hook, the reveal and the close.

## 2. `scene.js`
```js
window.VX_SCENE = { theme: "american-retro", shots: [
  { id: "hook", dur: 4, bg: 0, cam: "push_in", build: "assemble", items: [
    { k: "paper", shape: "burst", w: 1000, h: 1000, x: 540, y: 960, color: "b", layer: "bg" },
    { k: "photo", cut: true, src: "assets/img/cup-cut.png", w: 700, h: 700, x: 540, y: 1010, rot: -3, layer: "mid", motion: "sway" },
    { k: "head", text: "กาแฟ|ไม่ได้ให้พลังงาน", size: 116, x: 540, y: 560, anim: "slam", at: 0.5, layer: "fg" },
  ], events: [{ at: 1.0, do: "confetti", x: 540, y: 1000, n: 40 }] },
] };
```
Shot ids = the `id`s in `captions.js` (and the `<section data-shot>` list in `index.html`, which `voice` rewrites).

| `k` | fields |
| --- | --- |
| `head` | `text` ("`|`" = new line, a space = a new chip), `size` (≈ 94–130), `chips:[colour tokens]`, `w` (max 880) |
| `paper` | `shape` rect circle blob hex burst star arrow tag socket · `w h color text size tc edge border` |
| `photo` | `src w h` · `cut:true` for a baked sticker from `cut`; without it a rectangular photo gets a torn white border · `tape` 0-2 · `dots` (halftone overlay) |
| `icon` | `name` cup moon sun brain bolt clock bed battery lock key magnifier check cross question heart drop bulb star bell chart zzz molecule eye shield ban wave arrowup arrowdown · `size color ic chip` |
| `halftone` `news` `tape` `stamp` | halftone dots (`dir` r l u d c) · newspaper sheet · tape strip · stamp text |
| all | `id x y rot s layer(bg/mid/fg) z at out anim motion amp color` |
| `anim` | pop slam drop slide-l/r/u/d flip fade assemble none |
| `motion` | bob sway flutter pulse spin float none |
| `events` | `shake` `confetti` `move` `hide` `show` `pulse` `wiggle` `flash` `color` |

Time strings (`at`, `out`, events): a number = seconds from the shot start · `"@key"` line start · `"@key:word"` the moment that word is spoken · `"@key.end"` · `"end"` · add `+0.3` / `-0.2`. A word that is not in the line is a named error.
Colours: tokens `a b c d paper ink white bg` (they follow the theme) or `#hex`. Shot `bg`: an index into the theme's backgrounds, a token or a hex. Shot extras: `deco` rays|dots|stripes|none, `enter` cut|slide|slide-up, `camAmt`.

## 3. Layout rules
- Headline in the upper half (y 450–600). **Nothing important below y 1330** when the clip has subtitles (the subtitle lane is y ≈ 1330–1500).
- Headline width: the engine estimates Thai text width from a table, not the browser. If a word overflows, lower `size` or split into two chips. A camera `push_in` scales everything up to ≈ 1.12: keep margins.
- One idea per shot; 3–6 items; a photo needs room (≈ 500–750 px). Reuse one cut-out across shots with a new size / rotation.
- Entry animations (`pop`, `slam`) overshoot for a few frames; `safe` ignores a single-sample overshoot (use `--strict` to count it).

## 4. Pictures (the part that costs money)
1. Decide the 6–12 hero subjects from the shot list. Reuse. Show the user the list before generating.
2. `node "$VX" image --prompt "a white ceramic coffee cup on a saucer, gentle steam, three-quarter view" --name cup --transparent` (OpenAI gpt-image; `--quality low` default, `medium` for a hero or a person). English, one subject, no text or logos, no real people. The tool wraps your prompt with "isolated subject, transparent background, no shadow, no props".
3. Read `assets/gen/cup.png`. Reject: cropped subject, text or logo in the picture, a second object, a messy edge. Reword once; do not loop.
4. `node "$VX" cut cup` → `assets/img/cup-cut.png` (white die-cut border + flat shadow baked in with ffmpeg) and the `scene.js` line to paste (w/h are half size).
5. Own or web photos (jpg/png): put them in `assets/img/` and use `{ k:"photo", src:"assets/img/x.jpg", w, h }`; a rectangular photo gets the torn white border by itself. Record licence and credit (CC BY needs credit in the post). For a die-cut look, remove the background first, then `cut`.
6. No pictures at all: icons + paper pieces (the demo). Say it is flatter.

## 5. Recipes
- **Myth-buster hook:** `burst` + hero photo + 2-line `head` + `stamp` ("ความจริง"), `anim:"slam"`, confetti at 1.0 s.
- **Build-up:** a big photo (brain, clock) + 4–6 small `icon`s popping in 0.4 s apart + an `arrowup`.
- **Swap / block:** three `socket` pieces, a `circle` token dropping in, a `hex` token sliding in and replacing it (`move` events), then a `ban` icon and `shake`.
- **Payoff:** `cam:"static"`, a calm `blob` background, one photo dropping in (`anim:"drop"`), a closing `tag` line.

## 6. Cost and speed
Drawn-only clip: $0. Photo cut-outs: your image provider's price per picture (OpenAI low ≈ $0.004 per picture is an estimate; check the provider). Render ≈ 1.3 s of work per clip second; the engine is flat SVG with no filter / blend / mask so HyperFrames can capture it fast.
<!-- genhaha:529e22854d2a -->
