// Script by shot. One chunk = one spoken line (SPOKEN Thai, numbers as Thai words, ~14 characters per second). scene.js refers to a line by its key: "@key", "@key:word", "@key.end".
// [word] in t = highlighted keyword in the subtitle. Shown phrases / digits / English go in scene.js lines.<key> (cap / en / hi).
// Start/end below are estimates; `sticker-explainer voice` replaces them with the real voice timing. One shot = one step, 3-5 s each (never under 2.5 s): 40-65 Thai characters.
(function () {
  const SHOTS = [
    { id: "c1", start: 0, end: 3.4, chunks: [{ t: "หัวข้อของคุณ ทำได้ในสามขั้นตอน มาดูกันเลย", key: "c1" }] },
    { id: "s1", start: 3.4, end: 7.2, chunks: [{ t: "ขั้นแรก บอกสิ่งที่ต้องทำ[หนึ่งอย่าง]ให้ชัดๆ", key: "s1" }] },
    { id: "s2", start: 7.2, end: 11, chunks: [{ t: "ขั้นที่สอง ทำต่ออีกหนึ่งอย่าง ให้ครบตามลำดับ", key: "s2" }] },
    { id: "s3", start: 11, end: 14.8, chunks: [{ t: "ขั้นที่สาม ตรวจดูให้แน่ใจว่าเสร็จเรียบร้อยแล้ว", key: "s3" }] },
    { id: "r1", start: 14.8, end: 18.2, chunks: [{ t: "เท่านี้ก็เสร็จแล้ว จำง่ายๆ แค่สามขั้นตอน", key: "r1" }] },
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
// genhaha:51a2907c7c1c
