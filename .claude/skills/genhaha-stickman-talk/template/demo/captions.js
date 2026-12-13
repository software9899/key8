// Script by shot. One chunk = one subtitle = one voice line (a shot = one set / camera idea, 3–9 s, 1–3 chunks).
//   t     subtitle text = what is spoken (numbers as Thai words); [brackets] = accent words (yellow)
//   key   unique id, used in index.html: kid.say("a1") (mouth + hands), at("a1") line start, end("a1"), atW("a1", "word") when a word is spoken
//   who   dialogue: the speaker id = the character variable in index.html (who: "kid" → kid.say(key)); every id is in video.json → speakers
//   say   (optional) what the voice reads if it differs from t     sfx  (optional) "pop@w:<word>" | "whoosh@-0.15" | ["a", "b@w:…"]
//   pause (optional) extra silence before the line, seconds
// `voice` rewrites every start/end from the real voice; the numbers below are only placeholders.
(function () {
  const SHOTS = [
    { id: "ask", start: 0, end: 4.6, chunks: [
      { t: "ลุงคะ น้ำผึ้งที่บ้านหนูเปิดมาสามปีแล้ว ยังกินได้อยู่ไหม", key: "a1", who: "kid" },
    ]},
    { id: "never", start: 4.6, end: 9.0, chunks: [
      { t: "ได้สิ น้ำผึ้งน่ะ [ไม่มีวันเสีย]", key: "n1", who: "prof", sfx: "pop@w:ไม่มีวัน" },
      { t: "ไม่มีวันเลยเหรอ", key: "n2", who: "kid" },
    ]},
    { id: "tomb", start: 9.0, end: 16.0, chunks: [
      { t: "นักโบราณคดีเจอน้ำผึ้งในสุสานอียิปต์", key: "t1", who: "prof", sfx: "whoosh@-0.15" },
      { t: "อายุ[สามพันปี] ว่ากันว่ายังกินได้", key: "t1b", who: "prof" },
      { t: "สามพันปี! ของหนูสามปียังไม่กล้ากินเลย", key: "t2", who: "kid" },
    ]},
    { id: "why", start: 16.0, end: 21.5, chunks: [
      { t: "แล้วทำไมมันไม่บูด", key: "w1", who: "kid" },
      { t: "เพราะมี[น้ำน้อยมาก] เชื้อโรคเลยอยู่ไม่ได้", key: "w2", who: "prof", sfx: "whoosh@-0.15" },
    ]},
    { id: "baby", start: 21.5, end: 26.0, chunks: [
      { t: "แต่เด็กอายุ[ไม่ถึงหนึ่งขวบ] ห้ามกินนะ", key: "b1", who: "prof", sfx: ["whoosh@-0.15", "pop@w:ห้ามกิน"] },
      { t: "หนูสามสิบแล้วค่ะ", key: "b2", who: "kid" },
    ]},
    { id: "end", start: 26.0, end: 31.0, chunks: [
      { t: "งั้นกินเลย", key: "e1", who: "prof" },
      { t: "อร่อยที่สุดในโลก ขอบคุณค่ะลุง", key: "e2", who: "kid", sfx: "ding@0.2" },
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
  if (tts && tts.chunks && tts.chunks.length === CAPTIONS.length) CAPTIONS.forEach((c, i) => Object.assign(c, tts.chunks[i]));
  if (typeof module !== "undefined") module.exports = { SHOTS, CAPTIONS };
  else window.CAPTIONS = CAPTIONS;
})();
// genhaha:a4065275ab64
