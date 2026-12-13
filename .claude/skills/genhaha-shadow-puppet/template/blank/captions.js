// Script by shot. One chunk = one spoken line = one karaoke subtitle; the SPOKEN Thai goes here (numbers as Thai words).
// Spaces inside a line are phrase breaks: a phrase is never cut across two subtitle rows, the spoken word lights up. Keep a line <= ~22 Thai characters (max 2 rows).
// Shots >= 2.5 s each: `shadow-puppet voice` speaks about 14.4 Thai characters per second and retimes the shots to the voice.
// Per line: key (used by "@key" / "@key:word" / "@key.end" in the SCENE), t (shown + spoken), say (spoken text if different), pause (s of silence before), sfx ("boom" | "pop@w:word"; names: shadow-puppet sfx --list).
(function () {
  const SHOTS = [
    { id: "intro", start: 0, end: 4, chunks: [
      { t: "เริ่มเรื่อง ตรงนี้", key: "a1" },
    ]},
    { id: "end", start: 4, end: 8, chunks: [
      { t: "จบเรื่อง ตรงนี้", key: "b1" },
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
        out.push({ shot: shot.id, key: c.key, text: c.t, sub: c.sub, emo: c.emo, tag: c.tag, say: c.say, who: c.who, pose: c.pose, face: c.face, act: c.act, sfx: c.sfx, pause: c.pause, start: +t.toFixed(2), end: +(t + d).toFixed(2) });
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
// genhaha:e7c3f6f7c9d4
