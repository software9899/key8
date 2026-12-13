// Script by shot. One chunk = one spoken line = one karaoke subtitle; the SPOKEN Thai goes here (numbers as Thai words).
// Spaces inside a line are phrase breaks: a phrase is never cut across two subtitle rows, the spoken word lights up. Keep a line <= ~22 Thai characters (max 2 rows).
// Shots >= 2.5 s each: `shadow-puppet voice` speaks about 14.4 Thai characters per second and retimes the shots to the voice.
// Per line: key (used by "@key" / "@key:word" / "@key.end" in the SCENE), t (shown + spoken), say (spoken text if different), pause (s of silence before), sfx ("boom" | "pop@w:word"; names: shadow-puppet sfx --list).
(function () {
  const SHOTS = [
    { id: "intro", start: 0, end: 3.8, chunks: [
      { t: "ตัวตลก เดินเล่น ริมวัดตอนค่ำ", key: "a1", pause: 0.4, sfx: "ding" },
      { t: "ฤๅษีนั่งมอง แล้วยิ้ม", key: "a2", pause: 0.2 },
    ]},
    { id: "giant", start: 3.8, end: 7.2, chunks: [
      { t: "แต่แล้ว ยักษ์ ก็โผล่มา!", key: "g1", pause: 0.4, sfx: "boom" },
      { t: "ตัวตลก ตัวสั่น งันงก", key: "g2", pause: 0.2 },
    ]},
    { id: "chase", start: 7.2, end: 10.2, chunks: [
      { t: "วิ่งสิครับ!", key: "c1", pause: 0.3, sfx: "whoosh" },
      { t: "ยักษ์ไล่ตามมา ติดๆ เลย", key: "c2", pause: 0.2 },
    ]},
    { id: "trip", start: 10.2, end: 14.07, chunks: [
      { t: "แต่ตัวตลก ขึงเชือกไว้ ก่อนแล้ว", key: "t1", pause: 0.4 },
      { t: "ยักษ์สะดุด ล้มคว่ำ!", key: "t2", pause: 0.2, sfx: "boom" },
    ]},
    { id: "win", start: 14.07, end: 17.87, chunks: [
      { t: "ชนะยักษ์ ด้วยเชือก เส้นเดียว", key: "w1", pause: 0.5, sfx: "sparkle" },
      { t: "ลิงยังต้อง ปรบมือ ให้", key: "w2", pause: 0.2 },
    ]},
    { id: "outro", start: 17.87, end: 21.73, chunks: [
      { t: "ฤๅษีหัวเราะ ลั่นวัด", key: "o1", pause: 0.4 },
      { t: "แล้วเธอล่ะ จะใช้อะไร ชนะยักษ์?", key: "o2", pause: 0.3 },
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
  if (tts && tts.chunks.length === CAPTIONS.length) CAPTIONS.forEach((c, i) => Object.assign(c, tts.chunks[i]));
  if (typeof module !== "undefined") module.exports = { SHOTS, CAPTIONS };
  else window.CAPTIONS = CAPTIONS;
})();
// genhaha:e7c3f6f7c9d4
