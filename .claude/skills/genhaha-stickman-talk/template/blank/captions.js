// Script by shot. One chunk = one subtitle = one voice line (a shot = one set / camera idea, 3–9 s, 1–3 chunks).
//   t     subtitle text = what is spoken (numbers as Thai words); [brackets] = accent words (yellow)
//   key   unique id, used in index.html: kid.say("a1") (mouth + hands), at("a1") line start, end("a1"), atW("a1", "word") when a word is spoken
//   who   dialogue: the speaker id = the character variable in index.html (who: "kid" → kid.say(key)); every id is in video.json → speakers
//   say   (optional) what the voice reads if it differs from t     sfx  (optional) "pop@w:<word>" | "whoosh@-0.15" | ["a", "b@w:…"]
//   pause (optional) extra silence before the line, seconds
// `voice` rewrites every start/end from the real voice; the numbers below are only placeholders.
(function () {
  const SHOTS = [
    { id: "hook", start: 0, end: 5.0, chunks: [
      { t: "พิมพ์คำถามเปิดเรื่องตรงนี้", key: "h1", who: "kid" },
      { t: "แล้วอีกคนก็[ตอบ]ตรงนี้", key: "h2", who: "prof" },
    ]},
    { id: "body", start: 5.0, end: 11.0, chunks: [
      { t: "ประโยคที่สามของบทสนทนา", key: "b1", who: "kid" },
      { t: "และปิดท้ายแบบเป็นธรรมชาติ", key: "b2", who: "prof" },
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
        out.push({ shot: shot.id, key: c.key, text: c.t, say: c.say, who: c.who, voice: c.voice, sfx: c.sfx, pause: c.pause, start: +t.toFixed(2), end: +(t + d).toFixed(2) });
        t += d;
      });
    }
    return out;
  }

  const CAPTIONS = timeCaptions(SHOTS);
  const tts = typeof window !== "undefined" && window.TTS_TIMING;
  if (tts && tts.chunks && tts.chunks.length === CAPTIONS.length) CAPTIONS.forEach((c, i) => Object.assign(c, tts.chunks[i]));
  if (typeof module !== "undefined") module.exports = { SHOTS, CAPTIONS };
  else window.CAPTIONS = CAPTIONS;
})();
// genhaha:a4065275ab64
