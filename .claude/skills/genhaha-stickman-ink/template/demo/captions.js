// Script by shot. One chunk = one subtitle = one voice line (a shot = one gag beat / camera idea, 3–9 s, 1–3 chunks). Keep each line ≤ ~40 Thai characters: the subtitle under the feet has room for 2 rows.
//   t     subtitle text = what is spoken (numbers as Thai words); [brackets] = accent words (yellow)
//   key   unique id, used in index.html: at("a1") line start, end("a1"), atW("a1", "word") the moment a word is spoken (gags land on words)
//   who   (optional) only when a character speaks: the speaker id = the character variable (who: "man" → man.say(key)) + video.json → speakers.
//         The demo is one narrator: no who, nobody's mouth moves; a character that talks on screen uses X.say(key).
//   say   (optional) what the voice reads if it differs from t     sfx  (optional) "pop@w:<word>" | "whoosh@-0.15" | ["a", "b@w:…"]
//   pause (optional) extra silence before the line, seconds
// `voice` rewrites every start/end from the real voice; the numbers below are only placeholders.
(function () {
  const SHOTS = [
    { id: "walk", start: 0, end: 4.0, chunks: [
      { t: "ชายคนนี้แค่อยากเดินมาทิ้งขยะ ลง[ถังขยะ]ธรรมดาๆ", key: "a1" },
    ]},
    { id: "peek", start: 4.0, end: 9.5, chunks: [
      { t: "แต่มีอะไรบางอย่าง [โผล่ออกมา]จากถัง", key: "p1", sfx: "pop@w:โผล่ออก" },
      { t: "ตัวดำๆ กลมๆ ตาโตเท่า[ไข่ดาว]", key: "p2", sfx: "pop@0.1" },
    ]},
    { id: "push", start: 9.5, end: 13.0, chunks: [
      { t: "เขากดมันกลับลงไปในถัง", key: "q1", sfx: "tick@w:กดมัน" },
      { t: "แต่มันก็[โผล่ขึ้นมา]อีกจนได้", key: "q2", sfx: "pop@w:โผล่ขึ้น" },
    ]},
    { id: "loop", start: 13.0, end: 20.0, chunks: [
      { t: "กดอีกที โผล่อีกที กดอีก โผล่อีก", key: "r1" },
      { t: "ผ่านไปสิบรอบ มันดูเหมือนจะ[สนุก]กว่าเขาอีก", key: "r2" },
    ]},
    { id: "rage", start: 20.0, end: 24.0, chunks: [
      { t: "จนเขา[โมโหสุดขีด] เอื้อมมือคว้าตัวมันขึ้นมา", key: "s1", sfx: "whoosh@w:คว้า" },
    ]},
    { id: "gift", start: 24.0, end: 31.0, chunks: [
      { t: "แต่มันกลับยื่น[ดอกไม้]ที่ทำจากขยะให้เขา", key: "g1", pause: 0.4, sfx: "ding@w:ดอกไม้" },
      { t: "ตั้งแต่นั้นมา เขาทิ้งขยะลงถังทุกวัน", key: "g2" },
      { t: "เพราะมี[เพื่อน]อยู่ข้างใน", key: "g3", sfx: "chime@0.3" },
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
// genhaha:381a7fa71147
