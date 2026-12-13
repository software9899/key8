# trading-explainer craft — script, scene data, safety

Read this before writing `captions.js` and `scene.js`. Names you can use: `node "$TX" catalog`.

## 1. Finance safety (every clip, not optional)
- **Education only.** A clip explains how a thing works (what a short is, what a pip is, why leverage magnifies losses, how to read a candle). It never tells the viewer what to buy or sell, when to enter, or what the price will do.
- **Refuse** to write: buy/sell signals, entries/exits "for tomorrow", price targets or predictions, "guaranteed", "sure", "easy" or "fast" profit, encouragement to use leverage, personalised advice ("with your 10,000 baht you should..."). Offer the teaching version instead ("how traders read a breakout, with simulated data").
- **Data:** use the simulated generator (`market.gen` / `path`) or the user's OWN file imported with `tx-import.mjs --source "<where from>"`. Never type real prices from memory. Simulated data shows "ข้อมูลจำลอง" on the chart and in the education line by itself.
- **The education line** "ข้อมูลจำลอง · เพื่อการศึกษา · ไม่ใช่คำแนะนำการลงทุน" is on by default (with a data source: "ข้อมูล: <source> · เพื่อการศึกษา · ไม่ใช่คำแนะนำการลงทุน"). The validator refuses `edu: false` (and a custom `edu.text` without those words) whenever the clip shows a position, an order, P/L, margin or leverage, and warns on signal / target / promise words in the script.
- Showing a loss is as important as showing a gain; when P/L appears, say it is an example. Leverage: always say it magnifies losses too.
- No real brokers, exchanges, apps, influencers or people on screen or in the script. Generic instrument names (EUR/USD, BTC/USD, XAU/USD, "หุ้นตัวอย่าง") only.
- Put `video.json -> story.data` = "simulated" or the source, and `publish.sources` = the pages you used for definitions.

## 2. Script (captions.js)
- One idea per shot, 6-10 s per shot reads well for a lesson (the checker warns under 3 s). 20-60 s clips; split longer lessons.
- Thai about 14.4 characters per second; numbers in `say` as Thai words. `t` = subtitle ([word] = accent colour, {words} = never broken). `pause: 2.5` before a line = thinking time (quizzes).
- Shape that works: term (concept card) -> example on the chart -> what can go wrong (warning / liquidation / stop) -> quiz or recap. A natural closing, different every clip.

## 3. Definitions checked online (2026-11-12) — use these wordings or check your own
| term | wording used in the demos | source |
|---|---|---|
| short | a position that gains when the price falls and loses when it rises | FINRA, "Short Interest - What It Is, What It Is Not" (finra.org/investors/insights/short-interest) |
| leverage | magnifies both gains and losses | CFTC, "Eight Things You Should Know Before Trading Forex" (cftc.gov customer advisory) |
| margin call / forced close | if the deposit is not enough, add money or the position is closed | the same CFTC advisory; FINRA Rule 2264 margin disclosure |
| spread | the difference between the bid and the ask price | SEC, "Spread" (sec.gov/answers/spread.htm) |
| pip | for most currency pairs the 4th decimal (0.0001); JPY pairs 0.01 | education glossaries of two large regulated brokers - not a regulator page: say "คู่เงินส่วนใหญ่" |
| 20x leverage | initial margin 1/20 = 5 %, so roughly a 5 % move against you uses it up | arithmetic; CFTC margin example. Real liquidation comes earlier (maintenance margin, fees): say "ประมาณการ" |
| EMA | EMA = (price - previous EMA) x 2/(N+1) + previous EMA | StockCharts ChartSchool (seeding differs between platforms) |
| ATR | true range = max(H-L, abs(H-prev C), abs(L-prev C)), Wilder 14-period smoothing | StockCharts ChartSchool |
| VWAP | cumulative(volume x typical price) / cumulative(volume), typical = (H+L+C)/3, resets each session | StockCharts ChartSchool |
| funding (perpetual) | periodic payments between longs and shorts that pull the perpetual price toward spot; interval varies | academic paper "Fundamentals of Perpetual Futures" (arXiv 2212.06888) |
Anything else: check it, or say "ความรู้ทั่วไป" and keep it general. Session hours on the forex band and the funding chip in the header are decoration (approximate / simulated).

## scene.js (window.TX_SCENE) — top-level keys
`theme` terminal-dark | paper-light | ink-green · `palette` green-up | red-up (Asian convention) | cb-safe (blue/orange) · `pair` · `source` · `watermark` · `market` · `chart.style` · `indicators[]` · `steps[]` (chapter icons, top band) · `lessons{}` · `panels.initial` · `events[]` · `mascot` · `narrator.bar` · `edu` (false or `{text}`; on by default) · `plan` · `toasts` · `markerSecs`.

### market
`kind`: **stock** (THB, tick 0.05, lots of 100, "หุ้น"), **crypto** (BTC/USDT-style perp: 1 decimal, qty 3 decimals, Funding label, 24/7 axis with dates), **forex** (EUR/USD 5 digits, pip 0.0001, lots × 100,000, spread, Asia/London/NY session bands — approximate hours), **futures** (multiplier `mult`, expiry chip), **index** (points, daily axis), **commodity** (XAU/USD). Each preset sets decimals, tick, axis width, time axis, Thai/English labels (`L`, override with `labels`), units used on chips/cards and a default volatility for the generator. Override any field (`pair`, `decimals`, `mult`, `tf`, `axis`, …).

ONE price source:
- `path: [{ at, p, noise }]` — guide keyframes on caption times (exact narration sync; fills happen on touch);
- `gen: { seed, start, bars, steps: [{ kind: trend|range|spike|gap|revert|squeeze, … }] }` — hypothetical bars replayed one per `candleSecs` from `replayAt`;
- `data: { source, interval, cols, rows }` — the creator's own OHLC(V) rows (paste with `node tx-import.mjs` (in the project folder)). **`source` present → the badge, watermark and education line show "ที่มา: …"; absent/null → "ข้อมูลจำลอง".** Rows are checked (high ≥ low, high ≥ open/close, low ≤ open/close, times increasing, volume ≥ 0).

### events (`at` = caption time)
orders: `limit` `stop` `takeProfit` `move` `cancel` `close` `market` (walks levels) · `stop.walk` (slippage) · drawings: `hline` (`kind` support|resistance) `trendline` `fib` `box` (`kind` support|resistance|demand|supply|range|note) `gap` `arrow` `callout` `liq` (price, or `for` + `lev`) `zone` (risk/reward) `posTool` `note` · `remove` `toolMove` · view: `panels` (preset/set/height) `zoom` (target, scale, callout) `focus` `highlight` `indicator` (show/hide) `chartStyle` · `lesson` (show card) · `image` (`mode` pip|side|full, `src` assets/…, `alt`, `caption`, `kb`, `marks`) · `mascot` (`mode`).
Candle references: `{ c, p }` (c = offset from the first replayed candle, negative = history) or `{ i, on: "high"|"low"|"open"|"close" }` (data row index).

### panel presets
full · chart-only · chart+plan · chart+book · chart+depth · plan-focus · plan-only · checklist · chart+lesson · lesson-focus · **lesson-full** (cards over the whole content area). Keys: chart book tape plan pnl vol sub toolbar recap lesson depth header height.

### lesson card types
trading: ticket · contract · position · margin · leverage · rows — teaching: **concept** (term, en, def, `diagram`: candle | longshort | leverage | spread | pip | liquidation | stoploss | funding) · **example** (worked lines + result) · **compare** (a/b; default long vs short) · **quiz** (q, 2–4 options, answer, askAt, thinkAt, revealAt, explain) · **glossary** (term chips) · **warning** · **checklist** · **recap** (numbered) · **risk** (disclaimer card) · **pause** (pause for thought) — images: **image** (marks + ken-burns + caption) · **news** (generic news layout, "ตัวอย่างข่าวสมมติ" unless `source`) · **wipe** (before/after).

### mascot
`mascot: { mode: corner|small|hidden|none, at, cues: [{ at, pose, expr, target }], mouth? }`, per scene `{type:"mascot", mode}`. Poses idle/present/point/think/cheer/steady; expressions neutral/explaining/happy/calm/thinking; ~60 named targets (chart parts, drawings, card parts, image marks). With `none` the subtitle lane and the education line widen to the full width and `narrator.bar` shows a voice-level bar.


## 4. Look rules
- Canvas 1080x1920, 30 fps, pure function of time (no `Math.random`, `Date.now`). Text only in y 250-1520, nothing with text right of x 960 below y 900; numbers in panels >= 22 px; subtitles 46 px.
- Themes: `terminal-dark` (default), `paper-light` (classroom), `ink-green`; palettes `green-up`, `red-up` (Asian convention), `cb-safe` (blue/orange, colour-blind safe).
- Mascot is optional: `mascot: { mode: "none" }` (default for new clips) = full-width subtitles + a voice-level bar. Use the mascot only when the user asks for one.
- Never: emoji, glass cards, shake, broker logos, real people, "to the moon" imagery.

## 5. Known weak spots (be honest with the user)
- Axis / legend / volume numbers are 17-19 px (small on a phone).
- Quiz and glossary cards in `lesson-full` leave the lower third empty; fill it with more terms or use `chart+lesson`.
- A liquidation line far from the price squeezes the chart scale; a callout can sit on a Fibonacci label (the kit does not dodge).
- The first shot is often short; give the hook at least 3-4 s.
- Nobody has listened to the demo voices or watched the motion end to end; only still frames were checked.

## 6. Commands
`new <slug> [--blank | --example crypto]` · `sync` · `lint` · `catalog` · `voice` · `check` · `snapshot --at 1,5,9` · `cover --at 3` · `render` · `frames --video renders/<slug>-final.mp4 --every 3`. Your own prices: `node tx-import.mjs prices.csv --source "…" --last 80 --write scene.js` inside the project.
<!-- genhaha:9a081f76eea2 -->
