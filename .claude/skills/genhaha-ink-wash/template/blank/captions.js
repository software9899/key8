// Script by shot. One chunk = one spoken line (SPOKEN Thai, numbers as Thai words, 35-60 characters, ≤ ~11 characters/second for a calm voice).
// Key = the shot id in scene.js. [word] = stressed in the subtitle. Shown phrases / digits go in scene.js lines.<key>.
(function () {
  const SHOTS = [
    { id: "s1", start: 0, end: 4, chunks: [{ t: "ภูเขาในหมอกยามเช้า ยืนนิ่ง[สงบ]", key: "s1" }] },
    { id: "s2", start: 4, end: 8, chunks: [{ t: "สายน้ำเล็กๆ ไหลผ่านไป[ช้าๆ]", key: "s2" }] },
  ];
  function timeCaptions(shots) {
    const out = [];
    for (const shot of shots) {
      const weights = shot.chunks.map((c) => c.t.replace(/[\[\]\s]/g, "").length + 6), total = weights.reduce((a, b) => a + b, 0);
      let t = shot.start;
      shot.chunks.forEach((c, i) => { const d = ((shot.end - shot.start) * weights[i]) / total; out.push({ shot: shot.id, key: c.key, text: c.t, cap: c.cap, hi: (c.t.match(/\[([^\]]+)\]/g) || []).map((m) => m.slice(1, -1)), say: c.say, pause: c.pause, start: +t.toFixed(2), end: +(t + d).toFixed(2) }); t += d; });
    }
    return out;
  }
  const CAPTIONS = timeCaptions(SHOTS);
  const tts = typeof window !== "undefined" && window.TTS_TIMING;
  if (tts && tts.chunks && tts.chunks.length === CAPTIONS.length) CAPTIONS.forEach((c, i) => Object.assign(c, tts.chunks[i]));
  if (typeof module !== "undefined") module.exports = { SHOTS, CAPTIONS };
  else window.CAPTIONS = CAPTIONS;
})();
// genhaha:a2da8ea518bc
