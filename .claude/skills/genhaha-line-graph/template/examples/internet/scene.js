// internet-th — the POC (projects/poc_0511/2026-11-05-1358_graph-th) remade through the data format: light theme, line, people intro, drop payoff.
// Data: World Bank WDI IT.NET.USER.ZS (ITU), Thailand 2000–2024 → data/worldbank_THA_IT.NET.USER.ZS.json
window.LG_SCENE = {
  theme: "light",
  kind: "line",
  seed: 1,
  grid: 2,
  tip: "ring",
  title: "คนไทยที่ใช้อินเทอร์เน็ต (% ของประชากร)",
  source: "ที่มา: World Bank / ITU · IT.NET.USER.ZS · ไทย 2000–2024",
  unit: { suffix: "%", decimals: 1 },
  x: { from: 2000, to: 2024 },
  y: [3.69, 5.56, 7.53, 9.3, 10.68, 15.03, 17.16, 20.03, 18.2, 20.1, 22.4, 23.67, 26.46, 28.94, 34.89, 39.32, 47.5, 52.89, 56.82, 66.65, 77.84, 85.27, 87.98, 89.54, 90.87],
  ticks: [2000, 2005, 2010, 2015, 2020, 2024],
  intro: {
    mode: "people",
    n: 100,
    on: 4,
    on_at: "@a1:สี่คน",
    label: "คนไทย 100 คน"
  },
  beats: {
    s1: { to: 2000 },
    s2: { to: 2010 },
    s3: { to: 2017 },
    s4: { to: 2020 },
    s5: { to: 2024 }
  },
  refs: [
    { y: 50, label: "ครึ่งประเทศ", at: "@a3:ครึ่ง" }
  ],
  bands: [
    { from: 2020, to: 2021, label: "ช่วงโควิด", at: "@a4:อยู่บ้าน" }
  ],
  payoff: { mode: "drop" },
  sfx: { land: "pop", mul: 0.45 }
};
// genhaha:8a12695c43f7
