---
name: genhaha-swiss-motion
description: "ทำคลิปอธิบายแนวตั้ง 9:16 สไตล์โปสเตอร์สวิส ตัวอักษรใหญ่ ตัวเลขยักษ์ เส้นกริด แท่งกราฟ วงแหวน และรูปทรงเรขาคณิต 32 แบบวาดจากโค้ด ฉาก 8 แบบ (ตัวเลขใหญ่ เทียบสองฝั่ง ตัดคำ ไทม์ไลน์ ลิสต์ คำพูด แท่งอันดับ แผนภาพกริด) สีให้เลือก 4 ชุด (paper ink cobalt moss) ท่าเข้าฉาก 6 แบบ เหมาะกับเรื่องตัวเลข เปรียบเทียบ เหตุและผล ลำดับเหตุการณ์ ข่าวข้อเท็จจริง ซับคาราโอเกะ เสียงพากย์ไทยฟรี (edge-tts) เพลงและเสียงประกอบจากโค้ด ฟรี ทำงานบนคอมของคุณใน Claude Code ไม่ต้องมี API key. English: make a vertical 9:16 Swiss-style motion explainer (Swiss typography, grid, giant numbers, bars, rings, 32 geometric pieces drawn in code, 8 scene types, 4 palettes, 6 motion presets such as grid wipe and scale-snap), karaoke subtitles, free edge-tts voice, synthesized music. Free, runs locally, no API key."
---
<!-- genhaha:f20b33ea5eae -->
# Swiss motion: geometric type on a grid (runs locally, free)

## วิธีใช้ (สำหรับผู้ใช้ — Claude ข้ามส่วนนี้ได้)

**ทำอะไรได้:** ทำคลิปแนวตั้ง 25–40 วินาทีสไตล์โปสเตอร์สวิส พื้นเรียบ ตัวอักษรเรขาคณิตขนาดใหญ่ ตัวเลขยักษ์สีเน้นสีเดียว เส้นกริดบางๆ แท่งกราฟ วงแหวน แผนภาพที่ประกอบจากรูปทรง 32 แบบ ฉากเข้ามาด้วยท่า snap, slide, scale, cascade, grid wipe หรือ cut ตามจังหวะ เหมาะกับหัวข้อไหนก็ได้ที่มีหนึ่งไอเดียต่อหนึ่งภาพ เช่น ตัวเลขน่าสนใจ เปรียบเทียบสองฝั่ง อันดับ ลำดับเหตุการณ์ เหตุและผล เคล็ดลับ ฟรีสำหรับทุกคน ไม่ต้องมี key ภาพทั้งหมดวาดจากโค้ด ไม่มีภาพ AI ไม่มีค่าใช้จ่าย

**ต้องมีอะไร:** Claude Code บนคอม พร้อม Node.js 22+, ffmpeg, Python กับ edge-tts (หรือ uv) และ Chrome หรือ Edge (ตัวใดตัวหนึ่ง) และต่ออินเทอร์เน็ตได้ตอนสร้างเสียงพากย์กับครั้งแรกที่ใช้ HyperFrames (GSAP กับฟอนต์ IBM Plex Sans Thai และ Inter มากับสกิลแล้ว) ถ้าเครื่องไม่มี Chrome ให้รัน `swiss-motion chrome` ใช้บน claude.ai เว็บไม่ได้ เพราะต้องเรนเดอร์บนเครื่องของคุณ (ทดสอบแล้วบน macOS เท่านั้น Windows และ Linux ยังไม่ได้ทดสอบ)

**ติดตั้ง:** แตก zip ลงโฟลเดอร์สกิล เช่น `mkdir -p ~/.claude/skills && unzip -o ~/Downloads/genhaha-swiss-motion.zip -d ~/.claude/skills/` แล้วเปิด Claude Code ใหม่ พิมพ์ `/skills` จะเห็นสกิลนี้ ครั้งแรกบอก Claude ว่า “เช็กเครื่องให้หน่อย” (รันคำสั่ง doctor)

**พิมพ์สั่งอย่างไร:** เช่น
- “ทำคลิป 30 วินาที สไตล์สวิสโมชัน เรื่องน้ำจืดบนโลกมีน้อยแค่ไหน”
- “ทำคลิปสวิสโมชันสีน้ำเงิน เรื่องเปรียบเทียบการนอน 6 ชั่วโมงกับ 8 ชั่วโมง”
- “ทำคลิปสวิสโมชันโทนดำ เรื่องไทม์ไลน์ประวัติของอินเทอร์เน็ต ใช้ท่าเข้าแบบ grid wipe”
- “แก้คลิปเมื่อกี้ ให้ฉากที่สามเป็นแท่งอันดับ แล้วเรนเดอร์ใหม่”

**ได้อะไรกลับมา:** MP4 1080×1920 พร้อมเสียงพากย์ เพลง และเสียงประกอบ ไฟล์ซับ SRT และสรุปงาน (มีบรรทัดแจ้งว่าใช้เสียง AI ให้แปะในโพสต์) อยู่ใน `./videos/<วันที่>_<ชื่อ>/renders/` เฟรมแรกของคลิปคือภาพปก

**เสียงให้ดีขึ้น (ไม่บังคับ):** ใช้เสียงฟรี edge-tts ได้เลย ถ้าอยากได้เสียงธรรมชาติขึ้น ใส่ key ของ Gemini, ElevenLabs, OpenAI หรือ Cloudflare ได้ ดู `references/ai-providers.md` (key อยู่ในเครื่องคุณเท่านั้น ห้ามพิมพ์ในแชต) ถ้าไม่มี key หรือเรียกไม่สำเร็จ จะใช้แบบฟรีให้อัตโนมัติ

**ถ้าติดปัญหา:** รัน doctor ซ้ำ หรือดู `references/troubleshooting.md`

You write the script (`captions.js`) and the picture data (`scene.js`: palette, motion, shots, each shot a scene type with its fields; plain data, no engine code); `scripts/swiss-motion.mjs` does validation, voice, timing, sound, snapshots, cover, SRT and render. Everything is free and stays on the user's machine. This skill is free for everyone (no account, no key, no payment). Cost per clip: $0. No AI images, no downloaded models, no CDN at render time (the kit, GSAP and the fonts are bundled: IBM Plex Sans Thai and Inter, both SIL OFL, see `template/THIRD-PARTY.md`). Style grammar after the LemoLab style prompts (MIT) bundled in sarpstar/cinecode.

```bash
SW="<this skill's folder>/scripts/swiss-motion.mjs"    # e.g. ~/.claude/skills/genhaha-swiss-motion/scripts/swiss-motion.mjs (quote it)
node "$SW" doctor                                      # Node 22+, ffmpeg, bundled kit, Chrome, HyperFrames, edge-tts
```
If `doctor` shows something missing, tell the user the exact install line it printed and wait. Every command takes `--project <dir>` (default: current directory).

## Look
- Canvas 1080×1920 (9:16 only), one 2D canvas painted as a pure function of time (no GPU, no filter, no blend-mode), GSAP clock. A 6-column grid (x 72–960, columns 128 px, gutters 24 px) and 14 rows of 70 px (y 360–1340); a faint grid, a hairline under the top safe line, a subtitle lane (y 1356–1500).
- Type: IBM Plex Sans Thai (Thai) with Inter / Inter Tight (Latin, digits). Giant numbers and statements in the display face, labels in 500–700. Flat colour, ONE accent colour per palette, no gradients, shadows, grain or glass cards.
- **8 scene types:** `number` (giant value + unit + label + note + optional piece), `compare` (two numbers with proportional bars), `statement` (word-cut lines, accent text or block, knife line), `timeline` (vertical spine, 2–6 marks), `list` (numbered rows), `quote`, `bars` (ranked horizontal bars), `diagram` (free grid layout of pieces).
- **32 pieces drawn in code:** bar column block box disc ring dotgrid waffle arrow rule cross triangle halfdisc quarter stripes stack ticks gauge steps target pie spark numblock bracket checker orbit lines node qmark wave mesh text.
- **4 palettes** (one field): `paper` (warm white, black, orange), `ink` (near-black, off-white, acid lime), `cobalt` (blue, white, yellow), `moss` (pale sage, forest green). **6 motions** (one field, per clip or per shot): `snap`, `slide`, `scale`, `cascade`, `wipe` (six column shutters), `cut`.
- Subtitles: bold Thai at the bottom (left-aligned, y about 1438), phrase by phrase on the spoken word, keyword in the accent colour, digits shown through `lines.<key>.cap`. Phone safe area: text only inside y 250–1520, nothing right of x 960 below y 900; the picture area ends at y 1340.
- Never: emoji, glass cards, camera shake, letter-spaced Thai, photos or AI pictures, real people or brands, a name or slug chip, an empty scene (every shot has a hero: a big number, a statement or a diagram).

## Step 0 — ask the user first (once)
Ask **once**, in one short friendly message in the user's language; skip what is already answered; "ตามสะดวก" = defaults.
1. **The topic** — something with a real number, a comparison, a cause and effect or a history that shapes and numbers can show; 2. **Length** (default 30 s) and language (Thai default); 3. **Look**: palette (paper default) and, if they care, the motion (snap default; grid wipe for a big change of idea). Narrated Thai by default (edge-tts voice, free).

## Steps
1. **Brief** — topic, language (`th` default), length, palette, motion. 6–10 shots of 3–5 s. Facts only when sure; list every number with where it comes from (`video.json → story.fact_notes`, `publish.sources`). Never invent statistics.
2. **Craft** — read `references/swiss-motion-craft.md` (script rules, the 8 types and their fields, the 32 pieces, palettes, motions, layout, the demo). A new clip = rewrite `captions.js` and `scene.js`; never `sw-*.js`.
3. **Scaffold** — `node "$SW" new <slug> --title "…" [--blank] [--lang en] [--silent]` → `./videos/<date>_<slug>/` with the working 30 s demo to edit (`--blank` = 2 shots; `--silent` = no voice).
4. **Script** — `captions.js`: one chunk per spoken line (35–60 Thai characters, a unique `key`, numbers as Thai words, `[accent word]`, `sfx`, `pause`). Thai ≈ 14.4 characters per second. Hook in the first line.
5. **Scene** — `scene.js`: set `palette` / `motion`; per shot pick the type that fits the idea (a number → `number`, a share → `number` + `waffle`/`ring`, this vs that → `compare` or `bars`, a sequence → `timeline`/`list`/`diagram`, the point → `statement`/`quote`); `at` from `"@key:word"`; digits on screen in `lines.<key>.cap`. `node "$SW" catalog` lists every name and field.
6. **Sync + lint** — `node "$SW" sync` (lints, then writes the `<section data-shot>` list from `captions.js`; run it again after adding or removing shots). Every error names the path and the fix; text that is too long, outside the safe area or overlapping is an error.
7. **Voice** — `node "$SW" voice` (free edge-tts, cached per line; if throttled wait a minute and retry once, never loop) → `assets/voice/voiceover.wav`, `timing.js`, every `<section>` retimed. If edge-tts keeps failing: a Pro key (`references/ai-providers.md`) or a silent clip (`sync --silent`), and tell the user.
8. **Check** — `node "$SW" check`: scene errors, script warnings, `publish.ai_disclosure`, page opens, HyperFrames check, safe area. Fix every error.
9. **Look at the shots** — `node "$SW" snapshot` (one frame near the END of every shot, built) and `--at 1.5,6,…` for mid-animation frames, then Read `renders/frames/sheet.jpg`. Check: every shot has a hero, nothing overlaps, text clear of the subtitle lane, the accent marks the one thing to look at, shots do not all look alike (mix types and 2–3 motions). Fix and re-check.
10. **Cover** — `node "$SW" cover --at 2.6` (a frame where shot 1 is fully built, subtitle hidden; it becomes the first 0.1 s).
11. **Sound** — `video.json → music { mood: calm|warm|bright|playful|none, level 0.1 }`; `node "$SW" sfx --list` for optional `tick`/`pop`/`whoosh` on key words or a `wipe`. Quiet beats loud.
12. **Render** — `node "$SW" render` → `renders/<slug>-final.mp4`, `<slug>.th_TH.srt`, `-summary.md`. About 1.3 s of HyperFrames render per clip second (measured, macOS) plus about 15 s for check and mix. Intermediates are deleted.
13. **Verify** — `node "$SW" frames --video renders/<slug>-final.mp4 --every 3` and Read the sheet; `ffprobe` for size and duration. You cannot listen: tell the user which numbers, names and English words to check by ear.

## Rules that matter
- Real facts only; say "about" for approximate numbers; no real brands, people or private victims drawn; `video.json → publish.ai_disclosure` must be filled (`check` fails without it).
- 14.4 Thai characters per second, hook in the first line, shots 3–5 s (never under 2.5 s), one hero per scene, a natural different closing each clip, no stock "comment below".
- Text only inside y 250–1520 and left of x 960 below y 900; keep the picture inside rows 0–13 (y ≤ 1340) so it never touches the subtitle.
- Everything is a function of time: no `Math.random` / `Date.now` / timers; keep GSAP and fonts local.
- One accent colour per clip; do not colour everything. Keep the user's palette when they name one.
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
