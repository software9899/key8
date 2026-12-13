// rt-themes.js — the look/behaviour catalog of route-3d (docs/53-route-3d.md). DATA ONLY, read by rt-kit.mjs (browser) and tools/route-3d-sync.mjs (node: lint + --catalog).
// Add a theme / mode / preset / recipe here = a new name usable in scene.js (the lint picks it up automatically; re-run `node tools/route-3d-sync.mjs --write-schema`).
window.RT_LIB = {
  // ---------------------------------------------------------------- themes: colours of city, lights, cards, subtitles
  themes: {
    day: { use: "default: clean white model city in daylight (the map-route signature)",
      bg: "#eef0f1", ground: "#f7f7f5", pad: "#e6e6e2", park: "#d3e9c6", trees: ["#8fcd78", "#7cbf68"], water: "#9fcbf2", bank: "#dfe3e0", bridge: "#fafaf8",
      bldg: ["#ffffff"], bldgJitter: 0.045, hemi: ["#ffffff", "#cfd3d6", 1.9], sun: ["#ffffff", 1.55], shadow: 1,
      windows: null, edges: null, grid: null, glow: 0, lineEdge: "#ffffff", pin: "#f0483e",
      card: "#ffffff", ink: "#16181b", sub: "#6b6f75", subBg: "rgba(22,24,27,.86)", subInk: "#ffffff", lbl: "#77797c", halo: "#ffffff", bad: "#e5392f", good: "#16a34a" },
    night: { use: "evening / late commute / nightlife / 'the city never sleeps': dark blocks with glowing windows, neon route",
      bg: "#0b1120", ground: "#0f1626", pad: "#151d30", park: "#14301f", trees: ["#1f5a35", "#1a4a2c"], water: "#123050", bank: "#172238", bridge: "#26324a",
      bldg: ["#26324a", "#2a3651", "#222c42"], bldgJitter: 0.0, hemi: ["#7f95d0", "#0a0f1a", 1.0], pinGlow: 0.45, sun: ["#9fb4ff", 0.55], shadow: 0.6,
      windows: { color: "#ffd38a", color2: "#9fd8ff", p: 0.34, power: 1.25 }, edges: null, grid: null, glow: 0.22, lineEdge: "#0b1120", pin: "#ff4d5e",
      card: "#151d2e", ink: "#f4f6fb", sub: "#9aa6bf", subBg: "rgba(5,8,16,.88)", subInk: "#ffffff", lbl: "#9aa6bf", halo: "#0b1120", bad: "#ff5a63", good: "#34d399",
      modeColor: { walk: "#4ade80", bike: "#fb923c", car: "#38bdf8", train: "#c084fc", boat: "#2dd4bf" } },
    blueprint: { use: "planning / 'how it works' / engineering or infrastructure topics: navy paper, white line-work buildings, grid",
      bg: "#0f3a6b", ground: "#103d70", pad: "#164a84", park: "#1a5a7c", trees: ["#3d86b8", "#3478a8"], water: "#0b2f57", bank: "#14457b", bridge: "#2a5f97",
      bldg: ["#1d5592"], bldgJitter: 0.03, hemi: ["#ffffff", "#2a4f7a", 1.5], sun: ["#ffffff", 0.9], shadow: 0.45,
      windows: null, edges: { color: "#e8f1ff", w: 0.045 }, grid: { color: "#5f8fc4", step: 1 }, glow: 0.15, lineEdge: "#0f3a6b", pin: "#ffd23f", pinGlow: 0.2,
      card: "#0b2d55", ink: "#f2f7ff", sub: "#a9c4e6", subBg: "rgba(6,26,52,.9)", subInk: "#ffffff", lbl: "#cfe0f7", halo: "#0f3a6b", bad: "#ff7a6b", good: "#7ee2a8",
      modeColor: { walk: "#7ee2a8", bike: "#ffb86b", car: "#ffd23f", train: "#ff9de2", boat: "#7fe7ff" } },
    pastel: { use: "light / lifestyle / food / students / cute topics: candy-coloured blocks, soft light",
      bg: "#fbf3ee", ground: "#fff8f2", pad: "#f4e9e1", park: "#cdeccf", trees: ["#9fdc9a", "#86cf8b"], water: "#a8d8f5", bank: "#efe6de", bridge: "#fffaf6",
      bldg: ["#ffd6dc", "#cfe8ff", "#d9f2df", "#fff0c2", "#e6dcff", "#ffffff"], bldgJitter: 0.02, hemi: ["#ffffff", "#e8d6cc", 1.95], sun: ["#fff6ea", 1.35], shadow: 0.8,
      windows: null, edges: null, grid: null, glow: 0, lineEdge: "#ffffff", pin: "#ff5a7a",
      card: "#ffffff", ink: "#3b2b33", sub: "#8a7580", subBg: "rgba(59,43,51,.86)", subInk: "#ffffff", lbl: "#9b8790", halo: "#fff8f2", bad: "#e5486a", good: "#2fa36b",
      modeColor: { walk: "#2fbf71", bike: "#ff8a4c", car: "#5b8cff", train: "#a46bff", boat: "#22b8c9" } },
    dusk: { use: "going home / end of day / nostalgic or tired mood: peach blocks, long warm shadows, first lights on",
      bg: "#f3d2c1", ground: "#f6dccd", pad: "#ecc9b6", park: "#c9d9a8", trees: ["#8db36a", "#7aa25c"], water: "#9dbde0", bank: "#e9cdbd", bridge: "#f8e4d8",
      bldg: ["#fff4ee", "#fdeee6", "#f9e6dc"], bldgJitter: 0.02, hemi: ["#fff1e8", "#b39aa6", 1.75], sun: ["#ffc69e", 1.25], sunLow: true, shadow: 1,
      windows: { color: "#ffcf7a", color2: "#ffe6a8", p: 0.14, power: 0.75 }, edges: null, grid: null, glow: 0.12, lineEdge: "#fff3ea", pin: "#e8344e",
      card: "#fff7f2", ink: "#2e1d22", sub: "#8c6c70", subBg: "rgba(46,29,34,.86)", subInk: "#ffffff", lbl: "#8c6c70", halo: "#fff3ea", bad: "#d6334a", good: "#3a9a5b",
      modeColor: { walk: "#2f9e62", bike: "#e56b2f", car: "#7b4dff", train: "#c2185b", boat: "#1b8fa6" } },
  },

  // ---------------------------------------------------------------- travel modes: marker, line, icon, pace, camera distance
  modes: {
    walk:  { use: "short hops < 2 km, 'just walk there'", icon: "footprints", color: "#16a34a", line: "dots", width: 0.24, marker: "walker", ease: "linear", dist: 36, label: "เดิน" },
    bike:  { use: "bicycle / motorbike taxi / scooter", icon: "bike", color: "#f97316", line: "solid", width: 0.24, marker: "bike", ease: "sine", dist: 44, label: "ปั่น" },
    car:   { use: "car / taxi / ride-hailing / bus (default)", icon: "car-front", color: "#2f7cf6", line: "solid", width: 0.34, marker: "car", ease: "quad", dist: 52, label: "ขับรถ" },
    train: { use: "BTS / MRT / rail / long straight runs", icon: "train-front", color: "#8b5cf6", line: "rail", width: 0.3, marker: "train", ease: "cubic", dist: 62, label: "รถไฟฟ้า" },
    boat:  { use: "ferry / canal boat — follows the river (needs river)", icon: "ship", color: "#0ea5b7", line: "dash", width: 0.3, marker: "boat", ease: "sine", dist: 56, label: "เรือ" },
  },

  // ---------------------------------------------------------------- route presets (grid units: 1 = one city block; x → east, negative z → "up the screen")
  // stops = waypoint indices where a pin/stop sits (first = start). river = z of the river centre (grid units, x.5 = mid-block) or false.
  presets: {
    commute:          { use: "one A→B trip with two turns and a river crossing (the POC shape)", points: [[-2, 2], [-2, -1], [0, -1], [0, -7], [2, -7], [2, -10]], stops: [0, 5], river: -4.5 },
    L:                { use: "simplest: straight then one turn", points: [[0, 2], [0, -6], [5, -6]], stops: [0, 2], river: -2.5 },
    zigzag:           { use: "'the app sends you the long way' / many turns", points: [[-3, 3], [-3, 0], [-1, 0], [-1, -3], [1, -3], [1, -6], [3, -6], [3, -9]], stops: [0, 7], river: -4.5 },
    "river-crossing": { use: "the river/bridge is the point of the story", points: [[-3, 2], [-3, -2], [1, -2], [1, -7], [4, -7]], stops: [0, 4], river: -4.5 },
    loop:             { use: "round trip / jogging loop / delivery round that ends where it began", points: [[0, 1], [0, -5], [4, -5], [4, 1], [0, 1]], stops: [0, 4], river: -2.5 },
    highway:          { use: "long distance, 'take the expressway' — a wide road + a greyed branch not taken", points: [[0, 5], [0, -13], [3, -13], [3, -15]], stops: [0, 3], river: -8.5, wide: true,
                        branches: [{ points: [[0, -3], [-4, -3], [-4, -12]], label: "" }] },
    errands:          { use: "three stops: home → cafe → office (two legs, a card per leg)", points: [[-3, 3], [-3, 0], [0, 0], [0, -5], [3, -5], [3, -9]], stops: [0, 2, 5], river: -2.5 },
    ferry:            { use: "walk → boat along the river → walk (three legs)", points: [[-4, 3], [-4, -3], [4, -3], [4, -8]], stops: [0, 1, 2, 3], river: -3.5 },
  },

  // ---------------------------------------------------------------- camera moves (one per shot; the kit splits shots longer than maxShot into extra angles)
  cams: {
    establish: "high wide push-in over the start (opening)",
    follow:    "oblique chase behind the moving marker, fixed compass (the signature shot)",
    chase:     "behind the marker, turns with the route (more dynamic)",
    top:       "straight down on the marker (map-app look)",
    tilt:      "top-down that tilts to oblique (reveal of the 3D city)",
    orbit:     "circles slowly around the marker / a stop",
    low:       "street-level, buildings tower over the route",
    pin:       "close orbit on the latest stop (arrival, card)",
    overview:  "the whole route from above-ish (summary, twist)",
    crane:     "rises from street level to high (ending)",
  },
  transitions: { cut: "hard cut (default)", glide: "0.8 s smooth move from the previous angle", whip: "0.4 s whip-pan with speed streaks" },
  // recipes = the camera sequence used for shots that do not name `cam` (and the default transitions)
  recipes: {
    commute: { use: "default: calm single-route story", cams: ["establish", "follow", "chase", "top", "pin", "overview", "crane"], trans: ["cut"] },
    tour:    { use: "sightseeing / landmarks along the way", cams: ["tilt", "orbit", "follow", "low", "pin", "overview", "crane"], trans: ["glide", "cut"] },
    drama:   { use: "fast, punchy, comedic or rant", cams: ["top", "chase", "low", "follow", "pin", "crane", "overview"], trans: ["cut", "whip"] },
    calm:    { use: "slow, documentary, nostalgic", cams: ["tilt", "follow", "overview", "orbit", "pin", "crane"], trans: ["glide"] },
  },
  cards: {
    hook:     "big headline card (first seconds) — title, sub?, icon?",
    landmark: "3D-anchored callout with icon — title, sub?, icon, near (route fraction 0–1) | stop | at [x,z]",
    compare:  "two-or-more rows with bars, e.g. map ETA vs real life — rows[{icon,label,value,bar,tone}], strike?",
    stat:     "one big counting number — value, unit?, label, icon",
    list:     "rows of icon + text + value; rows:'legs' = auto summary of the legs",
    question: "end CTA — title, sub?, icon?",
    note:     "small one-line chip — title, icon?",
    minimap:  "picture-in-picture top view of the whole route (top-right)",
  },
  slots: { top: 600, mid: 820, low: 1060 },
  ui: { min: "นาที", hr: "ชม.", km: "กม.", m: "ม.", arrived: "ถึงแล้ว", left: "อีก", in: "ใน", overview: "ภาพรวม" },
};
// genhaha:24ef824db524
