---
name: genhaha-stickman
description: ทำคลิป "ก้างเล่าเรื่อง" ตัวไม้ขีดหัวกลมแนวตั้ง 9:16 สไตล์ Behind the Mind พื้นสีเรียบ ชิปขาวมีคำเน้นแดง ซับขาวขอบดำหนา เสียงเล่าเรื่องเป็นกันเอง เหมาะกับคลิปความรู้รอบตัว พฤติกรรม ไลฟ์สไตล์ 30–75 วินาที มีตัวละครให้เลือกหลายแบบ บนคอมของคุณใน Claude Code ฟรี ไม่ต้องมี API key Make a vertical "stickman explainer" clip (flat colours, round-headed stick figure, white chips with a red word, thick-outlined subtitle) locally with free tools (edge-tts).
---
<!-- genhaha:918e567437d5 -->
# Stickman explainer — "ก้างเล่าเรื่อง" (runs locally, free)

## วิธีใช้ (สำหรับผู้ใช้ — Claude ข้ามส่วนนี้ได้)

**ทำอะไรได้:** ทำคลิปอธิบายเรื่องใกล้ตัวด้วยตัวไม้ขีดหัวกลมสไตล์ Behind the Mind: พื้นหลังสีเรียบสลับกันทุกภาพ (ครีม ฟ้า กลางคืน) ตัวไม้ขีดขอบดำบางพร้อมของประกอบ (นาฬิกา มือถือ หัวใจ กราฟแท่ง ฯลฯ) ชิปขาวมุมมนด้านบนที่มีคำเน้นสีแดง และซับสีขาวขอบดำหนาด้านล่าง เสียงเล่าเรื่องเป็นกันเอง มีตัวละครให้เลือก 18 แบบ (เพื่อน คุณยาย หมอ เชฟ เจ้านาย ฯลฯ) ภาพทั้งหมดวาดด้วยโค้ด ไม่ใช้ภาพ AI ทำงานบนคอมของคุณทั้งหมด ฟรี ไม่ต้องมีบัญชีหรือ API key (ยาว 30–75 วินาที)

**ต้องมีอะไร:** Claude Code บนคอม (Mac, Windows หรือ Linux) พร้อม Node.js 22+, ffmpeg, Python กับ edge-tts (หรือ uv) และ Chrome หรือ Edge (ตัวใดตัวหนึ่ง) และต่ออินเทอร์เน็ตได้ (เสียงอ่านและตัวเรนเดอร์โหลดผ่านเน็ต) ถ้าเครื่องไม่มี Chrome ให้รัน `stickman chrome` เพื่อดาวน์โหลดตัวเบราว์เซอร์แบบไม่มีหน้าจอ ใช้บน claude.ai เว็บไม่ได้ เพราะต้องเรนเดอร์บนเครื่องของคุณ

**ติดตั้ง:** แตก zip ลงโฟลเดอร์สกิล เช่น `mkdir -p ~/.claude/skills && unzip -o ~/Downloads/genhaha-stickman.zip -d ~/.claude/skills/` แล้วเปิด Claude Code ใหม่ พิมพ์ `/skills` จะเห็นสกิลนี้ ครั้งแรกบอก Claude ว่า “เช็กเครื่องให้หน่อย” (รันคำสั่ง doctor) มันจะบอกว่าขาดอะไรและวิธีลง

**พิมพ์สั่งอย่างไร:** เช่น
- “ทำคลิปก้างเล่าเรื่อง ทำไมเรากดเลื่อนมือถือก่อนนอนทั้งที่ง่วง 50 วินาที”
- “ทำคลิปตัวไม้ขีดอธิบายว่าทำไมซื้อของลดราคาแล้วยังเสียดาย ใช้ตัวละครคุณยายกับหลาน”
- “ทำคลิปแนวก้างเล่าเรื่อง เรื่องนิสัยการตื่นสาย 45 วินาที เสียงผู้หญิง”

**ได้อะไรกลับมา:** ไฟล์วิดีโอ MP4 แนวตั้ง 1080×1920 พร้อมเสียงเล่าเรื่อง เสียงประกอบเบาๆ และเพลงประกอบเบาๆ ไฟล์ซับ SRT และภาพปก อยู่ใน `./videos/<วันที่>_<ชื่อ>/renders/` ของโฟลเดอร์ที่ Claude Code เปิดอยู่

**เสียงให้ดีขึ้น (ไม่บังคับ):** ใช้เสียงฟรี edge-tts ได้เลย (ผู้ชายหรือผู้หญิง) ถ้าอยากได้เสียงเล่าเรื่องที่ธรรมชาติขึ้นหรือมีเสียงให้เลือกมากขึ้น ใส่ key ของ Gemini, ElevenLabs, OpenAI หรือ Cloudflare ได้ ดู `references/ai-providers.md` **โหมดโปรไม่บังคับ:** Claude จะถามครั้งเดียว แล้วพาตั้งค่า key ของคุณเองทีละขั้น (key อยู่ในเครื่องคุณเท่านั้น ห้ามพิมพ์ในแชต) ถ้าไม่มี key หรือเรียกไม่สำเร็จ จะใช้แบบฟรีให้อัตโนมัติ — ไม่ต้องมี API key ก็ทำคลิปได้ครบ

**ถ้าติดปัญหา:** รัน doctor ซ้ำ ตรวจว่า Node เป็น 22 ขึ้นไป มี ffmpeg และ edge-tts ครบ ถ้าเรนเดอร์ไม่ผ่านบอก Claude ว่า “เช็กเครื่องให้หน่อย” หรือดู `references/troubleshooting.md`

You write a short factual script and the scene code (`K.scene / K.man / K.prop / K.chip`); `scripts/stickman.mjs` does the voice, word timing, checks, sound, cover, SRT and render. Everything is free and stays on the user's machine. Cost per clip: $0.

```bash
ST="<this skill's folder>/scripts/stickman.mjs"    # e.g. ~/.claude/skills/genhaha-stickman/scripts/stickman.mjs (quote it)
node "$ST" doctor                                  # once: Node 22+, ffmpeg, python3+edge-tts (or uv), npx, Chrome
```

In a cloud sandbox (paths like `/mnt/skills/…`, no Chrome, slow network) run `node "$ST" doctor --online` first: it lists which hosts are reachable. If `speech.platform.bing.com` is blocked the free voice cannot work — tell the user which hosts are blocked and that the environment's network setting must allow them (or use their own computer); do not loop. If `doctor` shows something missing, tell the user the exact install line it printed and wait. The one exception is Chrome: when `doctor` reports only Chrome missing, run `node "$ST" chrome` yourself (one-time ~100 MB download, nothing installed system-wide), then run `doctor` again. If that also fails (no internet), say so plainly: this skill needs a computer with internet. Every project command takes `--project <dir>` (default: current directory).

## Look

Vertical 1080×1920, flat colours, thin black outline (#141414, 5 px), no shadows, no grain, no glass cards, no emoji, no shake.
- **Ground:** a flat colour that changes at every shot with a hard cut: `cream` (#faf4e3), `sky` (#62b3e6 + green hill, sun, clouds), `night` (#1d2253 + moon, stars, brown floor), `split` (dark wall / light floor).
- **Character "ก้าง":** big round white head, small body, black line limbs, circle hands, red scarf (#d9202b); blinks every ~3 s by itself. 18 presets (cast) — see [references/cast.md](references/cast.md) and `node "$ST" cast`.
- **Chips (top, y 270–650):** white rounded boxes, 6 px black outline, Kanit 700 54 px, one **red** key word in `[brackets]`; 1–3 at a time; optional red number circle for "try this" steps only.
- **Subtitle (bottom, from y 1488):** white Kanit 800 68 px with a thick black stroke and no plate behind it; accent words yellow (#ffd23f); the word being spoken pops in.
- **Pacing:** one picture per 3–5 s (never under 2.5 s), cut at the line start (`at(key) - 0.12`); a new chip at most once per ~1.2 s, at most 3 on screen, each held 0.6 + 0.08 × characters s; something moves in every picture (clock running, phone scrolling, battery draining, bars growing, slow 5 % push-in).
- **Lanes:** chips y 270–650 · props y 700–1000 · characters stand on y 1410 (head starts near y 940) · subtitles y 1488+. A character never covers a chip or the subtitle lane. Text only in y 250–1520 (the subtitle lane may run to 1700), nothing right of x 960 below y 900.
- **Character continuity:** define a person once (`const GRAN = { base: "grandma", shirt: "#c98bd8", off: 1.4 }`) and use that spec in every scene; keep each person on the same side of the screen. Speech bubbles `K.speech` are optional, ≥ 44 px, ≤ 2 lines, never a replacement for the subtitle.

## Step 0 — ask the user first (topic, character, free or Pro)

Before writing anything, ask **once**, in one short friendly message in the user's language (use the question tool if you have one). Skip every item the user already answered; never ask more than this once, and never block the clip on it. "ตามสะดวก" / "แล้วแต่" / a hurry = defaults.

1. **Topic and who:** the subject, and the character(s) — default: "ก้าง" (`hero`, red scarf) alone; offer 2–3 fitting presets from the cast (e.g. grandma + kid, doctor, chef). Voice: a man (default) or a woman.
2. **Free or Pro** — offer exactly two choices, free first and as the default:
   - **ฟรีเลย (แนะนำสำหรับเริ่มต้น)** — everything free, nothing to set up (edge-tts: `th-TH-NiwatNeural` man, `th-TH-PremwadeeNeural` woman).
   - **โหมดโปร ใช้คีย์ของคุณเอง เสียงดีขึ้น — ไม่บังคับ** — in ONE line say what Pro adds: a more natural premium narrator voice (many Thai voices). It uses the user's own API key and is billed by the provider; the clip never needs it.

If they pick free (or do not answer), go free and do not mention Pro again. If they pick Pro, follow **Pro mode (optional)** below step by step. Never ask for a key in the chat.

## Steps

1. **Brief.** Topic, character(s), language (`th` default or `en`), length (default 40–60 s), mood. Facts must be checkable; no invented statistics, studies or quotes.
2. **Script.** Read [references/stickman-craft.md](references/stickman-craft.md): hook in the first line, events not rules, one shot = one picture of 3–5 s, numbers written as spoken, a natural different closing. Thai at ~14.4 chars/s (45 s ≈ 650 chars, 60 s ≈ 860).
3. **Scaffold.** `node "$ST" new <slug> --title "…" [--cover "line 1|[accent line 2]"] [--lang en] [--voice <edge voice>]` → `./videos/<date>_<slug>/` with a working demo ("ทำไมอิ่มแล้วยังกินขนมได้", ~30 s). Use it as the pattern, or `--blank` for a 2-shot skeleton. Run `node "$ST" cast` once to see every character, pose, face and prop (open `stickman-cast/cast-*.jpg`).
4. **Script → `captions.js`.** Shots → chunks: `t` (with `[accent]` words), `key`, optional `say`, `voice`, `sfx`, `pause`. One chunk = one subtitle = one voice line, ≤ ~55 Thai characters. A new shot id = a new picture.
5. **Scenes → `index.html`.** One `<section data-shot="id">` per shot; `LIST` = cut points `[[0,"hook"],[cutAt("b1"),"why"],…]`; one `{ const S = K.scene(id,{bg}), m = K.man(S.pop, HERO), … ; chips; upd[id] = (t) => {…} }` block per shot (copy the demo). Times come from `at(key)` (line start) and `atW(key,"word")` (the moment a word is spoken). Props that never pop use `.static()`. Full kit API: `template/README.md`.
6. **Voice.** `node "$ST" voice` — one edge-tts clip per line (cached, missing lines retried one at a time), tempo to 14.4 chars/s, word timings for the karaoke, loudness-normalised; `timing.js` and the `<section>` times are rewritten. If it ends with lines missing, the free service is throttling this network: wait ~1 minute and run it once more (done lines are kept); if that fails too, STOP retrying — tell the user, offer a provider key (`ST_TTS=gemini|openai|elevenlabs|cloudflare`) or running on their own computer. Re-run after every script change, then re-check the scene timings.
7. **Check.** `node "$ST" check` (HyperFrames lint + the kit's chip-hold warnings + shot lengths + phone safe area). Fix every ✗ and every chip warning.
8. **Look.** `node "$ST" frames` (contact sheet `renders/frames/sheet.jpg`, one frame per line) → **open the sheet with Read and look**: the right picture and the right chip word on each line, nothing overlapping the chips or the subtitle lane, characters whole, props not floating over the head. Use `--at 1.2,3.4,…` for specific moments. Fix and re-check.
9. **Cover.** `node "$ST" cover --title "ทำไมเลื่อนมือถือ|[ไม่ยอมหยุด]" --at 3` → `renders/cover.jpg` (the frame at `--at` + a big title in white boxes); look at it. `render` lays it over the first 0.1 s.
10. **Sound.** Soft SFX from the `sfx` fields (`node "$ST" sfx --list`) and a light bed: `node "$ST" music --mood playful|calm|bright|none` (procedural, ducked under the voice; default `playful` at 0.09).
11. **Render.** `node "$ST" render` → check → cover → HyperFrames → mix voice + SFX + music → `renders/<slug>-final.mp4`, `renders/<slug>.th_TH.srt` (or `en_US`), `renders/<slug>-summary.md`. Sound-only edits: `render --audio-only`.
12. **Verify.** `node "$ST" frames --video renders/<slug>-final.mp4 --every 3`, Read the sheet (tile 1 = cover). Expect `audio mean` ≈ −15 to −19 dB. You cannot listen: tell the user which names, numbers and English words to check (fix with `say`).

## Rules that matter

- **Real facts only.** No invented numbers, studies, experts or quotes; explain in general words; bars and icons are illustrations. A true story with real private people: no faces or remains, no accusations, label "อิงจากเรื่องจริง", list sources in `video.json → sources`.
- **Events, not rules:** tell what happens; no "กฎข้อ N" cards. Numbered chips only for "ลองทำ" steps.
- **No chip with a name or place** unless the story needs it. **No emoji** anywhere.
- **Natural, different closing:** a question or a small invitation that fits this topic; never the same stock line in every clip.
- **Characters:** defined once and reused unchanged; never cover chips or subtitles.
- **Deterministic:** every frame is a pure function of time (GSAP timeline); no `Math.random()` / `Date.now()`; build once, update in `upd[id](t)`.
- **Speaking rate:** ≈ 14.4 Thai chars/s (`voice.rate`); do not slow the voice to fill time, add a shot.
- Deliver `renders/<slug>-final.mp4` (+ `.srt`, `cover.jpg`, `-summary.md`) only.

## Voices (edge-tts, free; `node "$ST" voice --list th-TH`)

Thai: `th-TH-NiwatNeural` (man, default), `th-TH-PremwadeeNeural` (woman) — the only two Thai edge voices. English: `en-US-GuyNeural` / `en-US-AndrewNeural` (men), `en-US-AriaNeural` / `en-US-JennyNeural` (women). Set `video.json → voice.voice`; `edge_rate` ("+8%") and `edge_pitch` ("-20Hz") are optional. A single line may carry `voice: "en"` (an English phrase inside a Thai clip).

## Pro mode (optional)

Free is the default and always complete. Pro only swaps in a better narrator voice through the **user's own** API key. It is never required, never pushed twice, and never blocks the clip.

**What Pro adds here:** a premium Thai narrator (Gemini / ElevenLabs / OpenAI / Cloudflare), more voices to choose from than edge-tts's two. No picture service is used: the clip is drawn by code.

When the user picks Pro:
1. Run `node "$ST" keys`. It prints `set` / `not set` per provider (never a value), what each unlocks, where to get it, and the exact line to add for macOS / Windows / Linux. Step-by-step guide for the user: https://videos.genhaha.com/skills#keys. Suggest the easiest first (Gemini: one key; ElevenLabs: the most Thai voices and exact word timing).
2. A key is `not set`? Walk them through it one small step at a time: open the provider page, create a key, then **they** put it in their shell profile, or run `node "$ST" keys --prepare` (creates a project `.env` with empty lines and adds `.env` to `.gitignore`) and paste the key after the `=` themselves. **Never ask for a key in the chat, never print, echo, log or save one.** If the user pastes a key anyway: do not use or repeat it; tell them to delete that message and rotate (re-create) the key. Run `keys` again to confirm `set`.
3. Use it: `node "$ST" voice --provider elevenlabs` (or `gemini` | `openai` | `cloudflare`; `edge` = free, the default). The voice id goes in `video.json → voice.elevenlabs` (or `.gemini` / `.openai`). Exact karaoke timing only with ElevenLabs; the others spread it evenly per line. Cached lines are not re-billed.
4. **Fallbacks are automatic:** key missing → free path with a one-line note; a Pro call fails (wrong key, no credit, rate limit) → the voice step redoes the clip with edge-tts. Tell the user in ONE friendly line ("ใช้เสียงฟรีแทนให้แล้ว คลิปไม่ได้รับผลกระทบ"), do not retry in a loop.

Keys are read only from environment variables or the project `.env`, are sent only to that provider's own API host, and are never shown. Details, models and common errors: [references/ai-providers.md](references/ai-providers.md).

## Optional AI voices (keys are optional)

Default = edge-tts, free, no key. For a more natural narrator set `ST_TTS=elevenlabs|openai|gemini|cloudflare` plus that provider's key in the shell or in the project's git-ignored `./.env` (`ELEVENLABS_API_KEY`, `OPENAI_API_KEY`, `GEMINI_API_KEY`, `CLOUDFLARE_ACCOUNT_ID` + `CLOUDFLARE_API_TOKEN`). `doctor` shows which keys exist (yes/no only). Paid voices cost per character. Never ask the user to paste a key into chat, never print or store one. Details: [references/ai-providers.md](references/ai-providers.md).

## Network and privacy

Only these touch the network: the one-time installs `doctor` explains (ffmpeg, edge-tts, HyperFrames via npx and its Chrome) and edge-tts reading the script text aloud (Microsoft's free read-aloud service). Fonts and GSAP ship inside the project. Only if the user opts in does the script text go to the chosen provider's API with their own key. Problems: [references/troubleshooting.md](references/troubleshooting.md).

## Make the user feel good (applies to every message)

- **Warm and short.** Reply in the user's language, plain words, no jargon or tool names. Start with one friendly line that shows you understood the idea ("ได้เลย เดี๋ยวทำคลิปก้างเล่าเรื่อง … ให้นะ"), not with a checklist.
- **Say what is happening.** Before a slow step (voice, render) say in one line what you are doing and roughly how long; render takes about a minute for a 40 s clip. Never go silent for a long time, never dump logs.
- **Setup problems are never the user's fault.** If `doctor` or a command fails, give one clear fix in everyday words (the single line to run), then continue. Never show a stack trace or ask them to debug.
- **Offer, don't interrogate.** At most one question before starting, with a recommended default; if the user does not answer or says "ตามสะดวก", go with the default and keep working.
- **Celebrate the result.** Finish with the file and a one-line summary of what the clip shows, and one natural, different invitation to tweak it (a character, a line, the length). No sales pitch, no long recap.

## Reply

Path of the MP4, length, the character(s) and voice used, what you checked in the frames, and which names, numbers or English words the user should listen for.

<!-- key8-quality:start -->
## Quality bar (key8)

Before you write the script, read [../key8-director/SKILL.md](../key8-director/SKILL.md) and follow it. It covers:
- **Research:** sourced facts with their URLs, plus photos with the author and licence.
- **Script:** a hook in line 1, a turn at about 60 %, a natural ending, and `say` for numbers, years and names.
- **Look and fix:** a loop on frames from the real render, covering overlaps, clipped text, the safe area, wrong timing and numbers that disagree with the voice.
- **Delivery:** `out/video.mp4`, `video.jpg`, `video-script.txt` and `result.json` with its sources and checks.

When nobody can answer (a worker job), take this skill's defaults instead of asking.
<!-- key8-quality:end -->
