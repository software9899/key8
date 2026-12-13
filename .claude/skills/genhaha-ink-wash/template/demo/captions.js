// Script by shot. One chunk = one spoken line (SPOKEN Thai, numbers as Thai words). Key = the shot id in scene.js. [word] = stressed in the subtitle.
// Shown phrases / digits go in scene.js lines.<key>: cap: ["phrase", ["shown", "as spoken"]] · hi: ["bold word"].
// Demo: "ไผ่ หญ้าที่โตเร็วที่สุด" — calm, few words (≤ ~11 Thai chars/s). Facts + sources: references/ink-wash-craft.md.
(function () {
  const SHOTS = [
    { id: "s1", start: 0, end: 3.4, chunks: [{ t: "หุบเขาในหมอก [ไผ่]ยืนนิ่งอย่างสงบ", key: "s1" }] },
    { id: "s2", start: 3.4, end: 6.8, chunks: [{ t: "แต่ไผ่ไม่ใช่ต้นไม้ มันคือพืชใน[วงศ์หญ้า]", key: "s2" }] },
    { id: "s3", start: 6.8, end: 10.4, chunks: [{ t: "บางชนิดโตได้วันละเก้าสิบเอ็ดเซนติเมตร", key: "s3" }] },
    { id: "s4", start: 10.4, end: 13.8, chunks: [{ t: "หนึ่งสัปดาห์ อาจสูงขึ้นกว่าหกเมตร", key: "s4" }] },
    { id: "s5", start: 13.8, end: 17.4, chunks: [{ t: "บางชนิดรอถึงร้อยยี่สิบปี กว่าจะออกดอก", key: "s5" }] },
    { id: "s6", start: 17.4, end: 20.8, chunks: [{ t: "หลายชนิด[บานพร้อมกัน]ทั้งป่า แล้วตายลง", key: "s6" }] },
    { id: "s7", start: 20.8, end: 23.8, chunks: [{ t: "ลมแรงแค่ไหน ไผ่ก็เพียง[โอนตาม]", key: "s7" }] },
    { id: "s8", start: 23.8, end: 28.0, chunks: [{ t: "เติบโตอย่างเงียบงัน แต่[ไม่หยุด]", key: "s8" }] },
  ];
  function timeCaptions(shots) {
    const out = [];
    for (const shot of shots) {
      const weights = shot.chunks.map((c) => c.t.replace(/[\[\]\s]/g, "").length + 6), total = weights.reduce((a, b) => a + b, 0);
      let t = shot.start;
      shot.chunks.forEach((c, i) => { const d = ((shot.end - shot.start) * weights[i]) / total; out.push({ shot: shot.id, key: c.key, text: c.t, cap: c.cap, hi: (c.t.match(/\[([^\]]+)\]/g) || []).map((m) => m.slice(1, -1)), say: c.say, pause: c.pause, start: +t.toFixed(2), end: +(t + d).toFixed(2) }); t += d; });
    }
    return out;
  }
  const CAPTIONS = timeCaptions(SHOTS);
  const tts = typeof window !== "undefined" && window.TTS_TIMING;
  if (tts && tts.chunks && tts.chunks.length === CAPTIONS.length) CAPTIONS.forEach((c, i) => Object.assign(c, tts.chunks[i]));
  if (typeof module !== "undefined") module.exports = { SHOTS, CAPTIONS };
  else window.CAPTIONS = CAPTIONS;
})();
// genhaha:a2da8ea518bc
