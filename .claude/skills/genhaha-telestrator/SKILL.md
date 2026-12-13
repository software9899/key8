---
name: genhaha-telestrator
description: ทำคลิปสไตล์รายการวิเคราะห์บอล ภาพมุมบนนิ่งๆ แล้วนักวิเคราะห์ขีดวง ลูกศร เส้นสายตา ไม้บรรทัด สปอตไลต์ ทับภาพตรงคำที่พูดพอดี มีฟรีซเฟรม ไฟกะพริบ และตราประทับปิดคดี เสียงผู้บรรยายคนเดียว ซับขาวขอบดำ ทำได้ทั้งแนวตั้ง 9:16 (TikTok/Reels/Shorts) และแนวนอน 16:9 (YouTube/ทีวี) จัดฉากใหม่ให้พอดีเฟรมกว้าง ไม่ใช่แค่ขยายภาพ เหมาะกับ "ใครทำ…" คดีตลกในบ้าน ช็อตเด็ดหรือเหตุการณ์จริงที่อธิบายทีละเฟรม 25–45 วินาที บนคอมของคุณใน Claude Code ฟรี ไม่ต้องมี API key. English: make a "telestrator" replay-analysis clip, vertical 9:16 or wide 16:9 (YouTube / TV, laid out natively for the wide frame): a still top-down scene with neon circles, arrows, sight cones and rulers drawn on it exactly on the analyst's words, freeze frame and a closing stamp, one narrator voice (edge-tts), drawn with SVG + GSAP and rendered locally with HyperFrames, free.
---
<!-- genhaha:825b7c875374 -->
# Telestrator — "รายการขีดทับภาพรีเพลย์" (runs locally, free)

## วิธีใช้ (สำหรับผู้ใช้ — Claude ข้ามส่วนนี้ได้)

**ทำอะไรได้:** ทำคลิปแบบรายการวิเคราะห์ฟุตบอลทางทีวี เลือกได้ทั้งแนวตั้ง 9:16 (ค่าเริ่มต้น สำหรับ TikTok / Reels / Shorts) และแนวนอน 16:9 (สำหรับ YouTube / ทีวี) แนวนอนจัดฉากใหม่ให้พอดีเฟรมกว้าง (โต๊ะอยู่ซ้าย ป้าย REPLAY มุมซ้ายบน แถบเวลาใต้ซับ) ไม่ใช่แค่ขยายภาพแนวตั้ง ภาพเป็นฉากมุมบน (โต๊ะอาหาร สนามบอล ทางม้าลาย ห้องครัว) แล้วนักวิเคราะห์ขีดวงกลม ลากลูกศร วาดเส้นประวิถี กรวยสายตา ไม้บรรทัดวัดระยะ ปักหมุดตัวเลข และส่องสปอตไลต์ทับภาพ **ตรงคำที่พูดพอดี** มีป้าย REPLAY แถบเวลาด้านล่าง ฟรีซเฟรม ไฟกะพริบ กล้องซูมหาหลักฐาน และตราประทับตอนจบ (เช่น "คดีปิด") เสียงผู้บรรยายคนเดียว ซับขาวขอบดำคำต่อคำ เสียงประกอบตอนขีด และเพลงเบาๆ ภาพวาดด้วยโค้ดทั้งหมด ไม่ใช้ภาพ AI ทำงานบนคอมของคุณ ฟรี ไม่ต้องมีบัญชีหรือ API key (ยาว 25–45 วินาที)

**ต้องมีอะไร:** Claude Code บนคอม (Mac, Windows หรือ Linux) พร้อม Node.js 22+, ffmpeg, Python กับ edge-tts (หรือ uv) และ Chrome หรือ Edge (ตัวใดตัวหนึ่ง) และต่ออินเทอร์เน็ตได้ (เสียงอ่านและตัวเรนเดอร์โหลดผ่านเน็ต) ถ้าเครื่องไม่มี Chrome ให้รัน `telestrator chrome` เพื่อดาวน์โหลดตัวเบราว์เซอร์แบบไม่มีหน้าจอ ใช้บน claude.ai เว็บไม่ได้ เพราะต้องเรนเดอร์บนเครื่องของคุณ

**ติดตั้ง:** แตก zip ลงโฟลเดอร์สกิล เช่น `mkdir -p ~/.claude/skills && unzip -o ~/Downloads/genhaha-telestrator.zip -d ~/.claude/skills/` แล้วเปิด Claude Code ใหม่ พิมพ์ `/skills` จะเห็นสกิลนี้ ครั้งแรกบอก Claude ว่า “เช็กเครื่องให้หน่อย” (รันคำสั่ง doctor) มันจะบอกว่าขาดอะไรและวิธีลง

**พิมพ์สั่งอย่างไร:** เช่น
- “ทำคลิปขีดทับภาพแบบรายการบอล ใครแอบกินมาม่าในตู้เย็น 30 วินาที”
- “ทำคลิป telestrator แนวนอน 16:9 สำหรับ YouTube ใครกินเค้กชิ้นสุดท้าย”
- “ทำคลิป telestrator วิเคราะห์ว่าทำไมแมวถึงทำแก้วตกโต๊ะ ให้ตลกๆ”
- “ทำคลิปวิเคราะห์ภาพมุมบน อธิบายว่าทำไมจุดโทษอยู่ห่างประตู 11 เมตร”

**ได้อะไรกลับมา:** ไฟล์วิดีโอ MP4 แนวตั้ง 1080×1920 หรือแนวนอน 1920×1080 พร้อมเสียงบรรยาย เสียงประกอบตอนขีด และเพลงเบาๆ ไฟล์ซับ SRT และภาพปก อยู่ใน `./videos/<วันที่>_<ชื่อ>/renders/` ของโฟลเดอร์ที่ Claude Code เปิดอยู่

**เสียงให้ดีขึ้น (ไม่บังคับ):** ใช้เสียงฟรี edge-tts ได้เลย (ภาษาไทยมีเสียงผู้ชายหนึ่งและผู้หญิงหนึ่ง เลือกเป็นเสียงนักวิเคราะห์ได้) ถ้าอยากได้เสียงที่มีอารมณ์แบบพากย์กีฬามากขึ้น ใส่ key ของ Gemini, ElevenLabs, OpenAI หรือ Cloudflare ได้ ดู `references/ai-providers.md` **โหมดโปรไม่บังคับ:** Claude จะถามครั้งเดียว แล้วพาตั้งค่า key ของคุณเองทีละขั้น (key อยู่ในเครื่องคุณเท่านั้น ห้ามพิมพ์ในแชต) ถ้าไม่มี key หรือเรียกไม่สำเร็จ จะใช้แบบฟรีให้อัตโนมัติ — ไม่ต้องมี API key ก็ทำคลิปได้ครบ

**ถ้าติดปัญหา:** รัน doctor ซ้ำ ตรวจว่า Node เป็น 22 ขึ้นไป มี ffmpeg และ edge-tts ครบ ถ้าเสียงฟรีโหลดไม่ครบให้รอสักนาทีแล้วสั่งใหม่ ถ้าเรนเดอร์ไม่ผ่านบอก Claude ว่า “เช็กเครื่องให้หน่อย” หรือดู `references/troubleshooting.md`

You write a short analyst narration (`captions.js`) and the scene with the Tele kit (`T.scene` drawing, `T.mark / arrow / dots / cone / ruler / pin / label / pulse / spot`, `T.cam / freeze / flicker / stamp`); `scripts/telestrator.mjs` does the voice with per-character timing (marks land on words), checks, cue sounds, music, cover, SRT and render. Everything is free and stays on the user's machine. Cost per clip: $0.

```bash
TE="<this skill's folder>/scripts/telestrator.mjs"   # e.g. ~/.claude/skills/genhaha-telestrator/scripts/telestrator.mjs (quote it)
node "$TE" doctor                                    # once: Node 22+, ffmpeg, python3+edge-tts (or uv), npx, Chrome
```

In a cloud sandbox (paths like `/mnt/skills/…`, no Chrome, slow network) run `node "$TE" doctor --online` first: it lists which hosts are reachable. If `speech.platform.bing.com` is blocked the free voice cannot work — tell the user which hosts are blocked and that the environment's network setting must allow them (or use their own computer); do not loop. If `doctor` shows something missing, tell the user the exact install line it printed and wait. The one exception is Chrome: when `doctor` reports only Chrome missing, run `node "$TE" chrome` yourself (one-time ~100 MB download, nothing installed system-wide), then run `doctor` again. If that also fails (no internet), say so plainly: this skill needs a computer with internet. Every project command takes `--project <dir>` (default: current directory).

## Look

Two shapes, chosen once with `new` (a project cannot switch later, because the scene is laid out by hand for each): vertical **9:16** 1080×1920 (default) and wide **16:9** 1920×1080 (`new --wide`, YouTube / TV). Drawn with SVG + GSAP only (no images, no WebGL, no CDN), every frame a pure function of time. No emoji, no glass cards, no letter-spaced Thai.
- **Scene:** a still top-down set on a dark teal floor `#1d3a42` with a faint grid — flat shapes with dark outlines (a round table, plates, people seen from above as shoulders + head + hair, a cat). Drawn once in `T.scene`; later evidence starts hidden.
- **Marks:** hand-drawn neon strokes with a soft glow, drawn on as the analyst speaks: yellow `#ffe600` = the lead, cyan `#19e3ff` = paths and measurements, red `#ff3b4f` = wrong / gone / the culprit. Circles overshoot a little like a real marker (seeded wobble). Labels are bold Kanit on a dark pill with a neon border.
- **Broadcast chrome:** "REPLAY ▶ 0.25×" bug top-left (9:16: y 276–338; 16:9: x 96, y 84–152), turns into a red "❚❚ FREEZE FRAME" tag with a cyan tint on the hook; a scrubber with a moving playhead and a tick per shot (9:16: y 1470; 16:9: y 1036, under the subtitle); scanlines, vignette, a soft VHS tracking band.
- **Camera:** `T.cam` moves a world point to the screen anchor — 9:16: (540, 760), 16:9: (960, 450) = `T.AY` — at a zoom (1.0–1.3 overview, ≤ 2.1 on the reveal); always above the subtitle.
- **Moments:** freeze frame (hook), spotlight on a suspect, a short light flicker (≤ 0.6 s) where something vanishes, an x-ray look under a table, the stamp ("คดีปิด") with a small shake + flash at the end.
- **Subtitle:** white Kanit 800, thick dark stroke, word pops in yellow as it is spoken, `[accent]` words stay yellow; 2 rows above the scrubber. 9:16: 68 px from y 1228; 16:9: 60 px from y 852, up to 1500 px wide, centred.
- **16:9 layout:** the scene area is the 1920 × ~780 px above the subtitle. The demo moves the table left of centre (the camera shows it at x ≈ 700), puts the cat on a rug at the right and runs the paw trail sideways; labels are 44 px. Re-flow your own scene the same way (use `T.wide`, `T.W`, `T.AY`), do not just scale the portrait one.

## Step 0 — ask the user first (topic, case, free or Pro)

Before writing anything, ask **once**, in one short friendly message in the user's language (use the question tool if you have one). Skip every item the user already answered; never ask more than this once, and never block the clip on it. "ตามสะดวก" / "แล้วแต่" / a hurry = defaults.

1. **The case and the scene:** what is analysed and where (a table, a pitch, a street seen from above), and whether it is a **real event** (told as it happened, with sources) or a **comic made-up case** (the demo: who ate the last slice of cake — the cat). Offer 2–3 fitting ideas. Default: a comic household case.
2. **Shape** — "แนวตั้ง 9:16 (TikTok / Reels / Shorts) หรือแนวนอน 16:9 (YouTube / ทีวี)?" Default vertical; if the user already said แนวนอน / 16:9 / YouTube / TV, use `--wide` and do not ask.
3. **Free or Pro** — offer exactly two choices, free first and as the default:
   - **ฟรีเลย (แนะนำสำหรับเริ่มต้น)** — everything free, nothing to set up (edge-tts analyst voice: a man or a woman).
   - **โหมดโปร ใช้คีย์ของคุณเอง เสียงดีขึ้น — ไม่บังคับ** — in ONE line say what Pro adds: a more natural, livelier sports-analyst voice. It uses the user's own API key and is billed by the provider; the clip never needs it.

If they pick free (or do not answer), go free and do not mention Pro again. If they pick Pro, follow **Pro mode (optional)** below step by step. Never ask for a key in the chat.

## Steps

1. **Brief.** The case, real or comic, language (`th` default or `en`), length (default 25–40 s), the narrator (man by default). Real events: facts must be checkable; no invented statistics, quotes or "experts".
2. **Script.** Read [references/telestrator-craft.md](references/telestrator-craft.md): the question as the hook, 4–7 analysis steps (first lead and why it is wrong, a measured lead, the twist, the evidence, the verdict), every mark named by a word in its line, a natural different closing + one stamp word. Thai at ~14.4 chars/s (30 s ≈ 400 chars), lines ≤ ~46 characters.
3. **Scaffold.** `node "$TE" new <slug> --title "…" [--wide] [--cover "line 1|[accent line 2]"] [--lang en] [--voice th-TH-PremwadeeNeural]` → `./videos/<date>_<slug>/` with a working demo ("ใครกินเค้กชิ้นสุดท้าย?", ~30 s, 6 shots, one narrator) in the shape you chose (`--wide` or `--aspect 16:9` = 1920×1080; stored in `video.json` and `index.html`, every other command reads it). Use it as the pattern, or `--blank` for a 2-shot skeleton. Kit API: `template/README.md` (also the header of `tele-kit.js`).
4. **Script → `captions.js`.** Shots → chunks: `t` (with `[accent]` words), `key`, optional `say`, `sfx`, `pause`. One chunk = one subtitle = one voice line. No `who` (one narrator).
5. **Scene → `index.html`.** One `<section data-shot="id">` per shot. Draw the scene once in `T.scene`; per shot: marks timed on words with `atW(key, "word")`, the camera with `T.cam`, used marks hidden with `T.hide(el, at(next) - 0.05)`. Copy the demo's patterns (people from above, `reach()`, flicker swap, x-ray, reveal).
6. **Voice.** `node "$TE" voice` — one edge-tts clip per line in the narrator's voice (cached, missing lines retried one at a time), tempo to 14.4 chars/s, word boundaries → per-character times (`TTS_TIMING.chars`, used by `atW` and the karaoke), loudness-normalised; `timing.js` and the `<section>` times are rewritten. If it ends with lines missing, the free service is throttling this network: wait ~1 minute and run it once more (done lines are kept); if that fails too, STOP retrying — tell the user, offer a provider key (`TE_TTS=gemini|openai|elevenlabs|cloudflare`) or running on their own computer. Re-run after every script change.
7. **Check.** `node "$TE" check` — HyperFrames lint + every `at / end / atW / say` key exists in captions.js + every `atW` word is in its line + each shot ≥ 3 s on screen + every `data-shot` has captions + subtitle length + no CDN / raster images + page errors + safe area of the aspect sampled every 0.1 s + a warning when a dark flicker / blackout lasts > 0.6 s. Fix every ✗ and ⚠ (contrast warnings on neon labels and `gsap_tween_tail` notes are explained in troubleshooting).
8. **Look.** `node "$TE" frames` (contact sheet `renders/frames/sheet.jpg`, one frame per line) → **open the sheet with Read and look**: each circle sits on the thing the line names, arrows and rulers point where they should, used marks are gone, subtitles sit below the scene and above the scrubber, no text cut by an edge. Use `--at 1.2,3.4,…` for exact moments (a mark ~0.6 s after its word). Fix and re-check.
9. **Cover.** `node "$TE" cover --title "ใครกิน|[เค้กชิ้นสุดท้าย]?" --at 1.2` → `renders/cover.jpg` (a scene frame + the title in white boxes at y 1236 in 9:16, y 720 in 16:9); look at it. `render` lays it over the first 0.1 s.
10. **Sound.** Cue sounds from the `sfx` fields (`node "$TE" sfx --list`): `marker@w:<word>` on each circle / arrow / ruler word, `shutter` on the freeze, `buzz@w:<word>` on the flicker, `whoosh@-0.2` before a big zoom, `stamp@0.18` on the stamp line. `node "$TE" sfx` prints the cue list. Music: `node "$TE" music --mood tense|calm|playful|bright|none` (procedural, ducked under the voice; default `tense`).
11. **Render.** `node "$TE" render` → check → cover → HyperFrames → mix voice + cue sounds + music → `renders/<slug>-final.mp4`, `renders/<slug>.th_TH.srt` (or `en_US`), `renders/<slug>-summary.md`. Sound-only edits: `render --audio-only`.
12. **Verify.** `node "$TE" frames --video renders/<slug>-final.mp4 --every 2`, Read the sheet (tile 1 = cover). Expect `audio mean` ≈ −15 to −19 dB. You cannot listen: tell the user which names, numbers and English words to check (fix with `say`).

## Rules that matter

- **Real facts only** for real events: real names, numbers and measurements, no invented quotes, studies or experts; hedge what is uncertain; sources in `video.json → sources`; never accuse a real private person. A **comic case** is fine when it is obviously made up.
- **Marks land on words:** every mark timed with `atW(key, "word")` on the word that names it; `T.AY` (760 in 9:16, 450 in 16:9) is the camera focus line; hide used marks before the next shot.
- **Camera = `T.cam` (a matrix), never GSAP `svgOrigin`** on big groups (drifts at zoom ≥ 2); scale things with `T.scl` / `T.pop`.
- **Short dark moments:** a flicker / blackout ≤ 0.6 s. **One stamp**, at the end.
- **Safe area:** 9:16: all text in y 250–1520 and left of x 960 below y 900; pins not above screen y ≈ 310; the subtitle from y 1228 ends above the scrubber. 16:9: all text in x 90–1830 and y 60–1000 (no phone UI); the subtitle from y 852 ends by y 1010, above the scrubber (y 1036). `check` samples every 0.1 s for the project's aspect.
- **Shots ≥ 3 s** on screen; one camera move at a time; no Math.random / Date.now (use `seed` / `T.rng`).
- **No emoji** anywhere, no glass cards, no letter-spaced Thai.
- **Natural, different closing:** the verdict, a tiny twist or a question that fits this case; never the same stock line in every clip.
- **Speaking rate** ≈ 14.4 Thai chars/s (`voice.rate`); do not slow the voice to fill time, add a line or a `pause`.
- Deliver `renders/<slug>-final.mp4` (+ `.srt`, `cover.jpg`, `-summary.md`) only.

## Voices (edge-tts, free; `node "$TE" voice --list th-TH`)

One "analyst" narrator. Thai: `th-TH-NiwatNeural` (man, default) or `th-TH-PremwadeeNeural` (woman) in `video.json → voice.voice`; `voice.edge_rate` ("+6%") for a livelier pundit. English: `en-US-GuyNeural` / `en-US-AndrewNeural` (men), `en-US-AriaNeural` / `en-US-JennyNeural` (women). A single line may carry `voice: "en"` (an English phrase inside a Thai clip). Pro voices per provider in `video.json → voice.<provider>` (e.g. `"gemini": "Puck"`).

## Pro mode (optional)

Free is the default and always complete. Pro only swaps in a better voice through the **user's own** API key. It is never required, never pushed twice, and never blocks the clip.

**What Pro adds here:** a premium Thai narrator (Gemini / ElevenLabs / OpenAI / Cloudflare) — livelier, more like a real sports analyst. No picture service is used: the clip is drawn by code.

When the user picks Pro:
1. Run `node "$TE" keys`. It prints `set` / `not set` per provider (never a value), what each unlocks, where to get it, and the exact line to add for macOS / Windows / Linux. Step-by-step guide for the user: https://videos.genhaha.com/skills#keys. Suggest the easiest first (Gemini: one key; ElevenLabs: exact word timing, so marks land precisely).
2. A key is `not set`? Walk them through it one small step at a time: open the provider page, create a key, then **they** put it in their shell profile, or run `node "$TE" keys --prepare` (creates a project `.env` with empty lines and adds `.env` to `.gitignore`) and paste the key after the `=` themselves. **Never ask for a key in the chat, never print, echo, log or save one.** If the user pastes a key anyway: do not use or repeat it; tell them to delete that message and rotate (re-create) the key. Run `keys` again to confirm `set`.
3. Use it: `node "$TE" voice --provider gemini` (or `elevenlabs` | `openai` | `cloudflare`; `edge` = free, the default). The voice: `video.json → voice.gemini` (or `.elevenlabs` / `.openai` / `.cloudflare`). Exact word timing only with ElevenLabs; the others spread it evenly per line (a mark may land a little off its word). Cached lines are not re-billed.
4. **Fallbacks are automatic:** key missing → free path with a one-line note; a Pro call fails (wrong key, no credit, rate limit) → the voice step redoes the clip with edge-tts. Tell the user in ONE friendly line ("ใช้เสียงฟรีแทนให้แล้ว คลิปไม่ได้รับผลกระทบ"), do not retry in a loop.

Keys are read only from environment variables or the project `.env`, are sent only to that provider's own API host, and are never shown. Details, models and common errors: [references/ai-providers.md](references/ai-providers.md).

## Network and privacy

Only these touch the network: the one-time installs `doctor` explains (ffmpeg, edge-tts, HyperFrames via npx and its Chrome) and edge-tts reading the script text aloud (Microsoft's free read-aloud service). Fonts and GSAP ship inside the project; the render itself works offline. Only if the user opts in does the script text go to the chosen provider's API with their own key. Problems: [references/troubleshooting.md](references/troubleshooting.md).

## Make the user feel good (applies to every message)

- **Warm and short.** Reply in the user's language, plain words, no jargon or tool names. Start with one friendly line that shows you understood the idea ("ได้เลย เดี๋ยววิเคราะห์ภาพรีเพลย์คดี … ให้นะ"), not with a checklist.
- **Say what is happening.** Before a slow step (voice, render) say in one line what you are doing and roughly how long; render takes about a minute for a 30 s clip. Never go silent for a long time, never dump logs.
- **Setup problems are never the user's fault.** If `doctor` or a command fails, give one clear fix in everyday words (the single line to run), then continue. Never show a stack trace or ask them to debug.
- **Offer, don't interrogate.** At most one question before starting, with a recommended default; if the user does not answer or says "ตามสะดวก", go with the default and keep working.
- **Celebrate the result.** Finish with the file and a one-line summary of what the clip shows, and one natural, different invitation to tweak it (a mark, a line, the length). No sales pitch, no long recap.

## Reply

Path of the MP4, length, the case and the narrator voice, what you checked in the frames (marks on the right things, subtitles clear), and which names, numbers or English words the user should listen for.

<!-- key8-quality:start -->
## Quality bar (key8)

Before you write the script, read [../key8-director/SKILL.md](../key8-director/SKILL.md) and follow it. It covers:
- **Research:** sourced facts with their URLs, plus photos with the author and licence.
- **Script:** a hook in line 1, a turn at about 60 %, a natural ending, and `say` for numbers, years and names.
- **Look and fix:** a loop on frames from the real render, covering overlaps, clipped text, the safe area, wrong timing and numbers that disagree with the voice.
- **Delivery:** `out/video.mp4`, `video.jpg`, `video-script.txt` and `result.json` with its sources and checks.

When nobody can answer (a worker job), take this skill's defaults instead of asking.
<!-- key8-quality:end -->
