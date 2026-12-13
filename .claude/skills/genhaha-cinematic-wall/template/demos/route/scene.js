// recipe TRAVEL ROUTE: look paper · grade natural · hook = two numbers · first picture = the map · routes + markers on a real map, tag plates on a timeline layout, a name-badge ending (end: "trip3"). Map places are [lat, lon]; a place used by a marker must be listed in map.places. No photos needed.
const SCENE = {
  look: "paper", grade: "natural", flow: "auto",
  hook: { lines: ["700 + 135", "[กิโลเมตรสู่ปาย]"], until: "e1>", pos: "top-left" },
  end: "trip3",
  clusters: {
    route: { map: { center: [15.5, 100.5], span: 14, w: 8200, look: "period", places: { Bangkok: [13.75, 100.5], ChiangMai: [18.79, 98.98], Pai: [19.36, 98.44] } }, items: [
      { type: "fill", regions: ["Thailand"], color: "mustard", alpha: 0.5, at: "e1+0.1" },
      { type: "marker", place: "Bangkok", label: "กรุงเทพ", side: "right", color: "ink", at: "e1@กรุงเทพ" },
      { type: "route", from: "map:Bangkok", to: "map:ChiangMai", bend: 0.1, color: "red", width: 46, at: "e2@ขึ้นเหนือ", dur: 1.6 },
      { type: "marker", place: "ChiangMai", label: "เชียงใหม่", side: "right", color: "ink", at: "e2@เชียงใหม่" },
      { id: "km1", type: "plate", style: "dymo", text: "ราว 700 กม.", size: 220, x: 900, y: -200, at: "e2@700" },
      { type: "route", from: "map:ChiangMai", to: "map:Pai", bend: -0.25, color: "red", width: 46, at: "e3@ขึ้นเขา", dur: 1.2 },
      { type: "marker", place: "Pai", label: "ปาย", side: "left", color: "ink", at: "e3@ปาย" },
      { id: "km2", type: "plate", style: "dymo", text: "ราว 135 กม.", size: 220, x: -2100, y: -1900, at: "e3@135" },
    ]},
    stops: { layout: "timeline", pad: 700, items: [
      { type: "plate", style: "tag", text: "กรุงเทพ", sub: "เริ่มต้น", size: 260, at: "e4+0.2" },
      { type: "plate", style: "tag", text: "เชียงใหม่", sub: "พักรถ", size: 260, at: "e4+1.0" },
      { id: "pai", type: "plate", style: "tag", text: "ปาย", sub: "ถนนโค้งต่อเนื่อง", size: 260, at: "e5+0.2" },
      { id: "t3", type: "counter", value: 3, suffix: " ชม.", caption: "เชียงใหม่ ถึง ปาย ราว", size: 520, at: "e5@สามชั่วโมง-0.2" },
    ]},
    end: { layout: "grid", cols: 2, pad: 300, items: [
      { type: "note", text: "ตลาดเย็น", color: "yellow", w: 1250, at: "e6+0.3" },
      { type: "note", text: "กาแฟ หุบเขา", color: "green", w: 1250, at: "e6+1.0" },
      { id: "trip3", type: "plate", style: "badge", text: "3 วัน 2 คืน", sub: "ลองไปสักครั้ง", size: 300, color: "teal", at: "e7+0.2" },
    ]},
  },
};
// genhaha:88aa269c9c45
