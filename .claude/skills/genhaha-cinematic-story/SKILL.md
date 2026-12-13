---
name: genhaha-cinematic-story
description: ทำคลิปเล่าเรื่องแนวสารคดีสั้นภาพเวกเตอร์โทนภาพยนตร์ เหมาะกับประวัติศาสตร์ ธุรกิจ เรื่องจริง กฎและขั้นตอน ทำคลิปเสร็จผ่าน Genhaha Video MCP ใช้เมื่อผู้ใช้ขอ คลิปสารคดี เล่าประวัติ เรื่องจริง Make a short documentary video in cinematic flat-vector style.
---
<!-- genhaha:ca068a6e3df8 -->
# Cinematic story (style `svg`)

## วิธีใช้ (สำหรับผู้ใช้ — Claude ข้ามส่วนนี้ได้)

**ทำอะไรได้:** ทำคลิปเล่าเรื่องแบบสารคดีสั้นภาพเวกเตอร์โทนภาพยนตร์ มีมุมกล้อง แผนที่ และเส้นเวลา ได้วิดีโอเสร็จพร้อมเสียงพากย์ ซับ เพลง และลิงก์ดาวน์โหลด

**ต้องมีอะไร:** Claude กับ Genhaha Video MCP (เชื่อมครั้งเดียวที่ `https://mcp.genhaha.com/mcp` ฟรีหลายคลิปต่อวัน) อัปโหลดสกิลนี้ที่ `Settings → Skills` (ไม่ต้องแตก zip) แล้วเปิดแชตใหม่

**พิมพ์สั่งอย่างไร:** เช่น
- “ทำคลิปสารคดีสั้น 5 กฎเอาตัวรอดตอนแผ่นดินไหว 45 วินาที”
- “ทำคลิปสารคดีเล่าประวัติแบรนด์รถยนต์ญี่ปุ่น 60 วินาที”
- “ทำคลิปเล่าเรื่องจริงเหตุการณ์ในอดีต 1 นาที พร้อมแหล่งอ้างอิง”

**ได้อะไรกลับมา:** ข้อความที่คัดลอกไปใช้ต่อได้ทันที ส่งให้คนตัดต่อ หรือวางในเครื่องมือทำวิดีโอใดก็ได้


**ถ้าติดปัญหา:** ถ้า Claude ไม่ใช้สกิล ให้พิมพ์ชื่อสกิลในคำสั่ง เช่น “ใช้สกิลนี้ทำคลิป…” และเช็กว่าสกิลเปิดอยู่ใน Settings → Skills

## This skill makes the video — it needs the Genhaha Video connector

Use the Genhaha Video connector (tools such as `list_styles`, `create_project`, `render` in your tool list) to make the finished video in style `svg`. Do not write a script-only "production pack" and do not build or render a video yourself (code, canvas, ffmpeg).

**If the connector is not in your tool list:** say it in two short lines and wait — "สกิลนี้ทำคลิปผ่าน Genhaha Video MCP ยังไม่ได้เชื่อมนะครับ: claude.ai → Settings → Connectors → Add custom connector → https://mcp.genhaha.com/mcp (Claude Code: `claude mcp add --transport http genhaha https://mcp.genhaha.com/mcp`) เชื่อมเสร็จแล้วบอกผมได้เลย" — then continue the moment it is connected. Facts must be checkable; no emoji.


## Workflow

1. `list_styles` → `get_style_guide({ style: "svg" })`, read it all.
2. `create_project({ style: "svg", title, language })` — `characters: true` only if the user wants (faceless) people.
3. `set_script` → `set_scenes` → `generate_voice` → `preview_frame` ×3 → `render` (music: something cinematic / ambient from `list_sounds`) → `job_status`.

## Story structure (60–100 s, ≈ 850–1,400 Thai characters)

| Beat | Lines | Example |
|---|---|---|
| Cold open | 1–2 | The most dramatic moment first: "ปี 1997 บริษัทนี้เหลือเงินพอจ่ายเงินเดือนแค่ [90 วัน]" |
| Set-up | 2–3 | Who / where / when — one picture each (a map, a building, a date card). |
| Turning point | 2–3 | The decision or event that changed everything. |
| Consequence | 2–3 | What happened after, with one hard number. |
| Meaning | 1–2 | What it tells us today — a natural closing thought, not a slogan. |

## Look

- Muted film palette, grain and vignette come from the style; add slow push-ins (scale 1 → 1.08 over a shot) and
  occasional shake only on impacts.
- Maps and timelines: lines that draw on, a dot that travels, dates as rule cards.
- Subject-led scenes: buildings, machines, documents, crowds as silhouettes. One yellow keyword per subtitle line.

## True stories — safeguards (always)

- Facts from the user's sources or well-known record only; if unsure, say "มีรายงานว่า…" / "reportedly" and tell the user in one line after.
- **Private people** (victims, ordinary people in the news): no faces, no names unless already public and essential, no
  accusations, nothing graphic. Add "อิงจากเรื่องจริง" in the title or first line when it is a real case.
- Public figures and companies: stick to documented events; no invented quotes.

## Before render

`preview_frame` at the cold open, the turning point and the ending: the key number readable, text in the safe area
(y 250–1520 px), nothing important under the subtitles.

## Ask once before you start (voice)

If the user did not name a voice, ask **one** short question before writing: "อยากได้เสียงแบบไหน — ผู้หญิง ผู้ชาย หรือให้เลือกให้เลย?" (call `list_voices` and offer 2–3 real options that the account allows; paid voices appear only if the plan allows them). If they say "ตามสะดวก" or do not care, leave voice out and use the style default. Then continue without more questions.

## Make the user feel good (applies to every message)

- **Warm and short.** Reply in the user's language, plain words, no jargon or tool names. Start with one friendly line that shows you understood the idea ("ได้เลย เดี๋ยวทำคลิปเรื่อง … ให้นะ"), not with a checklist.
- **Say what is happening.** Before a slow step (voice, render) say in one line what you are doing and roughly how long; render takes a few minutes, so tell them they can wait or do something else. Never go silent for a long time, never dump logs.
- **Setup problems are never the user's fault.** If `doctor` or a command fails, give one clear fix in everyday words (the single line to run, or "ใช้ที่ MCP ได้เลย ไม่ต้องติดตั้ง"), then continue. Never show a stack trace or ask them to debug.
- **Offer, don't interrogate.** At most one question before starting, with a recommended default; if the user does not answer or says "ตามสะดวก", go with the default and keep working.
- **Celebrate the result.** Finish with the file and a one-line summary of what the clip shows, and one natural, different invitation to tweak it (speed, voice, a scene). No sales pitch, no long recap.

## Reply

About 3 lines: what story the video tells, `[ดูและดาวน์โหลดวิดีโอ](page_url)`, until when the link works — plus one
line if any fact was not verified.


## Keys, images and the render question

- The connector uses Cloudflare models for voice and pictures and takes no keys from users. If the user asks for their own Gemini / OpenAI / ElevenLabs key, tell them in one line it works in the local skills on their own computer (guide: https://videos.genhaha.com/skills#keys) and carry on with the default. Never ask for a key in the chat; if one is pasted, tell them to delete it.
- Pictures that must be generated: `generate_image` (service `flux-schnell`, `cf-nano-banana` or `cf-gpt-image`; English prompt, no text/logos/real people; plan them first, the limit is small).
- Before `render`, tell the user the plan in one line (style, voice, length, scenes, 1 credit) and ask "render now?"; call `render` with `confirmed: true` only after they say yes.

<!-- key8-quality:start -->
## Quality bar (key8)

Before you write the script, read [../key8-director/SKILL.md](../key8-director/SKILL.md) and follow it. It covers:
- **Research:** sourced facts with their URLs, plus photos with the author and licence.
- **Script:** a hook in line 1, a turn at about 60 %, a natural ending, and `say` for numbers, years and names.
- **Look and fix:** a loop on frames from the real render, covering overlaps, clipped text, the safe area, wrong timing and numbers that disagree with the voice.
- **Delivery:** `out/video.mp4`, `video.jpg`, `video-script.txt` and `result.json` with its sources and checks.

When nobody can answer (a worker job), take this skill's defaults instead of asking.
<!-- key8-quality:end -->
