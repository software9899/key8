// Script by shot. One chunk = one spoken line (SPOKEN Thai, numbers as Thai words). Each shot starts with its line; key = shot id.
// [word] in t = highlighted word in the subtitle strip. Shown phrases / digits go in scene.js lines.<key>:
//   cap: ["phrase", ["shown", "as spoken"]] · hi: ["highlight word"].
// Demo: "ถ้าดวงจันทร์เป็นที่เที่ยว" — a travel-poster series about the Moon. Facts: NASA Moon Fact Sheet (distance, gravity, synodic
// period, atmosphere) + NASA Apollo 11 mission page (dates, quote); see the demo project's SOURCES.md.
(function () {
  const SHOTS = [
    { id: "s1", start: 0, end: 4.0, chunks: [{ t: "ถ้า[ดวงจันทร์]เป็นที่เที่ยว โปสเตอร์จะเป็นแบบนี้", key: "s1" }] },
    { id: "s2", start: 4.0, end: 8.2, chunks: [{ t: "ห่างจากโลกเฉลี่ย สามแสนแปดหมื่นสี่พันกิโลเมตร", key: "s2" }] },
    { id: "s3", start: 8.2, end: 12.0, chunks: [{ t: "แรงโน้มถ่วงเหลือราวหนึ่งในหกของโลก ตัวเบาลงเยอะเลย", key: "s3" }] },
    { id: "s4", start: 12.0, end: 16.4, chunks: [{ t: "อะพอลโลสิบเอ็ด ออกเดินทางสิบหก ลงจอดยี่สิบกรกฎา", key: "s4" }] },
    { id: "s5", start: 16.4, end: 20.4, chunks: [{ t: "ก้าวเล็กๆ ของคนหนึ่งคน คือ[ก้าวใหญ่]ของมนุษยชาติ", key: "s5" }] },
    { id: "s6", start: 20.4, end: 24.6, chunks: [{ t: "ไม่มีอากาศ ฟ้าดำแม้กลางวัน หนึ่งวันยาวเกือบเดือน", key: "s6" }] },
    { id: "s7", start: 24.6, end: 28.4, chunks: [{ t: "ตั๋วยังไม่เปิดขาย ระหว่างรอ เก็บ[โปสเตอร์]ไว้ก่อนนะ", key: "s7" }] },
  ];

  function timeCaptions(shots) {
    const out = [];
    for (const shot of shots) {
      const weights = shot.chunks.map((c) => c.t.replace(/[\[\]\s]/g, "").length + 6);
      const total = weights.reduce((a, b) => a + b, 0);
      let t = shot.start;
      shot.chunks.forEach((c, i) => {
        const d = ((shot.end - shot.start) * weights[i]) / total;
        const hi = [...c.t.matchAll(/\[([^\]]+)\]/g)].map((m) => m[1]);
        out.push({ shot: shot.id, key: c.key, text: c.t, cap: c.cap, hi: c.hi || hi, say: c.say, pause: c.pause, start: +t.toFixed(2), end: +(t + d).toFixed(2) });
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
// genhaha:5a664efb1cf8
