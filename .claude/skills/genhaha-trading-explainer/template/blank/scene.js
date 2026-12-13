// scene.js — DATA ONLY (one assignment, plain data, no functions). Every name: `trading-explainer catalog` · references/trading-explainer-craft.md
// Prices come from the seeded generator (market.gen) = hypothetical: the chart and the education line say "ข้อมูลจำลอง" by themselves.
// Your own data: node tx-import.mjs prices.csv --source "<where it is from>" --last 80 --write scene.js (then the line says "ข้อมูล: <source>").
window.TX_SCENE = {
  shots: { s0: "support: concept card", s1: "chart: a support zone, a drawing aid not a prediction" },   // plan note per shot (not drawn)
  theme: "paper-light",          // terminal-dark | paper-light | ink-green
  palette: "green-up",           // green-up | red-up | cb-safe
  market: {
    kind: "stock", pair: "หุ้นตัวอย่าง", seed: 3, candleSecs: 0.5, replayAt: "b1-0.6", pad: [0.14, 0.12], tf: "1D",
    gen: { seed: 3, start: 42.0, bars: 70, steps: [
      { kind: "range", bars: 30, pct: 0.06 }, { kind: "trend", bars: 14, pct: 0.12 }, { kind: "trend", bars: 10, pct: -0.08 }, { kind: "range", bars: 16, pct: 0.05 } ] },
  },
  chart: { style: "candles" },
  indicators: [{ id: "vol", type: "vol", ma: 20, color: "cyan", show: true }],
  steps: [{ at: "a1", icon: "concept" }, { at: "b1", icon: "chart" }],
  lessons: {
    what: { type: "concept", title: "แนวรับ (Support) คืออะไร", term: "แนวรับ", en: "Support", def: "ระดับราคาที่ในอดีตเคยมีแรงซื้อพยุงไว้ เป็นเครื่องมือช่วยดู ไม่ใช่คำทำนาย", termAt: 0.2, defAt: "a2" },
  },
  panels: { initial: "lesson-full" },
  events: [
    { at: 0, type: "lesson", id: "what" },
    { at: "b1-0.6", type: "panels", preset: "chart-only", dur: 0.9 },
    { at: "b1+1.0", type: "box", id: "Z1", kind: "support", c0: -40, from: 41.84, to: 41.94, label: "โซนแนวรับ (วาดเอง)" },
    { at: "b2+0.4", type: "callout", id: "C1", c: -2, on: "low", text: "เครื่องมือช่วยดู\nไม่ใช่คำทำนาย", color: "amber" },
  ],
  mascot: { mode: "none" },
  narrator: { bar: true },
};
// genhaha:9a081f76eea2
