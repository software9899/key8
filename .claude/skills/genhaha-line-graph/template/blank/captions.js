// line-graph script (blank 3-shot skeleton). One SHOT = one beat of the chart: while that shot is spoken the line draws to the milestone named in scene.js `beats`.
// t   = SPOKEN Thai (numbers and years as Thai words) - this is what the voice reads, and what "@key:word" anchors search.
// sub = the on-screen caption (digits, %, "\n" for a 2nd line, max 2 lines x ~34 Thai characters). Falls back to t.
// 3-5 s per shot (35-60 spoken characters at 14.4 chars/s), 3-7 shots. Unique key per line. After editing: line-graph sync -> voice -> check.
// sfx: the soft landing pop comes from scene.js sfx.land; line cues: "pop@w:word" / "tick@0.3" (names: line-graph sfx --list).
(function () {
  const SHOTS = [
    { id: "s1", start: 0, end: 4.0, chunks: [
      { t: "ปีสองพันยี่สิบ ร้านเรามีลูกค้าแค่สิบสองคนต่อวัน", sub: "ปี 2020 ร้านเรามีลูกค้า\nแค่ 12 คนต่อวัน", key: "a1" },
    ]},
    { id: "s2", start: 4.0, end: 8.0, chunks: [
      { t: "สองปีต่อมา ขยับขึ้นเป็นสี่สิบคน", sub: "สองปีต่อมา ขยับเป็น 40 คน", key: "a2" },
    ]},
    { id: "s3", start: 8.0, end: 12.0, chunks: [
      { t: "ปีนี้ เก้าสิบห้าคนต่อวันแล้ว", sub: "ปีนี้ 95 คนต่อวันแล้ว", key: "a3" },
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
// genhaha:8a12695c43f7
