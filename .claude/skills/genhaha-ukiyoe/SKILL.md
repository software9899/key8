---
name: genhaha-ukiyoe
description: ทำคลิปสั้นแนวตั้ง 9:16 สไตล์ภาพพิมพ์แกะไม้ ukiyo-e เล่าเรื่องการเดินทางข้ามทะเลและภูเขา มีฟ้าไล่สีแบบ bokashi คลื่นใหญ่ ภูเขา วัดและเจดีย์ไทย เรือหางยาว เรือขายของตลาดน้ำ กระทง โคมลอย นักเดินทางกับพระสงฆ์ เปลี่ยนฉากด้วยบานประตูครามเปิดออก ซับคาราโอเกะที่ไม่ทับตัวละคร เสียงพากย์ไทยฟรี (edge-tts) เพลงและเสียงประกอบสร้างจากโค้ด ทำงานบนคอมของคุณใน Claude Code ฟรี ไม่ต้องมี API key. English: make a vertical 9:16 Japanese woodblock-print (ukiyo-e) journey clip (bokashi skies, great waves, mountains, Thai temples, long-tail boats, krathong and sky lanterns, indigo doors between shots, subtitles kept clear of the characters, free Thai edge-tts voice, synthesized SFX and music) locally and free.
---
<!-- genhaha:ced9e30192bd -->
# Ukiyo-e — woodblock-print journeys (runs locally, free)

## วิธีใช้ (สำหรับผู้ใช้ — Claude ข้ามส่วนนี้ได้)

**ทำอะไรได้:** ทำคลิปสั้นแนวตั้ง 20–45 วินาที เล่าเรื่องสงบๆ แบบการเดินทาง ตำนาน นิทาน หรือ "ก่อนฟ้าสาง → ค่ำคืน → รุ่งเช้า" ภาพเป็นภาพพิมพ์แกะไม้ที่ขยับได้ เส้นหมึกหนา สีเหลื่อมเหมือนพิมพ์จริง กระดาษวาชิ ฟ้าไล่สีเป็นแถบ ภูเขา คลื่นม้วน หิมะ ฝน วัด เจดีย์ เรือนไทย เรือหางยาว กระทง โคมลอย มีนักเดินทางและพระสงฆ์ตัวเล็กๆ ซับคาราโอเกะวางไว้ไม่ให้ทับหัวตัวละคร เสียงพากย์ไทยฟรี ภาพทั้งหมดวาดจากโค้ด ไม่มีภาพ AI **ฟรีสำหรับทุกคน ไม่ต้องมี key**

**ต้องมีอะไร:** Claude Code บนคอม (Mac, Windows หรือ Linux) พร้อม Node.js 22+, ffmpeg, Python กับ edge-tts (หรือ uv), Chrome หรือ Edge (ไม่ต้องมี GPU) และอินเทอร์เน็ตตอนสร้างเสียงพากย์กับครั้งแรกที่ใช้ HyperFrames ใช้บน claude.ai เว็บไม่ได้ เพราะต้องเรนเดอร์บนเครื่องของคุณ

**ติดตั้ง:** แตก zip ลงโฟลเดอร์สกิล เช่น `mkdir -p ~/.claude/skills && unzip -o ~/Downloads/genhaha-ukiyoe.zip -d ~/.claude/skills/` แล้วเปิด Claude Code ใหม่ พิมพ์ `/skills` ครั้งแรกบอก Claude ว่า “เช็กเครื่องให้หน่อย” (รันคำสั่ง doctor)

**พิมพ์สั่งอย่างไร:** เช่น
- “ทำคลิป ukiyo-e 30 วินาที เรื่องนักเดินทางข้ามแม่น้ำตอนฝนตกแล้วไปถึงวัด”
- “ทำคลิปภาพพิมพ์แกะไม้ ลอยกระทงครั้งแรกของยาย 5 ช็อต เสียงผู้หญิงสงบ”
- “ทำคลิปตำนานคลื่นยักษ์กับเรือประมงเล็ก ๆ 25 วินาที”
- “แก้คลิปเมื่อกี้ ให้ช็อตที่ 2 มีหิมะ แล้วเรนเดอร์ใหม่”

**ได้อะไรกลับมา:** MP4 แนวตั้ง 1080×1920 พร้อมเสียงพากย์ เพลง และเสียงประกอบ ไฟล์ซับ SRT และสรุปงาน อยู่ใน `./videos/<วันที่>_<ชื่อ>/renders/` เฟรมแรกของคลิปคือภาพปก ไฟล์ขนาดราว 8 MB ต่อ 22 วินาที (เรนเดอร์ราว 1 วินาทีต่อวินาทีของคลิปบนโน้ตบุ๊กทั่วไป)

**เสียงให้ดีขึ้น (ไม่บังคับ):** ใช้เสียงฟรี edge-tts ได้เลย ถ้าอยากได้เสียงธรรมชาติขึ้นใส่ key ของ Gemini, ElevenLabs, OpenAI หรือ Cloudflare ได้ ดู `references/ai-providers.md` (key อยู่ในเครื่องคุณเท่านั้น ห้ามพิมพ์ในแชต) ถ้าไม่มี key หรือเรียกไม่สำเร็จ จะใช้แบบฟรีให้อัตโนมัติ

**ข้อจำกัดที่ควรรู้:** ตัวละครเป็นตัวเส้นหมึกเล็กๆ ไม่มีนิ้ว ปากไม่ขยับตามพยางค์ (เหมาะกับเล่าเรื่องสงบ ไม่เหมาะกับมุกเร็วหรือคนคุยกัน) วัด เจดีย์ เรือนไทยเป็นภาพทั่วไป ไม่ใช่สถานที่จริง ฟอนต์พู่กันคือ Sriracha (ลายมือไทย ไม่ใช่พู่กันจีน) ใช้ได้เฉพาะแนวตั้ง 9:16

**ถ้าติดปัญหา:** รัน doctor ซ้ำ หรือดู `references/troubleshooting.md`

You write the story (`captions.js`) and the scene as data (the `SCENE` object in `index.html`: shots → sky, sun, layers); `scripts/ukiyoe.mjs` does validation, voice, timing, sound, snapshots, cover, SRT and render. Everything is free and stays on the user's machine (access level "free" for everyone; it lives in the catalog, not in this folder). Cost per clip: $0. No AI images, no downloaded models, no CDN at render time (GSAP, Kanit and Sriracha are bundled, SIL OFL).

```bash
UK="<this skill's folder>/scripts/ukiyoe.mjs"     # e.g. ~/.claude/skills/genhaha-ukiyoe/scripts/ukiyoe.mjs (quote it)
node "$UK" doctor                                   # Node 22+, ffmpeg, bundled engine, Chrome / Edge, HyperFrames, edge-tts
```
If `doctor` shows something missing, tell the user the exact install line it printed and wait.

## Look
- Canvas 1080×1920 (9:16), one SVG. Every shape = a colour plate shifted 2–7 px from its sumi ink line (a real print's misregistration); stepped bokashi skies, seas and mist (no blur); washi paper with fibres, vignette and a printed margin. Limited palette: indigo / Prussian blue, vermilion, ochre, two greens, cream, peach, saffron.
- 26 layer types (`node "$UK" layers`): mountain, clouds, hills, mist, sea (seigaiha / lines / ripple), great wave `crest` ×3 kinds, pine, cherry, palm, Thai temple, chedi, stilt house, bridge, junk, long-tail boat, angler, floating-market boat, `traveller` (walk / stand / sit / wave / point × 4 looks), `monk`, lanterns, krathong, sky lanterns, stars, rain, snow, petals, sun and moon, vertical title cartouche with a red seal.
- Shot change = two indigo door leaves with gold edges that open outward; layers are pressed in one by one behind them; a slow push-in on every shot.
- **Subtitle band:** subtitles are a cream card at y ≈ 1330–1480. Never put a head or a key prop in y 1320–1500: `traveller` / `monk` take `y: "below"` (under the band) or `y: "above"` and `check` fails when a head sits in the band.
- Subtitles: Kanit 600, words pop in as they are spoken. No emoji, no glass cards, no letter-spaced Thai. Phone safe area: text only inside y 250–1520 and not right of x 960 below y 900.
- Sound is synthesized: a soft whoosh on shot changes, per-line cues (`chime`, `sparkle`, `rain_bed` …), a procedural music bed (`calm` default, ducked under the voice).

## Step 0 — ask the user first (once)
Before writing anything, ask **once**, in one short friendly message in the user's language (use the question tool if you have one). Skip every item already answered; never block the clip on it. "ตามสะดวก" / "แล้วแต่" = take the defaults.
1. **The story** — a journey, a legend or a folk tale (what happens, where it ends). Real places and festivals only as described in general terms.
2. **Length** — 25–45 s (default 30 s, 5–6 shots).
3. **Voice** — free edge-tts: a calm man or woman (default: calm woman `th-TH-PremwadeeNeural` for a gentle tale; man `th-TH-NiwatNeural`).

## Steps
1. **Doctor** (once per machine).
2. **Story** — a calm arc: leaving → obstacle (weather, water) → help (temple, monk) → night → arrival. One idea per shot. Temples, monks and festivals are drawn plainly and respectfully; no real temple or logo, no joke about the monk.
3. **Craft** — read `references/ukiyoe-craft.md` (SCENE schema, layer table, the subtitle-band rule, recipes). A new clip = rewrite `captions.js` and the `SCENE` (+ one `<section data-shot>` per shot) — never `engine/*.js`.
4. **Scaffold** — `node "$UK" new <slug> --title "…" [--lang en] [--blank]` → `./videos/<date>_<slug>/` with a working ~22 s demo (6 shots) to edit; `--blank` = a 2-shot skeleton. `node "$UK" layers` lists the layers.
5. **Script** — write `captions.js`: one chunk per spoken line (≤ ~22 visible Thai characters, `key` on every line, `pause`, `sfx`), shots 3–5 s. Calm pace: `voice --rate 11` (about 11 Thai characters per second); 30 s ≈ 330 characters. Hook in the first line; a natural, different ending every clip.
6. **Scene** — write the `SCENE`: `sky` colours, `sun`, `layers` back → front. Use only layer names from the catalog (the check lists the valid ones). Times are `"@key:word"` so the picture follows the voice. People: `y: "below"`; boats with people at y ≤ ~1250 or ≥ ~1750.
7. **Voice** — `node "$UK" voice --rate 11` (free edge-tts, cached per line; if the service throttles wait a minute and retry once, never loop) → `assets/voice/voiceover.wav`, `timing.js`, and every `<section data-shot>` retimed to the voice.
8. **Check** — `node "$UK" check`: named SCENE errors with "did you mean", head-in-subtitle-band, script warnings, `publish.ai_disclosure`, HyperFrames check, safe area. Fix every error.
9. **Look at the shots** — `node "$UK" snapshot --at 0.8,3,6,…` (use a second after the doors open: 0.8 s into each shot); open `renders/frames/sheet.jpg` with Read and LOOK: heads clear of the subtitle card, snow/rain visible, nothing clipped, one idea per shot. Fix and repeat.
10. **Cover** — `node "$UK" cover --at 1.2 [--title "…|…"]`: laid over the first 0.1 s of the final so the first frame is the thumbnail.
11. **Sound** — `node "$UK" sfx --list`; `video.json → music { mood: calm|warm|bright|playful|dark|none, level 0.12 }`. Prefer quiet to loud.
12. **Render** — `node "$UK" render` → `renders/<slug>-final.mp4`, `<slug>.th_TH.srt`, `<slug>-summary.md`. Intermediates are deleted.
13. **Verify** — `node "$UK" frames --video renders/<slug>-final.mp4 --every 3` and Read the sheet; `ffprobe` shows 1080×1920. You cannot listen: tell the user which sounds to check by ear (voice, chime / sparkle cues, music level).

## Rules that matter
- Original art only; invented or generic figures, no real people or faces, no real brands. Temples, monks and festivals plain and respectful, not a real temple.
- Story is fiction or a legend: `video.json → publish.ai_disclosure` must stay filled (voice made by AI, picture drawn by code) — `check` fails without it.
- No emoji, no glass cards, no letter-spaced Thai, no camera shake. Text only in y 250–1520 and left of x 960 below y 900; heads out of y 1320–1500.
- Calm narration (`--rate 11`), shots 3–5 s, a natural different closing each clip.
- Every pixel is a function of time: no `Math.random` / `Date.now` / `requestAnimationFrame`; keep GSAP and fonts local (no CDN) so the render works offline.
- Ship only `renders/<slug>-final.mp4` + `.th_TH.srt` + `-summary.md`. The first frame is the picked thumbnail. Do not publish or upload anything unless the user asks.
- Always `check` and look at `snapshot` before a full render, and at the final frames after. Keys are optional and only for voices; never print or store them; if a call fails use the free voice.

## Pro mode (optional, voice only)
See `references/ai-providers.md`. Set `UK_TTS=gemini|openai|elevenlabs|cloudflare` and the matching key in the shell that runs the command; never ask for a key in chat. Without a key everything runs free.

<!-- key8-quality:start -->
## Quality bar (key8)

Before you write the script, read [../key8-director/SKILL.md](../key8-director/SKILL.md) and follow it. It covers:
- **Research:** sourced facts with their URLs, plus photos with the author and licence.
- **Script:** a hook in line 1, a turn at about 60 %, a natural ending, and `say` for numbers, years and names.
- **Look and fix:** a loop on frames from the real render, covering overlaps, clipped text, the safe area, wrong timing and numbers that disagree with the voice.
- **Delivery:** `out/video.mp4`, `video.jpg`, `video-script.txt` and `result.json` with its sources and checks.

When nobody can answer (a worker job), take this skill's defaults instead of asking.
<!-- key8-quality:end -->
