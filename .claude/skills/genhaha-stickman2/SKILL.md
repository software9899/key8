---
name: genhaha-stickman2
description: ทำคลิป "สติ๊กแมนสเก็ตช์" แนวตั้ง 9:16 สไตล์ปากกาวาดมือบนกระดาษขาว ตัวไม้ขีดหัวกลม 2 ตัวละครประจำ (หนุ่มเสื้อฮู้ดแดง กับนักธุรกิจเสื้อเชิ้ตขาวเนกไทดำ) ของประกอบแนวเงิน นิสัย ปฏิทิน กระปุก ตัวเลขเขียวนับขึ้น หน้าจอแยกซ้าย-ขวา เสียงเล่าเรื่องเป็นกันเอง 40–75 วินาที ฟรีทั้งหมด วาดด้วยโค้ดบนคอมของคุณใน Claude Code ไม่ต้องมี API key (โหมดโปรไม่บังคับ: ภาพสเก็ตช์ AI จาก key ของคุณเอง) Make a vertical 9:16 hand-sketched whiteboard stickman explainer (wobbly marker line on paper, red-hoodie everyman + black-tie businessman, money/habit props, green count-up numbers, split-screen) locally and free with edge-tts; optional Pro = AI sketch pictures with your own key.
---
<!-- genhaha:ba95890b09fd -->
# Stick Man 2 — pen-doodle explainer (runs locally, free)

## วิธีใช้ (สำหรับผู้ใช้ — Claude ข้ามส่วนนี้ได้)

**ทำอะไรได้:** ทำคลิปอธิบายแนวสติ๊กแมนวาดมือ: กระดาษขาวมีเกรนบางๆ เส้นปากกาดำสั่นไหวเหมือนวาดสด ตัวไม้ขีดหัวกลมสีขาว มี 2 ตัวละครประจำเรื่อง คือ “หนุ่มเสื้อฮู้ดแดง” (คนธรรมดา) และ “นักธุรกิจ” (เสื้อเชิ้ตขาว เนกไทดำ สีหน้ามั่นใจ) พร้อมของประกอบแนวเงินและนิสัย เช่น กระปุกใส่แบงก์เขียว ปึกแบงก์ เหรียญ หมูออมสิน ปฏิทินติ๊กถูก โต๊ะเรียน ถุงขนม แก้วกาแฟ ลูกศรขึ้น-ลง ตัวเลขเขียวตัวใหญ่ที่นับเพิ่มขึ้น ชิปปฏิทิน “1 YEAR” และหน้าจอแบ่งซ้าย-ขวา (นิสัยแย่ vs นิสัยดี) เหมาะกับคลิปเรื่องเงินในชีวิตประจำวัน นิสัย และการเปรียบเทียบสั้นๆ ยาว 40–75 วินาที ฟรีทั้งหมด วาดด้วยโค้ดบนคอมของคุณ ไม่ต้องมีบัญชีหรือ API key

**ต้องมีอะไร:** Claude Code บนคอม (Mac, Windows หรือ Linux; ทดสอบจริงบน macOS) พร้อม Node.js 22+, ffmpeg, Python กับ edge-tts (หรือ uv) และ Chrome หรือ Edge และต่ออินเทอร์เน็ตได้ ถ้าไม่มี Chrome ให้รัน `stickman2 chrome` ใช้บน claude.ai เว็บไม่ได้ เพราะต้องเรนเดอร์บนเครื่องของคุณ

**ติดตั้ง:** แตก zip ลงโฟลเดอร์สกิล เช่น `mkdir -p ~/.claude/skills && unzip -o ~/Downloads/genhaha-stickman2.zip -d ~/.claude/skills/` แล้วเปิด Claude Code ใหม่ พิมพ์ `/skills` จะเห็นสกิลนี้ ครั้งแรกบอก Claude ว่า “เช็กเครื่องให้หน่อย” (รัน doctor)

**พิมพ์สั่งอย่างไร:** เช่น
- “ทำคลิปสติ๊กแมนสเก็ตช์ กาแฟวันละแก้ว ปีหนึ่งเสียเท่าไหร่ 50 วินาที”
- “ทำคลิปตัวไม้ขีดวาดมือ ออมวันละ 50 บาท ครบปีได้เท่าไหร่ ใช้หนุ่มฮู้ดแดงกับนักธุรกิจ”
- “ทำคลิปสเก็ตช์เทียบสองนิสัย ซื้อขนมทุกวัน กับหยอดกระปุกทุกวัน เสียงผู้หญิง”

**ได้อะไรกลับมา:** MP4 แนวตั้ง 1080×1920 พร้อมเสียงเล่าเรื่อง เสียงประกอบเบาๆ เพลงประกอบเบาๆ ไฟล์ซับ SRT และภาพปก อยู่ใน `./videos/<วันที่>_<ชื่อ>/renders/`

**โหมดโปร (ไม่บังคับ):** ใช้ key ของคุณเองเพิ่มได้ 2 อย่าง (1) เสียงเล่าเรื่องที่ธรรมชาติขึ้น (Gemini, ElevenLabs, OpenAI, Cloudflare) (2) **ภาพสเก็ตช์จาก AI** ต่อฉาก (แนะนำ OpenAI gpt-image คุณภาพ low ราว 8–10 ภาพต่อคลิป) แล้วโค้ดใส่ตัวเลข ชิป ซับ และของที่ขยับทับบนภาพ ถ้าไม่มี key หรือเรียกไม่สำเร็จ ฉากนั้นจะใช้ภาพวาดด้วยโค้ดแบบฟรีให้อัตโนมัติ ดู `references/ai-prompts.md` และ `references/ai-providers.md`

**ถ้าติดปัญหา:** รัน doctor ซ้ำ หรือดู `references/troubleshooting.md`

You write a short, factual script and the scene code (`K.scene / K.man / K.prop / K.num / K.chip`); `scripts/stickman2.mjs` does the voice, word timing, checks, sound, cover, SRT and render. Free path costs $0. The optional Pro path adds AI sketch plates (`plate`) from the user's own key.

```bash
SK="<this skill's folder>/scripts/stickman2.mjs"   # e.g. ~/.claude/skills/genhaha-stickman2/scripts/stickman2.mjs (quote it)
node "$SK" doctor                                  # once: Node 22+, ffmpeg, python3+edge-tts (or uv), npx, Chrome
```

In a cloud sandbox (paths like `/mnt/skills/…`, no Chrome, slow network) run `node "$SK" doctor --online` first; if `speech.platform.bing.com` is blocked the free voice cannot work: tell the user which hosts are blocked and stop, do not loop. If `doctor` shows something missing, tell the user the exact install line it printed and wait; the one exception is Chrome: when it is the only thing missing run `node "$SK" chrome` yourself (one-time ~100 MB), then `doctor` again. Every project command takes `--project <dir>` (default: current directory).

## Look

Vertical 1080×1920. Off-white paper (#fbfaf5) with a very light grain; optional faint scan-lines (`StickKit("#svg", { scan: true })`). Black marker line (#161616, 6 px, round caps) that **wobbles like a hand drawing**: an SVG displacement filter whose seed changes 6 times a second (deterministic, a pure function of time — it is not camera shake). Flat spot colours only: red hoodie (#e03a2e), green money (#3fae4d), wood brown, soft yellow; no shadows, no gradients, no glass cards, no emoji, no shake. Mostly white space.
- **Cast (2 recurring characters, define once and reuse):** `hoodie` = the everyman, round white head, black spiky hair, RED hooded sweatshirt (hood down, drawstrings, pocket), dark trousers. `suit` = the businessman, round white head, neat black hair, WHITE shirt + BLACK tie, confident half-lidded eyes, one raised brow. 18 other presets from the stickman kit stay available (`node "$SK" cast`).
- **Faces:** neutral happy sad worried surprised think angry tired sleep + `wide` `confident` `excited` `flat` `nervous` (sweat drops) + smirk shout cry sleepy blush-love sweat-smile wink laugh.
- **Props:** `jar` (`api.fill(0..1)` fills it with green notes), `cash` (`n` stacks), `coin`, `piggy`, `wallcal` (`api.ticks(n)`), `yearchip` ("1 YEAR"), `desk`, `coffee`, `snack`, `arrowup`, `arrowdown`, `splitline` (red cross left, green tick right), `question`, `phone`, … and `K.num(parent,{x,y,size})` = big green number that counts up (`.show(t, t0, {from,to,dur,prefix,suffix})`).
- **Chips (top, y 270–650):** white rounded boxes, 5 px black outline, Kanit 700, one **red** word in `[brackets]`; `small: true` makes a neutral note chip (e.g. "ตัวเลขเป็นตัวอย่างคำนวณ"). **Subtitle (from y 1488):** white Kanit 800 with a thick black stroke, accent words yellow, the spoken word pops in.
- **Pacing:** one picture per 3–6 s, cut at the line start (`at(key) - 0.12`), something moves in every picture (a number counting, ticks appearing, a jar filling), slow 5 % push-in, props pop in with a small bounce.
- **Lanes:** chips y 270–650 · props y 700–1000 · characters stand on y 1410 · subtitles y 1488+. Text only in y 250–1520, nothing right of x 960 below y 900. A character never covers a chip or the subtitle lane.

## Step 0 — ask the user first (topic, characters, free or Pro)

Ask **once**, in one short friendly message in the user's language (use the question tool if you have one). Skip what the user already answered; never ask more than this once; "ตามสะดวก" / "แล้วแต่" / a hurry = defaults.

1. **Topic and who:** the subject; default both characters (hoodie everyman + suit businessman); voice a man (default) or a woman.
2. **Free or Pro** — offer exactly two choices, free first and the default:
   - **ฟรีเลย (แนะนำสำหรับเริ่มต้น)** — everything is drawn by code, nothing to set up (edge-tts voice).
   - **โหมดโปร ใช้คีย์ของคุณเอง — ไม่บังคับ** — in ONE line: AI-drawn sketch pictures per scene (about 8–10 pictures, billed by the provider to the user's account) and a more natural voice. The clip never needs it.

Free or no answer → go free and never mention Pro again. Pro → follow **Pro mode** below. Never ask for a key in the chat.

## Steps

1. **Brief.** Topic, characters, language (`th` default or `en`), length (40–75 s). Facts must be checkable; only simple arithmetic and general statements; no invented statistics, studies or quotes; no investment advice and no product recommendations. Put a small neutral chip ("ตัวเลขเป็นตัวอย่างคำนวณ") where a number is only an example.
2. **Script.** Read [references/stickman2-craft.md](references/stickman2-craft.md): hook in the first line, events not rules, one shot = one picture, a natural different closing. Thai ~14.4 chars/s (50 s ≈ 720 chars).
3. **Scaffold.** `node "$SK" new <slug> --title "…" [--cover "line 1|[accent line 2]"] [--lang en] [--voice <edge voice>]` → `./videos/<date>_<slug>/` with a working demo ("ขนมวันละ 20 บาท ปีหนึ่งเท่าไหร่", ~25 s, both characters). Use it as the pattern, or `--blank`. `node "$SK" cast` draws the cast/face/prop sheet (open `stickman2-cast/cast-*.jpg`).
4. **Script → `captions.js`.** Shots → chunks: `t` (with `[accent]`), `key`, optional `say` (what the voice reads, e.g. digits written as words), `voice`, `sfx`, `pause`. One chunk = one subtitle = one voice line ≤ ~55 Thai characters.
5. **Scenes → `index.html`.** One `<section data-shot="id">` per shot; `LIST` cut points; one `{ const S = K.scene(id,{bg:"paper"}) … upd[id] = (t)=>{…} }` block per shot (copy the demo). `bg: "paper"` is the default look; `floor:false` removes the floor scribble (split screens). Kit API: [template/README.md](template/README.md).
6. **(Pro only) Plates.** See **Pro mode**: `node "$SK" plate --shot <id> --scene "<english>"` per shot; wrap that shot's drawing in `K.plateOr(S, "<id>", () => { …code-drawn scene… })` so it falls back by itself.
7. **Voice.** `node "$SK" voice` (edge-tts per line, cached, tempo to 14.4 chars/s, word timing for karaoke). If lines are missing the free service is throttling: wait a minute, run once more; then STOP and tell the user (own provider key or own computer). Re-run after every script change.
8. **Check.** `node "$SK" check` (HyperFrames lint + chip hold + safe area). Fix every error and chip warning (green-number "contrast" notes are expected: the number has a thick black outline).
9. **Look.** `node "$SK" frames` → **open `renders/frames/sheet.jpg` with Read and look**: sketch feel, both characters recognisable, right prop and chip word per line, nothing over the chips or subtitle lane. `--at 1.2,3.4` for specific moments.
10. **Cover.** `node "$SK" cover --title "ขนมวันละ 20|[ปีหนึ่งเท่าไหร่]" --at 3`; look at `renders/cover.jpg`.
11. **Sound.** `node "$SK" sfx --list`; `node "$SK" music --mood playful|calm|bright|none`.
12. **Render.** `node "$SK" render` → `renders/<slug>-final.mp4`, `.th_TH.srt`, `-summary.md`. `render --audio-only` for sound-only edits.
13. **Verify.** `node "$SK" frames --video renders/<slug>-final.mp4 --every 3`; read the sheet. You cannot listen: tell the user which numbers (written as words), names and English words to check.

## Rules that matter

- **Real facts only.** Arithmetic you can verify (20 × 365 = 7,300), general statements, no invented statistics/studies/experts/quotes, no investment advice, no product or brand recommendations. Money numbers are examples: say so with the small neutral chip.
- **Events, not rules**; no "กฎข้อ N" cards. **No emoji**, no glass cards, no shake.
- **Characters:** `hoodie` and `suit` defined once, reused unchanged; each stays on the same side of the screen; never cover chips or subtitles. Generic stickmen only — never copy a copyrighted character.
- **Natural, different closing** every clip (a question or invitation that fits the topic; never the same stock line).
- **Deterministic:** every frame is a pure function of time; no `Math.random()` / `Date.now()`; build once, update in `upd[id](t)`.
- **Speaking rate:** ≈ 14.4 Thai chars/s (`voice.rate`); do not slow the voice to fill time, add a shot.
- **AI pictures are labelled:** a clip with AI plates keeps `video.json → ai_disclosure` and says "ภาพสร้างด้วย AI" in the summary.
- Deliver `renders/<slug>-final.mp4` (+ `.srt`, `cover.jpg`, `-summary.md`) only.

## Voices (edge-tts, free; `node "$SK" voice --list th-TH`)

Thai: `th-TH-NiwatNeural` (man, default), `th-TH-PremwadeeNeural` (woman). English: `en-US-GuyNeural` / `en-US-AndrewNeural`, `en-US-AriaNeural` / `en-US-JennyNeural`. Set `video.json → voice.voice`.

## Pro mode (optional)

Free is the default and always complete. Pro swaps in better voices and/or AI sketch pictures through the **user's own** API key. It is never required, never pushed twice, and never blocks the clip.

**What Pro adds here:** (a) a premium narrator (Gemini / ElevenLabs / OpenAI / Cloudflare); (b) **AI picture plates**: one sketch-style 9:16 picture per scene in the locked look (white page, red-hoodie everyman + black-tie businessman), animated by the clip (slow push-in/pan, chips, count-up numbers, popping props). Best result in our tests: **OpenAI gpt-image, quality low** (`--provider openai`); Gemini image is a good second; Cloudflare FLUX schnell is not recommended for this look (see [references/ai-prompts.md](references/ai-prompts.md)). Keep it to ≈ 8–10 plates per clip.

When the user picks Pro:
1. Run `node "$SK" keys`: it prints `set` / `not set` per provider (never a value), what each unlocks and the exact line to add. Guide: https://videos.genhaha.com/skills#keys. Suggest the easiest first (OpenAI: one key for pictures and voice; Gemini: one key for both).
2. A key is `not set`? Walk them through it one small step at a time: they put it in their shell profile or run `node "$SK" keys --prepare` and paste the key after the `=` themselves. **Never ask for a key in the chat, never print, echo, log or save one.** If the user pastes one anyway: do not use or repeat it; tell them to delete the message and rotate the key.
3. Use it:
   - voice: `node "$SK" voice --provider elevenlabs` (or `gemini` | `openai` | `cloudflare`; `edge` = free). ElevenLabs gives exact karaoke timing.
   - pictures: first write `plates.json` (`{ "hook": { "scene": "<english>", "cast": "everyman" }, … }`) or call per shot: `node "$SK" plate --shot hook --scene "the everyman in the red hoodie holds a bag of chips and smiles" --cast everyman --provider openai` → `assets/gen/plate-hook.png` and `plates.js`. The tool prepends the locked style + the character block and appends "pure white background, no text" + negative notes ([references/ai-prompts.md](references/ai-prompts.md)). `plate --all` makes every missing plate and stops at the first failure; `--dry-run` prints the request without calling the network; the project cap is 12 pictures. **Look at every plate** before using it (faces right, no text/letters, hoodie red, tie black); regenerate once at most, never loop.
   - in `index.html`: `K.plateOr(S, "hook", () => { …code-drawn scene… })`, then add only the overlays (chips, `K.num` count-up, arrows, `jar`/`cash` pops) in both versions. The kit places a plate at 86 % size low on the page (box x 75, y 330, 930×1395), so chips (y 270+) and the `K.num` count-up (put it in `S.top`, the fixed overlay layer, at y ≈ 510) sit in the empty top.
4. **Fallbacks are automatic:** no key → free path with one note; a call fails (wrong key, no credit, rate limit) → `plate` exits 3 and that shot keeps its code-drawn scene; the voice step redoes the clip with edge-tts. Tell the user in ONE friendly line ("ใช้ภาพวาดฟรีแทนให้แล้ว คลิปไม่ได้รับผลกระทบ"), do not retry in a loop.

Keys are read only from environment variables or the project `.env`, are sent only to that provider's own API host, and are never shown. Details: [references/ai-providers.md](references/ai-providers.md).

## Network and privacy

Only these touch the network: the one-time installs `doctor` explains (ffmpeg, edge-tts, HyperFrames via npx and its Chrome) and edge-tts reading the script aloud (Microsoft's free read-aloud service). Fonts and GSAP ship inside the project. Only if the user opts in does the script text or a picture prompt go to the chosen provider's API with their own key. Problems: [references/troubleshooting.md](references/troubleshooting.md).

## Make the user feel good (applies to every message)

- **Warm and short.** Reply in the user's language, plain words, no jargon. Start with one friendly line that shows you understood the idea, not a checklist.
- **Say what is happening** before a slow step (voice, plates, render) in one line with a rough time; a 40 s clip renders in about a minute.
- **Setup problems are never the user's fault:** one clear fix in everyday words, then continue. No stack traces.
- **Offer, don't interrogate:** at most one question before starting, with a recommended default.
- **Celebrate the result:** the file, a one-line summary of what the clip shows and one natural, different invitation to tweak it.

## Reply

Path of the MP4, length, characters and voice used, whether the pictures are code-drawn or AI plates (and which provider), what you checked in the frames, and which numbers (as spoken), names or English words the user should listen for.

<!-- key8-quality:start -->
## Quality bar (key8)

Before you write the script, read [../key8-director/SKILL.md](../key8-director/SKILL.md) and follow it. It covers:
- **Research:** sourced facts with their URLs, plus photos with the author and licence.
- **Script:** a hook in line 1, a turn at about 60 %, a natural ending, and `say` for numbers, years and names.
- **Look and fix:** a loop on frames from the real render, covering overlaps, clipped text, the safe area, wrong timing and numbers that disagree with the voice.
- **Delivery:** `out/video.mp4`, `video.jpg`, `video-script.txt` and `result.json` with its sources and checks.

When nobody can answer (a worker job), take this skill's defaults instead of asking.
<!-- key8-quality:end -->
