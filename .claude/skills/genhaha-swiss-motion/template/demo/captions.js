// Script by shot. One chunk = one spoken line (SPOKEN Thai, numbers as Thai words). scene.js refers to a line by its key: "@key", "@key:word", "@key.end".
// [word] in t = accent-colour keyword in the subtitle. Shown phrases / digits / English go in scene.js lines.<key> (same shape as the MCP style):
//   cap: ["phrase", ["shown", "as spoken"]] · en: ["English per phrase"] · hi: ["accent word"]. sfx: "name@w:word" or "name@0.3" (swiss-motion sfx --list).
// Demo topic (real facts, USGS water science figures, rounded): water covers about 71 % of the surface; about 97 % of Earth's water is salt water, about 3 % fresh;
// of the fresh water about 69 % is ice, about 30 % groundwater, about 1 % surface water and other.
(function () {
  const SHOTS = [
    { id: "e1", start: 0, end: 4.0, chunks: [{ t: "โลกมีน้ำเยอะมาก แต่น้ำที่ดื่มได้นั้น[มีนิดเดียว]เอง", key: "e1" }] },
    { id: "e2", start: 4.0, end: 8.0, chunks: [{ t: "พื้นผิวโลกราวเจ็ดสิบเอ็ดเปอร์เซ็นต์ เป็นน้ำทั้งนั้น", key: "e2" }] },
    { id: "e3", start: 8.0, end: 13.0, chunks: [{ t: "แต่เก้าสิบเจ็ดเปอร์เซ็นต์เป็นน้ำเค็ม เหลือน้ำจืดแค่[สามเปอร์เซ็นต์]", key: "e3" }] },
    { id: "e4", start: 13.0, end: 17.0, chunks: [{ t: "น้ำจืดส่วนใหญ่แข็งเป็นน้ำแข็ง กับซ่อนอยู่ใต้ดิน", key: "e4" }] },
    { id: "e5", start: 17.0, end: 21.2, chunks: [{ t: "น้ำหมุนเวียนตลอด แดดทำให้ระเหย เป็นเมฆ แล้วตกเป็นฝน", key: "e5" }] },
    { id: "e6", start: 21.2, end: 26.0, chunks: [{ t: "ใช้น้ำให้คุ้ม ปิดก๊อกตอนแปรงฟัน ซ่อมก๊อกรั่ว รดต้นไม้ตอนเช้า", key: "e6" }] },
    { id: "e7", start: 26.0, end: 30.0, chunks: [{ t: "น้ำจืดมีน้อย ใช้ทีละนิด ให้[พอ]กันทุกคน", key: "e7" }] },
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
