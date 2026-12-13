// scene.js — DATA ONLY (no functions). Demo: "how much honey does one bee make?" (captions.js). Lint + catalog: node tools/stop-motion-sync.mjs --catalog
// set: desk | mat | chalk | kraft | night | sky · pieces: { p, x, y, rot (deg), s, at, until, in, out, flipAt, hop, …params } · any number may be keyframes [[time, value, ease?], …]
// Coordinates are the 1080×1920 frame; keep words in y 250–1320 (subtitles sit at 1350–1490). Motion runs on 12 poses/s; every piece is re-placed by hand each pose.
window.SM_SCENE = {
  seed: 3, fps: 12, set: "kraft", caption: { style: "tag" },
  shots: [
    { id: "h1", set: "kraft", out: "sheet", pieces: [
      { p: "flower", id: "fl1", x: 210, y: 1100, col: "pink", in: "slide-d", at: 0.1 },
      { p: "flower", id: "fl2", x: 480, y: 1150, s: 0.85, col: "lilac", in: "slide-d", at: 0.3 },
      { p: "flower", id: "fl3", x: 880, y: 1110, s: 0.95, col: "tomato", in: "slide-d", at: 0.5 },
      { p: "jar", id: "jar", x: 790, y: 650, s: 0.9, fill: 0.05, label: "น้ำผึ้ง", at: "@h1:น้ำผึ้ง-0.3", in: "drop" },
      { p: "bee", id: "bee", x: [[0, -160], [1.3, 300], [2.3, 470, "easeOut"]], y: [[0, 760], [0.7, 640], [1.5, 760], [2.3, 950]], rot: [[0, -10], [2.3, 8]], s: 1.2, hop: 12, in: "none" },
      { p: "tag", id: "q", text: "1 ชีวิต = ?", en: "one life = ?", x: 540, y: 350, size: 72, col: "lemon", at: "@h1:เท่าไหร่-0.2", in: "drop" },
    ]},
    { id: "a1", set: "desk", cam: "push", pieces: [
      { p: "tape", x: 160, y: 360, rot: -30, in: "none" },
      { p: "spoon", id: "spoon", x: 470, y: 900, s: 2.4, rot: -14, fill: [[0, 0], ["@a1:หนึ่งในสิบสอง", 0], ["@a1:หนึ่งในสิบสอง+0.6", 0.16]], in: "slide-r" },
      { p: "card", id: "frac", text: "1/12", sub: "ช้อนชา", band: "gold", x: 540, y: 470, w: 400, h: 320, size: 130, at: "@a1:ราว-0.15", in: "flip" },
      { p: "bee", id: "bee", x: 870, y: 1160, s: 0.9, face: -1, rot: 8, at: 0.2, in: "slide-r" },
    ]},
    { id: "l1", set: "mat", pieces: [
      { p: "tag", id: "summer", text: "หน้าร้อน", en: "summer", x: 740, y: 360, col: "orange", at: "@l1:หน้าร้อน-0.2", in: "drop" },
      { p: "calendar", id: "cal", text: "6", sub: "สัปดาห์", x: 320, y: 600, rot: -5, at: "@l1:หก-0.4", in: "drop" },
      { p: "bee", id: "bee", x: [[0, 780], [3, 720]], y: [[0, 640], [1.2, 590], [3, 660]], s: 1.3, face: -1, hop: 8, in: "none" },
      { p: "many", id: "weeks", of: "circle", n: [[0.3, 0], ["@l1:หก", 6]], text: "{i}", size: 70, x: 540, y: 1040, w: 920, h: 180, pal: ["gold", "orange", "tomato", "pink", "lilac", "sky"], in: "none" },
    ]},
    { id: "t1", set: "chalk", pieces: [
      { p: "card", id: "trip", text: "{n}", n: [[0.3, 0], ["@t1:ห้าสิบ", 50], ["@t1:หนึ่งร้อย", 100]], sub: "ดอก ต่อ 1 เที่ยว", band: "orange", x: 540, y: 520, w: 560, h: 340, size: 120, at: 0.2, in: "drop" },
      { p: "many", id: "blooms", of: "flower", n: [[0.4, 1], ["@t1:ห้าสิบ", 6], ["@t1:หนึ่งร้อย", 12]], cap: 12, x: 540, y: 1060, w: 940, h: 300, gap: 1, pal: ["pink", "lilac", "tomato", "yellow", "white", "orange"], in: "none" },
      { p: "bee", id: "bee", x: [[0, -160], [1.2, 300, "easeOut"], [2.4, 560], [3.6, 860]], y: [[0, 800], [1.2, 760], [2.4, 820], [3.6, 760]], s: 0.9, hop: 12, in: "none" },
    ]},
    { id: "f1", set: "sky", out: "black", pieces: [
      { p: "sun", id: "sun", x: 900, y: 330, s: 0.7, rot: [[0, 0], ["end", 30]], in: "none" },
      { p: "many", id: "field", of: "flower", n: [[0, 3], ["@f1:สองล้าน", 27]], x: 540, y: 1200, w: 1000, h: 300, gap: 1, pal: ["pink", "lilac", "tomato", "yellow", "white", "orange"], in: "none" },
      { p: "jar", id: "jar", x: 290, y: 640, fill: [[0, 0.05], ["end", 0.55]], label: "½ กิโล", in: "slide-l" },
      { p: "card", id: "count", text: "{n}", n: [[0.3, 0], ["@f1:สองล้าน", 2000000]], sub: "ดอก", band: "green", x: 740, y: 600, w: 440, h: 300, size: 74, at: 0.2, in: "drop" },
      { p: "bee", id: "bee", x: [[0, 1220], ["end", 620]], y: [[0, 900], [1.6, 840], ["end", 930]], s: 0.9, face: -1, hop: 14, in: "none" },
    ]},
    { id: "f2", set: "night", out: "sheet", pieces: [
      { p: "globe", id: "earth", x: 540, y: 600, r: 170, rot: [[0, 0], ["end", 45, "linear"]], in: "pop" },
      { p: "trail", id: "route", x: 540, y: 600, col: "#f7d55c", w: 6, jit: 0.3, in: "none",
        pts: [[-31, -116], [49, -131], [125, -133], [188, -120], [232, -94], [251, -57], [243, -13], [209, 32], [151, 75], [76, 110], [-7, 134], [-91, 143], [-167, 137], [-225, 116], [-259, 82], [-265, 38], [-243, -10], [-195, -57], [-124, -100], [-39, -131], [50, -149], [136, -151], [208, -137], [258, -107], [280, -65], [273, -16], [236, 35], [173, 84], [90, 124], [-3, 151], [-97, 161], [-181, 155], [-247, 131], [-287, 93], [-296, 45], [-272, -9], [-220, -63], [-142, -110], [-49, -146], [51, -167], [146, -169]],
        k: [[0.3, 0], [3.7, 1, "linear"]] },
      { p: "bee", id: "bee", s: 0.6, in: "none",
        x: [[0.3, 509], [0.64, 772, "linear"], [0.98, 691, "linear"], [1.32, 373, "linear"], [1.66, 297, "linear"], [2, 590, "linear"], [2.34, 820, "linear"], [2.68, 630, "linear"], [3.02, 293, "linear"], [3.36, 320, "linear"], [3.7, 686, "linear"]],
        y: [[0.3, 484], [0.64, 506, "linear"], [0.98, 675, "linear"], [1.32, 737, "linear"], [1.66, 590, "linear"], [2, 451, "linear"], [2.34, 535, "linear"], [2.68, 724, "linear"], [3.02, 731, "linear"], [3.36, 537, "linear"], [3.7, 431, "linear"]] },
      { p: "bars", id: "km", dir: "h", x: 540, y: 1090, w: 780, h: 320, size: 40, at: "@f2:บิน-0.3", in: "draw", inDur: 1.6,
        rows: [{ label: "รอบโลก 1 รอบ", value: 40075, text: "40,075 กม.", col: "sky" }, { label: "ผึ้งบินเพื่อน้ำผึ้งครึ่งกิโล", value: 88500, text: "88,500 กม.", col: "gold" }] },
    ]},
    { id: "e1", set: "desk", pieces: [
      { p: "tag", id: "eq", text: "1 ช้อนชา = ผึ้ง 12 ตัว", x: 540, y: 330, size: 62, col: "lemon", at: "@e1:สิบสอง-0.1", in: "drop" },
      { p: "many", id: "bees", of: "bee", n: [[0.3, 0], ["@e1:สิบสอง", 12]], x: 540, y: 660, w: 920, h: 440, in: "none" },
      { p: "spoon", id: "spoon", x: 440, y: 1080, s: 2.1, rot: -8, fill: 1, in: "slide-l" },
    ]},
  ],
};
// genhaha:46f49f85f614
