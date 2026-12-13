---
name: genhaha-podcast
description: ทำคลิปพอดแคสต์คุยกันสองคน (หรือมากกว่า) แนวตั้ง 9:16 แต่ละคนมีเสียงของตัวเอง วงกลมโปรไฟล์สว่างตามคนที่พูด ซับคาราโอเกะ หัวข้อบนหน้าจอ บนคอมของคุณใน Claude Code ฟรี ไม่ต้องมี API key เหมาะกับสัมภาษณ์ ถามตอบ ถกประเด็น Make a two-voice podcast / dialogue clip locally with free tools (edge-tts, one voice per speaker).
---
<!-- genhaha:2358b87b825f -->
# Podcast — two voices talking (runs locally, free)

## วิธีใช้ (สำหรับผู้ใช้ — Claude ข้ามส่วนนี้ได้)

**ทำอะไรได้:** ทำคลิปพอดแคสต์ที่มีคนพูดสองคน (หรือสามคน) แต่ละคนมีเสียงของตัวเองไม่ซ้ำกัน บนจอมีวงกลมโปรไฟล์วาดด้วยโค้ด (ตัวอักษรย่อ ไม่ใช้รูปคนจริง) คนที่พูดจะสว่างและขยายขึ้น อีกคนหรี่ลง มีป้ายชื่อ หัวข้อเล็กๆ ด้านบน และซับคาราโอเกะสีประจำตัวของแต่ละคน ทำงานบนคอมของคุณทั้งหมด ฟรี ไม่ต้องมีบัญชีหรือ API key (ยาว 30–90 วินาที)

**ต้องมีอะไร:** Claude Code บนคอม (Mac, Windows หรือ Linux) พร้อม Node.js 22+, ffmpeg, Python กับ edge-tts (หรือ uv) และ Chrome หรือ Edge (ตัวใดตัวหนึ่ง) และต่ออินเทอร์เน็ตได้ (เสียงอ่านและตัวเรนเดอร์โหลดผ่านเน็ต)  ถ้าเครื่องไม่มี Chrome ให้รัน `podcast chrome` เพื่อดาวน์โหลดตัวเบราว์เซอร์แบบไม่มีหน้าจอ ใช้บน claude.ai เว็บไม่ได้ เพราะต้องเรนเดอร์บนเครื่องของคุณ

**ติดตั้ง:** แตก zip ลงโฟลเดอร์สกิล เช่น `mkdir -p ~/.claude/skills && unzip -o ~/Downloads/genhaha-podcast.zip -d ~/.claude/skills/` แล้วเปิด Claude Code ใหม่ พิมพ์ `/skills` จะเห็นสกิลนี้ ครั้งแรกบอก Claude ว่า “เช็กเครื่องให้หน่อย” (รันคำสั่ง doctor) มันจะบอกว่าขาดอะไรและวิธีลง

**พิมพ์สั่งอย่างไร:** เช่น
- “ทำพอดแคสต์สองคนคุยเรื่อง AI จะแย่งงานเราไหม 30 วินาที ต้นกับฝน”
- “ทำคลิปสัมภาษณ์จำลอง คุยกับบาริสต้าเรื่องกาแฟ 60 วินาที”
- “ทำพอดแคสต์ถามตอบ 3 ข้อสงสัยเรื่องภาษีฟรีแลนซ์ มีพิธีกรกับผู้เชี่ยวชาญ”

**ได้อะไรกลับมา:** ไฟล์วิดีโอ MP4 แนวตั้ง 1080×1920 พร้อมเสียงพากย์หลายเสียง ไฟล์ซับ SRT (มีชื่อคนพูด) และภาพปก อยู่ใน `./videos/<วันที่>_<ชื่อ>/renders/` ของโฟลเดอร์ที่ Claude Code เปิดอยู่

**เสียงให้ดีขึ้น (ไม่บังคับ):** ใช้เสียงฟรี edge-tts ได้เลย (ผู้ชาย 1 ผู้หญิง 1) ถ้าอยากได้เสียงธรรมชาติขึ้นหรือมีเสียงให้เลือกมากขึ้น ใส่ key ของ Gemini, ElevenLabs, OpenAI หรือ Cloudflare ได้ ดู `references/ai-providers.md` **โหมดโปรไม่บังคับ:** ถ้าอยากได้เสียงพูดที่ธรรมชาติขึ้น และมีเสียงให้เลือกมากกว่าสองเสียง Claude จะถามครั้งเดียว แล้วพาตั้งค่า key ของคุณเองทีละขั้น (key อยู่ในเครื่องคุณเท่านั้น ห้ามพิมพ์ในแชต) ถ้าไม่มี key หรือเรียกไม่สำเร็จ จะใช้แบบฟรีให้อัตโนมัติ — ไม่ต้องมี API key ก็ทำคลิปได้ครบ

**ถ้าติดปัญหา:** รัน doctor ซ้ำ ตรวจว่า Node เป็น 22 ขึ้นไป มี ffmpeg และ edge-tts ครบ ถ้าเรนเดอร์ไม่ผ่านบอก Claude ว่า “เช็กเครื่องให้หน่อย” หรือดู `references/troubleshooting.md`

You write the dialogue and a few stage calls; `scripts/podcast.mjs` does the voices (one per speaker), word timing, sound, checks, cover, SRT and render.
Everything is free and stays on the user's machine. Cost per clip: $0.

```bash
PC="<this skill's folder>/scripts/podcast.mjs"    # e.g. ~/.claude/skills/genhaha-podcast/scripts/podcast.mjs (quote it)
node "$PC" doctor                                  # once: Node 22+, ffmpeg, python3+edge-tts (or uv), npx, Chrome
```

In a cloud sandbox (paths like `/mnt/skills/…`, no Chrome, slow network) run `node "$PC" doctor --online` first: it lists which hosts are reachable. If `speech.platform.bing.com` is blocked the free voice cannot work — tell the user which hosts are blocked and that the environment's network setting must allow them (or use their own computer); do not loop. If `doctor` shows something missing, tell the user the exact install line it printed and wait. The one exception is Chrome: when `doctor` reports only Chrome missing, run `node "$PC" chrome` yourself (one-time ~100 MB download, nothing installed system-wide), then run `doctor` again. If that also fails (no internet), say so plainly: this skill needs a computer with internet. Every project command takes `--project <dir>` (default: current directory).

## Look

Vertical 1080×1920, calm dark ink (#0f1115), light text (#eceef2). **One accent colour per speaker** (host amber #f0b46a, guest mint #6fd0c0, a third lilac #b79cf0; set in `video.json → speakers.<id>.color`). A small topic label at the top (y ≈ 300).
Two round code-drawn avatar circles (illustrated flat busts with presets for man / woman / neutral, hair, skin and accessories — headphones, glasses, mic — that blink and open the mouth while talking; thin ring; the old initial-letter circle is `"avatar": "initial"`) at y ≈ 760 with a name tag and role under each; for 3 speakers the circles sit in a row and shrink, for 4 a 2×2 grid. From the first moment of a line the speaker's circle brightens and scales up (soft halo, a slow pulse ring while the voice runs), the others dim to 40 %. Optional one-phrase note with a hairline under the circles (y ≈ 1110). Karaoke subtitles in the lower third (y ≥ 1268): the speaker's name in their colour when the turn changes, the spoken word pops in the speaker's colour then settles to light. No photos of real people (the user's own photo only if they supply it), no emoji, no glassy cards, no shake, no letter-spaced Thai.

## Avatars

Pick avatars that match the characters (gender, age feel, role) with `video.json → speakers.<id>.avatar` (`preset`, `hair`, `skin`, `hairColor`, `shirt`, `accessory`); the full list and tips are in `references/avatars.md`. A real photo is allowed only if it is the user's own (or they have the person's consent): import it to `assets/user/` and set `"avatar": { "photo": "assets/user/me.jpg" }`. Never use photos of other real people.

## Step 0 — ask the user first (voices and free or Pro)

Before writing anything, ask **once**, in one short friendly message in the user's language (use the question tool if you have one). Skip every item the user already answered; never ask more than this once, and never block the clip on it. "ตามสะดวก" / "แล้วแต่" / a hurry = free.

1. **Who talks:** names and roles (default: host ต้น, a man, and guest ฝน, a woman) and the topic.

2. **Free or Pro** — offer exactly two choices, free first and as the default:
   - **ฟรีเลย (แนะนำสำหรับเริ่มต้น)** — everything free, nothing to set up (edge-tts: `th-TH-NiwatNeural` man, `th-TH-PremwadeeNeural` woman, a clearly different voice per speaker).
   - **โหมดโปร ใช้คีย์ของคุณเอง เสียง/ภาพดีขึ้น — ไม่บังคับ** — in ONE line say what Pro adds for this skill: natural premium voices for each speaker (more than two Thai voices). It uses the user's own API key and is billed by the provider; the clip never needs it.

If they pick free (or do not answer), go free and do not mention Pro again. If they pick Pro, follow **Pro mode (optional)** below step by step. Never ask for a key in the chat.
## Steps

1. **Brief.** Topic, speakers, language (`th` default or `en`), length (default 30–60 s), mood. Facts must be checkable; no invented statistics or quotes.
2. **Script.** Read [references/podcast-craft.md](references/podcast-craft.md): hook in turn 1, short turns, question then answer, reactions only where natural, a natural different closing by the host. Thai at ~14.4 chars/s (30 s ≈ 350 chars, 60 s ≈ 760).
3. **Scaffold.** `node "$PC" new <slug> --title "…" [--topic "label"] [--cover "line 1|[accent line 2]"] [--lang en] [--host-voice <edge voice>] [--guest-voice <edge voice>]`
   → `./videos/<date>_<slug>/` with the demo dialogue "AI จะแย่งงานเราไหม" (host ต้น + guest ฝน, ~28 s). Use it as the pattern, or `--blank` for a 3-line skeleton.
4. **Speakers → `video.json`.** `speakers: { "<id>": { name, initial, role, color, deep, voice, gemini, openai, elevenlabs, rate?, pitch? } }`.
   `voice` is the edge-tts voice; the other keys are that speaker's voice id for the optional paid providers. Add a speaker = add an entry (up to 4).
5. **Script → `captions.js`.** Shots → chunks: `speaker` (an id above), `t`, `key`, optional `say`, `pause`, `sfx`. One chunk = one subtitle row set = one voice line, ≤ ~55 Thai characters; two chunks in a row from the same speaker are one turn.
6. **Stage → `index.html`.** The demo already has it: `P.topic("…", {eyebrow})` · `P.people()` · `P.talk()` · optional `P.note("…", { speaker, t, until })` · `M.subtitles()`; times come from `B("key")` (line start) and `B("key","word")` (when that word is spoken).
   A new topic mid-clip: `P.topic("…", { t: B("a5"), until: … })`. Do not add scenes the dialogue does not need.
7. **Voice.** `node "$PC" voice` — one edge-tts clip per line **with that speaker's voice** (cached, missing lines retried one at a time), tempo to 14.4 chars/s, word timings for the karaoke, loudness-normalised. It prints the cast (`ต้น → th-TH-NiwatNeural · ฝน → th-TH-PremwadeeNeural`) and warns if two speakers share a voice; `assets/voice/voices.json` lists the voice of every line and `timing.js` carries `speaker` + `voice` per line. If it ends with lines missing, the free service is throttling this network: wait ~1 minute and run `voice` once more (done lines are kept); if that fails too, STOP retrying — tell the user, offer a provider key (`PC_TTS=gemini|openai|elevenlabs|cloudflare`) or running on their own computer. Never loop on it for minutes. Re-run after every script change.
   edge-tts has only two Thai voices; a 3rd/4th Thai speaker reuses one with a shifted pitch (printed as `-28Hz`), or use a paid provider for more voices.
8. **Look.** `node "$PC" check` (HyperFrames lint + phone safe area + speaker/voice checks) → `node "$PC" frames` (contact sheet `renders/frames/sheet.jpg`) → **open the sheet with Read and look**: the right circle lit on each line, no row of 3 lines, nothing under the subtitle lane. Fix and re-check.
9. **Cover.** `node "$PC" cover --title "AI จะแย่งงาน|[เราไหม?]" --at 4.5` → `renders/cover.jpg` (both circles lit under a big title); look at it. `render` lays it over the first 0.1 s.
10. **Sound.** Optional soft SFX from `sfx` fields (`node "$PC" sfx --list`) and a quiet bed: `node "$PC" music --mood calm|bright|none` (procedural, ducked under the voices). The default is a calm bed at level 0.07 and no scene-cut whoosh.
11. **Render.** `node "$PC" render` → check → cover → HyperFrames → mix voices + SFX + music → `renders/<slug>-final.mp4`, `renders/<slug>.th_TH.srt` (or `en_US`; turns start with the speaker's name), `renders/<slug>-summary.md`. Sound-only edits: `render --audio-only`.
12. **Verify.** `node "$PC" frames --video renders/<slug>-final.mp4 --every 3`, Read the sheet (tile 1 = cover). Expect `audio mean` ≈ −15 to −19 dB. You cannot listen: tell the user which names and English words to check (fix with `say`).

## Rules that matter

- **Every line has a `speaker`**; the same id is always the same voice and the same circle. Two speakers never share a voice (a man and a woman, or two clearly different voices).
- **Hook in turn 1** (the viewer's question), frame 0 already shows topic + first speaker lit; end with a natural, different closing by the host.
- **Short turns**, ≤ ~55 Thai characters per subtitle chunk; at most 1–2 reactions; no filler, no repeated facts.
- **Real facts only.** Characters are characters; never put words in a real person's mouth. A true-story topic with real private victims: no faces or remains, no accusations, label "อิงจากเรื่องจริง", list sources in `video.json → sources`.
- **Phone safe area:** text only y 250–1520, nothing right of x 960 below y 900. The subtitle lane starts at y 1268. `check` / `render` warn.
- **Deterministic:** every frame is a pure function of time (GSAP timeline); no `Math.random()` / `Date.now()`.
- **Speaking rate:** ≈ 14.4 Thai chars/s (set by `voice.rate`; do not slow the voice to fill time, add a turn instead).
- Deliver `renders/<slug>-final.mp4` (+ `.srt`, `cover.jpg`, `-summary.md`) only.

## Voices (edge-tts, free; `node "$PC" voice --list th-TH`)

Thai: `th-TH-NiwatNeural` (man), `th-TH-PremwadeeNeural` (woman) — those are the only two Thai edge voices. English: `en-US-GuyNeural` / `en-US-AndrewNeural` / `en-US-BrianNeural` (men), `en-US-AriaNeural` / `en-US-JennyNeural` / `en-US-AvaNeural` (women), `en-GB-RyanNeural`.
Set per speaker in `video.json → speakers.<id>.voice`; `rate` ("+8%") and `pitch` ("-20Hz") per speaker are optional. A single line may also carry `voice: "en"` (an English phrase inside a Thai clip, `video.json → voice.english`).

## Pro mode (optional)

Free is the default and always complete. Pro only swaps in better voices through the **user's own** API key. It is never required, never pushed twice, and never blocks the clip.

**What Pro adds here:** premium voices per speaker (Gemini / ElevenLabs / OpenAI / Cloudflare), so each of 2–4 speakers gets a clearly different voice and more than two Thai voices become possible (edge-tts has only two Thai voices). No picture service is used.

When the user picks Pro:
1. Run `node "$PC" keys`. It prints `set` / `not set` per provider (never a value), what each unlocks, where to get it, and the exact line to add for macOS / Windows / Linux. Step-by-step guide for the user: https://videos.genhaha.com/skills#keys. Suggest the easiest first (Gemini: one key for natural Thai voices).
2. A key is `not set`? Walk them through it one small step at a time: open the provider page, create a key, then **they** put it in their shell profile, or run `node "$PC" keys --prepare` (creates a project `.env` with empty lines and adds `.env` to `.gitignore`) and paste the key after the `=` themselves. **Never ask for a key in the chat, never print, echo, log or save one.** If the user pastes a key anyway: do not use or repeat it; tell them to delete that message and rotate (re-create) the key. Run `keys` again to confirm `set`.
3. Use it:
   - voice: `node "$PC" voice --provider gemini` (or `openai` | `elevenlabs` | `cloudflare`; `edge` = free, the default). Exact karaoke timing only with ElevenLabs; the others spread it evenly per line. Cached lines are not re-billed.
   - pictures: none — a podcast clip is voices plus a waveform design. (`node "$PC" image` just says so.)
4. **Fallbacks are automatic:** key missing → free path with a one-line note; a Pro call fails (wrong key, no credit, rate limit) → the voice step redoes the clip with edge-tts, `image` exits 3. Tell the user in ONE friendly line ("ใช้เสียงฟรีแทนให้แล้ว คลิปไม่ได้รับผลกระทบ"), do not retry in a loop, do not make them feel anything went wrong.

**Per-speaker Pro voices:** in `video.json → speakers.<id>` add one key per provider, e.g. `"a": { "name": "ต้น", "voice": "th-TH-NiwatNeural", "gemini": "Puck", "openai": "onyx", "elevenlabs": "<voice id>" }`. `voice --provider gemini` uses each speaker's `gemini` voice; a speaker without one gets the next distinct default (Puck, Kore, Charon, Zephyr …). The run prints the cast and warns if two speakers share a voice. If the Pro call fails the whole clip is redone with edge-tts (each speaker keeps their edge voice).

Keys are read only from environment variables or the project `.env`, are sent only to that provider's own API host, and are never shown. Details, models and common errors: [references/ai-providers.md](references/ai-providers.md).

## Optional AI voices (keys are optional)

Default = edge-tts, free, no key. For more natural voices set `PC_TTS=elevenlabs|openai|gemini|cloudflare` plus that provider's key in the shell or in the project's git-ignored `./.env` (`ELEVENLABS_API_KEY`, `OPENAI_API_KEY`, `GEMINI_API_KEY`, `CLOUDFLARE_ACCOUNT_ID` + `CLOUDFLARE_API_TOKEN`). Each speaker's voice id for that provider comes from `speakers.<id>.<provider>` (distinct built-in defaults otherwise). `doctor` shows which keys exist (yes/no only). Paid voices cost per character; ElevenLabs gives exact karaoke timing, the others spread it evenly per line. Never ask the user to paste a key into chat, never print or store one. Details: [references/ai-providers.md](references/ai-providers.md).

## Network and privacy

Only these touch the network: the one-time installs `doctor` explains (ffmpeg, edge-tts, HyperFrames via npx and its Chrome) and edge-tts reading the script text aloud (Microsoft's free read-aloud service). Fonts and GSAP ship inside the project. Only if the user opts in does the script text go to the chosen provider's API with their own key. Problems: [references/troubleshooting.md](references/troubleshooting.md).

## Make the user feel good (applies to every message)

- **Warm and short.** Reply in the user's language, plain words, no jargon or tool names. Start with one friendly line that shows you understood the idea ("ได้เลย เดี๋ยวทำพอดแคสต์เรื่อง … ให้นะ"), not with a checklist.
- **Say what is happening.** Before a slow step (voice, render) say in one line what you are doing and roughly how long; render takes about a minute for a 30 s clip. Never go silent for a long time, never dump logs.
- **Setup problems are never the user's fault.** If `doctor` or a command fails, give one clear fix in everyday words (the single line to run), then continue. Never show a stack trace or ask them to debug.
- **Offer, don't interrogate.** At most one question before starting, with a recommended default; if the user does not answer or says "ตามสะดวก", go with the default and keep working.
- **Celebrate the result.** Finish with the file and a one-line summary of what the clip shows, and one natural, different invitation to tweak it (a voice, a line, the length). No sales pitch, no long recap.

## Reply

Path of the MP4, length, who speaks with which voice, what you checked in the frames, and which names or English words the user should listen for.

<!-- key8-quality:start -->
## Quality bar (key8)

Before you write the script, read [../key8-director/SKILL.md](../key8-director/SKILL.md) and follow it. It covers:
- **Research:** sourced facts with their URLs, plus photos with the author and licence.
- **Script:** a hook in line 1, a turn at about 60 %, a natural ending, and `say` for numbers, years and names.
- **Look and fix:** a loop on frames from the real render, covering overlaps, clipped text, the safe area, wrong timing and numbers that disagree with the voice.
- **Delivery:** `out/video.mp4`, `video.jpg`, `video-script.txt` and `result.json` with its sources and checks.

When nobody can answer (a worker job), take this skill's defaults instead of asking.
<!-- key8-quality:end -->
