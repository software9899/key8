---
name: genhaha-route-3d
description: ทำคลิปแนวตั้ง 9:16 เล่าการเดินทางบน "เมืองจำลอง" 3 มิติสีขาว (ตึก สวน แม่น้ำ สะพาน วาดด้วยโค้ด ไม่ใช่แผนที่จริง) เส้นทางวาดตัวเอง กล้องตามเส้น หมุดแดงเด้งลงทุกจุดแวะ การ์ด ETA นับถอยหลัง การ์ดหักมุม (แอปบอก vs ชีวิตจริง ราคา) ธีมกลางวัน/กลางคืน/พิมพ์เขียว/พาสเทล/เย็น เดิน/จักรยาน/รถ/รถไฟ/เรือ ซับคาราโอเกะ เสียงพากย์ไทยฟรี (edge-tts) ฟรี ไม่ต้องมี API key ต้อง Chrome/Edge ที่ทำ WebGL ได้ (ไม่มี GPU ก็ได้ แต่ช้ากว่า) ถ้าต้องการถนนและภาพดาวเทียมจริงใช้ genhaha-map-route. English: vertical 9:16 trip story on a fictional white 3D toy city (not a real map): self-drawing route, following camera, red pins, ETA card, twist cards, 5 themes, 5 travel modes, free edge-tts voice, no API key, needs Chrome/Edge with WebGL (software works, slower).
---
<!-- genhaha:24ef824db524 -->
# Route 3D — a trip on a toy city (runs locally, free)

## วิธีใช้ (สำหรับผู้ใช้ — Claude ข้ามส่วนนี้ได้)

**ทำอะไรได้:** ทำคลิปแนวตั้ง 25–35 วินาที เล่าการเดินทางหนึ่งเส้นทางบนเมืองจำลอง 3 มิติสีขาว เส้นสีวาดตัวเองขณะกล้องตามรถ/คน/เรือ หมุดแดงเด้งลงทุกจุดแวะ การ์ด ETA นับถอยหลัง การ์ดเหนือจุดแวะ แล้วหักมุมด้วยการ์ด เช่น แอปบอก 25 นาที แต่ชีวิตจริงชั่วโมงครึ่ง ค่าใช้จ่ายต่อวัน ปิดด้วยคำถามชวนคอมเมนต์ เหมาะกับคลิปเล่าเรื่องเดินทาง เทียบเวลา เทียบวิธีเดินทาง วันที่ต้องไปหลายที่ ฟรี ไม่ต้องมี key ภาพทั้งหมดวาดจากโค้ด ไม่มีภาพ AI

**สำคัญ: เมืองนี้เป็นเมืองสมมติ ไม่ใช่แผนที่จริง** ถนน ย่าน และระยะทางไม่ตรงกับที่ไหนในโลก ชื่อย่านเป็นป้ายตกแต่ง ตัวเลขเวลา/ราคาเป็นของคุณหรือ "สมมติ" ถ้าต้องการถนนจริงและภาพดาวเทียมจริง ให้ใช้สกิล `genhaha-map-route` (หรือสไตล์ map-satellite)

**ต้องมีอะไร:** Claude Code บนคอม (Mac, Windows หรือ Linux) พร้อม Node.js 22+, ffmpeg, Python กับ edge-tts (หรือ uv) และ Chrome หรือ Edge ที่เปิด WebGL ได้ (เครื่องที่มีการ์ดจอเรนเดอร์เร็ว เครื่องไม่มี GPU ใช้ `--software` ได้แต่ช้ากว่ามาก) และต่ออินเทอร์เน็ตได้ตอนสร้างเสียงพากย์กับครั้งแรกที่ใช้ HyperFrames (GSAP, three.js และฟอนต์ Kanit มากับสกิลแล้ว) ถ้าเครื่องไม่มี Chrome ให้รัน `route-3d chrome` ใช้บน claude.ai เว็บไม่ได้ เพราะต้องเรนเดอร์บนเครื่องของคุณ

**ติดตั้ง:** แตก zip ลงโฟลเดอร์สกิล เช่น `mkdir -p ~/.claude/skills && unzip -o ~/Downloads/genhaha-route-3d.zip -d ~/.claude/skills/` แล้วเปิด Claude Code ใหม่ พิมพ์ `/skills` จะเห็นสกิลนี้ ครั้งแรกบอก Claude ว่า “เช็กเครื่องให้หน่อย” (รันคำสั่ง doctor ซึ่งบอกด้วยว่า Chrome ใช้ GPU หรือซอฟต์แวร์)

**พิมพ์สั่งอย่างไร:** เช่น
- “ทำคลิป 30 วินาที เล่าว่าแอปบอกว่าไปทำงาน 25 นาที แต่จริงๆ ชั่วโมงครึ่ง ใช้เมืองจำลองกลางวัน”
- “ทำคลิปเลิกงานแล้วนั่งเรือกลับบ้าน ธีมกลางคืน มี 3 ช่วง เดิน เรือ เดิน”
- “ทำคลิปเปรียบเทียบไปสนามบินด้วยรถไฟกับแท็กซี่ ธีมพิมพ์เขียว”
- “แก้คลิปเมื่อกี้ เปลี่ยนเป็นธีมเย็น และให้การ์ดสุดท้ายถามว่าคุณกลับบ้านด้วยอะไร แล้วเรนเดอร์ใหม่”

**ได้อะไรกลับมา:** MP4 แนวตั้ง 1080×1920 30 fps พร้อมเสียงพากย์ ไฟล์ซับ SRT และภาพปก อยู่ใน `./videos/<วันที่>_<ชื่อ>/renders/` (แนวนอน 16:9 ยังไม่รองรับ)

**ข้อจำกัด:** เมืองจำลองเท่านั้น (ไม่มีแผนที่จริง ไม่มีถนนตามที่อยู่) หนึ่งเส้นทางต่อคลิป ไม่มีคน/ภาพถ่าย ไม่มีโลโก้ เรนเดอร์ช้ากว่าสไตล์ SVG เพราะใช้ WebGL (ตัวเลขที่วัดจริงอยู่ในหัวข้อ "Render time" ด้านล่าง)

**เสียงให้ดีขึ้น (ไม่บังคับ):** ใช้เสียงฟรี edge-tts ได้เลย ถ้าอยากได้เสียงธรรมชาติขึ้น ใส่ key ของ Gemini, ElevenLabs, OpenAI หรือ Cloudflare ได้ ดู `references/ai-providers.md` (key อยู่ในเครื่องคุณเท่านั้น ห้ามพิมพ์ในแชต) ถ้าไม่มี key หรือเรียกไม่สำเร็จจะใช้เสียงฟรีต่อโดยอัตโนมัติ

**ถ้าติดปัญหา:** รัน doctor ซ้ำ หรือดู `references/troubleshooting.md`

You write the script (`captions.js`) and the trip as DATA (`SCENE` in `index.html`: theme, route, stops, legs, shots, cards); `scripts/route-3d.mjs` does voices, timing, sound, checks, cover, SRT and render. Everything is free and stays on the user's machine.

```bash
SK="<this skill's folder>/scripts/route-3d.mjs"    # e.g. ~/.claude/skills/genhaha-route-3d/scripts/route-3d.mjs (quote it)
node "$SK" doctor
```

## Look
A clean 3D toy city (white blocks, parks, a river with bridges) seen from a moving camera, 1080×1920. A coloured **route draws itself** while the camera follows the marker; a **red pin bounces down** at every stop; an **ETA card** (top left) counts down; a card pops above each stop; flat white cards carry the story (hook, landmark, compare, stat, list, question). A new camera angle every 3–5 s. Five themes: `day` (default), `night`, `blueprint`, `pastel`, `dusk`; five modes: walk, bike, car, train, boat. Subtitles: dark pill at y ≈ 1330. Text stays inside the safe area y 250–1520 and left of x 960 below y 900. What NEVER appears: emoji (icons are Lucide line icons), glass cards, shake, letter-spaced Thai, photos or real people, brand logos, real map data, invented numbers presented as facts. **The city is fictional**: it is not a map of any real place.

## Step 0 — ask the user first (once)
1. The trip: from where to where, by what, and the point of the story (a long commute, app vs real life, which way is faster, a day of errands). 2. **Free or Pro** — free is the default; Pro uses the user's own provider key for better voices (optional, billed by the provider, never asked for in chat). "ตามสะดวก" = free. 3. Does the user have a look in mind (day/night, colours, mode, mood)? **If the user asked for a specific look, mood, theme, mode or "same as before", use exactly that and keep it across the clip and the series.** Only when they gave no look, pick from the variation levers in `references/route-3d-craft.md` and change them per topic (theme, recipe, seed, route preset, mode, card mix) so two clips never look alike.

## Steps
1. **Brief** — topic, language (`th` default), length (25–35 s), theme. Numbers are the user's or clearly "สมมติ" / "illustrative" (put the word on screen and in `video.json → story.fact_notes`). Never present an invented time or price as a measured fact.
2. **Script** — read `references/route-3d-craft.md`. Thai ≈ 14.4 chars/s: **a 28 s clip is about 380 characters**; write to that length, do not write more and rely on speed-up (the voice step stays at 14.4 chars/s). Hook first; one line per shot; a natural closing question that is different every clip.
3. **Scaffold** — `node "$SK" new <slug> --title "…"` → `./videos/<date>_<slug>/` with the working 8-shot demo to edit (or `--blank`).
4. **Write** `captions.js` (shots → lines, unique keys; numbers as Thai words in `say`) and `SCENE` in `index.html` (route, stops, legs, shots, cards; the `<section data-shot>` list must match the shot ids). Never edit `engine/*`.
5. **Voice** — `node "$SK" voice` (cached per line; retry once if the free service throttles, never loop). It retimes the sections. Check the printed speaking rate: if it is faster than ≈ 16 chars/s, shorten the script instead of accepting a sped-up voice.
6. **Look** — `node "$SK" check` → `node "$SK" frames` → open `renders/frames/sheet.jpg` with Read and LOOK (cards readable and not covering the pin, camera not stuck inside a building, nothing under the subtitles). `check` names every bad theme / mode / cam / icon / time string / caption key with "did you mean" and a one-line fix. Fix, re-check. No GPU: add `--software` to `check`, `frames`, `cover` and `render`.
7. **Cover** — `node "$SK" cover --title "…"`.
8. **Sound** — `node "$SK" music --mood calm|bright|none`, optional `sfx`.
9. **Render** — `node "$SK" render` (`--software` without a GPU) → `renders/<slug>-final.mp4`, `.th_TH.srt`, `-summary.md`.
10. **Verify** — `node "$SK" frames --video renders/<slug>-final.mp4 --every 3`; you cannot listen: tell the user which place names / numbers to check in the voice (edge-tts may misread names: write them as Thai sounds in `t` or `say`, the label on screen stays as written).

## Rules that matter
- One shot = one spoken line = one camera angle, 3–5 s (min 2.5 s); a shot longer than 4.6 s gets extra angles automatically, but shorter lines are better.
- Time pins and twists to spoken words: `arrive: "@c1:ถึง"`, `eta.twist.at: "@d1:ชั่วโมงครึ่ง"` (the word must be in that line). A leg needs ≥ 2 s between `start` and `arrive`.
- Stay inside the catalog: `node "$SK" check` prints the valid names; do not invent themes, cams, icons or card types. The scene is data only (no functions).
- Do not put the camera `low` on the shot right after a pin lands (the pin fills the frame); keep labels to 3–5; one route per clip.
- The city is fictional: say so in `story.fact_notes` and in the post ("เมืองจำลอง ไม่ใช่แผนที่จริง"); never label it with a real address as if it were the real route.
- Disclosure: `video.json → publish.ai_disclosure` is pre-filled (AI voice, toy city drawn by code); keep it in the post. Credits: three.js (MIT) and Lucide icons (ISC) licence files are in `vendor/`.

## Render time (measured, Apple-silicon Mac with 12 cores, a 27 s clip)
- With a GPU: the HyperFrames render took 25 s (about 0.9 s of render per second of video); the whole `render` command (check, cover, render, mix) 42 s.
- Without a GPU (`--software`, SwiftShader): 336 s for the render (about 12 s per second of video), 359 s for the whole command: about 13x slower. A computer with fewer cores will be slower still (not measured). Same picture on both paths.
- `check`, `frames` and `cover` draw only a few frames: about 5–10 s on either path. Tell the user the expected time before a `--software` render.

<!-- key8-quality:start -->
## Quality bar (key8)

Before you write the script, read [../key8-director/SKILL.md](../key8-director/SKILL.md) and follow it. It covers:
- **Research:** sourced facts with their URLs, plus photos with the author and licence.
- **Script:** a hook in line 1, a turn at about 60 %, a natural ending, and `say` for numbers, years and names.
- **Look and fix:** a loop on frames from the real render, covering overlaps, clipped text, the safe area, wrong timing and numbers that disagree with the voice.
- **Delivery:** `out/video.mp4`, `video.jpg`, `video-script.txt` and `result.json` with its sources and checks.

When nobody can answer (a worker job), take this skill's defaults instead of asking.
<!-- key8-quality:end -->
