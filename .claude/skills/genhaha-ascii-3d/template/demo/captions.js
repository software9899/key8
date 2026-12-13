// Script by shot. One chunk = one spoken line (SPOKEN Thai, numbers as Thai words). scene.js refers to a line by its key: "@key", "@key:word", "@key.end".
// Subtitle extras (cap / en / hi / alert) may sit here OR in scene.js SCENE.lines.<key> — scene.js wins.
// sfx: "name@w:word" or "name@0.3" (`node "$SK" sfx --list`). Silent film: leave SHOTS = [], give every scene.js shot a `dur`, video.json mode "silent", then `ascii-3d sync --silent`.
// Demo: Voyager 1 is about to be one light-day from Earth (NASA JPL: ~Nov 2026). Facts: launched 1977 · ~17 km/s · ~69.63 KB of computer memory · 160 bit/s downlink · interstellar space since 2012.
(function () {
  const SHOTS = [
    { id: "v1", start: 0, end: 4.0, chunks: [{ t: "ยานโวเอเจอร์หนึ่ง กำลังจะอยู่ไกลจากโลก ครบหนึ่งวันแสง", key: "v1", sfx: "riser@0" }] },
    { id: "v2", start: 4.0, end: 8.4, chunks: [{ t: "แปลว่าสัญญาณวิทยุจากโลก ต้องใช้เวลาราวยี่สิบสี่ชั่วโมง กว่าจะไปถึง", key: "v2" }] },
    { id: "v3", start: 8.4, end: 13.4, chunks: [{ t: "มันออกเดินทางตั้งแต่ปีหนึ่งเก้าเจ็ดเจ็ด ด้วยความเร็วราวสิบเจ็ดกิโลเมตรต่อวินาที", key: "v3" }] },
    { id: "v4", start: 13.4, end: 17.6, chunks: [{ t: "แต่คอมพิวเตอร์บนยาน มีหน่วยความจำแค่ราวหกสิบเก้ากิโลไบต์", key: "v4", sfx: "bit_zap@w:หกสิบเก้า" }] },
    { id: "v5", start: 17.6, end: 21.2, chunks: [{ t: "น้อยกว่ารูปถ่ายรูปเดียวในมือถือคุณ หลายสิบเท่า", key: "v5" }] },
    { id: "v6", start: 21.2, end: 25.4, chunks: [{ t: "แต่วันนี้ มันยังส่งข้อมูลกลับมาหาเรา จากอวกาศระหว่างดวงดาว", key: "v6" }] },
    { id: "v7", start: 25.4, end: 29.0, chunks: [{ t: "สิ่งที่มนุษย์สร้าง ที่อยู่ไกลจากเราที่สุด", key: "v7" }] },
  ];

  function timeCaptions(shots) {
    const out = [];
    for (const shot of shots) {
      const weights = shot.chunks.map((c) => c.t.replace(/[\[\]\s]/g, "").length + 6);
      const total = weights.reduce((a, b) => a + b, 0);
      let t = shot.start;
      shot.chunks.forEach((c, i) => {
        const d = ((shot.end - shot.start) * weights[i]) / total;
        out.push({ shot: shot.id, key: c.key, text: c.t, cap: c.cap, en: c.en, hi: c.hi, alert: c.alert, emo: c.emo, say: c.say, sfx: c.sfx, pause: c.pause, start: +t.toFixed(2), end: +(t + d).toFixed(2) });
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
// genhaha:7522acb5ce63
