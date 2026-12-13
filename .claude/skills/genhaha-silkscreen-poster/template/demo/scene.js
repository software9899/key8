// silkscreen-poster · demo "ถ้าดวงจันทร์เป็นที่เที่ยว" — a 7-poster series, one ink set per poster (hook, number, compare, timeline, quote, list, finale wall).
// DATA ONLY, same shape as the MCP style's `const SCENE = {…}`. Every name: node sp-sync.mjs --catalog · docs/75-silkscreen-poster.md
// Facts checked on NASA pages (Moon Fact Sheet, Apollo 11 mission page); "ฟ้าดำแม้กลางวัน" is general knowledge (see SOURCES.md of the demo).
window.SP_SCENE = {
  palette: "dusk", tone: "day", camera: "lock", transition: "wipe", border: "rule", misreg: 1, seed: 11,
  lines: {
    s2: { cap: ["ห่างจากโลกเฉลี่ย", ["384,400 กิโลเมตร", "สามแสนแปดหมื่นสี่พันกิโลเมตร"]], hi: ["384,400"] },
    s3: { cap: [["แรงโน้มถ่วงเหลือราว 1 ใน 6 ของโลก", "แรงโน้มถ่วงเหลือราวหนึ่งในหกของโลก"], "ตัวเบาลงเยอะเลย"], hi: ["1 ใน 6"] },
    s4: { cap: [["อะพอลโล 11", "อะพอลโลสิบเอ็ด"], ["ออกเดินทาง 16", "ออกเดินทางสิบหก"], ["ลงจอด 20 ก.ค.", "ลงจอดยี่สิบกรกฎา"]], hi: ["16", "20 ก.ค."] },
  },
  shots: {
    s1: { type: "hook", palette: "midnight", tone: "night", bg: "sun", camera: "slam", kicker: "Poster No.01 · ทริปในฝัน", title: "ดวงจันทร์", sub: "ปลายทางที่ยังไม่มีเที่ยวบิน", art: "moon", art2: "sparkle", size: 470, stats: [{ k: "ระยะทาง", v: "384,400 กม." }, { k: "แรงโน้มถ่วง", v: "1/6 ของโลก" }, { k: "อากาศ", v: "ไม่มี" }] },
    s2: { type: "number", palette: "dusk", bg: "bands", camera: "drop", transition: "wipe", kicker: "No.02 · ระยะทาง", title: "ไกลแค่ไหน", value: 384400, unit: "กิโลเมตร", label: "ระยะเฉลี่ยจากโลก", art: "earth", sub: "ไกลกว่ารอบโลกเกือบ 10 รอบ", source: "NASA Moon Fact Sheet (semimajor axis)" },
    s3: { type: "compare", palette: "harbour", bg: "halftone", camera: "track", transition: "slide", kicker: "No.03 · แรงโน้มถ่วง", title: "ตัวเบาลงมาก", items: [{ label: "โลก", value: 100, art: "earth", ink: "deep" }, { label: "ดวงจันทร์", value: 16.5, art: "moon", ink: "accent" }], unit: "%", sub: "60 กก. บนโลก ชั่งที่นั่นได้ราว 10 กก.", source: "NASA Moon Fact Sheet (1.62 / 9.80 m/s²)" },
    s4: { type: "timeline", palette: "dusk", tone: "night", bg: "stripes", camera: "zoom", transition: "lift", kicker: "Apollo 11 · 1969", title: "ไปแล้วกลับ", steps: [{ time: "16 ก.ค.", label: "ออกเดินทาง", art: "rocket" }, { time: "20 ก.ค.", label: "ลงจอด", art: "flag" }, { time: "24 ก.ค.", label: "กลับถึงโลก", art: "earth" }], sub: "8 วัน ไป-กลับ", source: "NASA Apollo 11 mission page" },
    s5: { type: "quote", palette: "jungle", bg: "plain", camera: "lock", transition: "wipe", border: "double", kicker: "No.05 · ก้าวแรก", quote: "ก้าวเล็กๆ ของคนหนึ่งคน คือก้าวใหญ่ของมนุษยชาติ", by: "นีล อาร์มสตรอง · 20 ก.ค. 1969", art: "footprint", source: "NASA (แปลเป็นไทยโดยผู้ทำคลิป)" },
    s6: { type: "list", palette: "midnight", bg: "burst", camera: "slide", transition: "slide", border: "perf", kicker: "No.06 · ก่อนออกเดินทาง", title: "ข้อควรรู้", items: [{ art: "helmet", label: "ไม่มีอากาศให้หายใจ" }, { art: "star", label: "ฟ้าดำแม้กลางวัน" }, { art: "clock", label: "หนึ่งวันยาวเกือบเดือน" }], sub: "กลางวัน + กลางคืน ≈ 29.5 วันบนโลก", source: "NASA Moon Fact Sheet · ข้อ 2 ความรู้ทั่วไป" },
    s7: { type: "finale", palette: "harbour", bg: "sun", camera: "zoom", transition: "wipe", kicker: "ชุดโปสเตอร์ · 6 แผ่น", title: "เก็บไว้ก่อน", sub: "ตั๋วยังไม่เปิดขาย", wall: true, art: "rocket", stamp: { text: "ยังไม่เปิดขาย", part: "stamp-round", x: 812, y: 1282, rot: -0.2 } },
  },
};
// genhaha:5a664efb1cf8
