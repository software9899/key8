---
name: genhaha-woodcut
description: "ทำคลิปเล่าเรื่องแนวตั้ง 9:16 สไตล์ภาพพิมพ์แกะไม้ขาว-ดำ แผ่นเดียวต่อฉาก ดำคือเนื้อไม้ ขาวคือรอยมีดแกะ มีสีเน้นหนึ่งแผ่น เหมาะกับเรื่องผี เรื่องเล่าพื้นบ้าน นิทาน ตำนาน ประวัติศาสตร์ เลือกพาเลตต์ได้ 4 ชุด (ขาวดำ แดงชาด น้ำเงินปรัสเซียน กลางคืน) ชิ้นส่วนวาดจากโค้ด 48 แบบ (ป่า ทะเล หมู่บ้าน วัด เรือ โคม พระจันทร์ ผี หน้ากาก ฝูงชน สะพาน) ฉาก 9 แบบ กล้อง 8 แบบ ซับอยู่บนขอบกระดาษ เสียงพากย์ไทยฟรี (edge-tts) ฟรี ทำบนคอมใน Claude Code ไม่ต้องมี API key. English: make a vertical 9:16 woodcut / linocut block-print story clip for ghost stories, folk tales, legends and history: black block with knife-cut light and one accent plate, 4 palettes, 48 code-drawn pieces, 9 scene types, 8 camera moves, subtitles on the paper margin, free edge-tts voice. Free, runs locally, no API key."
---
<!-- genhaha:60dfda321e59 -->
# Woodcut — carved black-and-white print stories (runs locally, free)

## วิธีใช้ (สำหรับผู้ใช้ — Claude ข้ามส่วนนี้ได้)

**ทำอะไรได้:** ทำคลิปเล่าเรื่องแนวตั้ง 20–60 วินาที ที่ทุกฉากเป็นภาพพิมพ์แกะไม้หนึ่งแผ่น พื้นดำคือเนื้อไม้ที่ไม่ถูกแกะ เส้นสีขาวคือรอยมีด มีสีเน้นหนึ่งแผ่นพิมพ์ทับตรงสิ่งสำคัญ (เปลวเทียน หน้าต่างที่มีไฟ ดวงตาผี) เหมาะกับเรื่องผี เรื่องเล่าพื้นบ้าน นิทาน ตำนาน และเรื่องประวัติศาสตร์ ไม่เหมาะกับกราฟตัวเลขหรือโฆษณาสินค้า ภาพทั้งหมดวาดจากโค้ด ไม่มีภาพ AI ไม่มีค่าใช้จ่าย เปลี่ยนพาเลตต์ได้ 4 ชุดด้วยช่องเดียว (ขาวดำ แดงชาด น้ำเงินปรัสเซียน กลางคืน) มีชิ้นส่วน 48 แบบ ฉาก 9 แบบ (ภาพกว้าง ภาพใกล้ แสงพุ่ง แผ่นตัวอักษร เส้นเวลา แผนที่ คำคม เทียบสองฝั่ง) และกล้อง 8 แบบ

**ต้องมีอะไร:** Claude Code บนคอม (Mac, Windows หรือ Linux) พร้อม Node.js 22+, ffmpeg, Python กับ edge-tts (หรือ uv) และ Chrome หรือ Edge (ตัวใดตัวหนึ่ง) และต่ออินเทอร์เน็ตได้ตอนสร้างเสียงพากย์กับครั้งแรกที่ใช้ HyperFrames (GSAP กับฟอนต์ Kanit มากับสกิลแล้ว) ถ้าเครื่องไม่มี Chrome ให้รัน `woodcut chrome` ใช้บน claude.ai เว็บไม่ได้ เพราะต้องเรนเดอร์บนเครื่องของคุณ

**ติดตั้ง:** แตก zip ลงโฟลเดอร์สกิล เช่น `mkdir -p ~/.claude/skills && unzip -o ~/Downloads/genhaha-woodcut.zip -d ~/.claude/skills/` แล้วเปิด Claude Code ใหม่ พิมพ์ `/skills` จะเห็นสกิลนี้ ครั้งแรกบอก Claude ว่า “เช็กเครื่องให้หน่อย” (รันคำสั่ง doctor)

**พิมพ์สั่งอย่างไร:** เช่น
- “ทำคลิป 30 วินาที สไตล์ภาพพิมพ์แกะไม้ เล่าเรื่องผีสะพานไม้เก่าริมคลอง ใช้พาเลตต์กลางคืน”
- “ทำคลิปแกะไม้สีน้ำเงินปรัสเซียน เล่าประวัติศาสตร์ของเมืองท่าเก่า มีเส้นเวลาสามช่วง”
- “ทำคลิปแกะไม้สีแดงชาด เรื่องตำนานพญานาคประจำหมู่บ้าน”
- “แก้คลิปเมื่อกี้ ให้ฉากที่สี่เป็นแผนที่ แล้วเรนเดอร์ใหม่”

**ได้อะไรกลับมา:** MP4 1080×1920 พร้อมเสียงพากย์ เพลง และเสียงประกอบ ไฟล์ซับ SRT และสรุปงาน (มีบรรทัดแจ้งว่าใช้เสียง AI ให้แปะในโพสต์) อยู่ใน `./videos/<วันที่>_<ชื่อ>/renders/` เฟรมแรกของคลิปคือภาพปก

**เสียงให้ดีขึ้น (ไม่บังคับ):** ใช้เสียงฟรี edge-tts ได้เลย ถ้าอยากได้เสียงธรรมชาติขึ้น ใส่ key ของ Gemini, ElevenLabs, OpenAI หรือ Cloudflare ได้ ดู `references/ai-providers.md` (key อยู่ในเครื่องคุณเท่านั้น ห้ามพิมพ์ในแชต) ถ้าไม่มี key หรือเรียกไม่สำเร็จ จะใช้แบบฟรีให้อัตโนมัติ

**ถ้าติดปัญหา:** รัน doctor ซ้ำ หรือดู `references/troubleshooting.md`

You write the script (`captions.js`) and the picture data (`scene.js`: palette, shots, scene types, pieces; plain data, no engine code); `scripts/woodcut.mjs` does validation, voice, timing, sound, snapshots, cover, SRT and render. Everything is free and stays on the user's machine. This skill is free for everyone (no account, no key, no payment). Cost per clip: $0. No AI images, no downloaded models, no CDN at render time (the kit, GSAP and Kanit are bundled; the font is SIL OFL, see `template/THIRD-PARTY.md`).

```bash
WC="<this skill's folder>/scripts/woodcut.mjs"    # e.g. ~/.claude/skills/genhaha-woodcut/scripts/woodcut.mjs (quote it)
node "$WC" doctor                                 # Node 22+, ffmpeg, bundled kit, Chrome, HyperFrames, edge-tts
```
If `doctor` shows something missing, tell the user the exact install line it printed and wait. Every command takes `--project <dir>` (default: current directory).

## Look
- Canvas 1080×1920 (9:16 only). One SVG woodblock print per shot (GSAP clock, no GPU, no filter, no blend mode): a block with a ragged ink edge on cream paper (grain streaks, paper fibres); the picture is knife cuts in the paper colour; **one accent plate** (copper, saffron, ochre or lamp-gold by palette) printed on carved light with a small mis-registration. A new shot is a new impression (two frames of offset); `cam: "shake"` adds a damped jolt.
- Palettes: `ink` (black block, copper plate: ghost and night tales), `vermilion` (red block, saffron plate: legends, festivals, warnings), `prussian` (blue block, ochre plate: sea, history, farewell), `night` (near-black blue block, moonlight cuts, dark margin, lamp-gold plate). One palette per clip.
- 48 pieces: sky (stars, carved sky, moon, sun, rays, rings, cloud, birds, crow), land and water (pine, forest, tree, mountain, hills, sea, great wave), built (hut, village, temple, chedi, spirit house, bridge, city, train, window, door), craft (boat, ship), light (lantern, candle, fire), people and spirits (person, crowd, ghost, long-hair spirit, theatre mask), things and marks (scroll, stele, frame, rule, line, dot, X mark, compass, land, route, quote mark). 9 scene types: `landscape portrait burst plate timeline map quote split free`. 8 cameras: `still drift push pull pan pan-back rise shake`.
- Subtitles: Kanit on the paper margin below the block (y about 1372), key word in the accent colour, English line optional. Phone safe area: carved text only inside y 250–1300 (the block), nothing right of x 960 below y 900; subtitles y 1330–1500.
- Never: emoji, glass cards, letter-spaced Thai, photos or AI pictures, real people (no names, faces or accusations), gore or sexual content, name or slug chips. Ghost tales stay about hollow eyes, lanterns, long hair, masks and doors, not wounds. A fiction tale sounds like fiction ("เล่ากันว่า…").

## Step 0 — ask the user first (once)
Ask **once**, in one short friendly message in the user's language; skip what is already answered; "ตามสะดวก" = defaults.
1. **The story** — a ghost tale, folk tale, legend or a piece of history; real events only if the user can vouch for them, otherwise it is fiction and the voice says so; 2. **Length** (default 30 s) and language (Thai default); 3. **Mood / palette** (ink by default for ghosts; vermilion for legends; prussian for history and the sea; night for the scariest). Narrated Thai by default (edge-tts voice, free).

## Steps
1. **Brief** — story, language (`th` default), length, palette. 5–10 shots of 3–5 s. List every date or number with where it comes from (`video.json → story.fact_notes`, `publish.sources`); never invent facts or quotes; real private people never.
2. **Craft** — read `references/woodcut-craft.md` (script rules, scene types, every piece, cameras, time specs, layout, a worked demo). A new clip = rewrite `captions.js` and `scene.js`; never `wc-*.js`.
3. **Scaffold** — `node "$WC" new <slug> --title "…" [--blank] [--lang en] [--silent]` → `./videos/<date>_<slug>/` with the working 29 s demo to edit (`--blank` = 2 shots; `--silent` = no voice).
4. **Script** — `captions.js`: one chunk per spoken line (35–60 Thai characters, a unique `key`, numbers as Thai words, `[accent word]`, `sfx`, `pause`). Thai ≈ 14.4 characters per second. Hook in the first line.
5. **Scene** — `scene.js`: `palette`; per shot a `type` (+ its parameters), a `cam`, 2–6 `pieces`; `at` from `"@key:word"`. Different types and cameras shot to shot (never three plates of one type in a row). `node "$WC" catalog` lists every name.
6. **Sync + lint** — `node "$WC" sync` (lints, then writes the `<section data-shot>` list from `captions.js`; run it again after adding or removing shots). Every error names the path, the valid names and a "did you mean".
7. **Voice** — `node "$WC" voice` (free edge-tts, cached per line; if throttled wait a minute and retry once, never loop) → `assets/voice/voiceover.wav`, `timing.js`, every `<section>` retimed. If edge-tts keeps failing: a Pro key (`references/ai-providers.md`) or a silent clip (`sync --silent`), and tell the user.
8. **Check** — `node "$WC" check`: scene errors, script warnings, `publish.ai_disclosure`, page opens, HyperFrames check, safe area. Fix every error.
9. **Look at the shots** — `node "$WC" snapshot` (one frame near the END of every shot, carving complete) and `--at 1.5,6,…` for early frames, then Read `renders/frames/sheet.jpg`. Check: every shot has a hero, one accent thing per plate, text clear of the margin subtitle, nothing half-empty at the end of its shot, `at` words really start the piece. Fix and re-check.
10. **Cover** — `node "$WC" cover --at 3.4` (a frame where the first plate is carved; it becomes the first 0.1 s).
11. **Sound** — `video.json → music { mood: dark|calm|warm|bright|playful|none, level 0.1 }` (dark suits ghost tales); `node "$WC" sfx --list` for optional sounds on key words. Quiet beats loud.
12. **Render** — `node "$WC" render` → `renders/<slug>-final.mp4`, `<slug>.th_TH.srt`, `-summary.md`. About 1 s of render per clip second plus about 20 s for check and mix. Intermediates are deleted.
13. **Verify** — `node "$WC" frames --video renders/<slug>-final.mp4 --every 3` and Read the sheet; `ffprobe` for size and duration. You cannot listen: tell the user which numbers, names and English words to check by ear.

## Rules that matter
- Real facts only (or say it is a tale); no real brands, people or private victims; nothing gory or sexual; `video.json → publish.ai_disclosure` must be filled (`check` fails without it).
- 14.4 Thai characters per second, hook in the first line, shots 3–5 s (never under 2.5 s), one hero per shot, a natural different closing each clip, no stock "comment below".
- Carved text only inside y 250–1300 and left of x 960 below y 900; the subtitle owns the paper margin.
- Everything is a function of time: no `Math.random` / `Date.now` / timers; keep GSAP and fonts local; `scene.js` is data only (no functions).
- Ship only `renders/<slug>-final.mp4` + `.th_TH.srt` + `-summary.md`. Do not publish or upload anything unless the user asks. Keys are optional and only for voices; never print or store them; if a call fails use the free voice.
- Style grammar after the LemoLab style prompts (MIT) bundled in sarpstar/cinecode; the kit and every drawing are original code.

<!-- key8-quality:start -->
## Quality bar (key8)

Before you write the script, read [../key8-director/SKILL.md](../key8-director/SKILL.md) and follow it. It covers:
- **Research:** sourced facts with their URLs, plus photos with the author and licence.
- **Script:** a hook in line 1, a turn at about 60 %, a natural ending, and `say` for numbers, years and names.
- **Look and fix:** a loop on frames from the real render, covering overlaps, clipped text, the safe area, wrong timing and numbers that disagree with the voice.
- **Delivery:** `out/video.mp4`, `video.jpg`, `video-script.txt` and `result.json` with its sources and checks.

When nobody can answer (a worker job), take this skill's defaults instead of asking.
<!-- key8-quality:end -->
