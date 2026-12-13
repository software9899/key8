// Blank skeleton: 2 shots. Replace the lines with YOUR script (spoken Thai, numbers as Thai words), keep a unique key per line, and add one scene.js shot per shot id here.
// One chunk = one spoken line. cap = on-screen phrases in spoken order ("phrase" or ["shown", "as spoken"]) · en = English per phrase · hi = gold-highlighted words · sfx: "pop@w:word"
// Shots 3-5 s each (not below 2.5). Thai ~14.4 characters per second. Hook in the first line. Facts only, with a source note here in a comment.
(function () {
  const SHOTS = [
    { id: "h1", start: 0, end: 4, chunks: [
      { t: "ใส่ประโยคเปิดเรื่อง ที่ทำให้อยากรู้ต่อ", key: "h1", emo: "curious", en: ["Your opening line,", "make them curious."] },
    ]},
    { id: "e1", start: 4, end: 8, chunks: [
      { t: "ใส่ประโยคปิดท้าย ที่ต่างจากคลิปอื่น", key: "e1", emo: "calm", en: ["Your closing line,", "different every clip."] },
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
        out.push({ shot: shot.id, key: c.key, text: c.t, cap: c.cap, en: c.en, hi: c.hi, alert: c.alert, sub: c.sub, emo: c.emo, say: c.say, sfx: c.sfx, pause: c.pause, start: +t.toFixed(2), end: +(t + d).toFixed(2) });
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
// genhaha:46f49f85f614
