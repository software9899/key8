// Script by shot. One chunk = one subtitle = one voice line. key = the handle scene.js times hang on ("e2@นกอีมู").
//   t subtitle ([word] = accent) · say spoken text (numbers as Thai words) · emo (Pro voices) · sfx extra sound (cinematic-wall sfx --list)
// Demo recipe: DRAW YOUR OWN ART (ร้านซ่อมจักรยานสมมติ): three flat-vector drawings in assets/user/*.svg drawn as items of type "art"; no photos. Numbers in `say` are written as Thai words.
(function () {
  const SHOTS = [
    { id: "sign", start: 0.3, end: 7.6, chunks: [
      { t: "อยากเปิด [ร้านซ่อมจักรยาน] ต้องเริ่มจากอะไร", key: "e1" },
      { t: "เริ่มจาก [ป้ายร้าน] ที่คนเดินผ่านมองเห็นก่อน", key: "e2" },
    ]},
    { id: "plan", start: 7.6, end: 14.9, chunks: [
      { t: "แล้ววาง [ผังร้าน] ให้ลูกค้ากับช่างไม่เดินชนกัน", key: "e3" },
      { t: "ฝั่งซ้ายเป็น [โซนซ่อม] ฝั่งขวาเป็น [เคาน์เตอร์]", key: "e4" },
    ]},
    { id: "bike", start: 14.9, end: 22.2, chunks: [
      { t: "ลูกค้าคนแรกจูงจักรยานเข้ามา แค่ [ยางแบน]", key: "e5" },
      { t: "ทั้งหมดนี้เป็น [ภาพวาดประกอบ] ไม่ใช่ร้านจริง", key: "e6" },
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
        out.push({ shot: shot.id, key: c.key, text: c.t, sub: c.sub, emo: c.emo, tag: c.tag, say: c.say, who: c.who, pose: c.pose, face: c.face, act: c.act, sfx: c.sfx, pause: c.pause, start: +t.toFixed(2), end: +(t + d).toFixed(2) });
        t += d;
      });
    }
    return out;
  }

  const CAPTIONS = timeCaptions(SHOTS);
  const tts = typeof window !== "undefined" && window.TTS_TIMING;
  if (tts && tts.chunks && tts.chunks.length === CAPTIONS.length) CAPTIONS.forEach((c, i) => Object.assign(c, tts.chunks[i]));
  if (typeof module !== "undefined") module.exports = { SHOTS, CAPTIONS };
  else window.CAPTIONS = CAPTIONS;
})();
// genhaha:88aa269c9c45
