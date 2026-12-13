// cinematic-wall · blank skeleton. DATA ONLY: one statement `const SCENE = {...}`, no functions. Every key: cinematic-wall sync --catalog
// Put your photos in assets/photos/ and add { type: "photo", src: "assets/photos/<file>.jpg", w: 2400, label: "…", at: "o1" } items.
const SCENE = {
  look: "wall", grade: "sepia",
  hook: { lines: ["หัวเรื่อง", "[คำเด่น]"], until: "o1>" },
  clusters: [
    { id: "open", items: [
      { type: "text", text: "WHERE · WHEN", y: -1500, size: 230, bar: "yellow", color: "ink", at: "o1", type_on: 0.5 },
      { id: "card", type: "card", w: 2400, h: 1400, title: "หัวข้อการ์ด", lines: ["บรรทัดที่หนึ่ง", "บรรทัดที่สอง"], accent: "red", at: "o1+0.4" },
      { type: "stamp", text: "สำคัญ", on: "card", fx: 0.7, fy: 0.7, size: 260, at: "o1@แปลกใจ" },
    ]},
    { id: "close", items: [
      { type: "counter", value: 100, caption: "หน่วย", size: 700, at: "c1@หนึ่งร้อย-0.2" },
    ]},
  ],
};
// genhaha:88aa269c9c45
