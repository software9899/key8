// Script by shot. One chunk = one spoken line (SPOKEN Thai, numbers as Thai words); a unique key per line. 3-5 s per shot, 35-60 Thai characters.
// scene.js refers to a line by its key: "@key", "@key:word" (the moment that word is spoken), "@key.end". [word] = accent-colour keyword in the subtitle.
(function () {
  const SHOTS = [
    { id: "a1", start: 0, end: 4.0, chunks: [{ t: "ประโยคเปิด ที่ดึงความสนใจในสองสามวินาทีแรก", key: "a1" }] },
    { id: "a2", start: 4.0, end: 8.0, chunks: [{ t: "ตัวเลขหรือข้อเท็จจริงหนึ่งอย่าง ที่ตรวจสอบได้จริง", key: "a2" }] },
  ];

  function timeCaptions(shots) {
    const out = [];
    for (const shot of shots) {
      const weights = shot.chunks.map((c) => c.t.replace(/[\[\]\s]/g, "").length + 6);
      const total = weights.reduce((a, b) => a + b, 0);
      let t = shot.start;
      shot.chunks.forEach((c, i) => {
        const d = ((shot.end - shot.start) * weights[i]) / total;
        out.push({ shot: shot.id, key: c.key, text: c.t, cap: c.cap, en: c.en, hi: c.hi, emo: c.emo, say: c.say, sfx: c.sfx, pause: c.pause, start: +t.toFixed(2), end: +(t + d).toFixed(2) });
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
// genhaha:f20b33ea5eae
