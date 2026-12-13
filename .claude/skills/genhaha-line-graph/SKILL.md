---
name: genhaha-line-graph
description: ทำคลิปแนวตั้ง 9:16 หรือแนวนอน 16:9 (YouTube/TV) เล่าข้อมูลด้วย "กราฟเส้นเดียว" เส้นวาดตัวเองตามเสียงพากย์ ตัวเลขใหญ่ตัวเดียวนับตามปลายเส้นแล้วหยุดตรงค่าจริงทุกจุดที่เล่า มีตัวอ่านปี คำบรรยาย และบรรทัดที่มาทุกคลิป 5 ธีม (สว่าง/มืด/กระดาษ/เน้นสี/นีออน) เส้น/ขั้น/พื้นที่/แท่ง เส้นเทียบ เส้นอ้างอิง ช่วงเวลา ป้ายโน้ต อินโทรคน/ไอคอน/ตัวเลขย้อนปี ตอนจบ ×N/ซูม ทำได้แบบไม่มีเสียงพูดก็ได้ (เพลง+เสียงเบา) หาข้อมูลจริงฟรีไม่ต้องใช้ key (World Bank, Open-Meteo) ไม่แต่งตัวเลขเอง เสียงพากย์ไทยฟรี (edge-tts) ทำบนคอมของคุณใน Claude Code ฟรี. English: make a vertical 9:16 or landscape 16:9 (1920x1080, chart re-flowed for the wide frame) data-story clip - ONE line draws itself while the narrator speaks and ONE big number counts along its tip, landing on the real value; real sourced data only (keyless World Bank / Open-Meteo helper), 5 themes, works with no voice, free edge-tts, synthesized SFX and music, no API key.
---
<!-- genhaha:8a12695c43f7 -->
# Line graph — one line, one big number (runs locally, free)

## วิธีใช้ (สำหรับผู้ใช้ — Claude ข้ามส่วนนี้ได้)

**ทำอะไรได้:** ทำคลิปแนวตั้ง 9:16 หรือแนวนอน 16:9 ยาว 20–40 วินาที เล่าเรื่องตัวเลขหนึ่งชุดด้วยกราฟเส้นเดียว เส้นวาดตัวเองไปทีละช่วงตามที่เสียงเล่า ตัวเลขใหญ่นับตามปลายเส้นแล้วหยุดตรงค่าจริง พร้อมปีที่กำลังเล่า คำบรรยาย และบรรทัด "ที่มา" ทุกคลิป เหมาะกับ "ตัวเลขนี้เปลี่ยนไปยังไง" เช่น คนไทยใช้อินเทอร์เน็ตกี่เปอร์เซ็นต์ ลูกต่อผู้หญิงหนึ่งคนลดลงแค่ไหน ฝนรายเดือน ราคา อัตราต่างๆ ฟรีสำหรับทุกคน ไม่ต้องมี key ภาพทั้งหมดวาดจากโค้ด

**ข้อมูลต้องเป็นของจริงและมีที่มา:** สกิลนี้ไม่แต่งตัวเลขให้ ถ้าคุณมีตัวเลข (ตาราง, CSV, ชีต) ส่งให้ Claude ได้เลย ถ้ายังไม่มี Claude จะถามว่าอยากใช้แหล่งไหน หรือดึงจาก World Bank / Open-Meteo ให้ (ฟรี ไม่ต้องมี key) แล้วใส่ชื่อแหล่งในคลิป

**ต้องมีอะไร:** Claude Code บนคอม (Mac, Windows หรือ Linux) พร้อม Node.js 22+, ffmpeg, Python กับ edge-tts (หรือ uv) และ Chrome หรือ Edge (ตัวใดตัวหนึ่ง) และต่ออินเทอร์เน็ตได้ตอนสร้างเสียงพากย์ ดึงข้อมูล และครั้งแรกที่ใช้ HyperFrames (GSAP กับฟอนต์ Kanit มากับสกิลแล้ว) ถ้าไม่มี Chrome ให้รัน `line-graph chrome` ใช้บน claude.ai เว็บไม่ได้ เพราะต้องเรนเดอร์บนเครื่องของคุณ

**ติดตั้ง:** แตก zip ลงโฟลเดอร์สกิล เช่น `mkdir -p ~/.claude/skills && unzip -o ~/Downloads/genhaha-line-graph.zip -d ~/.claude/skills/` แล้วเปิด Claude Code ใหม่ พิมพ์ `/skills` จะเห็นสกิลนี้ ครั้งแรกบอก Claude ว่า “เช็กเครื่องให้หน่อย” (รันคำสั่ง doctor)

**พิมพ์สั่งอย่างไร:** เช่น
- “ทำคลิป 30 วินาที คนไทยใช้อินเทอร์เน็ตกี่เปอร์เซ็นต์ตั้งแต่ปี 2000 ใช้ข้อมูลจริงจาก World Bank”
- “ทำคลิปจากตารางนี้ (แนบ CSV ยอดขายรายเดือน) ธีมมืด ไม่ต้องมีเสียงพูด ใส่เพลงเบาๆ”
- “ทำคลิปฝนรายเดือนของเชียงใหม่ปีที่แล้ว เป็นแท่ง ธีมนีออน”
- “แก้คลิปเมื่อกี้ ให้เส้นเทียบกับค่าเฉลี่ยโลกด้วย แล้วเรนเดอร์ใหม่”

**ได้อะไรกลับมา:** MP4 แนวตั้ง 1080×1920 (หรือแนวนอน 1920×1080 ถ้าสั่ง `--aspect 16:9`) 30 fps พร้อมเสียงพากย์ (หรือเพลง+เสียงเบาถ้าไม่ให้มีเสียงพูด) ไฟล์ซับ SRT และภาพปก อยู่ใน `./videos/<วันที่>_<ชื่อ>/renders/` (แนวนอน 16:9: เลขใหญ่กับป้ายอยู่ซ้าย กราฟกินพื้นที่ด้านขวา ไม่ใช่คลิปแนวตั้งบนแถบเบลอ)

**ข้อจำกัด:** กราฟชุดเดียว (เทียบได้อีกหนึ่งเส้น) ไม่ใช่แดชบอร์ด ไม่มีแผนที่ ไม่มีภาพถ่าย ตัวเลขที่นับระหว่างทางเป็นตำแหน่งบนเส้นโค้ง จะหยุดตรงค่าจริงตอนถึงแต่ละจุดที่เล่า ข้อมูลที่ได้จากแบบจำลอง (เช่น ERA5) ต้องบอกว่าเป็นค่าประมาณ

**เสียงให้ดีขึ้น (ไม่บังคับ):** ใช้เสียงฟรี edge-tts ได้เลย ถ้าอยากได้เสียงธรรมชาติขึ้น ใส่ key ของ Gemini, ElevenLabs, OpenAI หรือ Cloudflare ได้ ดู `references/ai-providers.md` (key อยู่ในเครื่องคุณเท่านั้น ห้ามพิมพ์ในแชต) ถ้าไม่มี key หรือเรียกไม่สำเร็จจะใช้เสียงฟรีต่อโดยอัตโนมัติ

**ถ้าติดปัญหา:** รัน doctor ซ้ำ หรือดู `references/troubleshooting.md`

You write the script (`captions.js`: one shot = one beat of the line) and the chart as DATA (`scene.js`: series, beats, theme…); `scripts/line-graph.mjs` does data fetching, lint, voice, timing, sound, checks, cover, SRT and render. Everything is free and stays on the user's machine.

```bash
SK="<this skill's folder>/scripts/line-graph.mjs"    # e.g. ~/.claude/skills/genhaha-line-graph/scripts/line-graph.mjs (quote it)
node "$SK" doctor
```

## Look
Flat background, hairline axes, ONE line that draws itself segment by segment, ONE huge number that counts along the tip and lands on the exact real value at every milestone (dot + halo + soft pop), a year/month readout, one caption at a time, a source line. 9:16 (1080×1920: number on top, chart in the middle, caption in the lower third) or 16:9 (1920×1080: number + labels in the left column, the chart across the wide area, caption and source along the bottom). Kanit. Five themes: `light` (white + black hairline), `dark`, `paper` (warm sepia + red compare), `accent` (one coloured line, set `accent`), `neon` (navy + cyan glow). Kinds `line` `step` `area` `bars`. Optional second series, dashed reference lines, shaded periods, short notes. Intro recipes fill the first shot (people / waffle / pictogram / bars / year-ticker), ending recipes close it (drop-line / zoom / ×N or −N% ratio). Text stays in y 250–1520 and left of x 960 (9:16), or x 90–1830 and y 80–1000 (16:9). Never: emoji, glass cards, shake, images, invented numbers.

**User look wins.** If the user asked for a particular look, colour, theme or mood (or "same as my last clip"), use exactly that (`theme`, `accent`, `kind`) and keep it across the clip and the series. The variation menu in `references/line-graph-craft.md` is only for when no look was given: then choose a mood per topic and change theme / kind / intro / ending from clip to clip.

## Step 0 — ask the user first (once)
1. The topic and **where the numbers come from**: their own table or a source they trust, or "find it for me" (then use `line-graph data …`).  2. **With or without a narrator** — "ไม่ต้องมีเสียงพูด" = a silent clip (music + soft pops).  3. **Free or Pro** — free is the default; Pro uses the user's own provider key for better voices (optional, billed by the provider, never asked for in chat). "ตามสะดวก" = free.  4. Look: theme/colour if they have one.

## Steps
1. **Data first (real only)** — user numbers → `line-graph data csv <file>` or type them in; no numbers → `line-graph data worldbank --country THA --indicator <code> --from … --to …` or `line-graph data openmeteo --lat … --lon … --year … --monthly` (both keyless; they print `y`, `x`, the exact indicator name, the date and a source line and save the raw file under `data/`). A missing value is an error: cut the range or ask. NEVER invent, round-trip from memory or "make plausible" a number for a real topic; a fictional example must say so in `source`.
2. **Script** — read `references/line-graph-craft.md`. Pick 2–8 milestones (shots). `t` = spoken Thai (numbers as Thai words), `sub` = on-screen caption (digits). Thai ≈ 14.4 chars/s. A natural, different closing every clip.
3. **Scaffold** — `node "$SK" new <slug> --title "…" [--example fertility|internet|rain | --blank] [--silent] [--aspect 16:9]` (16:9 only when the user asks for แนวนอน / YouTube / TV / website; `node "$SK" aspect 16:9` switches an existing project — no data change, the engine re-flows) → `./videos/<date>_<slug>/` with a working demo to edit.
4. **Write** `captions.js` (shots → lines, unique keys) and `scene.js` (`window.LG_SCENE`: `y`, `x`, `beats` keyed by shot id, `source`, theme…). `node "$SK" catalog` lists every valid value. Never edit `engine/*`.
5. **Sync** — `node "$SK" sync` lints the data (named errors with a fix), writes the `<section>` list from the shots and the landing-pop cues. Repeat after any edit.
6. **Voice** — `node "$SK" voice` (cached per line; retry once if the free service throttles, never loop). It retimes everything to the voice. **Silent clip:** skip this step; the length is the shot times in `captions.js` (3–5 s each, use longer shots, the on-screen text must carry the meaning).
7. **Look** — `node "$SK" check` → `node "$SK" frames` → open `renders/frames/sheet.jpg` with Read and LOOK (there is a frame at every landing: the number must equal the real value, nothing overlaps, nothing under the caption). Fix, re-check.
8. **Cover** — `node "$SK" cover --title "…"` (default = a frame near the ending, `video.json → thumbnail.at`).
9. **Sound** — `node "$SK" music --mood calm|bright|none`, optional `sfx`.
10. **Render** — `node "$SK" render` → `renders/<slug>-final.mp4`, `.th_TH.srt`, `-summary.md`.
11. **Verify** — `node "$SK" frames --video renders/<slug>-final.mp4 --every 3`; you cannot listen: tell the user which numbers / English words to check in the voice.

## Rules that matter
- **Every series has a visible source** (`source: "ที่มา: World Bank WDI · SP.DYN.TFRT.IN"`) and the raw data file is kept in `data/` with its URL in `video.json → story.source_url` and every figure said aloud listed in `story.fact_notes`. Model data (ERA5, forecasts) is "ค่าประมาณ". No web address inside the on-screen source line.
- One shot = one beat: 3–5 s per shot, 2–8 milestones, never one picture longer than ~6 s (add a note / band / hold with a ref or the ending). Round in speech, exact on screen.
- Say what the number measures: `title` carries the unit; big numbers use `unit.scale` + a word (` ล้านคน`). `compare.y` has the same length as `y`; no gaps.
- Time things to spoken words: `at: "@b2:ครึ่ง"` (copy the word from `t`, Thai words, never a digit).
- Disclosure: `video.json → publish.ai_disclosure` is pre-filled (AI voice, code-drawn chart, data source on screen); keep it in the post.

<!-- key8-quality:start -->
## Quality bar (key8)

Before you write the script, read [../key8-director/SKILL.md](../key8-director/SKILL.md) and follow it. It covers:
- **Research:** sourced facts with their URLs, plus photos with the author and licence.
- **Script:** a hook in line 1, a turn at about 60 %, a natural ending, and `say` for numbers, years and names.
- **Look and fix:** a loop on frames from the real render, covering overlaps, clipped text, the safe area, wrong timing and numbers that disagree with the voice.
- **Delivery:** `out/video.mp4`, `video.jpg`, `video-script.txt` and `result.json` with its sources and checks.

When nobody can answer (a worker job), take this skill's defaults instead of asking.
<!-- key8-quality:end -->
