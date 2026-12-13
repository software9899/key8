// Script by shot. One chunk = one subtitle = one voice line. key = the handle scene.js times hang on ("e2@นกอีมู").
//   t subtitle ([word] = accent) · say spoken text (numbers as Thai words) · emo (Pro voices) · sfx extra sound (cinematic-wall sfx --list)
// Demo recipe: กรุงเทพ ถึง ปาย (no photos needed). Numbers in `say` are written as Thai words.
(function () {
  const SHOTS = [
    { id: "route", start: 0.3, end: 12.3, chunks: [
      { t: "จาก [กรุงเทพ] ไปปาย ไกลแค่ไหนกันนะ", key: "e1" },
      { t: "ขับ [ขึ้นเหนือ] ราว 700 กิโลเมตร ถึงเชียงใหม่", say: "ขับขึ้นเหนือราวเจ็ดร้อยกิโลเมตร ถึงเชียงใหม่", key: "e2" },
      { t: "จากนั้นอีกราว 135 กิโลเมตร [ขึ้นเขา] ไปปาย", say: "จากนั้นอีกราวหนึ่งร้อยสามสิบห้ากิโลเมตร ขึ้นเขาไปปาย", key: "e3" },
    ]},
    { id: "stops", start: 12.3, end: 20.3, chunks: [
      { t: "ถนนช่วงนี้เป็นโค้งต่อเนื่อง ไป [ช้าๆ] ก็พอ", key: "e4" },
      { t: "ใช้เวลาจากเชียงใหม่ ราว [สามชั่วโมง]", key: "e5" },
    ]},
    { id: "end", start: 20.3, end: 28.3, chunks: [
      { t: "ปายเป็นเมืองเล็กในหุบเขา มี [ตลาดเย็น] และกาแฟ", key: "e6" },
      { t: "สามวันสองคืน ก็พอให้ [ลองไปสักครั้ง]", say: "สามวันสองคืน ก็พอให้ลองไปสักครั้ง", key: "e7" },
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
