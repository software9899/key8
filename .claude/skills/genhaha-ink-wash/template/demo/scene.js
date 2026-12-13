// ink-wash · demo "ไผ่ หญ้าที่โตเร็วที่สุด" — landscape, word, detail, compare, timeline, steps, journey, finale (8 shots, ~28 s).
// DATA ONLY (one statement, no functions) — same shape as an MCP style's `const SCENE = {…}`. Every name: `ink-wash catalog` · references/ink-wash-craft.md
// Facts: family Poaceae + flowering up to 120 years + mass death after flowering (Frontiers in Plant Science 2016); up to 91 cm a day (world-record listing).
// 6.4 m in a week is our arithmetic (91 cm × 7) at the maximum rate. Sources: see references/ink-wash-craft.md (demo facts).
window.IW_SCENE = {
  palette: "vermilion", seal: "bamboo", transition: "bloom", reveal: "paint", seed: 3,
  lines: {
    s3: { cap: [["บางชนิดโตได้วันละ 91 เซนติเมตร", "บางชนิดโตได้วันละเก้าสิบเอ็ดเซนติเมตร"]], hi: ["91 เซนติเมตร"] },
    s4: { cap: ["หนึ่งสัปดาห์", ["อาจสูงขึ้นกว่า 6 เมตร", "อาจสูงขึ้นกว่าหกเมตร"]], hi: ["6 เมตร"] },
    s5: { cap: [["บางชนิดรอถึง 120 ปี", "บางชนิดรอถึงร้อยยี่สิบปี"], "กว่าจะออกดอก"], hi: ["120 ปี"] },
  },
  shots: {
    s1: { type: "landscape", scape: "bamboo", title: "ไผ่", sub: "หุบเขาในหมอกยามเช้า", camera: "push", parts: [{ p: "sun", x: 0.74, y: 0.3, s: 0.8, red: true }, { p: "geese", x: 0.62, y: 0.4, s: 0.7, move: [-0.2, -0.02], flip: true }] },
    s2: { type: "word", word: "หญ้า", mark: "enso", sub: "ไผ่ไม่ใช่ต้นไม้ แต่เป็นพืชวงศ์หญ้า", transition: "wipe" },
    s3: { type: "detail", subject: "shoot", value: "91", unit: "ซม. / วัน", label: "อัตราสูงสุดที่เคยบันทึกไว้ ของไผ่บางชนิด", source: "บันทึกสถิติพืชโตเร็วที่สุดในโลก", camera: "push", focus: [0.56, 0.6], parts: [{ p: "grass", x: 0.3, y: 0.69, s: 0.8 }, { p: "mist", y: 0.72, s: 1.2 }] },
    s4: { type: "compare", title: "ถ้าโตเต็มที่ทุกวัน", transition: "mist", left: { part: "shoot", value: "91", unit: "ซม.", label: "1 วัน", s: 0.42 }, right: { part: "bamboo", value: "6.4", unit: "เมตร", label: "7 วัน" }, source: "คำนวณ 91 ซม. × 7 วัน (อัตราสูงสุด)" },
    s5: { type: "timeline", title: "รอดอก", stages: [{ part: "shoot", time: "ปีแรก", label: "หน่อแทงขึ้นจากดิน" }, { part: "bamboo", time: "หลายสิบปี", label: "แตกกอ ยังไม่ออกดอก" }, { part: "blossom", time: "ถึง 120 ปี", label: "บางชนิดจึงออกดอก" }] },
    s6: { type: "steps", title: "เมื่อดอกบาน", transition: "wipe", steps: [{ part: "blossom", label: "บานพร้อมกันทั้งป่า" }, { part: "seeds", label: "ติดเมล็ด" }, { part: "bamboo", label: "ต้นเดิมหลายชนิดตายลง" }] },
    s7: { type: "journey", scape: "river", walker: "figure", transition: "mist", parts: [{ p: "bamboo", x: 0.12, y: 1.0, s: 1.1, n: 2 }, { p: "bamboo", x: 0.5, y: 1.02, s: 1.2, n: 3 }, { p: "bamboo", x: 0.9, y: 1.0, s: 1.05, n: 2, flip: true }, { p: "bird", x: 0.3, y: 0.3, s: 0.8, move: [-0.15, 0.02], flip: true }] },
    s8: { type: "finale", scape: "peaks", title: "โตเงียบ ไม่หยุด", sub: "ไผ่ · พืชวงศ์หญ้า", subject: "bamboo", parts: [{ p: "moon", x: 0.24, y: 0.17, s: 0.7 }] },
  },
};
// genhaha:a2da8ea518bc
