// Blank rubber-hose skeleton — one narrator, two shots. Script by shot.
//   t     subtitle text = what is spoken (numbers as Thai words); [brackets] = accent words (yellow)
//   key   unique id, used in index.html: at("h1") line start, end("h1"), atW("h1", "word") when a word is spoken, hero.say("b1") lip-sync
//   say   (optional) what the voice reads if it differs from t     pause (optional) extra silence before the line, seconds
//   sfx   (optional) cartoon sounds: "bonk@w:<word>" | "swish@0.5" (s after line start) | ["a", "b@w:…"]   (`rubberhose sfx --list`)
// One chunk = one subtitle = one voice line (≤ ~40 Thai characters). A shot = one idea, ≥ 3 s on screen.
// `voice` rewrites every start/end from the real voice; the numbers below are only placeholders.
(function () {
  const SHOTS = [
    { id: "hook", start: 0, end: 5.0, chunks: [
      { t: "พิมพ์ประโยคเปิดเรื่องตรงนี้", key: "h1" },
      { t: "แล้วตามด้วย[ปัญหา]ของตัวเอก", key: "h2", sfx: "boing@w:ปัญหา" },
    ]},
    { id: "body", start: 5.0, end: 11.0, chunks: [
      { t: "ประโยคที่สามที่ตัวเอกพูดเอง", key: "b1" },
      { t: "และปิดท้ายแบบเป็นธรรมชาติ", key: "b2" },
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
        out.push({ shot: shot.id, key: c.key, text: c.t, say: c.say, who: c.who, voice: c.voice, sfx: c.sfx, pause: c.pause, start: +t.toFixed(2), end: +(t + d).toFixed(2) });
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
// genhaha:71f0edee535c
