# Writing a two-voice podcast clip

A podcast clip is a conversation people can follow with the sound off and enjoy with it on. The picture is quiet (two circles, one lit), so
the script carries everything. Read this before writing `captions.js`.

## Length and pace

- Thai is read at ~14.4 characters/s (spaces and punctuation not counted). Rough budget, including ~1 s lead and ~2 s tail and a 0.3 s breath
  between turns: **30 s ≈ 350 characters, 45 s ≈ 560, 60 s ≈ 760, 90 s ≈ 1,150.** English: about 15 characters/s.
- `podcast voice` prints the real length. If it is off by more than ~10 %, cut or add a turn; do not slow the voice down.
- 2 speakers is the default. 3 is fine for a panel (circles shrink). More than 3 stops being readable on a phone.

## Turns

1. **Short turns.** One idea per turn, usually 1–2 subtitle chunks. A turn longer than ~110 Thai characters is a monologue: split it with a
   short question from the other speaker.
2. **Subtitle chunks ≤ ~55 Thai characters** (two rows at most). A turn of two chunks = two lines in `captions.js` with the same `speaker`;
   the circle stays lit across them.
3. **Question, then answer.** The host asks, the guest answers; now and then the guest asks back. The back-and-forth is the rhythm.
4. **Hook in turn 1.** The first line is the question the viewer came for, said plainly ("AI จะแย่งงานเราไหม?"), not a greeting. A name
   and a "สวัสดี" can come after the hook or not at all in a 30 s clip. Frame 0 already shows the topic and the first speaker lit.
5. **Reactions only where natural.** "จริงเหรอ", "เดี๋ยวก่อน", "ฟังแล้วใจหายนะ" are good when the previous line really surprises. One or two per
   clip. Never "อืม", "เอ่อ", "ใช่ๆ" as filler, never agree with every sentence ("ใช่ค่ะ" three turns in a row sounds scripted).
6. **No fact twice.** Each turn adds something new (a reason, an example, a next step). If the host restates what the guest just said,
   it must be to turn it into a sharper question or a one-line takeaway.
7. **Different voices, different words.** The host asks short, plain questions and summarises; the guest explains with an example. Keep
   particles consistent per speaker (ครับ for a man, ค่ะ / คะ for a woman) so the listener knows who is talking even without the circle.
8. **Natural close by the host.** Last turn: a brief takeaway or thanks, then one closing line that is different every clip — a question
   to the viewer, a small challenge, an honest "ยังไม่มีคำตอบตายตัว". Not the same "คอมเมนต์มาเลย" every time.

## Facts

- Real facts only. Do not invent statistics, studies, quotes, company names or "experts say". If a number matters, ask the user for the
  source or leave it out; opinions are fine when they sound like opinions ("ผมว่า", "ตามที่เห็น").
- Guests are characters (ฝน, ต้น), not real people. Never write a conversation that puts words in a real person's mouth; no real
  private individuals, no accusations. Real-event stories: say "อิงจากเรื่องจริง" and name the sources in `video.json → sources`.
- Medical, legal and money topics: keep to general, widely agreed points and say a professional should be asked about a real case.

## Same line, spoken well (edge-tts)

- Write numbers and English the way they should be read; if a name or acronym is read wrongly, add `say` with a phonetic spelling and keep
  the subtitle `t` as it should look.
- Avoid `ๆ` right at the end of a chunk and very long unbroken words; punctuation gives the voice a breath ("," and "?" help).
- A quick interruption: `pause: -0.15` on the answering line (never below -0.2: the lines would overlap and the second one is cut).
- A longer breath between topics: put the next topic in a new shot (`gap_shot`), and change the label with `P.topic(text, { t, until })`.

## Pictures that help (optional)

The circles are the picture. Add `P.note("…", { speaker, t, until })` for one short phrase at the key moment (a term, a three-word
takeaway): at most 2–3 notes per 30 s, 4–6 words each, in the speaker's colour hairline, never a sentence that repeats the subtitle.

## Example (30 s, 7 turns, host ต้น / guest ฝน — the demo)

```
ต้น  AI จะแย่งงานเราไหม? ผมอยากรู้คำตอบตรงๆ เลยครับ                      hook, the viewer's question
ฝน   คำตอบสั้นๆ ค่ะ บางงานเปลี่ยนไป แต่ไม่ได้หายไปหมด                      direct answer
ต้น  งานแบบไหนที่เปลี่ยนก่อนครับ?                                          short follow-up
ฝน   งานซ้ำๆ ที่ทำตามขั้นตอนเดิมทุกวันค่ะ / เช่น สรุปประชุม หรือจัดเอกสาร     answer + example (2 chunks, one turn)
ต้น  ฟังแล้วใจหายนะ แล้วเราควรเริ่มยังไงดี?                                reaction + next question
ฝน   ลองให้ AI ช่วยงานเล็กๆ ก่อนค่ะ / แล้วเรายังเป็นคนตัดสินใจเองเหมือนเดิม   advice (2 chunks)
ต้น  เหมือนมีผู้ช่วยอีกคน ไม่ใช่คู่แข่งเลยนะครับ / คุณลองคิดดูนะ งานไหนของคุณที่ให้ AI ช่วยได้ก่อน?   takeaway + closing question
```

No numbers, no named studies: the claims are general and widely agreed, and the closing question is specific to this clip.

## Checklist before `voice`

- Turn 1 is the hook; the last turn is the host and does not repeat an earlier closing.
- Every `speaker` exists in `video.json → speakers`; each speaker has their own voice (a man and a woman, or two clearly different voices).
- No chunk above ~55 Thai characters; no turn above ~110.
- One new idea per turn; reactions ≤ 2; no invented facts; labels (`อิงจากเรื่องจริง`, sources) added when the story is real.
<!-- genhaha:2358b87b825f -->
