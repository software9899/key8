// Script by shot. One chunk = one spoken line (SPOKEN Thai, numbers as Thai words). scene.js refers to a line by its key: "@key", "@key:word", "@key.end".
// [word] in t = accent keyword in the subtitle. Shown phrases / digits / English go in scene.js lines.<key> (same shape as the MCP style):
//   cap: ["phrase", ["shown", "as spoken"]] · en: ["English per phrase"] · hi: ["accent word"]. sfx: "name@w:word" or "name@0.3" (woodcut sfx --list).
// Demo: an ORIGINAL folk ghost tale (fiction, no real person or place): a lantern that crosses an old bridge at the full moon, and the one rule of the village.
(function () {
  const SHOTS = [
    { id: "b1", start: 0, end: 4.0, chunks: [{ t: "หมู่บ้านริมคลองแห่งหนึ่ง เล่ากันว่าคืนเดือนเพ็ญจะมี[โคมไฟ]ลอยมาเอง", key: "b1" }] },
    { id: "b2", start: 4.0, end: 7.6, chunks: [{ t: "โคมดวงนั้นลอยข้ามสะพานไม้เก่า โดยไม่มีใครเห็นว่าใครถือมา", key: "b2" }] },
    { id: "b3", start: 7.6, end: 11.6, chunks: [{ t: "คนแก่บอกว่าเป็นวิญญาณแม่ค้า ที่ยังรอส่งของให้ลูกค้าคนสุดท้าย", key: "b3" }] },
    { id: "b4", start: 11.6, end: 15.4, chunks: [{ t: "ผู้ใหญ่บ้านจึงตั้งกฎไว้ข้อเดียว [ห้ามข้าม]สะพานหลังเที่ยงคืน", key: "b4" }] },
    { id: "b5", start: 15.4, end: 19.0, chunks: [{ t: "คืนหนึ่งเด็กดื้อแอบออกไป แล้วแสงสีส้มก็วูบขึ้นตรงหน้า", key: "b5" }] },
    { id: "b6", start: 19.0, end: 23.0, chunks: [{ t: "เขาวิ่งกลับบ้านทั้งคืน ไม่กล้าหันไปดูข้างหลังสักครั้งเดียว", key: "b6" }] },
    { id: "b7", start: 23.0, end: 26.4, chunks: [{ t: "ยายเลยสอนว่า ของที่ไม่ใช่ของเรา อย่าเพิ่ง[ไปแตะ]", key: "b7" }] },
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
// genhaha:60dfda321e59
