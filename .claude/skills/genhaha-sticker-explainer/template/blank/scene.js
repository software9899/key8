// sticker-explainer - blank skeleton: cover + 3 steps + recap. DATA ONLY (one assignment, plain data, no code). Every name: `sticker-explainer catalog` - references/sticker-explainer-craft.md
window.ST_SCENE = {
  sheet: "desk",      // desk | kitchen | craft | fabric
  lang: "th", seed: 5, progress: "bar",   // progress: bar | dots | count | none
  lines: {
    s1: { hi: ["หนึ่งอย่าง"] },
  },
  shots: {
    c1: { layout: "cover", title: "หัวข้อของคุณ", sub: "คู่มือสติกเกอร์", icon: "star", deco: ["sparkle"] },
    s1: { layout: "hero", icon: "clipboard", title: "ขั้นแรก", sub: "บอกให้ชัด" },
    s2: { layout: "versus", title: "ก่อน และ หลัง", a: { icon: "cross", label: "ก่อน", tint: "rose" }, b: { icon: "check", label: "หลัง", tint: "mint" } },
    s3: { layout: "tip", icon: "lightbulb", text: "เขียนเคล็ดลับสั้นๆ หนึ่งประโยค" },
    r1: { layout: "recap", title: "เสร็จแล้ว", done: "สามขั้นตอน" },
  },
};
// genhaha:51a2907c7c1c
