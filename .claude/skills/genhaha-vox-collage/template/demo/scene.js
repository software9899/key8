// scene.js — "กาแฟไม่ได้ให้พลังงาน", drawn from CODE only (paper pieces + icons): renders with no image key. The engine (engine/vx-kit.js) cuts every piece from this data; never edit the engine.
// To get the real photo-in-paper look, replace an icon with a cut-out photo: { k:"photo", cut:true, src:"assets/img/cup-cut.png", w:760, h:760, x:540, y:960 } (see `vox-collage image` + `vox-collage cut`).
// Subtitles live in y 1345-1560: nothing important below y 1330. Camera rotation never repeats twice in a row; static = the payoff.
const RX = [270, 540, 810];
const sockets = (y) => RX.map((x, i) => ({ k: "paper", id: "so" + i, shape: "socket", w: 210, h: 250, x, y, color: "paper", rot: [-2, 1.5, -1][i], layer: "mid" }));
window.VX_SCENE = {
  theme: "american-retro",
  shots: [
    { id: "hook", dur: 4, bg: 0, cam: "push_in", build: "assemble", items: [
      { k: "paper", shape: "burst", w: 1000, h: 1000, x: 540, y: 960, color: "b", rot: 6, layer: "bg" },
      { k: "icon", name: "cup", size: 520, x: 540, y: 1000, color: "paper", ic: "a", rot: -3, layer: "mid", motion: "sway" },
      { k: "head", text: "กาแฟ|ไม่ได้ให้พลังงาน", size: 116, x: 540, y: 560, anim: "slam", at: 0.5, layer: "fg" },
      { k: "stamp", text: "ความจริง", size: 62, x: 760, y: 1240, rot: -9, color: "ink", anim: "pop", at: 0.95, layer: "fg" },
    ], events: [{ at: 1.0, do: "confetti", x: 540, y: 1000, n: 40 }] },

    { id: "awake", dur: 4, bg: 2, cam: "pan", items: [
      { k: "head", text: "ยิ่งตื่นนาน|สมองสะสม อะดีโนซีน", size: 94, x: 540, y: 540, anim: "pop", at: 0.2, layer: "fg" },
      { k: "icon", name: "brain", size: 540, x: 560, y: 990, color: "paper", ic: "b", rot: -3, layer: "mid", motion: "sway", anim: "pop", at: 0.3 },
      { k: "icon", name: "clock", size: 280, x: 230, y: 1170, color: "paper", ic: "a", rot: -10, layer: "fg", anim: "slide-l", at: 0.5, motion: "bob" },
      ...[[330, 760], [800, 760], [250, 990], [840, 1040], [640, 700], [430, 1130]].map(([x, y], i) => ({ k: "icon", name: "molecule", size: 130, x, y, color: "paper", ic: "d", layer: "fg", anim: "pop", at: 0.8 + i * 0.4 })),
      { k: "icon", name: "arrowup", size: 170, x: 860, y: 1180, color: "b", ic: "a", layer: "fg", anim: "pop", at: 1.6, motion: "bob" },
    ] },

    { id: "bind", dur: 4, bg: 4, cam: "pull_out", camAmt: 0.7, items: [
      { k: "head", text: "เกาะตัวรับ|สมองรู้ว่า ง่วง", size: 96, x: 540, y: 520, anim: "pop", at: 0.15, layer: "mid", chips: ["paper", "b", "d"] },
      ...sockets(960),
      ...RX.map((x, i) => ({ k: "paper", id: "ad" + i, shape: "circle", w: 140, h: 140, x, y: 700 + (i % 2) * 20, color: "d", border: true, layer: "fg", anim: "drop", at: 0.5 + i * 0.4, motion: "bob" })),
      ...RX.map((x, i) => ({ k: "paper", shape: "tag", w: 250, h: 62, x, y: 1150, color: "paper", text: "อะดีโนซีน", size: 34, rot: [-3, 2, -2][i], border: false, layer: "mid", anim: "fade", at: 1.9 + i * 0.1 })),
      { k: "icon", name: "zzz", size: 240, x: 800, y: 1210, color: "none", chip: "none", ic: "b", layer: "fg", anim: "pop", at: 2.7, motion: "float" },
      { k: "icon", name: "bed", size: 250, x: 300, y: 1200, color: "paper", ic: "c", rot: -4, layer: "fg", anim: "slide-d", at: 2.3 },
    ], events: [{ at: 0.9, do: "move", id: "ad0", y: 840, dur: 0.35, ease: "power2.in" }, { at: 1.3, do: "move", id: "ad1", y: 840, dur: 0.35, ease: "power2.in" }, { at: 1.7, do: "move", id: "ad2", y: 840, dur: 0.35, ease: "power2.in" }] },

    { id: "swap", dur: 4, bg: 1, cam: "parallax", items: [
      { k: "head", text: "คาเฟอีน|หน้าตาคล้ายกัน", size: 100, x: 540, y: 520, anim: "pop", at: 0.15, layer: "fg", chips: ["ink", "paper", "a"] },
      ...sockets(990),
      ...RX.map((x, i) => ({ k: "paper", id: "ad" + i, shape: "circle", w: 130, h: 130, x, y: 740, color: "d", layer: "fg", motion: "bob", anim: "none" })),
      ...RX.map((x, i) => ({ k: "paper", id: "cf" + i, shape: "hex", w: 150, h: 134, x: x + 360 * (i % 2 ? 1 : -1), y: 1215, color: "a", layer: "fg", border: true, anim: "slide-d", at: 0.7 + i * 0.5 })),
      { k: "icon", name: "cup", size: 240, x: 800, y: 1200, color: "paper", ic: "a", rot: 8, layer: "fg", anim: "pop", at: 0.4, motion: "sway" },
    ], events: [0, 1, 2].map((i) => ({ at: 1.0 + i * 0.5, do: "move", id: "cf" + i, x: RX[i], y: 875, dur: 0.4, ease: "power3.in" })).concat([{ at: 2.9, do: "shake", amp: 10, dur: 0.4 }]) },

    { id: "block", dur: 4, bg: 2, cam: "push_in", items: [
      { k: "head", text: "ที่ถูกบัง|ไม่ส่งสัญญาณ", size: 108, x: 540, y: 560, anim: "pop", at: 0.15, layer: "fg", chips: ["paper", "b", "a"] },
      { k: "paper", id: "bso", shape: "blob", w: 700, h: 700, x: 540, y: 970, color: "paper", rot: -2, layer: "mid" },
      { k: "paper", id: "bhex", shape: "hex", w: 360, h: 316, x: 540, y: 960, color: "a", layer: "fg", anim: "drop", at: 0.4 },
      { k: "paper", id: "bad", shape: "circle", w: 190, h: 190, x: 200, y: 840, color: "d", layer: "fg", anim: "pop", at: 0.9, motion: "bob" },
      { k: "icon", name: "ban", size: 210, x: 200, y: 840, color: "none", chip: "none", ic: "a", layer: "fg", anim: "pop", at: 1.4 },
      { k: "stamp", text: "ไม่ส่งสัญญาณ", size: 54, x: 540, y: 1190, rot: -5, color: "ink", anim: "pop", at: 1.7, layer: "fg" },
    ], events: [{ at: 0.9, do: "shake", amp: 14, dur: 0.45 }, { at: 1.1, do: "move", id: "bad", x: 150, y: 890, rot: -25, dur: 0.5 }] },

    { id: "crash", dur: 4, bg: 0, cam: "tilt", camAmt: 0.6, items: [
      { k: "head", text: "พอหมดฤทธิ์|ง่วงถาโถม", size: 108, x: 540, y: 570, anim: "slam", at: 1.1, layer: "mid" },
      { k: "icon", name: "battery", size: 440, x: 330, y: 1010, color: "paper", ic: "b", layer: "mid", anim: "pop", at: 0.2, motion: "pulse" },
      { k: "icon", name: "bed", size: 360, x: 760, y: 1100, color: "paper", ic: "c", rot: 3, layer: "fg", anim: "slide-r", at: 1.6, motion: "sway" },
      ...[0, 1, 2, 3, 4].map((i) => ({ k: "paper", shape: "circle", w: 110, h: 110, x: 120 + i * 190, y: 830 + (i % 2) * 40, color: "d", layer: "fg", anim: "drop", at: 0.3 + i * 0.15 })),
      { k: "icon", name: "zzz", size: 220, x: 820, y: 870, color: "none", chip: "none", ic: "b", layer: "fg", anim: "pop", at: 2.4, motion: "float" },
    ], events: [{ at: 1.3, do: "shake", amp: 22, dur: 0.6 }, { at: 1.3, do: "confetti", x: 540, y: 700, n: 26, spread: 520 }] },

    { id: "sleep", dur: 4, bg: 3, cam: "static", deco: "dots", items: [
      { k: "paper", shape: "blob", w: 940, h: 760, x: 540, y: 1010, color: "c", rot: 2, layer: "bg" },
      { k: "head", text: "ล้างได้จริง|ด้วยการนอน", size: 112, x: 540, y: 560, anim: "pop", at: 0.2, layer: "fg", chips: ["ink", "white", "a"] },
      { k: "icon", name: "bed", size: 540, x: 540, y: 1040, color: "paper", ic: "a", rot: -2, layer: "mid", anim: "drop", at: 0.5, motion: "bob" },
      { k: "icon", name: "moon", size: 230, x: 860, y: 830, color: "paper", ic: "b", layer: "fg", anim: "pop", at: 1.1, motion: "sway" },
      { k: "icon", name: "star", size: 100, x: 240, y: 890, color: "none", chip: "none", ic: "b", layer: "fg", anim: "pop", at: 1.5, motion: "pulse" },
      { k: "icon", name: "star", size: 70, x: 330, y: 800, color: "none", chip: "none", ic: "b", layer: "fg", anim: "pop", at: 1.7, motion: "pulse" },
    ] },
  ],
};
// genhaha:529e22854d2a
