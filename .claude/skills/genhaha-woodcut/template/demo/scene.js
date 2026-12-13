// woodcut · demo — DATA ONLY (one assignment, plain data, no code). Every name: `woodcut catalog` · references/woodcut-craft.md
// palette: ink | vermilion | prussian | night. Each shot: type + its parameters + pieces (drawn far to near). cam: still drift push pull pan pan-back rise shake.
window.WC_SCENE = {
  palette: "ink", seed: 6,
  lines: {
    b4: { cap: ["ผู้ใหญ่บ้านจึงตั้งกฎไว้ข้อเดียว", "ห้ามข้ามสะพานหลังเที่ยงคืน"] },
  },
  shots: {
    b1: { type: "landscape", sky: "moon", warm: true, sx: 770, sy: 690, ground: "hills", horizon: 1010, title: "คืนเดือนเพ็ญ", titleY: 480, titleSize: 130, cam: "push",
      pieces: [
        { draw: "village", x: 540, y: 1060, n: 4, w: 640, lit: 2 },
        { draw: "pine", x: 140, y: 1130, h: 400 },
        { draw: "pine", x: 960, y: 1120, h: 340 },
      ] },
    b2: { type: "landscape", sky: "stars", ground: "sea", horizon: 1000, warm: true, cam: "pan",
      pieces: [
        { draw: "moon", x: 300, y: 520, r: 90, phase: "crescent" },
        { draw: "bridge", x: 540, y: 990, w: 760, h: 190 },
        { draw: "lantern", x: 560, y: 820, s: 1.3, at: "@b2:ลอย" },
      ] },
    b3: { type: "portrait", hero: "spirit", light: "rays", y: 1160, s: 2.3, cam: "push" },
    b4: { type: "plate", text: "ห้ามข้ามสะพาน\nหลังเที่ยงคืน", size: 125, sub: "กฎข้อเดียวของหมู่บ้าน", cam: "drift" },
    b5: { type: "burst", hero: "lantern", y: 960, s: 1.7, cam: "shake" },
    b6: { type: "landscape", sky: "crescent", sx: 760, sy: 520, ground: "hills", horizon: 1060, cam: "pan-back",
      pieces: [
        { draw: "person", x: 330, y: 1110, s: 1.15, pose: "walk", hat: "cone" },
        { draw: "forest", x: 760, y: 1110, w: 560, n: 6, h: 380 },
      ] },
    b7: { type: "quote", text: "ของที่ไม่ใช่ของเรา\nอย่าเพิ่งไปแตะ", by: "คำสอนของยาย", cam: "drift" },
  },
};
// genhaha:60dfda321e59
