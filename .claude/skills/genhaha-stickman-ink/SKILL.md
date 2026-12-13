---
name: genhaha-stickman-ink
description: ทำคลิปเรื่องสั้นตลกแนวตั้ง 9:16 ตัวไม้ขีดเส้นดำหนาหัวขาวบนพื้นเทาขอบมืด มีตัวประกอบน่ารักอย่างก้อนดำตาโตกับถังขยะ มุกตลกตรงกับคำพูดของผู้เล่าเรื่อง สีหน้าท่าทางเล่าแทนคำพูด ซับขาวขอบดำอยู่ใต้เท้า เหมาะกับเรื่องเล่ามุกสั้นอบอุ่น 20–45 วินาที บนคอมของคุณใน Claude Code ฟรี ไม่ต้องมี API key Make a vertical "stickman ink" gag story: a thick black-line stickman on a grey vignette with cute props (a big-eyed black blob, a trash can), gags timed to a narrator's words (edge-tts), drawn with SVG + GSAP and rendered locally with HyperFrames, free.
---
<!-- genhaha:381a7fa71147 -->
# Stickman ink — "สติ๊กแมนเส้นดำหนา" (runs locally, free)

## วิธีใช้ (สำหรับผู้ใช้ — Claude ข้ามส่วนนี้ได้)

**ทำอะไรได้:** ทำคลิปเรื่องสั้นตลกแนวตั้ง ตัวไม้ขีดเส้นดำหนาหัวขาว มือเท้ากลมดำ บนพื้นเทาขอบมืดแบบการ์ตูนเงียบ มีตัวประกอบน่ารัก เช่น ก้อนดำกลมตาโตที่อาศัยในถังขยะ เรื่องเล่าด้วยเสียงผู้เล่าคนเดียว มุกเกิดตรงกับคำพูดพอดี (กดลงไป โผล่ขึ้นมา โมโห ยื่นดอกไม้) สีหน้าและท่าทางของตัวละครเล่าเรื่องแทนคำพูด มีไอคอนตลกและซับขาวขอบดำหนาอยู่ใต้เท้า ภาพวาดด้วยโค้ดทั้งหมด ไม่ใช้ภาพ AI ทำงานบนคอมของคุณ ฟรี ไม่ต้องมีบัญชีหรือ API key (ยาว 20–45 วินาที)

**ต้องมีอะไร:** Claude Code บนคอม (Mac, Windows หรือ Linux) พร้อม Node.js 22+, ffmpeg, Python กับ edge-tts (หรือ uv) และ Chrome หรือ Edge (ตัวใดตัวหนึ่ง) และต่ออินเทอร์เน็ตได้ (เสียงอ่านและตัวเรนเดอร์โหลดผ่านเน็ต) ถ้าเครื่องไม่มี Chrome ให้รัน `stickman-ink chrome` เพื่อดาวน์โหลดตัวเบราว์เซอร์แบบไม่มีหน้าจอ ใช้บน claude.ai เว็บไม่ได้ เพราะต้องเรนเดอร์บนเครื่องของคุณ

**ติดตั้ง:** แตก zip ลงโฟลเดอร์สกิล เช่น `mkdir -p ~/.claude/skills && unzip -o ~/Downloads/genhaha-stickman-ink.zip -d ~/.claude/skills/` แล้วเปิด Claude Code ใหม่ พิมพ์ `/skills` จะเห็นสกิลนี้ ครั้งแรกบอก Claude ว่า “เช็กเครื่องให้หน่อย” (รันคำสั่ง doctor) มันจะบอกว่าขาดอะไรและวิธีลง

**พิมพ์สั่งอย่างไร:** เช่น
- “ทำคลิปสติ๊กแมนเส้นดำ เรื่องผู้ชายรดน้ำต้นไม้แล้วต้นไม้รดน้ำกลับ 30 วินาที”
- “ทำคลิปเรื่องสั้นตลก คนพยายามจับแมลงวันในห้อง ตอนจบอบอุ่น”
- “ทำคลิปตัวไม้ขีดเส้นหนา ร่มที่ไม่ยอมกาง เสียงผู้หญิงเล่า”

**ได้อะไรกลับมา:** ไฟล์วิดีโอ MP4 แนวตั้ง 1080×1920 พร้อมเสียงเล่าเรื่อง เสียงประกอบเบาๆ และเพลงประกอบเบาๆ ไฟล์ซับ SRT และภาพปก อยู่ใน `./videos/<วันที่>_<ชื่อ>/renders/` ของโฟลเดอร์ที่ Claude Code เปิดอยู่

**เสียงให้ดีขึ้น (ไม่บังคับ):** ใช้เสียงฟรี edge-tts ได้เลย (ผู้ชายหรือผู้หญิง) ถ้าอยากได้เสียงเล่าเรื่องที่ธรรมชาติขึ้นหรือมีเสียงให้เลือกมากขึ้น ใส่ key ของ Gemini, ElevenLabs, OpenAI หรือ Cloudflare ได้ ดู `references/ai-providers.md` **โหมดโปรไม่บังคับ:** Claude จะถามครั้งเดียว แล้วพาตั้งค่า key ของคุณเองทีละขั้น (key อยู่ในเครื่องคุณเท่านั้น ห้ามพิมพ์ในแชต) ถ้าไม่มี key หรือเรียกไม่สำเร็จ จะใช้แบบฟรีให้อัตโนมัติ — ไม่ต้องมี API key ก็ทำคลิปได้ครบ

**ถ้าติดปัญหา:** รัน doctor ซ้ำ ตรวจว่า Node เป็น 22 ขึ้นไป มี ffmpeg และ edge-tts ครบ ถ้าเสียงฟรีโหลดไม่ครบให้รอสักนาทีแล้วสั่งใหม่ ถ้าเรนเดอร์ไม่ผ่านบอก Claude ว่า “เช็กเครื่องให้หน่อย” หรือดู `references/troubleshooting.md`

You write a short gag story (`captions.js`, one narrator) and the scene code with the Stick2D kit in the `ink` theme (`S.char / face / pose / walk`, `S.blob / S.can`, `S.cam / S.icon / S.title`); `scripts/stickman-ink.mjs` does the voice, per-character word timing, checks, sound, cover, SRT and render. Everything is free and stays on the user's machine. Cost per clip: $0.

```bash
IK="<this skill's folder>/scripts/stickman-ink.mjs"    # e.g. ~/.claude/skills/genhaha-stickman-ink/scripts/stickman-ink.mjs (quote it)
node "$IK" doctor                                      # once: Node 22+, ffmpeg, python3+edge-tts (or uv), npx, Chrome
```

In a cloud sandbox (paths like `/mnt/skills/…`, no Chrome, slow network) run `node "$IK" doctor --online` first: it lists which hosts are reachable. If `speech.platform.bing.com` is blocked the free voice cannot work — tell the user which hosts are blocked and that the environment's network setting must allow them (or use their own computer); do not loop. If `doctor` shows something missing, tell the user the exact install line it printed and wait. The one exception is Chrome: when `doctor` reports only Chrome missing, run `node "$IK" chrome` yourself (one-time ~100 MB download, nothing installed system-wide), then run `doctor` again. If that also fails (no internet), say so plainly: this skill needs a computer with internet. Every project command takes `--project <dir>` (default: current directory).

## Look

Vertical 1080×1920, drawn with SVG + GSAP only (no images, no WebGL, no CDN), every frame a pure function of time. No emoji, no glass cards, no letter-spaced Thai.
- **Ground:** grey radial vignette (`#ececec` centre → `#8d8d8d` edge) with light grain, no floor line — a silent-comedy stage. Extra places are svg layers swapped with a dark swipe (`S.layer` + `S.cut`).
- **Character:** white round head, one thick black line for the body (15 px), round black fists and oval black feet, a soft blurred shadow. Ten faces (neutral happy grin surprised sad angry smug worried shock think), thirteen poses plus free `{ L: [angle, elbow], R: [angle, elbow] }` arms, walks, hops, leans, a gentle idle sway.
- **Cute extras:** `S.blob` — a round black blob with big white eyes that look around, small arms that wiggle, a smile or a sad mouth; `S.can` — a grey ribbed trash can with a hinged lid and a slot the blob lives in. Props are flat svg with the same thick black outline and one or two accent colours (a red-yellow-blue flower).
- **Acting, not talking:** the narrator speaks; faces, poses and the blob's eyes carry the comedy. A character that speaks on screen uses `say(key)` (mouth on the real voice timing).
- **Subtitle:** white Kanit 800 70 px, thick black stroke, from y 1335 = **under the feet**, word pops in yellow as it is spoken, `[accent]` words stay yellow; at most 2 rows (ends by y 1520).
- **Title:** one big hook title at y ≈ 290 in the first 3 s (`S.title("ถังขยะ<em>มีคนอยู่</em>?!")`).
- **Gags:** pop-in icons (vein, sweat, bang, quest, heart, zzz), a shake at the peak only, one flash; the camera pushes in 1.15–1.4 on a gag with the feet kept at y 1300.
- **Lanes:** text only in y 250–1520 and left of x 960 below y 900; characters stand on y 1230.

## Step 0 — ask the user first (story, narrator, free or Pro)

Before writing anything, ask **once**, in one short friendly message in the user's language (use the question tool if you have one). Skip every item the user already answered; never ask more than this once, and never block the clip on it. "ตามสะดวก" / "แล้วแต่" / a hurry = defaults.

1. **Story and narrator:** the idea (an everyday wish that goes oddly wrong, with a warm or absurd turn) and the narrator — default: a man (`th-TH-NiwatNeural`), or a woman (`th-TH-PremwadeeNeural`). Offer 2–3 one-line story ideas if they only gave a theme.
2. **Free or Pro** — offer exactly two choices, free first and as the default:
   - **ฟรีเลย (แนะนำสำหรับเริ่มต้น)** — everything free, nothing to set up (edge-tts narrator).
   - **โหมดโปร ใช้คีย์ของคุณเอง เสียงดีขึ้น — ไม่บังคับ** — in ONE line say what Pro adds: a more natural premium storyteller voice (many Thai voices). It uses the user's own API key and is billed by the provider; the clip never needs it.

If they pick free (or do not answer), go free and do not mention Pro again. If they pick Pro, follow **Pro mode (optional)** below step by step. Never ask for a key in the chat.

## Steps

1. **Brief.** Story idea, narrator voice, language (`th` default or `en`), length (default 25–35 s). Fiction is fine (say so in `ai_disclosure`); any real fact in it must be checkable.
2. **Script.** Read [references/stickman-ink-craft.md](references/stickman-ink-craft.md): plain wish → odd thing → repeat and escalate → peak → warm/absurd turn → a short closing line, every clip a different ending. Lines ≤ ~40 Thai characters (2 subtitle rows). Thai at ~14.4 chars/s (30 s ≈ 400 chars).
3. **Scaffold.** `node "$IK" new <slug> --title "…" [--cover "line 1|[accent line 2]"] [--lang en] [--voice th-TH-PremwadeeNeural]` → `./videos/<date>_<slug>/` with a working demo ("ถังขยะมีคนอยู่", ~27 s, 6 shots, a man + a blob in a trash can). Use it as the pattern, or `--blank` for a 2-shot skeleton. Kit API: `template/README.md` (copied header in `stick2d-kit.js`).
4. **Script → `captions.js`.** Shots → chunks: `t` (with `[accent]` words), `key`, optional `say`, `sfx`, `pause`; `who` only for a character that speaks on screen (then `video.json → speakers`). One chunk = one subtitle = one voice line.
5. **Scenes → `index.html`.** One `<section data-shot="id">` per shot. Cast once at the top (`S.char`, `S.can`, `S.blob` in `can.slot`); gags on the spoken words with `atW(key, "word")`; repeated gags in a `for` loop over fractions of a line; faces and poses do the acting; the camera with the demo's `cam(t, x, zoom, d)` helper (feet stay above the subtitle). Copy the demo's patterns (`popUp`, `sink`, the throw arc).
6. **Voice.** `node "$IK" voice` — one edge-tts clip per line (cached, missing lines retried one at a time), tempo to 14.4 chars/s, word boundaries → per-character times (`TTS_TIMING.chars`, used by the karaoke, `atW` and any `say`), loudness-normalised; `timing.js` and the `<section>` times are rewritten. If it ends with lines missing, the free service is throttling this network: wait ~1 minute and run it once more (done lines are kept); if that fails too, STOP retrying — tell the user, offer a provider key (`IK_TTS=gemini|openai|elevenlabs|cloudflare`) or running on their own computer. Re-run after every script change, then re-check the gag timings.
7. **Check.** `node "$IK" check` — HyperFrames lint + every key used in index.html exists in captions.js + each shot ≥ 3 s on screen + subtitle line length (2 rows) + page errors + phone safe area. Fix every ✗ and ⚠ (contrast warnings on the yellow title and `gsap_tween_tail` notes are explained in troubleshooting).
8. **Look.** `node "$IK" frames` (contact sheet `renders/frames/sheet.jpg`, one frame per line) → **open the sheet with Read and look**: each gag visible on its line, faces readable, the blob hidden inside the can when it should be, legs together when standing, subtitles under the feet, nothing cut by the frame edge. Use `--at 1.2,3.4,…` for specific moments. Fix and re-check.
9. **Cover.** `node "$IK" cover --title "ถังขยะ|[มีคนอยู่]?!" --at 2.6` → `renders/cover.jpg` (a frame with the character and the props + the title in white boxes at the top, y 290); look at it. `render` lays it over the first 0.1 s.
10. **Sound.** Soft SFX on the gags from the `sfx` fields (`node "$IK" sfx --list`: `pop@w:โผล่`, `tick@w:กด`, `whoosh@w:คว้า`, `ding`, `chime`) and a light bed: `node "$IK" music --mood playful|calm|bright|none` (procedural, ducked under the voice; default `playful`).
11. **Render.** `node "$IK" render` → check → cover → HyperFrames → mix voice + SFX + music → `renders/<slug>-final.mp4`, `renders/<slug>.th_TH.srt` (or `en_US`), `renders/<slug>-summary.md`. Sound-only edits: `render --audio-only`.
12. **Verify.** `node "$IK" frames --video renders/<slug>-final.mp4 --every 2`, Read the sheet (tile 1 = cover). Expect `audio mean` ≈ −15 to −19 dB. You cannot listen: tell the user which names, numbers and English words to check (fix with `say`).

## Rules that matter

- **Fiction labelled, facts real.** A made-up gag story says "เรื่องแต่ง" in `ai_disclosure`; any real fact, animal behaviour or number in it is checkable and listed in `video.json → sources`. No real private people.
- **Gags on words:** every visual beat is timed with `atW` / `at` from the real voice, never hand-typed seconds.
- **Subtitles under the feet**, at most 2 rows, all text in y 250–1520 and left of x 960 below y 900 (`check` measures it); a hook title only in the first 3 s.
- **Shots ≥ 3 s** on screen; one camera move at a time; shake only at the peak; no Math.random / Date.now.
- **No emoji** anywhere, no glass cards, no letter-spaced Thai.
- **Natural, different closing:** a short line that explains the warm or absurd turn; never the same stock line in every clip.
- **Speaking rate** ≈ 14.4 Thai chars/s (`voice.rate`); do not slow the voice to fill time, add a beat with `pause`.
- Deliver `renders/<slug>-final.mp4` (+ `.srt`, `cover.jpg`, `-summary.md`) only.

## Voices (edge-tts, free; `node "$IK" voice --list th-TH`)

Thai: `th-TH-NiwatNeural` (man, default), `th-TH-PremwadeeNeural` (woman) — the only two Thai edge voices. English: `en-US-GuyNeural` / `en-US-AndrewNeural` (men), `en-US-AriaNeural` / `en-US-JennyNeural` (women). Set `video.json → voice.voice`; `edge_rate` ("+8%") and `edge_pitch` ("-20Hz") are optional. If a character speaks on screen, give it `who` + `video.json → speakers.<id>.voice` (the other Thai voice than the narrator). A single line may carry `voice: "en"` (an English phrase inside a Thai clip).

## Pro mode (optional)

Free is the default and always complete. Pro only swaps in a better narrator voice through the **user's own** API key. It is never required, never pushed twice, and never blocks the clip.

**What Pro adds here:** a premium Thai storyteller (Gemini / ElevenLabs / OpenAI / Cloudflare), more voices to choose from than edge-tts's two. No picture service is used: the clip is drawn by code.

When the user picks Pro:
1. Run `node "$IK" keys`. It prints `set` / `not set` per provider (never a value), what each unlocks, where to get it, and the exact line to add for macOS / Windows / Linux. Step-by-step guide for the user: https://videos.genhaha.com/skills#keys. Suggest the easiest first (Gemini: one key; ElevenLabs: the most Thai voices and exact word timing).
2. A key is `not set`? Walk them through it one small step at a time: open the provider page, create a key, then **they** put it in their shell profile, or run `node "$IK" keys --prepare` (creates a project `.env` with empty lines and adds `.env` to `.gitignore`) and paste the key after the `=` themselves. **Never ask for a key in the chat, never print, echo, log or save one.** If the user pastes a key anyway: do not use or repeat it; tell them to delete that message and rotate (re-create) the key. Run `keys` again to confirm `set`.
3. Use it: `node "$IK" voice --provider elevenlabs` (or `gemini` | `openai` | `cloudflare`; `edge` = free, the default). The voice id goes in `video.json → voice.elevenlabs` (or `.gemini` / `.openai`). Exact gag/karaoke timing only with ElevenLabs; the others spread it evenly per line, so check the gags in `frames` again. Cached lines are not re-billed.
4. **Fallbacks are automatic:** key missing → free path with a one-line note; a Pro call fails (wrong key, no credit, rate limit) → the voice step redoes the clip with edge-tts. Tell the user in ONE friendly line ("ใช้เสียงฟรีแทนให้แล้ว คลิปไม่ได้รับผลกระทบ"), do not retry in a loop.

Keys are read only from environment variables or the project `.env`, are sent only to that provider's own API host, and are never shown. Details, models and common errors: [references/ai-providers.md](references/ai-providers.md).

## Network and privacy

Only these touch the network: the one-time installs `doctor` explains (ffmpeg, edge-tts, HyperFrames via npx and its Chrome) and edge-tts reading the script text aloud (Microsoft's free read-aloud service). Fonts and GSAP ship inside the project; the render itself works offline. Only if the user opts in does the script text go to the chosen provider's API with their own key. Problems: [references/troubleshooting.md](references/troubleshooting.md).

## Make the user feel good (applies to every message)

- **Warm and short.** Reply in the user's language, plain words, no jargon or tool names. Start with one friendly line that shows you understood the idea ("ได้เลย เดี๋ยวทำคลิปเรื่องสั้น … ให้นะ"), not with a checklist.
- **Say what is happening.** Before a slow step (voice, render) say in one line what you are doing and roughly how long; render takes under a minute for a 30 s clip. Never go silent for a long time, never dump logs.
- **Setup problems are never the user's fault.** If `doctor` or a command fails, give one clear fix in everyday words (the single line to run), then continue. Never show a stack trace or ask them to debug.
- **Offer, don't interrogate.** At most one question before starting, with a recommended default; if the user does not answer or says "ตามสะดวก", go with the default and keep working.
- **Celebrate the result.** Finish with the file and a one-line summary of what the clip shows, and one natural, different invitation to tweak it (a gag, the ending, the length). No sales pitch, no long recap.

## Reply

Path of the MP4, length, the characters and the narrator voice, what you checked in the frames, and which names, numbers or English words the user should listen for.

<!-- key8-quality:start -->
## Quality bar (key8)

Before you write the script, read [../key8-director/SKILL.md](../key8-director/SKILL.md) and follow it. It covers:
- **Research:** sourced facts with their URLs, plus photos with the author and licence.
- **Script:** a hook in line 1, a turn at about 60 %, a natural ending, and `say` for numbers, years and names.
- **Look and fix:** a loop on frames from the real render, covering overlaps, clipped text, the safe area, wrong timing and numbers that disagree with the voice.
- **Delivery:** `out/video.mp4`, `video.jpg`, `video-script.txt` and `result.json` with its sources and checks.

When nobody can answer (a worker job), take this skill's defaults instead of asking.
<!-- key8-quality:end -->
