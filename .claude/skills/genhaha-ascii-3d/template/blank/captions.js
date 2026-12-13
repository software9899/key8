// Script by shot (ascii-3d). One chunk = one spoken line. `t` is the SPOKEN Thai (numbers as Thai words); the text shown on screen can differ: SCENE.lines.<key>.cap.
// One shot = one line = one picture, 3-5 s, 30-60 Thai characters (14.4 chars/s after `ascii-3d voice`). Unique `key` per line: scene.js points at it with "@key", "@key:word", "@key.end".
// sfx cues: "bit_zap@w:word" fires when that word is spoken · "riser@0" at the line start. Names: `ascii-3d sfx --list`.
// Silent film: set SHOTS = [] and give every shot in scene.js a `dur`, video.json mode "silent", then `ascii-3d sync --silent`.
// Beat sheet: hook with the surprising thing -> what it means -> the twist. Replace both lines with your own story.
(function () {
  const SHOTS = [
    { id: "s1", start: 0, end: 4.0, chunks: [{ t: "ลองเขียนเรื่องของคุณตรงนี้ ให้เป็นประโยคสั้นๆ", key: "s1" }] },
    { id: "s2", start: 4.0, end: 8.0, chunks: [{ t: "แล้วบอกว่าภาพ ควรเคลื่อนไหวอย่างไร", key: "s2" }] },
  ];

  function timeCaptions(shots) {
    const out = [];
    for (const shot of shots) {
      const weights = shot.chunks.map((c) => c.t.replace(/[\[\]\s]/g, "").length + 6);
      const total = weights.reduce((a, b) => a + b, 0);
      let t = shot.start;
      shot.chunks.forEach((c, i) => {
        const d = ((shot.end - shot.start) * weights[i]) / total;
        out.push({ shot: shot.id, key: c.key, text: c.t, cap: c.cap, en: c.en, hi: c.hi, alert: c.alert, emo: c.emo, say: c.say, sfx: c.sfx, pause: c.pause, start: +t.toFixed(2), end: +(t + d).toFixed(2) });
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
// genhaha:7522acb5ce63
