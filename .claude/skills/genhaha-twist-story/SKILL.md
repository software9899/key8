---
name: genhaha-twist-story
description: ทำคลิปแนวตั้ง 9:16 เรื่องสั้นหักมุมสยองขวัญเบาๆ ตัวการ์ตูนแบนจัดแสงแบบหนัง ห้องมืด โคมไฟ แสงหน้าต่าง แสงจอมือถือ ชิปเวลา วงกลมแดงชี้เบาะแส หน้าจอมือถือ (แจ้งเตือน แชต ประวัติสั่งอาหาร กล้อง) กรอบกล้องวงจรปิด ซับขาวหนา คำสำคัญเปลี่ยนเป็นสีทองตอนพูดถึง ฉาก 10 แบบ ตัวละคร 8 แบบ เสียงพากย์ไทยฟรี (edge-tts) เพลงและเสียงประกอบสร้างจากโค้ด ฟรีสำหรับทุกคน ทำงานบนคอมของคุณใน Claude Code ไม่ต้องมี API key. English: make a vertical 9:16 short twist story (flat cartoon people lit like a film: lamp cones, window light, phone glow, time chips, red clue rings, phone screens, CCTV frame, gold keyword subtitles) locally and free with edge-tts, synthesized SFX and music, no API key.
---
<!-- genhaha:2af91b8c41e8 -->
# Twist story — short spooky twist stories, lit like a film (runs locally, free)

## วิธีใช้ (สำหรับผู้ใช้ — Claude ข้ามส่วนนี้ได้)

**ทำอะไรได้:** ทำคลิปแนวตั้ง 25–45 วินาที เล่าเรื่องสั้นหักมุมสยองขวัญเบาๆ ด้วยการ์ตูนแบนที่จัดแสงแบบหนัง ห้องมืด แสงโคมไฟ แสงหน้าต่าง แสงจอมือถือ มีชิปเวลา วงกลมแดงชี้เบาะแส หน้าจอมือถือเป็นหลักฐาน (แจ้งเตือน แชต ประวัติสั่งอาหาร กล้อง) กรอบกล้องวงจรปิด ซับขาวหนาที่คำสำคัญเปลี่ยนเป็นสีทองตอนพูดถึง เหมาะกับเรื่องผี เรื่องในบ้าน เรื่องที่ความจริงพลิกตอนท้าย ฟรีสำหรับทุกคน ไม่ต้องมี key ภาพทั้งหมดวาดจากโค้ด ไม่มีภาพ AI ไม่มีค่าใช้จ่าย

**ต้องมีอะไร:** Claude Code บนคอม (Mac, Windows หรือ Linux) พร้อม Node.js 22+, ffmpeg, Python กับ edge-tts (หรือ uv) และ Chrome หรือ Edge (ตัวใดตัวหนึ่ง) และต่ออินเทอร์เน็ตได้ตอนสร้างเสียงพากย์กับครั้งแรกที่ใช้ HyperFrames (GSAP และฟอนต์ Kanit มากับสกิลแล้ว) ถ้าเครื่องไม่มี Chrome ให้รัน `twist-story chrome` ใช้บน claude.ai เว็บไม่ได้ เพราะต้องเรนเดอร์บนเครื่องของคุณ

**ติดตั้ง:** แตก zip ลงโฟลเดอร์สกิล เช่น `mkdir -p ~/.claude/skills && unzip -o ~/Downloads/genhaha-twist-story.zip -d ~/.claude/skills/` แล้วเปิด Claude Code ใหม่ พิมพ์ `/skills` จะเห็นสกิลนี้ ครั้งแรกบอก Claude ว่า “เช็กเครื่องให้หน่อย” (รันคำสั่ง doctor)

**พิมพ์สั่งอย่างไร:** เช่น
- “ทำคลิป 30 วินาที แนวหักมุมสยองเบาๆ เรื่องเด็กอยู่บ้านคนเดียวแล้วโทรศัพท์ดัง”
- “ทำคลิปหักมุม เรื่องแจ้งเตือนจากกล้องวงจรปิดที่แม่บอกว่าพังไปแล้ว”
- “ทำเรื่องลิฟต์ที่กดชั้นที่ไม่มีอยู่ ให้เห็นหลักฐานบนหน้าจอมือถือ”
- “แก้คลิปเมื่อกี้ ให้ฉากสุดท้ายตัดดำแล้วขึ้นคำว่า (จบ) แล้วเรนเดอร์ใหม่”

**ได้อะไรกลับมา:** MP4 1080×1920 พร้อมเสียงพากย์ เพลง และเสียงประกอบ ไฟล์ซับ SRT และสรุปงาน (มีบรรทัดแจ้งว่าใช้เสียง AI/เรื่องแต่งให้แปะในโพสต์) อยู่ใน `./videos/<วันที่>_<ชื่อ>/renders/` เฟรมแรกของคลิปคือภาพปก

**เสียงให้ดีขึ้น (ไม่บังคับ):** ใช้เสียงฟรี edge-tts ได้เลย ถ้าอยากได้เสียงธรรมชาติขึ้น ใส่ key ของ Gemini, ElevenLabs, OpenAI หรือ Cloudflare ได้ ดู `references/ai-providers.md` (key อยู่ในเครื่องคุณเท่านั้น ห้ามพิมพ์ในแชต) ถ้าไม่มี key หรือเรียกไม่สำเร็จ จะใช้แบบฟรีให้อัตโนมัติ

**ถ้าติดปัญหา:** รัน doctor ซ้ำ หรือดู `references/troubleshooting.md`

You write the story (`captions.js`) and the scene data (`SCENE` in `index.html`: sets, moods, lights, actors, events; no engine code); `scripts/twist-story.mjs` does validation, voice, timing, sound, snapshots, cover, SRT and render. Everything is free and stays on the user's machine. This skill is free for everyone (no account, no key, no payment). Cost per clip: $0. No AI images, no downloaded models, no CDN at render time (the kit, GSAP and Kanit are bundled; Kanit is SIL OFL). Vertical 9:16 only.

```bash
TW="<this skill's folder>/scripts/twist-story.mjs"    # e.g. ~/.claude/skills/genhaha-twist-story/scripts/twist-story.mjs (quote it)
node "$TW" doctor                                    # Node 22+, ffmpeg, bundled engine, Chrome, HyperFrames, edge-tts
```
If `doctor` shows something missing, tell the user the exact install line it printed and wait. Every command takes `--project <dir>` (default: current directory).

## Look
- Canvas 1080×1920 (9:16), plain SVG + GSAP (no GPU, no blur / blend-mode / mask). Flat cartoon people (big round head, slim body, dot eyes, no outlines, no nose) in ordinary Thai places: bedroom, living room, CCTV view of the living room, gate (night / day), alley, upstairs corridor, hospital ward, wooden door, fence. A shot's **mood** (night-cold, horror-dim, evening, day-warm, cctv) darkens and tints the place; **lights** (lamp cone, window slab, spot, phone glow, light under a door) lift parts of it.
- Evidence overlays: time chip, red dashed clue ring, note / plaque / plate cards, phone screens (alert, chat, order list, cameras), a CCTV frame with REC and a running clock, sound wave pill, end card "(จบ)".
- Cast: girl, mom, figure (can face away), grandpa, rider, boy, aunt, dad; 12 faces, 15 poses; props sofa, tv, lamppost, lamp, door, parcel, camera ... 
- Subtitles: heavy white Thai (Kanit ExtraBold) with a dark stroke at y ≈ 1310; the `[keyword]` of a line turns gold the moment it is spoken. Phone safe area: text only inside y 250-1520 and not right of x 960 below y 900 (`check` measures it).
- Never: emoji, glass cards, camera shake on every shot, letter-spaced Thai, real people / brands / logos, name tags on characters unless asked.

## Step 0 — ask the user first (once)
Ask **once**, in one short friendly message in the user's language; skip what is already answered; "ตามสะดวก" = defaults.
1. **The story** — a short spooky or family twist (what seems normal → the small wrong thing → the evidence → the turn). 2. **Length** (default 30 s) and the place (home at night is the default). 3. Narrated Thai by default (edge-tts voice, free); a man (Niwat) or a woman (Premwadee) voice.

## Steps
1. **Brief** — topic, language (`th` default), length. 6-8 shots of 3-5 s. Fiction only: invented people and places, no real victims. The summary gives the disclosure line.
2. **Craft** — read `references/twist-story-craft.md` (every set, prop, cast, face, pose, light, event and time string; recipes). A new clip = rewrite `captions.js` and `SCENE` + the `<section data-shot>` list in `index.html`; never `engine/*`.
3. **Scaffold** — `node "$TW" new <slug> --title "…" [--blank] [--lang en]` → `./videos/<date>_<slug>/` with the working 25 s demo to edit (`--blank` = 2 shots).
4. **Script** — `captions.js`: one chunk per spoken line (≤ ~26 Thai letters per subtitle row), numbers as Thai words, a unique `key`, `[keyword]` in square brackets (1 per line at most), `sfx`, `pause`. Thai ≈ 14.4 characters per second. Hook in the first line.
5. **Scene** — `SCENE` in `index.html`: `pack`, `cast`, and per shot `set`, `mood`, `cam`, `lights`, `actors`, `props`, `events` (times from `"@key:word"`). Wrong names produce a red card / named errors with "Did you mean".
6. **Voice** — `node "$TW" voice` (free edge-tts, cached per line; if throttled wait a minute and retry once, never loop) → `assets/voice/voiceover.wav`, `timing.js`, every `<section>` retimed.
7. **Check** — `node "$TW" check`: SCENE errors (the path is named), script warnings, `publish.ai_disclosure`, HyperFrames check, safe area. Fix every error.
8. **Look at the shots** — `node "$TW" snapshot` (a frame per caption line; or `--at 1.5,5,8`) then Read `renders/frames/sheet.jpg`. Check: faces and cards above y 1300, evidence readable, not too dark to see, the ring on the right thing, the lower third is the subtitle.
9. **Cover** — `node "$TW" cover --at 1.5 [--title "…"]` (it becomes the first 0.1 s).
10. **Sound** — `node "$TW" sfx --list` (heartbeat, horror_hit, riser, light_buzz, ding, notif, creak, door_slam, footsteps ...); `video.json → music { mood: dark|calm|none, level 0.12 }`, `sfx { scene_cut: "whoosh" }`. Leave the line before a hit silent.
11. **Render** — `node "$TW" render` → `renders/<slug>-final.mp4`, `<slug>.th_TH.srt`, `-summary.md`. About 1.3 s of work per clip second on a laptop (measured: the whole command took 32 s for the 25 s demo, 19 s of it the HyperFrames render). Intermediates are deleted.
12. **Verify** — `node "$TW" frames --video renders/<slug>-final.mp4 --every 3` and Read the sheet; `ffprobe` for size and duration. You cannot listen: tell the user which sounds to check by ear.

## Rules that matter
- Original stories and invented characters only: no real people or faces, no real brands or logos, no real private victims. Mild scares only (no gore, no harm to children shown). `video.json → publish.ai_disclosure` must be filled (`check` fails without it).
- 14.4 Thai characters per second, hook in the first line, shots 3-5 s (never under 2.5 s: add a `pause` on the next shot's first line to hold a picture longer), a natural different closing each clip (cut to black + "(จบ)" works), no stock "comment below".
- Text only inside y 250-1520 and left of x 960 below y 900; keep faces, phone screens and cards above y 1300 (the subtitle lane); one gold `[keyword]` per line, never on every line.
- Everything is a function of time: no `Math.random` / `Date.now` / `requestAnimationFrame`; keep GSAP and fonts local. Do not put a `filter`, blend mode or `z` tween in the page (it turns off fast capture).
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
