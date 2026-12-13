// scene.js — DATA ONLY (no functions). Blank skeleton, 2 shots. Every shot id must exist in captions.js. List everything: stop-motion sync --catalog --compact
// set: desk | mat | chalk | kraft | night | sky · pieces: { p, x, y, rot (deg), s, at, until, in, out, id, …params } · any number may be keyframes [[time, value, ease?], …]
// Coordinates are the 1080×1920 frame; keep words in y 250-1320 (subtitles sit at 1350-1490, phone UI covers y < 250 and y > 1520).
window.SM_SCENE = {
  seed: 3, fps: 12, set: "desk", caption: { style: "tag" },
  shots: [
    { id: "h1", set: "kraft", pieces: [
      { p: "tag", id: "title", text: "หัวข้อของคุณ", en: "your topic", x: 540, y: 420, size: 72, col: "lemon", at: 0.3, in: "drop" },
      { p: "blob", id: "b1", x: 540, y: 900, s: 2.2, col: "sky", in: "pop", at: 0.5 },
    ]},
    { id: "e1", set: "desk", pieces: [
      { p: "card", id: "end", text: "?", sub: "ปิดท้าย", band: "gold", x: 540, y: 700, w: 420, h: 340, size: 140, at: 0.3, in: "flip" },
    ]},
  ],
};
// genhaha:46f49f85f614
