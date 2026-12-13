// examples/cell-division: the first 7 shots (0–30.8 s, mitosis) of the stop-motion POC script. One chunk = one spoken line (SPOKEN Thai). scene.js reads the keys ("@key:word").
// Sources: OpenStax Biology 2e ch.10 · Sender & Milo 2021, Nat Med 27:45 (≈3.3×10^11 cells/day ≈ millions per second).
// en: English line under the Thai · hi: words drawn gold · sfx: library/sfx cues.
(function () {
  const SHOTS = [
    { id: "s1", start: 0.00, end: 3.81, chunks: [
      { t: "ร่างกายคุณสร้างเซลล์ใหม่ หลายล้านเซลล์ ทุกวินาที", key: "k1", emo: "calm", en: "Your body makes millions of new cells every second.", hi: ["หลายล้านเซลล์"], sfx: "pop@w:หลายล้าน" },
    ]},
    { id: "s2", start: 3.81, end: 8.80, chunks: [
      { t: "ทุกเซลล์เกิดจากเซลล์เดียว แบ่งเป็นสอง ด้วยวิธีที่เรียกว่า ไมโทซิส", key: "k2", emo: "calm", en: "Each one comes from a single cell splitting in two: mitosis.", hi: ["ไมโทซิส"] },
    ]},
    { id: "s3", start: 8.80, end: 12.39, chunks: [
      { t: "ก่อนแบ่ง เซลล์ต้องก๊อปปี้ดีเอ็นเอทุกเส้นก่อน", key: "k3", emo: "calm", en: "First, the cell copies every strand of its DNA.", hi: ["ก๊อปปี้"] },
    ]},
    { id: "s4", start: 12.39, end: 18.56, chunks: [
      { t: "ช่วงโพรเฟส โครโมโซมขดตัวเป็นรูปตัวเอ็กซ์ คือสองท่อนที่เหมือนกันเป๊ะ ติดกันตรงกลาง", key: "k4", emo: "calm", en: "Prophase: chromosomes coil into X shapes, two identical copies joined in the middle.", hi: ["ตัวเอ็กซ์"], sfx: "squish@w:ขด" },
    ]},
    { id: "s5", start: 18.56, end: 22.74, chunks: [
      { t: "เมทาเฟส เส้นใยสปินเดิลดึงโครโมโซม มาเรียงแถวกลางเซลล์", key: "k5", emo: "calm", en: "Metaphase: spindle fibres line them up across the middle.", hi: ["เรียงแถว"] },
    ]},
    { id: "s6", start: 22.74, end: 26.40, chunks: [
      { t: "แอนาเฟส ตัวเอ็กซ์ถูกดึงแยก คนละครึ่งไปคนละฝั่ง", key: "k6", emo: "calm", en: "Anaphase: each X is pulled apart, one copy to each side.", hi: ["ดึงแยก"], sfx: "pop@w:แยก" },
    ]},
    { id: "s7", start: 26.40, end: 30.80, chunks: [
      { t: "เทโลเฟส นิวเคลียสใหม่ก่อตัว แล้วเซลล์คอดกิ่ว จนขาดเป็นสอง", key: "k7", emo: "calm", en: "Telophase: new nuclei form and the cell pinches in two.", hi: ["ขาดเป็นสอง"], sfx: "squish@w:คอด" },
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
