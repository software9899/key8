---
name: genhaha-ascii-3d
description: ทำคลิปแนวตั้ง 9:16 ที่ฉาก 3 มิติจริง (three.js: อวกาศ ยานอวกาศ ดาวเคราะห์ ชิป เซิร์ฟเวอร์ กราฟแท่ง) ถูกวาดเป็นตัวอักษรเรืองแสงแบบจอเทอร์มินัล สีตามวัตถุ มีแสง CRT เส้นสแกน และรอยกระตุกตอนตัดฉาก ซับไทยคมชัดอยู่ด้านบน ชื่อเรื่องใหญ่สร้างจากตัวอักษรได้ เหมาะกับคลิปแฮ็กเกอร์ ไซเบอร์ อวกาศ คอมพิวเตอร์ ข้อมูล และไซไฟ ฟรี ไม่ต้องมี API key เสียงพากย์ไทยฟรี (edge-tts) ไม่เหมาะกับคน ใบหน้า สัตว์ อาหาร หรือรายละเอียดเล็ก English: vertical 9:16 Thai shorts where real 3D scenes are drawn as glowing terminal glyphs (CRT glow, scanlines, glitch cuts, crisp subtitles, titles built from glyphs) for hacker, cyber, space, computer-and-data and sci-fi explainers. Free, no API key, free edge-tts voice, runs locally. Not for people, faces, animals, food or fine detail.
---
<!-- genhaha:7522acb5ce63 -->
# ASCII 3D — real 3D drawn as terminal glyphs (runs locally, free)

## วิธีใช้ (สำหรับผู้ใช้ — Claude ข้ามส่วนนี้ได้)

**ทำอะไรได้:** ทำคลิปแนวตั้ง 25–50 วินาทีที่ทุกภาพเป็นฉาก 3 มิติจริง (อวกาศ ยาน ดาวเคราะห์ ชิป เซิร์ฟเวอร์ อุโมงค์ข้อมูล กราฟแท่ง 3 มิติ แม่กุญแจ) แต่ถูกวาดออกมาเป็นตัวอักษรเรืองแสงบนจอ CRT ช่องละหนึ่งตัวอักษร สีตามวัตถุ มีแสงฟุ้ง เส้นสแกน และรอยกระตุกตอนตัดฉาก ตัวหนังสือที่ต้องอ่าน (ซับ ตัวเลขนับขึ้น ป้าย เทอร์มินัลที่พิมพ์ทีละบรรทัด) วาดคมชัดทับด้านบน ชื่อเรื่องใหญ่สร้างจากตัวอักษรได้ เหมาะกับคลิปสายแฮ็กเกอร์ ไซเบอร์ อวกาศ คอมพิวเตอร์และข้อมูล ไซไฟ ข่าวเทค ฟรี ไม่ต้องมี key ภาพทั้งหมดวาดจากโค้ด ไม่มีภาพ AI ไม่มีภาพถ่าย

**ไม่เหมาะกับ:** คน ใบหน้า สัตว์ อาหาร เรื่องอบอุ่นสบายๆ หรือภาพที่ต้องมีรายละเอียดเล็กมาก (ภาพมีแค่ราว 90 x 96 ช่อง) และไม่รองรับแนวนอน 16:9

**ต้องมีอะไร:** Claude Code บนคอม (Mac, Windows หรือ Linux) พร้อม Node.js 22+, ffmpeg, Python กับ edge-tts (หรือ uv) และ Chrome หรือ Edge ที่เปิด WebGL ได้ (ไม่มีการ์ดจอก็ได้ ใช้ `--software`) และต่ออินเทอร์เน็ตได้ตอนสร้างเสียงพากย์กับครั้งแรกที่ใช้ HyperFrames (GSAP, three.js และฟอนต์มากับสกิลแล้ว) ถ้าเครื่องไม่มี Chrome ให้รัน `ascii-3d chrome` ใช้บน claude.ai เว็บไม่ได้ เพราะต้องเรนเดอร์บนเครื่องของคุณ

**ติดตั้ง:** แตก zip ลงโฟลเดอร์สกิล เช่น `mkdir -p ~/.claude/skills && unzip -o ~/Downloads/genhaha-ascii-3d.zip -d ~/.claude/skills/` แล้วเปิด Claude Code ใหม่ พิมพ์ `/skills` จะเห็นสกิลนี้ ครั้งแรกบอก Claude ว่า “เช็กเครื่องให้หน่อย” (รันคำสั่ง doctor ซึ่งบอกด้วยว่า Chrome ใช้ GPU หรือซอฟต์แวร์)

**พิมพ์สั่งอย่างไร:** เช่น
- “ทำคลิป 30 วินาที เรื่องยานโวเอเจอร์ 1 อยู่ไกลจากโลกครบหนึ่งวันแสง โทนเขียวแบบแฮ็กเกอร์”
- “ทำคลิปสายไซเบอร์ เล่าว่ารหัสผ่านถูกเดาได้อย่างไร มีเทอร์มินัลพิมพ์ทีละบรรทัดกับแม่กุญแจ 3 มิติ ธีมเหลืองอำพัน”
- “ทำคลิปเงียบ มีแต่เพลงกับเสียงประกอบ ยานสองลำยิงกันกลางอวกาศ”
- “แก้คลิปเมื่อกี้ เปลี่ยนเป็นสีฟ้าไซไฟ และให้ฉากสุดท้ายเป็นชื่อเรื่องตัวอักษรใหญ่ แล้วเรนเดอร์ใหม่”

**ได้อะไรกลับมา:** MP4 แนวตั้ง 1080×1920 30 fps พร้อมเสียงพากย์ ไฟล์ซับ SRT และภาพปก อยู่ใน `./videos/<วันที่>_<ชื่อ>/renders/` (ไฟล์ที่ส่งมอบคือ `<ชื่อ>-final.mp4`)

**ข้อจำกัด:** แนวตั้งเท่านั้น ไม่มีคน ใบหน้า สัตว์ ภาพถ่าย โลโก้ ตัวเลขบนจอต้องเป็นของจริงและใส่แหล่งที่มา (หน่วยงาน + หัวข้อ) บรรทัดเล็กๆ ใต้ภาพ เรนเดอร์ใช้ WebGL (ตัวเลขที่วัดจริงอยู่ในหัวข้อ "Render time" ด้านล่าง)

**เสียงให้ดีขึ้น (ไม่บังคับ):** ใช้เสียงฟรี edge-tts ได้เลย ถ้าอยากได้เสียงธรรมชาติขึ้น ใส่ key ของ Gemini, ElevenLabs, OpenAI หรือ Cloudflare ได้ ดู `references/ai-providers.md` (key อยู่ในเครื่องคุณเท่านั้น ห้ามพิมพ์ในแชต) ถ้าไม่มี key หรือเรียกไม่สำเร็จจะใช้เสียงฟรีต่อโดยอัตโนมัติ

**ถ้าติดปัญหา:** รัน doctor ซ้ำ หรือดู `references/troubleshooting.md`

You write the script (`captions.js`) and the picture as DATA (`scene.js` = `const SCENE = {…}`: sets, objects, cameras, events, titles, overlays); `scripts/ascii-3d.mjs` does voices, timing, sound, checks, cover, SRT and render. Everything is free and stays on the user's machine.

```bash
SK="<this skill's folder>/scripts/ascii-3d.mjs"    # e.g. ~/.claude/skills/genhaha-ascii-3d/scripts/ascii-3d.mjs (quote it)
node "$SK" doctor
```

## Look
Real 3D scenes (three.js) are rendered tiny (about 90 x 96 cells), then **each cell becomes one character**: brightness picks from a ramp (` .:-=+*#%@`), object edges become `/ \ | -`, colour follows the object (neutral = the look's phosphor colour, amber = fire, red = enemy, cyan = hero / data). A CRT layer adds glow, scanlines and glitch cuts. Text that must be read (subtitles, counting numbers, labels, typed terminal lines) is drawn **crisp on top**; big titles can be built **out of glyphs** (`title.mode: "ascii"`). Canvas 1080x1920; fonts IBM Plex Sans Thai + JetBrains Mono. Five phosphor palettes: `green` (hacker, default), `amber` (retro), `cyan` (sci-fi), `magenta` (synthwave), `white`. Seven sets (`space`, `city`, `server-room`, `terrain`, `tunnel`, `grid`, `void` + glyph rain), 18 object kinds, 10 camera moves, timed events (fire, explode, glitch, flash). A new picture every 3–5 s. Text stays inside the phone safe area y 250–1520, nothing right of x 960 below y 900; subtitles sit at y ≈ 1330, so the **subject belongs above y 1290**: the engine lifts the 3D view for that (scene option `lift`, default 0.09). **Do not push the subject down with a positive camera `offset`.** What NEVER appears: emoji, glass cards, shake beyond the style's own glitch, letter-spaced Thai, people, faces, animals, food, photos, AI pictures, real logos, invented numbers presented as facts.

## Step 0 — ask the user first (once)
1. The topic and the point of the story (what number or idea should the viewer remember). 2. **Free or Pro** — free is the default; Pro uses the user's own provider key for better voices (optional, billed by the provider, never asked for in chat). "ตามสะดวก" = free. 3. Does the user have a look in mind (phosphor colour, mood, silent or narrated)? **If the user asked for a specific look or "same as before", use exactly that `look` and keep it across the clip and the series.** Only when they gave no look, pick palette / set / camera from the variation levers in `references/ascii-3d-craft.md` and change them per topic.

## Steps
1. **Brief** — topic, language (`th` default), length (25–50 s), palette. Numbers on screen must be real: agency + topic in a `src` line ("NASA JPL · Voyager mission facts") and in `video.json → story.fact_notes`; if unsure, say "about" or leave it out.
2. **Script** — read `references/ascii-3d-craft.md`. Thai ≈ 14.4 chars/s: **a 29 s clip is about 390 characters**; write to that length (the voice step stays at 14.4 chars/s). Hook with the surprising number first; one line per shot (3–5 s, 30–60 characters); a natural, different closing every clip.
3. **Scaffold** — `node "$SK" new <slug> --title "…"` → `./videos/<date>_<slug>/` with the working 7-shot Voyager 1 demo to edit (or `--blank`; `--silent` for a music-only film).
4. **Write** `captions.js` (shots → lines with unique keys; numbers as Thai words in `t`, digits for the screen in `SCENE.lines.<key>.cap`) and `scene.js` (`const SCENE = {…}`, data only; shots keyed by the shot ids). Then `node "$SK" sync` (checks the data and writes the `<section>` list; `node "$SK" catalog` lists every valid name). Never edit `engine/*`.
5. **Voice** — `node "$SK" voice` (cached per line; retry once if the free service throttles, never loop). It retimes the sections. Check the printed speaking rate: if it is faster than about 16 chars/s, shorten the script instead of accepting a sped-up voice.
6. **Look** — `node "$SK" check` → `node "$SK" frames` → open `renders/frames/sheet.jpg` with Read and LOOK: the subject must sit above the subtitle lane (not behind it), the top must not be an empty band, nothing overlaps, no black shot. `check` names every bad set / kind / camera / time string / caption key with a "did you mean" and a fix. Fix, re-check. No GPU: add `--software` to `check`, `frames`, `cover` and `render`.
7. **Cover** — `node "$SK" cover --title "…"` (plain scene frame by default; it becomes the first frames of the final).
8. **Sound** — `node "$SK" music --mood dark|calm|bright|none`, optional `sfx` (`bit_zap`, `bit_warp`, `bit_boom`, `laser_blast`, `data_burst`, `space_hum`, `riser` …).
9. **Render** — `node "$SK" render` → `renders/<slug>-final.mp4`, `.th_TH.srt`, `-summary.md`.
10. **Verify** — `node "$SK" frames --video renders/<slug>-final.mp4 --every 3`; you cannot listen: tell the user which names, numbers and English words to check in the voice (edge-tts may misread them: write names as Thai sounds in `t`; the on-screen text stays as written in `cap`).

## Rules that matter
- One shot = one spoken line = one picture, 3–5 s (never under 2.5 s); never two identical pictures in a row (move the camera, add an event, change the set); 1–3 objects in frame; bring the camera close to small things.
- ASCII (glyph) titles are big and short: Thai up to about 10 characters per line, English about 12 letters; longer text is `mode: "crisp"`. Titles and stats stay above y 1200; stats and the terminal go at the top (y 330–560), never over the subject.
- Stay inside the catalog: `node "$SK" catalog` prints the valid names; the scene is data only (no functions, no `Math.random`).
- Time things to spoken words: `at: "@k:หกสิบเก้า"` (copy the word exactly from the line); sfx `"bit_zap@w:<word>"`.
- Real facts only, with a `src` line (agency + topic) for claims; no people, faces, brands or logos.
- Disclosure: `video.json → publish.ai_disclosure` is pre-filled (AI voice, 3D drawn by code); keep it in the post.
- Credits and licences: three.js (MIT) and GSAP are in `template/vendor/`; IBM Plex Sans Thai and JetBrains Mono (SIL OFL 1.1) are in `template/fonts/`. The look is inspired by terminal / ASCII-art 3D clips; the code is original.

## Render time (measured, Apple-silicon Mac, a 28.9 s narrated clip, 7 shots)
- With a GPU: the HyperFrames render took 22.7 s (about 0.8 s of render per second of video); the whole `render` command (check, safe area, cover, render, mix) 36 s. With `--software` on the same machine the render took 21.8 s (42 s whole command): this Mac's Chrome still found its GPU, so a true no-GPU (SwiftShader) machine is not measured here. A cloud test of the same engine with software WebGL took about 0.8 s per video second. Expect a slower, never a different, picture. 10.9 MB for 29 s at `cell: 12`; `look.cell: 15` or `18` = fewer, bigger glyphs, faster, smaller.
- `check`, `frames` and `cover` draw a few frames: a 7-frame sheet took about 1.4 s.

<!-- key8-quality:start -->
## Quality bar (key8)

Before you write the script, read [../key8-director/SKILL.md](../key8-director/SKILL.md) and follow it. It covers:
- **Research:** sourced facts with their URLs, plus photos with the author and licence.
- **Script:** a hook in line 1, a turn at about 60 %, a natural ending, and `say` for numbers, years and names.
- **Look and fix:** a loop on frames from the real render, covering overlaps, clipped text, the safe area, wrong timing and numbers that disagree with the voice.
- **Delivery:** `out/video.mp4`, `video.jpg`, `video-script.txt` and `result.json` with its sources and checks.

When nobody can answer (a worker job), take this skill's defaults instead of asking.
<!-- key8-quality:end -->
