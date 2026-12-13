---
name: genhaha-variety-captions
description: "ทำคลิปแนวตั้ง 9:16 สไตล์รายการวาไรตี้ แคปชันตัวหนาไทยระเบิดขึ้นตรงคำที่พูดพอดี 9 แบบ (ระเบิด สั่น ตราประทับ ไฮไลต์ ซ้อนบรรทัด เด้ง เอียง ตัวเลขนับขึ้น หมายเหตุ) พร้อมสติกเกอร์การ์ตูนวาดด้วยโค้ด 38 แบบ ชุดสี 4 ชุด กล้อง 7 แบบ ซับคาราโอเกะ เสียงพากย์ไทยฟรี (edge-tts) เพลงและเสียงประกอบจากโค้ด เหมาะกับ รู้ไหมว่า ข้อเท็จจริง 3 ข้อ ลิสต์ เปิดโปงความเชื่อผิด ทิปสั้น ไม่มีภาพ AI ไม่มีอีโมจิ ฟรี ทำงานบนคอมของคุณใน Claude Code ไม่ต้องมี API key. English: make a vertical 9:16 variety-show clip where loud Thai captions burst in on the spoken word (9 caption kinds, 38 code-drawn cartoon stickers, 4 colour sets, 7 camera moves), karaoke subtitles, free edge-tts voice, synthesized music and SFX. Free, runs locally, no API key."
---
<!-- genhaha:22c63ae22be0 -->
# Variety captions — loud captions that land on the spoken word (runs locally, free)

## วิธีใช้ (สำหรับผู้ใช้ — Claude ข้ามส่วนนี้ได้)

**ทำอะไรได้:** ทำคลิปแนวตั้ง 20–60 วินาทีสไตล์รายการวาไรตี้ แคปชันตัวหนาระเบิดขึ้นตรงคำที่พูดพอดี ตัวอักษรเด้งทีละตัว ตราประทับทุบลงมา ไฮไลต์ปาดผ่าน ตัวเลขนับขึ้น กล้องซูมกระแทกทุกจังหวะ มีสติกเกอร์การ์ตูน 38 แบบ (หัวใจ หยดน้ำ สมอง ปลาหมึก จรวด ...) ใส่หน้าตาให้ได้ ชุดสี 4 ชุด เหมาะกับ "รู้ไหมว่า…" ข้อเท็จจริง 3 ข้อ ลิสต์ เปิดโปงความเชื่อผิด ทิปสั้น ฟรีสำหรับทุกคน ไม่ต้องมี key ภาพทั้งหมดวาดจากโค้ด ไม่มีภาพ AI ไม่มีอีโมจิ ไม่มีค่าใช้จ่าย

**ต้องมีอะไร:** Claude Code บนคอม พร้อม Node.js 22+, ffmpeg, Python กับ edge-tts (หรือ uv) และ Chrome หรือ Edge (ตัวใดตัวหนึ่ง) และต่ออินเทอร์เน็ตได้ตอนสร้างเสียงพากย์กับครั้งแรกที่ใช้ HyperFrames (GSAP กับฟอนต์ Kanit และ Mali มากับสกิลแล้ว) ถ้าเครื่องไม่มี Chrome ให้รัน `variety-captions chrome` ทดสอบแล้วบน macOS เท่านั้น ใช้บน claude.ai เว็บไม่ได้ เพราะต้องเรนเดอร์บนเครื่องของคุณ

**ติดตั้ง:** แตก zip ลงโฟลเดอร์สกิล เช่น `mkdir -p ~/.claude/skills && unzip -o ~/Downloads/genhaha-variety-captions.zip -d ~/.claude/skills/` แล้วเปิด Claude Code ใหม่ พิมพ์ `/skills` จะเห็นสกิลนี้ ครั้งแรกบอก Claude ว่า “เช็กเครื่องให้หน่อย” (รันคำสั่ง doctor)

**พิมพ์สั่งอย่างไร:** เช่น
- “ทำคลิป 30 วินาที สไตล์แคปชันวาไรตี้ เรื่อง 3 ความลับของปลาหมึก”
- “ทำคลิปวาไรตี้ เรื่องความเชื่อผิดๆ เรื่องน้ำตาล ใช้ชุดสี candy”
- “ทำคลิปแคปชันระเบิด ลิสต์ 3 ข้อ ชุดสี night กล้องเร็วๆ”
- “แก้คลิปเมื่อกี้ ให้ฉากที่สามเป็นตราประทับ แล้วเรนเดอร์ใหม่”

**ได้อะไรกลับมา:** MP4 1080×1920 พร้อมเสียงพากย์ เพลง และเสียงประกอบ ไฟล์ซับ SRT และสรุปงาน (มีบรรทัดแจ้งว่าใช้เสียง AI ให้แปะในโพสต์) อยู่ใน `./videos/<วันที่>_<ชื่อ>/renders/` เฟรมแรกของคลิปคือภาพปก

**เสียงให้ดีขึ้น (ไม่บังคับ):** ใช้เสียงฟรี edge-tts ได้เลย ถ้าอยากได้เสียงธรรมชาติขึ้น ใส่ key ของ Gemini, ElevenLabs, OpenAI หรือ Cloudflare ได้ ดู `references/ai-providers.md` (key อยู่ในเครื่องคุณเท่านั้น ห้ามพิมพ์ในแชต) ถ้าไม่มี key หรือเรียกไม่สำเร็จ จะใช้แบบฟรีให้อัตโนมัติ

**ถ้าติดปัญหา:** รัน doctor ซ้ำ หรือดู `references/troubleshooting.md`

You write the script (`captions.js`) and the picture data (`scene.js`: palette, camera, shots, items; plain data, no engine code); `scripts/variety-captions.mjs` does validation, voice, word timing, sound, snapshots, cover, SRT and render. Everything is free and stays on the user's machine. This skill is free for everyone (no account, no key, no payment). Cost per clip: $0. No AI images, no downloaded models, no CDN at render time (the kit, GSAP, Kanit ExtraBold and Mali Bold are bundled; both fonts are SIL OFL, see `template/THIRD-PARTY.md`).

Style grammar after the LemoLab style prompts (MIT) bundled in sarpstar/cinecode.

```bash
VC="<this skill's folder>/scripts/variety-captions.mjs"    # e.g. ~/.claude/skills/genhaha-variety-captions/scripts/variety-captions.mjs (quote it)
node "$VC" doctor                                          # Node 22+, ffmpeg, bundled kit, Chrome, HyperFrames, edge-tts
```
If `doctor` shows something missing, tell the user the exact install line it printed and wait. Every command takes `--project <dir>` (default: current directory).

## Look
- Canvas 1080×1920 (9:16 only), one 2D canvas painted as a pure function of time (no GPU, no filter, no blend-mode), GSAP clock, 30 fps. A flat colour background (rays, dots, stripes, waves, checker) in one of 4 colour sets; cartoon stickers in world space; captions in screen space on top, never shaken by the camera; a white flash and a camera punch-in on every hit.
- **9 caption kinds** (`burst shake stamp swipe stack bounce tilt counter aside`) in Kanit ExtraBold (Mali Bold for the aside), stacked outline + white edge + gradient fill. Thai letters pop as whole syllables. Every caption starts on its `at` time spec: `"@key:word"` = the moment that word is spoken (word timings come from the voice step).
- **38 stickers** (`art`), each can wear a face, enter with an `anim`, move with an `idle`; 4 effects (`confetti sparkles speed shock`); 7 cameras (`punch drift push pull whip rock still`).
- Subtitles: bold Thai at y about 1410, karaoke-style, keyword in gold. Phone safe area: caption text only inside y 250–1340 (the subtitle owns y 1360–1500), nothing right of x 960 below y 900.
- Never: emoji, glass cards, name/slug chips, photos or AI pictures, real people or brands, an empty shot.

## Step 0 — ask the user first (once)
Ask **once**, in one short friendly message in the user's language; skip what is already answered; "ตามสะดวก" = defaults.
1. **The topic** — facts, a list of three, a myth, a tip: something with a real number or a surprising true detail; 2. **Length** (default 30 s) and language (Thai default); 3. **Look**: colour set (`pop` default, `candy`, `night`, `sunny`) and energy (calm = `drift`/`push`, wild = `punch`/`whip`). Narrated Thai by default (edge-tts voice, free).

## Steps
1. **Brief** — topic, language (`th` default), length, palette. 5–10 shots of 3–5 s. Facts only when sure; list every number with where it comes from (`video.json → story.fact_notes`, `publish.sources`). Never invent statistics.
2. **Craft** — read `references/variety-captions-craft.md` (script rules, the caption kinds, stickers, cameras, time specs, layout, a worked demo). A new clip = rewrite `captions.js` and `scene.js`; never `vc-*.js`.
3. **Scaffold** — `node "$VC" new <slug> --title "…" [--blank] [--lang en] [--silent]` → `./videos/<date>_<slug>/` with the working 31 s demo to edit (`--blank` = 2 shots; `--silent` = no voice).
4. **Script** — `captions.js`: one chunk per spoken line (35–60 Thai characters, a unique `key`, numbers as Thai words, `[gold word]`, `sfx` on 3–6 key words). Thai ≈ 14.4 characters per second. Hook in the first line; a different natural closing.
5. **Scene** — `scene.js`: set `palette` / `bg` / `cam`; per shot a hero sticker at the start + a small `aside`/`tilt` label at `at: 0.15` + the big caption on its hit word (`at: "@key:word"`); vary `kind` and `cam` shot to shot; `lines.<key>.cap` phrases for the subtitle. `node "$VC" catalog` lists every name.
6. **Sync + lint** — `node "$VC" sync` (lints, then writes the `<section data-shot>` list from `captions.js`; run it again after adding or removing shots). Every error names the path and the fix ("did you mean …", the y that fits).
7. **Voice** — `node "$VC" voice` (free edge-tts, cached per line; if throttled wait a minute and retry once, never loop) → `assets/voice/voiceover.wav`, `timing.js` (with a time for every character, so `@key:word` is exact), every `<section>` retimed. If edge-tts keeps failing: a Pro key (`references/ai-providers.md`) or a silent clip (`sync --silent`), and tell the user.
8. **Check** — `node "$VC" check`: scene errors, script warnings, `publish.ai_disclosure`, page opens, HyperFrames check, safe area. Fix every error.
9. **Look at the shots** — `node "$VC" snapshot` (one frame near the END of every shot, every caption landed) and `--at 1.5,6,…` for mid-animation frames (a little after a hit word), then Read `renders/frames/sheet.jpg`. Check: no shot starts empty, nothing overlaps, captions clear of the subtitle (y 1360–1500), the hero sticker not covered, `at` words really start the caption. Fix and re-check.
10. **Cover** — `node "$VC" cover --at 1.8` (a frame where the hook caption has landed, subtitle hidden; it becomes the first 0.1 s).
11. **Sound** — `video.json → music { mood: playful|bright|warm|calm|dark|none, level 0.1 }`; `node "$VC" sfx --list` for `pop`/`ding`/`boom`/`whoosh` on 3–6 key words. Quiet beats loud.
12. **Render** — `node "$VC" render` → `renders/<slug>-final.mp4`, `<slug>.th_TH.srt`, `-summary.md`. About 2 s of render per clip second plus about 15 s for check and mix. Intermediates are deleted.
13. **Verify** — `node "$VC" frames --video renders/<slug>-final.mp4 --every 3` and Read the sheet; `ffprobe` for size and duration. You cannot listen: tell the user which numbers, names and English words to check by ear.

## Rules that matter
- Real facts only, say "about" for approximate numbers; no real brands, people or private victims drawn; `video.json → publish.ai_disclosure` must be filled (`check` fails without it).
- 14.4 Thai characters per second, hook in the first line, shots 3–5 s (never under 2.5 s), one hero per shot, a natural different closing each clip, no stock "comment below".
- Caption text only inside y 250–1340 and left of x 960 below y 900; two captions never overlap; `at` words copied exactly from the line.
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
