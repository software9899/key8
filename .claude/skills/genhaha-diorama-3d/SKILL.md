---
name: genhaha-diorama-3d
description: "ทำคลิปแนวตั้ง 9:16 เรื่องเล่าสั้นสนุกในฉากจำลอง 3 มิติตัวจิ๋วบนแผ่นพื้น มุมสามส่วนสี่ คนตัวจิ๋วมีข้อต่อจริง เดิน วิ่ง กระโดดลงสระ ฉาก 3 แบบ (สระ ถนน ตลาดกลางคืน) พาเลตต์ 4 แสง 5 ท่า 28 พร็อพ 38 กล้อง 8 แบบ พิมพ์เป็นพิกเซล 64 สี มีเส้นหมึก ซับไทยคมชัด เสียงกับเพลงสังเคราะห์เอง เหมาะกับเรื่อง what-if กีฬา ฉากเมือง ไม่เหมาะกับกราฟหรือใบหน้าที่ต้องแสดงอารมณ์ เสียงพากย์ไทยฟรี (edge-tts) ฟรี ทำงานบนคอมของคุณใน Claude Code ไม่ต้องมี API key English: make a vertical 9:16 short story in a toy-scale 3D diorama (pool, street or night market) with jointed toy people, a 64-colour pixel-printed look with ink lines, crisp Thai subtitles; free edge-tts voice, synthesized sound and music, runs locally in Claude Code, no API key. Adapted from sloemo01/diorama (MIT)."
---
<!-- genhaha:75737766697d -->
# Toy-scale 3D diorama (runs locally, free)

## วิธีใช้ (สำหรับผู้ใช้ — Claude ข้ามส่วนนี้ได้)

**ทำอะไรได้:** ทำคลิปแนวตั้ง 20–35 วินาที เป็นเรื่องเล่าสั้นสนุกที่เกิดในฉากจำลอง 3 มิติตัวจิ๋วบนแผ่นพื้น มองมุมสามส่วนสี่ คนตัวจิ๋วมีข้อต่อจริง เดิน วิ่ง กระโดดลงสระ ชูป้ายคะแนน ภาพถูก "พิมพ์" เป็นพิกเซลพาเลตต์ 64 สีมีเส้นหมึก ซับไทยคมชัด มีเสียงตูมและเสียงประกอบกับเพลงที่สังเคราะห์เอง ฉากให้เลือก 3 แบบ (สระหมู่บ้าน หัวมุมถนน ตลาดกลางคืน) เหมาะกับเรื่อง what-if กีฬาและการแข่งขัน เหตุการณ์ในเมือง ผจญภัยแบบของเล่น ไม่เหมาะกับกราฟหรือตัวเลขเยอะ ใบหน้าที่ต้องแสดงอารมณ์ละเอียด หรือภาพสมจริง ฟรี ไม่ต้องมี API key

**ต้องมีอะไร:** Claude Code บนคอม พร้อม Node.js 22+, ffmpeg, Python กับ edge-tts (หรือ uv) และ Chrome หรือ Edge (ตัวใดตัวหนึ่ง) ภาพเป็น 3 มิติจริง (WebGL) จึงเร็วที่สุดบนเครื่องที่มี GPU (Mac ชิป Apple, การ์ดจอทั่วไป) เครื่องที่ไม่มี GPU ใช้ `--software` ได้แต่ช้ากว่ามาก ต่ออินเทอร์เน็ตได้ตอนสร้างเสียงพากย์กับครั้งแรกที่ใช้ HyperFrames (GSAP, three.js และฟอนต์มากับสกิลแล้ว)

**ติดตั้ง:** แตก zip ลงโฟลเดอร์สกิล เช่น `mkdir -p ~/.claude/skills && unzip -o ~/Downloads/genhaha-diorama-3d.zip -d ~/.claude/skills/` แล้วเปิด Claude Code ใหม่ พิมพ์ `/skills` จะเห็นสกิลนี้ ครั้งแรกบอก Claude ว่า "เช็กเครื่องให้หน่อย" (รันคำสั่ง doctor)

**พิมพ์สั่งอย่างไร:** เช่น
- "ทำคลิป 25 วินาที ฉากจำลองตัวจิ๋ว แข่งกระโดดน้ำที่สระหมู่บ้าน ตอนจบแชมป์คือเป็ดยาง"
- "ทำคลิปตลาดกลางคืน ป้าขายหมูปิ้งกับลุงขายหมูปิ้งแข่งกันลดราคา ใช้พาเลตต์นีออน"
- "ทำคลิปหัวมุมถนนยามเย็น ซอมบี้เดินมาที่ร้านสะดวกซื้อ แต่ทุกคนไม่สนใจ"
- "แก้คลิปเมื่อกี้ ช็อตสามให้กล้องใกล้ขึ้น แล้วเรนเดอร์ใหม่"

**ได้อะไรกลับมา:** MP4 1080×1920 พร้อมเสียงพากย์ เพลง และเสียงประกอบ ไฟล์ซับ SRT และสรุปงาน (มีบรรทัดแจ้งว่าใช้เสียง AI ให้แปะในโพสต์) อยู่ใน `./videos/<วันที่>_<ชื่อ>/renders/` ฟังเสียงและดูการเคลื่อนไหวก่อนโพสต์เสมอ

**เสียงให้ดีขึ้น (ไม่บังคับ):** ใช้เสียงฟรี edge-tts ได้เลย ถ้าอยากได้เสียงธรรมชาติขึ้น ใส่ key ของ Gemini, ElevenLabs, OpenAI หรือ Cloudflare ได้ ดู `references/ai-providers.md` (key อยู่ในเครื่องคุณเท่านั้น ห้ามพิมพ์ในแชต) ถ้าไม่มี key หรือเรียกไม่สำเร็จ จะใช้แบบฟรีให้อัตโนมัติ เพลงในคลิปสังเคราะห์เองฟรี สกิลนี้ไม่เรียกบริการเพลงที่คิดเงิน

**ถ้าติดปัญหา:** รัน doctor ซ้ำ หรือดู `references/troubleshooting.md`

**เครดิต:** ดัดแปลงโครงสร้างภาพและแนวคิดจาก sloemo01/diorama (MIT, v5.7.0, https://github.com/sloemo01/diorama) ดู `template/CREDITS.md` และ `template/LICENSE-diorama-sloemo01.txt` ฟอนต์ Kanit (SIL OFL), three.js (MIT), GSAP (GreenSock standard no-charge licence)

You write the script (`captions.js`) and the scene data (`scene.js`: set, palette, mood, cast, shots with camera and actors; plain data, never functions); `scripts/diorama-3d.mjs` does validation, voice, timing, sound, snapshots, cover, SRT and render. Everything is free and stays on the user's computer.

```bash
SK="<this skill's folder>/scripts/diorama-3d.mjs"    # e.g. ~/.claude/skills/genhaha-diorama-3d/scripts/diorama-3d.mjs (quote it)
node "$SK" doctor                                     # Node 22+, ffmpeg, bundled kit, Chrome, WebGL (GPU or software), HyperFrames, edge-tts
```
If `doctor` shows something missing, tell the user the exact install line it printed and wait. Every command takes `--project <dir>` (default: current directory).

## Look
- Canvas 1080×1920 (9:16 only). A real 3D scene (three.js) of a small slab with jointed toy people, drawn at 540×960, snapped to a 64-colour palette with ordered dither and an ink contour, then scaled up once (`look: "pixel"`; `toon` and `pixel-toon` keep smoother flats). Soft light and shadows. Every frame is a function of time.
- Subtitles (Kanit, karaoke accent) grow upward from y 1500 and a short stamp sits near the top; there is no other text. Text stays inside y 250–1520.
- **3 sets** (`pool` `street` `market`), **4 palettes** (`day` `dusk` `neon` `pastel`), **5 moods** (`day` `golden` `dusk` `night` `party`), **3 looks**, **28 poses**, **7 gaits**, **38 props**, **8 camera presets** and **10 camera moves**, **6 effects** (splash, ripples, wake, confetti, smoke, sparkle). A jump into the pool makes the splash and its sound by itself.
- **Camera:** the lens is narrow, so people are small unless you aim at them: close and medium shots use `tg` (chest height of the person), `fov: 22`, `dist` 15–22 (close shot on one person about 22). `hero` / `wide` / `top` show the whole slab and make people tiny (60–80 px): use one for the opening, then cut closer. The market `hero` shot especially: open on `dist: 40` and cut to `dist: 22` shots on one stall. The camera must not sit inside a prop (an error names it).
- Credits: post pass, body proportions, stage and camera-fit ideas adapted from sloemo01/diorama (MIT); Kanit (SIL OFL 1.1); three.js r169 (MIT); GSAP (GreenSock standard no-charge licence). See `template/CREDITS.md`.
- Never: emoji, glass cards, camera shake as a habit, letter-spaced Thai, photos or AI pictures, brand logos, real people drawn as toys, a name or slug chip, text outside y 250–1520.

## Step 0 — ask the user first (once)
Ask **once**, in one short friendly message in the user's language; skip what is already answered; "ตามสะดวก" = defaults.
1. **The story** (a contest, a what-if, a day in the market, a zombie visit) and who is in it; 2. **Length** (default 25 s) and language (Thai default); 3. **Place and mood**: pool / street / market, day / evening / night; 4. **Voice**: free edge-tts by default (Pro with the user's own key is optional).

## Steps
1. **Brief** — story, language (`th` default), length, set, palette, mood. 5–8 shots of 3–5 s, one idea each. It is fiction by default: say so; a real fact in the narration needs a source (`video.json → story.fact_notes`, `publish.sources`).
2. **Craft** — read `references/diorama-3d-craft.md` (script rules, scene data keys, camera framing, weaknesses). A new clip = rewrite `captions.js` and `scene.js`; never the `diorama-*.mjs` kit files.
3. **Scaffold** — `node "$SK" new <slug> --title "…" [--blank] [--lang en] [--silent]` → `./videos/<date>_<slug>/` with the working 21 s demo to edit (`--blank` = 2 shots; `--silent` = no voice).
4. **Script** — `captions.js`: one chunk per spoken line (35–60 Thai characters so a shot stays 3 s or more, a unique `key`, numbers as Thai words, `[highlight word]`, optional `sfx`). 14.4 Thai characters per second. Hook in the first line.
5. **Scene** — `scene.js`: `const SCENE = { set, palette, mood, look, cast: { … }, shots: { <shotId>: { stamp, cam, actors, fx, … } } }`, plain data. Aim every camera with `tg`; tie jumps, cheers and confetti to spoken words with `"@key:word"`. `node "$SK" catalog` lists every valid name.
6. **Sync + lint** — `node "$SK" sync` (checks the data with the very code the page runs, then writes the `<section data-shot>` list; run again after adding or removing shots). Every error names the path, the valid values and a fix.
7. **Voice** — `node "$SK" voice` (free edge-tts, cached per line; if throttled wait a minute and retry once, never loop) → `assets/voice/voiceover.wav`, `timing.js`, every `<section>` retimed. Then `sync` again (word-anchored times need the voice). If edge-tts keeps failing: a Pro key (`references/ai-providers.md`) or a silent clip (`sync --silent`), and say which you used.
8. **Check** — `node "$SK" check`: scene errors and warnings, script warnings (a shot under 2.5 s on screen), `publish.ai_disclosure`, page opens in Chrome, HyperFrames check, safe area. Fix every error.
9. **Look at the shots** — `node "$SK" snapshot` (one frame near the END of every shot) and `--at 1.5,6,…`, then Read `renders/frames/sheet.jpg`. Check: people are big enough (not tiny), nobody is cut off, the subtitle does not hide the action, no prop fills the frame.
10. **Cover** — `node "$SK" cover --at 2.5` (a frame with the subtitle hidden; it becomes the first 0.1 s).
11. **Sound** — `node "$SK" sfx` lists the cues placed from the scene (splash, pop, ding, per-shot `sfx`) and scene-cut whooshes; `video.json → music { mood: playful|calm|warm|bright|dark|none, level 0.12 }` (free synthesized bed; your own track: `assets/music/bgm.wav` + `mood: "file"`). Quiet beats loud.
12. **Render** — `node "$SK" render` → `renders/<slug>-final.mp4`, `<slug>.th_TH.srt`, `-summary.md`. Intermediates are deleted. Expect roughly 1 s of render per 1 s of clip with a GPU (0.8 s measured on one machine); `--software` works without a GPU but is much slower.
13. **Verify** — `node "$SK" frames --video renders/<slug>-final.mp4 --every 3` and Read the sheet; `ffprobe` for size and duration. You cannot listen: tell the user which names and English words to check by ear.

## Rules that matter
- Scene data is plain data: no functions, no `=>`, no URLs; `sync` rejects code. Names come from the catalog.
- 14.4 Thai characters per second, hook in the first line, shots 3–5 s (never under 2.5 s), one idea per shot, a natural different closing each clip, no stock "comment below".
- Fiction is fine and is said to be fiction; a real claim needs a source; never present a made-up number as a statistic.
- Everything is a function of time: no `Math.random` / `Date.now` / timers; keep GSAP, three.js and fonts local.
- Say what you could not check: unless the user says so, nobody has listened to the audio or watched the motion of your clip.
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
