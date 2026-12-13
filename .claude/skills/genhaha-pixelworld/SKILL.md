---
name: genhaha-pixelworld
description: ทำคลิปอธิบายพิกเซลอาร์ต 9:16 สไตล์ PixelWorld บนคอมของคุณใน Claude Code ฟรี ไม่ต้องมี API key — วาดฉากด้วยโค้ด เสียง edge-tts ซับคาราโอเกะ เสียง 8-bit ภาพปก ใช้เมื่อผู้ใช้ขอ ทำคลิปพิกเซลในเครื่อง คลิป 8-bit วิทยาศาสตร์ อวกาศ Make a pixel-art explainer short locally with free tools.
---
<!-- genhaha:54f65d2889b8 -->
# PixelWorld pixel explainer (runs locally, free)

## วิธีใช้ (สำหรับผู้ใช้ — Claude ข้ามส่วนนี้ได้)

**ทำอะไรได้:** ทำคลิปอธิบายพิกเซลอาร์ตแนวตั้ง มีซับคาราโอเกะ เสียงเอฟเฟกต์ 8-bit และเพลงพื้นหลังเบา ๆ ทำงานบนคอมของคุณทั้งหมด ฟรี ไม่ต้องมีบัญชีหรือ API key (ยาว 40–120 วินาที)

**ต้องมีอะไร:** Claude Code บนคอม (Mac, Windows หรือ Linux) พร้อม Node.js 22+, ffmpeg, Python กับ edge-tts (หรือ uv) และ Chrome หรือ Edge (ตัวใดตัวหนึ่ง) และต่ออินเทอร์เน็ตได้ (เสียงอ่านและตัวเรนเดอร์โหลดผ่านเน็ต) ใช้บน claude.ai เว็บไม่ได้ เพราะต้องเรนเดอร์บนเครื่องของคุณ

**ติดตั้ง:** แตก zip ลงโฟลเดอร์สกิล เช่น `mkdir -p ~/.claude/skills && unzip -o ~/Downloads/genhaha-pixelworld.zip -d ~/.claude/skills/` แล้วเปิด Claude Code ใหม่ พิมพ์ `/skills` จะเห็นสกิลนี้ ครั้งแรกบอก Claude ว่า “เช็กเครื่องให้หน่อย” (รันคำสั่ง doctor) มันจะบอกว่าขาดอะไรและวิธีลง

**พิมพ์สั่งอย่างไร:** เช่น
- “ทำคลิปพิกเซลอธิบายว่าทำไมดาวอังคารเป็นสีแดง 60 วินาที”
- “ทำคลิปพิกเซลเรื่องทำไมฟ้าผ่า มีซับคาราโอเกะ”
- “ทำคลิปพิกเซลภาษาอังกฤษเรื่อง How black holes work 45 วินาที”

**ได้อะไรกลับมา:** ไฟล์วิดีโอ MP4 แนวตั้ง 1080×1920 พร้อมเสียงพากย์ ไฟล์ซับ SRT และภาพปก อยู่ใน `./videos/<วันที่>_<ชื่อ>/renders/` ของโฟลเดอร์ที่ Claude Code เปิดอยู่

**เสียงให้ดีขึ้น (ไม่บังคับ):** ใช้เสียงฟรี edge-tts ได้เลย ถ้าอยากได้เสียงธรรมชาติขึ้น ใส่ key ของ Gemini, ElevenLabs, OpenAI หรือ Cloudflare ได้ ดู `references/ai-providers.md` **โหมดโปรไม่บังคับ:** ถ้าอยากได้เสียงอ่านที่ธรรมชาติขึ้น Claude จะถามครั้งเดียว แล้วพาตั้งค่า key ของคุณเองทีละขั้น (key อยู่ในเครื่องคุณเท่านั้น ห้ามพิมพ์ในแชต) ถ้าไม่มี key หรือเรียกไม่สำเร็จ จะใช้แบบฟรีให้อัตโนมัติ — ไม่ต้องมี API key ก็ทำคลิปได้ครบ

**ถ้าติดปัญหา:** รัน doctor ซ้ำ ตรวจว่า Node เป็น 22 ขึ้นไป มี ffmpeg และ edge-tts ครบ ถ้าเรนเดอร์ไม่ผ่านบอก Claude ว่า “เช็กเครื่องให้หน่อย” หรือดู `references/troubleshooting.md`

You write the script and draw every scene in code; `scripts/pw.mjs` does voice, word timing, sound, checks, cover, SRT
and render. Everything is free and stays on the user's machine. Cost per clip: $0.

```bash
PW="<this skill's folder>/scripts/pw.mjs"      # e.g. ~/.claude/skills/genhaha-pixelworld/scripts/pw.mjs (quote it)
node "$PW" doctor                               # once: Node 22+, ffmpeg, python3+edge-tts (or uv), npx, Chrome
```

In a cloud sandbox (paths like `/mnt/skills/…`, no Chrome, slow network) run `node "$PW" doctor --online` first: it lists which hosts are reachable. If `speech.platform.bing.com` is blocked the free voice cannot work — tell the user which hosts are blocked and that the environment's network setting must allow them (or use their own computer / the Genhaha MCP); do not loop. If `doctor` shows something missing, tell the user the exact install line it printed and wait. Every project command takes
`--project <dir>` (default: current directory).

## Look (what "PixelWorld" means)

Vertical 1080×1920, one low-res **180×320 canvas** scaled ×6 (crisp pixels) under full-resolution Kanit text. **4–5 shaded
tones** per object, chunky shapes, full-bleed worlds (space, earth, tech, science), a calm narrator, few labels
(numbers only), a new composition every 2–4 s. The subject of the explanation is the hero of each scene. A small **channel
mascot** (`P.kid`, a generic astronaut) is allowed: set `video.json → "characters": true` and use it with `s: 2` chunky
sprites; never draw a real person's likeness. See [references/art-direction.md](references/art-direction.md).

## Step 0 — ask the user first (voice and free or Pro)

Before writing anything, ask **once**, in one short friendly message in the user's language (use the question tool if you have one). Skip every item the user already answered; never ask more than this once, and never block the clip on it. "ตามสะดวก" / "แล้วแต่" / a hurry = free.

1. **Free or Pro** — offer exactly two choices, free first and as the default:
   - **ฟรีเลย (แนะนำสำหรับเริ่มต้น)** — everything free, nothing to set up (edge-tts; offer 2–3 names from the voices list below, e.g. one female, one male).
   - **โหมดโปร ใช้คีย์ของคุณเอง เสียง/ภาพดีขึ้น — ไม่บังคับ** — in ONE line say what Pro adds for this skill: a more natural narrator voice. It uses the user's own API key and is billed by the provider; the clip never needs it.

If they pick free (or do not answer), go free and do not mention Pro again. If they pick Pro, follow **Pro mode (optional)** below step by step. Never ask for a key in the chat.
## Steps

1. **Brief.** Topic, language (`th` default, `en`), length (45–90 s; max 2:00). Facts must be checkable; note sources in `video.json → sources`.
2. **Scaffold.** `node "$PW" new <slug> --title "…" [--lang en] [--voice th-TH-PremwadeeNeural]` → `./videos/<date>_<slug>/` with `captions.js`, `index.html`, `video.json`, the kit (`pixel.js`, `motion.js`, `look.css`, local `gsap.min.js`) and fonts.
3. **Script → `captions.js`.** Shots → chunks (`t`, `key`, optional `say`, `sfx`, `pause`). One chunk = one subtitle line = one voice line. Read [references/script-and-hook.md](references/script-and-hook.md) first (hook rules, length table, SFX syntax).
4. **Scenes → `index.html`.** One `<section id="sc-<shot>" data-shot="<shot>">` per shot (labels only); draw in `SCENE.<beat>(t, u)`; beats at line starts / keywords (`B("key")`, `B("key","word")`). Kit API at the top of `pixel.js` and in art-direction.md; rules in [references/hyperframes-rules.md](references/hyperframes-rules.md).
5. **Voice.** `node "$PW" voice` → edge-tts per line (cached), tempo set to **14.4 chars/s** for Thai (`video.json → voice.rate`, `null` = natural), word-boundary timing for karaoke, loudness-normalised, scenes retimed. Re-run after every script change. If the duration misses the brief, add or cut a line.
6. **Look.** `node "$PW" check` (HyperFrames lint + phone safe area) → `node "$PW" frames` (contact sheet `renders/frames/sheet.jpg`) → **open the sheet with Read and look**: empty areas, props floating, labels over art, subtitles over busy art, a frozen frame. Fix and re-check.
7. **Sound.** SFX = `sfx` fields on caption lines + a whoosh on every scene cut (`node "$PW" sfx` lists cues, `--list` the 14 sounds). Optional bed: `node "$PW" music --mood calm|bright|tense|none` (procedural chiptune, ducked under the voice). Default none.
8. **Cover.** `node "$PW" cover --title "line 1|[accent line 2]" --at <s>` → `renders/cover.jpg`; open it and look. `render` lays it over the first 0.1 s.
9. **Render.** `node "$PW" render` → check → cover → HyperFrames → mix voice + SFX + music → `renders/<slug>-final.mp4`, `renders/<slug>.th_TH.srt` (or `en_US`), `renders/<slug>-summary.md`. Sound-only edits: `render --audio-only`.
10. **Verify.** `node "$PW" frames --video renders/<slug>-final.mp4 --every 2`, Read the sheet (tile 1 = cover). The render prints `audio mean … dB` (expect ≈ −15 to −18). You cannot listen: tell the user which names, numbers and English words to check (fix with `say`).

## Rules that matter

- **Hook:** frame 0 already moves; title slams in at 0.15 s; line 1 ≤ ~40 Thai chars with one concrete surprise; line 2 the question; a cut + chip SFX inside 3 s; a twist at 40–60 %.
- **Calm voice, specific ending** — a natural closing question, different every clip.
- **Phone safe area:** text only y 250–1520, nothing right of x 960 below y 900; subtitles at `--sub-top: 1290px` on the ground (horizon `GY = 208`).
- **Deterministic frames:** every frame is a pure function of `t`; seeded `hash()` only, never `Math.random()` / `Date.now()`.
- No emoji, no logos or likenesses of real people or brands. Deliver `renders/<slug>-final.mp4` (+ `.srt`, `cover.jpg`, `-summary.md`) only.

## Voices (edge-tts, free; `node "$PW" voice --list th-TH`)

Thai: `th-TH-NiwatNeural` (male, default), `th-TH-PremwadeeNeural` (female). English: `en-US-GuyNeural`, `en-US-AndrewNeural`,
`en-US-AriaNeural`, `en-GB-RyanNeural`. Change with `--voice` or `video.json → voice.voice`. Language switch = set `voice.language`
+ `voice`, rewrite `captions.js` and the labels in that language, re-run `voice`. 

## Pro mode (optional)

Free is the default and always complete. Pro only swaps in better voices through the **user's own** API key. It is never required, never pushed twice, and never blocks the clip.

**What Pro adds here:** a more natural narrator voice (Gemini / ElevenLabs / OpenAI / Cloudflare). The pixel scenes stay drawn from code, so no picture service is used.

When the user picks Pro:
1. Run `node "$PW" keys`. It prints `set` / `not set` per provider (never a value), what each unlocks, where to get it, and the exact line to add for macOS / Windows / Linux. Step-by-step guide for the user: https://videos.genhaha.com/skills#keys. Suggest the easiest first (Gemini: one key for natural Thai voices).
2. A key is `not set`? Walk them through it one small step at a time: open the provider page, create a key, then **they** put it in their shell profile, or run `node "$PW" keys --prepare` (creates a project `.env` with empty lines and adds `.env` to `.gitignore`) and paste the key after the `=` themselves. **Never ask for a key in the chat, never print, echo, log or save one.** If the user pastes a key anyway: do not use or repeat it; tell them to delete that message and rotate (re-create) the key. Run `keys` again to confirm `set`.
3. Use it:
   - voice: `node "$PW" voice --provider gemini` (or `openai` | `elevenlabs` | `cloudflare`; `edge` = free, the default). Exact karaoke timing only with ElevenLabs; the others spread it evenly per line. Cached lines are not re-billed.
   - pictures: none — the pixel look is drawn from code. (`node "$PW" image` just says so.)
4. **Fallbacks are automatic:** key missing → free path with a one-line note; a Pro call fails (wrong key, no credit, rate limit) → the voice step redoes the clip with edge-tts, `image` exits 3. Tell the user in ONE friendly line ("ใช้เสียงฟรีแทนให้แล้ว คลิปไม่ได้รับผลกระทบ"), do not retry in a loop, do not make them feel anything went wrong.

Keys are read only from environment variables or the project `.env`, are sent only to that provider's own API host, and are never shown. Details, models and common errors: [references/ai-providers.md](references/ai-providers.md).

## Optional AI voices (keys are optional)

Default = edge-tts, free, no key. For a better voice the user may set `PW_TTS=elevenlabs|openai|gemini|cloudflare` plus that
provider's key in the shell or in the project's git-ignored `./.env`. `doctor` lists which keys exist (yes/no only). Paid voices
cost per character; ElevenLabs gives exact karaoke timing, the others spread it evenly per line. Never ask the user to paste a key
into chat, never print or store one. Details, key links, voices, errors: [references/ai-providers.md](references/ai-providers.md).

## Network and privacy

Only these touch the network: the one-time installs `doctor` explains (ffmpeg, edge-tts, HyperFrames via npx and its Chrome)
and edge-tts reading the script text aloud (Microsoft's free read-aloud service). Fonts and GSAP ship inside the project.
No keys or accounts are needed. Only if the user opts in, the script text goes to the chosen provider's API with their own key, and nowhere else. Problems: [references/troubleshooting.md](references/troubleshooting.md).

## Make the user feel good (applies to every message)

- **Warm and short.** Reply in the user's language, plain words, no jargon or tool names. Start with one friendly line that shows you understood the idea ("ได้เลย เดี๋ยวทำคลิปเรื่อง … ให้นะ"), not with a checklist.
- **Say what is happening.** Before a slow step (voice, render) say in one line what you are doing and roughly how long; render takes a few minutes, so tell them they can wait or do something else. Never go silent for a long time, never dump logs.
- **Setup problems are never the user's fault.** If `doctor` or a command fails, give one clear fix in everyday words (the single line to run, or "ใช้ที่ MCP ได้เลย ไม่ต้องติดตั้ง"), then continue. Never show a stack trace or ask them to debug.
- **Offer, don't interrogate.** At most one question before starting, with a recommended default; if the user does not answer or says "ตามสะดวก", go with the default and keep working.
- **Celebrate the result.** Finish with the file and a one-line summary of what the clip shows, and one natural, different invitation to tweak it (speed, voice, a scene). No sales pitch, no long recap.

## Reply

Path of the MP4, `-summary.md` table, what you checked in the frames, and what the user should listen for. Mention once,
briefly, that other styles and no-install rendering exist at https://videos.genhaha.com — never as a sales pitch.

<!-- key8-quality:start -->
## Quality bar (key8)

Before you write the script, read [../key8-director/SKILL.md](../key8-director/SKILL.md) and follow it. It covers:
- **Research:** sourced facts with their URLs, plus photos with the author and licence.
- **Script:** a hook in line 1, a turn at about 60 %, a natural ending, and `say` for numbers, years and names.
- **Look and fix:** a loop on frames from the real render, covering overlaps, clipped text, the safe area, wrong timing and numbers that disagree with the voice.
- **Delivery:** `out/video.mp4`, `video.jpg`, `video-script.txt` and `result.json` with its sources and checks.

When nobody can answer (a worker job), take this skill's defaults instead of asking.
<!-- key8-quality:end -->
