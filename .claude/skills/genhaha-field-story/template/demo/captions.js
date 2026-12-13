// Script by shot. One chunk = one spoken line: t = the SPOKEN Thai (numbers as Thai words), key = unique id that scene.js points at ("@key", "@key:word", "@key.end").
// cap = on-screen Thai phrases in spoken order: "phrase" or ["shown", "as spoken"] (digits on screen, words in the voice). Omit it and the line splits at spaces.
// en  = English under each phrase (one string per phrase, or one string for the whole line)   hi = words drawn gold   alert: true | "phrase" = that phrase in a red box
// sfx = "fire_crackle@w:ลุก" (on that spoken word) or "boom@0.3" (seconds after the line starts); run `field-story sfx --list`. start/end below are estimates until `field-story voice`.
(function () {
  const SHOTS = [
    { id: "k1", start: 0, end: 5.2, chunks: [
      { t: "ถ้ากระทะน้ำมันลุกเป็นไฟ ตอนคุณทำกับข้าว", key: "k1", cap: ["ถ้ากระทะน้ำมันลุกเป็นไฟ", "ตอนคุณทำกับข้าว"], en: ["If a pan of oil catches fire", "while you're cooking,"], sfx: "fire_crackle@w:ลุก" },
      { t: "อย่าเอาน้ำสาด", key: "k2", en: "don't throw water on it.", alert: true },
    ]},
    { id: "k3", start: 5.2, end: 10.6, chunks: [
      { t: "น้ำจะจมลงใต้น้ำมันร้อน แล้วกลายเป็นไอทันที ขยายตัวมากกว่าหนึ่งพันเท่า", key: "k3",
        cap: ["น้ำจะจมลงใต้น้ำมันร้อน", "แล้วกลายเป็นไอทันที", ["ขยายตัวมากกว่า 1,000 เท่า", "ขยายตัวมากกว่าหนึ่งพันเท่า"]],
        en: ["Water sinks under the hot oil,", "flashes into steam,", "swelling over a thousand times,"], hi: ["1,000 เท่า"], sfx: "boom@w:ไอ" },
    ]},
    { id: "k4", start: 10.6, end: 13.4, chunks: [
      { t: "ดันน้ำมันที่ติดไฟ พุ่งขึ้นเป็นลูกไฟ ใส่หน้าคุณทันที", key: "k4", en: ["and throws the burning oil", "up in a fireball, into your face."], alert: "พุ่งขึ้นเป็นลูกไฟ", sfx: "fire_crackle@w:ลูกไฟ" },
    ]},
    { id: "k5", start: 13.4, end: 18.6, chunks: [
      { t: "ให้ปิดแก๊สก่อน แล้วเลื่อนฝาหม้อปิดทับ ไฟจะดับเพราะขาดอากาศ", key: "k5", en: ["Turn off the gas first,", "slide a lid over the pan,", "and the fire starves of air."], hi: ["ปิดแก๊ส", "ฝาหม้อ"], sfx: "pot_lid@w:ปิดทับ" },
    ]},
    { id: "k6", start: 18.6, end: 21.4, chunks: [
      { t: "อย่าเพิ่งยกฝา จนกว่ากระทะจะเย็น เพราะอากาศเข้า ไฟอาจลุกซ้ำ", key: "k6", en: ["Don't lift the lid", "until the pan cools,", "or fresh air can restart the fire."], hi: ["เย็น"] },
    ]},
    { id: "k7", start: 21.4, end: 26, chunks: [
      { t: "ถ้าไฟลามออกนอกกระทะ ให้ออกจากบ้านทันที แล้วโทรหนึ่งเก้าเก้า", key: "k7", cap: ["ถ้าไฟลามออกนอกกระทะ", "ให้ออกจากบ้านทันที", ["แล้วโทร 199", "แล้วโทรหนึ่งเก้าเก้า"]], en: ["If the fire spreads past the pan,", "get out of the house now", "and call 199."], hi: ["โทร 199"] },
    ]},
    { id: "k8", start: 26, end: 29, chunks: [
      { t: "ไฟน้ำมัน อย่าดับด้วยน้ำ ให้ดับด้วยฝา", key: "k8", en: "Oil fire: never water. Smother it with a lid." },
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
        out.push({ shot: shot.id, key: c.key, text: c.t, cap: c.cap, en: c.en, hi: c.hi, alert: c.alert, say: c.say, sfx: c.sfx, pause: c.pause, start: +t.toFixed(2), end: +(t + d).toFixed(2) });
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
// genhaha:35fbd1a5dda6
