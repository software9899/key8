---
name: genhaha-sticker-explainer
description: "ทำคลิปสอนวิธีทำทีละขั้นแนวตั้ง 9:16 แบบสติกเกอร์ลอกแล้วแปะทีละแผ่น บนโต๊ะ กระดานครัว กระดาษคราฟต์ หรือผ้า แต่ละขั้นคือสติกเกอร์หนึ่งแผ่นที่ถูกลอกแล้วแปะลงมา มีเลขขั้น แถบความคืบหน้า ตัวจับเวลา ป้ายเตือน โน้ตเคล็ดลับ ก่อน-หลัง และแผ่นสรุปตอนจบ ไอคอน 60 แบบวาดด้วยโค้ด เหมาะกับขั้นตอนที่ใช้ได้นานๆ เช่น ล้างมือ ต้มบะหมี่ ตั้งค่าอุปกรณ์ ซับคาราโอเกะ เสียงพากย์ไทยฟรี (edge-tts) ฟรี ทำบนคอมของคุณใน Claude Code ไม่ต้องมี API key. English: make a vertical 9:16 step-by-step how-to video where code-drawn peel-and-stick stickers are placed one step at a time (desk, kitchen, craft-paper or fabric sheet; number badges, progress bar, timer, warning tag, tip note, before/after, finished sticker sheet; 60 icons; free edge-tts voice). Free, runs locally, no API key. General how-to information, not professional advice."
---
<!-- genhaha:51a2907c7c1c -->
# Sticker explainer — stickers placed step by step (runs locally, free)

## วิธีใช้ (สำหรับผู้ใช้ — Claude ข้ามส่วนนี้ได้)

**ทำอะไรได้:** ทำคลิปสอนวิธีทำแนวตั้ง 20–60 วินาที ที่แต่ละขั้นตอนเป็นสติกเกอร์หนึ่งแผ่น ถูกลอกออกมาแล้วแปะลงบนโต๊ะ กระดานครัว กระดาษคราฟต์ หรือผ้า มีเลขขั้นตอนใหญ่ๆ แถบความคืบหน้า ตัวจับเวลานับขึ้น ป้ายเตือน โน้ตเคล็ดลับ ภาพก่อน-หลัง รายการติ๊กถูก และจบด้วยแผ่นสติกเกอร์สรุปทุกขั้น ไอคอน 60 แบบ (มือ น้ำ ครัว เครื่องมือ สำนักงาน สุขภาพ) วาดจากโค้ดทั้งหมด ไม่มีภาพ AI ไม่มีรูปถ่าย ไม่มีโลโก้ยี่ห้อ ฟรีสำหรับทุกคน ไม่ต้องมี key

**ต้องมีอะไร:** Claude Code บนคอม พร้อม Node.js 22+, ffmpeg, Python กับ edge-tts (หรือ uv) และ Chrome หรือ Edge (ตัวใดตัวหนึ่ง) ต่ออินเทอร์เน็ตได้ตอนสร้างเสียงพากย์กับครั้งแรกที่ใช้ HyperFrames (GSAP และฟอนต์ Kanit มากับสกิลแล้ว) ทดสอบบน macOS เท่านั้น ยังไม่ได้ลองบน Windows หรือ Linux ใช้บน claude.ai เว็บไม่ได้ เพราะต้องเรนเดอร์บนเครื่องของคุณ

**ติดตั้ง:** แตก zip ลงโฟลเดอร์สกิล เช่น `mkdir -p ~/.claude/skills && unzip -o ~/Downloads/genhaha-sticker-explainer.zip -d ~/.claude/skills/` แล้วเปิด Claude Code ใหม่ พิมพ์ `/skills` จะเห็นสกิลนี้ ครั้งแรกบอก Claude ว่า “เช็กเครื่องให้หน่อย” (รันคำสั่ง doctor)

**พิมพ์สั่งอย่างไร:** เช่น
- “ทำคลิป 30 วินาที สอนล้างมือให้ถูกวิธี สไตล์สติกเกอร์ทีละขั้น”
- “ทำคลิปสติกเกอร์ สอนต้มบะหมี่กึ่งสำเร็จรูปอย่างปลอดภัย ใช้พื้นกระดานครัว”
- “ทำคลิปสอนเปลี่ยนรหัส Wi-Fi ที่เราเตอร์ 5 ขั้นตอน พื้นกระดาษคราฟต์”
- “แก้คลิปเมื่อกี้ ให้ขั้นที่สามเป็นตัวจับเวลา 30 วินาที แล้วเรนเดอร์ใหม่”

**ได้อะไรกลับมา:** MP4 1080×1920 พร้อมเสียงพากย์ เพลง และเสียงประกอบ ไฟล์ซับ SRT และสรุปงาน (มีบรรทัดแจ้งว่าใช้เสียง AI ให้แปะในโพสต์) อยู่ใน `./videos/<วันที่>_<ชื่อ>/renders/` เฟรมแรกของคลิปคือภาพปก

**เสียงให้ดีขึ้น (ไม่บังคับ):** ใช้เสียงฟรี edge-tts ได้เลย ถ้าอยากได้เสียงธรรมชาติขึ้น ใส่ key ของ Gemini, ElevenLabs, OpenAI หรือ Cloudflare ได้ ดู `references/ai-providers.md` (key อยู่ในเครื่องคุณเท่านั้น ห้ามพิมพ์ในแชต) ถ้าไม่มี key หรือเรียกไม่สำเร็จ จะใช้แบบฟรีให้อัตโนมัติ

**ข้อควรรู้:** คลิปสาธิตเรื่องล้างมือเป็นข้อมูลทั่วไปตามขั้นตอนที่หน่วยงานสาธารณสุขเผยแพร่ ไม่ใช่คำแนะนำทางการแพทย์ ถ้าทำคลิปเรื่องสุขภาพหรือความปลอดภัย ให้ตรวจข้อเท็จจริงกับแหล่งทางการก่อนเผยแพร่

**ถ้าติดปัญหา:** รัน doctor ซ้ำ หรือดู `references/troubleshooting.md`

You write the script (`captions.js`) and the picture data (`scene.js`: sheet, shots, layouts; plain data, no engine code); `scripts/sticker-explainer.mjs` does validation, voice, timing, sound, snapshots, cover, SRT and render. Everything is free and stays on the user's machine. This skill is free for everyone (no account, no key, no payment). Cost per clip: $0. No AI images, no downloaded models, no CDN at render time (the kit, GSAP and the Kanit font are bundled; Kanit is SIL OFL, see `template/THIRD-PARTY.md`). Style grammar after the LemoLab style prompts (MIT) bundled in sarpstar/cinecode.

```bash
XS="<this skill's folder>/scripts/sticker-explainer.mjs"    # e.g. ~/.claude/skills/genhaha-sticker-explainer/scripts/sticker-explainer.mjs (quote it)
node "$XS" doctor                                           # Node 22+, ffmpeg, bundled kit, Chrome, HyperFrames, edge-tts
```
If `doctor` shows something missing, tell the user the exact install line it printed and wait. Every command takes `--project <dir>` (default: current directory).

## Look
- Canvas 1080×1920 (9:16 only), one 2D canvas painted as a pure function of time (no GPU, no filter, no blend-mode), GSAP clock. The **sticker sheet** is chosen by one field: `sheet: "desk" | "kitchen" | "craft" | "fabric"` (grid desk mat, cream tiles, kraft paper with a stitched border, blue cloth with a gold seam). Each sheet has its own accent colours and subtitle colours.
- Every step is one **shot** with one **layout** (data only): `cover`, `hero`, `versus` (before / after), `checklist` (2–4 rows, ticked on the spoken word), `timer` (ring or bar counting up), `warning` (hazard stripe, tone warn / stop / ok), `tip` (sticky note with tape), `number` (burst badge), and `recap` (the finished sticker sheet). Stickers have a white die-cut border and soft shadow; a big number badge and a progress bar (`bar`, `dots`, `count`, `none`) show the step.
- **Motion presets** (per shot, `motion:`): `peel` (corner peels, floats, pressed down; `hand: true` adds a finger that presses it), `slap`, `wobble`, `curl`, `pop`, `slide`. The next shot's stickers arrive while the previous ones leave with `exit:` (`curl`, `drop`, `slide`, `shrink`). Each step stays on screen at least 2.5 s (3–5 s target).
- 60 code-drawn icons in 5 groups (hands, water, kitchen, office, general), sticker shapes `card circle tag ticket`, 7 tints. No emoji, no photos, no AI pictures, no real brands or logos.
- Subtitles: bold Thai at the bottom (y about 1415), keyword highlighted. Phone safe area: text only inside y 250–1520, nothing right of x 960 below y 900, nothing in the subtitle lane (text stays above y 1340).
- Never: emoji, glass cards, name or slug chips, camera shake, letter-spaced Thai, photos or AI pictures, real people or brands, an empty sheet (every shot has a hero sticker).

## Step 0 — ask the user first (once)
Ask **once**, in one short friendly message in the user's language; skip what is already answered; "ตามสะดวก" = defaults.
1. **The procedure** — an everyday how-to with 3–6 clear steps and real facts; 2. **Length** (default 30 s) and language (Thai default); 3. **Look**: sheet (`desk` default, `kitchen` for food, `craft` for DIY, `fabric` for sewing / bold). Narrated Thai by default (edge-tts voice, free).

## Steps
1. **Brief** — topic, language (`th` default), length, sheet. A cover + 3–6 steps + a recap, 3–5 s each. Facts only when sure; list every number with where it comes from (`video.json → story.fact_notes`, `publish.sources`). Health or safety topics: use what an official public page states and say it is general information.
2. **Craft** — read `references/sticker-explainer-craft.md` (script rules, every layout, motion, icon and field, time specs, a worked demo). A new clip = rewrite `captions.js` and `scene.js`; never `st-*.js`.
3. **Scaffold** — `node "$XS" new <slug> --title "…" [--blank] [--lang en] [--silent]` → `./videos/<date>_<slug>/` with the working 30 s demo to edit (`--blank` = 5 shots; `--silent` = no voice).
4. **Script** — `captions.js`: one chunk per spoken line (40–65 Thai characters so the step stays 3–5 s, a unique `key`, numbers as Thai words, `[highlight word]`, `sfx`, `pause`). Thai ≈ 14.4 characters per second. Hook in the first line.
5. **Scene** — `scene.js`: set `sheet` / `progress` / `lang`; per shot a `layout` and its fields (`icon`, `title`, `sub`, `items`, `seconds` …); `at` / `items[].at` from `"@key:word"` so a sticker lands on the spoken word; digits on screen in `lines.<key>.cap`. `node "$XS" catalog` lists every name.
6. **Sync + lint** — `node "$XS" sync` (lints, then writes the `<section data-shot>` list from `captions.js`; run it again after adding or removing shots). Every error names the path, a "did you mean" and the fix; text that would leave the safe area or overlap other text is an error.
7. **Voice** — `node "$XS" voice` (free edge-tts, cached per line; if throttled wait a minute and retry once, never loop) → `assets/voice/voiceover.wav`, `timing.js`, every `<section>` retimed. If edge-tts keeps failing: a Pro key (`references/ai-providers.md`) or a silent clip (`sync --silent`), and tell the user.
8. **Check** — `node "$XS" check`: scene errors, script warnings, `publish.ai_disclosure`, page opens, HyperFrames check, safe area. Fix every error.
9. **Look at the shots** — `node "$XS" snapshot` (one frame near the END of every shot, stickers placed) and `--at 3.6,3.8,4.2,…` for mid-motion frames, then Read `renders/frames/sheet.jpg`. Check: every shot has a hero sticker, nothing overlaps, text clear of the subtitle lane, the recap lists every step. Fix and re-check.
10. **Cover** — `node "$XS" cover --at 2.4` (a frame where the cover sticker is fully placed, subtitle hidden; it becomes the first 0.1 s). Keep it before the first step starts.
11. **Sound** — `video.json → music { mood: calm|warm|bright|playful|none, level 0.1 }` (default `playful`); a soft `pop` plays on every new step (`sfx.scene_cut`); `node "$XS" sfx --list` for more cues. Quiet beats loud.
12. **Render** — `node "$XS" render` → `renders/<slug>-final.mp4`, `<slug>.th_TH.srt`, `-summary.md`. About 1 s of render per clip second plus about 15 s for check and mix. Intermediates are deleted.
13. **Verify** — `node "$XS" frames --video renders/<slug>-final.mp4 --every 3` and Read the sheet; `ffprobe` for size and duration. You cannot listen: tell the user which numbers, names and English words to check by ear.

## Rules that matter
- Real facts only; say "about" for approximate numbers; no real brands, people or private victims drawn; `video.json → publish.ai_disclosure` must be filled (`check` fails without it). How-to content is general information, never medical, legal or safety advice beyond what an official public source states.
- 14.4 Thai characters per second, hook in the first line, each step 3–5 s (never under 2.5 s), one hero sticker per step, a natural different closing each clip, no stock "comment below".
- Text only inside y 250–1520 and left of x 960 below y 900; keep text above y 1340 so it never sits under the subtitle.
- A timer is illustrative: it counts up faster than real time, so say so (`sub: "ตัวจับเวลานี้เร่งความเร็ว"`) unless the step really lasts that long.
- Everything is a function of time: no `Math.random` / `Date.now` / timers; keep GSAP and fonts local.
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
