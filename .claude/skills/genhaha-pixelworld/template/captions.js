// Script + subtitles, grouped by shot. One chunk = one subtitle line = one voice line.
//   t     subtitle text; [brackets] = accent words (orange)
//   key   unique id, used by at("a1") / atW("a1", "word") in index.html
//   say   (optional) what the voice reads if it differs from t (numbers, English words read in Thai, …)
//   sfx   (optional) chip sound on a word: "bit_coin@w:<word>" | "bit_zap@0.4" (seconds after the line starts) | ["a", "b@w:…"]
//         add "|L" / "|R" for pan, "*1.5" for gain: "bit_boom@w:ฟ้า|L*1.5"
//   pause (optional) extra silence before the line, seconds (room for an action without words)
// `pv voice` rewrites every start/end from the real voice; the numbers below are placeholders.
(function () {
  const SHOTS = [
    { id: "hook", start: 0, end: 1, chunks: [
      { t: "ประโยคแรก [หนึ่งเรื่องที่น่าแปลกใจ]", key: "a1", sfx: "bit_zap@w:หนึ่งเรื่อง" },
      { t: "แล้วทำไมถึงเป็นแบบนั้น?", key: "a2" },
    ]},
    { id: "idea", start: 0, end: 1, chunks: [
      { t: "อธิบายด้วยภาพ [ทีละขั้น]", key: "b1", sfx: "bit_blip@w:ทีละขั้น" },
    ]},
    { id: "end", start: 0, end: 1, chunks: [
      { t: "ปิดด้วยคำถามที่ชวนคิด [ต่อ]?", key: "c1", sfx: "bit_chime@w:ต่อ" },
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
// genhaha:54f65d2889b8
