// cinematic-wall · demo "สงครามนกอีมู" (1932). DATA ONLY: one statement, no functions (same shape as an MCP style's scene).
// Every key: cinematic-wall sync --catalog · guide: references/cinematic-wall-craft.md
// Clusters sit left to right on one wall in the order written; item x/y are offsets from the cluster centre (world px, 4K at zoom 1).
// Times hang on caption keys: "e2" line start · "e2>" line end · "e2@นกอีมู" when that word is said · "+0.3".
// No `shots` → automatic camera: one push per line on the first thing that lands in it, a wide pull-back at the end.
// Photos: public domain (Wikimedia Commons), credits in THIRD-PARTY.md. Your own photos go in assets/photos/.
const SCENE = {
  look: "wall", grade: "sepia",
  hook: { lines: ["สงครามที่", "[นกชนะ]"], until: "e1>" },
  clusters: {   // keyed by the script's shot ids where a cluster is that chapter (extra clusters may use any name)
    war: { items: [
      { type: "text", text: "WESTERN AUSTRALIA · 1932", y: -1900, size: 230, bar: "yellow", color: "ink", at: "e1+0.1", type_on: 0.5 },
      { id: "soldiers", type: "photo", src: "assets/photos/soldiers.jpg", w: 2700, rot: -1.2, at: "e1+0.3", label: "ทหารปืนใหญ่ออสเตรเลีย", labelAt: "e1@ทำสงคราม" },
      { id: "recall", type: "stamp", text: "ถอยทัพ", on: "soldiers", fx: 0.5, fy: 0.55, size: 330, rot: -9, at: "e6@เรียกกลับ" },
      { type: "text", text: "นกชนะ", y: 3300, size: 900, color: "white", at: "e7@นกชนะ-0.1", hit: 0.7 },
      { type: "pen", kind: "underline", y: 3560, w: 2600, h: 40, width: 40, at: "e7@นกชนะ+0.3" },
    ]},
    enemy: { items: [
      { id: "emus", type: "photo", src: "assets/photos/emus.jpg", w: 2500, rot: 1.5, at: "e2@ศัตรู", label: "ศัตรู" },
      { type: "counter", value: 20000, caption: "EMUS (ESTIMATE)", y: 2500, size: 620, at: "e2@สองหมื่น-0.2" },
    ]},
    farms: { map: { center: [-27.5, 131], span: 46, w: 8200, look: "period", places: { Campion: [-31.3, 118.6], Perth: [-31.95, 115.86] } }, items: [
      { type: "fill", regions: ["Australia"], color: "mustard", alpha: 0.55, at: "e3" },
      { type: "marker", place: "Campion", label: "CAMPION", side: "right", at: "e3@ตะวันตก-0.2" },
      { id: "fallow", type: "photo", src: "assets/photos/fallow.jpg", x: 5600, y: 300, w: 2200, rot: 2, at: "e3@ไร่ข้าวสาลี", label: "ไร่ที่ถูกเหยียบ", paper: false },
      { type: "string", from: "map:Campion", to: "fallow", at: "e3@ไร่ข้าวสาลี+0.1", dur: 0.6, keep: true },
    ]},
    end: { items: [
      { id: "gun", type: "photo", src: "assets/photos/lewis-gun.jpg", w: 2400, rot: -1.8, at: "e4@ปืนกล-0.1", label: "LEWIS GUN × 2" },
      { type: "counter", value: 10000, caption: "ROUNDS", y: 2350, size: 600, at: "e4@หนึ่งหมื่น-0.2" },
      { type: "dots", around: "gun", n: 34, r: 34, color: "cream", at: "e5@หนีกระสุน-0.3", until: "e5>" },
      { type: "stamp", text: "MISSED", on: "gun", fx: 0.5, fy: 0.5, size: 300, rot: 8, at: "e5@เกือบหมด" },
    ]},
  },
};
// genhaha:88aa269c9c45
