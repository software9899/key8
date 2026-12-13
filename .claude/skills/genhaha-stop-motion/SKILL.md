---
name: genhaha-stop-motion
description: ทำคลิปอธิบายแนวตั้ง 9:16 ภาษาไทยสไตล์สต็อปโมชันกระดาษตัด ชิ้นกระดาษขอบขาวมีเงานุ่มวางบนโต๊ะไม้ แผ่นรองตัดเขียว กระดานดำ กระดาษคราฟต์ กระดาษกรมท่า หรือฉากท้องฟ้า ทุกอย่างขยับ 12 ท่าต่อวินาทีเหมือนถ่ายทีละท่า แต่ซับไม่สั่น เหมาะกับความรู้ วิทยาศาสตร์ ของทำงานอย่างไร "กี่ชิ้น/เท่าไหร่" และเรื่องสั้นที่มีตุ๊กตุ๊กกระดาษกับสัตว์ เสียงพากย์ไทยฟรี (edge-tts) เพลงและเสียงประกอบสร้างจากโค้ด ทำงานบนคอมของคุณใน Claude Code ฟรี ไม่ต้องมี API key. English: make a vertical 9:16 handmade paper-cut stop-motion explainer (white-edged paper cut-outs with soft shadows on a wooden desk, green cutting mat, chalkboard, kraft paper, night paper or sky diorama; everything moves on 12 poses per second while subtitles never shake) for facts, science, how-it-works, "how much / how many" and simple paper-doll stories, locally and free with edge-tts, synthesized SFX and music, no API key.
---
<!-- genhaha:46f49f85f614 -->
# Paper stop-motion — handmade paper-cut explainers (runs locally, free)

## วิธีใช้ (สำหรับผู้ใช้ — Claude ข้ามส่วนนี้ได้)

**ทำอะไรได้:** ทำคลิปอธิบายแนวตั้ง 20–90 วินาที ที่ดูเหมือนถ่ายสต็อปโมชันบนโต๊ะจริง ชิ้นกระดาษตัดมีขอบขาวและเงานุ่ม ผึ้ง แมว ตุ๊กตุ๊กกระดาษ ดอกไม้ บ้าน รถ ขวดโหล ช้อน ปฏิทิน ตัวเลขบนการ์ดที่นับขึ้น กราฟแท่งกระดาษ เซลล์และโครโมโซม ฯลฯ รวม 45 แบบ วางบนโต๊ะ 6 แบบ (โต๊ะไม้ แผ่นรองตัดเขียว กระดานดำ กระดาษคราฟต์ กระดาษกรมท่ามีดาว ฉากท้องฟ้า) ภาพเปลี่ยน 12 ท่าต่อวินาที แต่ละชิ้นสั่นมือต่างกัน ส่วนซับ (แถบกระดาษครีม คำสำคัญเป็นสีทอง มีบรรทัดอังกฤษ) ไม่สั่น เหมาะกับเรื่อง "ผึ้งหนึ่งตัวทำน้ำผึ้งได้เท่าไหร่" "เซลล์แบ่งตัวอย่างไร" "ทำไมท้องฟ้าสีฟ้า" ฟรี ไม่ต้องมี key ภาพทั้งหมดวาดจากโค้ด ไม่มีภาพ AI

**ต้องมีอะไร:** Claude Code บนคอม (Mac, Windows หรือ Linux) พร้อม Node.js 22+, ffmpeg, Python กับ edge-tts (หรือ uv), Chrome หรือ Edge (ไม่ต้องมี GPU) และต่ออินเทอร์เน็ตได้ตอนสร้างเสียงพากย์และครั้งแรกที่ใช้ HyperFrames (GSAP และฟอนต์มากับสกิลแล้ว) ใช้บน claude.ai เว็บไม่ได้ เพราะต้องเรนเดอร์บนเครื่องของคุณ

**ติดตั้ง:** แตก zip ลงโฟลเดอร์สกิล เช่น `mkdir -p ~/.claude/skills && unzip -o ~/Downloads/genhaha-stop-motion.zip -d ~/.claude/skills/` แล้วเปิด Claude Code ใหม่ พิมพ์ `/skills` จะเห็นสกิลนี้ ครั้งแรกบอก Claude ว่า “เช็กเครื่องให้หน่อย” (รันคำสั่ง doctor)

**พิมพ์สั่งอย่างไร:** เช่น
- “ทำคลิป 30 วินาที เรื่องผึ้งหนึ่งตัวทำน้ำผึ้งได้เท่าไหร่ สไตล์กระดาษตัด”
- “ทำคลิปอธิบาย ทำไมท้องฟ้าสีฟ้า 35 วินาที ใช้โต๊ะไม้กับฉากท้องฟ้า”
- “ทำคลิปสต็อปโมชัน หัวใจคนเต้นวันละกี่ครั้ง บรรยายไทย มีซับอังกฤษ”
- “แก้คลิปเมื่อกี้ ให้ฉากสุดท้ายเป็นกระดานดำ แล้วเรนเดอร์ใหม่”

**ได้อะไรกลับมา:** MP4 แนวตั้ง 1080×1920 พร้อมเสียงพากย์ เพลง และเสียงประกอบ ไฟล์ซับ SRT และสรุปงาน (มีบรรทัดแจ้งว่าใช้ AI/โค้ดสร้างให้แปะในโพสต์) อยู่ใน `./videos/<วันที่>_<ชื่อ>/renders/` เฟรมแรกของคลิปคือภาพปก คลิป 26 วินาทีใช้เวลาเรนเดอร์ราว 1 นาทีบน Mac ที่ทดสอบ

**เสียงให้ดีขึ้น (ไม่บังคับ):** ใช้เสียงฟรี edge-tts ได้เลย ถ้าอยากได้เสียงธรรมชาติขึ้น ใส่ key ของ Gemini, ElevenLabs, OpenAI หรือ Cloudflare ได้ ดู `references/ai-providers.md` (key อยู่ในเครื่องคุณเท่านั้น ห้ามพิมพ์ในแชต) ถ้าไม่มี key หรือเรียกไม่สำเร็จ จะใช้แบบฟรีให้อัตโนมัติ

**ถ้าติดปัญหา:** รัน doctor ซ้ำ หรือดู `references/troubleshooting.md`

You write the script (`captions.js`) and the scene data (`scene.js`, one `window.SM_SCENE = {...}` of plain data, no functions); `scripts/stop-motion.mjs` does validation, voice, timing, sound, snapshots, cover, SRT and render. Everything is free and stays on the user's machine. Cost per clip: $0. No AI images, no downloaded models, no CDN at render time (the kit, GSAP and the fonts are bundled).

```bash
SMO="<this skill's folder>/scripts/stop-motion.mjs"   # e.g. ~/.claude/skills/genhaha-stop-motion/scripts/stop-motion.mjs (quote it)
node "$SMO" doctor                                     # Node 22+, ffmpeg, bundled kit, Chrome, HyperFrames, edge-tts
```
If `doctor` shows something missing, tell the user the exact install line it printed and wait.

## Look
- Canvas 1080×1920 (9:16), one canvas painted by the kit, no GPU needed. Paper cut-outs with white cut edges and a soft shadow on a tabletop (desk, mat, chalk, kraft, night, sky), the lamp flickers a little, paper grain boils, the camera is locked (an optional slow push or pan per shot), shot changes are a cut, a big paper sheet pushed across, or the lamp going off for a beat.
- Time: the file is 30 fps but the picture changes **12 times per second**; every piece is re-placed by hand each pose (its own small jitter, a harder bump now and then). Subtitles are drawn at real time and never shake.
- 45 ready pieces: shapes, arrows and dashed routes, tags / number cards / sticky notes / chalk writing, paper bar charts, paper-doll people (7 poses), animals, nature, objects, biology (cell, chromosome, thread), and `many` (a counted grid of any piece). Original designs only: no real people, no real brands, no copied characters.
- Subtitles: IBM Plex Sans Thai on a cream paper strip (or crisp outlined text), the spoken keyword in gold, phrases never split across rows, an optional English line. Hand-lettered labels use Mali. No emoji, no glass cards, no letter-spaced Thai, no camera shake.
- Phone safe area: text only inside y 250–1520, piece text above y 1330 (the subtitle lane), nothing right of x 960 below y 900. `check` measures every string the canvas paints.
- Sound is synthesized (no samples): a soft paper rustle on shot changes, per-line cues (`pop`, `ding`, `tick`, `chime` …) and a procedural music bed (`playful` default, ducked under the voice).

## Step 0 — ask the user first (once)
Before writing anything, ask **once**, in one short friendly message in the user's language (use the question tool if you have one). Skip every item already answered; never block the clip on it. "ตามสะดวก" / "แล้วแต่" = take the defaults.
1. **The topic** and the angle: a fact with a number ("how much / how many"), how something works, a comparison, or a short paper-doll story.
2. **Length** — 25–45 s (default about 30 s, 6–8 shots).
3. **Language** — Thai (default) or English. The clip is **narrated** by default (free edge-tts voice + subtitles); a silent version is possible on request.
Pro voices (the user's own key) are optional and never asked for in chat; if the user wants them, run `node "$SMO" keys` and follow `references/ai-providers.md`.

## Steps
1. **Brief** — topic, language, length. Plan 6–8 shots of 3–5 s: a question with one surprising object → the answer on a number card → why (calendar, counted grid, bars) → scale compared with something known → a closing line back to the viewer's hand (worded differently every clip). Say facts only when you are confident and have a source; keep a list of every claim you could not verify (you will tell the user).
2. **Craft** — read `references/stop-motion-craft.md` (script fields, scene data, every piece and parameter, recipes, rules). A new clip = rewrite `captions.js` and `scene.js`; never `engine/*`, never the `<section>` list (the tool writes it). `node "$SMO" sync --catalog --compact` lists every name.
3. **Scaffold** — `node "$SMO" new <slug> --title "…" [--lang en] [--silent] [--blank]` → `./videos/<date>_<slug>/` with the working 26 s demo (a bee, honey, 7 shots) to edit; `--blank` = a 2-shot skeleton; `--demo cell-division` = a 33 s mitosis example; `--silent` = no voice.
4. **Script** — `captions.js`: one chunk per spoken line (30–55 Thai characters, spaces between meaning groups, numbers as words, a unique `key`, `cap` for digits on screen, `en`, `hi`, `sfx`). Thai ≈ 14.4 characters per second. Hook in the first line. Put the sources in a comment at the top.
5. **Scene** — `scene.js`: one shot per script shot (same `id`), a tabletop per shot (vary them), 3–8 pieces, something moving in every shot, times from `"@key:word"`. Use only catalog names (wrong names give named errors with "Did you mean").
6. **Voice** — `node "$SMO" voice` (free edge-tts, cached per line; if the service throttles wait a minute and retry once, never loop) → `assets/voice/voiceover.wav`, `timing.js` (line and per-character times), every shot retimed to the voice. For a silent clip skip this step.
7. **Check** — `node "$SMO" check`: scene errors with paths and fixes, script warnings, `publish.ai_disclosure`, HyperFrames check, safe area and subtitle lane. Fix every error.
8. **Look at the shots** — `node "$SMO" frames` (three frames per shot; `--at 1,5,9` for exact seconds), open `renders/frames/sheet.jpg` with Read and LOOK: nothing overlapping or clipped, no empty shot, no text under the subtitle lane, subtitles ≤ 2 rows, something to look at in every frame. Fix and repeat.
9. **Cover** — `node "$SMO" cover --at 8.2 [--title "…|…"]`: a frame (subtitles hidden) laid over the first 0.1 s of the final so the first frame is the thumbnail. Pick a second where the pieces are in place.
10. **Sound** — `node "$SMO" sfx --list`; `video.json → music { mood: playful|calm|warm|bright|dark|none, level 0.12 }`, `sfx { scene_cut: "paper" }`. Prefer quiet to loud.
11. **Render** — `node "$SMO" render` → `renders/<slug>-final.mp4`, `<slug>.th_TH.srt`, `<slug>-summary.md`. Intermediates are deleted; the render refuses to start while the scene has errors.
12. **Verify** — `node "$SMO" frames --video renders/<slug>-final.mp4 --every 3` and Read the sheet; `ffprobe` shows 1080×1920 and the duration; the render prints the audio level. You cannot listen: tell the user which sounds to check by ear (the voice and any English words or names, the paper and pop cues, the music level under the voice, whether subtitles follow the voice).

## Rules that matter
- Original designs and invented characters only. No real people or faces, no real brands or logos, no real private victims. Real facts only: every number from a source you can name; round honestly ("ราว", "เกือบ"); list in your reply every fact you could not verify. `video.json → publish.ai_disclosure` must be filled — `check` fails without it and the summary gives the line to paste into the post.
- No emoji, no glass cards (solid paper only), no letter-spaced Thai, no camera shake. Text only in y 250–1520, piece text above y 1330, nothing right of x 960 below y 900.
- Narration 14.4 Thai characters per second (`voice` applies the tempo and prints the result), hook in the first line, shots 2.5–5 s, a natural different closing each clip (no stock "comment below" formula).
- Every pixel is a function of time: no `Math.random` / `Date.now` / `requestAnimationFrame`; keep GSAP and fonts local (no CDN links) so the render works offline.
- Ship only `renders/<slug>-final.mp4` + `.th_TH.srt` + `-summary.md`. The first frame is the picked thumbnail. Do not publish or upload anything unless the user asks.
- Always `check` and look at `frames` before a full render, and at the final frames after. Keys are optional and only for voices; never print or store them; if a call fails use the free voice.
- Credits: the kit and pieces are original; fonts IBM Plex Sans Thai and Mali (SIL OFL, `template/fonts/`), GSAP (GreenSock standard licence), HyperFrames (Apache-2.0). See `NOTICE.md`.

<!-- key8-quality:start -->
## Quality bar (key8)

Before you write the script, read [../key8-director/SKILL.md](../key8-director/SKILL.md) and follow it. It covers:
- **Research:** sourced facts with their URLs, plus photos with the author and licence.
- **Script:** a hook in line 1, a turn at about 60 %, a natural ending, and `say` for numbers, years and names.
- **Look and fix:** a loop on frames from the real render, covering overlaps, clipped text, the safe area, wrong timing and numbers that disagree with the voice.
- **Delivery:** `out/video.mp4`, `video.jpg`, `video-script.txt` and `result.json` with its sources and checks.

When nobody can answer (a worker job), take this skill's defaults instead of asking.
<!-- key8-quality:end -->
