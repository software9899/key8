// Script + subtitles, grouped by shot. One chunk = one subtitle line = one voice line.
//   t     subtitle text; [brackets] = accent words (yellow)
//   key   unique id, used by at("a1") / end("a1") in index.html
//   say   (optional) what the voice reads if it differs from t (numbers, English words read in Thai, …)
//   pause (optional) extra silence before the line, seconds
// Journey rule: the line that says "ถึง <stop>" ends with the stop name, so the marker arrives as the name is spoken.
// `route.mjs voice` rewrites every start/end from the real voice; the numbers below are placeholders.
(function () {
  const SHOTS = [
    { id: "hook", start: 0, end: 1, chunks: [
      { t: "นั่งรถไฟสายเหนือ จาก[กรุงเทพฯ]ไปเชียงใหม่ ไกลแค่ไหน?", key: "a1" },
      { t: "ตามรางบนแผนที่ดาวเทียมไปด้วยกัน", key: "a2" },
    ]},
    { id: "leg1", start: 0, end: 1, chunks: [
      { t: "ออกจากกรุงเทพฯ ราวชั่วโมงครึ่งก็ถึง[อยุธยา]", key: "b1" },
    ]},
    { id: "leg2", start: 0, end: 1, chunks: [
      { t: "ผ่านที่ราบภาคกลาง ราวหกชั่วโมงก็ถึง[พิษณุโลก]", key: "c1" },
    ]},
    { id: "leg3", start: 0, end: 1, chunks: [
      { t: "จากนั้นรางไต่ขึ้นเขา ราวสิบชั่วโมงครึ่งก็ถึง[ลำปาง]", key: "d1" },
    ]},
    { id: "leg4", start: 0, end: 1, chunks: [
      { t: "อีกสองชั่วโมงกว่า ก็ถึงปลายทางที่[เชียงใหม่]", key: "e1" },
      { t: "รวมระยะทางตามรางประมาณ [750 กิโลเมตร]", say: "รวมระยะทางตามรางประมาณ เจ็ดร้อยห้าสิบ กิโลเมตร", key: "e2" },
    ]},
    { id: "end", start: 0, end: 1, chunks: [
      { t: "คุณจะแวะลงสถานีไหน?", key: "f1" },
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
        out.push({ shot: shot.id, key: c.key, text: c.t, say: c.say, pause: c.pause, start: +t.toFixed(2), end: +(t + d).toFixed(2) });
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
// genhaha:915fb0ee0889
