---
name: genhaha-hairline
description: ทำคลิปสไตล์มินิมอล แนวตั้ง 9:16 หรือแนวนอน 16:9 (YouTube/TV 1920x1080) เล่าเรื่องอะไรก็ได้ด้วยอุปมาเส้นบางๆ พื้นเรียบ จุดทึบจุดเดียวกระโดดไปทีละสถานีตามเสียงพูด ข้อความเงียบๆ บรรทัดเดียวต่อจังหวะ มีตอนจบเล็กๆ เลือกอุปมาได้ 10 แบบ (บันได ทางขึ้นเขา วงปี ขีดนับ บล็อก ประตู ฯลฯ) ธีม 6 แบบ ตอนจบ 5 แบบ ให้แต่ละคลิปไม่ซ้ำกัน เหมาะกับคำคม เรื่องเล่า นิสัย ลิสต์ N ข้อ เสียงพากย์ไทยฟรี (edge-tts) หรือไม่มีเสียงพูดก็ได้ ฟรีสำหรับทุกคน ทำบนคอมของคุณใน Claude Code ไม่ต้องมี API key. English - make a minimal clip, vertical 9:16 or landscape 16:9 (1920x1080), with thin-line metaphors, ONE dot hopping between stations as the voice speaks, one quiet line of text per beat; 10 metaphors x 6 themes x 5 endings chosen by data, locally and free with edge-tts, no API key.
---
<!-- genhaha:821d400e91b5 -->
# Hairline — one dot, thin lines, one quiet sentence (runs locally, free; 9:16 or 16:9)

## วิธีใช้ (สำหรับผู้ใช้ — Claude ข้ามส่วนนี้ได้)

**ทำอะไรได้:** ทำคลิปแนวตั้ง 9:16 (หรือแนวนอน 16:9 ถ้าบอกว่า "แนวนอน / YouTube") 25–40 วินาที สไตล์มินิมอล พื้นเรียบ วาดด้วยเส้นบางๆ มีจุดทึบหนึ่งจุดกระโดดไปทีละสถานีตามเสียงพูด ข้อความเงียบๆ บรรทัดเดียวต่อจังหวะ และตอนจบเล็กๆ (วงโคจร ประกายแตก จางเหลือบรรทัดเดียว หรือวนกลับ) เลือกอุปมาให้ตรงกับเรื่องได้ 10 แบบ ได้แก่ บันได ทางขึ้นเขา สะพาน วงปี กราฟแท่ง ขีดนับ บล็อก กลุ่มดาว บันไดลิง ประตู ธีมสี 6 แบบ ตอนจบ 5 แบบ จึงไม่ซ้ำกันทุกหัวข้อ เหมาะกับคำคม เรื่องเล่าสั้น นิสัย "N ข้อ" ฟรีสำหรับทุกคน ไม่ต้องมี key ภาพทั้งหมดวาดจากโค้ด ไม่มีภาพ AI ไม่มีค่าใช้จ่าย

**ต้องมีอะไร:** Claude Code บนคอม (Mac, Windows หรือ Linux) พร้อม Node.js 22+, ffmpeg, Python กับ edge-tts (หรือ uv) และ Chrome หรือ Edge (ตัวใดตัวหนึ่ง) และต่ออินเทอร์เน็ตได้ตอนสร้างเสียงพากย์กับครั้งแรกที่ใช้ HyperFrames (GSAP และฟอนต์ Kanit มากับสกิลแล้ว) ถ้าเครื่องไม่มี Chrome ให้รัน `hairline chrome` ใช้บน claude.ai เว็บไม่ได้ เพราะต้องเรนเดอร์บนเครื่องของคุณ

**ติดตั้ง:** แตก zip ลงโฟลเดอร์สกิล เช่น `mkdir -p ~/.claude/skills && unzip -o ~/Downloads/genhaha-hairline.zip -d ~/.claude/skills/` แล้วเปิด Claude Code ใหม่ พิมพ์ `/skills` จะเห็นสกิลนี้ ครั้งแรกบอก Claude ว่า "เช็กเครื่องให้หน่อย" (รันคำสั่ง doctor)

**พิมพ์สั่งอย่างไร:** เช่น
- "ทำคลิป 30 วินาที เรื่องนิสัยเล็กๆ ที่สะสมทีละวัน แนวบันได โทนกระดาษ"
- "ทำคลิปคำคมเรื่องก้าวเล็กๆ ที่สะสมไปเรื่อยๆ ขาวดำ" หรือ "ทำคลิป 16:9 เรื่องนิสัยเล็กๆ แนวบันได โทนกระดาษ"
- "ทำคลิป 5 ข้อที่ทำให้นอนหลับดีขึ้น (ใช้แหล่งอ้างอิงจริง) โทนกระดาษ"
- "ทำคลิปเรื่องการตัดสินใจเริ่มต้นใหม่ แนวประตู" หรือ "ทำคลิปไม่มีเสียงพูด ใส่แต่ข้อความกับเพลง"
- ถ้าบอกสี/อุปมา/บรรยากาศที่อยากได้ สกิลจะใช้ตามนั้นตลอดคลิปและตลอดซีรีส์ ถ้าไม่บอก Claude จะเลือกให้เข้ากับหัวข้อและเปลี่ยนไปทุกคลิป

**ได้อะไรกลับมา:** MP4 แนวตั้ง 1080×1920 (หรือแนวนอน 1920×1080 ถ้าขอ) 30 fps พร้อมเสียงพากย์ ไฟล์ซับ SRT และภาพปก อยู่ใน `./videos/<วันที่>_<ชื่อ>/renders/` แนวนอนวาดใหม่ให้เต็มกว้าง (สถานีเรียงซ้ายไปขวา) ไม่ใช่การขยายภาพแนวตั้ง

**ข้อจำกัด:** ไม่มีคน รูปถ่าย หรือโลโก้ ไม่เหมาะกับข้อมูลหนาแน่น กราฟจริง แผนที่ หรือคลิปตลก/จังหวะเร็ว ภาพเงียบและมีพื้นที่ว่างมากโดยตั้งใจ เครื่องวัดจังหวะอัตโนมัติจะมองว่าภาพนิ่งเพราะเส้นบางเปลี่ยนทีละน้อย ให้ดูจากเฟรมจริงแทน

**เสียงให้ดีขึ้น (ไม่บังคับ):** ใช้เสียงฟรี edge-tts ได้เลย ถ้าอยากได้เสียงธรรมชาติขึ้น ใส่ key ของ Gemini, ElevenLabs, OpenAI หรือ Cloudflare ได้ ดู `references/ai-providers.md` (key อยู่ในเครื่องคุณเท่านั้น ห้ามพิมพ์ในแชต) ถ้าไม่มี key หรือเรียกไม่สำเร็จจะใช้เสียงฟรีต่อโดยอัตโนมัติ

**ถ้าติดปัญหา:** รัน doctor ซ้ำ หรือดู `references/troubleshooting.md`

You write the script (`captions.js`) and the picture as DATA (`SCENE` in `index.html`: recipe, theme, payoff, beats); `scripts/hairline.mjs` does voices, timing, sound, checks, cover, SRT and render. Everything is free and stays on the user's machine. The same `SCENE` data also drives the MCP style `hairline` (cloud).

```bash
HL="<this skill's folder>/scripts/hairline.mjs"    # e.g. ~/.claude/skills/genhaha-hairline/scripts/hairline.mjs (quote it)
node "$HL" doctor
```

## Look
A flat canvas (black by default; themes ink / white / paper / night / slate / invert), shapes drawn ONLY with thin outlines (flat SVG strokes, no blur), ONE solid dot that hops / rolls / slides from station to station on the spoken line, ONE calm line of text per beat (top or bottom, Kanit), lots of empty space, a small payoff when the dot lands on the last station. Something always moves (the dot ripples, the camera drifts slowly), so no frame is empty. Text stays inside the safe area automatically (9:16: y 250–1520; 16:9: x 160–1760, y 80–1000). In 16:9 the drawing is re-flowed for the wide frame (stations left to right, text line above or below), not scaled. What NEVER appears: emoji, glass cards, shake, letter-spaced Thai, photos or real people, brand logos, invented numbers presented as facts.

## User's look wins
If the user named a look (colour, palette, mood, metaphor, "like my last clip", a series), use exactly that and keep the same recipe / theme / payoff / text position for the whole clip and the series. The variety menu in `references/hairline-craft.md` applies only when they gave no look: then pick by the topic's meaning and **vary per clip** (at least recipe or theme different from the previous one; never `stairs` + `ink` + `orbit` by default). `node "$HL" catalog` lists every option.

## Step 0 — ask the user first (once)
1. The topic and the tone (motivational, reflective, factual, a list).  2. **Free or Pro** — free is the default; Pro uses the user's own provider key for a better voice (optional, never asked for in chat). "ตามสะดวก" = free.  3. Do they want a look (colour / metaphor)? If not, you choose and say what you chose.  4. Voice or no voice (silent: text + music).

## Steps
1. **Brief** — topic, language (`th` default), length (25–40 s, 5–9 beats). Any fact needs a source (put it in `video.json → story.fact_notes` and `publish.sources`); never invent numbers or `bars` values for a real topic.
2. **Script** — read `references/hairline-craft.md`. ONE line per shot, shot id = line key (`b1 b2 …`), 32–48 Thai characters, `pause: 0.6` on every line but the first, numbers as Thai words. Hook first, takeaway last, a natural different closing each clip.
3. **Scaffold** — `node "$HL" new <slug> --title "…" [--aspect 16:9]` (16:9 only when the user asks for แนวนอน / YouTube / TV) → `./videos/<date>_<slug>/` with the working 8-beat demo to edit (or `--blank`).
4. **Write** `captions.js` and `SCENE` in `index.html` (recipe, theme, seed, payoff, `beats: { <shotId>: { line?, dot?, label? } }`); the `<section data-shot>` list must match the shot ids. Never edit `engine/*`.
5. **Voice** — `node "$HL" voice` (cached per line; retry once if the free service throttles, never loop). It retimes the sections.
6. **Check** — `node "$HL" check` (named errors with "Fix:" lines, HyperFrames, safe area) → `node "$HL" frames` → open `renders/frames/sheet.jpg` with Read and LOOK: one frame per beat (1.4 s after its start) plus the payoff. Pacing is judged by eye: every beat must show a new station, a new line and a dot move, 3–5 s per beat (the automatic pacing tool reports "static" for this look; ignore it).
7. **Cover** — `node "$HL" cover --title "…"` (optional).
8. **Sound** — `node "$HL" music --mood calm` (calm suits it; `none` also fine). No cut sounds by default.
9. **Render** — `node "$HL" render` → `renders/<slug>-final.mp4`, `.th_TH.srt`, `-summary.md`.
10. **Verify** — `node "$HL" frames --video renders/<slug>-final.mp4 --every 3`; you cannot listen: tell the user which words to check in the voice (English words, names).

## No voice (silent clip)
Set `video.json → "mode": "silent"` (remove the `voice` block), delete the `<audio id="vo">` line, set `data-start` / `data-duration` of every `<section>` and `data-duration` of `#root`, `#stage`, `#captions`, `#chrome` to the total length (about 3.4 s per beat), and the `start` / `end` of each shot in `captions.js` to match. Then `check` → `frames` → `render` (music level defaults to 0.5). The on-screen `line` must carry the meaning (full short sentences), keep the payoff.

## Rules that matter
- 5–9 beats, 3–5 s each (min 2.5 s); a line of speech over ~4 s gets split. Max 12–15 stations per recipe: use `dot: "stay"` for beats that should not add one.
- On-screen `line` ≤ 2 lines of ≤ ~26 Thai characters (3 lines max); `[word]` = ONE accent word; digits are fine on screen, spoken text writes words.
- Time a landing to a word only with `at: "@b3:คำ"` (the word must be in that line).
- No emoji, no logos, no photos. Subtitles are off (the beat line is the text); `subtitles: true` adds karaoke if the user wants both.
- Disclosure: `video.json → publish.ai_disclosure` is pre-filled (AI voice, code-drawn animation); keep it in the post.
- Credit: the "one dot, one sentence" idea comes from the minimalistic-graphics skill (artemnovitckii/claude-animation-skills, MIT); the engine and recipes are original.

<!-- key8-quality:start -->
## Quality bar (key8)

Before you write the script, read [../key8-director/SKILL.md](../key8-director/SKILL.md) and follow it. It covers:
- **Research:** sourced facts with their URLs, plus photos with the author and licence.
- **Script:** a hook in line 1, a turn at about 60 %, a natural ending, and `say` for numbers, years and names.
- **Look and fix:** a loop on frames from the real render, covering overlaps, clipped text, the safe area, wrong timing and numbers that disagree with the voice.
- **Delivery:** `out/video.mp4`, `video.jpg`, `video-script.txt` and `result.json` with its sources and checks.

When nobody can answer (a worker job), take this skill's defaults instead of asking.
<!-- key8-quality:end -->
