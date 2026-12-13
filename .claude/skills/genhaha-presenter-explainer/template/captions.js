// Script + subtitles, grouped by shot. One chunk = one subtitle line = one voice line.
//   t      subtitle text; [brackets] = accent words (amber)
//   key    unique id, used by B("a1") / B("a1", "word") in index.html
//   say    (optional) what the voice reads if it differs from t (numbers, English words read in Thai, …)
//   pose   (optional) presenter pose from this line on: neutral | point | open | think | wave   (PNG presenter: your own pose names)
//   act    (optional) one-off presenter move on this line: hop | jump | shake
//   pause  (optional) extra silence before the line, seconds (room for an action without words)
// `explainer.mjs voice` rewrites every start/end from the real voice; the numbers below are placeholders.
(function () {
  const SHOTS = [
    { id: "hook", start: 0, end: 1, chunks: [
      { t: "กดสั่งข้าวแค่ครั้งเดียว มี[สามฝ่าย]ต้องลงมือทันที", key: "a1", pose: "point" },
      { t: "ลูกค้า ร้านอาหาร และไรเดอร์ ทำงานต่อกันเป็นทอด", key: "a2", pose: "open" },
    ]},
    { id: "map", start: 0, end: 1, chunks: [
      { t: "ไรเดอร์ที่อยู่ใกล้ร้านที่สุดจะ[ได้งานก่อน]", key: "b1", pose: "neutral" },
      { t: "เขาขี่ไปรับอาหาร แล้วค่อยวิ่งมาหาคุณ", key: "b2" },
    ]},
    { id: "app", start: 0, end: 1, chunks: [
      { t: "ระหว่างทาง แอปจะ[อัปเดตสถานะ]ให้เห็นทุกขั้น", key: "c1", pose: "point" },
      { t: "แล้วคุณก็กดรับของเมื่อไรเดอร์ถึงหน้าบ้าน", key: "c2", pose: "neutral" },
    ]},
    { id: "stat", start: 0, end: 1, chunks: [
      { t: "ถ้าร้านอยู่ใกล้ ปกติใช้เวลาไม่ถึง[ครึ่งชั่วโมง]", key: "d1", pose: "open" },
    ]},
    { id: "end", start: 0, end: 1, chunks: [
      { t: "แล้วคุณเคยรอไรเดอร์นานที่สุดกี่นาที?", key: "e1", pose: "think" },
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
        out.push({ shot: shot.id, key: c.key, text: c.t, say: c.say, pose: c.pose, act: c.act, pause: c.pause, start: +t.toFixed(2), end: +(t + d).toFixed(2) });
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
// genhaha:40b37daf5e7d
