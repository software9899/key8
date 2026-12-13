// swiss-motion · blank: two shots to rewrite. DATA ONLY (one assignment, no code). Names: `swiss-motion catalog` · references/swiss-motion-craft.md
// palette: paper | ink | cobalt | moss      motion (per scene or per shot): snap | slide | scale | cascade | wipe | cut
// types: number · compare · statement · timeline · list · quote · bars · diagram
window.SW_SCENE = {
  palette: "paper", motion: "snap",
  lines: {},
  shots: {
    a1: { type: "statement", lines: ["บรรทัดแรก", "บรรทัดสอง"], hi: [1] },
    a2: { type: "number", kicker: "หัวข้อเล็ก", value: "42", unit: "%", label: "บอกว่าตัวเลขนี้คืออะไร", note: "ที่มาหรือหมายเหตุสั้นๆ", piece: { shape: "ring", value: 0.42 } },
  },
};
// genhaha:f20b33ea5eae
