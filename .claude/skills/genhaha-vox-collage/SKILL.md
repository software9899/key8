---
name: genhaha-vox-collage
description: ทำคลิปอธิบายแนวตั้ง 9:16 สไตล์ Vox คอลลาจกระดาษฉีก ขอบหยัก เทป ฮาล์ฟโทน ป้ายคำตัดแปะ ธีม 7 แบบ และรูปถ่ายจริงตัดขอบกระดาษแปะเป็นพระเอก ต้องมีโมเดลสร้างรูป (image model) เพื่อทำรูปตัดพื้นหลังโปร่งใส แนะนำ OpenAI GPT Image ด้วย key ของคุณเอง หรือใช้รูปของคุณ/รูปฟรีลิขสิทธิ์ชัด ถ้าไม่มีรูปจะใช้ไอคอนกับกระดาษที่โค้ดวาด (ใช้ได้แต่แบนกว่า) ซับคาราโอเกะ เสียงพากย์ไทยฟรี (edge-tts) เพลงและเสียงประกอบสร้างจากโค้ด ทำงานบนคอมคุณใน Claude Code. English: make a vertical 9:16 Vox-style paper-collage explainer (torn-paper pieces, tape, halftone, cut-out headlines, 7 themes, real photo cut-outs as the hero). NEEDS an image model for the photo cut-outs; OpenAI GPT Image with your own key is recommended; without one it falls back to drawn paper graphics (works, flatter). Free edge-tts voice, synthesized SFX and music, local render.
---
<!-- genhaha:529e22854d2a -->
# Vox collage — paper-collage explainer with real photo cut-outs (runs locally; the photo look needs an image model)

## วิธีใช้ (สำหรับผู้ใช้ — Claude ข้ามส่วนนี้ได้)

> **ต้องมีโมเดลสร้างรูป (image model):** เสน่ห์ของสไตล์นี้คือ "รูปถ่ายจริงตัดขอบกระดาษแปะในโลกกระดาษ" สกิลไม่ได้แถมรูปมาให้ ต้องมีรูปฮีโร่พื้นหลังโปร่งใสของคุณเอง ทางที่**แนะนำ: OpenAI GPT Image** ด้วย `OPENAI_API_KEY` ของคุณเอง (ตั้งในเครื่อง ไม่ต้องส่งในแชต) โหมด low ประมาณ **$0.004 ต่อรูป** (ตัวเลขประมาณการ ราคาจริงขึ้นกับผู้ให้บริการและเปลี่ยนได้) คลิป 60 วินาทีใช้รูปใหม่ราว 8–14 รูป · ถ้ายังไม่มี key ก็ทำคลิปได้เลยด้วยไอคอนกับกระดาษที่โค้ดวาด (ฟรี $0 แต่ดูแบนกว่า) หรือใช้รูปถ่ายของคุณเอง/รูปฟรีที่ลิขสิทธิ์ชัดเจน
>
> *English: this style needs an image model for its real-photo cut-outs. OpenAI GPT Image with your own key is recommended (low quality ≈ $0.004 per picture, an estimate; billing is the provider's). With no image key the clip uses drawn paper graphics only: free, works, but flatter.*

**ทำอะไรได้:** ทำคลิปอธิบายแนวตั้ง 25–60 วินาที สไตล์ Vox: ชิ้นกระดาษฉีกขอบหยัก เงาเยื้อง เทปกาว จุดฮาล์ฟโทน แผ่นหนังสือพิมพ์ พาดหัวที่แต่ละคำอยู่บนแผ่นกระดาษของมันเอง ธีม 7 แบบ (american-retro, swiss-modern, punk-zine, soviet-constructivist, 70s-groovy, atomic-age, paper-craft-cream) ไอคอน 28 แบบ กล้องเลื่อนต่างกันทุกช็อต ฮุกใน 3 วินาที เหมาะกับเรื่องข้อเท็จจริง "ทำไม…", ไขความเชื่อผิด, อธิบายกลไก, ไทม์ไลน์

**รูปในคลิป (เลือกได้):**
- **OpenAI GPT Image (แนะนำ):** `vox-collage image --transparent` ทำรูปพื้นหลังโปร่งใสให้ แล้ว `vox-collage cut` อบขอบขาวแบบ die-cut + เงาให้
- **รูปของคุณเอง** ใส่ใน `assets/img/` (ต้องเป็นรูปที่คุณมีสิทธิ์ใช้) ใช้เป็นกรอบกระดาษขาวฉีก หรือส่งเข้าเครื่องมือลบพื้นหลังก่อนก็ได้
- **รูปฟรีลิขสิทธิ์ชัดเจน** เช่น Openverse, Wikimedia Commons (CC0 / Public Domain / CC BY), Pexels, Pixabay: โหลดมาเองแล้วใส่ใน `assets/img/` อ่านเงื่อนไขของแต่ละรูป ถ้าเป็น CC BY ต้องใส่เครดิตในคำอธิบายโพสต์ สกิลนี้ไม่ได้แถมรูปถ่ายใดๆ มาให้
- **ผู้ให้บริการรูปอื่น** (Gemini, Cloudflare): ใช้ได้ แต่ไม่ทำพื้นหลังโปร่งใส ต้องลบพื้นหลังเองก่อน
- **ไม่มีรูปเลย:** ใช้ไอคอนกับกระดาษที่โค้ดวาด ใช้ได้แต่แบนกว่า (เดโมที่แถมมาเป็นแบบนี้ เรนเดอร์ได้โดยไม่ต้องมี key)

**ต้องมีอะไร:** Claude Code บนคอม (Mac, Windows หรือ Linux) พร้อม Node.js 22+, ffmpeg, Python กับ edge-tts (หรือ uv) และ Chrome หรือ Edge (ตัวใดตัวหนึ่ง) และต่ออินเทอร์เน็ตได้ตอนสร้างเสียงพากย์กับครั้งแรกที่ใช้ HyperFrames (GSAP และฟอนต์ Kanit มากับสกิลแล้ว) ถ้าเครื่องไม่มี Chrome ให้รัน `vox-collage chrome` ใช้บน claude.ai เว็บไม่ได้ เพราะต้องเรนเดอร์บนเครื่องของคุณ

**ติดตั้ง:** แตก zip ลงโฟลเดอร์สกิล เช่น `mkdir -p ~/.claude/skills && unzip -o ~/Downloads/genhaha-vox-collage.zip -d ~/.claude/skills/` แล้วเปิด Claude Code ใหม่ พิมพ์ `/skills` จะเห็นสกิลนี้ ครั้งแรกบอก Claude ว่า "เช็กเครื่องให้หน่อย" (รันคำสั่ง doctor ซึ่งบอกด้วยว่ามี key รูปหรือยัง)

**พิมพ์สั่งอย่างไร:** เช่น
- "ทำคลิป 30 วินาที สไตล์ Vox คอลลาจ อธิบายว่าทำไมกาแฟทำให้ตาสว่าง ใช้ธีม american-retro"
- "ทำคลิปไขความเชื่อผิด 'ดื่มน้ำ 8 แก้วต่อวัน' ธีม swiss-modern ใช้รูปที่ฉันใส่ไว้ในโฟลเดอร์ assets/img"
- "ทำคลิปไม่มีเสียงพากย์ มีแต่พาดหัวกระดาษตัดแปะ เรื่องประวัติของไปรษณีย์"
- "แก้คลิปเมื่อกี้ เปลี่ยนเป็นธีม punk-zine แล้วเรนเดอร์ใหม่"

**ได้อะไรกลับมา:** MP4 1080×1920 พร้อมเสียงพากย์ เพลง และเสียงประกอบ ไฟล์ซับ SRT และสรุปงาน (มีบรรทัดแจ้งว่าใช้เสียง AI และรูป AI ให้แปะในโพสต์) อยู่ใน `./videos/<วันที่>_<ชื่อ>/renders/` เฟรมแรกของคลิปคือภาพปก

**ค่าใช้จ่าย:** แบบกระดาษวาดจากโค้ดและเสียง edge-tts: $0 · แบบรูปจริง: เพิ่มค่ารูปของผู้ให้บริการที่คุณเลือก (ดูกล่องด้านบน; สกิลจำกัด 12 รูปต่อโปรเจกต์ไม่ให้บิลบาน ปรับด้วย `--cap`; พรอมต์เดิมไม่ถูกจ่ายซ้ำ)

**เสียงให้ดีขึ้น (ไม่บังคับ):** ใช้เสียงฟรี edge-tts ได้เลย ถ้าอยากได้เสียงธรรมชาติขึ้น ใส่ key ของ Gemini, ElevenLabs, OpenAI หรือ Cloudflare ได้ ดู `references/ai-providers.md` (key อยู่ในเครื่องคุณเท่านั้น ห้ามพิมพ์ในแชต) ถ้าไม่มี key หรือเรียกไม่สำเร็จ จะใช้แบบฟรีให้อัตโนมัติ

**ที่มาของแนวคิด:** แนวคิดการเล่าเรื่อง (โครงบีต ฮุก 3 วินาที 2 ช็อตต่อบีต กล้องไม่ซ้ำ ธีมสำเร็จรูป) ได้แรงบันดาลใจจากสกิล "Vox explainer" ของ Advibly โค้ดและภาพทั้งหมดของสกิลนี้เขียนใหม่เอง ไม่ได้ใช้บริการหรือโมเดลของ Advibly

**ถ้าติดปัญหา:** รัน doctor ซ้ำ หรือดู `references/troubleshooting.md`

You write the script (`captions.js`) and the scene data (`scene.js`: theme, shots, items, events; no engine code); `scripts/vox-collage.mjs` does validation, pictures, voice, timing, sound, snapshots, cover, SRT and render. Everything runs on the user's machine. The skill is free; the optional image provider is billed by that provider to the user's own account. No downloaded models, no CDN at render time (the kit, GSAP and Kanit are bundled; Kanit is SIL OFL). Vertical 9:16 only.

```bash
VX="<this skill's folder>/scripts/vox-collage.mjs"    # e.g. ~/.claude/skills/genhaha-vox-collage/scripts/vox-collage.mjs (quote it)
node "$VX" doctor                                    # Node 22+, ffmpeg, bundled engine, Chrome, HyperFrames, edge-tts, and whether an IMAGE key is configured
```
If `doctor` shows something missing, tell the user the exact install line it printed and wait. Every command takes `--project <dir>` (default: current directory).

## The image model (read this before planning)
**The look of this style is real photo cut-outs sitting inside a paper world.** That needs an image model. Say so to the user in the first message and **recommend OpenAI GPT Image** (their own `OPENAI_API_KEY`; transparent background; `--quality low` ≈ $0.004 per picture, an estimate from the author's cost table, the provider's bill is what counts; ≈ 8–14 new pictures for a 60 s clip; `medium` for one big hero picture; people or hands on `medium`). `doctor` prints whether a key is configured. Never ask the user to paste a key into the chat: tell them to put it in their shell environment or a project `.env` (`node "$VX" keys --prepare` writes the empty line and git-ignores it).
- **No key / user declines:** do not stop. Use the drawn fallback (icons, paper shapes; the bundled demo is exactly that) or the user's own photos / free-licensed photos in `assets/img/`, and say plainly that without photo cut-outs the clip is flatter.
- **Other providers:** Gemini and Cloudflare cannot output a transparent background; the picture arrives on white and needs a background remover the user chooses before `cut`.
- **Costs are the user's:** state how many pictures you plan (≤ 12 by default; the tool refuses more unless `--cap` is raised), make them one by one, and **look at every picture** before using it. The same prompt/quality/transparency is never paid twice (it is reused). Do not loop retries; if a prompt is declined, reword once.

## Look
- Canvas 1080×1920 (9:16), plain SVG + GSAP (no GPU, no blur / blend-mode / mask / clip-path). Torn-edge paper pieces with offset shadows, tape, halftone dots, newspaper clippings, stamps, burst / star / arrow shapes, 28 code-drawn icons, a headline where each word sits on its own tilted paper chip.
- `photo` items: a transparent PNG cut-out (after `cut`: white die-cut border + flat shadow baked in) or a rectangular photo with a torn white border and tape. The photo's colours are never touched: the real photo stays real, everything around it is paper.
- 7 themes: `american-retro`, `swiss-modern`, `punk-zine`, `soviet-constructivist`, `70s-groovy`, `atomic-age`, `paper-craft-cream`. One theme per clip.
- Subtitles: heavy white Thai (Kanit) at y ≈ 1330, `[keyword]` turns the theme accent when spoken. Phone safe area: text only inside y 250-1520 and not right of x 960 below y 900 (`check` measures it); keep pictures and headlines above y 1330 when the clip has subtitles.
- Never: emoji, glass cards, name tags on people unless asked, real people's faces, brand logos, text baked into generated pictures.

## Step 0 — ask the user first (once)
Ask **once**, in one short friendly message in the user's language; skip what is already answered; "ตามสะดวก" = defaults.
1. **The claim** — one thing the clip argues or explains ("ทำไม…", "ความเชื่อผิดเรื่อง…", "มันทำงานยังไง"); real facts only.  2. **Length** (default 30 s) and **narrated or silent** (silent = headlines only).  3. **Pictures** — do they have an `OPENAI_API_KEY` (recommended), their own photos, or none (drawn paper only)? Mention the cost estimate once.  4. **Theme** (suggest 2–3 that fit the topic; default american-retro).

## Steps
1. **Beat map** — pick an arc (`myth_buster`: fact → belief → what is wrong → what holds; `how_it_works`; `pas`; `timeline`). Write the shot list: 6-9 shots of 3-5 s (never under 2.5 s), hook within 3 s with the headline, one idea per shot, no two adjacent shots with the same camera move, `static` only for the payoff. **Show the user the list and wait for a yes before spending on pictures.**
2. **Craft** — read `references/vox-collage-craft.md` (items, themes, anims, events, time strings, recipes). A new clip = rewrite `captions.js` and `scene.js`; never `engine/*`.
3. **Scaffold** — `node "$VX" new <slug> --title "…" [--blank] [--lang en]` → `./videos/<date>_<slug>/` with the working 24 s demo (drawn from code) to edit; `--blank` = 2 shots.
4. **Script** — `captions.js`: one chunk per spoken line (≤ ~26 Thai letters per subtitle row), numbers as Thai words, a unique `key`, `[keyword]` in square brackets, `sfx`, `pause`. Thai ≈ 14.4 characters per second. For a silent clip the chunk is the line the headline says (never spoken); set `start`/`end` by hand, set `video.json → mode: "silent"` and delete the `VX.subtitles` call from `index.html`.
5. **Pictures** (only the hero subjects; reuse one picture across shots; code-drawn icons and paper for everything else):
   `node "$VX" image --prompt "<English: one subject, what it looks like>" --name cup --transparent` → `assets/gen/cup.png` (transparent PNG). Look at it (Read the file). Then `node "$VX" cut cup` (or `--all`) → `assets/img/cup-cut.png` and the exact `scene.js` line to paste. Prompt rules: English, one isolated subject, no text / letters / logos / brand names, no real or famous people. Add `--quality medium` for a hero or a person, `--dry-run` to see the request without sending it. Without a key the command says so and nothing is sent.
6. **Scene** — `scene.js`: `theme`, per shot `dur`, `bg`, `cam`, `items`, `events` (times from `"@key:word"`). Wrong names produce a red card / named errors with "Did you mean".
7. **Voice** — `node "$VX" voice` (free edge-tts, cached per line; if throttled wait a minute and retry once, never loop) → `assets/voice/voiceover.wav`, `timing.js`, every `<section>` retimed.
8. **Check** — `node "$VX" check`: SCENE errors (the path is named), every `photo` file exists, script warnings, `publish.ai_disclosure`, HyperFrames check, safe area. Fix every error.
9. **Look at the shots** — `node "$VX" snapshot` (a frame per caption line; or `--at 1.5,5,8`) then Read `renders/frames/sheet.jpg`. Check: headline readable and inside the frame, nothing important under y 1330, photos not cut off, pieces not stacked into mush, one idea per shot.
10. **Cover** — `node "$VX" cover --at 1.5 [--title "…"]` (it becomes the first 0.1 s).
11. **Sound** — `node "$VX" sfx --list`; `video.json → music { mood: playful|calm|warm|bright|dark|none, level 0.12 }`. Use SFX sparingly: a pop when a headline lands, a whoosh on a cut.
12. **Render** — `node "$VX" render` → `renders/<slug>-final.mp4`, `<slug>.th_TH.srt`, `-summary.md`. About 1.3 s of work per clip second on a laptop (measured: 30 s for the 24 s drawn demo, 18 s of it the HyperFrames render). Intermediates are deleted.
13. **Verify** — `node "$VX" frames --video renders/<slug>-final.mp4 --every 3` and Read the sheet; confirm each subtitle line sits on its own picture; `ffprobe` for size and duration. You cannot listen: tell the user which sounds to check by ear.

## Rules that matter
- Real facts only (it is an explainer): say in `video.json → story.fact_notes` where each claim comes from; no medical, legal or financial advice; no real people or brands as the subject. `video.json → publish.ai_disclosure` must be filled and must mention AI pictures when any were generated (`check` fails when empty).
- 14.4 Thai characters per second, hook in the first line, shots 3-5 s, a natural closing (the payoff on `static`), no stock "comment below".
- Everything is a function of time: no `Math.random` / `Date.now` / `requestAnimationFrame`; keep GSAP, fonts and pictures local (no web addresses). Do not put a `filter`, blend mode or `z` tween in the page (it turns off fast capture).
- Pictures: only ones the user made, owns or may use; record the licence and credit of any web photo in the summary or post text. Do not ship or upload pictures you did not make.
- Ship only `renders/<slug>-final.mp4` + `.th_TH.srt` + `-summary.md`. Do not publish or upload anything unless the user asks. Keys are the user's, optional, never printed, never stored by you; if a call fails use the free path.

<!-- key8-quality:start -->
## Quality bar (key8)

Before you write the script, read [../key8-director/SKILL.md](../key8-director/SKILL.md) and follow it. It covers:
- **Research:** sourced facts with their URLs, plus photos with the author and licence.
- **Script:** a hook in line 1, a turn at about 60 %, a natural ending, and `say` for numbers, years and names.
- **Look and fix:** a loop on frames from the real render, covering overlaps, clipped text, the safe area, wrong timing and numbers that disagree with the voice.
- **Delivery:** `out/video.mp4`, `video.jpg`, `video-script.txt` and `result.json` with its sources and checks.

When nobody can answer (a worker job), take this skill's defaults instead of asking.
<!-- key8-quality:end -->
