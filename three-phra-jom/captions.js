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
      { t: "[3 พระจอม] อยู่ตรงไหน แล้วห่างกันกี่กิโล?", say: "สามพระจอม อยู่ตรงไหน แล้วห่างกันกี่กิโล?", key: "a1" },
      { t: "ขับรถตามแผนที่ดาวเทียมไปดูกัน", key: "a2" },
    ]},
    { id: "start", start: 0, end: 1, chunks: [
      { t: "เริ่มที่[พระจอมเกล้าธนบุรี] ฝั่งบางมด", key: "b0" },
    ]},
    { id: "leg1", start: 0, end: 1, chunks: [
      { t: "ขึ้นทางด่วนราว [24 กม.] ครึ่งชั่วโมงก็ถึง[พระนครเหนือ]", say: "ขึ้นทางด่วนราวยี่สิบสี่กิโลเมตร ครึ่งชั่วโมงก็ถึงพระนครเหนือ", key: "b1" },
    ]},
    { id: "leg2", start: 0, end: 1, chunks: [
      { t: "จากบางซื่อ มุ่งหน้าตะวันออกอีกราว [42 กม.]", say: "จากบางซื่อ มุ่งหน้าตะวันออกอีกราวสี่สิบสองกิโลเมตร", key: "c1" },
      { t: "ไม่ถึงสี่สิบนาที ก็ถึง[ลาดกระบัง]", key: "c2" },
    ]},
    { id: "sum", start: 0, end: 1, chunks: [
      { t: "รวมทั้งทริปราว [66 กม.] ใช้เวลาราวชั่วโมงเดียว ไม่นับรถติด", say: "รวมทั้งทริปราวหกสิบหกกิโลเมตร ใช้เวลาราวชั่วโมงเดียว ไม่นับรถติด", key: "d1" },
      { t: "ส่วนบางมดตรงไปลาดกระบัง ราว [46 กม.]", say: "ส่วนบางมดตรงไปลาดกระบัง ราวสี่สิบหกกิโลเมตร", key: "d2" },
    ]},
    { id: "end", start: 0, end: 1, chunks: [
      { t: "ถ้าเลือกได้ที่เดียว", key: "e1" },
      { t: "คุณจะเรียน[พระจอมไหน]?", key: "e2" },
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
