// recipe SCIENCE MYSTERY: look cyanotype · grade natural · hook = a claim · first picture = a brass plate with a ring of sticky notes · layouts ring / column / grid · a timeline of wavelengths · ending = the open question (end: "last"). No photos needed.
const SCENE = {
  look: "cyanotype", grade: "natural", flow: "auto",
  hook: { lines: ["แสงสีฟ้า", "[ชนะ] ทุกสี"], until: "e1>", pos: "top-right" },
  end: "last",
  clusters: {
    light: { layout: "ring", hub: "sun", items: [
      { id: "sun", type: "plate", style: "brass", text: "แสงแดด", sub: "ดูเป็นสีขาว", size: 260, at: "e1+0.2" },
      { id: "nr", type: "note", text: "แดง", color: "pink", w: 1000, at: "e1@ผสม" },
      { id: "ny", type: "note", text: "เหลือง", color: "yellow", w: 1000, at: "e1@ผสม+0.3" },
      { id: "ng", type: "note", text: "เขียว", color: "green", w: 1000, at: "e1@ผสม+0.6" },
      { id: "nb", type: "note", text: "ฟ้า", color: "blue", w: 1000, at: "e1@ผสม+0.9" },
      { type: "pen", kind: "ellipse", on: "nb", fx: 0.5, fy: 0.5, w: 1500, h: 1250, width: 30, color: "white", at: "e2@กระเจิง" },
    ]},
    why: { layout: "column", pad: 380, items: [
      { id: "spec", type: "timeline", w: 4600, dur: 2.2, ticks: [["400 nm", "ม่วง", "e2+0.4"], ["450 nm", "ฟ้า", "e2+1.2"], ["550 nm", "เขียว", "e3-0.5"], ["700 nm", "แดง", "e3+0.2"]], at: "e2+0.2" },
      { id: "six", type: "counter", value: 6, prefix: "ราว ", suffix: " เท่า", caption: "ฟ้าถูกกระเจิงมากกว่าแดง", size: 560, color: "white", at: "e3@6-0.2" },
    ]},
    sunset: { layout: "grid", pad: 420, items: [
      { id: "day", type: "list", w: 2500, title: "เที่ยงวัน", mark: "dot", items: ["แสงผ่านอากาศสั้น", "ฟ้ากระเจิงทั่วฟ้า", ["เรามองเห็นฟ้า", "e4@ฟ้า"]], at: "e4+0.2" },
      { id: "eve", type: "list", w: 2500, title: "ตอนเย็น", mark: "dot", accent: "orange", items: ["แสงผ่านอากาศยาวกว่า", "ฟ้าหายไปก่อน", ["เหลือสีแดงส้ม", "e6@สีแดงส้ม"]], at: "e5+0.4" },
      { id: "q", type: "headline", kicker: "ภาคต่อ", text: "แล้วทำไมท้องฟ้าไม่เป็นสีม่วง?", w: 3500, size: 200, at: "e7+0.2" },
    ]},
  },
};
// genhaha:88aa269c9c45
