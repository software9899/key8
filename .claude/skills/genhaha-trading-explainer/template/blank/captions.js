// Script by shot (ONE idea per shot). One chunk = one spoken line; scene.js refers to a line by its key ("b1+0.4" = 0.4 s after line b1 starts,
// "b1.said" = when its voice ends). t = subtitle ([word] = accent colour, {words} = never line-broken); say = SPOKEN text (numbers as Thai words);
// pause = extra silence (s) BEFORE the line. Education only: explain how something works; never a signal, a price target or a profit promise.
(function () {
  const SHOTS = [
    { id: "s0", chunks: [
      { key: "a1", t: "[แนวรับ] คืออะไร", say: "แนวรับ คืออะไร" },
      { key: "a2", t: "ระดับราคาที่{เคยมีแรงซื้อพยุงไว้}", say: "คือระดับราคาที่เคยมีแรงซื้อพยุงไว้" } ] },
    { id: "s1", chunks: [
      { key: "b1", t: "บนกราฟ ลากเส้นที่[จุดต่ำซ้ำ ๆ]", say: "บนกราฟ เราลากเส้นที่จุดต่ำซ้ำ ๆ" },
      { key: "b2", t: "เป็นแค่[เครื่องมือช่วยดู] {ไม่ได้บอกอนาคต}", say: "แต่เป็นแค่เครื่องมือช่วยดู ไม่ได้บอกอนาคต" } ] },
  ];
  function timeCaptions(shots) {
    const out = []; let t = 0.3;
    shots.forEach((shot, si) => { if (si) t += 0.7;
      shot.chunks.forEach((c, i) => { if (i) t += 0.45; t += c.pause || 0; const d = [...(c.say || c.t).replace(/[\[\]{}\s]/g, "")].length / 11;
        out.push({ shot: shot.id, key: c.key, text: c.t, say: c.say, pause: c.pause, start: +t.toFixed(2), end: +(t + d).toFixed(2), said: +(t + d).toFixed(2) }); t += d; }); });
    return out;
  }
  const CAPTIONS = timeCaptions(SHOTS);
  const tts = typeof window !== "undefined" && window.TTS_TIMING;
  if (tts && tts.chunks.length === CAPTIONS.length) CAPTIONS.forEach((c, i) => Object.assign(c, tts.chunks[i]));
  if (typeof module !== "undefined") module.exports = { SHOTS, CAPTIONS };
  else window.CAPTIONS = CAPTIONS;
})();
// genhaha:9a081f76eea2
