// variety-captions - demo "3 ความลับของปลาหมึกสาย": hook, three hearts, blue blood, cold water, brain + arms, nine brains, recap.
// DATA ONLY: one assignment of plain data, no code. Every name you may use: `variety-captions catalog` · references/variety-captions-craft.md
// palette: pop | candy | night | sunny    cam: punch | drift | push | pull | whip | rock | still    caption kinds: burst shake stamp swipe stack bounce tilt counter aside
window.VC_SCENE = {
  palette: "pop", bg: "rays", cam: "punch", seed: 11, flash: true,
  lines: {   // subtitle phrases in spoken order; ["shown", "as spoken"] shows digits while the voice says the words
    e1: { cap: ["รู้ไหมว่าปลาหมึกสาย", "มีความลับสุดแปลก", ["อยู่ 3 ข้อ", "อยู่สามข้อ"], "ฟังแล้วต้องร้องว้าว"] },
    e2: { cap: ["ข้อแรก มันมี", ["หัวใจ 3 ดวง", "หัวใจสามดวง"], "สองดวงสูบเลือดไปเหงือก", "อีกดวงสูบไปทั่วตัว"] },
    e3: { cap: ["ข้อสอง เลือดมันเป็นสีฟ้า", "เพราะใช้ทองแดงจับออกซิเจน", "แทนที่จะเป็นเหล็ก"] },
    e4: { cap: ["เลือดแบบนี้ทำงานได้ดี", "ในน้ำที่เย็นจัด", "และมีออกซิเจนน้อย"] },
    e5: { cap: ["ข้อสาม มีสมองหลักก้อนเดียว", "แต่เซลล์ประสาท", ["ราว 2 ใน 3", "ราวสองในสาม"], "อยู่ที่แขน"], hi: ["ราว 2 ใน 3"] },
    e6: { cap: ["แขนแต่ละข้างจึงตัดสินใจเองได้", "คนเลยล้อกันว่ามี", ["9 สมอง", "เก้าสมอง"]] },
    e7: { cap: ["ตัวเดียวเอง", ["หัวใจ 3 เลือดสีฟ้า", "หัวใจสาม เลือดสีฟ้า"], ["สมอง 9", "สมองเก้า"], "ใครจะคิดล่ะ"] },
  },
  shots: {
    e1: { cam: "punch", items: [
      { art: "octopus", x: 540, y: 1030, s: 2.2, face: "wink", color: "pink", anim: "pop", at: 0.1 },
      { cap: "ปลาหมึกสาย", kind: "bounce", y: 440, size: 200, color: "yellow", at: "@e1:ปลาหมึก" },
      { cap: "3 ความลับ!", kind: "tilt", y: 680, size: 120, color: "pink", at: "@e1:สามข้อ" },
      { fx: "sparkles", x: 540, y: 1000, r: 380, at: "@e1:ฟังแล้ว" } ] },
    e2: { cam: "punch", items: [
      { art: "octopus", x: 540, y: 1000, s: 2.4, face: "happy", color: "pink", at: 0.0 },
      { art: "heart", x: 420, y: 880, s: 0.55, anim: "pop", idle: "pulse", at: "@e2:สามดวง" },
      { art: "heart", x: 540, y: 845, s: 0.55, anim: "pop", idle: "pulse", at: "@e2:สามดวง+0.2" },
      { art: "heart", x: 660, y: 880, s: 0.55, anim: "pop", idle: "pulse", at: "@e2:สามดวง+0.4" },
      { cap: "ข้อ 1", kind: "tilt", y: 385, size: 110, color: "yellow", at: 0.15, until: "@e2:สามดวง-0.1" },
      { cap: "หัวใจ 3 ดวง!", kind: "burst", y: 540, size: 190, color: "pink", at: "@e2:สามดวง" },
      { cap: "ปลาหมึกสายมี", kind: "aside", y: 305, size: 76, color: "pink", at: "@e2:สามดวง" } ] },
    e3: { cam: "whip", bg: "rays", items: [
      { art: "drop", x: 540, y: 1000, s: 2.6, face: "shock", anim: "drop", at: "@e3:สีฟ้า-0.3" },
      { cap: "ข้อ 2", kind: "tilt", y: 385, size: 110, color: "yellow", at: 0.15, until: "@e3:สีฟ้า-0.1" },
      { cap: "เลือดสีฟ้า", kind: "stamp", y: 460, size: 170, color: "blue", at: "@e3:สีฟ้า" },
      { cap: "เพราะมี ทองแดง", kind: "swipe", y: 700, size: 100, color: "orange", at: "@e3:ทองแดง" },
      { art: "sweat", x: 880, y: 760, s: 0.9, anim: "pop", at: "@e3:ทองแดง+0.3" } ] },
    e4: { cam: "push", bg: "waves", items: [
      { art: "snowflake", x: 540, y: 1010, s: 2.6, color: "blue", anim: "spin", idle: "float", at: 0.2 },
      { cap: "เลือดสีฟ้าทำงานได้ดีใน", kind: "aside", y: 330, size: 72, color: "blue", at: 0.15, until: "@e4:เย็นจัด" },
      { cap: "น้ำเย็นจัด", kind: "shake", y: 470, size: 190, color: "blue", at: "@e4:เย็นจัด" },
      { cap: "ออกซิเจนน้อย", kind: "swipe", y: 700, size: 100, color: "lime", at: "@e4:ออกซิเจน" } ] },
    e5: { cam: "drift", bg: "dots", items: [
      { art: "brain", x: 540, y: 1120, s: 2.4, face: "smirk", color: "pink", anim: "pop", at: 0.1 },
      { cap: "ข้อ 3", kind: "tilt", y: 385, size: 110, color: "yellow", at: 0.15, until: "@e5:สมองหลัก-0.1" },
      { cap: "สมองเดียว?!", kind: "shake", y: 400, size: 180, color: "red", at: "@e5:สมองหลัก" },
      { cap: "ประสาท|อยู่ที่แขน|ราว 2 ใน 3", kind: "stack", y: 655, size: 96, colors: ["white", "yellow", "lime"], at: ["@e5:เซลล์ประสาท", "@e5:อยู่ที่แขน", "@e5:สองในสาม"] } ] },
    e6: { cam: "punch", bg: "rays", items: [
      { art: "octopus", x: 540, y: 1120, s: 1.7, face: "dizzy", color: "purple", anim: "pop", at: 0.0 },
      { art: "brain", x: 220, y: 900, s: 0.62, color: "pink", idle: "wiggle", at: "@e6:ตัดสินใจ" },
      { art: "brain", x: 860, y: 900, s: 0.62, color: "pink", idle: "wiggle", at: "@e6:ตัดสินใจ+0.2" },
      { cap: "สมอง", kind: "counter", y: 640, size: 300, color: "purple", from: 1, to: 9, dur: 0.9, at: "@e6:เก้า" },
      { cap: "แขนคิดเองได้", kind: "aside", y: 310, size: 76, color: "purple", at: 0.2, until: "@e6:คน-0.1" },
      { cap: "คนเลยล้อกันว่ามี", kind: "aside", y: 305, size: 70, color: "purple", at: "@e6:ล้อ" },
      { fx: "confetti", at: "@e6:เก้า+0.9" } ] },
    e7: { cam: "pull", bg: "stripes", items: [
      { art: "star", x: 540, y: 1080, s: 2.2, face: "wink", color: "yellow", anim: "spin", at: 0.2 },
      { cap: "ตัวเดียวเอง", kind: "aside", y: 330, size: 80, color: "yellow", at: 0.2, until: "@e7:หัวใจ-0.1" },
      { cap: "หัวใจ 3|เลือดสีฟ้า|สมอง 9", kind: "stack", y: 620, size: 150, colors: ["pink", "blue", "lime"], at: ["@e7:หัวใจ", "@e7:เลือดสีฟ้า", "@e7:สมองเก้า"] } ] },
  },
};
// genhaha:22c63ae22be0
