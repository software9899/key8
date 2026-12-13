---
name: genhaha-ink-wash
description: "ทำคลิปอธิบายแนวตั้ง 9:16 แบบภาพวาดหมึกเอเชียตะวันออกบนกระดาษสา สงบ ช้า พื้นที่ว่างเยอะ หมึกห้าโทน ขอบซึม พู่กันแห้ง หมอก และแดงชาดหนึ่งเดียว (ตราประทับ) วาดสดจากโค้ด 40 ชิ้น ภูมิทัศน์สำเร็จรูป 7 แบบ พาเลต 4 ชุด ฉาก 8 ชนิด กล้อง 6 แบบ เหมาะกับธรรมชาติ พืชและสัตว์ ท่องเที่ยว วัฒนธรรมเอเชีย ข้อคิด ไม่เหมาะกับข่าวด่วน กราฟเยอะ เทคโนโลยี ตัวเลขทุกตัวต้องมีที่มา ซับคาราโอเกะ เสียงพากย์ไทยฟรี (edge-tts) เพลงและเสียงประกอบจากโค้ด ฟรี ทำงานบนคอมของคุณใน Claude Code ไม่ต้องมี API key. English: make a vertical 9:16 ink-wash painting explainer (five ink tones on paper, wet edges, dry brush, mist, empty space, one vermilion seal; 40 pieces painted in code, 7 landscapes, 4 palettes, 8 shot types, 6 camera moves; every number carries a source), karaoke subtitles, free edge-tts voice, synthesized music. Free, runs locally, no API key."
---
<!-- genhaha:a2da8ea518bc -->
# Ink wash: calm ink-painting explainers (runs locally, free)

## วิธีใช้ (สำหรับผู้ใช้ — Claude ข้ามส่วนนี้ได้)

**ทำอะไรได้:** ทำคลิปแนวตั้ง 25–40 วินาทีแบบภาพวาดหมึกบนกระดาษสา ภาพละหนึ่งเรื่อง เล่าช้าๆ ด้วยเสียงสงบ หมึกห้าโทน ขอบหมึกซึม พู่กันแห้ง หมอกเป็นแถบกระดาษว่าง พื้นที่ว่างเยอะ และสีแดงชาดหนึ่งเดียวคือตราประทับ ทุกชิ้นวาดสดจากโค้ด (ภูเขา ไผ่ สน บ๊วย หลิว บัว นกกระเรียน ฝูงห่าน ปลา พระจันทร์ เรือ แพ ศาลา เจดีย์ สะพาน หมู่บ้าน ฯลฯ รวม 40 แบบ) กล้องเคลื่อนช้าๆ เปลี่ยนฉากด้วยหยดหมึกบาน ปาดพู่กัน หรือหมอก เหมาะกับธรรมชาติ พืชและสัตว์ ภูมิทัศน์ ท่องเที่ยว ประวัติศาสตร์และวัฒนธรรมเอเชีย ข้อคิด ไม่เหมาะกับข่าวด่วน กราฟเยอะ เทคโนโลยี และจังหวะเร็ว ตัวเลขทุกตัวต้องระบุที่มา

**ต้องมีอะไร:** Claude Code บนคอม พร้อม Node.js 22+, ffmpeg, Python กับ edge-tts (หรือ uv) และ Chrome หรือ Edge (ตัวใดตัวหนึ่ง) และต่ออินเทอร์เน็ตได้ตอนสร้างเสียงพากย์กับครั้งแรกที่ใช้ HyperFrames (GSAP กับฟอนต์มากับสกิลแล้ว) ถ้าเครื่องไม่มี Chrome ให้รัน `ink-wash chrome`

**ติดตั้ง:** แตก zip ลงโฟลเดอร์สกิล เช่น `mkdir -p ~/.claude/skills && unzip -o ~/Downloads/genhaha-ink-wash.zip -d ~/.claude/skills/` แล้วเปิด Claude Code ใหม่ พิมพ์ `/skills` จะเห็นสกิลนี้ ครั้งแรกบอก Claude ว่า "เช็กเครื่องให้หน่อย" (รันคำสั่ง doctor)

**พิมพ์สั่งอย่างไร:** เช่น
- "ทำคลิป 30 วินาที แนวภาพวาดหมึก เรื่องนกกระเรียน"
- "ทำคลิปภาพหมึกโทนครามเรื่องหมอกบนภูเขา เล่าช้าๆ เสียงสงบ"
- "ทำคลิปภาพวาดหมึก เรื่องไผ่ ใช้ข้อมูลจริงพร้อมที่มา"
- "แก้คลิปเมื่อกี้ ให้ฉากที่สามเป็นภูเขาในหมอก แล้วเรนเดอร์ใหม่"

**ได้อะไรกลับมา:** MP4 1080×1920 พร้อมเสียงพากย์ เพลง และเสียงประกอบ ไฟล์ซับ SRT และสรุปงาน (มีบรรทัดแจ้งว่าใช้เสียง AI ให้แปะในโพสต์) อยู่ใน `./videos/<วันที่>_<ชื่อ>/renders/` เฟรมแรกของคลิปคือภาพปก ภาพบางชิ้นยังมีจุดอ่อน (คนเดินแข็ง หน่อไม้ดูคล้ายต้นสน ป่าไผ่แน่นเกินไปในบางมุม) ดูได้ใน `references/ink-wash-craft.md` และยังไม่มีใครฟังเสียง edge-tts ของสกิลนี้หรือดูการเคลื่อนไหวของคลิปที่คุณทำ ลองดูและฟังก่อนโพสต์

**เสียงให้ดีขึ้น (ไม่บังคับ):** ใช้เสียงฟรี edge-tts ได้เลย ถ้าอยากได้เสียงธรรมชาติขึ้น ใส่ key ของ Gemini, ElevenLabs, OpenAI หรือ Cloudflare ได้ ดู `references/ai-providers.md` (key อยู่ในเครื่องคุณเท่านั้น ห้ามพิมพ์ในแชต) ถ้าไม่มี key หรือเรียกไม่สำเร็จ จะใช้แบบฟรีให้อัตโนมัติ

**ถ้าติดปัญหา:** รัน doctor ซ้ำ หรือดู `references/troubleshooting.md`

You write the script (`captions.js`) and the picture data (`scene.js`: palette, shots; plain data, no engine code); `scripts/ink-wash.mjs` does validation, voice, timing, sound, snapshots, cover, SRT and render. Everything is free and stays on the user's computer.

```bash
IW="<this skill's folder>/scripts/ink-wash.mjs"    # e.g. ~/.claude/skills/genhaha-ink-wash/scripts/ink-wash.mjs (quote it)
node "$IW" doctor                                  # Node 22+, ffmpeg, bundled kit, Chrome, HyperFrames, edge-tts
```
If `doctor` shows something missing, tell the user the exact install line it printed and wait. Every command takes `--project <dir>` (default: current directory).

## Look
- Canvas 1080×1920 (9:16 only), 30 fps, one 2D canvas painted as a pure function of time (no WebGL, no CSS blur or blend), GSAP clock. Each shot's planes are painted, bled and tinted once when first used, then only drawn; moving pieces redraw in small boxes.
- Five ink tones on a paper texture; wet bleed with edge pigment; dry brush with flying white; mist as empty-paper bands; lots of blank space. **One red:** the seal is always vermilion; with `palette: "vermilion"` one red dot per shot (`red: true`).
- **8 shot types:** `landscape` `detail` `journey` `word` `compare` `steps` `timeline` `finale`. **40 pieces** (land, plants, creatures, sky, people, buildings, marks), **7 ready landscapes** (`peaks river bamboo lake village cliff paper`), **4 palettes** (`sumi vermilion indigo tea`), **6 cameras** (`still push pull pan scroll drift`) with 3 parallax planes, **4 transitions** (`bloom wipe mist cut`).
- Titles, big words and numbers are Sriracha brush lettering; subtitles and labels are Noto Serif Thai, a thin mist band under the subtitle. Karaoke subtitles from the voice timing.
- **Numbers carry a source.** `detail.value` and `compare` values need `source`: the real source name, `"ความรู้ทั่วไป"`, or `"ตัวอย่างสมมติ"` (drawn as "ที่มา: …"); the check fails without it. Never present made-up numbers as statistics.
- Phone safe area: text only inside y 250–1520 and left of x 960 below y 900 (the layout is built for it; text is painted on the canvas, so check it by eye on the contact sheet).
- Style grammar after the LemoLab style prompts (MIT) bundled in sarpstar/cinecode; all code and drawings are original. Fonts Sriracha and Noto Serif Thai (SIL OFL 1.1).
- Never: emoji, glass cards, camera shake, letter-spaced Thai, photos or AI pictures, real people or brands, a name or slug chip, a second red, an empty shot with no title or piece.

## Step 0 — ask the user first (once)
Ask **once**, in one short friendly message in the user's language; skip what is already answered; "ตามสะดวก" = defaults.
1. **The topic** — nature, a plant or animal, a place, a culture or history point, a reflective idea; 2. **Length** (default 30 s) and language (Thai default); 3. **Numbers**: real ones with a named source, or made-up ones labelled as such; 4. **Look**: palette (vermilion default) and, if they care, the mood of the music.

## Steps
1. **Brief** — topic, language (`th` default), length, palette. 6–9 shots of 3–5 s, few words. Facts only when sure; list every number with where it comes from (`video.json → story.fact_notes`, `publish.sources`). Never invent statistics: real figures from a named source, `"ความรู้ทั่วไป"` for common knowledge, or `"ตัวอย่างสมมติ"` for made-up ones.
2. **Craft** — read `references/ink-wash-craft.md` (script rules, the 8 shot types and their fields, the 40 pieces, palettes, layout, known weaknesses). A new clip = rewrite `captions.js` and `scene.js`; never `iw-*.js`.
3. **Scaffold** — `node "$IW" new <slug> --title "…" [--blank] [--lang en] [--silent]` → `./videos/<date>_<slug>/` with the working 28 s bamboo demo to edit (`--blank` = 2 shots; `--silent` = no voice).
4. **Script** — `captions.js`: one chunk per spoken line (32–50 Thai characters, a unique `key` equal to the shot id, numbers as Thai words, `[highlight word]`, `sfx`, `pause`). Calm Thai ≈ 10.5 characters per second. Hook in the first line.
5. **Scene** — `scene.js`: set `palette` / `seal` / `transition`; per shot pick the type that fits (opening → `landscape`, key word → `word`, one thing or number → `detail`, travel → `journey`, this vs that → `compare`, parts → `steps`, history → `timeline` (5 s or more), end → `finale`); digits on screen through `lines.<key>.cap` `["shown", "as spoken"]`; vary `scape`, `camera` and `transition`; few `parts`, empty paper is part of the look.
6. **Sync + lint** — `node "$IW" sync` (lints, then writes the `<section data-shot>` list from `captions.js`; run it again after adding or removing shots). Every error names the path and the fix; a number without `source`, text that is too long or an unknown piece name is an error.
7. **Voice** — `node "$IW" voice` (free edge-tts, cached per line; if throttled wait a minute and retry once, never loop) → `assets/voice/voiceover.wav`, `timing.js`, every `<section>` retimed. If edge-tts keeps failing: a Pro key (`references/ai-providers.md`) or a silent clip (`sync --silent`), and say which you used.
8. **Check** — `node "$IW" check`: scene errors, script warnings, `publish.ai_disclosure`, page opens, HyperFrames check, text lengths. Fix every error.
9. **Look at the shots** — `node "$IW" snapshot` (one frame near the END of every shot, built) and `--at 1.5,6,…` for mid-transition frames, then Read `renders/frames/sheet.jpg`. Check: the `ที่มา` line is visible on every number shot, pieces do not touch the text, nothing above y 250 or below y 1520, the subtitle is clear, at most one red accent. The safe-area script cannot see canvas text: your eyes are the check.
10. **Cover** — `node "$IW" cover --at 2.6` (a frame where shot 1 is built, subtitle hidden; it becomes the first 0.1 s).
11. **Sound** — `video.json → music { mood: calm, level 0.14 }` (quiet is right for this look); `node "$IW" sfx --list` for optional soft cues on key words or `sfx.scene_cut`.
12. **Render** — `node "$IW" render` → `renders/<slug>-final.mp4`, `<slug>.th_TH.srt`, `-summary.md`. Intermediates are deleted.
13. **Verify** — `node "$IW" frames --video renders/<slug>-final.mp4 --every 3` and Read the sheet; `ffprobe` for size and duration. You cannot listen: tell the user which numbers, names and English words to check by ear.

## Rules that matter
- Real facts only; say "about / some species / may" for records and maxima; show your own arithmetic as arithmetic on screen; made-up numbers are labelled `"ตัวอย่างสมมติ"` on screen and in your message; no real brands, people or private victims drawn; `video.json → publish.ai_disclosure` must be filled (`check` fails without it).
- Calm pace: about 10.5 Thai characters per second, hook in the first line, shots 3–5 s (never under 2.5 s; `timeline` 5 s or more), one idea per shot, a natural different closing each clip, no stock "comment below".
- Text only inside y 250–1520 and left of x 960 below y 900.
- Everything is a function of time: no `Math.random` / `Date.now` / timers; keep GSAP and fonts local.
- Say what you could not check: nobody has listened to the audio or watched the motion unless the user says so; the known weak pieces are listed in `references/ink-wash-craft.md`.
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
