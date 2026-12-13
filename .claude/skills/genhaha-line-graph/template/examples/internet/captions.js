// internet-th (line-graph POC remake): Thai internet users 2000–2024, World Bank IT.NET.USER.ZS. One shot = one beat of the line.
// t = spoken Thai (numbers as words) · sub = on-screen caption (digits, 2 lines max)
(function () {
  const SHOTS = [
    { id: "s1", start: 0, end: 4.4, chunks: [
      { t: "ย้อนไปปีสองพัน คนไทยที่ใช้อินเทอร์เน็ต มีแค่ราวสี่คนในทุกร้อยคน", sub: "ย้อนไปปี 2000 คนไทยที่ใช้อินเทอร์เน็ต\nมีแค่ราว 4 คนในทุก 100 คน", key: "a1", emo: "calm" },
    ]},
    { id: "s2", start: 4.4, end: 8.2, chunks: [
      { t: "สิบปีต่อมา ปีสองพันสิบ ขยับขึ้นมาเป็นยี่สิบสองเปอร์เซ็นต์", sub: "สิบปีต่อมา ปี 2010\nขยับขึ้นมาเป็น 22%", key: "a2", emo: "calm" },
    ]},
    { id: "s3", start: 8.2, end: 11.6, chunks: [
      { t: "ปีสองพันสิบเจ็ด คนไทยเกินครึ่งประเทศ ออนไลน์แล้ว", sub: "ปี 2017 คนไทยเกินครึ่งประเทศ\nออนไลน์แล้ว", key: "a3", emo: "curious" },
    ]},
    { id: "s4", start: 11.6, end: 16.0, chunks: [
      { t: "พอถึงปีสองพันยี่สิบ ช่วงที่ทุกคนต้องอยู่บ้าน ตัวเลขพุ่งไปเกือบแปดสิบ", sub: "พอถึงปี 2020 ช่วงที่ทุกคนต้องอยู่บ้าน\nตัวเลขพุ่งไปเกือบ 80%", key: "a4", emo: "curious" },
    ]},
    { id: "s5", start: 16.0, end: 21.0, chunks: [
      { t: "และล่าสุดปีสองพันยี่สิบสี่ คนไทยใช้อินเทอร์เน็ตแล้ว เก้าสิบเอ็ดเปอร์เซ็นต์", sub: "ล่าสุดปี 2024\nคนไทยใช้อินเทอร์เน็ตแล้ว 91%", key: "a5", emo: "content" },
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
// genhaha:8a12695c43f7
