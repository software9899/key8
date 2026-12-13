// Script by shot. One chunk = one spoken line = one voice line; write the SPOKEN text (numbers as words). Scenes >= 2.5 s; the first scene is 3-4 SHORT lines.
// Every word drawn in index.html SCENES must be a substring of the chunk it is tied to (key). Per line: key, t, say, pause (s), sfx ("slam" | "pop@w:word"; kinetic sfx --list).
(function () {
  const SHOTS = [
    { id: "hook", start: 0.3, end: 4.5, chunks: [
      { t: "เรื่องที่ไม่ควรลืม", key: "a1", sfx: "slam" },
      { t: "ตัวอักษร ขยับตามเสียง", key: "a2" },
      { t: "ทุกคำ ตรงเวลา", key: "a3" },
    ]},
    { id: "punch", start: 4.5, end: 8.5, chunks: [
      { t: "ประโยคเด็ดต้องตบให้แรง และต้องตรงกับเสียง", key: "p1", sfx: "slam@w:ตบให้แรง" },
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
        out.push({ shot: shot.id, key: c.key, text: c.t, sub: c.sub, say: c.say, voice: c.voice, sfx: c.sfx, pause: c.pause, start: +t.toFixed(2), end: +(t + d).toFixed(2) });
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
// genhaha:59e457919da0
