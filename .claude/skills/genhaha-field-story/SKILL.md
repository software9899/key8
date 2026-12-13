---
name: genhaha-field-story
description: ทำคลิปแนวตั้ง 9:16 เรื่อง "ถ้าเจอเหตุนี้ ต้องทำอย่างไร" (เอาตัวรอด ความปลอดภัยในชีวิตประจำวัน เช่น หมาจรไล่ น้ำมันในกระทะลุกไฟ ลมแดด) ฉากตัดกระดาษหลายชั้นใต้แสงอุ่นแบบหนัง คนผอมหัวกลม ของที่ขยับได้ (กระทะติดไฟ ฝาเลื่อนปิด) นาฬิกา HUD เช็กลิสต์ที่ติ๊กตามเสียงพูด การ์ดข้อเท็จจริงพร้อมบรรทัดที่มา ซับไทย+อังกฤษ เสียงพากย์ไทยฟรี (edge-tts) เพลงและเสียงประกอบสร้างจากโค้ด ฟรีสำหรับทุกคน ทำงานบนคอมของคุณใน Claude Code ไม่ต้องมี API key. English: make a calm vertical 9:16 "what to do if..." survival / everyday-safety short locally and free: layered paper-cut scenery under warm film light, slim round-headed people, props that act, a HUD clock, a checklist that ticks with the spoken line, fact cards with a source line, Thai + English subtitles, free edge-tts voice, synthesized SFX and music, no API key.
---
<!-- genhaha:35fbd1a5dda6 -->
# Field story — "what to do if..." survival shorts (runs locally, free)

## วิธีใช้ (สำหรับผู้ใช้ — Claude ข้ามส่วนนี้ได้)

**ทำอะไรได้:** ทำคลิปแนวตั้ง 25–60 วินาที สอนวิธีเอาตัวรอดและความปลอดภัยในชีวิตประจำวันแบบเล่าเรื่องใจเย็น เช่น "ถ้ากระทะน้ำมันลุกเป็นไฟ", "ถ้าหมาจรไล่ตอนวิ่งเช้า" ภาพเป็นฉากตัดกระดาษหลายชั้นใต้แสงอุ่นแบบหนัง มีคนผอมหัวกลมที่หันหน้าได้ ของที่ขยับได้จริง นาฬิกา HUD เช็กลิสต์ที่ติ๊กตามคำที่พูด การ์ดข้อเท็จจริงที่มีบรรทัดแหล่งที่มา ซับไทยพร้อมอังกฤษ ฟรีสำหรับทุกคน ไม่ต้องมี key ภาพทั้งหมดวาดจากโค้ด ไม่มีภาพ AI ไม่มีค่าใช้จ่าย ข้อเท็จจริงทุกข้อต้องจริงและมีที่มา (WHO กระทรวงสาธารณสุข สภากาชาด หน่วยดับเพลิง)

**ต้องมีอะไร:** Claude Code บนคอม (Mac, Windows หรือ Linux) พร้อม Node.js 22+, ffmpeg, Python กับ edge-tts (หรือ uv) และ Chrome หรือ Edge (ตัวใดตัวหนึ่ง) และต่ออินเทอร์เน็ตได้ตอนสร้างเสียงพากย์กับครั้งแรกที่ใช้ HyperFrames (GSAP และฟอนต์ IBM Plex Sans Thai มากับสกิลแล้ว) ถ้าเครื่องไม่มี Chrome ให้รัน `field-story chrome` ใช้บน claude.ai เว็บไม่ได้ เพราะต้องเรนเดอร์บนเครื่องของคุณ

**ติดตั้ง:** แตก zip ลงโฟลเดอร์สกิล เช่น `mkdir -p ~/.claude/skills && unzip -o ~/Downloads/genhaha-field-story.zip -d ~/.claude/skills/` แล้วเปิด Claude Code ใหม่ พิมพ์ `/skills` จะเห็นสกิลนี้ ครั้งแรกบอก Claude ว่า “เช็กเครื่องให้หน่อย” (รันคำสั่ง doctor)

**พิมพ์สั่งอย่างไร:** เช่น
- “ทำคลิป 40 วินาที ถ้าหมาจรวิ่งไล่ตอนเราวิ่งเช้า ต้องทำอย่างไร”
- “ทำคลิปเอาตัวรอด เรื่องน้ำมันในกระทะลุกไฟ ให้เห็นฝาเลื่อนปิดแล้วไฟดับ”
- “ทำคลิปเรื่องถูกไฟฟ้าดูดในบ้าน อย่าจับตัวคนก่อน ให้ตัดไฟ แล้วโทร 1669”
- “แก้คลิปเมื่อกี้ ให้การ์ดข้อเท็จจริงอยู่ช็อตที่สาม แล้วเรนเดอร์ใหม่”

**ได้อะไรกลับมา:** MP4 1080×1920 พร้อมเสียงพากย์ เพลง และเสียงประกอบ ไฟล์ซับ SRT และสรุปงาน (มีบรรทัดแจ้งว่าใช้เสียง AI ให้แปะในโพสต์) อยู่ใน `./videos/<วันที่>_<ชื่อ>/renders/` เฟรมแรกของคลิปคือภาพปก

**เสียงให้ดีขึ้น (ไม่บังคับ):** ใช้เสียงฟรี edge-tts ได้เลย ถ้าอยากได้เสียงธรรมชาติขึ้น ใส่ key ของ Gemini, ElevenLabs, OpenAI หรือ Cloudflare ได้ ดู `references/ai-providers.md` (key อยู่ในเครื่องคุณเท่านั้น ห้ามพิมพ์ในแชต) ถ้าไม่มี key หรือเรียกไม่สำเร็จ จะใช้แบบฟรีให้อัตโนมัติ

**ข้อควรรู้:** คลิปนี้ให้ความรู้ทั่วไป ไม่ใช่คำแนะนำทางการแพทย์ ถ้ามีเหตุจริงให้โทร 1669 (การแพทย์ฉุกเฉิน) หรือ 199 (ดับเพลิง) ผู้ทำคลิปต้องตรวจข้อเท็จจริงกับแหล่งที่มาอีกครั้งก่อนเผยแพร่

**ถ้าติดปัญหา:** รัน doctor ซ้ำ หรือดู `references/troubleshooting.md`

You write the script (`captions.js`) and the scene data (`scene.js`: light, set, actors, props, overlays; no engine code); `scripts/field-story.mjs` does validation, voice, timing, sound, frames, cover, SRT and render. Everything is free and stays on the user's machine. Free for everyone (no account, no key, no payment). Cost per clip: $0. No AI images, no downloaded models, no CDN at render time (the kit, GSAP and IBM Plex Sans Thai are bundled; the font is SIL OFL, see `template/NOTICE.md`). Vertical 9:16 only.

```bash
FST="<this skill's folder>/scripts/field-story.mjs"    # e.g. ~/.claude/skills/genhaha-field-story/scripts/field-story.mjs (quote it)
node "$FST" doctor                                    # Node 22+, ffmpeg, bundled engine, Chrome, HyperFrames, edge-tts
```
If `doctor` shows something missing, tell the user the exact install line it printed and wait. Every command takes `--project <dir>` (default: current directory).

## Look
- Canvas 1080×1920 (9:16), one 2D canvas drawn as a pure function of time (no GPU, no WebGL). Layered paper-cut scenery (far / mid / ground, blurred by depth) under warm film light, grain, a vignette and a dark fade at the bottom. Sets: soi (shophouse street), field (karst hills), room / kitchen, close-up, dark card backdrop; lights from dawn to night.
- Slim round-headed people with dot eyes who turn smoothly (side, three-quarter, front); a stray dog; props that act (a pan catches fire, a lid slides on, a tap runs, a gas knob turns off).
- Overlays: HUD clock top-left, a checklist that ticks on the spoken word, cream fact cards with a green tag and a source line, big-number and bar cards, a timer ring, a full-screen moral card with one word struck out, then the outro.
- Subtitles: bold Thai phrase at y ≈ 1250 (keywords gold, the warning phrase in a red box) with an English line under it. Phone safe area: text only inside y 250-1520 and not right of x 960 below y 900 (`check` measures it, canvas text included).
- Never: emoji, glass cards, camera shake, letter-spaced Thai, real people / brands / logos / addresses, gore.

## Step 0 — ask the user first (once)
Ask **once**, in one short friendly message in the user's language; skip what is already answered; "ตามสะดวก" = defaults.
1. **The topic** — the situation ("ถ้า... ตอนคุณ...") and who it is for. 2. **Length** (default 30-40 s). 3. Narrated Thai by default (edge-tts, free); a man (Niwat) or a woman (Premwadee) voice; English subtitle line on (default).
Free or Pro: free is the default; Pro uses the user's own provider key for a better voice (optional, billed by the provider, never asked for in chat).

## Steps
1. **Brief + facts** — topic, language (`th` default), length. **Find the real facts first**: every number and rule comes from WHO, the Thai Ministry of Public Health, the Red Cross, the national fire service (or NFPA / a national first-aid guide). Note source + date in `video.json -> story.fact_notes` and links in `publish.sources`. If you cannot name the source, drop the fact. Do not rely on memory for medical or emergency numbers.
2. **Craft** — read `references/field-story-craft.md` (every light, set, look, pose, prop, overlay, time string; the beats; recipes). `node "$FST" catalog` prints the valid names. A new clip = rewrite `captions.js`, `scene.js` and the `<section data-shot>` list in `index.html`; never `engine/*`.
3. **Scaffold** — `node "$FST" new <slug> --title "…" [--blank] [--lang en]` → `./videos/<date>_<slug>/` with the working ~28 s oil-pan-fire demo to edit (`--blank` = 2 shots).
4. **Script** — `captions.js`: one chunk per spoken line, numbers as Thai words, a unique `key`, `cap` phrases ≤ ~26 letters, `en` line per phrase, `hi` gold words, one `alert` phrase for the thing people get wrong, `sfx`. 14.4 Thai characters per second; hook first; end with the action (call 1669 / 199, go to the hospital today) when it applies.
5. **Scene** — `scene.js`: `light`, `env`, `hud { clock, list }`, `outro`, and per shot `cam`, `actors`, `props`, `ui` (every `fact` / `big` / `bars` / `stat` card has `src`), `hud` ticks. Wrong names produce a red card / named errors with "did you mean".
6. **Voice** — `node "$FST" voice` (free edge-tts, cached per line; if throttled wait a minute and retry once, never loop) → `assets/voice/voiceover.wav`, `timing.js`, every `<section>` retimed. No voice? set `video.json -> mode: "silent"`, remove the `<audio>` tag and set `data-duration` on `#root`.
7. **Check** — `node "$FST" check`: scene errors (the path is named), cards without `src`, script warnings, `publish.ai_disclosure`, HyperFrames check, safe area + subtitle lane. Fix every error.
8. **Look at the shots** — `node "$FST" frames --at 1.5,4,7,…` (a time inside every shot, and one inside each card) then Read `renders/frames/sheet.jpg` (and single `renders/frames/f-*.jpg` for detail). Check: a card hiding behind the checklist, a face under a card, text over the subtitle, an empty shot, the right thing is on fire.
9. **Cover** — `node "$FST" cover --at 1.5 [--title "…"]` (it becomes the first 0.1 s).
10. **Sound** — `node "$FST" sfx --list` (fire_crackle, pot_lid, water_tap, gas_hiss, boom, run_steps, siren, heartbeat, ding …); `video.json → music { mood: warm|calm|none, level 0.12 }`. 2-4 cues per clip on spoken words.
11. **Render** — `node "$FST" render` → `renders/<slug>-final.mp4`, `<slug>.th_TH.srt`, `-summary.md`. About 2 s of work per clip second on a laptop (measured: the 29 s demo took 58 s, 38 s of it the HyperFrames render). Intermediates are deleted.
12. **Verify** — `node "$FST" frames --video renders/<slug>-final.mp4 --every 3` and Read the sheet; `ffprobe` for size and duration. You cannot listen: tell the user which numbers, names and English words to check by ear, and which facts to re-check against the sources before posting.

## Rules that matter
- **Real facts only**: every number and rule is real, current and has a source line on a card (`check` fails a `fact` / `big` / `bars` / `stat` card without `src`). Follow WHO, the Thai Ministry of Public Health, the Red Cross or the national fire service; no invented statistics, no "doctors say", no medical claims beyond the source. End with the action when it applies (call 1669 for a medical emergency, 199 for fire, go to the hospital today). No real brands, people, plates or addresses; the characters are "you" and invented extras.
- 14.4 Thai characters per second, hook in the first line, shots 3-5 s (never under 2.5 s), a natural different closing each clip, no stock "comment below".
- Text only inside y 250-1520 and left of x 960 below y 900; faces and cards above the subtitle lane (y ≈ 1200); with the HUD on, cards at y ≥ 725.
- Everything is a function of time: no `Math.random` / `Date.now` / `requestAnimationFrame`; keep GSAP and fonts local; no emoji, glass cards or shake.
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
