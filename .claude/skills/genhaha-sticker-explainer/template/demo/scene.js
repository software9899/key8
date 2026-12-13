// sticker-explainer - "ล้างมือให้ถูกวิธี" demo: cover, hero, checklist, timer, warning, versus, tip, recap. DATA ONLY, same shape as the MCP style's `const SCENE = {...}`.
// Every name: `sticker-explainer catalog` - references/sticker-explainer-craft.md. General information about a public hand-washing procedure, not medical advice.
window.ST_SCENE = {
  sheet: "desk", lang: "th", seed: 5, progress: "bar",
  lines: {
    c1: { hi: ["ล้างมือ"], cap: ["ล้างมือให้ถูกวิธี", ["ทำได้ใน 6 ขั้นตอน", "ทำได้ในหกขั้นตอน"], "มาดูกันเลย"] },
    s3: { cap: ["ถูให้ทั่วอย่างน้อย", ["20 วินาที", "ยี่สิบวินาที"], "ลองนับในใจช้าๆ ไปด้วยกัน"], hi: ["20 วินาที"] },
  },
  shots: {
    c1: { layout: "cover", title: "ล้างมือ ให้ถูกวิธี", sub: "คู่มือสติกเกอร์", icon: "hands-rub", deco: ["bubbles", "sparkle"] },
    s1: { layout: "hero", icon: "faucet", title: "เปิดน้ำให้มือเปียก", sub: "น้ำสะอาดไหลผ่านมือ", motion: "peel", hand: true, deco: ["drop", "bubbles"] },
    s2: { layout: "checklist", title: "ถูสบู่ให้ทั่ว", motion: "pop", items: [
      { icon: "hand", label: "ฝ่ามือ", at: "@s2:ฝ่ามือ" },
      { icon: "hand-back", label: "หลังมือ", at: "@s2:หลังมือ" },
      { icon: "fingers-between", label: "ซอกนิ้ว", at: "@s2:ซอกนิ้ว" },
      { icon: "nails", label: "ใต้เล็บ", at: "@s2:ใต้เล็บ" } ] },
    s3: { layout: "timer", seconds: 20, icon: "stopwatch", title: "ถูมือให้นานพอ", sub: "ตัวจับเวลานี้เร่งความเร็ว", motion: "slap" },
    s4: { layout: "warning", tone: "warn", icon: "hand-point", title: "อย่าลืมหัวแม่มือ", sub: "และข้อมือด้วย", motion: "wobble" },
    s5: { layout: "versus", title: "ล้างฟองออก", a: { icon: "hands-rub", label: "ยังมีฟอง", tint: "rose" }, b: { icon: "hand", label: "สะอาดแล้ว", tint: "mint" }, mid: "arrow", motion: "slide" },
    s6: { layout: "tip", icon: "towel", title: "เคล็ดลับ", text: "ผ้าสะอาดหรือกระดาษก็ได้ ผ้าที่เปียกชื้นควรเปลี่ยนบ่อยๆ", motion: "curl" },
    r1: { layout: "recap", title: "ล้างมือเสร็จแล้ว", done: "เปียก ถู ล้าง เช็ด" },
  },
};
// genhaha:51a2907c7c1c
