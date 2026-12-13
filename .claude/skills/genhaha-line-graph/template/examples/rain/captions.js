// rain-bkk (line-graph example 3): Bangkok monthly rainfall 2024 from Open-Meteo (ERA5 reanalysis). neon theme · bars · months · ticker intro · zoom payoff.
(function () {
  const SHOTS = [
    { id: "s1", start: 0, end: 4.0, chunks: [
      { t: "ฝนกรุงเทพทั้งปีสองพันยี่สิบสี่ เริ่มจากเดือนมกราคม แค่สิบสี่มิลลิเมตร", sub: "ฝนกรุงเทพปี 2024\nมกราคม แค่ 14 มม.", key: "r1", emo: "calm" },
    ]},
    { id: "s2", start: 4.0, end: 7.6, chunks: [
      { t: "เมษายนแห้งที่สุด ฝนแทบไม่ตกเลย", sub: "เมษายนแห้งที่สุด\nฝนแทบไม่ตกเลย", key: "r2", emo: "curious" },
    ]},
    { id: "s3", start: 7.6, end: 11.2, chunks: [
      { t: "แต่พอเข้าพฤษภาคม ฝนกระโดดขึ้นไปเกือบสองร้อยเจ็ดสิบ", sub: "แต่พอเข้าพฤษภาคม\nกระโดดไปเกือบ 270 มม.", key: "r3", emo: "enthusiastic" },
    ]},
    { id: "s4", start: 11.2, end: 14.8, chunks: [
      { t: "กรกฎาคมหนักที่สุด สามร้อยสามสิบมิลลิเมตร", sub: "กรกฎาคมหนักที่สุด 332 มม.", key: "r4", emo: "curious" },
    ]},
    { id: "s5", start: 14.8, end: 19.0, chunks: [
      { t: "แล้วธันวาคม ก็กลับมาแห้งอีกครั้ง เหลือแค่สิบมิลลิเมตร", sub: "แล้วธันวาคม ก็กลับมาแห้งอีกครั้ง\nเหลือแค่ 10 มม.", key: "r5", emo: "calm" },
    ]},
    { id: "s6", start: 19.0, end: 24.0, chunks: [
      { t: "กลางปีหนักที่สุดคือกรกฎาคม ทั้งปีรวมกันราวหนึ่งพันหกร้อยสี่สิบมิลลิเมตร", sub: "กลางปีหนักที่สุดคือกรกฎาคม\nทั้งปีรวมราว 1,640 มม.", key: "r6", emo: "content" },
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
