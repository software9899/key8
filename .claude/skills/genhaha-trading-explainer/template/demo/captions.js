// Script by shot (ONE idea per shot). One chunk = one spoken line; scene.js refers to a line by its key ("e2+0.4" = 0.4 s after
// line e2 starts, "e2.said" = when its voice ends). t = subtitle ([word] = accent colour, {words} = never line-broken); say = SPOKEN
// text (numbers as Thai words); pause = extra silence (s) BEFORE the line (quiz think time / pause-for-thought).
// Rule: the subtitle is a short version of the spoken line (same facts, same numbers) and the screen shows it at that second.
// Every price / P&L here is hypothetical (ข้อมูลจำลอง). Facts + sources: references/trading-explainer-craft.md (Facts).
(function () {
  const SHOTS = [
    { id: "s0", chunks: [
      { key: "a1", t: "[พิป] = หน่วยวัด{การขยับของราคาค่าเงิน}", say: "พิป คือหน่วยวัดการขยับของราคาค่าเงิน" },
      { key: "a2", t: "คู่เงินส่วนใหญ่ {ทศนิยมตำแหน่งที่ 4} ขยับ 1 = [1 พิป]", say: "คู่เงินส่วนใหญ่ ทศนิยมตำแหน่งที่สี่ขยับหนึ่ง คือหนึ่งพิป" } ] },
    { id: "s1", chunks: [
      { key: "b1", t: "[สเปรด] = ส่วนต่าง {ราคาเสนอซื้อ กับเสนอขาย}", say: "สเปรด คือส่วนต่างระหว่างราคาเสนอซื้อ กับราคาเสนอขาย" } ] },
    { id: "s2", chunks: [
      { key: "c1", t: "บนกราฟ ลองวาด[โซนราคา] {กับ[ฟีโบนักชี]}", say: "บนกราฟ เราลองวาดโซนราคา กับเส้นฟีโบนักชีได้" },
      { key: "c2", t: "แต่เป็น[เครื่องมือช่วยดู] {ไม่ได้บอกอนาคต}", say: "แต่เป็นแค่เครื่องมือช่วยดู ไม่ได้บอกอนาคต" } ] },
    { id: "s3", chunks: [
      { key: "g1", t: "ทวนศัพท์: [พิป] [สเปรด] {[โซน] [ฟีโบนักชี]}", say: "ทวนศัพท์ พิป สเปรด โซนราคา และฟีโบนักชี" } ] },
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
