# Layout and style rules

- **Zones** (1080×1920): stage y 230–950 · subtitles y 975–1190 (2 lines max, 54 px) · presenter y 1130–1920. Text only between y 250 and
  y 1520; nothing right of x 960 below y 900 (the phone's buttons). Stage text ≥ 40 px.
- **Editorial, minimal:** dark navy ground, one amber accent (`[brackets]` in subtitles, key numbers), one cool accent for routes / arrows. No emoji,
  no glass cards, no drop-shadow soup, no gradients on text, no hook title card — the first frame is the subject (a diagram already building).
- **Relevant inserts only:** a photo / footage insert must show the thing being said at that moment; never put it over a diagram, map or phone;
  never decorative stock.
- **Map:** plain dark map (`K.map`), person / bike / pin icons, one route animating at a time, labels ≤ 2 words.
- **App UI:** a phone mock (`K.phone`) with the real screen texts, a tap ripple on the button, a toast for the result.
- **Rhythm:** a new composition every 2–4 s (a new `K.…` scene, or a new part appearing); ≥ 1 thing moving at any moment.
- **Presenter:** visible from 0.3 s to the end; pose changes only when the content changes; hide it (`Presenter(tl, { hide: [[a, b]] })`) only
  for a full-width scene such as an insert photo.
- **Speaking rate:** 14.4 Thai chars/s (no spaces) — `voice` tempo-fits it; `video.json → voice.rate` changes it, `null` = natural.
- **Subtitles:** Thai words are cut by the browser's dictionary; add words that must stay whole to `window.SUB_GLUE = [...]` (see index.html).
<!-- genhaha:40b37daf5e7d -->
