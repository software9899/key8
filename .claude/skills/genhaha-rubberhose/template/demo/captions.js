// Demo "ยุงตัวเดียว" — one narrator (an old-time announcer), a comic story, ~30 s. Script by shot.
//   t     subtitle text = what is spoken (numbers as Thai words); [brackets] = accent words (yellow)
//   key   unique id, used in index.html: at("n1") line start, end("n1"), atW("n1", "word") when a word is spoken, man.say("p2") lip-sync
//   say   (optional) what the voice reads if it differs from t     pause (optional) extra silence before the line, seconds
//   sfx   (optional) cartoon sounds: "bonk@w:<word>" | "swish@0.5" (s after line start) | ["a", "b@w:…"]   (`rubberhose sfx --list`)
// One chunk = one subtitle = one voice line (≤ ~40 Thai characters: two rows under the scene). A shot = one idea, ≥ 3 s on screen.
// `voice` rewrites every start/end from the real voice; the numbers below are only placeholders.
(function () {
  const SHOTS = [
    { id: "night", start: 0, end: 4.7, chunks: [
      { t: "ตีสาม ห้องนอนเงียบสนิท", key: "n1" },
      { t: "ชายผู้น่าสงสาร กำลังหลับฝันดี", key: "n2" },
    ]},
    { id: "whine", start: 4.7, end: 8.4, chunks: [
      { t: "แต่แล้ว เสียงเล็กๆ ก็ดังข้างหู", key: "w1", sfx: ["buzz@w:เสียง", "bonk@w:ข้างหู"] },
      { t: "[ยุง] ตัวเดียว!", key: "w2", pause: 0.35, sfx: "boing@0.05" },
    ]},
    { id: "slipper", start: 8.4, end: 12.6, chunks: [
      { t: "เขาคว้ารองเท้าแตะ ฟาดสุดแรง", key: "s1", sfx: ["swish@w:ฟาด", "bonk@w:สุดแรง"] },
      { t: "ยุงหลบ แล้วยิ้มเยาะ", key: "s2", sfx: "slideup@w:ยิ้มเยาะ" },
    ]},
    { id: "racket", start: 12.6, end: 18.0, chunks: [
      { t: "งั้นใช้ไม้เทนนิส ฟาดไป[สิบรอบ]", key: "r1", sfx: ["swish@0.55", "swish@0.81", "swish@1.07", "swish@1.33", "swish@1.59", "swish@1.85"] },
      { t: "ยุงลอดช่องไม้ เหมือนเดินเล่น", key: "r2", sfx: "buzz@0.1" },
    ]},
    { id: "mallet", start: 18.0, end: 23.2, chunks: [
      { t: "เขาโมโหสุดขีด หยิบค้อนยักษ์", key: "m1", sfx: "pop@w:หยิบ" },
      { t: "โครม! เตียงพังยับ ยุงไม่เป็นอะไร", key: "m2", sfx: "crash@w:โครม" },
    ]},
    { id: "land", start: 23.2, end: 28.4, chunks: [
      { t: "แล้วยุงก็มาเกาะ ที่ปลาย[จมูก]เขา", key: "l1", sfx: "buzz@0.2" },
      { t: "เขาตาเหล่ แล้วถอนหายใจ", key: "l2", sfx: "slide@w:ถอนหายใจ" },
    ]},
    { id: "pillow", start: 28.4, end: 33.6, chunks: [
      { t: "แล้วเขาก็วางหมอนใบจิ๋วให้มัน", key: "p1", sfx: "pop@w:หมอน" },
      { t: "ราตรีสวัสดิ์ [ยุงตัวเดียว]", key: "p2" },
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
        out.push({ shot: shot.id, key: c.key, text: c.t, say: c.say, who: c.who, voice: c.voice, sfx: c.sfx, pause: c.pause, start: +t.toFixed(2), end: +(t + d).toFixed(2) });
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
// genhaha:71f0edee535c
