// Script by shot (route-3d). One chunk = one spoken line = one karaoke subtitle. Spaces inside a line split it into phrases that stay whole. [word] = accent colour.
// One shot = one line = one camera angle, 3-5 s, 35-55 Thai characters (14.4 chars/s after `route-3d voice`). Put numbers as Thai words in `say`. Unique key per line.
// SCENE refers to a line by its key: "@b1" (line start) · "@b1:ถึง" (the moment that word is spoken) · "@b1.end"; shots by "#id".
// sfx cues: "pop@0" on the line where a pin lands · "ding@w:word" on a twist · "whoosh@0" on a whip — names from `route-3d sfx --list`.
// Beat sheet: hook -> the trip -> arrival + question. Replace both lines with your own story.
(function () {
  const SHOTS = [
    { id: "intro", start: 0, end: 4, chunks: [
      { t: "จากบ้านไปคาเฟ่ เดินแค่แปดนาที", key: "a1" },
    ]},
    { id: "more", start: 4, end: 8, chunks: [
      { t: "[ถึงแล้ว!] คุณเดินไปไหนบ่อยที่สุด", key: "b1" },
    ]},
  ];

  function timeCaptions(shots) {
    const out = [];
    for (const shot of shots) {
      const weights = shot.chunks.map((c) => (c.say || c.t).replace(/[\[\]\s]/g, "").length + 6);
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
// genhaha:24ef824db524
