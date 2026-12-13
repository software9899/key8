// pen-plotter · blank skeleton — DATA ONLY (one assignment, plain data, no code). Every name: `pen-plotter catalog` · references/pen-plotter-craft.md
window.PP_SCENE = {
  paper: "cream", pen: "black", accent: "red", seed: 7, frame: true,
  // machine: "full" (rail + head + pen, default) | "pen" (only the pen) | "none" (no machine, lines just appear)
  lines: {
    s1: { hi: ["ฮุก"] },
  },
  shots: {
    s1: { items: [
      { text: "หัวข้อ", y: 420, size: 170, at: 0.3 },
      { draw: "star", x: 540, y: 900, s: 2.4, pen: "red", at: "@s1:ฮุก" },
    ] },
    s2: { items: [
      { draw: "bars", x: 540, y: 820, values: [30, 70], labels: ["ก่อน", "หลัง"], unit: "%", h: 480 },
    ] },
  },
};
// genhaha:8a088b49e74b
