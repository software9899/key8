// scene.js — DATA ONLY. Demo 2: forex, NO mascot (voice + subtitles + narrator bar), classroom theme paper-light with the
// colour-blind-safe up/down pair. Prices come from the behaviour generator (market.gen: range -> trend up -> pullback -> range ->
// squeeze breakout), hypothetical. Fibonacci from the swing low (row 38) to the swing high (row 58) and a zone at the pullback.
window.TX_SCENE = {
  shots: { s0: "pip: concept card + diagram", s1: "spread: concept card + bid/ask diagram", s2: "chart: a zone and a Fibonacci, drawing aids not predictions", s3: "glossary recap" },   // plan note per shot (not drawn)
  theme: "paper-light",
  palette: "cb-safe",
  market: {
    kind: "forex", pair: "EUR/USD", seed: 5, candleSecs: 1.0, replayAt: "c1-0.6", pad: [0.14, 0.12], tf: "15น.",
    gen: { seed: 5, start: 1.0842, bars: 92, steps: [
      { kind: "range", bars: 40, pct: 0.18 }, { kind: "trend", bars: 18, pct: 0.55 }, { kind: "trend", bars: 10, pct: -0.28 },
      { kind: "range", bars: 8, pct: 0.08 }, { kind: "squeeze", bars: 9, pct: 0.18, dir: "up" } ] },
  },
  chart: { style: "candles" },
  indicators: [
    { id: "ema", type: "ema", n: 20, color: "violet", show: true },
    { id: "vol", type: "vol", ma: 20, color: "cyan", show: true },
  ],
  steps: [{ at: "a1", icon: "concept" }, { at: "b1", icon: "concept" }, { at: "c1", icon: "fib" }, { at: "g1", icon: "recap" }],
  lessons: {
    pip: { type: "concept", title: "พิป (pip) คืออะไร", term: "พิป", en: "pip", def: "หน่วยวัดการขยับของราคาคู่เงิน คู่เงินส่วนใหญ่คือทศนิยมตำแหน่งที่ 4 (0.0001)",
      termAt: 0.2, defAt: "a1+1.0", diagram: "pip", diagramAt: "a2+0.3", from: "1.08500", to: "1.08510", pipText: "ตำแหน่งที่ 4 ขยับ 1 = 1 พิป (0.0001)", note: "ตัวเลขตัวอย่าง (ข้อมูลจำลอง)", noteAt: "a2+1.2" },
    spread: { type: "concept", title: "สเปรด (Spread) คืออะไร", term: "สเปรด", en: "Spread", def: "ส่วนต่างระหว่างราคาเสนอซื้อ (Bid) กับราคาเสนอขาย (Ask)",
      termAt: "b1", defAt: "b1+0.6", diagram: "spread", diagramAt: "b1+1.4", bid: "1.08500", ask: "1.08512", spreadText: "ส่วนต่าง 0.00012 = 1.2 พิป (ตัวอย่าง)" },
    words: { type: "glossary", title: "ทวนศัพท์", cols: 2, terms: [
      { at: "g1+0.5", term: "พิป", en: "pip", def: "หน่วยการขยับของราคา" },
      { at: "g1+1.2", term: "สเปรด", en: "spread", def: "ส่วนต่าง Bid กับ Ask" },
      { at: "g1+1.9", term: "โซนราคา", en: "zone", def: "ช่วงราคาที่เราวาดไว้ดู" },
      { at: "g1+2.6", term: "ฟีโบนักชี", en: "Fibonacci", def: "เส้นสัดส่วนการย่อตัว" } ] },
  },
  panels: { initial: "lesson-full" },
  events: [
    { at: 0, type: "lesson", id: "pip" },
    { at: "b1-0.3", type: "lesson", id: "spread" },
    // the chart: 5-digit prices, sessions band, a zone, then a Fibonacci retracement (drawing tools, not predictions)
    { at: "c1-0.6", type: "panels", preset: "chart-only", dur: 0.9 },
    { at: "c1+1.0", type: "box", id: "Z1", kind: "support", c0: -9, from: 1.0862, to: 1.08662, label: "โซนราคา (วาดเอง)" },
    { at: "c1+2.4", type: "fib", id: "F1", from: { i: 38, on: "low" }, to: { i: 58, on: "high" }, label: "ฟีโบนักชี (สวิงต่ำ → สวิงสูง)" },
    { at: "c2+0.6", type: "callout", id: "C1", c: 2, on: "high", text: "เครื่องมือช่วยดู\nไม่ใช่คำทำนาย", color: "amber" },
    { at: "g1-0.4", type: "panels", preset: "lesson-full", dur: 0.9 },
    { at: "g1-0.4", type: "lesson", id: "words" },
  ],
  mascot: { mode: "none" },
  narrator: { bar: true },
};
// genhaha:9a081f76eea2
