// silkscreen-poster · blank: two posters to rewrite. DATA ONLY (one assignment, no code). Names: `silkscreen-poster catalog` · references/silkscreen-poster-craft.md
// palette: dusk | harbour | jungle | midnight   tone: day | night   camera: lock | slam | slide | drop | track | zoom   transition: wipe | slide | lift | cut
// types: hook · number · compare · timeline · quote · list · route · finale     A poster that shows numbers needs `source` (the real source, or "ตัวอย่างสมมติ").
window.SP_SCENE = {
  palette: "dusk", tone: "day", camera: "lock", transition: "wipe", border: "rule", misreg: 1, seed: 7,
  lines: {},
  shots: {
    a1: { type: "hook", bg: "sun", camera: "slam", kicker: "Poster No.01", title: "หัวเรื่อง", sub: "ประโยคสั้นๆ ที่บอกว่าเรื่องนี้คืออะไร", art: "lighthouse" },
    a2: { type: "number", bg: "bands", camera: "drop", title: "ตัวเลขเด่น", value: 42, unit: "หน่วย", art: "clock", source: "ตัวอย่างสมมติ" },
  },
};
// genhaha:5a664efb1cf8
