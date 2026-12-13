// Script + subtitles by shot. One chunk = one subtitle = one voice line = one cut point (a shot = one picture, 3–5 s, 1–2 chunks).
//   t     subtitle text, ≤ ~55 Thai characters; [brackets] = accent words (yellow in the subtitle). Write numbers the way they are spoken.
//   key   unique id, used by at("a1") / atW("a1","word") in index.html (line start / the moment a word is spoken)
//   say   (optional) what the voice reads if it differs from t     voice  (optional) edge voice for this one line ("en" = English)
//   sfx   (optional) soft sound: "pop@w:<word>" | "tick@0.4" | ["a", "b@w:…"]   (stickman sfx --list)
//   pause (optional) extra silence before the line, seconds
// `stickman voice` rewrites every start/end from the real voice; the numbers below are only placeholders.
(function () {
  const SHOTS = [
    { id: "hook", start: 0.3, end: 5.3, chunks: [
      { t: "กินข้าวจน[อิ่มแน่น]", key: "a1", sfx: "pop@w:อิ่ม|*0.5" },
      { t: "แต่เห็นขนมแล้ว ยัง[กินได้อีก]", key: "a2", sfx: "ding@w:กินได้อีก|*0.5" },
    ]},
    { id: "why", start: 5.65, end: 8.4, chunks: [
      { t: "ไม่ใช่เพราะคุณ[ตะกละ]นะ แค่เป็นเรื่องของ[สมอง]ล้วนๆ", key: "b1" },
    ]},
    { id: "bored", start: 8.75, end: 14.5, chunks: [
      { t: "สมองเบื่อ[รสเดิม]ได้ กินรสเดิมซ้ำๆ ความอยากก็ลดลง", key: "c1", sfx: "tick@w:ลดลง|*0.5" },
    ]},
    { id: "fresh", start: 14.85, end: 18.5, chunks: [
      { t: "แต่พอเจอ[รสใหม่] ความอยากก็กลับมาอีกครั้ง ทั้งที่ยังอิ่มอยู่", key: "d1", sfx: "pop@w:รสใหม่" },
    ]},
    { id: "sweet", start: 18.85, end: 23.0, chunks: [
      { t: "ขนมหวานมักเป็นรสใหม่พอดี เลยดู[น่ากิน]ขึ้นมาทันที", key: "e1" },
    ]},
    { id: "buffet", start: 23.35, end: 28.0, chunks: [
      { t: "ไปบุฟเฟต์ก็เหมือนกัน พอเดินไป[โซนใหม่] ก็รู้สึกกินต่อได้อีก", key: "f1" },
    ]},
    { id: "tip", start: 28.35, end: 33.0, chunks: [
      { t: "ครั้งหน้าลอง[หยุดสักนาที] แล้วถามตัวเองว่าหิวจริงไหม", key: "g1" },
    ]},
    { id: "end", start: 33.35, end: 38.0, chunks: [
      { t: "แล้วคุณล่ะ ขนมหลังข้าวที่ห้ามใจไม่ไหวคือจานไหน?", key: "h1" },
    ]},
  ];

  function timeCaptions(shots) {
    const out = [];
    for (const shot of shots) {
      const weights = shot.chunks.map((c) => c.t.replace(/[\[\]\s]/g, "").length + 6);
      const total = weights.reduce((a, b) => a + b, 0);
      let t = shot.start;
      shot.chunks.forEach((c, i) => {
        const d = ((shot.end - shot.start) * weights[i]) / total;
        out.push({ shot: shot.id, key: c.key, text: c.t, say: c.say, voice: c.voice, sfx: c.sfx, pause: c.pause, start: +t.toFixed(2), end: +(t + d).toFixed(2) });
        t += d;
      });
    }
    return out;
  }

  const CAPTIONS = timeCaptions(SHOTS);
  const tts = typeof window !== "undefined" && window.TTS_TIMING;
  if (tts && tts.chunks.length === CAPTIONS.length) CAPTIONS.forEach((c, i) => Object.assign(c, tts.chunks[i]));
  if (typeof module !== "undefined") module.exports = { SHOTS, CAPTIONS };
  else window.CAPTIONS = CAPTIONS;
})();
// genhaha:918e567437d5
