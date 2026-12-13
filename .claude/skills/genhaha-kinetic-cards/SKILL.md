---
name: genhaha-kinetic-cards
description: ทำคลิปตัวอักษรเคลื่อนไหว (kinetic type) คำยักษ์บนการ์ดสี ดำ/ครีม/ส้ม สลับกัน ทุกคำขึ้นตรงที่เสียงพูดคำนั้น ดูรู้เรื่องแม้ปิดเสียง มี 5 ฉากสำเร็จรูป (เปิดเรื่อง ประโยคเด็ด ตัวเลขนับ ลิสต์ สรุป) เขียนเป็นข้อมูล รองรับทั้งแนวตั้ง 9:16 (TikTok/Reels/Shorts) และแนวนอน 16:9 (YouTube/ทีวี) เสียงพากย์ไทยฟรี (edge-tts) เพลงและเสียงประกอบสร้างจากโค้ด ทำงานบนคอมของคุณใน Claude Code ฟรี ไม่ต้องมี API key. English: make a kinetic-type explainer, giant words on black / cream / orange colour cards, every word lands exactly when spoken (works with sound off), 5 ready scene types (opener, punch, number, list, summary) written as data, in vertical 9:16 (default) or wide 16:9, locally and free with edge-tts, synthesized SFX and music.
---
<!-- genhaha:59e457919da0 -->
# Kinetic Cards — giant words on colour cards, every word lands when spoken (runs locally, free)

## วิธีใช้ (สำหรับผู้ใช้ — Claude ข้ามส่วนนี้ได้)

**ทำอะไรได้:** ทำคลิปตัวอักษรเคลื่อนไหว 20–60 วินาที คำยักษ์วิ่งเข้าบนการ์ดสีดำ ครีม ส้ม สลับกัน **ทุกคำขึ้นตรงจังหวะที่เสียงพูดคำนั้น** จึงดูรู้เรื่องแม้ปิดเสียง มีฉากสำเร็จรูป 5 แบบ คือ เปิดเรื่อง (คำตบลงทีละคำ) ประโยคเด็ด (คำเน้นใหญ่มาก มีแฟลชและสั่น) ตัวเลขนับขึ้นนับลง (มีมิเตอร์แบต/แถบ) ลิสต์ (ขั้นตอน 1 2 3 หรือข้อความเด้งเข้า) และสรุป (แถวที่กำลังพูดเปลี่ยนเป็นสีส้ม) เหมาะกับเรื่องผี/ระทึก ข่าวสั้น ตัวเลขเดียวที่ต้องจำ ลิสต์ขั้นตอน คำคม ภาพวาดจากโค้ดล้วน ไม่มีภาพ AI ไม่มีตัวละคร ฟรี ไม่ต้องมี key

**เลือกรูปทรงได้:** แนวตั้ง 9:16 (1080×1920 สำหรับ TikTok / Reels / Shorts) เป็นค่าเริ่มต้น หรือแนวนอน 16:9 (1920×1080 สำหรับ YouTube / ทีวี) ข้อมูลฉากชุดเดียวกันใช้ได้ทั้งสองแบบ แนวนอนจัดตัวอักษรชิดซ้ายและใหญ่ขึ้น ลิสต์เป็น 2 คอลัมน์ ไม่ใช่แค่ขยายภาพแนวตั้ง

**ต้องมีอะไร:** Claude Code บนคอม (Mac, Windows หรือ Linux) พร้อม Node.js 22+, ffmpeg, Python กับ edge-tts (หรือ uv), Chrome หรือ Edge (ไม่ต้องมี GPU) และต่ออินเทอร์เน็ตได้ตอนสร้างเสียงพากย์และครั้งแรกที่ใช้ HyperFrames (GSAP และฟอนต์มากับสกิลแล้ว) ใช้บน claude.ai เว็บไม่ได้ เพราะต้องเรนเดอร์บนเครื่องของคุณ

**ติดตั้ง:** แตก zip ลงโฟลเดอร์สกิล เช่น `mkdir -p ~/.claude/skills && unzip -o ~/Downloads/genhaha-kinetic-cards.zip -d ~/.claude/skills/` แล้วเปิด Claude Code ใหม่ พิมพ์ `/skills` จะเห็นสกิลนี้ ครั้งแรกบอก Claude ว่า “เช็กเครื่องให้หน่อย” (รันคำสั่ง doctor)

**พิมพ์สั่งอย่างไร:** เช่น
- “ทำคลิปตัวอักษรเคลื่อนไหว 35 วินาที เรื่องผีข้อความจากเบอร์ตัวเอง แนวตั้งสำหรับ TikTok”
- “ทำคลิป 16:9 สำหรับ YouTube 45 วินาที เรื่องทำไมแบตมือถือเหลือ 1% แล้วหมดเร็ว”
- “ทำคลิปสรุป 3 ข้อ วิธีเก็บเงินเดือนละหนึ่งพันบาท แนวตั้ง ภาษาไทย”
- “เปลี่ยนคลิปเมื่อกี้เป็นแนวนอน แล้วเรนเดอร์ใหม่”

**ได้อะไรกลับมา:** MP4 แนวตั้ง 1080×1920 หรือแนวนอน 1920×1080 พร้อมเสียงพากย์ เพลง และเสียงประกอบ ไฟล์ซับ SRT และสรุปงาน (มีบรรทัดแจ้งว่าใช้ AI ให้แปะในโพสต์) อยู่ใน `./videos/<วันที่>_<ชื่อ>/renders/` เฟรมแรกของคลิปคือภาพปก

**เสียงให้ดีขึ้น (ไม่บังคับ):** ใช้เสียงฟรี edge-tts ได้เลย ถ้าอยากได้เสียงธรรมชาติขึ้น ใส่ key ของ Gemini, ElevenLabs, OpenAI หรือ Cloudflare ได้ ดู `references/ai-providers.md` (key อยู่ในเครื่องคุณเท่านั้น ห้ามพิมพ์ในแชต) ถ้าไม่มี key หรือเรียกไม่สำเร็จ จะใช้แบบฟรีให้อัตโนมัติ

**ถ้าติดปัญหา:** รัน doctor ซ้ำ หรือดู `references/troubleshooting.md`

You write the script (`captions.js`) and the whole video as data (the `SCENES` array in `index.html`); `scripts/kinetic.mjs` does validation, voice, word timing, sound, snapshots, cover, SRT and render. Everything is free and stays on the user's machine. Cost per clip: $0. No images, no downloaded models, no CDN at render time (the engine, GSAP and Kanit are bundled).

```bash
KC="<this skill's folder>/scripts/kinetic.mjs"     # e.g. ~/.claude/skills/genhaha-kinetic-cards/scripts/kinetic.mjs (quote it)
node "$KC" doctor                                   # Node 22+, ffmpeg, bundled engine, Chrome, HyperFrames, edge-tts
```
If `doctor` shows something missing, tell the user the exact install line it printed and wait.

## Look
- Full-bleed colour cards that change every 2 scenes: black `#0d0d0d`, cream `#f4ecd8`, orange `#ff6a1f` (K K C C O O). Giant Kanit ExtraBold words, one accent colour (the `*word*` in orange or cream), faint moving dots, a slow push-in, wipe cuts, a white flash and a small shake on the accent of a punch, a black frame on a "lights out" word.
- Two real compositions from the SAME data: **9:16** (1080×1920) centred type, rows fitted to the phone safe width, list in one column; **16:9** (1920×1080) left-aligned larger type, lists in two columns, summary = giant title on the left + cards on the right. Chosen with `new --aspect 9:16|16:9` or `kinetic aspect 16:9`, stored in `video.json` (`aspect`, `width`, `height`); every command reads it.
- Every card carries a small spoken line (sound-off subtitles, the spoken word brightens), a thin progress rail and a `02 / 06` counter, so the lower half of the frame is never empty.
- Safe area (measured by `check` every 0.5 s): 9:16 text inside y 250–1520 and nothing right of x 960 below y 900; 16:9 text inside x 90–1830, y 60–1000 (spoken line near y 850).
- Sound is synthesized (no samples): a soft whoosh on cuts, per-line cues (`slam`, `pop`, `heartbeat`, `riser`, `horror_hit` …), a procedural music bed ducked under the voice. Never: emoji, glass cards, images, real faces.

## Step 0 — ask the user first (once)
Before writing anything, ask **once**, in one short friendly message in the user's language (use the question tool if you have one). Skip every item already answered; never block the clip on it. "ตามสะดวก" / "แล้วแต่" = take the defaults.
1. **The topic** — what is the clip about (a short story, one number to remember, a how-to in 3 steps, a summary, a quote) and the angle or mood (spooky, funny, serious).
2. **Length** — 20–60 s (default 35 s).
3. **Language** — Thai (default) or English. The clip is **narrated** (free edge-tts voice); a silent version is possible on request.
4. **Shape** — "vertical 9:16 for TikTok / Reels / Shorts, or wide 16:9 for YouTube / TV?" (default vertical). If they want both, make one and run `kinetic aspect` for the other (same data, new layout).
Pro voices (the user's own key) are optional and never asked for in chat; if the user wants them, run `node "$KC" keys` and follow `references/ai-providers.md`.

## Steps
1. **Brief** — topic, language, length, aspect. Plan 5–8 scenes of 3–6 s: opener (3–4 short lines) → punch → number → list → punch → summary → a short closing line. Say facts only when you are confident; note every claim you could not verify (you will tell the user).
2. **Craft** — read `references/kinetic-craft.md` (the 5 scene types, both shapes, script rules, lessons). A new clip = rewrite `captions.js` and `SCENES` + the `<section data-shot>` list in `index.html` — never `engine/*`.
3. **Scaffold** — `node "$KC" new <slug> --title "…" [--aspect 9:16|16:9] [--lang en] [--blank]` → `./videos/<date>_<slug>/` with the working 27 s ghost-story demo (6 scenes) to edit; `--blank` = a 2-scene skeleton.
4. **Script** — `captions.js`: one chunk per spoken line, numbers as words, a unique `key`, `pause`, `sfx`. Thai ≈ 14.4 characters per second. **The hook is 3–4 short lines (a slam every ~1.2 s), never two long ones.** Every word drawn must be said.
5. **Scenes** — `SCENES` in `index.html`, one per shot, using only the 5 types; wrong names give named errors with "Did you mean".
6. **Voice** — `node "$KC" voice` (free edge-tts, cached per line; if the service throttles wait a minute and retry once, never loop) → `assets/voice/voiceover.wav`, `timing.js` (line times and the time of every character), every `<section>` retimed to the voice.
7. **Check** — `node "$KC" check`: named SCENES errors, script warnings, aspect consistency, `publish.ai_disclosure` present, HyperFrames check, safe area of the aspect. Fix every error.
8. **Look at the scenes** — `node "$KC" snapshot` (one frame per spoken line; `--at 1,5,9` for exact seconds), open `renders/frames/sheet.jpg` with Read and LOOK: words landed, nothing clipped or overlapping, lists/summary balanced, spoken line ≤ 2 rows. Fix and repeat. To see the other shape: `node "$KC" aspect 16:9` then snapshot again.
9. **Cover** — `node "$KC" cover --at 4.0 [--title "…|*…*"]`: laid over the first 0.1 s so the first frame is the thumbnail. Pick a second when the words have fully landed.
10. **Sound** — `node "$KC" sfx --list`; `video.json → music { mood: dark|calm|warm|bright|playful|none, level 0.12 }`, `sfx { scene_cut: "whoosh" }`. Prefer quiet to loud.
11. **Render** — `node "$KC" render` → `renders/<slug>-final.mp4`, `<slug>.th_TH.srt`, `<slug>-summary.md`. Intermediates are deleted; the render refuses to start while SCENES has errors and checks with ffprobe that the file is 1080×1920 or 1920×1080.
12. **Verify** — `node "$KC" frames --video renders/<slug>-final.mp4 --every 3` and Read the sheet; the render prints size, duration and audio level. You cannot listen: tell the user which sounds to check by ear (voice and any English words, the cue sounds, music level under the voice, whether the words land on the spoken syllable).

## Rules that matter
- Original designs only. No real people or faces, no real brands or logos, no real private victims. Fiction is labelled: `video.json → publish.ai_disclosure` must be filled — `check` fails without it and the summary gives the line to paste into the post. Say facts only when you are confident, keep claims general, no invented statistics or quotes, and list in your reply every fact you could not verify.
- No emoji, no glass cards, no images, no letter-spaced Thai. Text only inside the safe area of the aspect.
- Narration 14.4 Thai characters per second (`voice` applies the tempo and prints the result); hook = 3–4 short lines; scenes 2.5–8 s; a natural, different closing each clip (no stock "comment below" formula).
- Every pixel is a function of time: no `Math.random` / `Date.now` / `requestAnimationFrame`; GSAP and fonts stay local (no CDN) so the render works offline.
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
