// Ukiyoe — script by shot: one chunk = one spoken line = one karaoke line (SPOKEN Thai here; numbers as Thai words).
// Calm journey pace: a line <= ~22 visible Thai characters (two subtitle rows at most), shots 3-5 s, `ukiyoe voice --rate 11` is a good storyteller speed.
// Per line: key (the SCENE refers to it: "@key", "@key:word", "@key.end"), t (shown + spoken, [brackets] = accent colour), say (spoken text if different), pause (s before),
// sfx ("pop@w:word" | [..]; names: ukiyoe sfx --list).  Facts: only what you are sure of; temples, monks and festivals are drawn plainly and respectfully.
(function () {
  const SHOTS = [
    { id: "dawn", start: 0, end: 4.5, chunks: [
      { t: "ก่อนฟ้าสาง นักเดินทางออกเดิน", key: "a1", pause: 0.4 },
      { t: "ท่ามกลางหิมะโปรยปราย", key: "a2" },
    ]},
    { id: "river", start: 4.5, end: 7.6, chunks: [
      { t: "ฝนโปรยลงมา", key: "b1", sfx: "rain_bed@0.3" },
      { t: "เรือหางยาวพาข้ามน้ำ", key: "b2" },
    ]},
    { id: "wave", start: 7.6, end: 11.3, chunks: [
      { t: "คลื่นลูกใหญ่ม้วนสูง", key: "c1" },
      { t: "เรือเล็กยังลอยต่อไป", key: "c2" },
    ]},
    { id: "temple", start: 11.3, end: 14.5, chunks: [
      { t: "ถึงวัดริมน้ำ", key: "d1", sfx: "chime@0.2" },
      { t: "พระท่านยิ้มและชี้ทาง", key: "d2" },
    ]},
    { id: "night", start: 14.5, end: 18.6, chunks: [
      { t: "ค่ำนั้น กระทงลอยเต็มสายน้ำ", key: "e1" },
      { t: "โคมลอยเต็มท้องฟ้า", key: "e2", sfx: "sparkle@w:โคม" },
    ]},
    { id: "end", start: 18.6, end: 22.4, chunks: [
      { t: "รุ่งเช้า นักเดินทางก็ยิ้ม", key: "f1" },
      { t: "ภูเขาอยู่ข้างหลังแล้ว", key: "f2" },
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
        out.push({ shot: shot.id, key: c.key, text: c.t, sub: c.sub, emo: c.emo, tag: c.tag, say: c.say, who: c.who, voice: c.voice, sfx: c.sfx, pause: c.pause, start: +t.toFixed(2), end: +(t + d).toFixed(2) });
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
// genhaha:ced9e30192bd
