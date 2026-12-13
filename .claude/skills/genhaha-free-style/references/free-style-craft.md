# Free style craft — deriving a look and building it

The free style has no look of its own. Claude is the art director: read the brief, decide the look in five lines, then build every shot to that look.
The starter page (`template/index.html`, copied into each project) is only a neutral scaffold: sections per shot, timeline helpers, karaoke subtitles, safe-area guard.

## 1. Read the brief, write a 5-line art direction (for yourself)

Gather from everything the user gave: the prompt, earlier messages, images they describe or attach, brand files (logo, brand guide, website text), documents.

| source | take from it |
| --- | --- |
| prompt | subject, audience, tone (calm, playful, premium, urgent), length, language, must-say lines, call to action |
| reference image / screenshot | 2–3 colours + a background (sample them by eye), type feel (geometric sans, humanist, serif, mono), layout (centred, left-aligned editorial, grid, full-bleed photo), how much empty space, corner radius, line weight |
| brand files | exact brand hex colours, nearest available font, the logo file, the wording and claims |
| documents / data | the facts, numbers, names for the script; never invent a number; say in the reply if something is unverified |

Then write:

1. **palette** — bg, fg, muted, accent, optional accent2, line colour (`--bg --fg --muted --accent --accent2 --line` in `body.theme-free`)
2. **fonts** — head and body, from the shipped set (section 3)
3. **layout system** — left margin (90 px is a good default), where the title sits, one numeral/label style, corner radius, stroke weight
4. **motion** — ease, speed, how things enter (fade + 30 px rise, slam, wipe), how shots change (crossfade 0.2 s, hard cut, dip)
5. **image use** — which user images go where, how they are framed

No direction at all: warm off-white background, near-black text, one strong accent, big type, lots of space. Never emoji, glass cards, gradients everywhere or stock-infographic clutter.
Keep the five lines identical in every shot. A look is consistency: the same margin, the same numeral style, the same accent used for the same job.

## 2. Three ready palettes (starting points, adjust to the brief)

| name | bg | fg | muted | accent | accent2 | line | feel |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Soft magazine | `#f1ebe0` | `#2b2622` | `#8a8176` | `#c2562f` | `#7f9470` | `#d8cfbf` | warm paper, terracotta, sage; lifestyle, tips, food, home |
| Ink and signal | `#10151f` | `#f3efe6` | `#9aa3b2` | `#ffb547` | `#5ec4b6` | `#2a3445` | dark navy, amber; tech, finance, night news, product launch |
| Clean daylight | `#ffffff` | `#111418` | `#6b7380` | `#2b59c3` | `#e2572b` | `#e3e6ea` | white, cobalt; corporate, education, SaaS, announcements |

Rules of thumb: one accent carries meaning (numbers, keywords, rules); contrast text to bg at least 4.5:1 (the check reports it); light bg means dark subtitles (`--sub-color`, `--sub-shadow` = bg colour), dark bg means white subtitles.

## 3. Fonts and pairings (all shipped in `assets/fonts`, SIL OFL)

| family | use | notes |
| --- | --- | --- |
| Kanit (400–800) | geometric sans, Thai + Latin; punchy headlines, brand promos | default |
| IBM Plex Sans Thai (400/600/700) | calm, corporate, subtitles and body | easy to read at 50 px |
| Noto Serif Thai | editorial Thai serif headlines | weight 700–800 for titles; variable font |
| Fraunces | Latin display serif; numerals (`01`, `26°`, prices) in light 300 at 200+ px | variable font, Latin only |
| Newsreader | Latin text serif; English headlines and pull quotes | variable font, Latin only |

Pairings: **Noto Serif Thai (head) + IBM Plex Sans Thai (body/subs) + Fraunces numerals** for magazine; **Kanit 800 + IBM Plex Sans Thai** for bold brand/tech; **Kanit + Newsreader** for English-led premium; **Kanit only** for kinetic type.
Declare with `--font` / `--font-head` in the theme tokens. Thai text needs `line-height ≥ 1.3`. A font the brand uses that is not shipped: pick the nearest shipped family; do not download fonts the user has not licensed.

## 4. Motion rules

- One idea per shot, one main motion per element. Enter with a fade plus a 30 px rise (`tl.fromTo(sel, {opacity:0, y:30}, {opacity:1, y:0, duration:.6, ease:"power3.out"}, t)`), or `slam` for one hero word. Not both on the same element.
- Time everything from the voice: `at("key")` (line start), `atW("key","word")` (word spoken), `S("shot")` (shot start), `end("key")`. Never hard-code seconds except for the first 0.1–0.7 s of the hook.
- Frame 0 is designed (title already entering by 0.2 s). A change of picture inside the first 3 s. Hold a layout 2–4 s, then change.
- Stagger lists by 0.12–0.2 s; count numbers up with `count(sel, from, to, t, d)`; draw rules with `width: 0 → N`.
- Soft eases for calm looks (`power2.out`, `power3.out`, `sine.inOut`); `back.out(2)` only for playful or promo looks. No shake except for impact.
- Between shots: 0.2 s crossfade (default), hard cut (`M.scenes({crossfade: 0.01})`) for punchy, or dip to bg (`CUT_DIP = 0.35`).
- The subtitle band (y 1290–1450) stays calm: no text, no busy detail, contrast with the subtitle colour.
- Sound: a soft swish on cuts is automatic; `soft_pop` / `soft_ding` on 3–5 key words at most. Music default none; a track the user owns can go in `assets/music/bgm.wav` with `music.mood: "file"`.

## 5. Building blocks (what the page already gives you)

- HTML labels: `.lbl` (+ `.big .sm .ctr .wrap`), `.tag` pill, `.box` card, `.rule`, `.eyebrow`, `.acc / .acc2`. Restyle them in the page's `<style>`; add your own classes starting at `opacity: 0`.
- Helpers: `pop slam reveal hide punch shake count flash`, `F.split("#title")` (per-letter spans for Latin or short Thai words).
- SVG kit `K` (`K.scene(id, bg)` then draw into `s.cam` / `s.hud`, `K.icon`) and **lucide icons** `F.icon(parent, name, x, y, size, color, width)`: arrow-down banknote bed-double building-2 dna droplets factory flask-conical landmark map-pin motorbike mountain person plane ruler scroll-text shield train-front trending-down vote waves wind.
- Canvas 2D `X` (1080×1920) cleared by `F.clear()` at the start of each `SCENE[shot](t, u)` that draws: thin line art drawn with a progress `p = ease(clamp(u/dur))` (arcs by end angle, parts fading in staggered). The sample clip draws a gauge, a plug, a bulb, an air-conditioner and a fridge this way in about 15 lines each.
- Per-shot code: `SCENE[shot](t, u)` is called every frame. Only change attributes or draw; never create elements there.

## 6. Placing the user's images

Copy the file to `<project>/assets/user/<name>.png` (PNG, JPEG or WebP; convert HEIC/SVG/PDF first, e.g. `ffmpeg -i in.heic out.png` or `sips -s format png`). Check its pixel size (`ffprobe -v error -show_entries stream=width,height -of csv=p=0 file`) and keep the aspect ratio.

```html
<img class="asset" id="logo" src="assets/user/logo.png" style="left:390px;top:300px;width:300px">
```
```js
pop("#logo", at("b1"));                       // or tl.fromTo("#logo", {opacity:0, scale:.92}, {opacity:1, scale:1, duration:.6}, t)
tl.fromTo("#photo", {scale:1}, {scale:1.06, duration:D("deal"), ease:"none"}, S("deal"));   // slow push-in
```

- **Logo**: never recolour, distort or add effects; clear space of at least a quarter of its width; top-centre or top-left on the hook and again on the last shot. A light logo on a light bg means switching the bg of that shot, not editing the logo.
- **Product / place photo**: a rounded card (`border-radius: 24px`, thin line, soft shadow only if the look is soft), or full-bleed with the subject between y 250 and y 1250; a slow push-in (scale 1 → 1.06) over the shot.
- **Screenshot of an app**: put it in a plain phone-shaped frame (rounded rect, thin border); never fake UI.
- **People**: only the user's own photos of themselves or people who agreed; never faces of private individuals for accusing or shaming content. Real photos of the owner are not committed anywhere.
- **Reference-only images** (a mood board, a competitor's look): look at them, match palette/type/layout in code, do not put them in the video.
- Text over a photo needs a scrim (a flat `rgba` bg-colour layer at 55–70 %) or a calm region of the photo; check the frame.

## 7. Safe area and checks

- Text only in y 250–1520 and never right of x 960 below y 900. Subtitles at y ≈ 1290–1450. `free check` fails on both.
- Look at frames before rendering: `free frames --project <dir>` (contact sheet in `renders/frames/sheet.jpg`), at the hook (0.8 s), the middle of every shot and the end.
- Typical problems: art collides with a label (move the art down or shrink it), empty band between art and subtitles (centre the art around y 800–1150), accent used on three different jobs (one job only), two fonts that fight (stick to the pairing), text on photo without a scrim.

## 8. Recipes

- **Kinetic type**: one big word per line slammed on `atW`; `F.split` for Latin words; hold each 0.6–1.2 s.
- **Editorial tips list (the sample clip)**: top progress bar of N segments, big serif numeral `01`, a one-line serif title, one line-art drawing, a fraction of the sentence in the subtitles. Same layout for every tip; the picture changes.
- **Product hero**: user photo in a rounded card with a slow push-in, price `.tag` popping on the word, logo on the last shot.
- **Stat counter**: `.lbl.num` at 240+ px with `count()`, a `.rule` drawing in beneath, a one-line caption.
- **Logo sting**: logo `pop`, an accent ring drawn on the canvas around it, tagline revealed after.
- **Announcement / event**: date big in Fraunces, place in Plex small caps with letter spacing, one rule, QR or URL only if the user gave it.
<!-- genhaha:a1cec595132f -->
