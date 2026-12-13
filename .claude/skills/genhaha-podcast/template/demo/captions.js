// Dialogue script + subtitles. One chunk = one subtitle line = one voice line, spoken by `speaker`.
//   speaker  id from video.json → speakers (ton, fon …); the same id always has the same voice and the same circle
//   t        subtitle text, ≤ ~55 Thai characters (2 lines at most); [brackets] = accent words (keep the speaker's colour)
//   key      unique id, used by B("a1") / B("a1","word") in index.html
//   say      (optional) what the voice reads if it differs from t (numbers, abbreviations) — keep it close to t
//   voice    (optional) edge-tts voice for this one line only ("en" = video.json → voice.english, or a full voice name)
//   sfx      (optional) soft sound: "pop@w:<word>" | "tick@0.4" | ["a", "b@w:…"]  (podcast sfx --list)
//   pause    (optional) extra silence before the line, seconds (negative = a quick interruption, max about -0.2)
// Two chunks in a row from the same speaker are ONE turn (their circle stays lit). Shots only matter for longer clips:
// a new shot id = a longer breath (video.json → gap_shot).
// `podcast voice` rewrites every start/end from the real voices; the numbers below are placeholders.
(function () {
  const SHOTS = [
    { id: "talk", start: 0, end: 1, chunks: [
      { speaker: "ton", t: "[AI จะแย่งงานเราไหม?] ผมอยากรู้คำตอบตรงๆ เลยครับ", key: "a1" },
      { speaker: "fon", t: "คำตอบสั้นๆ ค่ะ บางงานเปลี่ยนไป แต่ไม่ได้หายไปหมด", key: "a2" },
      { speaker: "ton", t: "งานแบบไหนที่เปลี่ยนก่อนครับ?", key: "a3" },
      { speaker: "fon", t: "งานซ้ำๆ ที่ทำตามขั้นตอนเดิมทุกวันค่ะ", key: "a4" },
      { speaker: "fon", t: "เช่น สรุปประชุม หรือจัดเอกสาร", key: "a5" },
      { speaker: "ton", t: "ฟังแล้วใจหายนะ แล้วเราควรเริ่มยังไงดี?", key: "a6" },
      { speaker: "fon", t: "ลองให้ AI ช่วยงานเล็กๆ ก่อนค่ะ", key: "a7" },
      { speaker: "fon", t: "แล้วเรายังเป็นคนตัดสินใจเองเหมือนเดิม", key: "a8" },
      { speaker: "ton", t: "เหมือนมีผู้ช่วยอีกคน ไม่ใช่คู่แข่งเลยนะครับ", key: "a9" },
      { speaker: "ton", t: "คุณลองคิดดูนะ งานไหนของคุณที่ให้ AI ช่วยได้ก่อน?", key: "a10", pause: 0.2 },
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
        out.push({ shot: shot.id, key: c.key, speaker: c.speaker, text: c.t, say: c.say, voice: c.voice, sfx: c.sfx, pause: c.pause, start: +t.toFixed(2), end: +(t + d).toFixed(2) });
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
// genhaha:2358b87b825f
