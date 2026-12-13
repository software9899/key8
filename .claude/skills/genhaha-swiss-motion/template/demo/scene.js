// swiss-motion · demo "น้ำบนโลก (Water on Earth)": statement, number + waffle, compare, bars, flow diagram, list, closing statement.
// DATA ONLY: one assignment of plain data, no code. Every name you may use: `swiss-motion catalog` · references/swiss-motion-craft.md
window.SW_SCENE = {
  palette: "paper", motion: "snap",
  lines: {
    e2: { cap: ["พื้นผิวโลก", ["ราว 71%", "ราวเจ็ดสิบเอ็ดเปอร์เซ็นต์"], "เป็นน้ำทั้งนั้น"], hi: ["71%"] },
    e3: { cap: [["97% เป็นน้ำเค็ม", "เก้าสิบเจ็ดเปอร์เซ็นต์เป็นน้ำเค็ม"], "เหลือน้ำจืดแค่", ["3%", "สามเปอร์เซ็นต์"]], hi: ["3%"] },
  },
  shots: {
    e1: { type: "statement", lines: ["โลกมีน้ำ", "เยอะมาก", "แต่ดื่มได้", "นิดเดียว"], hi: [3], mark: "block", cut: 2, at: { line3: "@e1:แต่น้ำ" } },
    e2: { type: "number", kicker: "พื้นผิวโลกที่เป็นน้ำ", value: "71", unit: "%", label: "ของพื้นผิวโลก", note: "ตัวเลขโดยประมาณ", piece: { shape: "waffle", on: 71, col: "accent" } },
    e3: { type: "compare", motion: "slide", kicker: "น้ำทั้งหมดบนโลก", a: { label: "น้ำเค็ม", value: "97", unit: "%" }, b: { label: "น้ำจืด", value: "3", unit: "%", note: "ใช้ได้จริงน้อยกว่านี้อีก" }, winner: "b" },
    e4: { type: "bars", motion: "cascade", kicker: "น้ำจืดอยู่ที่ไหน", unit: "%", hi: [2], items: [{ label: "น้ำแข็งและธารน้ำแข็ง", value: 69, text: "ราว 69%" }, { label: "น้ำใต้ดิน", value: 30, text: "ราว 30%" }, { label: "น้ำผิวดินและอื่นๆ", value: 1, text: "ราว 1%" }] },
    e5: { type: "diagram", motion: "wipe", title: "น้ำหมุนเวียน", pieces: [
      { shape: "node", box: [0, 3, 4, 2], text: "แดดทำให้ระเหย" }, { shape: "disc", box: [4, 3, 2, 2], col: "accent" },
      { shape: "arrow", box: [1, 5, 2, 1], dir: "down" },
      { shape: "node", box: [0, 6, 4, 2], text: "รวมเป็นเมฆ" }, { shape: "halfdisc", box: [4, 6.2, 2, 1.6], col: "mute" },
      { shape: "arrow", box: [1, 8, 2, 1], dir: "down" },
      { shape: "node", box: [0, 9, 4, 2], text: "ตกเป็นฝน", fill: true, col: "accent" }, { shape: "dotgrid", box: [4, 9, 2, 2], cols: 5, rows: 5, on: 25, col: "ink" } ] },
    e6: { type: "list", motion: "scale", kicker: "ใช้น้ำให้คุ้ม", items: [{ label: "ปิดก๊อกตอนแปรงฟัน" }, { label: "ซ่อมก๊อกที่รั่ว", sub: "หยดเล็กๆ ก็เสียน้ำทุกวัน" }, { label: "รดต้นไม้ตอนเช้า", sub: "น้ำระเหยทิ้งน้อยกว่า" }] },
    e7: { type: "statement", motion: "cut", lines: ["น้ำจืดมีน้อย", "ใช้ทีละนิด", "ให้พอกันทุกคน"], hi: [2] },
  },
};
// genhaha:f20b33ea5eae
