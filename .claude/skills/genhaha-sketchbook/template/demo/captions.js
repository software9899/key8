// Sketchbook demo — "ทำไมหมู่บ้านนี้ไม่มีใครล็อกประตู" (an ORIGINAL folk tale, not a real legend). One chunk = one spoken line = one karaoke line.
// Spaces inside a line split it into phrases (kept whole in the subtitle). One shot = one drawn page, ~3-5 s. Narration ~14.4 Thai characters per second after `sketchbook voice`.
// Beat sheet: place -> rule -> object -> stranger -> doubt -> storm -> plea -> bells -> help -> meaning -> closing line.
// sfx cues: "creak@0.2" (seconds after the line starts) · "wind_chime@w:เล็กๆ" (when that word is spoken) · ["rain_heavy", "thunder@2.2"]
(function () {
  const SHOTS = [
    { id: "village", start: 0, end: 5.0, chunks: [
      { t: "ทำไมหมู่บ้านริมน้ำแห่งนี้ ถึงไม่มีใครล็อกประตูเลย", key: "a1", pause: 0.4 },
    ]},
    { id: "doors", start: 5.0, end: 9.0, chunks: [
      { t: "ประตูทุกบานแง้มไว้เสมอ แม้ในยามค่ำคืน", key: "b1", sfx: "creak@0.2" },
    ]},
    { id: "bells", start: 9.0, end: 14.0, chunks: [
      { t: "และทุกบ้านมีกระดิ่งเล็กๆ ผูกไว้ที่ชายคา", key: "c1", sfx: "wind_chime@0.4" },
      { t: "เชื่อมกันด้วยเชือกเส้นเดียว", key: "c2" },
    ]},
    { id: "arrive", start: 14.0, end: 19.0, chunks: [
      { t: "วันหนึ่งตอนพลบค่ำ คนแปลกหน้าเดินเข้ามาในหมู่บ้าน", key: "d1" },
    ]},
    { id: "walk", start: 19.0, end: 23.0, chunks: [
      { t: "เขาเดินผ่านบ้านทีละหลัง มองประตูที่แง้มอยู่อย่างระแวง", key: "e1" },
    ]},
    { id: "wonder", start: 23.0, end: 27.0, chunks: [
      { t: "ไม่มีใครออกมาถาม และไม่มีใครมาไล่", key: "e2" },
    ]},
    { id: "rain", start: 27.0, end: 31.0, chunks: [
      { t: "คืนนั้นฝนตกหนักมาก ลมแรงจนต้นไม้เอนราบ", key: "f1", pause: 0.5, sfx: ["rain_heavy", "thunder@2.2"] },
    ]},
    { id: "huddle", start: 31.0, end: 35.0, chunks: [
      { t: "เขาไม่มีที่ซุกหัวนอน จึงนั่งตัวสั่นอยู่ใต้ต้นไม้", key: "g1", sfx: "wind_trees" },
    ]},
    { id: "pull", start: 35.0, end: 39.0, chunks: [
      { t: "ในที่สุด เขาก็เอื้อมมือไปดึงเชือกกระดิ่งเส้นนั้น", key: "g2" },
    ]},
    { id: "ring", start: 39.0, end: 43.0, chunks: [
      { t: "ทันใดนั้น กระดิ่งทุกบ้านก็ดังขึ้นพร้อมกัน", key: "h1", sfx: ["temple_bell@0.1", "wind_chime@0.35"] },
    ]},
    { id: "help", start: 43.0, end: 48.0, chunks: [
      { t: "ชาวบ้านทั้งหมู่บ้านวิ่งออกมา พร้อมผ้าห่ม ข้าวต้ม และตะเกียง", key: "i1", sfx: "crowd@0.4" },
    ]},
    { id: "warm", start: 48.0, end: 53.0, chunks: [
      { t: "ประตูที่แง้มไว้ ไม่ใช่เพราะไม่กลัวขโมย", key: "j1" },
      { t: "แต่เพราะรอรับใครสักคน", key: "j2" },
    ]},
    { id: "end", start: 53.0, end: 57.0, chunks: [
      { t: "บางที ความปลอดภัยคือการรู้ว่ามีคนได้ยิน", key: "k1", pause: 0.3 },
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
        out.push({ shot: shot.id, key: c.key, text: c.t, sub: c.sub, say: c.say, sfx: c.sfx, pause: c.pause, start: +t.toFixed(2), end: +(t + d).toFixed(2) });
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
// genhaha:0569d641f1cf
