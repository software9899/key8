// Script by shot (ONE idea per shot). One chunk = one spoken line; scene.js refers to a line by its key ("e2+0.4" = 0.4 s after
// line e2 starts, "e2.said" = when its voice ends). t = subtitle ([word] = accent colour, {words} = never line-broken); say = SPOKEN
// text (numbers as Thai words); pause = extra silence (s) BEFORE the line (quiz think time / pause-for-thought).
// Rule: the subtitle is a short version of the spoken line (same facts, same numbers) and the screen shows it at that second.
// Every price / P&L here is hypothetical (ข้อมูลจำลอง). Facts + sources: references/trading-explainer-craft.md (Facts).
(function () {
  const SHOTS = [
    { id: "s0", chunks: [
      { key: "h1", t: "[ชอร์ต] = เปิดสถานะ {ที่กำไรเมื่อ[ราคาลง]}", say: "ชอร์ต คือเปิดสถานะที่กำไรเมื่อราคาลง" } ] },
    { id: "s1", chunks: [
      { key: "e1", t: "สมมติ[ชอร์ต]ที่ 64,200", say: "สมมติชอร์ตที่หกหมื่นสี่พันสองร้อย" },
      { key: "e2", t: "ราคาลง 1,000 → [กำไร 100 ดอลลาร์]", say: "ราคาลงพัน ได้กำไรร้อยดอลลาร์" } ] },
    { id: "s2", chunks: [
      { key: "i1", t: "แต่[ข่าวแรง] {อาจทำให้ราคาพุ่งสวน}", say: "แต่ข่าวแรง อาจทำให้ราคาพุ่งสวน" } ] },
    { id: "s3", chunks: [
      { key: "k1", t: "เลเวอเรจ 20 เท่า → ราคาสวนราว 5% {อาจ[โดนล้างพอร์ต]}", say: "เลเวอเรจยี่สิบเท่า ราคาสวนราวห้าเปอร์เซ็นต์ อาจโดนล้างพอร์ต" } ] },
    { id: "s4", chunks: [
      { key: "q1", t: "ชอร์ตแล้ว[ราคาขึ้น] {กำไรหรือขาดทุน?}", say: "ชอร์ตแล้วราคาขึ้น กำไรหรือขาดทุน" },
      { key: "q2", t: "[ขาดทุน] {เพราะชอร์ตกำไรเมื่อราคาลง}", say: "ขาดทุน เพราะชอร์ตกำไรเมื่อราคาลง", pause: 2.5 } ] },
  ];

  // fallback timing (before the voice exists): ~11 chars/s + 0.45 s between lines, 0.7 s between shots, plus each line's pause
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
