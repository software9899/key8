// Script + subtitles by shot. One chunk = one subtitle = one voice line = one cut point. See template/demo/captions.js for every field.
// `stickman voice` rewrites start/end from the real voice. [brackets] = accent words.
(function () {
  const SHOTS = [
    { id: "one", start: 0.3, end: 4, chunks: [
      { t: "ประโยคแรกที่[ดึงคนดู]", key: "a1" },
    ]},
    { id: "two", start: 4.35, end: 8, chunks: [
      { t: "ประโยคที่สอง ใส่[คำเน้น]ได้", key: "b1" },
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
