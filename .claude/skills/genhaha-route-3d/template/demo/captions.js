// Script by shot (route-3d). One chunk = one spoken line = one karaoke subtitle. Spaces inside a line split it into phrases that stay whole. [word] = accent colour.
// One shot = one line = one camera angle, 3-5 s, 35-55 Thai characters (14.4 chars/s after `route-3d voice`). Put numbers as Thai words in `say`. Unique key per line.
// SCENE refers to a line by its key: "@b1" (line start) · "@b1:ถึง" (the moment that word is spoken) · "@b1.end"; shots by "#id".
// sfx cues: "pop@0" on the line where a pin lands · "ding@w:word" on a twist · "whoosh@0" on a whip — names from `route-3d sfx --list`.
// Beat sheet: hook (the route) -> app promise -> the trip -> near -> pin lands -> twist (real life) -> cost -> question. Fictional city, illustrative numbers.
(function () {
  const SHOTS = [
    { id: "hook", start: 0, end: 3.6, chunks: [
      { t: "เช้าวันจันทร์ ออกจากคอนโดแถวอารีย์ จะไปออฟฟิศที่สีลม", key: "a1", sfx: "whoosh@0" },
    ]},
    { id: "go", start: 3.6, end: 7.4, chunks: [
      { t: "ระยะทาง [12 กิโล] แอปบอกว่า ใช้เวลาแค่ [25 นาที]", key: "b1", say: "ระยะทางสิบสองกิโล แอปบอกว่า ใช้เวลาแค่ยี่สิบห้านาที" },
    ]},
    { id: "way", start: 7.4, end: 10.8, chunks: [
      { t: "ขับผ่านสยาม ข้ามคลองแสนแสบ ไฟเขียวตลอดทาง", key: "b2", sfx: "tick@w:สยาม" },
    ]},
    { id: "near", start: 10.8, end: 13.9, chunks: [
      { t: "เวลาที่เหลือ ลดลงเรื่อยๆ ใกล้ถึงที่หมายแล้วนะ", key: "b3" },
    ]},
    { id: "arrive", start: 13.9, end: 17, chunks: [
      { t: "[ถึงแล้ว!] ออฟฟิศสีลม ทันเวลาพอดี", key: "c1", sfx: "pop@0" },
    ]},
    { id: "twist", start: 17, end: 21.2, chunks: [
      { t: "แต่ชีวิตจริงล่ะ 25 นาทีในแอป กลายเป็น[ชั่วโมงครึ่ง]บนถนน", key: "d1", say: "แต่ชีวิตจริงล่ะ ยี่สิบห้านาทีในแอป กลายเป็นชั่วโมงครึ่งบนถนน", sfx: "ding@w:ชั่วโมงครึ่ง" },
    ]},
    { id: "cost", start: 21.2, end: 24.6, chunks: [
      { t: "ค่าน้ำมันกับที่จอดรถ ตกวันละ [200 บาท]", key: "d2", say: "ค่าน้ำมันกับที่จอดรถ ตกวันละสองร้อยบาท" },
    ]},
    { id: "end", start: 24.6, end: 28.2, chunks: [
      { t: "แล้วคุณล่ะ เดินทางไปทำงานกี่นาที คอมเมนต์บอกกันหน่อย", key: "e1" },
    ]},
  ];

  function timeCaptions(shots) {
    const out = [];
    for (const shot of shots) {
      const weights = shot.chunks.map((c) => (c.say || c.t).replace(/[\[\]\s]/g, "").length + 6);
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
// genhaha:24ef824db524
