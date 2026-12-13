// Script by shot. One chunk = one subtitle = one voice line. key = the handle scene.js times hang on ("e2@นกอีมู").
//   t subtitle ([word] = accent) · say spoken text (numbers as Thai words) · emo (Pro voices) · sfx extra sound (cinematic-wall sfx --list)
// Demo: "สงครามนกอีมู" (Western Australia, Nov 1932) — a true story; facts written from general knowledge, check them before you publish a clip of your own.
(function () {
  const SHOTS = [
    { id: "war", start: 0.3, end: 7.5, chunks: [
      { t: "ปี 1932 ออสเตรเลียส่งทหารไป[ทำสงคราม]", say: "ปีหนึ่งเก้าสามสอง ออสเตรเลียส่งทหารไปทำสงคราม", key: "e1", emo: "excited" },
      { t: "ศัตรูคือ [นกอีมู] ราวสองหมื่นตัว", key: "e2", emo: "surprised" },
    ]},
    { id: "farms", start: 7.5, end: 14.5, chunks: [
      { t: "พวกมันบุกกิน[ไร่ข้าวสาลี]ทางตะวันตก", key: "e3", emo: "worried" },
      { t: "กองทัพส่ง[ปืนกลสองกระบอก] กับกระสุนหนึ่งหมื่นนัด", key: "e4", emo: "calm" },
    ]},
    { id: "end", start: 14.5, end: 24.5, chunks: [
      { t: "แต่นกวิ่งเร็ว แตกฝูง แล้ว[หนีกระสุน]ได้เกือบหมด", key: "e5", emo: "amused" },
      { t: "ผ่านไปแค่สัปดาห์เดียว ทหารก็ถูก[เรียกกลับ]", key: "e6", emo: "sheepish" },
      { t: "คนเลยเรียกมันว่า สงครามที่[นกชนะ]", key: "e7", emo: "playful" },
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
