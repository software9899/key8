// Vox-collage blank skeleton — rewrite the script. One chunk = one SPOKEN line = one subtitle line. One shot = one picture, 3-5 s, 40-55 Thai characters. [คำ] = keyword (accent colour when spoken).
// sfx cues: "pop@0.5" | "ding@w:คำ" · names from `vox-collage sfx --list`. scene.js refers to a line by key: "@key", "@key:word", "@key.end".
(function () {
  const SHOTS = [
    { id: "hook", start: 0, end: 4.0, chunks: [
      { t: "ประโยคเปิดที่ทำให้หยุดดู ต้องจบใน[สามวินาที]", key: "a1", pause: 0.3, sfx: ["whoosh@0.1", "pop@0.5"] },
    ]},
    { id: "next", start: 4.0, end: 8.0, chunks: [
      { t: "ภาพที่สองบอกเหตุผล หนึ่งภาพหนึ่ง[ความคิด]", key: "b1", pause: 0.3, sfx: ["pop@0.4"] },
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
        out.push({ shot: shot.id, key: c.key, text: c.t, sub: c.sub, emo: c.emo, sfx: c.sfx, pause: c.pause, start: t, end: t + d });
        t += d;
      });
    }
    return out;
  }
  const CAPTIONS = timeCaptions(SHOTS);
  const tts = typeof window !== "undefined" && window.TTS_TIMING;   // a voiced clip: the real spoken times (written by `voice`) replace the planned ones
  if (tts && tts.chunks && tts.chunks.length === CAPTIONS.length) CAPTIONS.forEach((c, i) => Object.assign(c, tts.chunks[i]));
  if (typeof module !== "undefined") module.exports = { SHOTS, CAPTIONS };
  else window.CAPTIONS = CAPTIONS;
})();
// genhaha:529e22854d2a
