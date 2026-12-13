// Script by shot. One chunk = one subtitle = one voice line (a shot = one gag beat / camera idea, 3–9 s, 1–3 chunks). Keep each line ≤ ~40 Thai characters: the subtitle under the feet has room for 2 rows.
//   t     subtitle text = what is spoken (numbers as Thai words); [brackets] = accent words (yellow)
//   key   unique id, used in index.html: at("a1") line start, end("a1"), atW("a1", "word") the moment a word is spoken (gags land on words)
//   who   (optional) only when a character speaks: the speaker id = the character variable (who: "man" → man.say(key)) + video.json → speakers.
//         The demo is one narrator: no who, nobody's mouth moves; a character that talks on screen uses X.say(key).
//   say   (optional) what the voice reads if it differs from t     sfx  (optional) "pop@w:<word>" | "whoosh@-0.15" | ["a", "b@w:…"]
//   pause (optional) extra silence before the line, seconds
// `voice` rewrites every start/end from the real voice; the numbers below are only placeholders.
(function () {
  const SHOTS = [
    { id: "hook", start: 0, end: 5.0, chunks: [
      { t: "ประโยคเปิดเรื่องสั้นๆ ตรงนี้", key: "h1" },
      { t: "แล้วมีอะไรบางอย่าง[เกิดขึ้น]", key: "h2", sfx: "pop@w:เกิดขึ้น" },
    ]},
    { id: "end", start: 5.0, end: 10.0, chunks: [
      { t: "มุกตบท้ายที่ไม่ซ้ำใคร", key: "e1" },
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
// genhaha:381a7fa71147
