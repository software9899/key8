// recipe MONEY CASE: look graphpaper · grade natural · hook = a question · first picture = a huge counter · layouts row / grid · ending = a summary list + a closing question card (end: "last"). No photos needed. flow: "auto" = clusters run left to right in 16:9 and top to bottom in 9:16.
const SCENE = {
  look: "graphpaper", grade: "natural", flow: "auto",
  hook: { lines: ["เงิน 100 บาท", "[หายไปไหน?]"], until: "e1>", pos: "top-left" },
  end: "last",
  clusters: {
    now: { layout: "row", pad: 500, items: [
      { id: "c100", type: "counter", value: 100, suffix: " บาท", caption: "วันนี้", size: 640, at: "e1+0.2" },
      { id: "c55", type: "counter", value: 55, from: 100, suffix: " บาท", caption: "ซื้อของได้เท่านี้ ในอีก 20 ปี", size: 640, color: "red", at: "e2@55", dur: 1.4 },
      { id: "assume", type: "plate", style: "dymo", text: "สมมติ เงินเฟ้อ 3% ต่อปี คงที่", size: 150, at: "e2+2.2" },
    ]},
    why: { layout: "row", pad: 500, items: [
      { id: "decay", type: "timeline", w: 4800, dur: 2.4, ticks: [["วันนี้", "100 บาท", "e3+0.3"], ["5 ปี", "ราว 86", "e3+1.0"], ["10 ปี", "ราว 74", "e3+1.7"], ["20 ปี", "ราว 55", "e3@3"]], at: "e3+0.2" },
      { id: "bowl", type: "receipt", title: "ก๋วยเตี๋ยว 1 ชาม", sub: "ราคาเดา สมมติเฟ้อ 3%", rows: [["วันนี้", "50 บาท"], ["อีก 20 ปี", "ราว 90 บาท"]], total: ["แพงขึ้น", "ราว +80%"], at: "e4+0.2", rot: 2 },
    ]},
    fix: { layout: "grid", pad: 420, items: [
      { id: "tips", type: "list", w: 3200, title: "ตัวเลือกที่คนมักพูดถึง", mark: "check", items: ["ออมสม่ำเสมอ", "ดูผลตอบแทนเทียบเงินเฟ้อ", ["ให้เงินทำงาน กระจายความเสี่ยง", "e6@ให้เงินทำงาน"]], at: "e5+0.2" },
      { type: "note", text: "ไม่ใช่คำแนะนำการลงทุน", color: "pink", w: 1300, at: "e6+1.6" },
      { id: "q", type: "headline", kicker: "คำถามท้ายคลิป", text: "เงินเก็บของคุณ โตทันราคาของไหม?", w: 3600, size: 200, at: "e7+0.2" },
    ]},
  },
};
// genhaha:88aa269c9c45
