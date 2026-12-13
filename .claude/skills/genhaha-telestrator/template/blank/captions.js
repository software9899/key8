// Script by shot. One chunk = one subtitle = one voice line (a shot = one camera idea, 3–9 s, 1–3 chunks). One analyst narrator: no `who`.
//   t     subtitle text = what is spoken (numbers as Thai words); [brackets] = accent words (yellow)
//   key   unique id, used in index.html: at("r1") line start, end("r1"), atW("r1", "word") the moment a word is spoken (marks land on it)
//   say   (optional) what the voice reads if it differs from t     pause (optional) extra silence before the line, seconds
//   sfx   (optional) "marker@w:<word>" | "stamp@0.18" | ["a", "b@w:…"]  (telestrator sfx --list)
// `voice` rewrites every start/end from the real voice; the numbers below are only placeholders.
(function () {
  const SHOTS = [
    { id: "hook", start: 0, end: 6.0, chunks: [
      { t: "พิมพ์ประโยคเปิดตรงนี้", key: "h1", sfx: "shutter@-0.25" },
      { t: "แล้วตามด้วย[คำถาม]ที่ต้องหาคำตอบ", key: "h2", sfx: "pop@w:คำถาม" },
    ]},
    { id: "replay", start: 6.0, end: 12.0, chunks: [
      { t: "ดูรีเพลย์ตรงนี้ คนที่หนึ่งทำอะไรก่อนใคร", key: "r1", sfx: "marker@w:คนที่หนึ่ง" },
      { t: "แต่เดี๋ยวก่อน [ยังไม่ใช่]", key: "r2", sfx: "stamp@w:ยังไม่ใช่" },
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
        out.push({ shot: shot.id, key: c.key, text: c.t, say: c.say, who: c.who, sfx: c.sfx, pause: c.pause, start: +t.toFixed(2), end: +(t + d).toFixed(2) });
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
// genhaha:825b7c875374
