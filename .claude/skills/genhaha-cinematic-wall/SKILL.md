---
name: genhaha-cinematic-wall
description: "ทำคลิปสารคดีแนวกระดานสืบสวน กล้องตัวเดียวเคลื่อนต่อเนื่องบนกระดานคอร์กผืนเดียว ภาพถ่ายจริงปักหมุด หนังสือพิมพ์ฉีกขอบ ตราประทับ ตัวเลขนับ ปากกาวง เชือกแดง และแผนที่ ทุกอย่างลงตรงคำที่ผู้บรรยายพูด 16:9 หรือ 9:16 ตัวหนังสือไทยบนกระดานได้ หาภาพสาธารณสมบัติจาก Wikimedia Commons พร้อมเครดิตให้ เหมาะกับประวัติศาสตร์ คดีดัง เรื่องจริงแปลกๆ ประวัติแบรนด์ การเงิน วิทยาศาสตร์ เส้นทางท่องเที่ยว มี 12 ลุคกับหลายเลย์เอาต์ ไม่หน้าตาเดิมทุกคลิป เสียงพากย์ไทยฟรี (edge-tts) ทำงานบนคอมของคุณใน Claude Code ไม่ต้องมี API key English: make a documentary clip on a cinematic evidence wall (one continuous camera over pinned photos, torn clippings, stamps, rolling numbers, pen marks, red string and maps, every hit on the spoken word), 16:9 or 9:16, public-domain archive photos with credits, free edge-tts voice, runs locally in Claude Code, no API key. JavaScript port of cinematic-skill (MIT)."
---
<!-- genhaha:88aa269c9c45 -->
# Cinematic evidence wall (runs locally, free)

## วิธีใช้ (สำหรับผู้ใช้ — Claude ข้ามส่วนนี้ได้)

**ทำอะไรได้:** ทำคลิปสารคดีสั้น 20–90 วินาที แนวนอน 16:9 (YouTube/ทีวี) หรือแนวตั้ง 9:16 กล้องตัวเดียวเคลื่อนต่อเนื่องบนกระดานสืบสวนผืนเดียว มีภาพถ่ายจริงปักหมุด หน้าหนังสือพิมพ์ฉีกขอบ เอกสาร ตราประทับ ตัวเลขนับขึ้น ปากกาวงและไฮไลต์ เชือกแดงโยงหลักฐาน และแผนที่โลกพร้อมเส้นทาง ทุกอย่างโผล่ตรงคำที่ผู้บรรยายพูด กล้องเลือกมุมเองได้ ตัวหนังสือไทยบนกระดานได้ สกิลช่วยค้นภาพสาธารณสมบัติจาก Wikimedia Commons และเขียนเครดิตให้ เหมาะกับประวัติศาสตร์ คดีดัง เรื่องจริงแปลกๆ ประวัติแบรนด์หรือผู้ก่อตั้ง ไม่เหมาะกับเรื่องที่ไม่มีภาพเลย แอนิเมชันตัวละคร หรือคลิปตัดถี่ ฟรี ไม่ต้องมี API key

**หน้าตาไม่ซ้ำกัน:** มี 12 ลุคของกระดาน (คอร์ก แฟ้มคดี กระดาษกริด ฟ้าไซยาโนไทป์ กำมะหยี่ ฯลฯ) 7 เกรดสีภาพ ของบนกระดาน 21 ชนิด รวม `art` = ภาพวาด SVG ที่ Claude วาดเองได้ (โพสต์อิต ใบเสร็จ พาดหัวข่าว ไทม์ไลน์ ป้ายชื่อ รายการเช็ก แถบดำปิดข้อความ) และเลย์เอาต์ 7 แบบ ใช้ตารางสูตรใน `references/cinematic-wall-craft.md` เลือกให้เหมาะกับเรื่อง ลอง `cinematic-wall new demo1 --demo money` (ไม่ต้องมีภาพถ่ายเลย) หรือ `--demo art` (ภาพวาด SVG: ป้ายร้าน ผังร้าน จักรยาน)

**ต้องมีอะไร:** Claude Code บนคอม (Mac, Windows หรือ Linux) พร้อม Node.js 22+, ffmpeg, Python กับ edge-tts (หรือ uv) และ Chrome หรือ Edge (ตัวใดตัวหนึ่ง) ไม่ต้องมีการ์ดจอ ต่ออินเทอร์เน็ตได้ตอนสร้างเสียงพากย์ ตอนค้นภาพ และครั้งแรกที่ใช้ HyperFrames ถ้าเครื่องไม่มี Chrome ให้รัน `cinematic-wall chrome` ใช้บน claude.ai เว็บไม่ได้ เพราะต้องเรนเดอร์บนเครื่องของคุณ

**ติดตั้ง:** แตก zip ลงโฟลเดอร์สกิล เช่น `mkdir -p ~/.claude/skills && unzip -o ~/Downloads/genhaha-cinematic-wall.zip -d ~/.claude/skills/` แล้วเปิด Claude Code ใหม่ พิมพ์ `/skills` จะเห็นสกิลนี้ ครั้งแรกบอก Claude ว่า "เช็กเครื่องให้หน่อย" (รันคำสั่ง doctor)

**พิมพ์สั่งอย่างไร:** เช่น
- "ทำคลิปสารคดี 60 วินาที เรื่องโมนาลิซาถูกขโมยจากลูฟวร์ปี 1911 ใช้ภาพจริง"
- "ทำคลิปแนวกระดานสืบสวน เล่าประวัติแบรนด์ของฉัน ใช้รูปในโฟลเดอร์นี้ แนวนอน 16:9"
- "ทำคลิปแนวตั้ง 30 วินาที เรื่องเครื่องบินของอมีเลีย เอียร์ฮาร์ตหายไป มีแผนที่เส้นทาง"
- "แก้คลิปเมื่อกี้ ให้ตราประทับลงตรงคำว่าจับได้ แล้วเรนเดอร์ใหม่"

**ได้อะไรกลับมา:** MP4 1920×1080 (หรือ 1080×1920) พร้อมเสียงพากย์ เพลง และเสียงประกอบ ไฟล์ซับ SRT สรุปงาน และไฟล์เครดิตภาพ (`assets/photos/CREDITS.md`) อยู่ใน `./videos/<วันที่>_<ชื่อ>/renders/` ฟังเสียงและดูการเคลื่อนไหวก่อนโพสต์เสมอ

**เสียงให้ดีขึ้น (ไม่บังคับ):** ใช้เสียงฟรี edge-tts ได้เลย ถ้าอยากได้เสียงธรรมชาติขึ้น ใส่ key ของ Gemini, ElevenLabs, OpenAI หรือ Cloudflare ได้ ดู `references/ai-providers.md` (key อยู่ในเครื่องคุณเท่านั้น ห้ามพิมพ์ในแชต) ถ้าไม่มี key หรือเรียกไม่สำเร็จ จะใช้แบบฟรีให้อัตโนมัติ เพลงและเสียงประกอบสังเคราะห์เองฟรี

**ถ้าติดปัญหา:** รัน doctor ซ้ำ หรือดู `references/troubleshooting.md`

**เครดิต:** แนวคิดกล้องเดียว สปอตไลต์ และชนิดของบนกระดาน พอร์ตเป็น JavaScript จาก cinematic-skill (MIT, https://github.com/Moh4696/cinematic-skill) ดู `template/LICENSE-cinematic-skill.txt` · แผนที่ Natural Earth (สาธารณสมบัติ) · ฟอนต์ Oswald, Kanit, Courier Prime, Noto Serif Thai (SIL OFL) · GSAP (GreenSock standard no-charge licence) · ภาพตัวอย่างสาธารณสมบัติ (`template/THIRD-PARTY.md`)

You write the script (`captions.js`), choose the photos and write the wall as data (`scene.js`: clusters of photos, stamps, numbers, pen marks, strings and maps, each timed to a spoken word; plain data, never functions). `scripts/cinematic-wall.mjs` finds archive photos, validates, voices, times, plans the camera, makes the sound, snapshots, cover, SRT and render. Everything is free and stays on the user's computer.

```bash
SK="<this skill's folder>/scripts/cinematic-wall.mjs"    # e.g. ~/.claude/skills/genhaha-cinematic-wall/scripts/cinematic-wall.mjs (quote it)
node "$SK" doctor                                          # Node 22+, ffmpeg, bundled kit, Chrome, HyperFrames, edge-tts
```
If `doctor` shows something missing, tell the user the exact install line it printed and wait. Every command takes `--project <dir>` (default: current directory).

## Look
- One canvas, 1920×1080 by default (`--aspect 9:16` for 1080×1920). A board under one continuous camera with handheld drift, a spotlight that follows it, film grain, vignette and motion blur on fast moves. Every frame is a function of time.
- Looks (12): `wall` cork, `slate`, `charcoal`, `paper`, `studio`, `blueprint`, `night`, and newer `office` (light grey-blue felt), `casefile` (manila folder), `graphpaper` (light grid), `cyanotype` (bright blueprint), `velvet` (burgundy felt).
- Items (21): `photo` (pinned print with a paper border, or `paper: true` torn clipping; `frame: polaroid | tape | clip`; red name `label`), `doc` (typeset recreation), `card`, `text` (big distressed type, optional colour block `bar`), `counter` (number rolling up), `stamp` (`solid: true` for a block that reads), `pen` (ellipse, underline, strike, arrow, highlight), `string` (red string pin to pin), map `marker` / `pin` / `route` / `fill` (217 countries built in), `dots`, and newer `note` (sticky note), `receipt`, `headline` (newspaper strip), `timeline` (dated ticks), `plate` (`dymo | brass | tag | badge`), `list` (bullet card, a good summary), `redact` (black bar over a document), and `art` (YOUR drawing, see "Draw your own art"). Thai works on every item.
- Layouts: put `layout: row | column | grid | ring | timeline | stack | scatter` on a cluster (or the top of the scene) and the items without x / y place themselves; `flow: "auto"` runs the clusters top to bottom in 9:16. Ending camera: `end: wall | last | hero | <item or cluster id>`. 9:16 subtitles: `subTop` (px). Hook: `hook.pos`, `hook.size`.
- Photos are graded into one look (`grade: sepia | bw | natural | duotone | cold | warm-film | noir`; one photo can have its own `grade`). Subtitles (Kanit, karaoke accent) sit at the bottom; an optional two-line hook title shows from frame 1.
- Safe areas: 16:9 text inside x 90–1830, y 60–1000; 9:16 inside y 250–1520 (the kit places subtitles and the hook; keep board text inside the frame where the camera lands).
- Never: emoji, glass cards, a fake document presented as real, an AI picture presented as a real event or person, invented quotes, a name or slug chip.

## Draw your own art (`art`)
You can draw pictures yourself as SVG and put them on the wall with the `art` item (a drawing with its own colours: no photo grade, no border, no pin, soft shadow, pops in like a photo, crisp at any zoom). Locally there is no `add_svg` tool: **write the SVG file and save it as `assets/user/<name>.svg`** (`<name>` = letters, digits, - or _), then look at it (`snapshot`) and use it:
`{ id: "sign", type: "art", src: "assets/user/shop-sign.svg", w: 2400, rot: -2, at: "e2@ป้าย", label: "ป้ายร้าน" }`.
- **File rules** (same as the cloud tool): plain SVG with `viewBox` + `width` + `height` (the kit needs the size to fit it), only shapes, paths, gradients, `g`, `defs`, `use`; no `<script>`, `<image>`, `<foreignObject>`, `<style>`, external links or `url()` except `url(#id)`. Flat vector, 4-6 colours, line weight at least 6 units on a 1000-wide box, no text baked in (words go in `label`, `plate`, `text`), no emoji, no real brands or likenesses. A `.png` with alpha also works (at least ~2000 px wide).
- **Options**: `w` (hero 1800-3200), `h` (fit inside w x h), `rot`, `shadow: true|false`, `frame: none (default) | tape | pin | paper`, `tone: none` (default; or a photo grade name to match grey photos, at the cost of crispness), `label`, `labelAt`, `behind: true` (a backdrop item). A cluster can have `backdrop: { src: "assets/user/street.svg", w: 4600 }`: a drawn scene behind its items (never a camera hero). Pens, markers and stamps can sit ON a drawing: `on: "sign", fx: 0.5, fy: 0.9`. `art` joins `layout` and the automatic camera.
- **Palette by look**: dark boards (`wall slate charcoal night velvet blueprint cyanotype`): cream / warm light shapes + one bright accent, no navy outlines. Light boards (`studio office graphpaper paper casefile`): deep navy / brown outlines, mid fills, a mustard or red accent. One SVG per colourway.
- **Draw vs photo**: draw plans, diagrams, signs, props, places that do not exist, backdrops; use photos for real people and events. **Drawn art never stands in as evidence of a real event or a real person**; put a `plate` "ภาพวาดประกอบ" on screen when it could be mistaken for real.
- Try it: `cinematic-wall new art1 --demo art` (street backdrop, shop sign, floor plan, bike: all flat SVG in `assets/user/`). `sync` / `check` report a missing or wrongly named art file.

## Step 0 — ask the user first (once)
Ask **once**, in one short friendly message in the user's language; skip what is already answered; "ตามสะดวก" = defaults.
1. **The story** and the facts it rests on (sources?); 2. **Length** (default 60 s) and **shape** (16:9 default, or 9:16) and language (Thai default); 3. **Pictures**: archive photos found for them on Wikimedia Commons (default) or their own photos (a folder); 4. **Voice**: free edge-tts by default (Pro with the user's own key is optional).

## Steps
1. **Brief** — story, sources, length, shape, look. Real stories need real facts: write them with sources in `video.json → story.fact_notes` and `publish.sources`; say what you could not verify.
2. **Craft** — read `references/cinematic-wall-craft.md` (story shape, **the recipes table: choose look, grade, hook shape, layout, items and ending for THIS story**, the wall layout, time anchors, camera, weaknesses). Do not reuse the last clip's look, first picture, hook shape and ending. A new clip = rewrite `captions.js` and `scene.js`; never the `cw-*.js` kit files.
3. **Scaffold** — `node "$SK" new <slug> --title "…" [--aspect 9:16] [--blank] [--lang en] [--silent]` → `./videos/<date>_<slug>/` with the working 25 s demo to edit (`--blank` = 2 shots, no photos; `--demo money|science|route|art` = a recipe demo that needs no photos at all; `art` ships its own drawings).
4. **Photos** — `node "$SK" photos search "<the archive's own words>"` → pick `[free]` hits → `node "$SK" photos get "File:…" --as <name>` (into `assets/photos/`, credit row in `assets/photos/CREDITS.md`). The user's own files: copy them into `assets/photos/`. Look at every photo before you use it.
5. **Script** — `captions.js`: one chunk per spoken line with a unique `key`, numbers as words in `say`, `[highlight word]`. Thai ≈ 13 characters per second (calm documentary pace). Hook in the first line, time only moves forward after the opening.
6. **Scene** — `scene.js`: `const SCENE = { look, grade, hook, clusters: [ { id, items: [ … ] }, { id, map: { center: [lat, lon], span, places: { … } }, items: [ … ] } ] }`. Clusters sit left to right in story order; items are offsets from the cluster centre in world px (4K at zoom 1; a photo is 2000–2800 wide). Time every hit to a word: `at: "e4@หนึ่งหมื่น-0.2"`. Leave `shots` out for the automatic camera (one framing per line, pull back on far moves, whole wall at the end) or write `shots: [{ at, on, zoom }]`. `node "$SK" catalog` lists every key.
7. **Sync + lint** — `node "$SK" sync [--plan]` (the page's own validator: every error names the item and a "did you mean"; missing photo files; writes the `<section>` list).
8. **Voice** — `node "$SK" voice` (free edge-tts, cached per line, word timings; if throttled wait a minute and retry once, never loop). Then `sync` again (word-anchored times follow the voice).
9. **Check** — `node "$SK" check`: scene errors, script warnings, `publish.ai_disclosure`, page opens in Chrome, HyperFrames check, safe area for the shape. Fix every error.
10. **Look** — `node "$SK" snapshot` (one frame per line) and `--at 2,9,16`, then Read `renders/frames/sheet.jpg`. Check: the hero is lit and readable, nothing important cut by the frame or hidden by the subtitle, no empty board mid-line, labels do not collide.
11. **Cover** — `node "$SK" cover --at 3` (a frame with the subtitle hidden; it becomes the first 0.1 s).
12. **Sound** — `node "$SK" sfx` places the film's own sounds (pins, paper, stamps, pens, counters, whooshes on camera whips); `video.json → music { mood: dark|calm|warm|bright|playful|none, level 0.12 }`. Quiet beats loud.
13. **Render** — `node "$SK" render` → `renders/<slug>-final.mp4`, `<slug>.th_TH.srt`, `-summary.md`. About 1.3–2 s of render per second of clip on a laptop; no GPU needed.
14. **Verify** — `node "$SK" frames --video renders/<slug>-final.mp4 --every 3` and Read the sheet. You cannot listen: tell the user which names and foreign words to check by ear. Give them `assets/photos/CREDITS.md` for the post.

## Rules that matter
- Vary clip to clip: the look, the first picture (photo, counter, map, plate + notes, headline, receipt), the hook wording shape (question, number, claim, name + years, contrast) and the ending (whole wall, last cluster, summary list, question headline, solid stamp, badge plate). Never the same dark cork wall with a photo, a stamp and a counter by default.
- A stamp that must be read: `size` 330+ and `solid: true`; keep the first picture away from the hook; in 9:16 use `flow: "auto"` and `end: "last"` (or an end card `list` / `headline` with `end: "<id>"`).
- Scene data is plain data: no functions, no `=>`, no URLs; `sync` rejects code. Keys come from the catalog.
- One hero per line; a hit lands on the spoken word, not on the line start. Show a phrase one way (typed on the board or on a real document, never both).
- Real photos and documents get credits. A document drawn in code is a recreation and quotes only words that were really written. AI pictures may illustrate, never stand in as evidence of a real event or a real person. Never present a guess as a statistic.
- Keep clusters that follow each other close together (far camera moves blur); put the closing words near the last cluster.
- Say what you could not check: unless the user says so, nobody has listened to the audio or watched the motion of your clip.
- Ship only `renders/<slug>-final.mp4` + `.th_TH.srt` + `-summary.md` + the photo credits. Do not publish or upload anything unless the user asks. Keys are optional and only for voices; never print or store them; if a call fails use the free voice.

<!-- key8-quality:start -->
## Quality bar (key8)

Before you write the script, read [../key8-director/SKILL.md](../key8-director/SKILL.md) and follow it. It covers:
- **Research:** sourced facts with their URLs, plus photos with the author and licence.
- **Script:** a hook in line 1, a turn at about 60 %, a natural ending, and `say` for numbers, years and names.
- **Look and fix:** a loop on frames from the real render, covering overlaps, clipped text, the safe area, wrong timing and numbers that disagree with the voice.
- **Delivery:** `out/video.mp4`, `video.jpg`, `video-script.txt` and `result.json` with its sources and checks.

When nobody can answer (a worker job), take this skill's defaults instead of asking.
<!-- key8-quality:end -->
