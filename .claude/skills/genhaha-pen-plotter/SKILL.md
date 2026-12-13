---
name: genhaha-pen-plotter
description: ทำคลิปอธิบายแนวตั้ง 9:16 ที่ "เครื่องพล็อตเตอร์วาดทุกภาพสดๆ ทีละเส้น" บนกระดาษครีม เส้นขอบก่อนแล้วแรเงาไขว้ ตัวหนังสือไทยปากกาเขียนเป็นเส้น กราฟแท่ง/เส้น/วงกลม ไอคอน 70 แบบ ภาพเริ่มวาดตรงคำที่พูด เลือกได้ว่าเห็นเครื่องทั้งตัว เห็นแค่ปากกา หรือไม่เห็นเครื่อง (machine full/pen/none) เหมาะกับวิทย์ ประวัติ ตัวเลข "ทำไม…" ซับคาราโอเกะ เสียงพากย์ไทยฟรี (edge-tts) เพลงและเสียงประกอบจากโค้ด ฟรี ทำงานบนคอมของคุณใน Claude Code ไม่ต้องมี API key. English: make a vertical 9:16 explainer where a pen plotter draws every picture live, line by line (hatch fills, plotted Thai text, charts, 70 icons, drawing starts on the spoken word; show the whole machine, only the pen, or no machine), karaoke subtitles, free edge-tts voice, synthesized music. Free, runs locally, no API key.
---
<!-- genhaha:8a088b49e74b -->
# Pen plotter — a plotter draws the explainer live (runs locally, free)

## วิธีใช้ (สำหรับผู้ใช้ — Claude ข้ามส่วนนี้ได้)

**ทำอะไรได้:** ทำคลิปแนวตั้ง 20–60 วินาที ที่ภาพทุกภาพถูกวาดสดๆ ด้วยปากกาพล็อตเตอร์ ทีละเส้นบนกระดาษครีม มีคานโลหะกับหัวปากกาวิ่งตามเส้นที่กำลังวาด เส้นขอบก่อนแล้วแรเงา ตัวหนังสือไทยเป็นเส้นโครงที่ปากกาเขียน มีกราฟ ไอคอน 70 แบบ ลูกศร เส้นวัดขนาด ภาพเริ่มวาดตรงคำที่พูดพอดี เหมาะกับคลิปความรู้ วิทย์ ประวัติ ตัวเลขน่าสนใจ "ทำไม…" ฟรีสำหรับทุกคน ไม่ต้องมี key ภาพทั้งหมดวาดจากโค้ด ไม่มีภาพ AI ไม่มีค่าใช้จ่าย อยากเห็นเครื่องทั้งตัว เห็นแค่ปากกา หรือไม่เห็นเครื่องเลยก็เลือกได้

**ต้องมีอะไร:** Claude Code บนคอม (Mac, Windows หรือ Linux) พร้อม Node.js 22+, ffmpeg, Python กับ edge-tts (หรือ uv) และ Chrome หรือ Edge (ตัวใดตัวหนึ่ง) และต่ออินเทอร์เน็ตได้ตอนสร้างเสียงพากย์กับครั้งแรกที่ใช้ HyperFrames (GSAP ฟอนต์ IBM Plex Sans Thai และตัวอ่านฟอนต์มากับสกิลแล้ว) ถ้าเครื่องไม่มี Chrome ให้รัน `pen-plotter chrome` ใช้บน claude.ai เว็บไม่ได้ เพราะต้องเรนเดอร์บนเครื่องของคุณ

**ติดตั้ง:** แตก zip ลงโฟลเดอร์สกิล เช่น `mkdir -p ~/.claude/skills && unzip -o ~/Downloads/genhaha-pen-plotter.zip -d ~/.claude/skills/` แล้วเปิด Claude Code ใหม่ พิมพ์ `/skills` จะเห็นสกิลนี้ ครั้งแรกบอก Claude ว่า “เช็กเครื่องให้หน่อย” (รันคำสั่ง doctor)

**พิมพ์สั่งอย่างไร:** เช่น
- “ทำคลิป 30 วินาที สไตล์ปากกาพล็อตเตอร์ เรื่องทำไมหอไอเฟลสูงขึ้นในหน้าร้อน”
- “ทำคลิปปากกาพล็อตเตอร์ เรื่องแบตเตอรี่มือถือเสื่อมเพราะอะไร ไม่ต้องมีรูปเครื่อง เห็นแค่ปากกา”
- “ทำคลิปพล็อตเตอร์เรื่องเงินเฟ้อ ใช้กระดาษกริด ปากกาน้ำเงิน ไม่ต้องเห็นเครื่อง เส้นโผล่มาเฉยๆ”
- “แก้คลิปเมื่อกี้ ให้ฉากที่สามมีกราฟแท่ง แล้วเรนเดอร์ใหม่”

**ได้อะไรกลับมา:** MP4 1080×1920 พร้อมเสียงพากย์ เพลง และเสียงประกอบ ไฟล์ซับ SRT และสรุปงาน (มีบรรทัดแจ้งว่าใช้เสียง AI ให้แปะในโพสต์) อยู่ใน `./videos/<วันที่>_<ชื่อ>/renders/` เฟรมแรกของคลิปคือภาพปก

**เสียงให้ดีขึ้น (ไม่บังคับ):** ใช้เสียงฟรี edge-tts ได้เลย ถ้าอยากได้เสียงธรรมชาติขึ้น ใส่ key ของ Gemini, ElevenLabs, OpenAI หรือ Cloudflare ได้ ดู `references/ai-providers.md` (key อยู่ในเครื่องคุณเท่านั้น ห้ามพิมพ์ในแชต) ถ้าไม่มี key หรือเรียกไม่สำเร็จ จะใช้แบบฟรีให้อัตโนมัติ

**ถ้าติดปัญหา:** รัน doctor ซ้ำ หรือดู `references/troubleshooting.md`

You write the script (`captions.js`) and the picture data (`scene.js`: paper, pens, shots, items; plain data, no engine code); `scripts/pen-plotter.mjs` does validation, voice, timing, sound, snapshots, cover, SRT and render. Everything is free and stays on the user's machine. This skill is free for everyone (no account, no key, no payment). Cost per clip: $0. No AI images, no downloaded models, no CDN at render time (the kit, GSAP, opentype.js and IBM Plex Sans Thai are bundled; the font is SIL OFL, opentype.js MIT, see `template/THIRD-PARTY.md`).

```bash
PPL="<this skill's folder>/scripts/pen-plotter.mjs"    # e.g. ~/.claude/skills/genhaha-pen-plotter/scripts/pen-plotter.mjs (quote it)
node "$PPL" doctor                                     # Node 22+, ffmpeg, bundled kit, Chrome, HyperFrames, edge-tts
```
If `doctor` shows something missing, tell the user the exact install line it printed and wait. Every command takes `--project <dir>` (default: current directory).

## Look
- Canvas 1080×1920 (9:16 only), one 2D canvas painted as a pure function of time (no GPU, no filter, no blend-mode), GSAP clock. Cream paper with fibres, printed border and registration marks; each shot is a new sheet that slides up (paper feed), or `sheet: "keep"` keeps drawing on the same sheet.
- Every item is plotted stroke by stroke by one pen: it travels, lands (a small ink blob), draws, lifts. Outline first, then hatch / cross-hatch fill clipped to the shape; slight wobble; translucent ink. Thai text is plotted letter outlines (IBM Plex Sans Thai Bold), big titles hatched.
- **Machine option** in `scene.js`: `machine: "full"` (default: aluminium gantry rail + head with a coloured pen cap), `machine: "pen"` (only the pen moves over the paper), `machine: "none"` (no machine at all, the lines just appear as if being written). **When the user asks for no machine, only the pen, or just the drawing effect, set `pen` or `none`.**
- Pens: black red blue green orange purple brown. Papers: cream grid dots white kraft. 70 icons, marks (arrow, measure, ring, underline, particles…), charts (bars, linechart, pie, timeline, axes), free `path`, plotted `text`.
- Subtitles: bold Thai at the bottom (y about 1410), karaoke-style, keyword in gold, digits shown through `lines.<key>.cap`. Phone safe area: text only inside y 250–1520, nothing right of x 960 below y 900 (plotted text best in y 260–1320; the subtitle owns y 1360–1500).
- Never: emoji, glass cards, camera shake, letter-spaced Thai, photos or AI pictures, real people or brands, an empty sheet (every shot has a hero picture).

## Step 0 — ask the user first (once)
Ask **once**, in one short friendly message in the user's language; skip what is already answered; "ตามสะดวก" = defaults.
1. **The topic** — something with a real number, cause and effect, or history that a drawing can show; 2. **Length** (default 30 s) and language (Thai default); 3. **Look**: paper (cream default) and pen colour, and **how much of the machine to show** (whole plotter by default, only the pen, or none). Narrated Thai by default (edge-tts voice, free).

## Steps
1. **Brief** — topic, language (`th` default), length, paper / pen, machine. 5–10 shots of 3–5 s. Facts only when sure; list every number with where it comes from (`video.json → story.fact_notes`, `publish.sources`). Never invent statistics.
2. **Craft** — read `references/pen-plotter-craft.md` (script rules, every drawing / mark / chart, time specs, layout, a worked demo). A new clip = rewrite `captions.js` and `scene.js`; never `pp-*.js`.
3. **Scaffold** — `node "$PPL" new <slug> --title "…" [--blank] [--lang en] [--silent]` → `./videos/<date>_<slug>/` with the working 27 s demo to edit (`--blank` = 2 shots; `--silent` = no voice).
4. **Script** — `captions.js`: one chunk per spoken line (35–60 Thai characters, a unique `key`, numbers as Thai words, `[gold word]`, `sfx`, `pause`). Thai ≈ 14.4 characters per second. Hook in the first line.
5. **Scene** — `scene.js`: set `paper` / `pen` / `accent` / `machine`; per shot 2–5 `items` (hero + helpers), `at` from `"@key:word"`; digits on screen in `lines.<key>.cap`. `node "$PPL" catalog` lists every name.
6. **Sync + lint** — `node "$PPL" sync` (lints, then writes the `<section data-shot>` list from `captions.js`; run it again after adding or removing shots). Every error names the path and the fix.
7. **Voice** — `node "$PPL" voice` (free edge-tts, cached per line; if throttled wait a minute and retry once, never loop) → `assets/voice/voiceover.wav`, `timing.js`, every `<section>` retimed. If edge-tts keeps failing: a Pro key (`references/ai-providers.md`) or a silent clip (`sync --silent`), and tell the user.
8. **Check** — `node "$PPL" check`: scene errors, script warnings, `publish.ai_disclosure`, page opens, HyperFrames check, safe area. Fix every error.
9. **Look at the shots** — `node "$PPL" snapshot` (one frame near the END of every shot, drawing complete) and `--at 1.5,6,…` for mid-plot frames, then Read `renders/frames/sheet.jpg`. Check: every shot has a hero picture, nothing overlaps, plotted text clear of the subtitle (y 1360–1500), no shot half-empty at its end, `at` words really start the item. Fix and re-check.
10. **Cover** — `node "$PPL" cover --at 3.4` (a frame where the first sheet is drawn, subtitle hidden; it becomes the first 0.1 s).
11. **Sound** — `video.json → music { mood: calm|warm|bright|playful|none, level 0.1 }`; `node "$PPL" sfx --list` for optional `tick`/`pop` on key words. Quiet beats loud.
12. **Render** — `node "$PPL" render` → `renders/<slug>-final.mp4`, `<slug>.th_TH.srt`, `-summary.md`. About 1 s of render per clip second plus about 15 s for check and mix. Intermediates are deleted.
13. **Verify** — `node "$PPL" frames --video renders/<slug>-final.mp4 --every 3` and Read the sheet; `ffprobe` for size and duration. You cannot listen: tell the user which numbers, names and English words to check by ear.

## Rules that matter
- Real facts only; say "about" for approximate numbers; no real brands, people or private victims drawn; `video.json → publish.ai_disclosure` must be filled (`check` fails without it).
- 14.4 Thai characters per second, hook in the first line, shots 3–5 s (never under 2.5 s), one hero per shot, a natural different closing each clip, no stock "comment below".
- Text and charts only inside y 250–1520 and left of x 960 below y 900; keep plotted text above y 1320 so it never sits under the subtitle.
- Everything is a function of time: no `Math.random` / `Date.now` / timers; keep GSAP and fonts local.
- Honour a request for no machine / only the pen with `machine: "none"` / `"pen"`; otherwise leave the default.
- Ship only `renders/<slug>-final.mp4` + `.th_TH.srt` + `-summary.md`. Do not publish or upload anything unless the user asks. Keys are optional and only for voices; never print or store them; if a call fails use the free voice.

<!-- key8-quality:start -->
## Quality bar (key8)

Before you write the script, read [../key8-director/SKILL.md](../key8-director/SKILL.md) and follow it. It covers:
- **Research:** sourced facts with their URLs, plus photos with the author and licence.
- **Script:** a hook in line 1, a turn at about 60 %, a natural ending, and `say` for numbers, years and names.
- **Look and fix:** a loop on frames from the real render, covering overlaps, clipped text, the safe area, wrong timing and numbers that disagree with the voice.
- **Delivery:** `out/video.mp4`, `video.jpg`, `video-script.txt` and `result.json` with its sources and checks.

When nobody can answer (a worker job), take this skill's defaults instead of asking.
<!-- key8-quality:end -->
