// Script by shot. One chunk = one spoken line (SPOKEN Thai, numbers as Thai words). scene.js refers to a line by its key: "@key", "@key:word", "@key.end".
// [word] in t = gold keyword in the subtitle. Digits / English shown on screen go in scene.js lines.<key> (same shape as the MCP style):
//   cap: ["phrase", ["shown", "as spoken"]] · en: ["English per phrase"] · hi: ["gold word"]. sfx: "name@w:word" or "name@0.3" (variety-captions sfx --list).
// Demo topic (real facts): an octopus has three hearts; its blue blood carries oxygen with copper (hemocyanin); it has a central brain but about two thirds of its neurons sit in the arms.
(function () {
  const SHOTS = [
    { id: "e1", start: 0, end: 4.4, chunks: [{ t: "รู้ไหมว่า[ปลาหมึกสาย]มีความลับสุดแปลกอยู่สามข้อ ฟังแล้วต้องร้องว้าว", key: "e1", sfx: "pop@w:ปลาหมึก" }] },
    { id: "e2", start: 4.4, end: 8.8, chunks: [{ t: "ข้อแรก มัน[มีหัวใจสามดวง] สองดวงสูบเลือดไปเหงือก อีกดวงสูบไปทั่วตัว", key: "e2", sfx: "pop@w:สามดวง" }] },
    { id: "e3", start: 8.8, end: 13.2, chunks: [{ t: "ข้อสอง เลือดมันเป็น[สีฟ้า] เพราะใช้ทองแดงจับออกซิเจน แทนที่จะเป็นเหล็ก", key: "e3", sfx: "boom@w:สีฟ้า" }] },
    { id: "e4", start: 13.2, end: 17.4, chunks: [{ t: "เลือดแบบนี้ทำงานได้ดีในน้ำที่เย็นจัดและมีออกซิเจนน้อย", key: "e4", sfx: "whoosh@0.05" }] },
    { id: "e5", start: 17.4, end: 21.8, chunks: [{ t: "ข้อสาม มีสมองหลักก้อนเดียว แต่เซลล์ประสาทราวสองในสามอยู่ที่แขน", key: "e5", sfx: "ding@w:สมองหลัก" }] },
    { id: "e6", start: 21.8, end: 26.2, chunks: [{ t: "แขนแต่ละข้างจึงตัดสินใจเองได้ คนเลยล้อกันว่ามี[เก้าสมอง]", key: "e6", sfx: "pop@w:เก้า" }] },
    { id: "e7", start: 26.2, end: 30.6, chunks: [{ t: "ตัวเดียวเอง หัวใจสาม เลือดสีฟ้า สมองเก้า ใครจะคิดล่ะ", key: "e7", sfx: "ding@w:สมองเก้า" }] },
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
// genhaha:22c63ae22be0
