// Script by shot (demo: honey bee, ~27 s). One chunk = one spoken line (SPOKEN Thai, numbers as Thai words). scene.js refers to a line by its key: "@key", "@key:word", "@key.end".
// cap = on-screen Thai phrases in spoken order: "phrase" or ["shown", "as spoken"] (digits on screen, words in the voice). Omit → split at spaces.
// en  = English line per phrase (array) or one string for the whole line · hi = words on a gold highlighter band · alert: true | "phrase" → red strip · sfx: "name@w:word" (library/sfx)
// Facts: National Honey Board "Honey Fun Facts" (a worker bee makes ~1/12 tsp of honey in her life; one collecting trip visits ~50-100 flowers; 1 lb of honey ≈ 2 million flowers and ≈ 55,000 miles of flight)
//        · summer worker bees live ~5–6 weeks (Penn State Extension, honey bee biology) · Earth's equator 40,075 km → 88,500 km ≈ 2.2 laps.
(function () {
  const SHOTS = [
    { id: "h1", start: 0, end: 4.2, chunks: [
      { t: "ผึ้งงานหนึ่งตัว ทำงานทั้งชีวิต ได้น้ำผึ้งเท่าไหร่", key: "h1", emo: "curious", cap: ["ผึ้งงานหนึ่งตัว ทำงานทั้งชีวิต", "ได้น้ำผึ้งเท่าไหร่"], en: ["One worker bee, a whole life of work:", "how much honey?"] },
    ]},
    { id: "a1", start: 4.2, end: 7.8, chunks: [
      { t: "คำตอบคือ ราวหนึ่งในสิบสองช้อนชา", key: "a1", emo: "calm", cap: ["คำตอบคือ", ["ราว 1/12 ช้อนชา", "ราวหนึ่งในสิบสองช้อนชา"]], en: ["The answer:", "about 1/12 of a teaspoon."], hi: ["1/12 ช้อนชา"], sfx: "ding@w:หนึ่งในสิบสอง" },
    ]},
    { id: "l1", start: 7.8, end: 12.2, chunks: [
      { t: "เพราะผึ้งงานหน้าร้อน มีชีวิตอยู่แค่ราวหกสัปดาห์", key: "l1", emo: "calm", cap: ["เพราะผึ้งงานหน้าร้อน", ["มีชีวิตแค่ราว 6 สัปดาห์", "มีชีวิตอยู่แค่ราวหกสัปดาห์"]], en: ["Because a summer worker bee", "lives only about six weeks."], hi: ["6 สัปดาห์"] },
    ]},
    { id: "t1", start: 12.2, end: 16.4, chunks: [
      { t: "หนึ่งเที่ยวบิน ผึ้งแวะดอกไม้ ห้าสิบถึงหนึ่งร้อยดอก", key: "t1", emo: "calm", cap: ["หนึ่งเที่ยวบิน ผึ้งแวะดอกไม้", ["50-100 ดอก", "ห้าสิบถึงหนึ่งร้อยดอก"]], en: ["On one trip a bee visits", "50 to 100 flowers."], hi: ["50-100 ดอก"], sfx: "pop@w:ห้าสิบ" },
    ]},
    { id: "f1", start: 16.4, end: 21.0, chunks: [
      { t: "น้ำผึ้งเกือบครึ่งกิโล ต้องดูดน้ำหวานจากดอกไม้ราวสองล้านดอก", key: "f1", emo: "calm", cap: ["น้ำผึ้งเกือบครึ่งกิโล", ["ต้องใช้ดอกไม้ราว 2 ล้านดอก", "ต้องดูดน้ำหวานจากดอกไม้ราวสองล้านดอก"]], en: ["Almost half a kilo of honey", "takes nectar from about two million flowers"], hi: ["2 ล้านดอก"], sfx: "pop@w:สองล้าน" },
    ]},
    { id: "f2", start: 21.0, end: 26.0, chunks: [
      { t: "และบินรวมกันราวแปดหมื่นแปดพันกิโลเมตร มากกว่ารอบโลกสองรอบ", key: "f2", emo: "calm", cap: [["บินรวมกันราว 88,500 กม.", "และบินรวมกันราวแปดหมื่นแปดพันกิโลเมตร"], "มากกว่ารอบโลกสองรอบ"], en: ["and about 88,500 km of flying,", "more than twice around the Earth."], hi: ["88,500 กม.", "สองรอบ"] },
    ]},
    { id: "e1", start: 26.0, end: 30.6, chunks: [
      { t: "ครั้งหน้าที่ตักน้ำผึ้งหนึ่งช้อนชา นึกถึงผึ้งสิบสองตัวนะ", key: "e1", emo: "content", cap: [["ครั้งหน้าที่ตักน้ำผึ้ง 1 ช้อนชา", "ครั้งหน้าที่ตักน้ำผึ้งหนึ่งช้อนชา"], ["นึกถึงผึ้ง 12 ตัวนะ", "นึกถึงผึ้งสิบสองตัวนะ"]], en: ["Next time you spoon up a teaspoon of honey,", "think of twelve bees."], hi: ["ผึ้ง 12 ตัว"], sfx: "pop@w:สิบสอง" },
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
        out.push({ shot: shot.id, key: c.key, text: c.t, cap: c.cap, en: c.en, hi: c.hi, alert: c.alert, sub: c.sub, emo: c.emo, say: c.say, sfx: c.sfx, pause: c.pause, start: +t.toFixed(2), end: +(t + d).toFixed(2) });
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
// genhaha:46f49f85f614
