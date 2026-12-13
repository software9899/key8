// art-deco · demo scene — DATA ONLY (one assignment, plain data, no code). Every name: `art-deco catalog` · references/art-deco-craft.md
// palette: gold | emerald | silver | rose (one field changes the whole look). type: title bignum compare timeline steps quote skyline gauge canvas.
window.AD_SCENE = {
  palette: "gold", seed: 3,
  shots: {
    a1: { type: "title", title: ["EMPIRE", "STATE"], sub: "นิวยอร์ก 1931", at: [0.4, "@a1:นิวยอร์ก"], cam: "push" },
    a2: { type: "bignum", value: "381", unit: "เมตร", label: "ความสูงถึงหลังคา", sub: "ยังไม่นับเสาอากาศ", at: [0.2, "@a2:สามร้อย", "@a2:เมตร", "@a2:หลังคา"] },
    a3: { type: "compare", title: "ใครสูงกว่า", unit: "เมตร", win: "a", a: { label: "เอ็มไพร์สเตต", value: "381", note: "เปิด 1931" }, b: { label: "ไครสเลอร์", value: "319", note: "เปิด 1930" } },
    a4: { type: "timeline", title: "เส้นเวลา", marks: [{ year: "1930", label: "เริ่มก่อสร้าง", sub: "เดือนมีนาคม" }, { year: "1931", label: "เปิดใช้งาน", sub: "เดือนพฤษภาคม" }], at: ["@a4:มีนาคม", "@a4:พฤษภาคม"], cam: "rise" },
    a5: { type: "bignum", bg: "hall", value: "410", unit: "วัน", label: "เวลาสร้างทั้งหมด", sub: "เร็วมากสำหรับตึกขนาดนี้", cam: "pull", flash: ["@a5:สี่ร้อยสิบวัน"] },
    a6: { type: "skyline", title: "เสาจอดเรือเหาะ", label: "แผนที่ใช้ไม่ได้จริง", cam: "drift-left" },
    a7: { type: "steps", title: "สามตัวเลขที่ต้องจำ", items: [{ title: "381 เมตร", sub: "ความสูงถึงหลังคา" }, { title: "102 ชั้น" }, { title: "410 วัน", sub: "เวลาที่ใช้สร้าง" }], at: ["@a7:สามร้อย", "@a7:หนึ่งร้อย", "@a7:สี่ร้อย"] },
    a8: { type: "canvas", bg: "hall", cam: "push", props: [
      { prop: "sign", x: 540, y: 380, words: [["OPEN", 0.4, 0], ["DAILY", "@a8:ทุกวัน", 1]], w: 600, h: 190, size: 56, in: "none", t: 0 },
      { prop: "elevator", x: 540, y: 890, w: 480, h: 700, s: 0.95, open: "@a8:ต้อนรับ", t: 0.3, in: "rise" } ] },
  },
};
// genhaha:a56843e0cdf2
