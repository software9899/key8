// field-story · demo "ถ้ากระทะน้ำมันลุกเป็นไฟ" (an original ~28 s clip): kitchen (room + tiles), counter / stove / pan / lid props that act, three-quarter and front turns,
// a big-number card, a fact card with its source, a checklist that ticks on the spoken word, a HUD clock, the moral card, the outro.
// DATA ONLY. Valid names: field-story catalog.   Time specs: 1.2 | "@key" | "@key:word" | "@key.end" | "end-0.4" | "40%" | + "+0.3"
window.FS_SCENE = {
  light: "indoor", env: "room", seed: 5, handheld: 1,
  hud: {
    clock: { label: "ทำกับข้าว" },
    list: { title: "ไฟไหม้กระทะ", items: ["ปิดแก๊ส", "ปิดฝาหม้อ", "รอให้เย็น", "ไฟลาม โทร 199"] },
  },
  outro: { name: "รู้ไว้ รอดได้", line: "ตัวอย่างจากสกิล field-story", handle: "" },
  shots: [
    { id: "k1", envOpt: { tiles: true, windowX: 120 }, cam: { from: { x: 560, y: 1040, z: 1.08 }, to: { x: 600, y: 1030, z: 1.16 } }, hud: { clock: "18:42", list: true },
      props: [{ p: "counter", x: 860, y: 1500, w: 760 }, { p: "stove", x: 820, y: 1150 }, { p: "pan", x: 760, y: 1112, fire: { from: 0, to: 1.4, at: "@k1:ลุก", dur: 0.5 } }],
      actors: [{ kind: "person", look: "aunt", x: 330, y: 1520, s: 1.0, face: [[0, 0.45], ["@k1:ลุก", 0.45], ["@k1:ลุก+0.5", 1], ["@k2:อย่า", 1], ["@k2:น้ำ", -1]], poses: [[0, "stand"], ["@k1:ลุก", "tense"], ["@k2:น้ำ", "hold"]] }],
      ui: [{ ui: "chip", anchor: "screen", text: "สาดน้ำ", kind: "red", icon: "x", size: 54, x: 700, y: 700, at: "@k2:น้ำ" }] },
    { id: "k3", envOpt: { tiles: true, windowX: 120 }, cam: { from: { x: 720, y: 1060, z: 1.5 }, to: { x: 740, y: 1040, z: 1.9 } }, hud: false, dim: { from: 0, to: 0.25, at: "@k3:ขยาย", dur: 0.4 },
      props: [{ p: "counter", x: 860, y: 1500, w: 760 }, { p: "stove", x: 820, y: 1150 }, { p: "pan", x: 760, y: 1112, fire: [[0, 1.4], ["@k3:ไอ", 1.4], ["@k3:ไอ+0.4", 3.2]] }],
      ui: [{ ui: "big", value: "1,000+", label: "น้ำ 1 ส่วน กลายเป็นไอน้ำ", unit: "ขยายตัว", src: "หลักฟิสิกส์ · น้ำกลายเป็นไอที่ 100 °C", y: 560, size: 200, plate: true, at: "@k3:ขยาย" }] },
    { id: "k4", envOpt: { tiles: true, windowX: 120 }, cam: { from: { x: 560, y: 980, z: 1.0 }, to: { x: 560, y: 980, z: 1.04 } }, hud: false,
      props: [{ p: "counter", x: 860, y: 1500, w: 760 }, { p: "stove", x: 820, y: 1150 }, { p: "pan", x: 760, y: 1112, fire: [[0, 2.6], ["@k4:ลูกไฟ", 4.2], ["end", 3.4]] }],
      actors: [{ kind: "person", look: "aunt", x: [[0, 330], ["end", 210]], y: 1520, s: 1.0, face: 1, pose: "tense" }] },
    { id: "k5", envOpt: { tiles: true, windowX: 120 }, cam: { from: { x: 600, y: 1020, z: 1.22 }, to: { x: 640, y: 1020, z: 1.28 } }, hud: { show: true, clock: "18:43", tick: [[1, "@k5:ปิดแก๊ส"], [2, "@k5:ปิดทับ"]] },
      props: [{ p: "counter", x: 860, y: 1500, w: 760 }, { p: "stove", x: 820, y: 1150, gas: { from: 1, to: 0, at: "@k5:ปิดแก๊ส", dur: 0.4 } },
        { p: "pan", x: 760, y: 1112, fire: [[0, 1.4], ["@k5:ปิดทับ+0.3", 1.2], ["@k5:ปิดทับ+0.9", 0]], lid: { from: 0, to: 1, at: "@k5:ปิดทับ-0.2", dur: 0.6 }, smoke: { from: 0, to: 1, at: "@k5:ปิดทับ+0.8", dur: 0.8 } }],
      actors: [{ kind: "person", look: "aunt", x: 400, y: 1520, s: 1.0, face: 1, poses: [[0, "tense"], ["@k5:ปิดแก๊ส", "reach"]] }] },
    { id: "k6", envOpt: { tiles: true, windowX: 120 }, cam: { from: { x: 540, y: 1000, z: 1.12 }, to: { x: 540, y: 1000, z: 1.18 } }, hud: { tick: 3, tickAt: "@k6:เย็น" },
      props: [{ p: "counter", x: 860, y: 1500, w: 760 }, { p: "stove", x: 820, y: 1150, gas: 0 }, { p: "pan", x: 760, y: 1112, lid: 1, smoke: 1 }],
      actors: [{ kind: "person", look: "aunt", x: 380, y: 1520, s: 1.0, face: [[0, 1], [0.6, 0]], pose: "stand", mouth: true }],
      ui: [{ ui: "timer", x: 860, y: 600, r: 90, text: "รอ", label: "จนกว่ากระทะจะเย็น", at: "@k6:จนกว่า", dur: 2.2, color: "#3aa0d8" }] },
    { id: "k7", envOpt: { tiles: true, windowX: 120 }, cam: { from: { x: 540, y: 1000, z: 1.0 }, to: { x: 540, y: 1000, z: 1.05 } }, hud: { tick: 4, tickAt: "@k7:โทร" }, blur: 6, dim: 0.28,
      props: [{ p: "counter", x: 860, y: 1500, w: 760 }, { p: "stove", x: 820, y: 1150, gas: 0 }, { p: "pan", x: 760, y: 1112, lid: 1, smoke: 1 }],
      actors: [{ kind: "person", look: "aunt", x: 330, y: 1540, s: 0.9, face: 1, poses: [[0, "tense"], ["@k7:โทร", "phone"]] }],
      ui: [{ ui: "fact", tag: "ถ้าไฟลาม", title: "ออกจากบ้านก่อน แล้วโทร 199", src: "NFPA · Cooking safety · สายด่วนดับเพลิงไทย 199", y: 725, w: 800, at: "@k7:ออกจากบ้าน" }] },
    { id: "k8", env: "dark", hud: false, subs: false,
      ui: [
        { ui: "moral", lines: ["ไฟน้ำมัน ดับด้วย"], strike: "น้ำ", word: "ฝาหม้อ", strikeAt: "@k8:อย่าดับ", wordAt: "@k8:ให้ดับ", en: "Oil fire: never water. Smother it with a lid.", at: 0.1, until: "@k8.end-0.2" },
        { ui: "outro", at: "@k8.end+0.1" },
      ] },
  ],
};
// genhaha:35fbd1a5dda6
