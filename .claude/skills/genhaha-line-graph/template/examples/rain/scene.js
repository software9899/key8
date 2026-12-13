// rain-bkk — line-graph example 3: neon theme, bars, month axis, ticker intro (the year rewinds), zoom payoff, monsoon band.
// Data: Open-Meteo Historical Weather API (ERA5 reanalysis, model estimate) daily precipitation_sum at 13.75N 100.5E, summed per month →
// https://archive-api.open-meteo.com/v1/archive?latitude=13.75&longitude=100.5&start_date=2024-01-01&end_date=2024-12-31&daily=precipitation_sum&timezone=Asia%2FBangkok
window.LG_SCENE = {
  theme: "neon",
  kind: "bars",
  seed: 3,
  title: "ฝนรายเดือน กรุงเทพฯ ปี 2024 (มม.)",
  source: "ที่มา: Open-Meteo (ERA5 ค่าประมาณจากแบบจำลอง) 13.75N 100.5E",
  unit: { suffix: " มม.", decimals: 0 },
  x: ["2024-01", "2024-02", "2024-03", "2024-04", "2024-05", "2024-06", "2024-07", "2024-08", "2024-09", "2024-10", "2024-11", "2024-12"],
  readout: "",
  y: [13.6, 19.9, 66.5, 5.3, 269.7, 178.8, 331.9, 162.5, 293.9, 219, 66.4, 9.5],
  intro: { mode: "ticker", on_at: "@r1:มกราคม" },
  beats: {
    s1: { to: "2024-01" },
    s2: { to: "2024-04" },
    s3: { to: "2024-05" },
    s4: { to: "2024-07" },
    s5: { to: "2024-12" },
    s6: {}
  },
  bands: [
    { from: "2024-05", to: "2024-10", label: "หน้าฝน", at: "@r3:พฤษภาคม" }
  ],
  payoff: {
    mode: "zoom",
    x: "2024-07",
    scale: 1.5,
    text: "ทั้งปีราว 1,640 มม.",
    at: "@r6"
  },
  sfx: { land: "pop", mul: 0.45 }
};
// genhaha:8a12695c43f7
