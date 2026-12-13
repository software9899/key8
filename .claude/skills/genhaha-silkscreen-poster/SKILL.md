---
name: genhaha-silkscreen-poster
description: "ทำคลิปแนวตั้ง 9:16 ที่ทุกช็อตคือโปสเตอร์ซิลค์สกรีนหนึ่งแผ่นบนโต๊ะไม้ ถูกพิมพ์ต่อหน้ากล้องทีละหมึกด้วยยางปาด หมึกทึบ 5 สี + หมึกโปร่ง 1 สีที่ผสมเป็นสีที่สาม แม่พิมพ์เหลื่อม หัวเรื่องหนา แถบข้อมูลด้านล่าง เครื่องหมายตัดตก ชนิดแผ่น 8 แบบ (ปก ตัวเลขเด่น เปรียบเทียบ ไทม์ไลน์ คำพูด รายการ เส้นทาง กำแพงโปสเตอร์) ชุดหมึก 4 ชุด ชิ้นส่วนภาพ 47 ชิ้นวาดจากโค้ด กล้อง 6 แบบ ตัวเลขทุกตัวต้องมีที่มาหรือป้ายตัวอย่างสมมติ เหมาะกับคู่มือสถานที่ ประกาศงาน ตัวเลขเด่น เปรียบเทียบ ไทม์ไลน์ ซีรีส์ N แผ่น ซับเป็นแถบกระดาษ เสียงพากย์ไทยฟรี (edge-tts) ฟรี ทำงานบนคอมของคุณใน Claude Code ไม่ต้องมี API key. English: make a vertical 9:16 clip where every shot is one screen-printed poster, inked colour by colour under a squeegee (solid spot inks plus one transparent overprint ink, misregistration, trim marks), 8 poster types, 4 ink sets, 47 art pieces drawn in code, 6 camera moves; every number carries a source or a made-up-example label. Free edge-tts voice, runs locally, no API key."
---
<!-- genhaha:5a664efb1cf8 -->
# Silkscreen poster: one poster per shot, printed on camera (runs locally, free)

## วิธีใช้ (สำหรับผู้ใช้ — Claude ข้ามส่วนนี้ได้)

**ทำอะไรได้:** ทำคลิปแนวตั้ง 25–40 วินาทีที่แต่ละช็อตเป็นโปสเตอร์ซิลค์สกรีนหนึ่งแผ่นวางบนโต๊ะไม้ ยางปาดลากหมึกพื้นหลัง แล้วภาพ หัวเรื่อง แถบข้อมูล และตัวเลขก็ถูกพิมพ์ลงทีละสี ตรงที่หมึกโปร่งทับกันเกิดสีที่สามเอง จบด้วยตราประทับหรือกำแพงโปสเตอร์ทุกแผ่น เหมาะกับคู่มือสถานที่ (จริงหรือ what-if) ประกาศงาน ตัวเลขเด่นตัวเดียว เปรียบเทียบ 2–4 ค่า ไทม์ไลน์หรือเส้นทางสั้น คำพูด และรายการ 2–5 ข้อ ตัวเลขทุกตัวต้องมีที่มา ถ้าเป็นตัวเลขสมมติ ป้าย "ตัวอย่างสมมติ" จะขึ้นบนจอ ไม่เหมาะกับเรื่องเล่าที่มีตัวละคร กราฟละเอียดเกิน 4 ค่า ภาพถ่ายจริง หรือเนื้อหาที่ต้องมีโลโก้แบรนด์

**ต้องมีอะไร:** Claude Code บนคอม พร้อม Node.js 22+, ffmpeg, Python กับ edge-tts (หรือ uv) และ Chrome หรือ Edge (ตัวใดตัวหนึ่ง) และต่ออินเทอร์เน็ตได้ตอนสร้างเสียงพากย์กับครั้งแรกที่ใช้ HyperFrames (GSAP กับฟอนต์มากับสกิลแล้ว) ถ้าเครื่องไม่มี Chrome ให้รัน `silkscreen-poster chrome`

**ติดตั้ง:** แตก zip ลงโฟลเดอร์สกิล เช่น `mkdir -p ~/.claude/skills && unzip -o ~/Downloads/genhaha-silkscreen-poster.zip -d ~/.claude/skills/` แล้วเปิด Claude Code ใหม่ พิมพ์ `/skills` จะเห็นสกิลนี้ ครั้งแรกบอก Claude ว่า "เช็กเครื่องให้หน่อย" (รันคำสั่ง doctor)

**พิมพ์สั่งอย่างไร:** เช่น
- "ทำคลิป 30 วินาที แนวโปสเตอร์ซิลค์สกรีน คู่มือเที่ยวดาวอังคาร ถ้ามีทัวร์"
- "ทำชุดโปสเตอร์ 6 แผ่น ประกาศงานตลาดนัดริมคลอง ใช้ชุดหมึกทะเล"
- "ทำโปสเตอร์เปรียบเทียบราคากาแฟสามร้าน ใช้ตัวเลขสมมติ"
- "แก้คลิปเมื่อกี้ ให้แผ่นที่สามเป็นไทม์ไลน์ แล้วเรนเดอร์ใหม่"

**ได้อะไรกลับมา:** MP4 1080×1920 พร้อมเสียงพากย์ เพลง และเสียงประกอบ ไฟล์ซับ SRT และสรุปงาน (มีบรรทัดแจ้งว่าใช้เสียง AI ให้แปะในโพสต์) อยู่ใน `./videos/<วันที่>_<ชื่อ>/renders/` ช็อตแรกเริ่มจากกระดาษเปล่าราว 0.3 วินาที ภาพปกจึงใช้เฟรมที่ราว 2.5 วินาที ฟังเสียงและดูการเคลื่อนไหวก่อนโพสต์เสมอ

**เสียงให้ดีขึ้น (ไม่บังคับ):** ใช้เสียงฟรี edge-tts ได้เลย ถ้าอยากได้เสียงธรรมชาติขึ้น ใส่ key ของ Gemini, ElevenLabs, OpenAI หรือ Cloudflare ได้ ดู `references/ai-providers.md` (key อยู่ในเครื่องคุณเท่านั้น ห้ามพิมพ์ในแชต) ถ้าไม่มี key หรือเรียกไม่สำเร็จ จะใช้แบบฟรีให้อัตโนมัติ

**ถ้าติดปัญหา:** รัน doctor ซ้ำ หรือดู `references/troubleshooting.md`

You write the script (`captions.js`) and the poster data (`scene.js`: ink set, camera, transition, shots, each shot a poster type with its fields; plain data, no engine code); `scripts/silkscreen-poster.mjs` does validation, voice, timing, sound, snapshots, cover, SRT and render. Everything is free and stays on the user's computer.

```bash
SK="<this skill's folder>/scripts/silkscreen-poster.mjs"    # e.g. ~/.claude/skills/genhaha-silkscreen-poster/scripts/silkscreen-poster.mjs (quote it)
node "$SK" doctor                                           # Node 22+, ffmpeg, bundled kit, Chrome, HyperFrames, edge-tts
```
If `doctor` shows something missing, tell the user the exact install line it printed and wait. Every command takes `--project <dir>` (default: current directory).

## Look
- Canvas 1080×1920 (9:16 only), ONE 2D canvas painted as a pure function of time (no GPU, no CSS blur or blend, no WebGL), GSAP clock. One shot = one poster on a wooden bench; changing shot = a wide diagonal squeegee wipe, a sliding sheet, a lifting sheet or a cut.
- Each poster is printed in order: background squeegee pass, art piece by piece per ink, bold title on the sky, dark info band at the bottom, info printed left to right, a stamp that slams down. Five opaque spot inks plus ONE transparent ink that mixes a third colour where it overlaps; 1–3 px registration slip per ink, stacked ink shadow, ink mottle and pinholes only on ink, paper fibre. Trim marks, registration targets and a colour test strip sit on the paper edge.
- **8 poster types:** `hook` `number` `compare` (bars or discs, 2–4 values) `timeline` (2–5 steps) `quote` `list` (2–5 rows) `route` (2–5 stops) `finale` (wall of every earlier poster, or one big art piece). **4 ink sets** (`dusk` `harbour` `jungle` `midnight`) × `tone` day or night. **47 art pieces** drawn in code (37 usable as `art`; the rest are stamps, textures, marks). **6 camera moves** (`lock` `slam` `slide` `drop` `track` `zoom`), **4 transitions** (`wipe` `slide` `lift` `cut`), 6 backgrounds, 4 borders.
- Subtitles are a printed paper strip under the info band, not floating text. They repeat the poster text on purpose in several posters.
- **Numbers carry a source.** A `number` or `compare` poster needs `source`: the real source, or `"ตัวอย่างสมมติ"` for made-up numbers; the check fails without it. Never present made-up numbers as statistics.
- Phone safe area: text only inside y 250–1520 and left of x 960 below y 900 (the layout is built for it). Because all text is on the canvas, `safe` works from the scene data, and you also look at the frames.
- Credits: style grammar after the LemoLab style prompts (MIT) bundled in sarpstar/cinecode, used as visual grammar only; all code and art are original. Font Kanit (SIL OFL 1.1), GSAP (GreenSock standard no-charge licence); see `template/THIRD-PARTY.md`.
- Never: emoji, glass cards, camera shake, letter-spaced Thai, photos or AI pictures, brand logos, real-person photos, a name or slug chip, a poster without a hero (art, number or quote).

## Step 0 — ask the user first (once)
Ask **once**, in one short friendly message in the user's language; skip what is already answered; "ตามสะดวก" = defaults.
1. **The topic** — a place guide, an event, one big number, a comparison of 2–4 values, a short timeline or route, a quote, a list of 2–5, or an N-poster series; 2. **Length** (default 30 s) and language (Thai default); 3. **Numbers**: real ones with a named source, or made-up ones labelled as such; 4. **Look**: ink set (`dusk` default) and day or night.

## Steps
1. **Brief** — topic, language (`th` default), length, ink set. 6–9 posters of 3–5 s. Facts only when sure; list every number with where it comes from (`video.json → story.fact_notes`, `publish.sources`). Never invent statistics, quotes or translations: real figures from a named source, or made-up ones labelled `"ตัวอย่างสมมติ"`.
2. **Craft** — read `references/silkscreen-poster-craft.md` (script rules, the 8 poster types and their fields, art list, layout, weaknesses). A new clip = rewrite `captions.js` and `scene.js`; never `sp-*.js`.
3. **Scaffold** — `node "$SK" new <slug> --title "…" [--blank] [--lang en] [--silent]` → `./videos/<date>_<slug>/` with the working 25 s demo to edit (`--blank` = 2 posters; `--silent` = no voice).
4. **Script** — `captions.js`: one chunk per spoken line (40–60 Thai characters so a poster stays 3 s or more, a unique `key` equal to the shot id, numbers as Thai words, `[highlight word]`, `sfx`, `pause`). Thai ≈ 14.4 characters per second. Hook in the first line.
5. **Scene** — `scene.js`: set `palette` / `tone` / `camera` / `transition` at the top; per shot pick the type that fits (place or title → `hook`, one big number → `number`, this vs that → `compare`, steps over time → `timeline`, words → `quote`, N things → `list`, journey → `route`, end → `finale`); digits on screen through `lines.<key>.cap` `["shown", "as spoken"]`; vary `palette`, `camera`, `transition` and `bg` from poster to poster; give each ink in a `compare` a different `ink` so art does not sink.
6. **Sync + lint** — `node "$SK" sync` (lints, then writes the `<section data-shot>` list from `captions.js`; run again after adding or removing shots). Every error names the path, the valid values and a fix ("did you mean"); a missing `source`, text that is too long, off the safe area or an unknown name is an error.
7. **Voice** — `node "$SK" voice` (free edge-tts, cached per line; if throttled wait a minute and retry once, never loop) → `assets/voice/voiceover.wav`, `timing.js`, every `<section>` retimed. If edge-tts keeps failing: a Pro key (`references/ai-providers.md`) or a silent clip (`sync --silent`), and say which you used.
8. **Check** — `node "$SK" check`: scene errors, script warnings (a shot under 2.5 s on screen), `publish.ai_disclosure`, page opens, HyperFrames check, safe area. Fix every error.
9. **Look at the posters** — `node "$SK" snapshot` (one frame near the END of every shot) and `--at 1.5,6,…` for mid-print frames, then Read `renders/frames/sheet.jpg`. Check: the `source` strip is readable on every number poster, the transparent ink does not turn a big number muddy brown (pick another ink set if it does), no art piece sinks into a same-colour background, text is clear of the subtitle strip.
10. **Cover** — `node "$SK" cover --at 2.5` (a frame where poster 1 is fully printed, subtitle hidden; it becomes the first 0.1 s).
11. **Sound** — `video.json → music { mood: warm|calm|bright|playful|none, level 0.12 }`; `node "$SK" sfx --list` for optional sounds on key words or a soft cut sound (`sfx.scene_cut`). Quiet beats loud.
12. **Render** — `node "$SK" render` → `renders/<slug>-final.mp4`, `<slug>.th_TH.srt`, `-summary.md`. Intermediates are deleted. Expect roughly 1 s of render per 1 s of clip on a laptop.
13. **Verify** — `node "$SK" frames --video renders/<slug>-final.mp4 --every 3` and Read the sheet; `ffprobe` for size and duration. You cannot listen: tell the user which numbers, names and English words to check by ear.

## Rules that matter
- Real facts only; say "about" for approximate numbers; made-up numbers are labelled `"ตัวอย่างสมมติ"` on screen and in your message; a translated quote is labelled as your translation; no brands or private people drawn; `video.json → publish.ai_disclosure` must be filled (`check` fails without it).
- 14.4 Thai characters per second, hook in the first line, shots 3–5 s (never under 2.5 s), one idea per poster, a natural different closing each clip, no stock "comment below".
- Text only inside y 250–1520 and left of x 960 below y 900. Camera moves end at a rest position that respects this; text may pass outside the zone while the camera moves.
- Everything is a function of time: no `Math.random` / `Date.now` / timers; keep GSAP and fonts local.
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
