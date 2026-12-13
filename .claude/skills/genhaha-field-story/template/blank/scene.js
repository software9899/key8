// field-story blank skeleton: two shots. Replace with your own clip; keep every shot id equal to a captions.js shot id and a <section data-shot> in index.html.
// Names to use: `field-story catalog`.  Read references/field-story-craft.md first.
window.FS_SCENE = {
  light: "morning", env: "soi", seed: 3, handheld: 1,
  hud: { clock: { label: "ตอนนี้" }, list: { title: "ต้องทำ", items: ["ใจเย็น", "ทำขั้นแรก"] } },
  outro: { name: "ชื่อช่องของคุณ", line: "หนึ่งบรรทัดปิดท้าย", handle: "" },
  shots: [
    { id: "a1", cam: { from: { x: 520, z: 1 }, to: { x: 600, z: 1.06 } }, hud: { clock: "08:00", list: true },
      actors: [{ kind: "person", look: "student", x: [[0, 200], ["end", 460]], y: 1470, s: 0.95, pose: "walk" }] },
    { id: "a2", cam: { from: { x: 600, y: 1080, z: 1.2 }, to: { x: 610, y: 1080, z: 1.26 } }, hud: { tick: 1, tickAt: "@a2:อย่าตกใจ" },
      actors: [{ kind: "person", look: "student", x: 500, y: 1480, s: 0.95, pose: "still" }] },
  ],
};
// genhaha:35fbd1a5dda6
