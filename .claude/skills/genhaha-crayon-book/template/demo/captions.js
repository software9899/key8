// Script by shot (page). One chunk = one spoken line (SPOKEN Thai, numbers as Thai words, <= ~11 characters/second). Key = the shot id in scene.js. [word] = stressed in the printed words.
// Printed words that differ from the spoken line (digits) go in scene.js lines.<key>.cap.
// Demo: "หมีน้อยนับดาว" — an original bedtime story (fiction), 8 pages, about 28 s.
(function () {
  const SHOTS = [
    { id: "s1", start: 0, end: 3.2, chunks: [{ t: "นิทานก่อนนอน เรื่อง[หมีน้อยนับดาว]", key: "s1" }] },
    { id: "s2", start: 3.2, end: 6.4, chunks: [{ t: "ตกเย็นแล้ว หมีน้อยยังอยาก[วิ่งเล่น]", key: "s2" }] },
    { id: "s3", start: 6.4, end: 10.0, chunks: [{ t: "แม่บอกว่า กลางวันไว้เล่น [กลางคืนไว้นอน]จ้ะ", key: "s3" }] },
    { id: "s4", start: 10.0, end: 13.6, chunks: [{ t: "หมีน้อยแปรงฟัน อาบน้ำ แล้วเลือก[นิทาน]", key: "s4" }] },
    { id: "s5", start: 13.6, end: 16.6, chunks: [{ t: "แต่หมีน้อยตายังแป๋ว [นอนไม่หลับ]เลย", key: "s5" }] },
    { id: "s6", start: 16.6, end: 20.8, chunks: [{ t: "เลยนับดาวนอกหน้าต่าง หนึ่ง สอง สาม สี่ ห้า", key: "s6" }] },
    { id: "s7", start: 20.8, end: 24.2, chunks: [{ t: "นับไปนับมา ตาก็ปรือ แล้วก็[หลับปุ๋ย]", key: "s7" }] },
    { id: "s8", start: 24.2, end: 27.6, chunks: [{ t: "ราตรีสวัสดิ์นะ หมีน้อย ฝันดีนะจ๊ะ", key: "s8" }] },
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
