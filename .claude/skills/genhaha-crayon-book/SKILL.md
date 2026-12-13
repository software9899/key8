---
name: genhaha-crayon-book
description: "ทำคลิปแนวตั้ง 9:16 แบบหนังสือนิทานภาพวาดด้วยสีเทียน เรียงทีละหน้า พลิกหน้าได้ กระดาษมีเม็ด เส้นสีเทียนสั่นเบาๆ ระบายล้นขอบแบบเด็กวาด สีสด 4 พาเลต วาดสดจากโค้ด 40 ชิ้น (สัตว์ เด็ก ต้นไม้ ท้องฟ้า บ้าน รถ อาหาร ของใช้) พื้น 8 แบบ ขอบหน้า 6 แบบ หน้า 8 ชนิด เหมาะกับนิทานเด็ก นิทานก่อนนอน นิทานสัตว์ วิธีทำง่ายๆ (แปรงฟัน ล้างมือ) นับเลข เปรียบเทียบสองอย่าง ไม่เหมาะกับกราฟ ข่าว เรื่องจริงจังหรือน่ากลัว ซับเป็นตัวหนังสือบนหน้ากระดาษ เสียงพากย์ไทยฟรี (edge-tts) เพลงและเสียงประกอบจากโค้ด ฟรี ทำงานบนคอมของคุณใน Claude Code ไม่ต้องมี API key. English: make a vertical 9:16 crayon picture-book story (grainy paper, wobbling wax-crayon lines, big childlike shapes, pages that turn; 40 pieces drawn in code, 4 palettes, 8 page types), free edge-tts voice, synthesized music. For bedtime and animal tales, easy kids how-tos, counting. Free, runs locally, no API key."
---
<!-- genhaha:9c69e6c2aece -->
# Crayon picture book: a story told page by page (runs locally, free)

## วิธีใช้ (สำหรับผู้ใช้ — Claude ข้ามส่วนนี้ได้)

**ทำอะไรได้:** ทำคลิปแนวตั้ง 25–40 วินาทีแบบหนังสือนิทานภาพที่กำลังถูกวาดด้วยสีเทียน หน้าละหนึ่งภาพ หนึ่งประโยค พลิกหน้าไปเรื่อยๆ กระดาษมีเม็ด เส้นสีเทียนสั่นเบาๆ ระบายขีดไปมาจนล้นขอบ รูปทรงใหญ่แบบเด็กวาด (เด็กเป็นหัวกลมตาจุด) หัวเรื่องเขียนมือ ตัวหนังสือบนแผ่นกระดาษขอบขาด ทุกชิ้นวาดสดจากโค้ด 40 แบบ (กระต่าย หมี เป็ด ช้าง ต้นไม้ ดอกไม้ ดวงจันทร์ ดาว บ้าน รถ แอปเปิล หนังสือ เตียง ฯลฯ) เหมาะกับนิทานเด็ก นิทานก่อนนอน นิทานสัตว์ วิธีทำง่ายๆ สำหรับเด็ก นับเลข เปรียบเทียบสองอย่าง ไม่เหมาะกับกราฟ ข่าว เรื่องจริงจังหรือน่ากลัว

**ต้องมีอะไร:** Claude Code บนคอม พร้อม Node.js 22+, ffmpeg, Python กับ edge-tts (หรือ uv) และ Chrome หรือ Edge (ตัวใดตัวหนึ่ง) และต่ออินเทอร์เน็ตได้ตอนสร้างเสียงพากย์กับครั้งแรกที่ใช้ HyperFrames (GSAP กับฟอนต์มากับสกิลแล้ว) ถ้าเครื่องไม่มี Chrome ให้รัน `crayon-book chrome`

**ติดตั้ง:** แตก zip ลงโฟลเดอร์สกิล เช่น `mkdir -p ~/.claude/skills && unzip -o ~/Downloads/genhaha-crayon-book.zip -d ~/.claude/skills/` แล้วเปิด Claude Code ใหม่ พิมพ์ `/skills` จะเห็นสกิลนี้ ครั้งแรกบอก Claude ว่า "เช็กเครื่องให้หน่อย" (รันคำสั่ง doctor)

**พิมพ์สั่งอย่างไร:** เช่น
- "ทำคลิปนิทานก่อนนอน 30 วินาที แนวหนังสือภาพสีเทียน เรื่องกระต่ายน้อยหลงทาง"
- "ทำคลิปสอนเด็กล้างมือ 4 ขั้นตอน แนวสีเทียน เสียงอบอุ่น"
- "ทำคลิปนับเลข 1 ถึง 5 ด้วยผลไม้ แนวหนังสือภาพ พาเลตพาสเทล"
- "แก้คลิปเมื่อกี้ ให้หน้าที่สามเป็นหน้ากลางคืน แล้วเรนเดอร์ใหม่"

**ได้อะไรกลับมา:** MP4 1080×1920 พร้อมเสียงพากย์ เพลงกล่อมเบาๆ และเสียงประกอบ ไฟล์ซับ SRT และสรุปงาน (มีบรรทัดแจ้งว่าใช้เสียง AI ให้แปะในโพสต์) อยู่ใน `./videos/<วันที่>_<ชื่อ>/renders/` ไฟล์วิดีโอค่อนข้างใหญ่ (เม็ดสีเทียนสั่นทุกเฟรม ราว 60 MB ต่อ 30 วินาที) ภาพบางอย่างยังมีจุดอ่อน (พื้นล่างโล่ง ตัวละครเล็กและขยับทั้งตัว วางชิ้นเกิน 4 ชิ้นเบียดกัน) ดูได้ใน `references/crayon-book-craft.md` เจ้าของสไตล์รายงานว่าฟังเสียงและดูการเคลื่อนไหวของคลิปตัวอย่างแล้วเมื่อ 14 พ.ย. 2026 แต่ยังไม่มีใครฟังเสียง edge-tts ของสกิลนี้หรือดูคลิปที่คุณทำ ลองดูและฟังก่อนโพสต์

**เสียงให้ดีขึ้น (ไม่บังคับ):** ใช้เสียงฟรี edge-tts ได้เลย ถ้าอยากได้เสียงธรรมชาติขึ้น ใส่ key ของ Gemini, ElevenLabs, OpenAI หรือ Cloudflare ได้ ดู `references/ai-providers.md` (key อยู่ในเครื่องคุณเท่านั้น ห้ามพิมพ์ในแชต) ถ้าไม่มี key หรือเรียกไม่สำเร็จ จะใช้แบบฟรีให้อัตโนมัติ

**ถ้าติดปัญหา:** รัน doctor ซ้ำ หรือดู `references/troubleshooting.md`

You write the script (`captions.js`) and the picture data (`scene.js`: palette and pages; plain data, no engine code); `scripts/crayon-book.mjs` does validation, voice, timing, sound, snapshots, cover, SRT and render. Everything is free and stays on the user's computer.

```bash
CY="<this skill's folder>/scripts/crayon-book.mjs"   # e.g. ~/.claude/skills/genhaha-crayon-book/scripts/crayon-book.mjs (quote it)
node "$CY" doctor                                    # Node 22+, ffmpeg, bundled kit, Chrome, HyperFrames, edge-tts
```
If `doctor` shows something missing, tell the user the exact install line it printed and wait. Every command takes `--project <dir>` (default: current directory).

## Look
- Canvas 1080×1920 (9:16 only), 30 fps, one 2D canvas painted as a pure function of time (no WebGL, no CSS blur or blend), GSAP clock. Paper grain and wax masks are baked once per palette; each page is redrawn at 12 steps per second so the crayon lines "boil" a little, camera and page turns run at 30 fps.
- Wax-crayon look: grainy paper, strokes that leave paper gaps and run over the edge, no black outlines (lines use a darker crayon colour), big childlike shapes (a child is a round head with dot eyes), a blue watercolour wash only on the night page.
- **8 page types:** `title` `story` `bigpic` `compare` `count` `steps` `bedtime` `finale`. **40 pieces** (animals 10, people 2, nature 5, sky 5, buildings 2, vehicles 5, food 4, objects 7), **8 grounds**, **6 borders**, **4 palettes** (`classic pastel bedtime autumn`), **5 motions** (`scribble wobble bounce sticker zoom`), **4 page transitions** (`turn flip slide cut`), **7 acts** (`still bounce wiggle walk wave sleep float`).
- Titles and labels are Sriracha hand lettering; the printed words of the story are Mali on a torn paper strip, appearing with the voice. This is the subtitle: there is no separate subtitle bar. The `.srt` file is written too.
- Phone safe area: text only inside y 250–1520 and left of x 960 below y 900 (the layout is built for it; text is painted on the canvas, so check it by eye on the contact sheet).
- Style grammar after the LemoLab style prompts (MIT) bundled in sarpstar/cinecode; all code and drawings are original. Fonts Sriracha and Mali (SIL OFL 1.1).
- Never: emoji, glass cards, camera shake, letter-spaced Thai, photos or AI pictures, real people, brands or existing characters, a name or slug chip, an empty page with no picture.

## Step 0 — ask the user first (once)
Ask **once**, in one short friendly message in the user's language; skip what is already answered; "ตามสะดวก" = defaults.
1. **The story or lesson** — a bedtime tale, an animal tale, an easy how-to for children, counting, a this-vs-that; 2. **Length** (default 30 s) and language (Thai default); 3. **Look**: palette (classic default; `bedtime` for night) and the mood of the music.

## Steps
1. **Brief** — topic, language (`th` default), length, palette. 7–9 pages of 3–5 s, one short line each. A made-up tale is fine, but never present made-up facts as real, and name no real brand, person or character.
2. **Craft** — read `references/crayon-book-craft.md` (script rules, the 8 page types and their fields, the 40 pieces, layout, known weaknesses). A new clip = rewrite `captions.js` and `scene.js`; never `cb-*.js`.
3. **Scaffold** — `node "$CY" new <slug> --title "…" [--blank] [--lang en] [--silent]` → `./videos/<date>_<slug>/` with the working 28 s bedtime demo to edit (`--blank` = 2 pages; `--silent` = no voice).
4. **Script** — `captions.js`: one chunk per spoken line (25–45 Thai characters, a unique `key` equal to the page id, numbers as Thai words, one `[highlight word]` at most, optional `sfx`, `pause`). Child pace at most 11 characters per second. Hook in the first line.
5. **Scene** — `scene.js`: set `palette`; per page pick the type that fits (cover → `title`, picture plus words → `story`, one big picture → `bigpic`, this vs that → `compare`, counting → `count`, easy steps → `steps`, sleepy page → `bedtime`, end → `finale`); digits on a page through `lines.<key>.cap`; vary `ground`, `motion` and `transition`; at most 4 pieces per page (or set `x` and `s` yourself).
6. **Sync + lint** — `node "$CY" sync` (lints, then writes the `<section data-shot>` list from `captions.js`; run it again after adding or removing pages). Every error names the path and the fix, with a "did you mean".
7. **Voice** — `node "$CY" voice` (free edge-tts, cached per line; if throttled wait a minute and retry once, never loop) → `assets/voice/voiceover.wav`, `timing.js`, every `<section>` retimed. If edge-tts keeps failing: a Pro key (`references/ai-providers.md`) or a silent clip (`sync --silent`), and say which you used.
8. **Check** — `node "$CY" check`: scene errors, script warnings, `publish.ai_disclosure`, page opens, HyperFrames check, text lengths. Fix every error.
9. **Look at the pages** — `node "$CY" snapshot` (one frame near the END of every page) and `--at 3.5,7,…` for frames mid page-turn, then Read `renders/frames/sheet.jpg`. Check: nothing above y 250 or below y 1520 except picture, printed words readable on their strip, 4 pieces or fewer not crowding, the night page not too dark. The safe-area script cannot see canvas text: your eyes are the check.
10. **Cover** — `node "$CY" cover --at 1.2` (the cover is a frame of the scene; it becomes the first 0.1 s).
11. **Sound** — `video.json → music { mood: warm, level 0.2 }` (a soft bed; quiet is right for a lullaby); `node "$CY" sfx --list` for optional soft cues such as `page_turn`, `pop`, `sparkle`.
12. **Render** — `node "$CY" render` → `renders/<slug>-final.mp4`, `<slug>.th_TH.srt`, `-summary.md`. Intermediates are deleted. Expect about 1.4 s of render per second of video on a laptop with a GPU.
13. **Verify** — `node "$CY" frames --video renders/<slug>-final.mp4 --every 3` and Read the sheet; `ffprobe` for size and duration. You cannot listen: tell the user which names, animal sounds and English words to check by ear.

## Rules that matter
- Fiction is fine for a children's tale; real facts only for anything shown as real. No real brands, people or existing characters; `video.json → publish.ai_disclosure` must be filled (`check` fails without it).
- Child pace: at most about 11 Thai characters per second, hook in the first line, pages 3–5 s (never under 2.5 s), one idea per page, a natural different closing each clip, no stock "comment below".
- Text only inside y 250–1520 and left of x 960 below y 900. Use 4 pieces or fewer per page.
- Everything is a function of time: no `Math.random` / `Date.now` / timers; keep GSAP and fonts local.
- Say what you could not check: unless the user says so, nobody has listened to the audio of this clip or watched its motion; the known weak spots are listed in `references/crayon-book-craft.md`.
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
