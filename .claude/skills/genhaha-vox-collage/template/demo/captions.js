// Vox-collage demo "กาแฟไม่ได้ให้พลังงาน" (an original explainer; every fact is textbook: caffeine blocks adenosine receptors, sleep clears adenosine). One chunk = one SPOKEN line = one subtitle line.
// One shot = one picture, 3-5 s, 40-55 Thai characters. [คำ] = keyword: turns the theme accent colour when spoken (the brackets are not spoken). Numbers as Thai words.
// sfx cues: "pop@0.5" (seconds after the line starts) · "ding@w:คำ" (when that word is spoken) · names from `vox-collage sfx --list`. The picture is scene.js, which refers to lines by key: "@a1", "@a1:คำ", "@a1.end".
// This demo is drawn from CODE only (icons + paper): it renders with NO image key. For the real photo-in-paper look add cut-out photos (see SKILL.md "ต้องมีโมเดลรูป").
(function () {
  const SHOTS = [
    { id: "hook", start: 0, end: 4.0, chunks: [
      { t: "กาแฟ[ไม่ได้]เติมพลังงานให้คุณ มันแค่ปิดสัญญาณง่วง", key: "a1", pause: 0.3, sfx: ["whoosh@0.1", "pop@0.5", "ding@w:ไม่ได้"] },
    ]},
    { id: "awake", start: 4.0, end: 8.0, chunks: [
      { t: "ยิ่งตื่นนาน สมองยิ่งสะสมสาร[อะดีโนซีน]", key: "b1", pause: 0.3, sfx: ["pop@0.4", "tick@1.4", "tick@1.9", "tick@2.4"] },
    ]},
    { id: "bind", start: 8.0, end: 12.0, chunks: [
      { t: "มันเกาะตัวรับในสมอง แล้วสมองก็รู้ว่า[ง่วง]", key: "c1", pause: 0.3, sfx: ["pop@0.4", "blip@1.2", "blip@1.7", "blip@2.2"] },
    ]},
    { id: "swap", start: 12.0, end: 16.0, chunks: [
      { t: "[คาเฟอีน]หน้าตาคล้ายกัน เลยเข้าไปนั่งแทนที่", key: "d1", pause: 0.3, sfx: ["pop@0.4", "whoosh@1.0", "ding@2.6"] },
    ]},
    { id: "block", start: 16.0, end: 20.0, chunks: [
      { t: "ตัวรับที่ถูกบังไว้ ก็ส่งสัญญาณ[ง่วง]ไม่ได้", key: "e1", pause: 0.3, sfx: ["pop@0.3", "thud@1.2"] },
    ]},
    { id: "crash", start: 20.0, end: 24.0, chunks: [
      { t: "พอหมดฤทธิ์ ความง่วงที่สะสมไว้ก็[ถาโถม]กลับมา", key: "f1", pause: 0.3, sfx: ["whoosh@0.2", "boom@1.4", "pop@2.2"] },
    ]},
    { id: "sleep", start: 24.0, end: 28.0, chunks: [
      { t: "ที่ล้างอะดีโนซีนได้จริงคือการ[นอนหลับ]", key: "g1", pause: 0.4, sfx: ["pop@0.4", "sparkle@1.6", "chime@3.0"] },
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
        out.push({ shot: shot.id, key: c.key, text: c.t, sub: c.sub, emo: c.emo, sfx: c.sfx, pause: c.pause, start: t, end: t + d });
        t += d;
      });
    }
    return out;
  }
  const CAPTIONS = timeCaptions(SHOTS);
  const tts = typeof window !== "undefined" && window.TTS_TIMING;   // a voiced clip: the real spoken times (written by `voice`) replace the planned ones
  if (tts && tts.chunks && tts.chunks.length === CAPTIONS.length) CAPTIONS.forEach((c, i) => Object.assign(c, tts.chunks[i]));
  if (typeof module !== "undefined") module.exports = { SHOTS, CAPTIONS };
  else window.CAPTIONS = CAPTIONS;
})();
// genhaha:529e22854d2a
