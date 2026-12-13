# Promo craft — brief, script, look

Read this before writing the script. A promo is judged by one thing: does the viewer know what to do next. Everything else serves that.

## 1. The brief (ask only what is missing, in ONE short message)

Look at what the user already gave (prompt, attached files, a website, earlier messages) and do not ask for it again. Missing pieces, in this order of importance:

| Question | Why | Default if the user says "ตามสะดวก" |
| --- | --- | --- |
| What is promoted, for whom? | the hook is the audience's benefit, not the brand name | infer from the prompt |
| The ONE action (order, visit, sign up, come on a date) | the whole last scene | the most obvious one (LINE add, visit, website) |
| Logo file + 1–3 product photos or screenshots | real files are used as they are; never redrawn | no logo → brand name set in type, say so; no photo → type-only scenes, say so |
| Brand colour (hex) and font feel | one accent colour | the colour of the logo (`bp import` prints a hint), else terracotta `#d9532b` |
| Must-say facts: price, date, place, URL / LINE / phone | only what the user gave; public business contact only | omit what is not given, never invent a price, date or claim |
| Length | | 25–30 s (20–35 s ad, 40–60 s explainer promo) |

If an image arrives only as a style reference, look at it and match the look in code; it does not need importing. Images that must appear in the video (logo, product, screenshot) go in with `bp import`.

Never put passwords, card or ID numbers, or a private person's phone/address into a clip.

## 2. Script shape: hook → show → proof → CTA

Spoken Thai at 14.4 chars/s: 25–30 s is about 300–420 characters in 8–11 lines. Facts only from the user's material.

| Beat | Lines | What it does | Example (café) |
| --- | --- | --- | --- |
| Hook | 1–2 | the benefit or the problem, 3 s, **not** the brand name | "กาแฟดีๆ ไม่ต้องรอคิว" |
| Show | 2–4 | the product doing its job; one feature per line, one idea per scene | order on LINE, brewed on the way, fresh beans |
| Proof / offer | 1–3 | one number, a review line, the price or the promotion | "เฉลี่ยแค่สามนาที", "แก้วแรก ลด 20%" |
| CTA | 1–2 | exactly what to do and where; also on screen; **held ≥ 2.5 s** | "เพิ่มเพื่อนไลน์ @handle แล้วสั่งได้เลย" |

Rules of thumb:
- One promise per clip. Two benefits compete; pick the stronger.
- Numbers beat adjectives. "สามนาที" is better than "เร็วมาก". Use a number only if the user gave it or it is obviously true.
- Say handles, prices and English brand names in words the TTS reads right: put the spoken form in `say` ("แอท เลน คอฟฟี่", "ยี่สิบเปอร์เซ็นต์"), keep the clean form in `t`.
- The last line may invite an action; it is different and natural every clip (no stock "คอมเมนต์มาเลย").
- No superlatives you cannot prove ("ที่หนึ่ง", "ดีที่สุด"), no health or income claims, no competitor names. A promo for a real shop must only claim what the shop said.
- A fictional brand (demo, mock-up) is allowed only when labelled as an example; never imitate a real brand.

## 3. Look (modern minimal editorial)

- Page: warm off-white or the user's brand background, near-black text, **the brand colour as the single accent**. One or two fonts (Kanit for Thai headlines, IBM Plex Sans Thai for body, Fraunces for numerals and Latin names; Noto Serif Thai for a literary tone).
- Big type, generous space, left-aligned on a 80 px margin, one idea per scene, text rises out of a mask or fades; the product photo or numeral is the hero of the scene.
- Logo (the user's real file) small on the first scene and large on the last; never recoloured, stretched, outlined or put in a badge. Photos may get rounded corners and a slow 5 % push.
- Motion: slides, rises, scale-ins and counters on the beat of the voice. **No shake, no confetti, no emoji, no glassy cards** (flat card with a hairline border at most), no stock "swoosh" overlays.
- A new composition every 2–4 s; cuts land on spoken words (`atW("p1", "สามนาที")`).
- Sound: soft SFX only (`pop`, `ding`, `chime`, `whoosh`), sparse; music optional (`bp music --mood calm|upbeat`, low under the voice) or none.
- Safe area: text only y 250–1520, nothing right of x 960 below y 900, subtitles live at y 1290–1450 (keep that band calm).
- 16:9 only if the user asks (YouTube, website): keep the same files and write a second page; this skill's template is 9:16.

## 4. Photos and logos

- `bp import <file> --name logo` copies the file into `assets/user/` (PNG, JPEG, WebP, SVG; ≤ 10 MB; larger than 2400 px is shrunk into the project copy, the original is untouched). It prints the `<img>` line and warns about a small logo, a JPEG logo (white box on a coloured page) or a stretched ratio.
- Use `<img class="asset" src="assets/user/logo.png" style="left:80px;top:290px;width:110px">`: set the width only (the height follows). Animate with `reveal`, `tl.fromTo`; never recolour or distort.
- No photos from the user: do not download stock or draw a fake "product photo". Use type and numerals, or a simple line-art shape clearly made for the scene, and tell the user they can send a photo.
- Photos of people: only if the user supplied them and they appear in their own business; no real private persons from the internet.
- Screenshots of apps: show them in a plain rounded frame; blur any private data.

## 5. Quality bar before you say "done"

1. `bp check`: errors 0, promo rules clean (logo on first and last scene, assets exist, CTA ≥ 2.5 s, no emoji or shake).
2. `bp frames` sheet: the hook frame is already composed (not empty), no text over the subtitle band, the logo is crisp and undistorted.
3. After render: `bp frames --video …-final.mp4 --every 3`; look at the CTA frame, it must show the action and the logo.
4. Tell the user which words to listen for (brand name, handle, price) and that every fact came from them.
<!-- genhaha:5d28f9f8c6b9 -->
