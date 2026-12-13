// Scene data: the whole clip as ONE statement of plain data (no functions, no URLs): const SCENE = { ... }.
// shots is an object keyed by the shot ids of captions.js, in script order. Check it with: diorama-3d sync (names every mistake and says what is valid).
// set: pool | street | market · palette: day | dusk | neon | pastel · mood: day | golden | dusk | night | party · look: pixel | toon | pixel-toon
// cast: { name: { outfit, skin, shirt, pants, hairStyle, ... } } · shot: { cam, actors, props, hide, fx, sfx, stamp, palette, mood }
// actor: { who, at: [x, z] | [x, y, z], yaw (deg), pose: "name" | [[time, "name"], ...], path, gait, speed, start, jump: { at, to, dur, height, pose, splash }, hold: { r: "trophy" } }
// Times: seconds from the shot start, "@key" or "@key:word" (a spoken word), with +0.3 / -0.8. Camera: close shots dist 15-22 at fov 22; see references/diorama-3d-craft.md.
const SCENE = {
  set: "pool",
  palette: "day",
  mood: "day",
  look: "pixel",
  quality: "normal",
  glue: ["กระโดดตูม", "สิบเต็ม", "เป็ดยาง", "ลุงต้น", "น้องเล็ก", "นิดเดียว"],
  cast: {
    kid:   { outfit: "swim", skin: "#f8dcc0", pants: "#3a8ef0", hairStyle: "short", hair: "#2a2622", scale: 0.72 },
    uncle: { outfit: "swim", skin: "#d6a070", pants: "#ff5b4a", hairStyle: "short", hair: "#3a2a20", belly: 1 },
    mom:   { outfit: "swimsuit", skin: "#f2c8a4", shirt: "#ff8fb8", hairStyle: "ponytail", hair: "#1e1a18", goggles: "#3a8ef0" },
    guard: { outfit: "casual", skin: "#c48a62", shirt: "#d93a2c", pants: "#ffcf3a", sleeves: "short", hairStyle: "cap", hat: "#ffcf3a", shoes: "#fffdf8" },
    j1:    { outfit: "casual", skin: "#e8c09a", shirt: "#3fc0a8", pants: "#2848a8", sleeves: "short", hairStyle: "bun", hair: "#5a3a20" },
    j2:    { outfit: "casual", skin: "#b07a52", shirt: "#ffcf3a", pants: "#62666d", sleeves: "short", hairStyle: "short", hair: "#1e1a18" },
    j3:    { outfit: "casual", skin: "#f2d0b0", shirt: "#8a5ad0", pants: "#5a3a20", sleeves: "long", hairStyle: "long", hair: "#c9a66b" },
  },
  shots: {
    hook: { stamp: "รอบชิงชนะเลิศ", cam: { preset: "hero", move: "orbit", amount: 14 },
      props: [{ kind: "judge-table", at: [4.55, 0.6], yaw: -90, id: "table" }],
      actors: [
        { who: "kid", at: [-3.5, 1.8], yaw: 30, pose: "cheer" },
        { who: "uncle", at: [-4.4, -0.5], yaw: 60, pose: "proud" },
        { who: "mom", at: [-1.9, -0.8], path: [[2.6, -0.8]], gait: "swim", speed: 1.1 },
        { who: "guard", at: [4.5, 1.25, -2.55], yaw: -30, pose: "sit" },
        { who: "j1", at: [5.1, 0.05], yaw: -90, pose: "clap" }, { who: "j2", at: [5.1, 0.6], yaw: -90, pose: "clap", k: 0.4 }, { who: "j3", at: [5.1, 1.15], yaw: -90, pose: "wave" },
      ],
      fx: [{ kind: "wake", who: "mom" }], sfx: ["whistle@0.4"] },
    kid: { stamp: "ผู้เข้าแข่งขัน 1", cam: { tg: [-1.3, 0.8, 0.6], az: 30, el: 14, dist: 15, fov: 22, move: "push", amount: 0.1 },
      actors: [
        { who: "kid", at: [-2.3, 0.6, 0.4], path: [[-1.75, 0.6, 0.4]], speed: 1.0, pose: "ready", jump: { at: "@k1:ตูม-0.75", to: [-0.8, 0.6], dur: 0.75, height: 1.0, pose: "tuck", splash: 0.7 } },
        { who: "uncle", at: [-4.4, 0.4], yaw: 90, pose: "proud" },
        { who: "mom", at: [0.4, -0.6], yaw: -100, pose: "tread" },
      ] },
    uncle: { stamp: "ผู้เข้าแข่งขัน 2", cam: { tg: [-1.1, 1.4, 0.6], az: 24, el: 11, dist: 22, fov: 22, move: "push", amount: 0.08 },
      actors: [
        { who: "uncle", at: [-3.95, 0.6, 0.4], path: [[-1.7, 0.6, 0.4]], gait: "run", speed: 3.0, start: "@u1:วิ่ง", pose: "ready",
          jump: { at: "@u1:ตูม-1.0", to: [0.2, 0.9], dur: 1.0, height: 2.2, pose: "tuck", splash: 2.0 } },
        { who: "kid", at: [2.0, 1.8], yaw: -120, pose: [[0, "tread"], ["@u1:ตูม", "recoil"]] },
        { who: "mom", at: [2.4, -0.6], yaw: -80, pose: "tread" },
      ] },
    judges: { stamp: "คะแนน", cam: { tg: [5.0, 1.5, 0.6], az: -66, el: 11, dist: 11, fov: 24, move: "push", amount: 0.12 },
      props: [{ kind: "judge-table", at: [4.55, 0.6], yaw: -90, id: "table" }],
      actors: [
        { who: "j1", at: [5.1, 0.05], yaw: -90, pose: [[0, "recoil"], ["@j1:ชูป้าย", "holdUp"]], hold: { r: "scorecard" } },
        { who: "j2", at: [5.1, 0.6], yaw: -90, pose: [[0, "recoil"], ["@j1:ชูป้าย+0.1", "holdUp"]], hold: { r: "scorecard" }, k: 0.3 },
        { who: "j3", at: [5.1, 1.15], yaw: -90, pose: [[0, "recoil"], ["@j1:ชูป้าย+0.2", "holdUp"]], hold: { r: "scorecard" }, k: 0.6 },
      ],
      fx: [{ kind: "splash", at: [3.2, 0.6], t: 0.05, power: 1.3 }], sfx: ["crowd@@j1:ชูป้าย"] },
    twist: { stamp: "แชมป์!", mood: "golden", cam: { preset: "mid", tg: [-0.6, 0.7, -0.7], az: 26, el: 24, dist: 17, move: "push", amount: 0.18 },
      props: [{ kind: "trophy", at: [-0.58, 0.4, -0.46], scale: 1.8, id: "cup" }],
      actors: [
        { who: "kid", at: [-1.5, -2.1], pose: "cheer" },
        { who: "guard", at: [-0.3, -2.2], pose: "shrug" },
        { who: "j1", at: [0.7, -2.1], pose: "clap" },
        { who: "uncle", at: [1.0, 0.4], yaw: -60, pose: "laugh" },
        { who: "mom", at: [-2.1, -0.6], yaw: 120, pose: "tread" },
      ],
      fx: [{ kind: "confetti", t: "@t1:เป็ดยาง", at: [-0.6, -0.5] }, { kind: "sparkle", at: [-0.58, 1.0, -0.46], t: "@t1:เป็ดยาง" }, { kind: "ripples", at: [-0.6, -0.5], t: 0.2 }] },
  },
};
// genhaha:75737766697d
