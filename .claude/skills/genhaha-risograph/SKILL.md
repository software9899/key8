---
name: genhaha-risograph
description: ทำคลิปแนวตั้ง 9:16 (หรือ 16:9) สไตล์ริโซกราฟ หมึกสปอตซ้อนสีพิมพ์ทีละแผ่นบนกระดาษ แผ่นหมึกเหลื่อมกัน จุดฮาล์ฟโทน ฉากตลาด/ถนน/ชุมชนไทย ตุ๊กตุ๊ก รถเมล์ แผงผลไม้ ตึกแถว คน 5 แบบกับ 13 ท่า แมว ป้ายคำพูด 4 พาเลตต์ 5 กระดาษ ซับคาราโอเกะ เสียงพากย์ไทยฟรี (edge-tts) เพลงและเสียงประกอบสร้างจากโค้ด ฟรีสำหรับทุกคน ทำงานบนคอมของคุณใน Claude Code ไม่ต้องมี API key. English: make a vertical 9:16 (or 16:9) risograph-print clip (spot-ink plates printed one by one and slightly out of register, halftone dots, Thai street and market scenes, tuk-tuk, bus, stall, 5 people x 13 poses, cat, speech bubbles, 4 palettes, 5 papers, karaoke subtitles) locally and free with edge-tts, synthesized SFX and music, no API key.
---
<!-- genhaha:ae6fb57172bc -->
# Risograph — spot-ink print posters that move (runs locally, free)

## วิธีใช้ (สำหรับผู้ใช้ — Claude ข้ามส่วนนี้ได้)

**ทำอะไรได้:** ทำคลิปแนวตั้ง 20–45 วินาที ที่ทุกฉากเหมือนโปสเตอร์ริโซกราฟ หมึกสปอตเหลือง แดง ชมพู เขียวน้ำทะเล น้ำเงิน พิมพ์ทีละแผ่นและวางเหลื่อมกันนิดหน่อย จุดฮาล์ฟโทน กระดาษมีเกรน เล่าเรื่องเบาๆ ตลาดเช้า ถนน ร้านค้า ชุมชน มีตุ๊กตุ๊ก รถเมล์ มอเตอร์ไซค์ จักรยาน แผงผลไม้ ตึกแถว แมว คน 5 แบบ ป้ายคำพูด ฟรีสำหรับทุกคน ไม่ต้องมี key ภาพทั้งหมดวาดจากโค้ด ไม่มีภาพ AI ไม่มีค่าใช้จ่าย

**ต้องมีอะไร:** Claude Code บนคอม (Mac, Windows หรือ Linux) พร้อม Node.js 22+, ffmpeg, Python กับ edge-tts (หรือ uv) และ Chrome หรือ Edge (ตัวใดตัวหนึ่ง) และต่ออินเทอร์เน็ตได้ตอนสร้างเสียงพากย์กับครั้งแรกที่ใช้ HyperFrames (GSAP และฟอนต์ Kanit มากับสกิลแล้ว) ถ้าเครื่องไม่มี Chrome ให้รัน `risograph chrome` ใช้บน claude.ai เว็บไม่ได้ เพราะต้องเรนเดอร์บนเครื่องของคุณ

**ติดตั้ง:** แตก zip ลงโฟลเดอร์สกิล เช่น `mkdir -p ~/.claude/skills && unzip -o ~/Downloads/genhaha-risograph.zip -d ~/.claude/skills/` แล้วเปิด Claude Code ใหม่ พิมพ์ `/skills` จะเห็นสกิลนี้ ครั้งแรกบอก Claude ว่า “เช็กเครื่องให้หน่อย” (รันคำสั่ง doctor)

**พิมพ์สั่งอย่างไร:** เช่น
- “ทำคลิป 25 วินาที สไตล์ริโซกราฟ เรื่องตลาดเช้าที่แมวมาขโมยปลา ใช้พาเลตต์ชมพู-น้ำเงิน กระดาษคราฟต์”
- “ทำคลิปริโซกราฟ เรื่องลุงขับตุ๊กตุ๊กพาเด็กไปโรงเรียนสาย 30 วินาที”
- “ทำคลิปแนวนอน 16:9 สไตล์ริโซกราฟ แนะนำตลาดน้ำ”
- “แก้คลิปเมื่อกี้ ให้ฉากสุดท้ายมีคอนเฟตติ แล้วเรนเดอร์ใหม่”

**ได้อะไรกลับมา:** MP4 1080×1920 (หรือ 1920×1080) พร้อมเสียงพากย์ เพลง และเสียงประกอบ ไฟล์ซับ SRT และสรุปงาน (มีบรรทัดแจ้งว่าใช้เสียง AI/เรื่องแต่งให้แปะในโพสต์) อยู่ใน `./videos/<วันที่>_<ชื่อ>/renders/` เฟรมแรกของคลิปคือภาพปก

**เสียงให้ดีขึ้น (ไม่บังคับ):** ใช้เสียงฟรี edge-tts ได้เลย ถ้าอยากได้เสียงธรรมชาติขึ้น ใส่ key ของ Gemini, ElevenLabs, OpenAI หรือ Cloudflare ได้ ดู `references/ai-providers.md` (key อยู่ในเครื่องคุณเท่านั้น ห้ามพิมพ์ในแชต) ถ้าไม่มี key หรือเรียกไม่สำเร็จ จะใช้แบบฟรีให้อัตโนมัติ

**ถ้าติดปัญหา:** รัน doctor ซ้ำ หรือดู `references/troubleshooting.md`

You write the story (`captions.js`) and the poster data (`SCENE` in `index.html`: parts + ink shapes, no engine code); `scripts/risograph.mjs` does validation, voice, timing, sound, snapshots, cover, SRT and render. Everything is free and stays on the user's machine. This skill is free for everyone (no account, no key, no payment). Cost per clip: $0. No AI images, no downloaded models, no CDN at render time (the kit, GSAP and Kanit are bundled; Kanit is SIL OFL).

```bash
RI="<this skill's folder>/scripts/risograph.mjs"    # e.g. ~/.claude/skills/genhaha-risograph/scripts/risograph.mjs (quote it)
node "$RI" doctor                                   # Node 22+, ffmpeg, bundled engine, Chrome, HyperFrames, edge-tts
```
If `doctor` shows something missing, tell the user the exact install line it printed and wait. Every command takes `--project <dir>` (default: current directory).

## Look
- Canvas 1080×1920 (9:16, default) or 1920×1080 (16:9), plain SVG + GSAP (no GPU, no filter / blend-mode / mask). Each shot is printed plate by plate (yellow, red, pink, teal, blue, light to dark): every plate lands with a thump, a few px out of register, with uneven ink strength, halftone dots, paper fibres and speckle. Overprint = the pre-mixed colour with a pure-ink fringe.
- 4 ink palettes (`classic` loud 5-ink, `pinkblue`, `yellowteal`, `sunset`), 5 papers (cream white kraft mint blush). Two-ink palettes are the most authentic. Text = another plate (Kanit ExtraBold, blue by default).
- Parts: 5 people (kid vendor uncle girl man) x 13 poses, tuk-tuk, motorbike, bus, bicycle (wheels spin), market stall, shophouses + skyline, trees, cat, sun, clouds, birds, bunting, hill, road, sky wash, fruit, melon, basket, speech bubbles, confetti, plus raw ink shapes.
- Subtitles: a paper label with a blue keyline and a pink plate printed 12 px off, karaoke-style, at y 1330 (portrait) / 860 (landscape). Phone safe area: text only inside y 250-1520 and not right of x 960 below y 900 (`check` measures it).
- Never: emoji, glass cards, camera shake, letter-spaced Thai, real people or brands, an empty top third (every shot opens with a `sky` or sun/bunting).

## Step 0 — ask the user first (once)
Ask **once**, in one short friendly message in the user's language; skip what is already answered; "ตามสะดวก" = defaults.
1. **The story** — a light everyday story, market, street or shop joke, or a poster-like fact. 2. **Length** (default 25 s) and **shape**: vertical 9:16 (default) or landscape 16:9. 3. **Palette**: loud (classic) or two-ink (pinkblue / yellowteal), paper (cream default). Narrated Thai by default (edge-tts voice, free).

## Steps
1. **Brief** — topic, language (`th` default), length, palette. 5-8 shots of 3-5 s. Facts only when sure; a made-up story is fiction (the summary gives the disclosure line).
2. **Craft** — read `references/risograph-craft.md` (every part, ink letter, time string, recipes, 16:9 rules, 3 worked shots). A new clip = rewrite `captions.js` and `SCENE` + the `<section data-shot>` list in `index.html`; never `engine/*`.
3. **Scaffold** — `node "$RI" new <slug> --title "…" [--aspect 16:9] [--blank] [--lang en]` → `./videos/<date>_<slug>/` with the working 21 s demo to edit (`--blank` = 2 shots).
4. **Script** — `captions.js`: one chunk per spoken line (≤ ~26 Thai letters per subtitle row, spaces between phrases, numbers as words, a unique `key`, `sfx`, `pause`). Thai ≈ 14.4 characters per second. Hook in the first line.
5. **Scene** — `SCENE` in `index.html`: per shot `items` (parts / raw shapes, back to front), `text` (the one-word poster headline), `anims` (groups that move), `jolt` on the punch word. Times from `"@key:word"`. Wrong names produce named errors with "Did you mean".
6. **Voice** — `node "$RI" voice` (free edge-tts, cached per line; if throttled wait a minute and retry once, never loop) → `assets/voice/voiceover.wav`, `timing.js`, every `<section>` retimed.
7. **Check** — `node "$RI" check`: SCENE errors (red card names the path), script warnings, `publish.ai_disclosure`, HyperFrames check, safe area. Fix every error.
8. **Look at the shots** — `node "$RI" snapshot --at 1.8,5,8,...` (the inks need ≥ 1.2 s after a shot starts to be fully printed: use that offset; the default frames come earlier and show half-printed plates) then Read `renders/frames/sheet.jpg`. Check: sky fills the top, people on the ground line, nothing under the subtitle label that matters, the headline readable over the halftone.
9. **Cover** — `node "$RI" cover --at 1.8 [--title "…"]` (a frame with fully printed inks; it becomes the first 0.1 s).
10. **Sound** — `node "$RI" sfx --list`; `video.json → music { mood: playful|calm|warm|bright, level 0.12 }`, `sfx { scene_cut: "whoosh" }`. Quiet beats loud.
11. **Render** — `node "$RI" render` → `renders/<slug>-final.mp4`, `<slug>.th_TH.srt`, `-summary.md`. About 1 s of render per clip second on a laptop (measured 19 s for a 23 s clip). Intermediates are deleted.
12. **Verify** — `node "$RI" frames --video renders/<slug>-final.mp4 --every 3` and Read the sheet; `ffprobe` for size and duration. You cannot listen: tell the user which sounds to check by ear.

## Rules that matter
- Original designs and invented characters only: no real people or faces, no real brands or logos, no real private victims. Facts only when you are confident; list every fact you could not verify. `video.json → publish.ai_disclosure` must be filled (`check` fails without it).
- 14.4 Thai characters per second, hook in the first line, shots 3-5 s (under 2.5 s the plates have not finished printing), a natural different closing each clip, no stock "comment below".
- Text only inside y 250-1520 (portrait) and left of x 960 below y 900; poster headline = 1-2 words (size 120-220), the subtitle carries the sentence.
- Everything is a function of time: no `Math.random` / `Date.now` / `requestAnimationFrame`; keep GSAP and fonts local.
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
