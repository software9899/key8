// Script + subtitles, grouped by shot. One chunk = one subtitle line = one voice line.
//   t     subtitle text; [brackets] = accent words (the brand colour)
//   key   unique id, used by at("h1") / atW("h1", "word") in index.html
//   say   (optional) what the voice reads if it differs from t (prices, English brand names, phone numbers, …)
//   sfx   (optional, sparing): "pop@w:<word>" | "ding@0.3" | ["tick", "pop@w:…"]  — names from `bp sfx --list`; "|L" "|R" pan, "*1.5" gain
//   pause (optional) extra silence before the line, seconds
// Shape: hook (benefit, not the brand name) → show (2–3 lines) → proof / offer → cta (last line is the action).
// `bp voice` rewrites every start/end from the real voice; the numbers below are placeholders.
(function () {
  const SHOTS = [
    { id: "hook", start: 0, end: 1, chunks: [
      { t: "ประโยคแรก [ประโยชน์ที่คนอยากได้]", key: "h1" },
    ]},
    { id: "show", start: 0, end: 1, chunks: [
      { t: "ของเรามี [จุดเด่นข้อหนึ่ง]", key: "s1" },
      { t: "และ [อีกข้อหนึ่ง]", key: "s2" },
    ]},
    { id: "proof", start: 0, end: 1, chunks: [
      { t: "ตัวเลขหรือโปรโมชัน [ชัดๆ]", key: "p1" },
    ]},
    { id: "cta", start: 0, end: 1, chunks: [
      { t: "บอกให้ชัดว่าต้อง [ทำอะไร ที่ไหน]", key: "c1" },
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
        out.push({ shot: shot.id, key: c.key, text: c.t, say: c.say, sfx: c.sfx, pause: c.pause, start: +t.toFixed(2), end: +(t + d).toFixed(2) });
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
// genhaha:5d28f9f8c6b9
