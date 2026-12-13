// cinematic-wall captions: the SPOKEN script, one or more lines per shot (one line = one subtitle = one voice line). Numbers as words in `say`.
// [word] = accent colour in the subtitle. key = the handle scene.js times hang on: "o1" line start · "o1>" line end · "o1@word" when that word is said.
(function () {
  const SHOTS = [
    { id: "open", start: 0.3, end: 4.2, chunks: [{ t: "บรรทัดแรก บอก[สิ่งที่น่าแปลกใจ]ที่สุดของเรื่อง", key: "o1" }] },
    { id: "close", start: 4.2, end: 8.4, chunks: [{ t: "บรรทัดที่สอง ตัวเลขสำคัญคือ [หนึ่งร้อย]", key: "c1" }] },
  ];
  function timeCaptions(shots) {
    const out = [];
    for (const shot of shots) {
      const weights = shot.chunks.map((c) => c.t.replace(/[\[\]\s]/g, "").length + 6), total = weights.reduce((a, b) => a + b, 0);
      let t = shot.start;
      shot.chunks.forEach((c, i) => { const d = ((shot.end - shot.start) * weights[i]) / total; out.push({ shot: shot.id, key: c.key, text: c.t, sub: c.sub, emo: c.emo, say: c.say, sfx: c.sfx, pause: c.pause, start: +t.toFixed(2), end: +(t + d).toFixed(2) }); t += d; });
    }
    return out;
  }
  const CAPTIONS = timeCaptions(SHOTS);
  const tts = typeof window !== "undefined" && window.TTS_TIMING;
  if (tts && tts.chunks && tts.chunks.length === CAPTIONS.length) CAPTIONS.forEach((c, i) => Object.assign(c, tts.chunks[i]));
  if (typeof module !== "undefined" && module.exports) module.exports = { SHOTS, CAPTIONS };
  else window.CAPTIONS = CAPTIONS;
})();
// genhaha:88aa269c9c45
