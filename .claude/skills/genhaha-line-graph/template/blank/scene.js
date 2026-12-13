// LG_SCENE - the whole chart as DATA. Fields: see references/line-graph-craft.md (or: line-graph catalog). Required: y, beats.
// REPLACE the example numbers with REAL data and write the real source below: never invent numbers for a real topic (check warns on "TODO" / "สมมติ").
window.LG_SCENE = {
  theme: "light",
  title: "ลูกค้าต่อวัน (คน)",
  source: "ที่มา: TODO ใส่แหล่งข้อมูลจริง (ตัวอย่างสมมติ)",
  unit: { suffix: "", decimals: 0 },
  x: { from: 2020, to: 2025 },
  y: [12, 18, 40, 52, 71, 95],
  intro: { mode: "pictogram", n: 12, icon: "figure", label: "ลูกค้า 12 คน" },
  beats: { s1: { to: 2020 }, s2: { to: 2022 }, s3: { to: 2025 } },
  payoff: { mode: "ratio" },
  sfx: { land: "pop", mul: 0.5 }
};
// genhaha:8a12695c43f7
