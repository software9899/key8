// Script by shot. One chunk = one spoken line (SPOKEN Thai, numbers as Thai words, ~14 characters per second). scene.js refers to a line by its key: "@key", "@key:word", "@key.end".
// [word] in t = highlighted keyword in the subtitle. Shown phrases / digits / English go in scene.js lines.<key> (cap / en / hi). sfx: "name@w:word" or "name@0.3" (sticker-explainer sfx --list).
// Start/end below are estimates; `sticker-explainer voice` replaces them with the real voice timing. One shot = one step, 3-5 s each (never under 2.5 s).
// Demo topic (general public hand-washing procedure, as public-health pages describe it): wet hands with clean running water, lather with soap on palms, backs, between fingers
// and under nails, scrub at least 20 seconds, remember thumbs and wrists, rinse, dry with a clean towel or paper or air-dry. General information, not medical advice.
(function () {
  const SHOTS = [
    { id: "c1", start: 0, end: 3.4, chunks: [{ t: "[ล้างมือ]ให้ถูกวิธี ทำได้ในหกขั้นตอน มาดูกันเลย", key: "c1" }] },
    { id: "s1", start: 3.4, end: 7, chunks: [{ t: "ขั้นแรก เปิดน้ำสะอาด ทำให้[มือเปียก]ทั้งสองข้าง", key: "s1" }] },
    { id: "s2", start: 7, end: 11.4, chunks: [{ t: "ถูสบู่ให้เกิดฟอง ให้ทั่วฝ่ามือ หลังมือ ซอกนิ้ว และใต้เล็บ", key: "s2" }] },
    { id: "s3", start: 11.4, end: 15.4, chunks: [{ t: "ถูให้ทั่วอย่างน้อย[ยี่สิบวินาที] ลองนับในใจช้าๆ ไปด้วยกัน", key: "s3" }] },
    { id: "s4", start: 15.4, end: 19.6, chunks: [{ t: "อย่าลืมถูรอบนิ้ว[หัวแม่มือ]และข้อมือ เพราะมักถูกมองข้าม", key: "s4" }] },
    { id: "s5", start: 19.6, end: 23, chunks: [{ t: "จากนั้น[ล้างฟอง]ออกให้หมด ด้วยน้ำสะอาดที่ไหลผ่าน", key: "s5" }] },
    { id: "s6", start: 23, end: 27.2, chunks: [{ t: "สุดท้าย เช็ดมือให้แห้งด้วยผ้าหรือกระดาษสะอาด หรือปล่อยให้แห้งเอง", key: "s6" }] },
    { id: "r1", start: 27.2, end: 30.6, chunks: [{ t: "เท่านี้มือก็สะอาดแล้ว จำง่ายๆ ว่า เปียก ถู ล้าง เช็ด", key: "r1" }] },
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
