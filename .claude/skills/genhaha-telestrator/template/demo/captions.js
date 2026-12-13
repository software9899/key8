// "ใครกินเค้กชิ้นสุดท้าย?" — Telestrator demo: one analyst narrator (no `who`), a comic case told like a sports replay.
// One chunk = one subtitle = one voice line (a shot = one camera idea, 3–9 s, 1–3 chunks). Spoken Thai: numbers as Thai words.
//   t     subtitle text = what is spoken; [brackets] = accent words (yellow)
//   key   unique id, used in index.html: at("r1") line start, end("r1"), atW("r1", "word") the moment a word is spoken → marks land on it
//   say   (optional) what the voice reads if it differs from t     pause (optional) extra silence before the line, seconds
//   sfx   (optional) cue sounds: "marker@w:<word>" | "stamp@0.18" (s after line start) | ["a", "b@w:…"]  — telestrator sfx --list
// `voice` rewrites every start/end from the real voice; the numbers below are only placeholders.
(function () {
  const SHOTS = [
    { id: "hook", start: 0, end: 4.5, chunks: [
      { t: "ที่โต๊ะนี้ เหลือ[เค้ก]อยู่ชิ้นเดียว", key: "h1", sfx: ["shutter@-0.25", "pop@w:เค้ก"] },
      { t: "ผู้ต้องสงสัยห้าคน ใครกินเค้กชิ้นสุดท้าย", key: "h2", sfx: "tick@w:ผู้ต้องสงสัย" },
    ]},
    { id: "reach", start: 4.5, end: 10.0, chunks: [
      { t: "ดูรีเพลย์ช้าๆ [คนที่สาม]เอื้อมมือก่อนใคร", key: "r1", sfx: ["marker@w:คนที่สาม", "whoosh@w:เอื้อม"] },
      { t: "แต่เดี๋ยวก่อน มือเขายังไม่ถึงเค้กด้วยซ้ำ", key: "r2", sfx: "blip@w:ด้วยซ้ำ" },
    ]},
    { id: "sight", start: 10.0, end: 14.5, chunks: [
      { t: "ส่วน[คนที่ห้า] จ้องเค้กไม่วางตาเลย", key: "s1", sfx: "marker@0.05" },
      { t: "ห่างจากเค้ก แค่[ครึ่งเมตร]", key: "s2", sfx: "marker@0" },
    ]},
    { id: "dark", start: 14.5, end: 19.0, chunks: [
      { t: "แล้วไฟก็กะพริบ", key: "d1", sfx: "buzz@w:กะพริบ" },
      { t: "แค่พริบตาเดียว พอไฟติด [เค้กก็หายไปแล้ว]", key: "d2", sfx: "pop@w:หายไป" },
    ]},
    { id: "trail", start: 19.0, end: 24.0, chunks: [
      { t: "ซูมเข้าไปใต้โต๊ะ มี[รอยครีม]เป็นทางยาว", key: "t1", sfx: ["whoosh@-0.2", "marker@w:รอยครีม"] },
      { t: "เล็กเกินกว่าจะเป็นรอยเท้าคน", key: "t2", sfx: "marker@0.05" },
    ]},
    { id: "cat", start: 24.0, end: 30.0, chunks: [
      { t: "ผู้ร้ายตัวจริง คือ[เจ้าอ้วน]ตัวนี้ เปื้อนครีมเต็มหน้า", key: "c1", sfx: ["whoosh@-0.3", "marker@w:เจ้าอ้วน"] },
      { t: "[คดีปิด]!", key: "c2", sfx: "stamp@0.18" },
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
        out.push({ shot: shot.id, key: c.key, text: c.t, say: c.say, who: c.who, sfx: c.sfx, pause: c.pause, start: +t.toFixed(2), end: +(t + d).toFixed(2) });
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
// genhaha:825b7c875374
