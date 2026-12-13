// Script + subtitles by shot. One chunk = one subtitle = one voice line = one cut point (a shot = one picture, 3–5 s, 1–2 chunks).
//   t     subtitle text, ≤ ~55 Thai characters; [brackets] = accent words (yellow in the subtitle). Write numbers the way they are spoken.
//   key   unique id, used by at("a1") / atW("a1","word") in index.html (line start / the moment a word is spoken)
//   say   (optional) what the voice reads if it differs from t     voice  (optional) edge voice for this one line ("en" = English)
//   sfx   (optional) soft sound: "pop@w:<word>" | "tick@0.4" | ["a", "b@w:…"]   (stickman sfx --list)
//   pause (optional) extra silence before the line, seconds
// `stickman voice` rewrites every start/end from the real voice; the numbers below are only placeholders.
(function () {
  const SHOTS = [
    { id: "hook", start: 0.3, end: 7.0, chunks: [
      { t: "ขนมวันละ [20 บาท]", say: "ขนมวันละยี่สิบบาท", key: "a1", sfx: "pop@0.2" },
      { t: "ฟังดู[นิดเดียว]ใช่ไหม", key: "a2" },
      { t: "แต่ลองดูว่าทั้งปีเป็นเท่าไหร่", key: "a3" },
    ]},
    { id: "calc", start: 7.35, end: 14.0, chunks: [
      { t: "ลองคูณ [365 วัน] ดู", say: "ลองคูณสามร้อยหกสิบห้าวันดู", key: "b1", sfx: "tick@0.5" },
      { t: "ปฏิทินทั้งปีเลยนะ", key: "b2" },
      { t: "ไม่ต้องใช้เครื่องคิดเลขซับซ้อนเลย", key: "b3" },
    ]},
    { id: "total", start: 14.35, end: 19.5, chunks: [
      { t: "ได้ [7,300 บาท] ต่อปี", say: "ได้เจ็ดพันสามร้อยบาทต่อปี", key: "c1", sfx: "ding@0.3" },
      { t: "ไม่ใช่[เงินน้อย]ๆ เลย", key: "c2" },
    ]},
    { id: "split", start: 19.85, end: 28.0, chunks: [
      { t: "ฝั่งหนึ่งซื้อขนมทุกวัน", key: "d1" },
      { t: "อีกฝั่งหยอด[กระปุก]แทน", key: "d2", sfx: "pop@0.2" },
      { t: "เงินวันละเท่ากัน แค่ปลายทางต่างกัน", key: "d3" },
    ]},
    { id: "end", start: 28.35, end: 35.0, chunks: [
      { t: "ไม่ได้ห้ามกินขนมนะ", key: "e1" },
      { t: "แค่ลองนับดูเฉยๆ ว่ามีอะไรเล็กๆ ที่ซื้อ[ทุกวัน]บ้าง", key: "e2" },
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
        out.push({ shot: shot.id, key: c.key, text: c.t, say: c.say, voice: c.voice, sfx: c.sfx, pause: c.pause, start: +t.toFixed(2), end: +(t + d).toFixed(2) });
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
// genhaha:ba95890b09fd
