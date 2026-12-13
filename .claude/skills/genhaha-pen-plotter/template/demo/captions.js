// Script by shot. One chunk = one spoken line (SPOKEN Thai, numbers as Thai words). scene.js refers to a line by its key: "@key", "@key:word", "@key.end".
// [word] in t = gold keyword in the subtitle. Shown phrases / digits / English go in scene.js lines.<key> (same shape as the MCP style):
//   cap: ["phrase", ["shown", "as spoken"]] · en: ["English per phrase"] · hi: ["gold word"]. sfx: "name@w:word" or "name@0.3" (pen-plotter sfx --list).
// Demo topic (real fact): the Eiffel Tower's iron expands in summer heat; the top rises by up to about 15 cm (the Eiffel Tower's own site), the metal structure weighs about 7,300 t.
(function () {
  const SHOTS = [
    { id: "e1", start: 0, end: 4.4, chunks: [{ t: "รู้ไหม [หอไอเฟล] สูงขึ้นได้จริงๆ ทุกครั้งที่ปารีสเข้าหน้าร้อน", key: "e1" }] },
    { id: "e2", start: 4.4, end: 8.6, chunks: [{ t: "เพราะทั้งหอเป็นโครงเหล็ก หนักราวเจ็ดพันสามร้อยตัน", key: "e2" }] },
    { id: "e3", start: 8.6, end: 13.0, chunks: [{ t: "พอโดนแดดร้อน อะตอมในเหล็กสั่นแรงขึ้น แล้ว[ขยับห่างกัน]", key: "e3" }] },
    { id: "e4", start: 13.0, end: 17.4, chunks: [{ t: "เหล็กทั้งโครงจึงยืดออก ยอดหอสูงขึ้นได้ราวสิบห้าเซนติเมตร", key: "e4" }] },
    { id: "e5", start: 17.4, end: 21.6, chunks: [{ t: "พอเข้าหน้าหนาว เหล็กหดตัว หอก็เตี้ยลงกลับมาเท่าเดิม", key: "e5" }] },
    { id: "e6", start: 21.6, end: 26.0, chunks: [{ t: "สะพานเหล็กจึงต้อง[เว้นช่อง]ไว้ ให้เหล็กได้ยืดหดทุกวัน", key: "e6" }] },
    { id: "e7", start: 26.0, end: 30.4, chunks: [{ t: "ถ้าไปปารีสหน้าร้อน หอจะสูงกว่าหน้าหนาว[นิดหน่อย]จริงๆ นะ", key: "e7" }] },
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
// genhaha:8a088b49e74b
