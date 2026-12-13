// Demo script "ข้อความจากเบอร์ตัวเอง" (an invented ghost micro-story) — one chunk = one spoken line = one voice line. Write the SPOKEN text (numbers as Thai words: "หนึ่งเปอร์เซ็นต์").
// Every word drawn in index.html SCENES must be a substring of the chunk it is tied to (key). Scenes >= 2.5 s. `kinetic voice` speaks ~14.4 Thai characters per second and retimes the sections.
// Per line: key · t (shown in the .srt and spoken) · say (spoken text if different) · pause (s of silence before the line) · sfx ("slam" | "pop@w:อย่า" | [..]; names: kinetic sfx --list).
// HOOK RULE: the first scene is 3-4 SHORT lines (a slam every ~1.2 s), never two long ones.
(function () {
  const SHOTS = [
    { id: "hook", start: 0.3, end: 5.0, chunks: [
      { t: "ตีสาม", key: "a1", sfx: "slam" },
      { t: "มือถือสั่น", key: "a2", sfx: "slam@w:สั่น" },
      { t: "ข้อความเข้ามา", key: "a3" },
      { t: "จากเบอร์ของคุณเอง", key: "a4", pause: 0.3, sfx: "heartbeat@0.2" },
    ]},
    { id: "room", start: 5.0, end: 9.0, chunks: [
      { t: "ห้องมืดสนิท ไม่มีเสียงอะไรเลย", key: "r1" },
      { t: "ไม่มีใครอยู่กับคุณ แต่รู้สึกว่ามีคนมองอยู่", key: "r2", sfx: "creak@0.1" },
    ]},
    { id: "batt", start: 9.0, end: 14.0, chunks: [
      { t: "แบตเตอรี่ของคุณ เหลือเพียง หนึ่งเปอร์เซ็นต์", key: "b1", sfx: "riser@w:เหลือเพียง" },
      { t: "และลดลงทุกวินาที", key: "b2" },
    ]},
    { id: "msgs", start: 14.0, end: 24.0, chunks: [
      { t: "ข้อความแรก อย่าเปิดไฟ", key: "c1", sfx: "pop@w:อย่า" },
      { t: "ข้อความที่สอง อย่าหันหลัง", key: "c2", sfx: "pop@w:อย่า" },
      { t: "ข้อความที่สาม ฉันอยู่ใต้", key: "c3", pause: 0.3, sfx: ["horror_hit@w:ฉันอยู่ใต้", "whisper@w:ฉันอยู่ใต้"] },
    ]},
    { id: "twist", start: 24.0, end: 31.0, chunks: [
      { t: "แล้วจอก็ดับ เพราะแบตหมดพอดี", key: "e1", sfx: "boom@w:ดับ" },
      { t: "แต่ข้อความสุดท้าย ยังส่งมาไม่ครบ", key: "e2", pause: 0.4, sfx: "heartbeat@0.1" },
    ]},
    { id: "end", start: 31.0, end: 35.0, chunks: [
      { t: "ใต้อะไรกันนะ", key: "f1", pause: 0.5, sfx: "whisper@0.4" },
      { t: "ลองเดาดูสิ แล้วอย่าหันไปมอง", key: "f2", pause: 0.3 },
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
        out.push({ shot: shot.id, key: c.key, text: c.t, sub: c.sub, say: c.say, voice: c.voice, sfx: c.sfx, pause: c.pause, start: +t.toFixed(2), end: +(t + d).toFixed(2) });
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
// genhaha:59e457919da0
