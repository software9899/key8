// DEMO — a fictional café "Lane Coffee" (no real brand, all details invented). Replace everything for a real client.
// Script + subtitles, grouped by shot. One chunk = one subtitle line = one voice line.
//   t     subtitle text; [brackets] = accent words (the brand colour)
//   key   unique id, used by at("h1") / atW("h1", "word") in index.html
//   say   (optional) what the voice reads if it differs from t (prices, English brand names, handles, …)
//   sfx   (optional, sparing): "pop@w:<word>" | "ding@0.3" | ["tick", "pop@w:…"]  — names from `bp sfx --list`
//   pause (optional) extra silence before the line, seconds
(function () {
  const SHOTS = [
    { id: "hook", start: 0, end: 1, chunks: [
      { t: "กาแฟดีๆ [ไม่ต้องรอคิว]", key: "h1" },
      { t: "เช้านี้ทุกนาทีมีค่า ไม่ควรหมดไปกับการยืนรอ", key: "h2" },
    ]},
    { id: "order", start: 0, end: 1, chunks: [
      { t: "สั่งล่วงหน้าทาง [ไลน์] ระหว่างเดินมาร้าน", key: "o1", say: "สั่งล่วงหน้าทางไลน์ ระหว่างเดินมาร้าน", sfx: "pop@w:ไลน์" },
      { t: "ไม่ต้องยืนรอหน้าเคาน์เตอร์", key: "o2" },
    ]},
    { id: "brew", start: 0, end: 1, chunks: [
      { t: "เราชงให้เสร็จ [พอดีตอนคุณถึง]", key: "b1" },
      { t: "เมล็ดคั่วสดเองทุกเช้า หอมตั้งแต่แก้วแรก", key: "b2", sfx: "pop@w:คั่วสด" },
    ]},
    { id: "proof", start: 0, end: 1, chunks: [
      { t: "รับที่ช่องเลน ไม่ต้องต่อคิว เฉลี่ยแค่ [สามนาที]", key: "p1", sfx: "ding@w:สามนาที" },
    ]},
    { id: "offer", start: 0, end: 1, chunks: [
      { t: "วันนี้แก้วแรก [ลด 20%]", key: "f1", say: "วันนี้แก้วแรก ลดยี่สิบเปอร์เซ็นต์", sfx: "ding@w:ลด" },
      { t: "สั่งครั้งแรกได้ถึงวันอาทิตย์นี้", key: "f2" },
    ]},
    { id: "cta", start: 0, end: 1, chunks: [
      { t: "เพิ่มเพื่อนไลน์ [@lanecoffee] แล้วสั่งได้เลย", key: "c1", say: "เพิ่มเพื่อนไลน์ แอท เลน คอฟฟี่ แล้วสั่งได้เลย", sfx: "chime@0.1" },
      { t: "Lane Coffee เปิดทุกวัน ตั้งแต่ [07:00]", key: "c2", say: "เลน คอฟฟี่ เปิดทุกวัน ตั้งแต่เจ็ดโมงเช้า" },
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
// genhaha:5d28f9f8c6b9
