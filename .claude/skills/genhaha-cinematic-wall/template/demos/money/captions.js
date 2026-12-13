// Script by shot. One chunk = one subtitle = one voice line. key = the handle scene.js times hang on ("e2@นกอีมู").
//   t subtitle ([word] = accent) · say spoken text (numbers as Thai words) · emo (Pro voices) · sfx extra sound (cinematic-wall sfx --list)
// Demo recipe: เงิน 100 บาท หายไปไหน (no photos needed). Numbers in `say` are written as Thai words.
(function () {
  const SHOTS = [
    { id: "now", start: 0.3, end: 8.3, chunks: [
      { t: "เงิน [100 บาท] ในกระเป๋าวันนี้", say: "เงินหนึ่งร้อยบาทในกระเป๋าวันนี้", key: "e1" },
      { t: "อีก 20 ปี ซื้อของได้แค่ [55 บาท]", say: "อีกยี่สิบปี ซื้อของได้แค่ห้าสิบห้าบาท", key: "e2" },
    ]},
    { id: "why", start: 8.3, end: 16.3, chunks: [
      { t: "เพราะราคาของขึ้นปีละ 3% ทำให้ [100 บาท] ลดลงเรื่อยๆ", say: "เพราะราคาของขึ้นปีละสามเปอร์เซ็นต์ ทำให้หนึ่งร้อยบาทลดลงเรื่อยๆ", key: "e3" },
      { t: "ก๋วยเตี๋ยวชามละ 50 บาท กลายเป็น [ราว 90]", say: "ก๋วยเตี๋ยวชามละห้าสิบบาท กลายเป็นราวเก้าสิบ", key: "e4" },
    ]},
    { id: "fix", start: 16.3, end: 28.3, chunks: [
      { t: "แค่ฝากไว้เฉยๆ เงินไม่โต แต่ [ราคาของโต]", say: "แค่ฝากไว้เฉยๆ เงินไม่โต แต่ราคาของโต", key: "e5" },
      { t: "คนจึงพูดถึงการ [ให้เงินทำงาน] ตามความเสี่ยงที่รับได้", say: "คนจึงพูดถึงการให้เงินทำงาน ตามความเสี่ยงที่รับได้", key: "e6" },
      { t: "ลองถามตัวเองว่า เงินเก็บ [โตทัน] ราคาของไหม", key: "e7" },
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
