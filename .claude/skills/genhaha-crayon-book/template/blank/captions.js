// Script by shot (page). One chunk = one spoken line (SPOKEN Thai, numbers as Thai words, <= ~11 characters/second). Key = the shot id in scene.js. [word] = stressed in the printed words.
// Printed words that differ from the spoken line (digits) go in scene.js lines.<key>.cap.
(function () {
  const SHOTS = [
    { id: "s1", start: 0, end: 3.4, chunks: [{ t: "นิทานก่อนนอน เรื่อง[กระต่ายน้อย]", key: "s1" }] },
    { id: "s2", start: 3.4, end: 6.8, chunks: [{ t: "กระต่ายน้อยกระโดด[เล่น]ในทุ่งหญ้า", key: "s2" }] },
  ];

  function timeCaptions(shots) {
    const out = [];
    for (const shot of shots) {
      const weights = shot.chunks.map((c) => c.t.replace(/[\[\]\s]/g, "").length + 6);
      const total = weights.reduce((a, b) => a + b, 0);
      let t = shot.start;
      shot.chunks.forEach((c, i) => {
        const d = ((shot.end - shot.start) * weights[i]) / total;
        out.push({ shot: shot.id, key: c.key, text: c.t, say: c.say, sfx: c.sfx, pause: c.pause, start: +t.toFixed(2), end: +(t + d).toFixed(2) });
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
// genhaha:9c69e6c2aece
