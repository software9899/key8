// Script by shot. One chunk = one spoken line (SPOKEN Thai, numbers as Thai words, ~14.4 characters per second). scene.js refers to a line by its key: "@key", "@key:word", "@key.end".
// [word] in t = bright keyword in the subtitle. Digits on screen instead of words: scene.js lines.<key>.show. sfx: "name@w:word" or "name@0.3" (art-deco sfx --list).
// Start/end below are estimates; `art-deco voice` replaces them with the real voice timing.
// Demo topic (real facts): the Empire State Building, opened 1 May 1931, 381 m to the roof, 102 floors, built in 410 days; the Chrysler Building is 319 m; an airship mooring mast was planned and tried but winds made it unusable.
(function () {
  const SHOTS = [
    { id: "a1", start: 0, end: 3.6, chunks: [{ t: "ปีหนึ่งพันเก้าร้อยสามสิบเอ็ด [นิวยอร์ก]มีตึกสูงที่สุดในโลก", key: "a1" }] },
    { id: "a2", start: 3.6, end: 7.2, chunks: [{ t: "[สามร้อยแปดสิบเอ็ดเมตร]คือความสูงถึงหลังคา", key: "a2" }] },
    { id: "a3", start: 7.2, end: 10.8, chunks: [{ t: "สูงกว่าตึกไครสเลอร์ของเมืองเดียวกัน อยู่หกสิบสองเมตร", key: "a3" }] },
    { id: "a4", start: 10.8, end: 14.4, chunks: [{ t: "เริ่มสร้างมีนาคมปีสามสิบ เปิดใช้พฤษภาคมปีถัดมา", key: "a4" }] },
    { id: "a5", start: 14.4, end: 18.0, chunks: [{ t: "สร้างเสร็จภายใน[สี่ร้อยสิบวัน]เท่านั้น เร็วมาก", key: "a5" }] },
    { id: "a6", start: 18.0, end: 21.6, chunks: [{ t: "ยอดตึกเคยมีแผนให้เรือเหาะมาจอด แต่ลมแรงเกินไป", key: "a6" }] },
    { id: "a7", start: 21.6, end: 25.2, chunks: [{ t: "จำง่ายๆ สามร้อยแปดสิบเอ็ด หนึ่งร้อยสอง สี่ร้อยสิบ", key: "a7" }] },
    { id: "a8", start: 25.2, end: 28.8, chunks: [{ t: "เกือบร้อยปีแล้ว ตึกนี้ก็ยังเปิดต้อนรับทุกวัน", key: "a8" }] },
  ];

  function timeCaptions(shots) {
    const out = [];
    for (const shot of shots) {
      const weights = shot.chunks.map((c) => c.t.replace(/[\[\]\s]/g, "").length + 6);
      const total = weights.reduce((a, b) => a + b, 0);
      let t = shot.start;
      shot.chunks.forEach((c, i) => {
        const d = ((shot.end - shot.start) * weights[i]) / total;
        out.push({ shot: shot.id, key: c.key, text: c.t, emo: c.emo, say: c.say, sfx: c.sfx, pause: c.pause, start: +t.toFixed(2), end: +(t + d).toFixed(2) });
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
// genhaha:a56843e0cdf2
