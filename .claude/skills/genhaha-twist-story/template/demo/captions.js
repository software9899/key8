// Twist-story demo "ออเดอร์เที่ยงคืน" (an ORIGINAL story). One chunk = one spoken line = one subtitle line. One shot = one picture, 3-5 s, 40-55 Thai characters (14.4 chars/s after `twist-story voice`). Numbers as Thai words. Unique key per line.
// [คำ] = keyword: white, turns GOLD when it is spoken (the brackets are not spoken) · quote:true wraps the line in “ ” on screen · style:"redbox" = red box per line.
// sfx cues: "horror_hit@w:ยิ้ม" (when that word is spoken) · "heartbeat@0.2" (seconds after the line starts) · names from `twist-story sfx --list`. scene data refers to a line by key: "@key", "@key:word", "@key.end".
// Beat sheet: alert -> deliv -> chat -> ledger -> cctv -> turn -> last (black).
(function () {
  const SHOTS = [
    { id: "alert", start: 0, end: 3.4, chunks: [
      { t: "เที่ยงคืนสิบเอ็ดนาที โทรศัพท์เด้งขึ้นมา", key: "a1", pause: 0.3, sfx: "ding@0.5" },
    ]},
    { id: "deliv", start: 3.4, end: 5.0, chunks: [
      { t: "ไรเดอร์บอกว่า [ข้าวต้ม]สองชุด วางหน้าห้องแล้ว", key: "a2", pause: 0.4 },
    ]},
    { id: "chat", start: 5.0, end: 8.5, chunks: [
      { t: "แต่เธอ[ไม่ได้]สั่งอะไรเลย", key: "b1", pause: 0.5, sfx: "heartbeat@0.2" },
    ]},
    { id: "ledger", start: 8.5, end: 13.5, chunks: [
      { t: "ในแอปมีออเดอร์แบบนี้[ทุกคืน]", key: "c1", pause: 1.4, sfx: "tick@w:ทุกคืน" },
      { t: "สั่งเวลาเดียวกันเสมอ", key: "c2", pause: 0.4 },
    ]},
    { id: "cctv", start: 13.5, end: 19.0, chunks: [
      { t: "เธอเปิดกล้องในห้องนั่งเล่น", key: "d1", pause: 0.3, sfx: "light_buzz" },
      { t: "มีคน[ยืน]กดมือถืออยู่ในห้อง", key: "d2", pause: 0.5, sfx: "riser" },
    ]},
    { id: "turn", start: 19.0, end: 23.0, chunks: [
      { t: "เขาเงยหน้ามา แล้ว[ยิ้ม]", key: "e1", pause: 0.3, sfx: "horror_hit@w:ยิ้ม" },
    ]},
    { id: "last", start: 23.0, end: 27.0, chunks: [
      { t: "คืนนี้ เพิ่มเป็น[สามชุด]", key: "f1", pause: 1.6, sfx: "ding@0.1" },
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
        out.push({ shot: shot.id, key: c.key, text: c.t, sub: c.sub, emo: c.emo, tag: c.tag, say: c.say, who: c.who, pose: c.pose, face: c.face, act: c.act, sfx: c.sfx, pause: c.pause, quote: c.quote, style: c.style, hold: c.hold, start: +t.toFixed(2), end: +(t + d).toFixed(2) });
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
// genhaha:2af91b8c41e8
