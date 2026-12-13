// Script + subtitles, grouped by shot. One chunk = one subtitle line = one voice line.
//   t     subtitle text; [brackets] = accent words
//   key   unique id, used by at("a1") / atW("a1", "word") in index.html
//   say   (optional) what the voice reads if it differs from t (numbers, English words read in Thai, …)
//   sfx   (optional, sparing) "soft_pop@w:<word>" | "soft_ding@0.4" (seconds after the line starts) | ["a", "b@w:…"]; "|L" "|R" pan, "*1.5" gain
//   pause (optional) extra silence before the line, seconds
// `free voice` rewrites every start/end from the real voice; the numbers below are placeholders.
(function () {
  const SHOTS = [
    { id: "hook", start: 0, end: 1, chunks: [
      { t: "ประโยคแรก [หนึ่งเรื่องที่น่าแปลกใจ]", key: "a1" },
      { t: "แล้วทำไมถึงเป็นแบบนั้น?", key: "a2" },
    ]},
    { id: "body", start: 0, end: 1, chunks: [
      { t: "อธิบายด้วยภาพ [ทีละขั้น]", key: "b1", sfx: "soft_pop@w:ทีละขั้น" },
    ]},
    { id: "end", start: 0, end: 1, chunks: [
      { t: "ปิดด้วยความคิดที่ชวน [ต่อ]", key: "c1" },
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
// genhaha:a1cec595132f
