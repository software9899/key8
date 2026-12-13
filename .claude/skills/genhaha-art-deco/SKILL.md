---
name: genhaha-art-deco
description: "ทำคลิปแนวตั้ง 9:16 สไตล์อาร์ตเดโคโปสเตอร์ปี 1930 ที่ขยับได้ เส้นทองบนพื้นดำ ป้ายไฟหลอด นาฬิกา ตึกซิกกูแรตที่สร้างตัวเอง เลือกสีได้ 4 ชุด (ทองบนดำ มรกต-ทอง ดำ-เงิน ชมพู-ทอง) ฉาก 8 แบบ (ชื่อเรื่อง ตัวเลขใหญ่ เทียบกัน เส้นเวลา ขั้นตอน คำพูด ตึกสร้างตัวเอง นาฬิกา) ชิ้นส่วน 30 แบบ กล้อง 6 แบบ ซับคาราโอเกะ เสียงพากย์ไทยฟรี (edge-tts) ฟรี ทำบนคอมของคุณใน Claude Code ไม่ต้องมี API key. English: make a vertical 9:16 art deco clip (a 1930s poster that moves: gold keylines on black, tube-light signs, ticking clock, self-building skyline) with 4 palettes, 8 scene layouts, 30 props, 6 camera moves, karaoke subtitles and a free edge-tts voice. Free, local, no API key. Triggers: อาร์ตเดโค, art deco, 1930s poster, gold and black clip."
---
<!-- genhaha:a56843e0cdf2 -->
# Art deco — a 1930s poster that moves (runs locally, free)

## วิธีใช้ (สำหรับผู้ใช้ — Claude ข้ามส่วนนี้ได้)

**ทำอะไรได้:** ทำคลิปแนวตั้ง 25–45 วินาที สไตล์โปสเตอร์ปี 1930 ที่ขยับได้ เส้นทองไล่แสงบนพื้นดำอุ่น ทุกฉากสมมาตร มีป้ายไฟหลอดที่ติดทีละดวง นาฬิกาที่เดินจริง ตึกขั้นบันไดที่โผล่ขึ้นมาทีละหลัง ประตูลิฟต์ เรือเหาะ เหมาะกับเรื่องที่มีตัวเลขน่าสนใจ เทียบสองอย่าง เส้นเวลา ขั้นตอนสั้นๆ ประโยคเด็ด หรือโฆษณาโรงแรม/คาเฟ่ย้อนยุค เลือกสีได้ 4 ชุดด้วยบรรทัดเดียว ฟรีสำหรับทุกคน ไม่ต้องมี key ภาพทั้งหมดวาดจากโค้ด ไม่มีภาพ AI ไม่มีรูปถ่าย

**ต้องมีอะไร:** Claude Code บนคอม พร้อม Node.js 22+, ffmpeg, Python กับ edge-tts (หรือ uv) และ Chrome หรือ Edge (ตัวใดตัวหนึ่ง) และต่ออินเทอร์เน็ตได้ตอนสร้างเสียงพากย์กับครั้งแรกที่ใช้ HyperFrames (GSAP กับฟอนต์มากับสกิลแล้ว) ถ้าเครื่องไม่มี Chrome ให้รัน `art-deco chrome` ใช้บน claude.ai เว็บไม่ได้ เพราะต้องเรนเดอร์บนเครื่องของคุณ

**ติดตั้ง:** แตก zip ลงโฟลเดอร์สกิล เช่น `mkdir -p ~/.claude/skills && unzip -o ~/Downloads/genhaha-art-deco.zip -d ~/.claude/skills/` แล้วเปิด Claude Code ใหม่ พิมพ์ `/skills` จะเห็นสกิลนี้ ครั้งแรกบอก Claude ว่า “เช็กเครื่องให้หน่อย” (รันคำสั่ง doctor)

**พิมพ์สั่งอย่างไร:** เช่น
- “ทำคลิป 30 วินาที สไตล์อาร์ตเดโค เรื่องตึกเอ็มไพร์สเตตสร้างเสร็จใน 410 วัน”
- “ทำคลิปอาร์ตเดโคโทนมรกต-ทอง เรื่องรถไฟสายแรกของโลก”
- “ทำคลิปอาร์ตเดโคดำ-เงิน เทียบความเร็วรถไฟกับเรือ”
- “แก้คลิปเมื่อกี้ ให้ฉากที่สามเป็นนาฬิกานับถอยหลัง แล้วเรนเดอร์ใหม่”

**ได้อะไรกลับมา:** MP4 1080×1920 พร้อมเสียงพากย์ เพลง และเสียงประกอบ ไฟล์ซับ SRT และสรุปงาน (มีบรรทัดแจ้งว่าใช้เสียง AI ให้แปะในโพสต์) อยู่ใน `./videos/<วันที่>_<ชื่อ>/renders/` เฟรมแรกของคลิปคือภาพปก

**เสียงให้ดีขึ้น (ไม่บังคับ):** ใช้เสียงฟรี edge-tts ได้เลย ถ้าอยากได้เสียงธรรมชาติขึ้น ใส่ key ของ Gemini, ElevenLabs, OpenAI หรือ Cloudflare ได้ ดู `references/ai-providers.md` (key อยู่ในเครื่องคุณเท่านั้น ห้ามพิมพ์ในแชต) ถ้าไม่มี key หรือเรียกไม่สำเร็จ จะใช้แบบฟรีให้อัตโนมัติ

**ถ้าติดปัญหา:** รัน doctor ซ้ำ หรือดู `references/troubleshooting.md`

You write the script (`captions.js`) and the picture data (`scene.js`: palette, shots, layout types, props; plain data, no engine code); `scripts/art-deco.mjs` does validation, voice, timing, sound, snapshots, cover, SRT and render. Everything is free and stays on the user's machine. This skill is free for everyone (no account, no key, no payment). Cost per clip: $0. No AI images, no photos, no downloaded models, no CDN at render time (the kit, GSAP and the fonts are bundled; fonts are SIL OFL, see `template/THIRD-PARTY.md`).

```bash
AD="<this skill's folder>/scripts/art-deco.mjs"    # e.g. ~/.claude/skills/genhaha-art-deco/scripts/art-deco.mjs (quote it)
node "$AD" doctor                                  # Node 22+, ffmpeg, bundled kit, Chrome, HyperFrames, edge-tts
```
If `doctor` shows something missing, tell the user the exact install line it printed and wait. Every command takes `--project <dir>` (default: current directory).

## Look
- Canvas 1080×1920 (9:16 only), one SVG painted as a pure function of time (no GPU, no filter, no blend-mode, no mask), GSAP clock, 30 fps. Warm lacquer ground (never pure black), metal keylines (banded gradient with an engraved shadow, no cartoon outline), one light direction, symmetry around the centre axis, structure as ornament (rays, stepped arches, fish-scale, chevrons, fans).
- **Four palettes, one field** (`palette`): `gold` (gold on black, default), `emerald` (emerald ground + gold), `silver` (black + silver), `rose` (plum + gold, pink accent). **Eight layouts** (`type`): title, bignum, compare, timeline, steps, quote, skyline, gauge; plus `canvas` for free placement. **30 props**, **6 camera moves**, 7 backgrounds, scene changes by doors / iris / fan (never a dissolve).
- Subtitles: a lacquer bar with a double metal keyline, bold Thai (Kanit), the `[keyword]` bright; the bar sits at y 1300-1520. Phone safe area: text only inside y 250–1520, nothing right of x 960 below y 900.
- Never: emoji, glass cards, camera shake, letter-spaced Thai, photos or AI pictures, real people or brands drawn, an empty shot (every shot has a hero), two clips in a row with the same palette and layout order.

## Step 0 — ask the user first (once)
Ask **once**, in one short friendly message in the user's language; skip what is already answered; "ตามสะดวก" = defaults and you choose.
1. **The topic** — a real number, a comparison, a date line, a short how-to or a quote that a poster can show; 2. **Length** (default 30 s) and language (Thai default); 3. **Look**: palette (gold, emerald, silver, rose — pick one that suits the topic if they do not care). Narrated Thai by default (edge-tts voice, free).

## Steps
1. **Brief** — topic, language (`th` default), length, palette. 5–10 shots of 3–5 s. Facts only when sure; list every number with where it comes from (`video.json → story.fact_notes`, `publish.sources`). Never invent statistics.
2. **Craft** — read `references/art-deco-craft.md` (script rules, every layout, prop, camera move, time specs, layout limits, a worked demo). A new clip = rewrite `captions.js` and `scene.js`; never `ad-*.js`.
3. **Scaffold** — `node "$AD" new <slug> --title "…" [--blank] [--lang en] [--silent]` → `./videos/<date>_<slug>/` with the working 28 s demo to edit (`--blank` = 2 shots; `--silent` = no voice).
4. **Script** — `captions.js`: one chunk per spoken line (35–60 Thai characters, a unique `key`, numbers as Thai words, `[bright word]`, `sfx`, `pause`). Thai ≈ 14.4 characters per second. Hook in the first line.
5. **Scene** — `scene.js`: set `palette`; per shot a `type` with its fields (and optional `props`, `bg`, `cam`, `at`); `at` from `"@key:word"`. `node "$AD" catalog` lists every name.
6. **Sync + lint** — `node "$AD" sync` (lints, then writes the `<section data-shot>` list from `captions.js`; run it again after adding or removing shots). Every error names the path, a "did you mean" and the valid names.
7. **Voice** — `node "$AD" voice` (free edge-tts, cached per line; if throttled wait a minute and retry once, never loop) → `assets/voice/voiceover.wav`, `timing.js`, every `<section>` retimed. If edge-tts keeps failing: a Pro key (`references/ai-providers.md`) or a silent clip (`sync --silent`), and tell the user.
8. **Check** — `node "$AD" check`: scene errors, script warnings, `publish.ai_disclosure`, page opens, HyperFrames check, safe area. Fix every error.
9. **Look at the shots** — `node "$AD" snapshot` (one frame near the END of every shot) and `--at 1.5,6,…` for other moments, then Read `renders/frames/sheet.jpg`. Check: every shot has a hero, nothing overlaps, nothing under the subtitle bar, the layout shows what the line says. Fix and re-check.
10. **Cover** — `node "$AD" cover --at 3.4` (a frame where the picture is complete, subtitle hidden; it becomes the first 0.1 s).
11. **Sound** — `video.json → music { mood: calm|warm|bright|playful|none, level 0.1 }`; `node "$AD" sfx --list` for optional sounds on key words. Quiet beats loud.
12. **Render** — `node "$AD" render` → `renders/<slug>-final.mp4`, `<slug>.th_TH.srt`, `-summary.md`. About 1 s of render per clip second plus about 15 s for check and mix. Intermediates are deleted.
13. **Verify** — `node "$AD" frames --video renders/<slug>-final.mp4 --every 3` and Read the sheet; `ffprobe` for size and duration. You cannot listen: tell the user which numbers, names and English words to check by ear.

## Rules that matter
- Real facts only; say "about" for approximate numbers; no real brands, people or private victims drawn; `video.json → publish.ai_disclosure` must be filled (`check` fails without it).
- 14.4 Thai characters per second, hook in the first line, shots 3–5 s (never under 2.5 s), one hero per shot, a natural different closing each clip, no stock "comment below".
- Text only inside y 250–1520 and left of x 960 below y 900; keep text props above y 1290 so they never sit under the subtitle bar.
- Everything is a function of time: no `Math.random` / `Date.now` / timers; keep GSAP and fonts local.
- Vary clips: change palette, layout order, background and camera between clips; one palette inside a clip.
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
