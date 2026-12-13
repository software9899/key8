// pen-plotter · demo "หอไอเฟลสูงขึ้นในหน้าร้อน": title + tower, big number, atoms (cold vs hot), measure arrow, winter, bridge joint, summer vs winter.
// DATA ONLY: one assignment of plain data, no code. Every name you may use: `pen-plotter catalog` · references/pen-plotter-craft.md
// machine: "full" (rail + head + pen, default) | "pen" (only the pen) | "none" (no machine, lines just appear)  — add it next to paper/pen below.
window.PP_SCENE = {
  paper: "cream", pen: "black", accent: "red", seed: 11, frame: true,
  lines: {
    e2: { cap: ["เพราะทั้งหอเป็นโครงเหล็ก", ["หนักราว 7,300 ตัน", "หนักราวเจ็ดพันสามร้อยตัน"]], hi: ["7,300 ตัน"] },
    e4: { cap: ["เหล็กทั้งโครงจึงยืดออก", ["ยอดหอสูงขึ้นได้ราว 15 ซม.", "ยอดหอสูงขึ้นได้ราวสิบห้าเซนติเมตร"]], hi: ["15 ซม."] },
  },
  shots: {
    e1: { items: [
      { text: "หอไอเฟล", y: 400, size: 160, at: 0.3 },
      { draw: "tower", x: 520, y: 945, s: 3.0, at: "@e1:สูงขึ้น" },
      { draw: "sun", x: 210, y: 640, s: 0.75, pen: "orange", at: "@e1:หน้าร้อน" },
      { draw: "arrow", x: 860, y: 1180, to: [860, 680], pen: "red", headSize: 34 },
    ] },
    e2: { items: [
      { text: "โครงเหล็ก", y: 390, size: 120, fill: "none" },
      { path: [[150, 620], [930, 620], [930, 740], [150, 740]], close: true },
      { path: [[150, 740], [215, 620], [280, 740], [345, 620], [410, 740], [475, 620], [540, 740], [605, 620], [670, 740], [735, 620], [800, 740], [865, 620], [930, 740]] },
      { text: "7,300 ตัน", y: 960, size: 180, pen: "red", at: "@e2:เจ็ดพัน" },
      { draw: "underline", x: 540, y: 1090, w: 640, wavy: true, pen: "red" },
    ] },
    e3: { items: [
      { draw: "thermometer", x: 540, y: 520, s: 1.3, level: 0.85, at: 0.25 },
      { draw: "particles", x: 290, y: 1000, gap: 62, r: 20, label: "เย็น", pen: "blue", at: "@e3:อะตอม" },
      { draw: "arrow", x: 420, y: 1000, to: [620, 1000] },
      { draw: "particles", x: 800, y: 1000, gap: 92, r: 20, jiggle: true, label: "ร้อน", pen: "red", at: "@e3:ขยับ" },
    ] },
    e4: { items: [
      { draw: "tower", x: 430, y: 975, s: 3.0, fill: "none", at: 0.2 },
      { draw: "line", x: 250, y: 560, to: [760, 560], dash: true, pen: "red", at: "@e4:ยอดหอ" },
      { draw: "measure", x: 740, y: 640, to: [740, 560], label: "+15 ซม.", size: 64, pen: "red" },
      { text: "ยืดออก", x: 760, y: 1120, size: 96, fill: "none", at: "@e4:ยืดออก" },
    ] },
    e5: { items: [
      { draw: "snowflake", x: 780, y: 520, s: 1.1, pen: "blue", at: 0.2 },
      { draw: "tower", x: 430, y: 985, s: 2.8, pen: "blue", at: "@e5:เหล็กหดตัว" },
      { draw: "arrow", x: 780, y: 760, to: [780, 1080], pen: "blue", headSize: 34, at: "@e5:เตี้ยลง" },
      { text: "หดตัว", x: 780, y: 1180, size: 84, pen: "blue", fill: "none" },
    ] },
    e6: { items: [
      { text: "เว้นช่องให้เหล็กยืด", y: 420, size: 104, fill: "none", at: 0.2 },
      { draw: "bridge", x: 540, y: 820, s: 4.0, gap: true, at: "@e6:สะพาน" },
      { draw: "ring", x: 540, y: 835, rx: 110, ry: 80, pen: "red", at: "@e6:เว้นช่อง" },
      { draw: "arrow", x: 380, y: 1260, to: [500, 1190], bend: 30, pen: "red" },
      { text: "ร้อนยืด เย็นหด", x: 360, y: 1300, size: 56, pen: "red", fill: "none" },
    ] },
    e7: { items: [
      { draw: "tower", x: 290, y: 1000, s: 2.4, pen: "red", fill: "none", at: 0.2 },
      { draw: "sun", x: 290, y: 540, s: 0.8, pen: "orange", at: "@e7:หน้าร้อน" },
      { draw: "tower", x: 790, y: 1000, s: 2.0, pen: "blue", fill: "none", at: "@e7:หน้าหนาว" },
      { draw: "snowflake", x: 790, y: 640, s: 0.8, pen: "blue" },
      { text: "สูงกว่านิดหน่อย", y: 1250, size: 80, fill: "none", pen: "red", at: "@e7:นิดหน่อย" },
    ] },
  },
};
// genhaha:8a088b49e74b
