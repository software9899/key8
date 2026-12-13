---
name: genhaha-stickman-talk
description: ทำคลิปแนวตั้ง 9:16 ให้ตัวการ์ตูนหัวกลมสีเรียบสองตัวคุยกันถาม-ตอบ ปากขยับตามเสียงพูดจริง มือทำท่าตามจังหวะ สีหน้าเปลี่ยนตามคำ กล้องซูมหาคนพูด ซับขาวขอบดำอยู่ใต้เท้า เสียงชายกับหญิงคนละเสียง เหมาะกับเรื่องน่ารู้ เช็กความเชื่อ fun fact ตลกๆ 25–60 วินาที บนคอมของคุณใน Claude Code ฟรี ไม่ต้องมี API key Make a vertical "stickman talk" clip: two flat big-head stickmen talk a fun fact through, mouths synced to the real voices (edge-tts, a man and a woman), drawn with SVG + GSAP and rendered locally with HyperFrames, free.
---
<!-- genhaha:a4065275ab64 -->
# Stickman talk — "สติ๊กแมนหัวกลมคุยกัน" (runs locally, free)

## วิธีใช้ (สำหรับผู้ใช้ — Claude ข้ามส่วนนี้ได้)

**ทำอะไรได้:** ทำคลิปแนวตั้งที่ตัวการ์ตูนหัวกลมสองตัวคุยกัน เช่น หลานถามลุงนักวิทยาศาสตร์ว่าน้ำผึ้งเสียได้ไหม ปากของแต่ละคนขยับตามเสียงพูดจริงทีละพยางค์ มือทำท่าประกอบ สีหน้าเปลี่ยนตามคำ (ตกใจ คิด ยิ้มเยาะ) กล้องซูมไปหาคนที่กำลังพูด ตัดฉากไปสถานที่อื่นได้ (สุสาน ห้องแล็บ ในขวดโหล) มีไอคอนตลก (เครื่องหมายตกใจ เหงื่อ หัวใจ) และซับขาวขอบดำหนาอยู่ใต้เท้า เสียงพูดสองเสียง ผู้ชายกับผู้หญิง ภาพวาดด้วยโค้ดทั้งหมด ไม่ใช้ภาพ AI ทำงานบนคอมของคุณ ฟรี ไม่ต้องมีบัญชีหรือ API key (ยาว 25–60 วินาที)

**ต้องมีอะไร:** Claude Code บนคอม (Mac, Windows หรือ Linux) พร้อม Node.js 22+, ffmpeg, Python กับ edge-tts (หรือ uv) และ Chrome หรือ Edge (ตัวใดตัวหนึ่ง) และต่ออินเทอร์เน็ตได้ (เสียงอ่านและตัวเรนเดอร์โหลดผ่านเน็ต) ถ้าเครื่องไม่มี Chrome ให้รัน `stickman-talk chrome` เพื่อดาวน์โหลดตัวเบราว์เซอร์แบบไม่มีหน้าจอ ใช้บน claude.ai เว็บไม่ได้ เพราะต้องเรนเดอร์บนเครื่องของคุณ

**ติดตั้ง:** แตก zip ลงโฟลเดอร์สกิล เช่น `mkdir -p ~/.claude/skills && unzip -o ~/Downloads/genhaha-stickman-talk.zip -d ~/.claude/skills/` แล้วเปิด Claude Code ใหม่ พิมพ์ `/skills` จะเห็นสกิลนี้ ครั้งแรกบอก Claude ว่า “เช็กเครื่องให้หน่อย” (รันคำสั่ง doctor) มันจะบอกว่าขาดอะไรและวิธีลง

**พิมพ์สั่งอย่างไร:** เช่น
- “ทำคลิปสติ๊กแมนคุยกัน หลานถามคุณยายว่าทำไมหอมหัวใหญ่ทำให้น้ำตาไหล 40 วินาที”
- “ทำคลิปสองคนคุยกันเรื่องทำไมแมวชอบนอนในกล่อง ให้คนหนึ่งเข้าใจผิดแล้วอีกคนแก้ให้”
- “ทำคลิปหัวกลมคุยกัน เช็กความเชื่อว่ากินแล้วว่ายน้ำจะเป็นตะคริวจริงไหม”

**ได้อะไรกลับมา:** ไฟล์วิดีโอ MP4 แนวตั้ง 1080×1920 พร้อมเสียงพูดสองเสียง เสียงประกอบเบาๆ และเพลงประกอบเบาๆ ไฟล์ซับ SRT และภาพปก อยู่ใน `./videos/<วันที่>_<ชื่อ>/renders/` ของโฟลเดอร์ที่ Claude Code เปิดอยู่

**เสียงให้ดีขึ้น (ไม่บังคับ):** ใช้เสียงฟรี edge-tts ได้เลย (ภาษาไทยมีเสียงผู้ชายหนึ่งและผู้หญิงหนึ่ง พอดีกับสองคนคุยกัน) ถ้าอยากได้เสียงที่ธรรมชาติขึ้นหรือมีเสียงให้เลือกมากขึ้น ใส่ key ของ Gemini, ElevenLabs, OpenAI หรือ Cloudflare ได้ ดู `references/ai-providers.md` **โหมดโปรไม่บังคับ:** Claude จะถามครั้งเดียว แล้วพาตั้งค่า key ของคุณเองทีละขั้น (key อยู่ในเครื่องคุณเท่านั้น ห้ามพิมพ์ในแชต) ถ้าไม่มี key หรือเรียกไม่สำเร็จ จะใช้แบบฟรีให้อัตโนมัติ — ไม่ต้องมี API key ก็ทำคลิปได้ครบ

**ถ้าติดปัญหา:** รัน doctor ซ้ำ ตรวจว่า Node เป็น 22 ขึ้นไป มี ffmpeg และ edge-tts ครบ ถ้าเสียงฟรีโหลดไม่ครบให้รอสักนาทีแล้วสั่งใหม่ ถ้าเรนเดอร์ไม่ผ่านบอก Claude ว่า “เช็กเครื่องให้หน่อย” หรือดู `references/troubleshooting.md`

You write a short factual dialogue (`captions.js`) and the scene code with the Stick2D kit (`S.char / say / face / pose`, `S.layer / S.cut / S.cam / S.icon / S.title`); `scripts/stickman-talk.mjs` does the two voices, per-character mouth timing, checks, sound, cover, SRT and render. Everything is free and stays on the user's machine. Cost per clip: $0.

```bash
TK="<this skill's folder>/scripts/stickman-talk.mjs"   # e.g. ~/.claude/skills/genhaha-stickman-talk/scripts/stickman-talk.mjs (quote it)
node "$TK" doctor                                      # once: Node 22+, ffmpeg, python3+edge-tts (or uv), npx, Chrome
```

In a cloud sandbox (paths like `/mnt/skills/…`, no Chrome, slow network) run `node "$TK" doctor --online` first: it lists which hosts are reachable. If `speech.platform.bing.com` is blocked the free voice cannot work — tell the user which hosts are blocked and that the environment's network setting must allow them (or use their own computer); do not loop. If `doctor` shows something missing, tell the user the exact install line it printed and wait. The one exception is Chrome: when `doctor` reports only Chrome missing, run `node "$TK" chrome` yourself (one-time ~100 MB download, nothing installed system-wide), then run `doctor` again. If that also fails (no internet), say so plainly: this skill needs a computer with internet. Every project command takes `--project <dir>` (default: current directory).

## Look

Vertical 1080×1920, drawn with SVG + GSAP only (no images, no WebGL, no CDN), every frame a pure function of time. No emoji, no glass cards, no letter-spaced Thai.
- **Ground:** flat teal `#78aeb9` with paper grain and a soft vignette; extra sets (a sandstone tomb, a kitchen, a lab, a close-up cutaway) are layers drawn in svg and swapped with a dark diagonal swipe.
- **Characters:** big round head with a soft shade, rounded shirt body, thin black line arms and legs, round hands, black outline 6.5 px. Ten faces (neutral happy grin surprised sad angry smug worried shock think), thirteen poses, gestures while talking, a gentle idle sway. Optional einstein hair, glasses, mustache, bushy brows, or any svg on the head (the demo's bob + bow).
- **Mouths:** `say(key)` opens and closes the speaker's mouth on the real per-character voice timing (`timing.js → TTS_TIMING.chars`), small/big shapes alternating; the listener reacts with a face.
- **Camera:** zooms 1.2–1.35 towards whoever talks, back to 1.0 for two-shots; feet always stay at y 1210.
- **Subtitle:** white Kanit 800 70 px, thick black stroke, from y 1245 = **under the feet**, word pops in yellow as it is spoken, `[accent]` words stay yellow; up to 3 rows, ending by y 1520.
- **Title:** one big hook title at y ≈ 290 in the first 3 s (`S.title("น้ำผึ้ง<em>ไม่มีวันเสีย</em>?!")`), white with a black stroke, accent yellow.
- **Gags:** pop-in icons (bang, quest, sweat, vein, heart, zzz), a few shakes, one flash at the end, props held in a hand.
- **Lanes:** text only in y 250–1520 and left of x 960 below y 900; characters stand on y 1210, heads near y 460 at zoom 1.

## Step 0 — ask the user first (topic, two people, free or Pro)

Before writing anything, ask **once**, in one short friendly message in the user's language (use the question tool if you have one). Skip every item the user already answered; never ask more than this once, and never block the clip on it. "ตามสะดวก" / "แล้วแต่" / a hurry = defaults.

1. **Topic and the two people:** the subject and who talks — default: a curious younger woman (หนู, `th-TH-PremwadeeNeural`) asks an uncle scientist (ลุง, `th-TH-NiwatNeural`). Offer 2–3 fitting pairs (grandma + grandchild, two friends, doctor + patient). The free voices are one man and one woman, so the pair is one of each on the free path.
2. **Free or Pro** — offer exactly two choices, free first and as the default:
   - **ฟรีเลย (แนะนำสำหรับเริ่มต้น)** — everything free, nothing to set up (edge-tts: a man and a woman voice).
   - **โหมดโปร ใช้คีย์ของคุณเอง เสียงดีขึ้น — ไม่บังคับ** — in ONE line say what Pro adds: more natural voices and more of them (two men or two women possible). It uses the user's own API key and is billed by the provider; the clip never needs it.

If they pick free (or do not answer), go free and do not mention Pro again. If they pick Pro, follow **Pro mode (optional)** below step by step. Never ask for a key in the chat.

## Steps

1. **Brief.** Topic, the two people, language (`th` default or `en`), length (default 25–45 s), mood. Facts must be checkable; no invented statistics, studies or quotes.
2. **Script.** Read [references/stickman-talk-craft.md](references/stickman-talk-craft.md): a question or claim as the hook, the answer after a beat, each person in their own register (ครับ/ค่ะ to match the voice), real facts with a caveat where it matters, a natural different punchline. Thai at ~14.4 chars/s (30 s ≈ 400 chars).
3. **Scaffold.** `node "$TK" new <slug> --title "…" [--cover "line 1|[accent line 2]"] [--lang en] [--voice <man> --voice2 <woman>]` → `./videos/<date>_<slug>/` with a working demo ("น้ำผึ้งไม่มีวันเสีย", ~26 s, 6 shots, two speakers). Use it as the pattern, or `--blank` for a 2-shot two-speaker skeleton. Kit API: `template/README.md` (copied header in `stick2d-kit.js`).
4. **Script → `captions.js`.** Shots → chunks: `t` (with `[accent]` words), `key`, `who` (speaker id), optional `say`, `sfx`, `pause`. One chunk = one subtitle = one voice line, ≤ ~55 Thai characters. Every `who` is defined in `video.json → speakers` with its own edge `voice`.
5. **Scenes → `index.html`.** One `<section data-shot="id">` per shot. Characters defined once at the top, **variable names = speaker ids** (`const kid = S.char(…)` for `who: "kid"`). Every line gets one `X.say(key)`; faces and poses on words with `atW(key, "word")`; the camera with the demo's `cam(t, x, zoom, d)` helper (feet stay above the subtitle); sets with `S.layer` + `S.cut(at(key) - 0.12, from, to)`. Copy the demo's patterns.
6. **Voice.** `node "$TK" voice` — one edge-tts clip per line in the speaker's voice (cached, missing lines retried one at a time), tempo to 14.4 chars/s, word boundaries → per-character times (`TTS_TIMING.chars`, used by the mouths and the karaoke), loudness-normalised; `timing.js` and the `<section>` times are rewritten. It prints `cast: หนู → th-TH-PremwadeeNeural … · ลุง → th-TH-NiwatNeural …`. If it ends with lines missing, the free service is throttling this network: wait ~1 minute and run it once more (done lines are kept); if that fails too, STOP retrying — tell the user, offer a provider key (`TK_TTS=gemini|openai|elevenlabs|cloudflare`) or running on their own computer. Re-run after every script change, then re-check the scene timings.
7. **Check.** `node "$TK" check` — HyperFrames lint + every key used in index.html exists in captions.js + who/speakers/voices + `X.say` matches the line's `who` + each shot ≥ 3 s on screen + subtitle line length + page errors + phone safe area. Fix every ✗ and ⚠ (a contrast warning on the yellow title and `gsap_tween_tail` notes are explained in troubleshooting).
8. **Look.** `node "$TK" frames` (contact sheet `renders/frames/sheet.jpg`, one frame per line) → **open the sheet with Read and look**: the speaker's mouth open on their own lines, faces fit the words, subtitles under the feet, heads not cut by the top edge, the right set per shot. Use `--at 1.2,3.4,…` for specific moments. Fix and re-check.
9. **Cover.** `node "$TK" cover --title "น้ำผึ้ง|[ไม่มีวันเสีย]?" --at 1` → `renders/cover.jpg` (a two-shot frame + the title in white boxes under the feet, y 1236); look at it. `render` lays it over the first 0.1 s.
10. **Sound.** Soft SFX from the `sfx` fields (`node "$TK" sfx --list`; `"whoosh@-0.15"` on the first line after a set change) and a light bed: `node "$TK" music --mood playful|calm|bright|none` (procedural, ducked under the voices; default `playful`).
11. **Render.** `node "$TK" render` → check → cover → HyperFrames → mix voices + SFX + music → `renders/<slug>-final.mp4`, `renders/<slug>.th_TH.srt` (or `en_US`), `renders/<slug>-summary.md`. Sound-only edits: `render --audio-only`.
12. **Verify.** `node "$TK" frames --video renders/<slug>-final.mp4 --every 2`, Read the sheet (tile 1 = cover). Expect `audio mean` ≈ −15 to −19 dB. You cannot listen: tell the user which names, numbers and English words to check (fix with `say`).

## Rules that matter

- **Real facts only.** No invented numbers, studies, experts or quotes; hedge what is uncertain ("ว่ากันว่า"); add a safety caveat when a tip could hurt someone; sources in `video.json → sources`.
- **Two speakers, two voices.** `who` on every line of a dialogue, each speaker its own voice; the character variable = the speaker id, so the right mouth moves; one `say` per line.
- **Subtitles under the feet**, all text in y 250–1520 and left of x 960 below y 900 (`check` measures it); a hook title only in the first 3 s.
- **Shots ≥ 3 s** on screen; one camera move at a time; no Math.random / Date.now.
- **No emoji** anywhere, no glass cards, no letter-spaced Thai.
- **Natural, different closing:** a punchline or a small question that fits this topic; never the same stock line in every clip.
- **Speaking rate** ≈ 14.4 Thai chars/s (`voice.rate`); do not slow the voice to fill time, add a line or a `pause`.
- Deliver `renders/<slug>-final.mp4` (+ `.srt`, `cover.jpg`, `-summary.md`) only.

## Voices (edge-tts, free; `node "$TK" voice --list th-TH`)

Thai: `th-TH-NiwatNeural` (man) and `th-TH-PremwadeeNeural` (woman) — the only two Thai edge voices, one per speaker (`video.json → speakers.<id>.voice`). A third speaker would reuse a voice with a pitch shift; avoid it. English: `en-US-GuyNeural` / `en-US-AndrewNeural` (men), `en-US-AriaNeural` / `en-US-JennyNeural` (women). `speakers.<id>.rate` ("+8%") and `.pitch` ("-20Hz") are optional. A single line may carry `voice: "en"` (an English phrase inside a Thai clip).

## Pro mode (optional)

Free is the default and always complete. Pro only swaps in better voices through the **user's own** API key. It is never required, never pushed twice, and never blocks the clip.

**What Pro adds here:** premium Thai voices (Gemini / ElevenLabs / OpenAI / Cloudflare) — more natural, and any two (two men or two women are possible). No picture service is used: the clip is drawn by code.

When the user picks Pro:
1. Run `node "$TK" keys`. It prints `set` / `not set` per provider (never a value), what each unlocks, where to get it, and the exact line to add for macOS / Windows / Linux. Step-by-step guide for the user: https://videos.genhaha.com/skills#keys. Suggest the easiest first (Gemini: one key; ElevenLabs: exact syllable timing for the mouths).
2. A key is `not set`? Walk them through it one small step at a time: open the provider page, create a key, then **they** put it in their shell profile, or run `node "$TK" keys --prepare` (creates a project `.env` with empty lines and adds `.env` to `.gitignore`) and paste the key after the `=` themselves. **Never ask for a key in the chat, never print, echo, log or save one.** If the user pastes a key anyway: do not use or repeat it; tell them to delete that message and rotate (re-create) the key. Run `keys` again to confirm `set`.
3. Use it: `node "$TK" voice --provider gemini` (or `elevenlabs` | `openai` | `cloudflare`; `edge` = free, the default). Per speaker: `video.json → speakers.<id>.gemini` (or `.elevenlabs` / `.openai` / `.cloudflare`); without it each speaker gets a distinct default voice. Exact mouth/karaoke timing only with ElevenLabs; the others spread it evenly per line. Cached lines are not re-billed.
4. **Fallbacks are automatic:** key missing → free path with a one-line note; a Pro call fails (wrong key, no credit, rate limit) → the voice step redoes the clip with edge-tts. Tell the user in ONE friendly line ("ใช้เสียงฟรีแทนให้แล้ว คลิปไม่ได้รับผลกระทบ"), do not retry in a loop.

Keys are read only from environment variables or the project `.env`, are sent only to that provider's own API host, and are never shown. Details, models and common errors: [references/ai-providers.md](references/ai-providers.md).

## Network and privacy

Only these touch the network: the one-time installs `doctor` explains (ffmpeg, edge-tts, HyperFrames via npx and its Chrome) and edge-tts reading the script text aloud (Microsoft's free read-aloud service). Fonts and GSAP ship inside the project; the render itself works offline. Only if the user opts in does the script text go to the chosen provider's API with their own key. Problems: [references/troubleshooting.md](references/troubleshooting.md).

## Make the user feel good (applies to every message)

- **Warm and short.** Reply in the user's language, plain words, no jargon or tool names. Start with one friendly line that shows you understood the idea ("ได้เลย เดี๋ยวทำคลิปสองคนคุยกันเรื่อง … ให้นะ"), not with a checklist.
- **Say what is happening.** Before a slow step (voice, render) say in one line what you are doing and roughly how long; render takes under a minute for a 30 s clip. Never go silent for a long time, never dump logs.
- **Setup problems are never the user's fault.** If `doctor` or a command fails, give one clear fix in everyday words (the single line to run), then continue. Never show a stack trace or ask them to debug.
- **Offer, don't interrogate.** At most one question before starting, with a recommended default; if the user does not answer or says "ตามสะดวก", go with the default and keep working.
- **Celebrate the result.** Finish with the file and a one-line summary of what the clip shows, and one natural, different invitation to tweak it (a line, a face, the length). No sales pitch, no long recap.

## Reply

Path of the MP4, length, the two characters and their voices, what you checked in the frames, and which names, numbers or English words the user should listen for.

<!-- key8-quality:start -->
## Quality bar (key8)

Before you write the script, read [../key8-director/SKILL.md](../key8-director/SKILL.md) and follow it. It covers:
- **Research:** sourced facts with their URLs, plus photos with the author and licence.
- **Script:** a hook in line 1, a turn at about 60 %, a natural ending, and `say` for numbers, years and names.
- **Look and fix:** a loop on frames from the real render, covering overlaps, clipped text, the safe area, wrong timing and numbers that disagree with the voice.
- **Delivery:** `out/video.mp4`, `video.jpg`, `video-script.txt` and `result.json` with its sources and checks.

When nobody can answer (a worker job), take this skill's defaults instead of asking.
<!-- key8-quality:end -->
