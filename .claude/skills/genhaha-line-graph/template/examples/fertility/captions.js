// fertility-th (line-graph example 2): Thai total fertility rate 1960–2024 vs world, World Bank SP.DYN.TFRT.IN. paper theme · area · compare · pictogram · ratio payoff.
(function () {
  const SHOTS = [
    { id: "s1", start: 0, end: 4.2, chunks: [
      { t: "ปีหนึ่งพันเก้าร้อยหกสิบ ผู้หญิงไทยหนึ่งคน มีลูกเฉลี่ยหกคน", sub: "ปี 1960 ผู้หญิงไทย 1 คน\nมีลูกเฉลี่ย 6 คน", key: "b1", emo: "calm" },
    ]},
    { id: "s2", start: 4.2, end: 8.2, chunks: [
      { t: "ยี่สิบปีต่อมา ตัวเลขหายไปเกือบครึ่ง เหลือราวสามคน", sub: "ปี 1980 หายไปเกือบครึ่ง\nเหลือราว 3 คน", key: "b2", emo: "curious" },
    ]},
    { id: "s3", start: 8.2, end: 11.6, chunks: [
      { t: "ปีหนึ่งพันเก้าร้อยเก้าสิบ เหลือแค่ราวสองคน", sub: "ปี 1990 เหลือแค่ราว 2 คน", key: "b3", emo: "calm" },
    ]},
    { id: "s4", start: 11.6, end: 15.0, chunks: [
      { t: "ต่ำกว่าระดับที่ประชากรจะทดแทนตัวเองได้", sub: "ต่ำกว่าระดับที่ประชากร\nจะทดแทนตัวเองได้", key: "b4", emo: "curious" },
    ]},
    { id: "s5", start: 15.0, end: 19.4, chunks: [
      { t: "ปีสองพันสิบ ไทยเหลือหนึ่งจุดหกคน ส่วนค่าเฉลี่ยโลกยังเกินสองคน", sub: "ปี 2010 ไทยเหลือ 1.6 คน\nค่าเฉลี่ยโลกยังเกิน 2 คน", key: "b5", emo: "calm" },
    ]},
    { id: "s6", start: 19.4, end: 23.2, chunks: [
      { t: "ล่าสุดปีสองพันยี่สิบสี่ เหลือแค่หนึ่งจุดสองคน", sub: "ล่าสุดปี 2024\nเหลือแค่ 1.2 คน", key: "b6", emo: "content" },
    ]},
    { id: "s7", start: 23.2, end: 28.2, chunks: [
      { t: "น้อยลงกว่าห้าเท่า ในหกสิบกว่าปี และเหลือราวครึ่งหนึ่งของค่าเฉลี่ยโลก", sub: "น้อยลงกว่า 5 เท่า ใน 60 กว่าปี\nและเหลือราวครึ่งหนึ่งของค่าเฉลี่ยโลก", key: "b7", emo: "enthusiastic" },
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
