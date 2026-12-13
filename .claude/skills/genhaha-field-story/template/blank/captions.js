// Script by shot. One chunk = one spoken line: t = the SPOKEN Thai (numbers as Thai words), key = unique id that scene.js points at ("@key", "@key:word", "@key.end").
// cap = on-screen Thai phrases in spoken order: "phrase" or ["shown", "as spoken"] (digits on screen, words in the voice). Omit it and the line splits at spaces.
// en  = English under each phrase (one string per phrase, or one string for the whole line)   hi = words drawn gold   alert: true | "phrase" = that phrase in a red box
// sfx = "fire_crackle@w:ลุก" (on that spoken word) or "boom@0.3" (seconds after the line starts); run `field-story sfx --list`. start/end below are estimates until `field-story voice`.
(function () {
  const SHOTS = [
    { id: "a1", start: 0, end: 4, chunks: [
      { t: "ถ้าเกิดเหตุนี้ขึ้น ตอนคุณอยู่คนเดียว", key: "a1", en: ["If this happens", "when you are alone,"] },
    ]},
    { id: "a2", start: 4, end: 8, chunks: [
      { t: "อย่าตกใจ ให้ทำอย่างนี้ก่อน", key: "a2", en: ["don't panic.", "Do this first."], hi: ["ทำอย่างนี้"] },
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
        out.push({ shot: shot.id, key: c.key, text: c.t, cap: c.cap, en: c.en, hi: c.hi, alert: c.alert, say: c.say, sfx: c.sfx, pause: c.pause, start: +t.toFixed(2), end: +(t + d).toFixed(2) });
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
// genhaha:35fbd1a5dda6
