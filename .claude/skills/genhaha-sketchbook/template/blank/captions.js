// Sketchbook blank — script by shot. One chunk = one spoken line = one karaoke line (the SPOKEN text; numbers as words). ~14.4 Thai characters per second after `sketchbook voice`.
// Spaces inside a line split it into phrases (kept whole in the subtitle). One shot = one drawn page, 3-5 s. [brackets] colour a word in the accent.
(function () {
  const SHOTS = [
    { id: "place", start: 0, end: 6, chunks: [
      { t: "นี่คือหมู่บ้านเล็กๆ ที่ไม่มีใครรู้จัก", key: "a1" },
    ]},
    { id: "thing", start: 6, end: 12, chunks: [
      { t: "แต่ที่นี่มี [ความลับ] อยู่อย่างหนึ่ง", key: "b1" },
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
        out.push({ shot: shot.id, key: c.key, text: c.t, sub: c.sub, say: c.say, sfx: c.sfx, pause: c.pause, start: +t.toFixed(2), end: +(t + d).toFixed(2) });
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
// genhaha:0569d641f1cf
