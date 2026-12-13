---
name: genhaha-trading-explainer
description: "ทำคลิปสอนอ่านกราฟเทรดแนวตั้ง 9:16 สำหรับครูและผู้สอน หน้าจอเทรดเสมือนวาดด้วยโค้ด 6 ตลาด (หุ้น คริปโต ฟอเร็กซ์ ฟิวเจอร์ส ดัชนี ทองคำ) แท่งเทียน Heikin-Ashi เส้น พื้นที่ OHLC อินดิเคเตอร์ แนวรับต้าน ฟีโบนักชี การ์ดสอน 10 แบบ ใส่รูปของผู้สอนได้ มาสคอตเปิดได้ถ้าต้องการ ราคาเป็นข้อมูลจำลองหรือไฟล์ของคุณเองพร้อมที่มา ทุกคลิปมีบรรทัด ข้อมูลจำลอง เพื่อการศึกษา ไม่ใช่คำแนะนำการลงทุน ไม่ทำสัญญาณซื้อขายหรือคาดการณ์ราคา เสียงพากย์ไทยฟรี (edge-tts) ทำบนคอมของคุณใน Claude Code ไม่ต้องมี API key. English: make a vertical 9:16 lesson on reading trading charts with simulated data (6 markets, 5 chart styles, indicators, lesson cards, quiz, optional mascot, 3 themes, free edge-tts voice). Education only: no signals, no price predictions, no profit promises. Free, runs locally, no API key."
---
<!-- genhaha:9a081f76eea2 -->
# Trading chart explainer — teach chart reading with simulated data (runs locally, free)

## วิธีใช้ (สำหรับผู้ใช้ — Claude ข้ามส่วนนี้ได้)

**ทำอะไรได้:** ทำคลิปสอนพื้นฐานแนวตั้ง 20–60 วินาที สำหรับครู ติวเตอร์ และคนทำคอนเทนต์การเงินเพื่อการศึกษา หน้าจอเทรดเสมือนวาดด้วยโค้ด (ไม่ใช่ภาพหน้าจอของแอปจริง) มี 6 ตลาด หุ้น คริปโต ฟอเร็กซ์ ฟิวเจอร์ส ดัชนี ทองคำ กราฟ 5 แบบ (แท่งเทียน Heikin-Ashi เส้น พื้นที่ OHLC) อินดิเคเตอร์ (EMA, VWAP, ปริมาณ และอื่นๆ) เครื่องมือวาด (แนวรับต้าน เทรนด์ไลน์ ฟีโบนักชี โซน ลูกศร คำอธิบาย เส้นล้างพอร์ต) การ์ดสอน 10 แบบ (คำศัพท์ ตัวอย่างคำนวณ เปรียบเทียบ ควิซ อภิธานศัพท์ คำเตือน เช็กลิสต์ สรุป ความเสี่ยง หยุดคิด) ใส่รูปของคุณเองได้ มีมาสคอตให้เปิดเมื่อต้องการ 3 ธีม (มืดแบบหน้าจอเทรด กระดาษห้องเรียน เขียวหมึก) ฟรีสำหรับทุกคน ไม่ต้องมี key

**ข้อมูลและความปลอดภัย:** ราคาในคลิปเป็น **ข้อมูลจำลอง** จากตัวสร้างข้อมูล หรือไฟล์ราคาของคุณเอง (CSV/JSON) พร้อมระบุที่มา ทุกคลิปมีบรรทัด “ข้อมูลจำลอง · เพื่อการศึกษา · ไม่ใช่คำแนะนำการลงทุน” อยู่บนจอ สกิลนี้ใช้สอนว่าสิ่งต่างๆ ทำงานอย่างไร **ไม่ทำ** สัญญาณซื้อขาย เป้าราคา การคาดการณ์ราคา คำสัญญาเรื่องกำไร หรือคำแนะนำเฉพาะตัว และไม่ใส่ชื่อโบรกเกอร์ แพลตฟอร์ม หรือบุคคลจริง

**ต้องมีอะไร:** Claude Code บนคอม พร้อม Node.js 22+, ffmpeg, Python กับ edge-tts (หรือ uv) และ Chrome หรือ Edge (ตัวใดตัวหนึ่ง ถ้าไม่มีให้รันคำสั่ง chrome ของสกิล) ต่ออินเทอร์เน็ตได้ตอนสร้างเสียงพากย์กับครั้งแรกที่ใช้ HyperFrames (GSAP และฟอนต์ IBM Plex Sans Thai / Mono มากับสกิลแล้ว) ทดสอบบน macOS เท่านั้น ยังไม่ได้ลองบน Windows หรือ Linux ใช้บน claude.ai เว็บไม่ได้ เพราะต้องเรนเดอร์บนเครื่องของคุณ

**ติดตั้ง:** แตก zip ลงโฟลเดอร์สกิล เช่น `mkdir -p ~/.claude/skills && unzip -o ~/Downloads/genhaha-trading-explainer.zip -d ~/.claude/skills/` แล้วเปิด Claude Code ใหม่ พิมพ์ `/skills` จะเห็นสกิลนี้ ครั้งแรกบอก Claude ว่า “เช็กเครื่องให้หน่อย” (รันคำสั่ง doctor)

**พิมพ์สั่งอย่างไร:** เช่น
- “ทำคลิปสอนว่าพิปกับสเปรดคืออะไร ฟอเร็กซ์ ธีมกระดาษ ไม่มีมาสคอต”
- “อธิบายการชอร์ตกับเลเวอเรจ ใช้ข้อมูลจำลองคริปโต มีควิซท้ายคลิป”
- “สอนอ่านแท่งเทียน Heikin-Ashi เทียบแท่งปกติ หุ้นตัวอย่าง”
- “ใช้ไฟล์ราคาทองคำ CSV ที่ฉันดาวน์โหลดมา วาดฟีโบนักชีจากจุดต่ำไปจุดสูง ใส่ที่มาข้อมูล”

**ได้อะไรกลับมา:** MP4 1080×1920 พร้อมเสียงพากย์และเพลง ไฟล์ซับ SRT และสรุปงาน (มีบรรทัดแจ้งเสียง AI และ “เพื่อการศึกษา” ให้แปะในโพสต์) อยู่ใน `./videos/<วันที่>_<ชื่อ>/renders/` เฟรมแรกของคลิปคือภาพปก

**เสียงให้ดีขึ้น (ไม่บังคับ):** ใช้เสียงฟรี edge-tts ได้เลย ถ้าอยากได้เสียงธรรมชาติขึ้น ใส่ key ของ Gemini, ElevenLabs, OpenAI หรือ Cloudflare ได้ ดู `references/ai-providers.md` (key อยู่ในเครื่องคุณเท่านั้น ห้ามพิมพ์ในแชต) ถ้าไม่มี key หรือเรียกไม่สำเร็จ จะใช้แบบฟรีให้อัตโนมัติ

**ข้อควรรู้:** นิยามในคลิปสาธิต (ชอร์ต เลเวอเรจ ถูกเรียกเงินหรือปิดสถานะ สเปรด) ตรวจกับหน้า FINRA, CFTC และ SEC แล้วเมื่อ 12 พ.ย. 2026 ส่วน “พิป = ทศนิยมตำแหน่งที่ 4 ของคู่เงินส่วนใหญ่” มีที่มาเป็นหน้าความรู้ของโบรกเกอร์ ไม่ใช่หน่วยงานกำกับ ตัวเลขราคาทั้งหมดเป็นข้อมูลจำลอง สกิลไม่ได้ตรวจเนื้อหาของคุณให้ ยังไม่มีใครฟังเสียงและดูการเคลื่อนไหวของคลิปสาธิตจริง ตรวจแค่เฟรมนิ่ง

**ถ้าติดปัญหา:** รัน doctor ซ้ำ หรือดู `references/troubleshooting.md`

You write the script (`captions.js`) and the scene data (`scene.js`: market, price source, chart, drawings, lesson cards, events; plain data, no engine code); `scripts/trading-explainer.mjs` does validation (including the finance-safety rules), voice, timing, sound, snapshots, cover, SRT and render. Everything is free and stays on the user's machine. Cost per clip: $0. No AI images, no CDN at render time (kit, GSAP and IBM Plex fonts are bundled, SIL OFL, see `template/THIRD-PARTY.md`).

```bash
TX="<this skill's folder>/scripts/trading-explainer.mjs"    # e.g. ~/.claude/skills/genhaha-trading-explainer/scripts/trading-explainer.mjs (quote it)
node "$TX" doctor                                           # Node 22+, ffmpeg, bundled kit, Chrome, HyperFrames, edge-tts
```
If `doctor` shows something missing, tell the user the exact install line it printed and wait. Every command takes `--project <dir>` (default: current directory).

## Finance safety (read first, applies to every clip)
- **Education only.** Explain how something works. Never write a buy/sell signal, an entry or exit for a real instrument, a price target or prediction, "guaranteed / sure / easy / fast" profit, encouragement to use leverage, or advice for one person's money. If asked, refuse that part briefly and offer the teaching version with simulated data.
- **Data:** the simulated generator (`market.gen`, `market.path`) or the user's OWN file via `node tx-import.mjs <file> --source "<where from>"`. Never type real prices from memory or present them as current.
- **On screen:** the line "ข้อมูลจำลอง · เพื่อการศึกษา · ไม่ใช่คำแนะนำการลงทุน" is on by default (with a source: "ข้อมูล: <source> · เพื่อการศึกษา · ไม่ใช่คำแนะนำการลงทุน"). `lint`/`check` refuse to turn it off on a clip that shows a position, order, P/L, margin or leverage, and warn on signal / target / promise words.
- Show losses as clearly as gains; say leverage magnifies losses too. No real brokers, exchanges, apps or people. Definitions: use the checked wordings in `references/trading-explainer-craft.md` §3 or check your own source; otherwise keep it general.
- The mascot is optional: new clips start with `mascot: { mode: "none" }`; turn it on only when the user asks.

## Look
- Canvas 1080×1920 (9:16 only), one 2D canvas painted as a pure function of time (no GPU, no WebGL), GSAP clock. A simulated trading screen: header (pair, price, change), chart, optional order book / depth / tape / plan / P&L panels, a toolbar, chapter icons on top; or lesson cards over the content area (`lesson-full`).
- Themes `terminal-dark`, `paper-light`, `ink-green`; palettes `green-up`, `red-up`, `cb-safe`. A faint "ข้อมูลจำลอง" watermark on simulated charts.
- Subtitles 46 px in a lane at y 1338–1472; the education line under them (y 1476–1516); full width when the mascot is off, with a small voice-level bar.
- Safe area: text only inside y 250–1520, nothing right of x 960 below y 900. Numbers in panels ≥ 22 px (axis/legend numbers are smaller: do not rely on them).
- Never: emoji, glass cards, shake, broker or exchange logos, real people, "to the moon" imagery.

## Step 0 — ask the user first (once)
Ask **once**, in one short friendly message in the user's language; skip what is already answered; "ตามสะดวก" = defaults.
1. **The lesson** (one concept per clip) and the market (stock / crypto / forex / futures / index / gold); 2. **Data**: simulated (default) or their own price file with its source; 3. **Look**: theme (`terminal-dark` default, `paper-light` for a classroom), mascot on or off (off default), their own pictures (optional); 4. Length (default 30 s) and language (Thai default).

## Steps
1. **Brief** — one concept, the market, a 3–5 shot plan: term → example on the chart → what can go wrong → quiz or recap. Check every definition you use (craft §3) and write the sources in `video.json → publish.sources`; `story.data` = "simulated" or the source.
2. **Craft** — read `references/trading-explainer-craft.md` (safety, script rules, every scene key, markets, events, lesson cards, mascot). A new clip = rewrite `captions.js` and `scene.js`; never `tx-*.js`.
3. **Scaffold** — `node "$TX" new <slug> --title "…" [--blank | --example crypto] [--lang en] [--silent]` → `./videos/<date>_<slug>/` (default: the forex demo, paper theme, no mascot; `--example crypto` = dark terminal, short position, picture-in-picture, liquidation line, quiz, mascot on).
4. **Script** — `captions.js`: one chunk per spoken line (unique `key`, numbers as Thai words in `say`, `[keyword]` in `t`, `pause` before quiz answers). Thai ≈ 14.4 characters per second; 6–10 s per shot reads well.
5. **Scene** — `scene.js`: `theme`, `market` (kind + `gen` / `path` / `data`), `chart`, `indicators`, `lessons`, `panels`, `events` (times = caption keys like `"b1+0.4"`, `"b1.said"`). `node "$TX" catalog` lists every name. Own prices: `node tx-import.mjs prices.csv --source "…" --last 80 --write scene.js` in the project.
6. **Sync + lint** — `node "$TX" sync` (lints with `tx-check.mjs`, then writes the `<section data-shot>` list). Errors name the path, a "did you mean" and the fix; lint also prints when each simulated order fills.
7. **Voice** — `node "$TX" voice` (free edge-tts, cached per line; if throttled wait a minute and retry once, never loop) → `assets/voice/voiceover.wav`, `timing.js` (also drives the mascot's mouth), shots retimed. If edge-tts keeps failing: a Pro key (`references/ai-providers.md`) or a silent clip (`sync --silent`), and tell the user.
8. **Check** — `node "$TX" check`: scene + safety errors, pacing, `publish.ai_disclosure`, page opens, HyperFrames check, safe area. Fix every error.
9. **Look** — `node "$TX" snapshot --at <times>` (pick moments after each drawing appears), Read `renders/frames/sheet.jpg`. Check: the education line is visible, no callout on a label, the price scale is not squeezed, cards are not half empty, numbers on cards match the narration. Fix and re-check.
10. **Cover** — `node "$TX" cover --at 3.0` (caption hidden; becomes the first 0.1 s).
11. **Sound** — `video.json → music { mood: calm|warm|none, level 0.08 }`; optional `sfx:` cues on caption lines (`node "$TX" sfx --list`). Quiet beats loud.
12. **Render** — `node "$TX" render` → `renders/<slug>-final.mp4`, `<slug>.th_TH.srt`, `-summary.md`. About 0.7 s of render per clip second plus about 8 s for check and mix (Apple silicon).
13. **Verify** — `node "$TX" frames --video renders/<slug>-final.mp4 --every 3` and Read the sheet. You cannot listen: tell the user which numbers and English terms to check by ear, and remind them to keep "เพื่อการศึกษา ไม่ใช่คำแนะนำการลงทุน" in the post text.

## Rules that matter
- Education only (see Finance safety). Simulated data or the user's own data with its source, labelled on screen. No real brands, people or private victims; `publish.ai_disclosure` must be filled (`check` fails without it).
- 14.4 Thai characters per second, hook in the first line, a natural different closing each clip, no stock "comment below".
- Text only inside y 250–1520 and left of x 960 below y 900. At most about 3 drawings on the chart at once; move callouts off labels (the kit does not dodge).
- Everything is a function of time: no `Math.random` / `Date.now` / timers; keep GSAP and fonts local; pictures only from the project folder (`assets/…`).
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
