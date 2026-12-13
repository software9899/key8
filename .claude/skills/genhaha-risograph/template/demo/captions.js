// Risograph demo "ตลาดเช้า" (an ORIGINAL story). One chunk = one spoken line = one karaoke line (the subtitle). Spaces inside a line split it into phrases that stay whole.
// One shot = one printed poster, 3-5 s, 40-60 Thai characters (14.4 chars/s after `risograph voice`). Numbers as Thai words. Unique key per line.
// sfx cues: "pop@w:แตงโม" (when that word is spoken) · "whoosh@0.2" (seconds after the line starts) · names from `risograph sfx --list`.
// Beat sheet: dawn -> ride -> market -> chase -> haggle -> home.
(function () {
  const SHOTS = [
    { id: "dawn", start: 0, end: 3.6, chunks: [
      { t: "ตีห้าครึ่ง ไก่ขันแล้ว ตลาดเช้าเรียกแล้วจ้า", key: "a1", pause: 0.3 },
    ]},
    { id: "ride", start: 3.6, end: 7.4, chunks: [
      { t: "หนูน้อยปั่นจักรยาน ตะกร้าใบโต ฝ่ารถตุ๊กตุ๊กไปตลาด", key: "a2", sfx: "whoosh@0.2" },
    ]},
    { id: "market", start: 7.4, end: 10.8, chunks: [
      { t: "ผักสด ผลไม้ครบ แม่ค้าตะโกนเรียกเสียงดังลั่น", key: "a3" },
    ]},
    { id: "chase", start: 10.8, end: 14.8, chunks: [
      { t: "แต่แตงโมลูกโต กลิ้งหลุดจากแผง", key: "a4", sfx: "pop@w:แตงโม" },
      { t: "ไล่กันวุ่นไปทั้งตลาด", key: "a5" },
    ]},
    { id: "deal", start: 14.8, end: 18.2, chunks: [
      { t: "ต่อราคาหน่อยนะ ยี่สิบบาทแพงไป ขอสิบห้าได้ไหม", key: "a6" },
    ]},
    { id: "home", start: 18.2, end: 23.4, chunks: [
      { t: "สุดท้ายได้ของครบ ทันมื้อเช้าพอดี", key: "a7", sfx: "ding@w:ครบ" },
      { t: "อร่อยแน่นอน!", key: "a8" },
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
        out.push({ shot: shot.id, key: c.key, text: c.t, sub: c.sub, say: c.say, sfx: c.sfx, pause: c.pause, start: +t.toFixed(2), end: +(t + d).toFixed(2) });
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
// genhaha:ae6fb57172bc
