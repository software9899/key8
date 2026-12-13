// diorama-3d captions: the SPOKEN Thai script, one line (or more) per shot; shot ids match scene.js. Numbers as Thai words. 3–5 s per shot.
// [word] = accent colour in the subtitle. scene.js can anchor times to a spoken word: "@k1:ตูม" (the voice step gives word timings).
// Example story (fiction, nothing to fact-check): a neighbourhood cannonball contest at the pool.
(function () {
  const SHOTS = [
    { id: "hook", start: 0.3, end: 3.9, chunks: [{ t: "ศึก[กระโดดตูม] ชิงแชมป์สระหมู่บ้าน เริ่มแล้ว!", key: "h1", emo: "excited" }] },
    { id: "kid", start: 3.9, end: 7.4, chunks: [{ t: "น้องเล็กขึ้นก่อน ตูม! น้ำกระเด็น[นิดเดียว]", key: "k1", emo: "playful" }] },
    { id: "uncle", start: 7.4, end: 11.2, chunks: [{ t: "ลุงต้นวิ่งเต็มสปีด แล้วกระโดด[ตูม]สุดแรง", key: "u1", emo: "excited" }] },
    { id: "judges", start: 11.2, end: 15.4, chunks: [{ t: "น้ำสาดกรรมการเปียกทั้งแถว แต่ยังชูป้ายให้[สิบเต็ม]", key: "j1", emo: "amused" }] },
    { id: "twist", start: 15.4, end: 20.5, chunks: [{ t: "สุดท้ายแชมป์ตกเป็นของ[เป็ดยาง] ที่ลอยนิ่งๆ ไม่ต้องกระโดดเลย", key: "t1", emo: "deadpan" }] },
  ];
  function timeCaptions(shots) {
    const out = [];
    for (const shot of shots) {
      const weights = shot.chunks.map((c) => c.t.replace(/[\[\]\s]/g, "").length + 6), total = weights.reduce((a, b) => a + b, 0);
      let t = shot.start;
      shot.chunks.forEach((c, i) => { const d = ((shot.end - shot.start) * weights[i]) / total; out.push({ shot: shot.id, key: c.key, text: c.t, sub: c.sub, emo: c.emo, say: c.say, sfx: c.sfx, pause: c.pause, start: +t.toFixed(2), end: +(t + d).toFixed(2) }); t += d; });
    }
    return out;
  }
  const CAPTIONS = timeCaptions(SHOTS);
  const tts = typeof window !== "undefined" && window.TTS_TIMING;
  if (tts && tts.chunks.length === CAPTIONS.length) CAPTIONS.forEach((c, i) => Object.assign(c, tts.chunks[i]));
  if (typeof module !== "undefined") module.exports = { SHOTS, CAPTIONS };
  else window.CAPTIONS = CAPTIONS;
})();
// genhaha:75737766697d
