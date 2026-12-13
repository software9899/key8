// Script by shot: ONE spoken line per shot, shot id = line key. Calm and short: 32–48 Thai characters a line (14.4 chars/s), pause: 0.6 before each line but the first → 3–5 s per picture.
// Numbers as Thai words here; digits go in SCENE beats[].line. SCENE refers to a line by its key: "@b2" (line start) · "@b2:คำ" (the moment that word is spoken) · "@b2.end".
// sfx cues (rare, this look is quiet): "name@0.2" · names from `hairline sfx --list`.   Beat sheet: the big thing starts small → day one is tiny → repeat → tired days, make it smaller → keep adding a step → steps stack → change you cannot date → start today.
(function () {
  const SHOTS = [
    { id: "b1", start: 0.0, end: 3.4, chunks: [{ t: "ทุกอย่างที่ใหญ่ เริ่มจากก้าวเล็กๆ ก้าวเดียว", key: "b1" }] },
    { id: "b2", start: 3.4, end: 6.8, chunks: [{ t: "วันแรก เราทำได้แค่นิดเดียว และนั่นก็พอแล้ว", key: "b2", pause: 0.6 }] },
    { id: "b3", start: 6.8, end: 10.2, chunks: [{ t: "วันต่อมา เราทำซ้ำอีกนิด ไม่ต้องรีบไปไหน", key: "b3", pause: 0.6 }] },
    { id: "b4", start: 10.2, end: 13.6, chunks: [{ t: "บางวันเหนื่อย เราก็แค่ทำให้เล็กลงอีกหน่อย", key: "b4", pause: 0.6 }] },
    { id: "b5", start: 13.6, end: 17.0, chunks: [{ t: "แต่เราไม่ปล่อยให้ขั้นนั้นว่าง เราวางอีกขั้น", key: "b5", pause: 0.6 }] },
    { id: "b6", start: 17.0, end: 20.4, chunks: [{ t: "ขั้นเล็กๆ ซ้อนกันทีละขั้น จนมองเห็นทางขึ้น", key: "b6", pause: 0.6 }] },
    { id: "b7", start: 20.4, end: 23.8, chunks: [{ t: "ไม่มีใครรู้ว่าวันไหนที่เปลี่ยนไป แต่มันเปลี่ยน", key: "b7", pause: 0.6 }] },
    { id: "b8", start: 23.8, end: 27.2, chunks: [{ t: "เริ่มขั้นแรกของวันนี้ แล้วพรุ่งนี้ค่อยว่ากัน", key: "b8", pause: 0.6 }] },
  ];

  function timeCaptions(shots) {
    const out = [];
    for (const shot of shots) {
      const weights = shot.chunks.map((c) => c.t.replace(/[\[\]\s]/g, "").length + 6), total = weights.reduce((a, b) => a + b, 0);
      let t = shot.start;
      shot.chunks.forEach((c, i) => { const d = ((shot.end - shot.start) * weights[i]) / total;
        out.push({ shot: shot.id, key: c.key, text: c.t, sub: c.sub, emo: c.emo, tag: c.tag, say: c.say, who: c.who, sfx: c.sfx, pause: c.pause, start: +t.toFixed(2), end: +(t + d).toFixed(2) }); t += d; });
    }
    return out;
  }

  const CAPTIONS = timeCaptions(SHOTS);
  const tts = typeof window !== "undefined" && window.TTS_TIMING;
  if (tts && tts.chunks.length === CAPTIONS.length) CAPTIONS.forEach((c, i) => Object.assign(c, tts.chunks[i]));
  if (typeof module !== "undefined" && module) module.exports = { SHOTS, CAPTIONS };
  else window.CAPTIONS = CAPTIONS;
})();
// genhaha:821d400e91b5
