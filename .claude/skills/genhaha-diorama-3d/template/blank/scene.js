// Scene data: ONE statement of plain data (no functions): const SCENE = { ... }. shots is keyed by the shot ids of captions.js, in script order.
// Names and values are checked by `diorama-3d sync` (it says what is valid). More examples: demo/scene.js and references/diorama-3d-craft.md.
const SCENE = {
  set: "pool",
  palette: "day",
  mood: "day",
  look: "pixel",
  cast: {
    kid: { outfit: "swim", skin: "#f8dcc0", pants: "#3a8ef0", hairStyle: "short", hair: "#2a2622", scale: 0.72 },
    mom: { outfit: "swimsuit", skin: "#f2c8a4", shirt: "#ff8fb8", hairStyle: "ponytail", hair: "#1e1a18" },
  },
  shots: {
    intro: { stamp: "ตัวอย่าง", cam: { preset: "hero", move: "orbit", amount: 12 },
      actors: [{ who: "kid", at: [-3.5, 1.8], yaw: 30, pose: "cheer" }, { who: "mom", at: [-1.9, -0.8], yaw: 20, pose: "wave" }] },
    next: { cam: { tg: [-2.4, 0.9, 0.8], az: 30, el: 14, dist: 18, fov: 22, move: "push", amount: 0.12 },
      actors: [{ who: "kid", at: [-2.4, 0.8], yaw: 20, pose: "cheer" }] },
  },
};
// genhaha:75737766697d
