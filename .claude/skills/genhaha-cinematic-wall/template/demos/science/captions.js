// Script by shot. One chunk = one subtitle = one voice line. key = the handle scene.js times hang on ("e2@นกอีมู").
//   t subtitle ([word] = accent) · say spoken text (numbers as Thai words) · emo (Pro voices) · sfx extra sound (cinematic-wall sfx --list)
// Demo recipe: ทำไมท้องฟ้าสีฟ้า (no photos needed). Numbers in `say` are written as Thai words.
(function () {
  const SHOTS = [
    { id: "light", start: 0.3, end: 8.3, chunks: [
      { t: "แสงแดดดูเป็นสีขาว แต่จริงๆ [ผสมทุกสี]", key: "e1" },
      { t: "สีฟ้าถูก [กระเจิง] ง่ายกว่าสีแดง", key: "e2" },
    ]},
    { id: "why", start: 8.3, end: 16.3, chunks: [
      { t: "เพราะคลื่นสั้นกว่า ถูกกระเจิงมากกว่า [ราว 6 เท่า]", say: "เพราะคลื่นสั้นกว่า ถูกกระเจิงมากกว่าราวหกเท่า", key: "e3" },
      { t: "แสงฟ้ากระเจิงไปทั่วฟ้า เรามองขึ้นไปจึงเห็น [ฟ้า]", key: "e4" },
    ]},
    { id: "sunset", start: 16.3, end: 28.3, chunks: [
      { t: "ตอนเย็น แสงต้องผ่านอากาศ [ยาวขึ้น]", key: "e5" },
      { t: "ฟ้าหายไปก่อน เหลือ [สีแดงส้ม] ถึงตาเรา", key: "e6" },
      { t: "แล้วทำไมท้องฟ้าไม่เป็นสี [ม่วง]", key: "e7" },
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
