---
name: genhaha-shadow-puppet
description: ทำคลิปนิทานแนวตั้ง 9:16 สไตล์หนังตะลุง ตัวหนังสีน้ำตาลดำฉลุลาย 5 ตัว (ตัวตลก ยักษ์ พระเอก ฤๅษี ลิง) บนจอผ้าที่ส่องด้วยตะเกียง ฉากหลังฉลุลาย 12 ชิ้น กล้องเลื่อนตามตัวละคร บานไม้เลื่อนเปลี่ยนฉาก จบด้วยม่านวงกลมและตะเกียงดับ เสียงพากย์ไทยฟรี (edge-tts) ซับคาราโอเกะไม่ตัดกลางคำ เพลงและเสียงประกอบสร้างจากโค้ด ทำงานบนคอมของคุณใน Claude Code ฟรี ไม่ต้องมี API key. English: make a vertical 9:16 Thai shadow-puppet (nang talung) folk-tale clip (5 pierced leather puppets, 12 scenery pieces, 4 backdrops, scrolling camera, wooden wipes, closing iris), locally and free with edge-tts, karaoke subtitles, synthesized SFX and music.
---
<!-- genhaha:e7c3f6f7c9d4 -->
# Shadow Puppet — Thai shadow-theatre folk tales (runs locally, free)

**Access:** free for everyone (D1 `skills.access = "free"`, set from `catalog.json` when the skill is published). No account, no key.

## วิธีใช้ (สำหรับผู้ใช้ — Claude ข้ามส่วนนี้ได้)

**ทำอะไรได้:** ทำคลิปนิทานแนวตั้ง 20–60 วินาทีแบบหนังตะลุง ตัวหนังเป็นเงาสีน้ำตาลดำฉลุลายบนจอผ้าที่ส่องด้วยตะเกียง ขยับข้อต่อแบบแข็งๆ ตัวตลกวิ่งหนียักษ์ ฤๅษียิ้ม ลิงปรบมือ ฉากหลังเลื่อนตามกล้อง บานไม้เลื่อนเปลี่ยนฉาก จบด้วยม่านวงกลมปิด "จบ" และตะเกียงดับ ภาพทั้งหมดวาดจากโค้ด ไม่มีภาพ AI ฟรี ไม่ต้องมี key เหมาะกับนิทานพื้นบ้าน ตำนาน มุกตลกร้าย ไม่เหมาะกับฉากสมัยใหม่ที่ต้องมีหน้าจอหรือข้อมูล

**ต้องมีอะไร:** Claude Code บนคอม (Mac, Windows หรือ Linux) พร้อม Node.js 22+, ffmpeg, Python กับ edge-tts (หรือ uv), Chrome หรือ Edge (ไม่ต้องมี GPU) และต่ออินเทอร์เน็ตได้ตอนสร้างเสียงพากย์และครั้งแรกที่ใช้ HyperFrames (GSAP และฟอนต์ Kanit ซึ่งเป็น SIL OFL มากับสกิลแล้ว) ใช้บน claude.ai เว็บไม่ได้ เพราะต้องเรนเดอร์บนเครื่องของคุณ

**ติดตั้ง:** แตก zip ลงโฟลเดอร์สกิล เช่น `mkdir -p ~/.claude/skills && unzip -o ~/Downloads/genhaha-shadow-puppet.zip -d ~/.claude/skills/` แล้วเปิด Claude Code ใหม่ พิมพ์ `/skills` จะเห็นสกิลนี้ ครั้งแรกบอก Claude ว่า “เช็กเครื่องให้หน่อย” (รันคำสั่ง doctor)

**พิมพ์สั่งอย่างไร:** เช่น
- “ทำคลิปหนังตะลุง 25 วินาที เรื่องตัวตลกหลอกยักษ์ให้สะดุดเชือก”
- “ทำคลิปนิทาน ลิงขโมยกล้วยของฤๅษี 30 วินาที ฉากริมแม่น้ำตอนกลางคืน”
- “ทำตำนานพระเอกกับยักษ์เฝ้าวัด 40 วินาที จบด้วยคำถามชวนคอมเมนต์”
- “แก้คลิปเมื่อกี้ ให้ยักษ์ล้มตรงคำว่าสะดุด แล้วเรนเดอร์ใหม่”

**ได้อะไรกลับมา:** MP4 แนวตั้ง 1080×1920 พร้อมเสียงพากย์ เพลง และเสียงประกอบ ไฟล์ซับ SRT และสรุปงาน (มีบรรทัดแจ้งว่าเป็นเรื่องแต่ง/ใช้ AI ให้แปะในโพสต์) อยู่ใน `./videos/<วันที่>_<ชื่อ>/renders/` เฟรมแรกของคลิปคือภาพปก

**เสียงให้ดีขึ้น (ไม่บังคับ):** ใช้เสียงฟรี edge-tts ได้เลย ถ้าอยากได้เสียงธรรมชาติขึ้น ใส่ key ของ Gemini, ElevenLabs, OpenAI หรือ Cloudflare ได้ ดู `references/ai-providers.md` (key อยู่ในเครื่องคุณเท่านั้น ห้ามพิมพ์ในแชต) ถ้าไม่มี key หรือเรียกไม่สำเร็จ จะใช้แบบฟรีให้อัตโนมัติ

**ถ้าติดปัญหา:** รัน doctor ซ้ำ หรือดู `references/troubleshooting.md`

You write the story (`captions.js`) and the scene data (`const SCENE` in `index.html`); `scripts/shadow-puppet.mjs` does validation, voice, timing, sound, snapshots, cover, SRT and render. Everything is free and stays on the user's machine. Cost per clip: $0. No AI images, no downloaded models, no CDN at render time (the kit, GSAP and Kanit are bundled).

```bash
SP="<this skill's folder>/scripts/shadow-puppet.mjs"     # e.g. ~/.claude/skills/genhaha-shadow-puppet/scripts/shadow-puppet.mjs (quote it)
node "$SP" doctor                                         # Node 22+, ffmpeg, bundled engine, Chrome, HyperFrames, edge-tts
```
If `doctor` shows something missing, tell the user the exact install line it printed and wait.

## Look
- Canvas 1080×1920 (9:16) only, plain SVG + GSAP (no GPU). A warm amber cloth lit from below by three lamps, dark wooden frame, brown-black pierced leather silhouettes (holes glow and warm up near the lamp), far scenery lighter, puppets posing "on twos" (12 fps, stiff on purpose), a slow push-in per shot, a wooden panel sliding across at every cut, and an iris + "จบ" + lamps snuffing at the end. Original designs; Kanit (SIL OFL) is the only font.
- 5 puppets (clown, giant, hero, hermit, monkey), 12 scenery pieces, 4 ready backdrops (village, road, yard, river), effects: bang, stars, dust, rope, shake, camera follow.
- Subtitles: karaoke, Kanit SemiBold gold with a dark outline in a band at the **top** of the cloth (y 262–440), at most 2 rows 840 px wide, phrases (the spaces you write) stay whole, the spoken word lights up. Nothing of yours goes there. No emoji, no glass cards.
- Phone safe area: text only inside y 250–1520 and not right of x 960 below y 900 (`check` measures it).
- Sound is synthesized: whoosh on cuts, per-line cues, a calm procedural music bed (ducked under the voice).

## Step 0 — ask the user first (once)
Ask **once**, in one short friendly message in the user's language: (1) the tale (a folk tale, a legend, a dark joke, or "you invent it") and the mood; (2) length 20–60 s (default 25 s); (3) Thai (default) or English. Skip answered items; "ตามสะดวก" = defaults. Pro voices are optional and never asked for in chat.

## Steps
1. **Brief** — plan 5–9 shots of 3–5 s: hook → trouble → chase/clash → the clever or silly turn → payoff → a natural closing (different every clip). Real folk tales and legends: say what the source is; invent no facts; no real people or private victims.
2. **Craft** — read `references/shadow-puppet-craft.md` (scene data API, puppets, scenery, backdrops, recipes). A new clip = rewrite `captions.js`, the `<section data-shot>` list and `const SCENE` in `index.html`; never `engine/*`.
3. **Scaffold** — `node "$SP" new <slug> --title "…" [--lang en] [--blank]` → `./videos/<date>_<slug>/` with the working 22 s demo (ตัวตลกกับยักษ์, 6 shots); `--blank` = a 2-shot skeleton.
4. **Script** — `captions.js`: one chunk per spoken line (≤ ~24 Thai letters, a space every ≤ 9 letters, numbers as words, a unique `key`, `pause`, `sfx`). Thai ≈ 14.4 chars/s.
5. **Scene** — `const SCENE` per shot: backdrop, cast, anim lists tied to words (`"@g1:ยักษ์"`), `zoom`, `shake`, `fx`. Names come from the catalog only (errors say "Did you mean").
6. **Voice** — `node "$SP" voice` (free edge-tts, cached; if throttled wait a minute and retry once) → `assets/voice/voiceover.wav`, `timing.js`, sections retimed.
7. **Check** — `node "$SP" check`: SCENE errors, script warnings, `publish.ai_disclosure`, HyperFrames check, safe area. Fix every error.
8. **Look** — `node "$SP" snapshot` (one frame per spoken line; `--at 1,5,9`), Read `renders/frames/sheet.jpg`: puppets visible and not merged, nothing cut off, the subtitle band clear, no shot that sits still. Fix and repeat. Also look at moments right after the wipe, not only the shot starts.
9. **Cover** — `node "$SP" cover --at 1.2 [--title "…|…"]`.
10. **Sound** — `node "$SP" sfx --list`; `video.json → music { mood: calm|warm|dark|none, level 0.12 }`.
11. **Render** — `node "$SP" render` → `renders/<slug>-final.mp4`, `<slug>.th_TH.srt`, `<slug>-summary.md` (≈ 1 s per clip second on an Apple-silicon Mac).
12. **Verify** — `node "$SP" frames --video renders/<slug>-final.mp4 --every 3` and Read the sheet. You cannot listen: tell the user what to check by ear.

## Rules that matter
- Original designs only; no real people or faces, no real brands, no real private victims. Folk tales / legends are fine; mark fiction (`video.json → publish.ai_disclosure` must be filled; `check` fails without it).
- No emoji, no glass cards, no text of your own on the picture (subtitles only).
- Every frame is a function of time: no `Math.random` / `Date.now`; GSAP and fonts stay local.
- Narration 14.4 Thai chars/s, shots 2.5–5 s, a different natural closing each clip.
- Ship only `renders/<slug>-final.mp4` + `.th_TH.srt` + `-summary.md`. Do not publish or upload anything unless asked. Keys are optional and only for voices; never print or store them.

<!-- key8-quality:start -->
## Quality bar (key8)

Before you write the script, read [../key8-director/SKILL.md](../key8-director/SKILL.md) and follow it. It covers:
- **Research:** sourced facts with their URLs, plus photos with the author and licence.
- **Script:** a hook in line 1, a turn at about 60 %, a natural ending, and `say` for numbers, years and names.
- **Look and fix:** a loop on frames from the real render, covering overlaps, clipped text, the safe area, wrong timing and numbers that disagree with the voice.
- **Delivery:** `out/video.mp4`, `video.jpg`, `video-script.txt` and `result.json` with its sources and checks.

When nobody can answer (a worker job), take this skill's defaults instead of asking.
<!-- key8-quality:end -->
