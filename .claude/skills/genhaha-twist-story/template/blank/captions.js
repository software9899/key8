// Blank 2-shot skeleton. One chunk = one spoken line = one subtitle line. One shot = one picture, 3-5 s, 40-55 Thai characters (14.4 chars/s after `twist-story voice`). Numbers as Thai words. Unique key per line.
// [คำ] = keyword: white, turns GOLD when it is spoken · sfx cues: "horror_hit@w:คำ" · "heartbeat@0.2" · names from `twist-story sfx --list`.

(function () {
  const SHOTS = [
    { id: "hook", start: 0, end: 5, chunks: [
      { t: "ตีสองสิบสาม ฝนอยู่บ้าน[คนเดียว]", key: "h1", pause: 0.3 },
      { t: "แล้วโทรศัพท์ก็สั่นขึ้นมา", key: "h2", pause: 0.4 },
    ]},
    { id: "next", start: 5, end: 10, chunks: [
      { t: "ชื่อที่ขึ้นหน้าจอ คือ[ชื่อของเธอเอง]", key: "n1", pause: 0.3 },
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
// genhaha:2af91b8c41e8
