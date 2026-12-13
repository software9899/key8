// Script + subtitles, grouped by shot. One chunk = one subtitle line = one voice line.
//   t     subtitle text; [brackets] = accent words (yellow)
//   key   unique id, used by at("a1") / end("a1") in index.html
//   say   (optional) what the voice reads if it differs from t (numbers, English words read in Thai, …)
//   pause (optional) extra silence before the line, seconds
// Journey rule: the line that says "ถึง <stop>" ends with the stop name, so the marker arrives as the name is spoken.
// `route.mjs voice` rewrites every start/end from the real voice; the numbers below are placeholders.
(function () {
  const SHOTS = [
    { id: "hook", start: 0, end: 1, chunks: [
      { t: "ม.ราม [สาขาวิทยบริการเฉลิมพระเกียรติ] แห่งแรก อยู่ที่ไหน?", say: "มอราม สาขาวิทยบริการเฉลิมพระเกียรติ แห่งแรก อยู่ที่ไหน?", key: "a1" },
      { t: "คำตอบคือ[อุทัยธานี] เมืองริมแม่น้ำสะแกกรัง", key: "a2" },
    ]},
    { id: "hist", start: 0, end: 1, chunks: [
      { t: "ปี [2537] ผู้ว่าฯ อุทัยธานี กับอธิการบดี ม.ราม ตกลงร่วมกัน", say: "ปีสองพันห้าร้อยสามสิบเจ็ด ผู้ว่าราชการจังหวัดอุทัยธานี กับอธิการบดีมอราม ตกลงร่วมกัน", key: "h1" },
      { t: "ตั้งสาขาให้คนในภูมิภาค เรียนได้โดยไม่ต้องทิ้งบ้านเกิด", key: "h2" },
      { t: "ช่วงแรกใช้[ศาลาประชาคม]ของ อบจ. เป็นห้องเรียน", say: "ช่วงแรกใช้ศาลาประชาคม ขององค์การบริหารส่วนจังหวัด เป็นห้องเรียน", key: "h3" },
      { t: "ชาวอุทัยฯ ช่วยกันสร้าง มีผู้บริจาคที่ดิน [18 ไร่]", say: "ชาวอุทัยธานีช่วยกันสร้าง มีผู้บริจาคที่ดินสิบแปดไร่", key: "h4" },
      { t: "ปี [2539] นายกฯ บรรหาร ศิลปอาชา มาวางศิลาฤกษ์", say: "ปีสองพันห้าร้อยสามสิบเก้า นายกรัฐมนตรี บรรหาร ศิลปอาชา มาวางศิลาฤกษ์", key: "h5" },
      { t: "แล้วเปิดใช้อย่างเป็นทางการ [1 ตุลาคม 2540]", say: "แล้วเปิดใช้อย่างเป็นทางการ วันที่หนึ่ง ตุลาคม สองพันห้าร้อยสี่สิบ", key: "h6" },
      { t: "ที่บ้านบางกุ้ง ตำบลสะแกกรัง", key: "h7" },
    ]},
    { id: "leg1", start: 0, end: 1, chunks: [
      { t: "ออกจากวิทยาเขต ขับไปราว [7 กม.] ก็ถึง[เขาสะแกกรัง]", say: "ออกจากวิทยาเขต ขับไปราวเจ็ดกิโลเมตร ก็ถึงเขาสะแกกรัง", key: "b1" },
      { t: "เชิงเขาคือ[วัดสังกัสรัตนคีรี]", key: "b2" },
      { t: "ย่านนี้เป็นที่ตั้งเมืองอุทัยฯ มาตั้งแต่[สมัยกรุงธนบุรี]", say: "ย่านนี้เป็นที่ตั้งเมืองอุทัยธานี มาตั้งแต่สมัยกรุงธนบุรี", key: "b3" },
    ]},
    { id: "leg2", start: 0, end: 1, chunks: [
      { t: "ข้ามแม่น้ำสะแกกรัง ไปอีกราว [8 กม.] ก็ถึง[วัดอุโปสถาราม]", say: "ข้ามแม่น้ำสะแกกรัง ไปอีกราวแปดกิโลเมตร ก็ถึงวัดอุโปสถาราม", key: "c1" },
      { t: "หรือ[วัดโบสถ์] ตั้งวัดเมื่อปี 2324 ริมน้ำที่มีเรือนแพ", say: "หรือวัดโบสถ์ ตั้งวัดเมื่อปีสองพันสามร้อยยี่สิบสี่ ริมน้ำที่มีเรือนแพ", key: "c2" },
    ]},
    { id: "leg3", start: 0, end: 1, chunks: [
      { t: "ลงใต้อีกราว [10 กม.] ก็ถึง[วัดท่าซุง]", say: "ลงใต้อีกราวสิบกิโลเมตร ก็ถึงวัดท่าซุง", key: "d1" },
      { t: "ชื่อนี้มาจากอดีตที่มีการผูก[ซุง]เป็นแพ ล่องไปตามแม่น้ำ", key: "d2" },
      { t: "ทั้งทริปราว [25 กม.] ขับรถราว 40 นาที", say: "ทั้งทริปราวยี่สิบห้ากิโลเมตร ขับรถราวสี่สิบนาที", key: "d3" },
    ]},
    { id: "hkk", start: 0, end: 1, chunks: [
      { t: "ไกลออกไปทางตะวันตกของจังหวัด คือ[ห้วยขาแข้ง]", key: "e1" },
      { t: "มรดกโลกทางธรรมชาติ ขึ้นทะเบียนปี [2534]", say: "มรดกโลกทางธรรมชาติ ขึ้นทะเบียนปีสองพันห้าร้อยสามสิบสี่", key: "e2" },
    ]},
    { id: "elev", start: 0, end: 1, chunks: [
      { t: "แล้วแต่ละที่ สูงจากระดับน้ำทะเลแค่ไหน?", key: "f1" },
      { t: "ม.ราม หัวหมาก กรุงเทพฯ ราว [8 เมตร]", say: "มอราม หัวหมาก กรุงเทพ ราวแปดเมตร", key: "f2" },
      { t: "ม.ราม อุทัยธานี ราว [21 เมตร]", say: "มอราม อุทัยธานี ราวยี่สิบเอ็ดเมตร", key: "f3" },
      { t: "ส่วนผืนป่าห้วยขาแข้ง สูงถึงราว [566 เมตร]", say: "ส่วนผืนป่าห้วยขาแข้ง สูงถึงราวห้าร้อยหกสิบหกเมตร", key: "f4" },
    ]},
    { id: "end", start: 0, end: 1, chunks: [
      { t: "ถ้าได้มาอุทัยฯ", say: "ถ้าได้มาอุทัยธานี", key: "g1" },
      { t: "คุณจะแวะ[ที่ไหนก่อน]?", key: "g2" },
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
        out.push({ shot: shot.id, key: c.key, text: c.t, say: c.say, pause: c.pause, start: +t.toFixed(2), end: +(t + d).toFixed(2) });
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
// genhaha:915fb0ee0889
