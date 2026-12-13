// crayon-book · demo "หมีน้อยนับดาว" (a short original bedtime story): title, story, compare, steps, bigpic, count, bedtime, finale (8 pages, ~28 s).
// DATA ONLY: one statement, no functions, no =>. Every name: `crayon-book catalog` · references/crayon-book-craft.md
window.CB_SCENE = {
  palette: "classic", motion: "scribble", transition: "turn", border: "none", seed: 1,
  lines: { s6: { cap: "เลยนับดาวนอกหน้าต่าง|1 2 3 4 5" } },
  shots: {
    s1: { type: "title", title: "หมีน้อยนับดาว", sub: "นิทานก่อนนอน", ground: "hills", cast: [{ part: "bear", act: "wave" }, { part: "moon", pose: "face", act: "float" }], motion: "scribble" },
    s2: { type: "story", ground: "meadow", cast: [{ part: "tree", x: 0.17, s: 1.1 }, { part: "bear", x: 0.5, act: "bounce" }, { part: "rabbit", x: 0.82, act: "bounce", s: 1.1 }, { part: "sun", x: 0.78, act: "float" }], motion: "wobble", transition: "turn" },
    s3: { type: "compare", title: "แม่บอกว่า…", left: { label: "กลางวันเล่น", part: "ball", ground: "meadow", tint: "yellow" }, right: { label: "กลางคืนนอน", part: "bed", tint: "blue" }, motion: "sticker", transition: "flip" },
    s4: { type: "steps", title: "ก่อนนอน", steps: [{ label: "แปรงฟัน", part: "toothbrush" }, { label: "อาบน้ำ", part: "duck" }, { label: "เลือกนิทาน", part: "book" }], motion: "bounce", transition: "slide" },
    s5: { type: "bigpic", ground: "room", palette: "bedtime", cast: [{ part: "bed", x: 0.45, s: 1.6 }, { part: "bear", x: 0.31, y: 0.6, s: 0.85 }, { part: "moon", x: 0.79, y: 0.31, s: 0.5 }], motion: "zoom", focus: 1, transition: "turn" },
    s6: { type: "count", title: "นับดาวกัน", part: "star", n: 5, from: 2.2, ground: "night", palette: "bedtime", motion: "scribble", transition: "cut" },
    s7: { type: "bedtime", cast: [{ part: "bed", x: 0.5, s: 1.7 }, { part: "bear", x: 0.36, y: 0.6, s: 0.8, act: "sleep" }, { part: "owl", x: 0.86, y: 0.5, s: 0.95 }, { part: "moon", x: 0.2, act: "float" }], motion: "wobble", transition: "turn", boil: 0.5 },
    s8: { type: "finale", title: "ราตรีสวัสดิ์", sub: "จบ", palette: "bedtime", ground: "night", cast: [{ part: "star", x: 0.2, y: 0.4 }, { part: "bear", x: 0.5, act: "sleep", s: 1.1 }, { part: "star", x: 0.8, y: 0.3 }], motion: "bounce", transition: "flip" },
  },
};
// genhaha:9c69e6c2aece
