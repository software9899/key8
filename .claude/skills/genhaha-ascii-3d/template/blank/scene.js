// ASCII 3D blank skeleton. DATA ONLY: one statement `const SCENE = {…}` (no functions). Valid names: `node "$SK" catalog` · rules: references/ascii-3d-craft.md
const SCENE = {
  look: { palette: "green", cell: 12, ramp: "classic", exposure: 1.4 },
  seed: 1,
  hud: { title: "my-clip://start" },
  lines: {
    s1: { cap: ["เขียนเรื่องของคุณ", "ให้เป็นประโยคสั้นๆ"], en: ["Write your story", "in short sentences"], hi: ["สั้นๆ"] },
    s2: { cap: ["แล้วบอกว่าภาพ", "ควรเคลื่อนไหวอย่างไร"], en: ["Then say how", "the picture moves"] },
  },
  shots: {
    s1: { set: "space",
      objects: [{ kind: "planet", id: "p", r: 7, land: true, color: "cyan", pos: [0, 0, 0], spin: [0, 8, 0] }],
      cam: { preset: "orbit", target: "p", dist: 26, height: 4, angle: 20, speed: 8 },
      title: { text: "เริ่มตรงนี้", sub: "REPLACE THIS TITLE", mode: "ascii", y: 640, at: 0.3 } },
    s2: { set: "grid",
      objects: [{ kind: "cube", id: "c", size: 5, color: "amber", pos: [0, 2.5, 0], spin: [0, 24, 0] }],
      cam: { preset: "orbit", target: "c", dist: 22, height: 7, angle: 30, speed: 10 } },
  },
};
// genhaha:7522acb5ce63
