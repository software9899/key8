// recipe DRAW YOUR OWN ART: look studio · grade natural · hook = a question · first picture = a drawn street (cluster `backdrop`) with a drawn shop sign in front · a floor plan with pen marks + markers placed ON the drawing (on / fx / fy) · a bike on tape with a pen circle · ending = a "drawn illustration" plate + a solid stamp (end: "last").
// The pictures are three flat-vector SVG files in assets/user/ (made with the MCP add_svg tool, or written by hand and saved there): type "art" shows them with their own colours (no sepia, no border, no pin). Drawn art is illustration, never evidence of a real event or person: say so on screen.
const SCENE = {
  look: "studio", grade: "natural", flow: "auto", gap: 2400,
  hook: { lines: ["อยากเปิด", "[ร้านจักรยาน]?"], until: "e1>", pos: "top-left" },
  end: "last",
  clusters: {
    sign: { backdrop: { src: "assets/user/street.svg", w: 4600, shadow: false }, items: [
      { id: "shop-sign", type: "art", src: "assets/user/shop-sign.svg", w: 2300, rot: -2, at: "e1+0.3", label: "ป้ายร้าน", labelAt: "e2@ป้ายร้าน" },
      { type: "pen", kind: "underline", on: "shop-sign", fx: 0.5, fy: 0.9, w: 1500, color: "red", at: "e2@มองเห็น" },
    ] },
    plan: { items: [
      { id: "floor-plan", type: "art", src: "assets/user/floor-plan.svg", w: 3600, rot: -1, frame: "paper", at: "e3+0.2", label: "ผังร้าน", labelAt: "e3@ผังร้าน" },
      { type: "pen", kind: "ellipse", on: "floor-plan", fx: 0.27, fy: 0.5, w: 1400, h: 1700, color: "red", at: "e4@โซนซ่อม" },
      { type: "marker", on: "floor-plan", fx: 0.62, fy: 0.62, label: "เคาน์เตอร์", side: "right", color: "ink", at: "e4@เคาน์เตอร์" },
    ] },
    bike: { items: [
      { id: "bike", type: "art", src: "assets/user/bike.svg", w: 2800, rot: 1.5, frame: "tape", at: "e5+0.2" },
      { type: "pen", kind: "ellipse", on: "bike", fx: 0.78, fy: 0.66, w: 900, h: 900, color: "red", at: "e5@ยางแบน" },
      { type: "plate", text: "ภาพวาดประกอบ", sub: "ไม่ใช่ภาพถ่ายจริง", style: "tag", size: 200, x: 0, y: 1500, rot: -2, at: "e6@ภาพวาดประกอบ" },
      { type: "stamp", text: "เปิดร้านได้!", size: 380, solid: true, color: "red", x: 600, y: -350, rot: -8, at: "e6>-0.2" },
    ] },
  },
};
// genhaha:88aa269c9c45
