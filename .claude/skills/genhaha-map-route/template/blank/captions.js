// Script + subtitles. One chunk = one subtitle line = one voice line. [brackets] = accent words. `say` = what the voice reads if different.
// The line that says "ถึง <stop>" ends with the stop name, so the marker arrives as the name is spoken.
(function () {
  const SHOTS = [
    { id: "hook", start: 0, end: 1, chunks: [
      { t: "TODO ประโยคเปิด คำถามหรือตัวเลขที่ทำให้อยากดู", key: "a1" },
    ]},
    { id: "go", start: 0, end: 1, chunks: [
      { t: "TODO ออกจาก[ต้นทาง]แล้วก็ถึง[ปลายทาง]", key: "b1" },
    ]},
    { id: "end", start: 0, end: 1, chunks: [
      { t: "TODO ประโยคปิดที่เป็นธรรมชาติ", key: "c1" },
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
        out.push({ shot: shot.id, key: c.key, text: c.t, say: c.say, pause: c.pause, start: +t.toFixed(2), end: +(t + d).toFixed(2) });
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
// genhaha:915fb0ee0889
