---
name: genhaha-sketchbook
description: ทำคลิปเล่าเรื่อง/นิทานสไตล์สมุดสเก็ตช์ ทุกฉากคือหน้ากระดาษเก่าที่ถูกวาดขึ้นทีละเส้นด้วยหมึกซีเปีย (SVG วาดตัวเอง ไม่มีรูป AI) ตัวละครหุ่นหมึก บ้าน ต้นไม้ ฝน ตะเกียง กระดิ่ง ทรานซิชันหยดหมึกและพลิกหน้ากระดาษ ซับคาราโอเกะลายมือ เสียงพากย์ไทยฟรี (edge-tts) เพลงและเสียงประกอบสร้างจากโค้ด เลือกแนวนอน 16:9 (YouTube/TV ค่าเริ่มต้น) หรือแนวตั้ง 9:16 (TikTok/Reels/Shorts) ทำบนคอมของคุณใน Claude Code ฟรี ไม่ต้องมี API key. English - make a narrated storybook clip drawn stroke by stroke in sepia ink on old paper (self-drawing SVG line art, no AI pictures, ink figures, rain, lanterns, ink-blot and page-turn transitions, handwritten karaoke subtitles), wide 16:9 (default) or vertical 9:16 from the same scene data, locally and free with edge-tts and synthesized sound.
---
<!-- genhaha:0569d641f1cf -->
# Sketchbook — storybook narration drawn in sepia ink on old paper (16:9 and 9:16, runs locally, free)

## วิธีใช้ (สำหรับผู้ใช้ — Claude ข้ามส่วนนี้ได้)

**ทำอะไรได้:** ทำคลิปเล่านิทาน เรื่องเล่า ตำนานแต่งใหม่ ยาว 40–90 วินาที ทุกฉากคือหน้ากระดาษเก่า (เม็ดกระดาษ คราบ รอยพับ ขอบฉีก) ที่ถูกวาดขึ้นทีละเส้นด้วยหมึกซีเปีย เส้นสั่นเหมือนมือวาด มีสีเน้นสีเดียว ตัวละครเป็นหุ่นหมึก (ชาวบ้านใส่งอบ ผู้เฒ่า เด็ก คนแปลกหน้า) ฉากเปลี่ยนด้วยหยดหมึก พลิกหน้ากระดาษ หรือขีดดินสอ ซับลายมือคำที่กำลังพูดเป็นสีแดงดินเผา ฟรี ภาพทั้งหมดวาดจากโค้ด ไม่มีภาพ AI

**ต้องมีอะไร:** Claude Code บนคอม (Mac, Windows หรือ Linux) พร้อม Node.js 22+, ffmpeg, Python กับ edge-tts (หรือ uv), Chrome หรือ Edge (ไม่ต้องมี GPU) และต่ออินเทอร์เน็ตได้ตอนสร้างเสียงพากย์และครั้งแรกที่ใช้ HyperFrames (GSAP และฟอนต์ Mali มากับสกิลแล้ว) ใช้บน claude.ai เว็บไม่ได้ เพราะต้องเรนเดอร์บนเครื่องของคุณ

**ติดตั้ง:** แตก zip ลงโฟลเดอร์สกิล เช่น `mkdir -p ~/.claude/skills && unzip -o ~/Downloads/genhaha-sketchbook.zip -d ~/.claude/skills/` แล้วเปิด Claude Code ใหม่ พิมพ์ `/skills` จะเห็นสกิลนี้ ครั้งแรกบอก Claude ว่า “เช็กเครื่องให้หน่อย” (รันคำสั่ง doctor)

**พิมพ์สั่งอย่างไร:** เช่น
- “ทำคลิปนิทาน 60 วินาที เรื่องเด็กชายกับระฆังเก่าในวัด แนวนอน 16:9 สำหรับ YouTube”
- “ทำคลิปเล่าตำนานแต่งใหม่ ทำไมหมู่บ้านนี้ไม่มีใครล็อกประตู แนวตั้ง 9:16 สำหรับ TikTok”
- “เอาคลิปเมื่อกี้ไปทำอีกแบบเป็นแนวนอน”
- “แก้ฉากฝนตกให้ฟ้าผ่าตอนคำว่าลมแรง แล้วเรนเดอร์ใหม่”

**ได้อะไรกลับมา:** MP4 แนวนอน 1920×1080 หรือแนวตั้ง 1080×1920 พร้อมเสียงพากย์ เพลง และเสียงประกอบ ไฟล์ซับ SRT และสรุปงาน (มีบรรทัดแจ้งว่าเป็นเรื่องแต่ง/ใช้ AI ให้แปะในโพสต์) อยู่ใน `./videos/<วันที่>_<ชื่อ>/renders/` เฟรมแรกของคลิปคือภาพปก

**เสียงให้ดีขึ้น (ไม่บังคับ):** ใช้เสียงฟรี edge-tts ได้เลย ถ้าอยากได้เสียงธรรมชาติขึ้น ใส่ key ของ Gemini, ElevenLabs, OpenAI หรือ Cloudflare ได้ ดู `references/ai-providers.md` (key อยู่ในเครื่องคุณเท่านั้น ห้ามพิมพ์ในแชต) ถ้าไม่มี key หรือเรียกไม่สำเร็จ จะใช้แบบฟรีให้อัตโนมัติ

**ถ้าติดปัญหา:** รัน doctor ซ้ำ หรือดู `references/troubleshooting.md`

You write the story (`captions.js`) and the page-by-page drawing script (the `SCENE` object in `index.html`); `scripts/sketchbook.mjs` does validation, voice, timing, sound, snapshots, cover, SRT and render. Everything is free and stays on the user's machine. Cost per clip: $0. No AI images, no downloaded models, no CDN at render time (engine, GSAP and the Mali font are bundled).

```bash
SB="<this skill's folder>/scripts/sketchbook.mjs"   # e.g. ~/.claude/skills/genhaha-sketchbook/scripts/sketchbook.mjs (quote it)
node "$SB" doctor                                     # Node 22+, ffmpeg, bundled engine, Chrome, HyperFrames, edge-tts
```
If `doctor` shows something missing, tell the user the exact install line it printed and wait.

## Look
- Paper pages, sepia ink, ONE accent colour (`SCENE.accent`, default terracotta). Strokes draw on (stroke-dashoffset), lines wobble (a "boil" filter, 6 changes per second), washes sit slightly off the lines, torn page edge, grain, stains, fold crease, dark vignette. Transitions: `blot` (ink floods), `turn` (page turn), `wash` (through paper), `scribble` (pencil). Slow camera push. Caption words appear as spoken in handwritten Mali, the spoken word in the accent colour. No emoji, no glass cards, no neon, no real faces.
- **Two shapes from the same scene data.** 16:9 (1920x1080, default): the page is the picture, captions at y ~834 on a paper strip, safe area x 90–1830, y 60–1000. 9:16 (1080x1920): the picture is a feathered vertical vignette at the top and the caption block sits under it (y 1292–1520), safe area y 250–1520, nothing right of x 960 below y 900. The world is always 1920x1080 px; in 9:16 the camera crops it, and `tallCam` / `item.tall` / `item.only` fix the framing (see `references/sketchbook-craft.md`).
- 23 item types: sky, hills, ground, river, stilt house with bell and door, bell, room, fence, boat, palm / banana / round tree, ink people (6 kinds, 9 poses, held lantern / bowl / blanket / umbrella), crowd, rain, ripples, glow, lantern, tone (dusk / night wash), scribble, sound rings, marks (circle, underline, arrow, x, ?, !, spark, heart), pen line / rope, handwritten text.
- Sound is synthesized: wind chimes, bell, rain and wind beds, creaks, footsteps, thunder, crowd murmur and a procedural music bed (`warm` default, ducked under the voice).

## Step 0 — ask the user first (once)
Before writing anything, ask **once**, in one short friendly message in the user's language (use the question tool if you have one). Skip every item already answered; never block the clip on it. "ตามสะดวก" / "แล้วแต่" = take the defaults.
1. **The story or topic** — a folk tale, a what-happened, a fable, a "why does this place …" legend, or their own text; the mood (warm, eerie, funny).
2. **Length** — 40–90 s (default 50 s, 12–16 pages of 3–6 s).
3. **Language** — Thai (default) or English. The clip is **narrated** (free edge-tts voice + handwritten karaoke subtitles).
4. **Shape** — "แนวนอน 16:9 สำหรับ YouTube/ทีวี หรือแนวตั้ง 9:16 สำหรับ TikTok/Reels/Shorts?" Default 16:9 when they say nothing. Both can be made from the same project later (`aspect`).
Pro voices (the user's own key) are optional and never asked for in chat; if the user wants them, run `node "$SB" keys` and follow `references/ai-providers.md`.

## Steps
1. **Brief** — story, language, length, aspect. Plan 12–16 pages: place → rule/object → a person arrives → doubt → turn (storm, trouble) → the thing that happens → help/resolution → meaning → a natural closing line, different every clip. For a folk tale, legend or history say facts only when you are confident; mark invented stories as "นิทานแต่งใหม่"; keep a list of every claim you could not verify (you will tell the user and put it in `video.json → story.fact_notes`).
2. **Craft** — read `references/sketchbook-craft.md` (SCENE API, item catalog, camera, 9:16 framing, sound, lessons). A new clip = rewrite `captions.js` and `SCENE` + the `<section data-shot>` list in `index.html`; never `engine/*`.
3. **Scaffold** — `node "$SB" new <slug> --title "…" [--aspect 9:16] [--lang en] [--blank]` → `./videos/<date>_<slug>/` with the working 45 s demo ("ทำไมหมู่บ้านนี้ไม่มีใครล็อกประตู", an original folk tale, 13 pages) to edit; `--blank` = a 2-page skeleton. `node "$SB" aspect` shows the shape, `aspect 9:16|16:9` switches it.
4. **Script** — `captions.js`: one chunk per spoken line (≤ ~40 Thai glyphs in 9:16, ≤ ~55 in 16:9; spaces between meaning groups; numbers as words; unique `key`; `pause`, `sfx`). Thai ≈ 14.4 characters per second. Hook in the first line.
5. **Scene** — `SCENE.shots` in the same order as the sections; per shot: `cam` keys, `trans`, items back → front with times from `"@key"` / `"@key:คำ"`. Use only catalog names (wrong names give named errors with "Did you mean"). For 9:16 add `tallCam` and `tall: {…}` overrides where the wide layout does not fit.
6. **Voice** — `node "$SB" voice` (free edge-tts, cached per line; if the service throttles wait a minute and retry once, never loop) → `assets/voice/voiceover.wav`, `timing.js`, every `<section>` retimed to the voice.
7. **Check** — `node "$SB" check`: named SCENE errors, script warnings, size agreement, `publish.ai_disclosure`, HyperFrames check, safe area for the aspect. Fix every error.
8. **Look at the shots** — `node "$SB" snapshot` (one frame per line; `--at 1,5,9` for exact seconds), open `renders/frames/sheet.jpg` with Read and LOOK: subject visible and inside the picture (9:16: inside the window), nothing clipped or overlapping, captions readable and in the safe area, no empty page. Fix and repeat. Look at every shape you will ship.
9. **Cover** — `node "$SB" cover --at 1.2 [--title "…|…"]`: a frame laid over the first 0.1 s of the final so the first frame is the thumbnail.
10. **Sound** — `node "$SB" sfx --list`; `video.json → music { mood: warm|calm|dark|bright|playful|none, level 0.12 }`, `sfx { scene_cut: "page_turn" | null }`; cues on lines in `captions.js`. Prefer quiet to loud.
11. **Render** — `node "$SB" render` → `renders/<slug>-final.mp4`, `<slug>.th_TH.srt`, `<slug>-summary.md`. Intermediates are deleted; the render refuses to start while the scene has errors and fails if the output size differs from the project's aspect.
12. **Verify** — `node "$SB" frames --video renders/<slug>-final.mp4 --every 4` and Read the sheet; `ffprobe` shows 1920x1080 or 1080x1920 and the duration; the render prints the audio level. You cannot listen: tell the user which sounds to check by ear (voice and any foreign words, bell / rain cues, music level under the voice).

## Rules that matter
- Original art and invented characters only. No real people or faces, no real brands, no real private victims. **Folk tales and history:** state facts only when you are confident; say "ตามตำนาน / เล่ากันว่า" for oral tradition; never present invented history as fact; flag every unverified claim to the user and in `story.fact_notes`; list sources in `publish.sources`. `video.json → publish.ai_disclosure` must be filled (fiction + AI voice + code-made picture) — `check` fails without it and the summary gives the line to paste into the post.
- No emoji, no glass cards, no letter-spaced Thai. Camera slow; at most one `shake` event per clip, on the shock beat. Text only inside the safe area of the chosen aspect.
- Narration 14.4 Thai characters per second (`voice` applies the tempo and prints the result), hook in the first line, pages 3–6 s, a natural different closing each clip (no stock "comment below" formula).
- Every pixel is a function of time: no `Math.random` / `Date.now` / `requestAnimationFrame` (items take `seed`); keep GSAP and fonts local (no CDN links) so the render works offline.
- Ship only `renders/<slug>-final.mp4` + `.th_TH.srt` + `-summary.md`. The first frame is the picked thumbnail. Do not publish or upload anything unless the user asks.
- Always `check` and look at `snapshot` before a full render, and at the final frames after. Keys are optional and only for voices; never print or store them; if a call fails use the free voice.

<!-- key8-quality:start -->
## Quality bar (key8)

Before you write the script, read [../key8-director/SKILL.md](../key8-director/SKILL.md) and follow it. It covers:
- **Research:** sourced facts with their URLs, plus photos with the author and licence.
- **Script:** a hook in line 1, a turn at about 60 %, a natural ending, and `say` for numbers, years and names.
- **Look and fix:** a loop on frames from the real render, covering overlaps, clipped text, the safe area, wrong timing and numbers that disagree with the voice.
- **Delivery:** `out/video.mp4`, `video.jpg`, `video-script.txt` and `result.json` with its sources and checks.

When nobody can answer (a worker job), take this skill's defaults instead of asking.
<!-- key8-quality:end -->
