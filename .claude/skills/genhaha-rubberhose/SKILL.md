---
name: genhaha-rubberhose
description: ทำคลิปแนวตั้ง 9:16 สไตล์การ์ตูนยุค 1930 แขนขาเส้นหมี่ ถุงมือขาว ตาพายตัด ทุกอย่างเด้งตามจังหวะ มีฟิล์มเก่า เส้นสั่น เกรน รอยขีด และปิดท้ายด้วยวงกลมหุบ (iris-out) เสียงผู้บรรยายคนเดียวแบบโฆษกยุคเก่า ตัวละครขยับปากตามเสียงจริงได้ เหมาะกับเรื่องตลกสั้นๆ มุกแบบสแลปสติก นิทานหักมุม ไม่เกิน 30 วินาที บนคอมของคุณใน Claude Code ฟรี ไม่ต้องมี API key Make a vertical 1930s rubber-hose cartoon short: noodle limbs, white gloves, pie-cut eyes, a steady bounce, old-film boil, grain, scratches and an iris-out, one old-time narrator (edge-tts), drawn with SVG + GSAP and rendered locally with HyperFrames into a phone-sized MP4, free.
---
<!-- genhaha:71f0edee535c -->
# Rubber-hose cartoon — "การ์ตูนแขนขาเส้นหมี่ยุค 1930" (runs locally, free)

## วิธีใช้ (สำหรับผู้ใช้ — Claude ข้ามส่วนนี้ได้)

**ทำอะไรได้:** ทำคลิปการ์ตูนขาวดำแบบหนังการ์ตูนยุค 1930 บนกระดาษสีครีม ตัวละครแขนขาเป็นเส้นยางไม่มีข้อศอก ใส่ถุงมือขาว ตาแบบพายตัด ยิ้มเห็นฟัน ทุกอย่างเด้งดึ๋งตามจังหวะ มีลุคฟิล์มเก่า (เส้นสั่น เกรน รอยขีด ฝุ่น แสงกะพริบ) ตัวละครทำท่าตกใจสองจังหวะ (double-take) ตีพลาด ของพังกระจาย แล้วจบด้วยวงกลมดำหุบลงแบบการ์ตูนสมัยก่อน มีเสียงผู้บรรยายคนเดียว ซับขาวขอบดำอยู่ใต้ฉาก เสียงประกอบการ์ตูน (บ๊อง สปริง นกหวีดสไลด์ ยุงหึ่ง ของพัง) และเพลงแร็กไทม์เบาๆ ภาพวาดด้วยโค้ดทั้งหมด ไม่ใช้ภาพ AI ทำงานบนคอมของคุณ ฟรี ไม่ต้องมีบัญชีหรือ API key (ยาวไม่เกิน 30 วินาที)

**ต้องมีอะไร:** Claude Code บนคอม (Mac, Windows หรือ Linux) พร้อม Node.js 22+, ffmpeg, Python กับ edge-tts (หรือ uv) และ Chrome หรือ Edge (ตัวใดตัวหนึ่ง) และต่ออินเทอร์เน็ตได้ (เสียงอ่านและตัวเรนเดอร์โหลดผ่านเน็ต) ถ้าเครื่องไม่มี Chrome ให้รัน `rubberhose chrome` เพื่อดาวน์โหลดตัวเบราว์เซอร์แบบไม่มีหน้าจอ ใช้บน claude.ai เว็บไม่ได้ เพราะต้องเรนเดอร์บนเครื่องของคุณ

**ติดตั้ง:** แตก zip ลงโฟลเดอร์สกิล เช่น `mkdir -p ~/.claude/skills && unzip -o ~/Downloads/genhaha-rubberhose.zip -d ~/.claude/skills/` แล้วเปิด Claude Code ใหม่ พิมพ์ `/skills` จะเห็นสกิลนี้ ครั้งแรกบอก Claude ว่า “เช็กเครื่องให้หน่อย” (รันคำสั่ง doctor) มันจะบอกว่าขาดอะไรและวิธีลง

**พิมพ์สั่งอย่างไร:** เช่น
- “ทำคลิปการ์ตูนยุค 1930 ผู้ชายสู้กับยุงตัวเดียวทั้งคืน 25 วินาที”
- “ทำการ์ตูนเส้นหมี่ เรื่องคนพยายามเปิดขวดแยมที่เปิดไม่ออก ลองสามวิธีแล้วหักมุมตอนจบ”
- “ทำคลิปแนวการ์ตูนเก่าขาวดำ นาฬิกาปลุกที่ไม่ยอมหยุดดัง”

**ได้อะไรกลับมา:** ไฟล์วิดีโอ MP4 แนวตั้ง 1080×1920 ขนาดพอดีมือถือ (ประมาณ 16 MB ต่อ 26 วินาที) พร้อมเสียงพากย์ เสียงประกอบ และเพลงประกอบเบาๆ ไฟล์ซับ SRT และภาพปก อยู่ใน `./videos/<วันที่>_<ชื่อ>/renders/` ของโฟลเดอร์ที่ Claude Code เปิดอยู่

**เสียงให้ดีขึ้น (ไม่บังคับ):** ใช้เสียงฟรี edge-tts ได้เลย (เสียงผู้ชายไทยเป็นผู้บรรยาย) ถ้าอยากได้เสียงที่ธรรมชาติขึ้นหรือทุ้มแบบโฆษกยุคเก่า ใส่ key ของ Gemini, ElevenLabs, OpenAI หรือ Cloudflare ได้ ดู `references/ai-providers.md` **โหมดโปรไม่บังคับ:** Claude จะถามครั้งเดียว แล้วพาตั้งค่า key ของคุณเองทีละขั้น (key อยู่ในเครื่องคุณเท่านั้น ห้ามพิมพ์ในแชต) ถ้าไม่มี key หรือเรียกไม่สำเร็จ จะใช้แบบฟรีให้อัตโนมัติ — ไม่ต้องมี API key ก็ทำคลิปได้ครบ

**ถ้าติดปัญหา:** รัน doctor ซ้ำ ตรวจว่า Node เป็น 22 ขึ้นไป มี ffmpeg และ edge-tts ครบ ถ้าเสียงฟรีโหลดไม่ครบให้รอสักนาทีแล้วสั่งใหม่ ถ้าเรนเดอร์ไม่ผ่านบอก Claude ว่า “เช็กเครื่องให้หน่อย” หรือดู `references/troubleshooting.md`

You write a short comic story for one narrator (`captions.js`) and the scene code with the Hose kit (`S.char / man.say / man.take / man.pose / arms[1].to`, `S.bug / bug.fly`, `S.cam / S.cut / S.iris / S.icon / S.smear`); `scripts/rubberhose.mjs` does the voice, per-character mouth timing, checks, cartoon SFX, a ragtime bed, cover, SRT and a phone-sized render. Everything is free and stays on the user's machine. Cost per clip: $0.

```bash
RH="<this skill's folder>/scripts/rubberhose.mjs"   # e.g. ~/.claude/skills/genhaha-rubberhose/scripts/rubberhose.mjs (quote it)
node "$RH" doctor                                   # once: Node 22+, ffmpeg, python3+edge-tts (or uv), npx, Chrome
```

In a cloud sandbox (paths like `/mnt/skills/…`, no Chrome, slow network) run `node "$RH" doctor --online` first: it lists which hosts are reachable. If `speech.platform.bing.com` is blocked the free voice cannot work — tell the user which hosts are blocked and that the environment's network setting must allow them (or use their own computer); do not loop. If `doctor` shows something missing, tell the user the exact install line it printed and wait. The one exception is Chrome: when `doctor` reports only Chrome missing, run `node "$RH" chrome` yourself (one-time ~100 MB download, nothing installed system-wide), then run `doctor` again. If that also fails (no internet), say so plainly: this skill needs a computer with internet. Every project command takes `--project <dir>` (default: current directory).

## Look

Vertical 1080×1920, drawn with SVG + GSAP only (no images, no WebGL, no CDN), every frame a pure function of time. No emoji, no glass cards, no letter-spaced Thai.
- **Paper and ink:** cream `#f2ebd8` paper, black ink `#14110e` outlines ~11 px, white fills, two warm tints for shading; a simple set (wallpaper pattern, floor boards, furniture) drawn as svg, wider than the frame for camera moves.
- **Characters:** the kit's man — white round face, black nightcap with a bobble, bow tie, white gloves, noodle arms (bezier, no elbows), round shoes; thirteen faces (sleep grin shock angry cross sigh happy dizzy smug worry tender smirk pleased), fifteen poses; the mosquito — pie eyes, proboscis, buzzing wings, noodle legs. Original designs; never copy a studio's characters.
- **Motion:** everything bounces on a ~0.5 s beat (`bounceBeat`, `S.beat`), double-takes (`take`), wind-up → fast swing → smear arc → star + shake on a hit, elastic settles.
- **Old film (automatic):** line boil 8 fps, grain `#hgrain` re-seeded every 1/12 s, scratches and specks at seeded times, flicker, vignette; scenes change with an iris, the clip ends with an iris-out.
- **Mouths:** `man.say(key)` opens and closes the mouth on the real per-character voice timing (`timing.js → TTS_TIMING.chars`) — use it for the one line the character says himself.
- **Subtitle:** white Kanit 800 66 px, thick black stroke, from y 1320 = **under the scene** (the bed / floor bottom sits at screen y 1310 on wide shots), word pops in pale yellow as it is spoken, `[accent]` words stay yellow; max 2 rows, ending by y 1520.
- **Lanes:** text only in y 250–1520 and left of x 960 below y 900.

## Step 0 — ask the user first (story, free or Pro)

Before writing anything, ask **once**, in one short friendly message in the user's language (use the question tool if you have one). Skip every item the user already answered; never ask more than this once, and never block the clip on it. "ตามสะดวก" / "แล้วแต่" / a hurry = defaults.

1. **The story:** the gag in one line — default: the demo's man vs one mosquito. Offer 2–3 fitting ideas (a jar that will not open, an alarm clock that will not stop, a chair that keeps collapsing). A comic story may be invented; a fact in it must be real.
2. **Free or Pro** — offer exactly two choices, free first and as the default:
   - **ฟรีเลย (แนะนำสำหรับเริ่มต้น)** — everything free, nothing to set up (edge-tts narrator).
   - **โหมดโปร ใช้คีย์ของคุณเอง เสียงดีขึ้น — ไม่บังคับ** — in ONE line say what Pro adds: a more natural, deeper announcer voice (e.g. Gemini "Charon"). It uses the user's own API key and is billed by the provider; the clip never needs it.

If they pick free (or do not answer), go free and do not mention Pro again. If they pick Pro, follow **Pro mode (optional)** below step by step. Never ask for a key in the chat.

## Steps

1. **Brief.** The gag, language (`th` default or `en`), length (**≤ 30 s**, default ~26 s), the props of the three tries, the twist ending.
2. **Script.** Read [references/rubberhose-craft.md](references/rubberhose-craft.md): calm setup → trouble → three escalating tries → twist → a soft, different ending; announcer lines ≤ ~40 Thai chars; ~300–350 chars total at 14.4 chars/s.
3. **Scaffold.** `node "$RH" new <slug> --title "…" [--cover "line 1|[accent line 2]"] [--lang en] [--voice <edge voice>]` → `./videos/<date>_<slug>/` with the working demo ("ยุงตัวเดียว", ~26 s, 7 shots, one narrator, the man lip-syncs the last line). Use it as the pattern, or `--blank` for a 2-shot skeleton. Kit API: `template/README.md` (also copied header in `hose-kit.js`).
4. **Script → `captions.js`.** Shots → chunks: `t` (with `[accent]` words), `key`, optional `say`, `sfx` (`"bonk@w:<word>"`, `"swish@0.5"`), `pause`. One chunk = one subtitle = one voice line. No `who` for narration.
5. **Scenes → `index.html`.** One `<section data-shot="id">` per shot. The set and the characters once at the top; then per shot, **each mover's tweens in time order** (arms, legs, camera, `bug.fly` waypoints); times only from `at / end / atW`; the camera with the demo's `wide(t, fx, zoom, d)` helper on wide shots; `S.cut(t, { type: "iris" })` for a jump; `S.iris(TOT - 0.9, …, "close")` at the end. Copy the demo's patterns (hits, double-take, props in the glove, the bug landing below the eye line).
6. **Voice.** `node "$RH" voice` — one edge-tts clip per line (cached, missing lines retried one at a time), tempo to 14.4 chars/s, word boundaries → per-character times (`TTS_TIMING.chars`, used by the mouth and the karaoke), loudness-normalised; `timing.js` and the `<section>` times are rewritten. If it ends with lines missing, the free service is throttling this network: wait ~1 minute and run it once more (done lines are kept); if that fails too, STOP retrying — tell the user, offer a provider key (`RH_TTS=gemini|openai|elevenlabs|cloudflare`) or running on their own computer. Re-run after every script change, then re-check the scene timings.
7. **Check.** `node "$RH" check` — HyperFrames lint + every `at / end / atW / say` key (also `["k1","k2"].map(at)`) exists in captions.js + kit warnings (`hose:` out-of-order limb / camera / flight tweens, a tiny bug) + each shot ≥ 3 s + subtitle length + no emoji / raster images / CDN / `#grain` + page errors + phone safe area sampled every 0.1 s. Fix every ✗ and ⚠.
8. **Look.** `node "$RH" frames` (contact sheet `renders/frames/sheet.jpg`, one frame per line) → **open the sheet with Read and look**: the right face per line, the bug readable and not over the eyes/mouth, props in the glove, the subtitle under the bed. For the lip-synced line: `frames --at` 5–6 times 0.12 s apart → the mouth must open and close. Fix and re-check.
9. **Cover.** `node "$RH" cover --title "ยุง|[ตัวเดียว]" --at 1.2` → `renders/cover.jpg` (a wide frame + the title in cream boxes under the scene, y 1300); look at it. `render` lays it over the first 0.1 s.
10. **Sound.** Cartoon SFX from the `sfx` fields (`node "$RH" sfx --list`: swish bonk boing slide slideup buzz crash pop …) and a bed: `node "$RH" music --mood ragtime|playful|calm|none` (procedural oom-pah + piano stabs, ducked under the voice; default `ragtime`).
11. **Render.** `node "$RH" render` → check → cover → HyperFrames → mix voice + SFX + music → phone-friendly h264 (CRF 27, 5 Mbit/s cap; `video.json → encode`) → `renders/<slug>-final.mp4` (~0.6 MB per second), `renders/<slug>.th_TH.srt` (or `en_US`), `renders/<slug>-summary.md`. It warns if the file is heavy. Sound-only edits: `render --audio-only`.
12. **Verify.** `node "$RH" frames --video renders/<slug>-final.mp4 --every 2`, Read the sheet (tile 1 = cover). Expect `audio mean` ≈ −15 to −19 dB and the grain still visible. You cannot listen: tell the user which names, numbers and English words to check (fix with `say`).

## Rules that matter

- **Time order per mover.** Limbs, the camera and the bug keep their build-time state: write each one's tweens top to bottom by time. Never move and rotate/scale the same group (two nested groups). Never `#grain` (the kit's is `#hgrain`).
- **≤ 30 s, shots ≥ 3 s,** one narrator, one camera move at a time; no Math.random / Date.now.
- **Readable on a phone:** the bug ≥ 0.4 of its size (zoom the camera for close-ups), props simple with thick outlines, nothing over the man's nose or mouth while he talks, subtitle under the scene, all text in y 250–1520 and left of x 960 below y 900.
- **Real facts only** when the clip states a fact (sources in `video.json → sources`); a comic story may be invented — say so in `video.json → story`. No invented numbers, studies or quotes.
- **Original characters only** (the kit's man and bug, or new ones in the same style) — never a studio's characters.
- **No emoji** anywhere, no glass cards, no letter-spaced Thai.
- **Natural, different closing:** a twist or a soft gag that fits this story; never the same stock line in every clip.
- **Speaking rate** ≈ 14.4 Thai chars/s (`voice.rate`); do not slow the voice to fill time, add a `pause`.
- Deliver `renders/<slug>-final.mp4` (+ `.srt`, `cover.jpg`, `-summary.md`) only; keep it phone-sized (do not raise `encode.maxrate`).

## Voices (edge-tts, free; `node "$RH" voice --list th-TH`)

One narrator: `th-TH-NiwatNeural` (man, the default) or `th-TH-PremwadeeNeural` (woman) — `video.json → voice.voice` or `new --voice`. English: `en-US-GuyNeural` / `en-US-AndrewNeural` (men), `en-US-AriaNeural` / `en-US-JennyNeural` (women). `voice.edge_pitch` ("-10Hz") makes the free voice a little deeper, more like an old announcer. A single line may carry `voice: "en"` (an English phrase inside a Thai clip).

## Pro mode (optional)

Free is the default and always complete. Pro only swaps in a better narrator through the **user's own** API key. It is never required, never pushed twice, and never blocks the clip.

**What Pro adds here:** a premium Thai narrator (Gemini / ElevenLabs / OpenAI / Cloudflare) — more natural; Gemini "Charon" is a deep old-time announcer. No picture service is used: the clip is drawn by code.

When the user picks Pro:
1. Run `node "$RH" keys`. It prints `set` / `not set` per provider (never a value), what each unlocks, where to get it, and the exact line to add for macOS / Windows / Linux. Step-by-step guide for the user: https://videos.genhaha.com/skills#keys. Suggest the easiest first (Gemini: one key; ElevenLabs: exact syllable timing for the mouth).
2. A key is `not set`? Walk them through it one small step at a time: open the provider page, create a key, then **they** put it in their shell profile, or run `node "$RH" keys --prepare` (creates a project `.env` with empty lines and adds `.env` to `.gitignore`) and paste the key after the `=` themselves. **Never ask for a key in the chat, never print, echo, log or save one.** If the user pastes a key anyway: do not use or repeat it; tell them to delete that message and rotate (re-create) the key. Run `keys` again to confirm `set`.
3. Use it: `node "$RH" voice --provider gemini` (or `elevenlabs` | `openai` | `cloudflare`; `edge` = free, the default). The narrator per provider: `video.json → voice.gemini` (e.g. `"Charon"`) / `.elevenlabs` / `.openai` / `.cloudflare`. Exact mouth/karaoke timing only with ElevenLabs; the others spread it evenly per line. Cached lines are not re-billed.
4. **Fallbacks are automatic:** key missing → free path with a one-line note; a Pro call fails (wrong key, no credit, rate limit) → the voice step redoes the clip with edge-tts. Tell the user in ONE friendly line ("ใช้เสียงฟรีแทนให้แล้ว คลิปไม่ได้รับผลกระทบ"), do not retry in a loop.

Keys are read only from environment variables or the project `.env`, are sent only to that provider's own API host, and are never shown. Details, models and common errors: [references/ai-providers.md](references/ai-providers.md).

## Network and privacy

Only these touch the network: the one-time installs `doctor` explains (ffmpeg, edge-tts, HyperFrames via npx and its Chrome) and edge-tts reading the script text aloud (Microsoft's free read-aloud service). Fonts and GSAP ship inside the project; the render itself works offline. Only if the user opts in does the script text go to the chosen provider's API with their own key. Problems: [references/troubleshooting.md](references/troubleshooting.md).

## Make the user feel good (applies to every message)

- **Warm and short.** Reply in the user's language, plain words, no jargon or tool names. Start with one friendly line that shows you understood the idea ("ได้เลย เดี๋ยวทำการ์ตูนยุค 1930 เรื่อง … ให้นะ"), not with a checklist.
- **Say what is happening.** Before a slow step (voice, render) say in one line what you are doing and roughly how long; render takes about a minute for a 26 s clip. Never go silent for a long time, never dump logs.
- **Setup problems are never the user's fault.** If `doctor` or a command fails, give one clear fix in everyday words (the single line to run), then continue. Never show a stack trace or ask them to debug.
- **Offer, don't interrogate.** At most one question before starting, with a recommended default; if the user does not answer or says "ตามสะดวก", go with the default and keep working.
- **Celebrate the result.** Finish with the file and a one-line summary of what the clip shows, and one natural, different invitation to tweak it (a gag, a face, the ending). No sales pitch, no long recap.

## Reply

Path of the MP4, length and file size, the narrator voice, what you checked in the frames (faces, mouth on the lip-synced line, bug readable, subtitle under the scene), and which names, numbers or English words the user should listen for.

<!-- key8-quality:start -->
## Quality bar (key8)

Before you write the script, read [../key8-director/SKILL.md](../key8-director/SKILL.md) and follow it. It covers:
- **Research:** sourced facts with their URLs, plus photos with the author and licence.
- **Script:** a hook in line 1, a turn at about 60 %, a natural ending, and `say` for numbers, years and names.
- **Look and fix:** a loop on frames from the real render, covering overlaps, clipped text, the safe area, wrong timing and numbers that disagree with the voice.
- **Delivery:** `out/video.mp4`, `video.jpg`, `video-script.txt` and `result.json` with its sources and checks.

When nobody can answer (a worker job), take this skill's defaults instead of asking.
<!-- key8-quality:end -->
