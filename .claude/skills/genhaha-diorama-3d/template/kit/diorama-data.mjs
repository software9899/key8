// Adapted from sloemo01/diorama (MIT) — pose joint sign conventions of templates/poses.js (the poses themselves are ours). See CREDITS.md.
// diorama-data.mjs — the catalog of diorama-3d as plain data: scene keys, poses, gaits, cameras, sets, props, FX.
// Read by the kit in the page AND by diorama-lint.mjs in node (lint, "did you mean", schema.json, camera-inside-prop guard).
// Pose angles follow the sign conventions of sloemo01/diorama poses.js (MIT, see CREDITS.md); every pose below is ours, written as data.
import { PALETTES, MOODS } from "./diorama-palettes.mjs";
export { PALETTES, MOODS };

export const SAFE = { top: 250, bottom: 1520, right: 960, rightFromY: 900, left: 40 };
export const QUALITY = { draft: [360, 640], normal: [540, 960], high: [720, 1280] };
export const LOOKS = { pixel: "default: 64-colour snap + ordered dither + ink contour (the diorama look)", toon: "stroked toon: 4-band toon shading + ink, no palette snap, sharper (sloemo01 stroked-toon preset, adapted)", "pixel-toon": "toon shading AND the palette snap (chunky but cleaner flats)" };

export const SCENE_KEYS = ["set", "palette", "mood", "look", "quality", "seed", "cast", "poses", "shots", "stamp", "glue", "note"];
export const SHOT_KEYS = ["id", "set", "palette", "mood", "cam", "actors", "props", "hide", "fx", "sfx", "stamp", "dip", "glow", "note"];
export const ACTOR_KEYS = ["who", "at", "yaw", "face", "pose", "path", "speed", "gait", "start", "jump", "tilt", "hold", "k", "show"];
export const CAST_KEYS = ["skin", "shirt", "pants", "shoes", "hair", "hairStyle", "hat", "outfit", "sleeves", "vest", "apron", "helmet", "goggles", "belly", "scale", "torn"];
export const PROP_KEYS = ["kind", "at", "yaw", "scale", "color", "id", "spin", "lit"];
export const JUMP_KEYS = ["at", "to", "dur", "height", "pose", "spin", "splash"];
export const CAM_KEYS = ["preset", "move", "tg", "follow", "az", "el", "dist", "fov", "oy", "to", "amount", "shake", "t0", "t1", "ease"];
export const FX_KEYS = ["kind", "at", "t", "from", "to", "power", "who", "n", "color"];
export const OUTFITS = ["casual", "swim", "swimsuit", "zombie"];
export const HAIR = ["short", "cap", "bun", "messy", "long", "ponytail", "none"];
export const EASES = ["smooth", "in", "out", "linear"];
export const LIMITS = { stampChars: 22, shotMin: 2.5, shotMax: 6.5, actors: 16 };

// ---------- poses: j = joint angles [x, y, z] (radians), o = oscillations [joint, axis 0|1|2, amp, freq (rad/s), phase], drop/lift = hip height ----------
// joints: torso head shoulderL/R elbowL/R wristL/R hipL/R kneeL/R ankleL/R pelvis · scene.poses may add more in the same shape.
export const POSES = {
  stand:    { use: "idle, small breathing sway", j: { torso: [0.03, 0, 0], shoulderL: [0.02, 0, 0.1], shoulderR: [0.02, 0, -0.1], elbowL: [-0.17, 0, 0], elbowR: [-0.17, 0, 0], kneeL: [0.05, 0, 0], kneeR: [0.05, 0, 0] }, o: [["torso", 0, 0.015, 1.7], ["head", 1, 0.2, 0.6]] },
  wave:     { use: "both arms waving overhead", j: { torso: [-0.05, 0, 0], head: [-0.4, 0, 0], shoulderL: [-2.8, 0, 0.3], elbowL: [-0.2, 0, 0], shoulderR: [-2.7, 0, -0.3], elbowR: [-0.2, 0, 0], kneeL: [0.05, 0, 0], kneeR: [0.05, 0, 0] }, o: [["shoulderL", 2, 0.4, 8], ["shoulderR", 2, -0.4, 8, 1]] },
  hi:       { use: "one-hand hello", j: { torso: [0, 0, 0.04], head: [-0.15, 0, 0.1], shoulderR: [-2.5, 0, -0.35], elbowR: [-0.5, 0, 0], shoulderL: [0.05, 0, 0.12], elbowL: [-0.2, 0, 0], kneeL: [0.05, 0, 0] }, o: [["shoulderR", 2, -0.3, 9]] },
  cheer:    { use: "jumping for joy, fists up", j: { torso: [-0.12, 0, 0], head: [-0.35, 0, 0], shoulderL: [-2.9, 0, 0.35], shoulderR: [-2.9, 0, -0.35], elbowL: [-0.15, 0, 0], elbowR: [-0.15, 0, 0], kneeL: [0.15, 0, 0], kneeR: [0.15, 0, 0] }, o: [["shoulderL", 0, 0.22, 9], ["shoulderR", 0, 0.22, 9, 0.6], ["lift", 0, 0.05, 9]] },
  clap:     { use: "clapping in front of the chest", j: { torso: [0.02, 0, 0], head: [-0.1, 0, 0], shoulderL: [-1.25, 0, 0.1], shoulderR: [-1.25, 0, -0.1], elbowL: [-0.7, 0, 0], elbowR: [-0.7, 0, 0] }, o: [["shoulderL", 2, 0.22, 13], ["shoulderR", 2, -0.22, 13]] },
  point:    { use: "points ahead with the right arm", j: { torso: [0.12, 0, 0], head: [-0.1, 0, 0], shoulderR: [-1.75, 0, -0.1], elbowR: [-0.05, 0, 0], shoulderL: [-0.4, 0, 0.2], elbowL: [-1.2, 0, 0], hipL: [-0.2, 0, 0.08], hipR: [0.15, 0, -0.08], kneeL: [0.2, 0, 0], kneeR: [0.1, 0, 0] }, o: [["shoulderR", 0, 0.05, 6]] },
  proud:    { use: "hands on hips, chin up", j: { torso: [-0.08, 0, 0], head: [-0.25, 0, 0], shoulderL: [0.25, 0, 0.6], elbowL: [-1.7, 0.3, 0], shoulderR: [0.25, 0, -0.6], elbowR: [-1.7, -0.3, 0], hipL: [0, 0, 0.12], hipR: [0, 0, -0.12], kneeL: [0.05, 0, 0], kneeR: [0.05, 0, 0] }, o: [["head", 1, 0.2, 0.8]] },
  whistle:  { use: "lifeguard: whistle at the mouth, other hand on hip", j: { torso: [-0.04, 0, 0], head: [-0.12, 0, 0], shoulderR: [-1.05, 0, -0.55], elbowR: [-2.25, 0, 0], shoulderL: [0.25, 0, 0.6], elbowL: [-1.7, 0.3, 0], kneeL: [0.05, 0, 0], kneeR: [0.05, 0, 0] }, o: [["torso", 0, 0.03, 14]] },
  shrug:    { use: "palms up, 'what?'", j: { torso: [-0.03, 0, 0], head: [0, 0, 0.22], shoulderL: [-0.35, 0, 0.55], shoulderR: [-0.35, 0, -0.55], elbowL: [-1.7, 0, 0], elbowR: [-1.7, 0, 0], wristL: [0.4, 0, 0], wristR: [0.4, 0, 0] }, o: [["lift", 0, 0.015, 5]] },
  laugh:    { use: "holding the belly, shaking with laughter", j: { torso: [0.18, 0, 0], head: [-0.35, 0, 0], shoulderL: [-0.5, 0, 0.25], shoulderR: [-0.5, 0, -0.25], elbowL: [-1.6, 0, 0], elbowR: [-1.6, 0, 0], kneeL: [0.12, 0, 0], kneeR: [0.12, 0, 0] }, o: [["torso", 0, 0.09, 11], ["head", 0, 0.1, 11, 0.5]] },
  sheepish: { use: "small wave, head tilted (oops)", j: { torso: [0.02, 0, 0.05], head: [0.1, 0, 0.28], drop: 0.02, shoulderR: [-2.2, 0, -0.25], elbowR: [-0.9, 0, 0], shoulderL: [0.1, 0, 0.15], elbowL: [-0.4, 0, 0], kneeL: [0.12, 0, 0], kneeR: [0.05, 0, 0] }, o: [["shoulderR", 2, -0.25, 7]] },
  recoil:   { use: "leaning back, hands up (shock)", drop: 0.05, j: { torso: [-0.32, 0, 0], head: [0.15, 0, 0], shoulderL: [-2.2, 0, 0.5], shoulderR: [-2.25, 0, -0.5], elbowL: [-1.2, 0, 0], elbowR: [-1.2, 0, 0], wristL: [0.6, 0, 0], wristR: [0.6, 0, 0], hipL: [-0.45, 0, 0.1], hipR: [0.3, 0, -0.08], kneeL: [0.6, 0, 0], kneeR: [0.35, 0, 0] }, o: [["torso", 2, 0.05, 9]] },
  ready:    { use: "crouched, arms swinging back — about to jump", drop: 0.12, j: { torso: [0.5, 0, 0], head: [-0.5, 0, 0], hipL: [-0.75, 0, 0.06], hipR: [-0.75, 0, -0.06], kneeL: [0.95, 0, 0], kneeR: [0.95, 0, 0], ankleL: [-0.25, 0, 0], ankleR: [-0.25, 0, 0], shoulderL: [0.8, 0, 0.15], shoulderR: [0.8, 0, -0.15], elbowL: [-0.2, 0, 0], elbowR: [-0.2, 0, 0] }, o: [["shoulderL", 0, 0.3, 6], ["shoulderR", 0, 0.3, 6]] },
  tuck:     { use: "cannonball: knees hugged to the chest (use in jump.pose)", j: { torso: [0.55, 0, 0], head: [-0.25, 0, 0], hipL: [-2.05, 0, 0.18], hipR: [-2.05, 0, -0.18], kneeL: [2.35, 0, 0], kneeR: [2.35, 0, 0], ankleL: [0.3, 0, 0], ankleR: [0.3, 0, 0], shoulderL: [-0.95, 0, 0.3], shoulderR: [-0.95, 0, -0.3], elbowL: [-1.9, 0, 0], elbowR: [-1.9, 0, 0] } },
  dive:     { use: "arms straight over the head, body straight (use in jump.pose)", j: { torso: [0, 0, 0], head: [0.2, 0, 0], shoulderL: [-3.0, 0, 0.08], shoulderR: [-3.0, 0, -0.08], elbowL: [0, 0, 0], elbowR: [0, 0, 0], ankleL: [0.5, 0, 0], ankleR: [0.5, 0, 0] } },
  starfish: { use: "spread-eagle in the air (belly-flop)", j: { torso: [0.1, 0, 0], head: [-0.4, 0, 0], shoulderL: [-1.6, 0, 1.2], shoulderR: [-1.6, 0, -1.2], hipL: [-0.2, 0, 0.5], hipR: [-0.2, 0, -0.5], kneeL: [0.2, 0, 0], kneeR: [0.2, 0, 0] }, o: [["shoulderL", 2, 0.25, 14], ["shoulderR", 2, -0.25, 14, 1]] },
  tread:    { use: "treading water (place the actor at water level)", drop: 0.0, j: { torso: [0.05, 0, 0], head: [-0.15, 0, 0], shoulderL: [-0.6, 0, 0.6], shoulderR: [-0.6, 0, -0.6], elbowL: [-0.6, 0, 0], elbowR: [-0.6, 0, 0], hipL: [-0.4, 0, 0.08], hipR: [-0.4, 0, -0.08], kneeL: [0.8, 0, 0], kneeR: [0.8, 0, 0] }, o: [["shoulderL", 2, 0.3, 4], ["shoulderR", 2, -0.3, 4], ["hipL", 0, 0.3, 4], ["hipR", 0, -0.3, 4], ["lift", 0, 0.03, 4]] },
  float:    { use: "floating on the back, arms out (use with tilt: [-1.45, 0, -0.75])", j: { head: [0.3, 0, 0], shoulderL: [-1.5, 0, 1.3], shoulderR: [-1.5, 0, -1.3], elbowL: [-0.2, 0, 0], elbowR: [-0.2, 0, 0], hipL: [0, 0, 0.18], hipR: [0, 0, -0.18], kneeL: [0.15, 0, 0], kneeR: [0.15, 0, 0] }, o: [["shoulderL", 2, 0.12, 2], ["shoulderR", 2, -0.12, 2]] },
  lounge:   { use: "lying back on a deck chair, hands behind the head", drop: 0.48, j: { torso: [-0.75, 0, 0], head: [0.45, 0, 0], hipL: [-0.85, 0, 0.06], hipR: [-0.85, 0, -0.06], kneeL: [0.25, 0, 0], kneeR: [0.4, 0, 0], shoulderL: [-2.6, 0, 0.75], shoulderR: [-2.6, 0, -0.75], elbowL: [-2.3, 0, 0], elbowR: [-2.3, 0, 0] }, o: [["head", 1, 0.15, 0.5]] },
  sit:      { use: "sitting upright on a chair / bench, hands on knees", drop: 0.42, j: { torso: [0.05, 0, 0], hipL: [-1.5, 0, 0.08], hipR: [-1.5, 0, -0.08], kneeL: [1.5, 0, 0], kneeR: [1.5, 0, 0], shoulderL: [-0.6, 0, 0.1], shoulderR: [-0.6, 0, -0.1], elbowL: [-0.6, 0, 0], elbowR: [-0.6, 0, 0] }, o: [["head", 1, 0.25, 0.7]] },
  sitEat:   { use: "sitting, right hand to the mouth", drop: 0.42, j: { torso: [0.05, 0, 0], hipL: [-1.5, 0, 0.1], hipR: [-1.5, 0, -0.1], kneeL: [1.45, 0, 0], kneeR: [1.55, 0, 0], shoulderR: [-1.12, 0, -0.15], elbowR: [-2.0, 0, 0], shoulderL: [-0.7, 0, 0.1], elbowL: [-1.1, 0, 0] }, o: [["shoulderR", 0, -0.12, 6], ["head", 0, 0.04, 6]] },
  sitGround:{ use: "cross-legged on the ground", drop: 0.66, j: { torso: [0.12, 0, 0], head: [-0.15, 0, 0], hipL: [-1.45, 0, 0.55], hipR: [-1.45, 0, -0.55], kneeL: [2.3, 0, 0], kneeR: [2.3, 0, 0], shoulderL: [-0.55, 0, 0.1], shoulderR: [-0.55, 0, -0.1], elbowL: [-0.9, 0, 0], elbowR: [-0.9, 0, 0] }, o: [["head", 1, 0.15, 0.7]] },
  crouch:   { use: "hiding low, looking around", drop: 0.36, j: { torso: [0.42, 0, 0], head: [-0.4, 0, 0], hipL: [-1.35, 0, 0.12], hipR: [-1.2, 0, -0.12], kneeL: [2.0, 0, 0], kneeR: [1.9, 0, 0], ankleL: [-0.55, 0, 0], ankleR: [-0.6, 0, 0], shoulderL: [-0.6, 0, 0.1], shoulderR: [-0.7, 0, -0.1], elbowL: [-1.1, 0, 0], elbowR: [-1.0, 0, 0] }, o: [["head", 1, 0.35, 0.7]] },
  holdUp:   { use: "trophy / prize held high with both hands", j: { torso: [-0.1, 0, 0], head: [-0.45, 0, 0], shoulderL: [-2.95, 0, 0.16], shoulderR: [-2.95, 0, -0.16], elbowL: [-0.35, 0, 0], elbowR: [-0.35, 0, 0], kneeL: [0.08, 0, 0], kneeR: [0.08, 0, 0] }, o: [["lift", 0, 0.03, 8]] },
  dance:    { use: "silly dance, arms pumping", j: { torso: [0.05, 0, 0], head: [-0.15, 0, 0], shoulderL: [-1.2, 0, 0.3], shoulderR: [-1.2, 0, -0.3], elbowL: [-1.4, 0, 0], elbowR: [-1.4, 0, 0], kneeL: [0.25, 0, 0], kneeR: [0.25, 0, 0] }, o: [["shoulderL", 0, 0.6, 7], ["shoulderR", 0, 0.6, 7, 3.14], ["torso", 1, 0.3, 7], ["lift", 0, 0.05, 14], ["kneeL", 0, 0.2, 7], ["kneeR", 0, 0.2, 7, 3.14]] },
  hammer:   { use: "hammering at a wall (left hand holds the plank)", j: { torso: [0.1, -0.15, 0], head: [0.1, -0.15, 0], shoulderL: [-1.45, 0.25, 0.1], elbowL: [-0.35, 0, 0], shoulderR: [-1.7, -0.3, -0.12], elbowR: [-0.95, 0, 0], hipL: [-0.15, 0, 0.06], hipR: [0.12, 0, -0.06], kneeL: [0.15, 0, 0], kneeR: [0.1, 0, 0] }, o: [["shoulderR", 0, 0.7, 13.8], ["elbowR", 0, 0.55, 13.8]] },
  claw:     { use: "zombie at a barricade, arms high, clawing", drop: 0.04, j: { torso: [0.38, 0, 0], head: [0, 0, 0.3], hipL: [-0.35, 0, 0.08], hipR: [0.25, 0, -0.08], kneeL: [0.35, 0, 0], kneeR: [0.2, 0, 0], ankleL: [0.1, 0, 0], ankleR: [0.25, 0, 0], shoulderL: [-1.75, 0, 0.25], shoulderR: [-1.7, 0, -0.25], elbowL: [-0.25, 0, 0], elbowR: [-0.3, 0, 0], wristL: [0.6, 0, 0], wristR: [0.6, 0, 0] }, o: [["shoulderL", 0, 0.3, 5.2], ["shoulderR", 0, -0.3, 4.1, 1], ["torso", 0, 0.06, 5.2]] },
  flail:    { use: "thrown through the air, limbs flailing", j: { shoulderL: [-0.6, 0, 1.4], shoulderR: [-0.6, 0, -1.4], elbowL: [-0.4, 0, 0], elbowR: [-0.4, 0, 0], hipL: [0, 0, 0.45], hipR: [0, 0, -0.45], kneeL: [0.5, 0, 0], kneeR: [0.6, 0, 0] }, o: [["shoulderL", 0, 0.5, 14], ["shoulderR", 0, -0.5, 12, 1], ["hipL", 0, -0.4, 12], ["hipR", 0, 0.4, 14], ["torso", 2, 0.2, 12]] },
};
export const GAITS = { walk: "everyday walk", run: "sprint", shamble: "zombie drag-foot shamble", carry: "walking with both arms holding something in front", old: "slow stooped walk", waddle: "duck-like waddle, arms out", swim: "front crawl lying in the water (auto tilt)" };

// ---------- cameras: an orbit pose around a target. az = degrees around Y from +Z (toward +X), el = degrees up, dist = metres or "fit" ----------
export const CAM_PRESETS = {
  hero:  { use: "the diorama look: three-quarter, whole slab fitted to the frame", az: 38, el: 30, dist: "fit", fov: 20, oy: -0.04 },
  wide:  { use: "lower three-quarter, slab fitted wider (establishing)", az: 24, el: 20, dist: "fit", fov: 20, oy: -0.03 },
  top:   { use: "high bird's-eye over the slab", az: 10, el: 62, dist: "fit", fov: 20, oy: 0 },
  mid:   { use: "medium shot on the target / followed actor (people read well)", az: 30, el: 18, dist: 13, fov: 22, oy: 0.02 },
  close: { use: "close-up on an actor (chest up)", az: 20, el: 10, dist: 6, fov: 24, oy: 0.04 },
  low:   { use: "low hero angle looking up", az: 28, el: 5, dist: 7, fov: 26, oy: -0.05 },
  side:  { use: "flat side view (races, jumps across the frame)", az: 90, el: 8, dist: 12, fov: 22, oy: 0 },
  front: { use: "straight-on front view", az: 0, el: 14, dist: 12, fov: 20, oy: 0 },
};
export const CAM_MOVES = { still: "no move", push: "slow push in (dist × 1 → 1-amount)", pull: "pull back (dist × 1-amount → 1)", orbit: "orbit by amount degrees (default 18)",
  rise: "crane up by amount degrees of elevation (default 10)", drop: "crane down", pan: "slide the target along X by amount metres (default 1.5)", track: "follow the 'follow' actor every frame",
  to: "ease to the 'to' pose ({ az, el, dist, tg, fov }) between t0 and t1", shake: "handheld shake (amount metres)" };

// ---------- props: size [w, h, d] metres at yaw 0 (origin on the ground at the centre) — the validator and the camera guard use these boxes ----------
export const PROPS = {
  "pool-water":     { use: "pool water surface + tiled basin (sits in the slab hole of the pool set)", size: [6.4, 0.3, 4.0], solid: false, group: "pool" },
  "diving-board":   { use: "diving board on a stand, sticks out +X", size: [2.6, 0.7, 0.6], group: "pool" },
  "pool-ladder":    { use: "chrome pool ladder", size: [0.6, 1.1, 0.4], group: "pool" },
  "lifeguard-chair":{ use: "tall white lifeguard chair", size: [1.0, 2.4, 1.0], group: "pool" },
  "deck-chair":     { use: "reclining deck chair (lounge pose fits)", size: [0.7, 0.6, 1.8], group: "pool" },
  umbrella:         { use: "striped beach umbrella", size: [2.2, 2.4, 2.2], solid: false, group: "pool" },
  palm:             { use: "palm tree", size: [2.4, 3.6, 2.4], group: "nature" },
  "float-ring":     { use: "inflatable ring (floats on water)", size: [0.9, 0.25, 0.9], group: "pool" },
  duck:             { use: "big rubber duck", size: [0.6, 0.6, 0.8], group: "pool" },
  towel:            { use: "beach towel on the ground", size: [0.8, 0.03, 1.6], solid: false, group: "pool" },
  cooler:           { use: "drinks cooler box", size: [0.7, 0.5, 0.45], group: "pool" },
  fence:            { use: "low picket fence segment (4 m)", size: [4, 0.9, 0.12], group: "town" },
  plant:            { use: "potted plant", size: [0.6, 1.0, 0.6], group: "nature" },
  bush:             { use: "round bush", size: [1.2, 0.9, 1.2], group: "nature" },
  tree:             { use: "round leafy tree", size: [2.2, 3.6, 2.2], group: "nature" },
  banner:           { use: "string of pennant flags between two poles (6 m)", size: [6, 2.6, 0.2], solid: false, group: "party" },
  podium:           { use: "winners' podium 1-2-3", size: [2.4, 0.9, 0.8], group: "party" },
  "judge-table":    { use: "judges' table with score cards", size: [2.0, 1.0, 0.7], group: "party" },
  shop:             { use: "two-storey corner shop with awning and flat roof (parapet)", size: [7.2, 5.9, 3.4], group: "town" },
  lamp:             { use: "street lamp (lights up in dusk/night moods)", size: [1.2, 4.3, 0.3], group: "town" },
  car:              { use: "small hatchback car", size: [3.0, 1.5, 1.5], group: "town" },
  "barrel-fire":    { use: "oil drum with flames", size: [0.7, 1.3, 0.7], group: "town" },
  cone:             { use: "traffic cone", size: [0.36, 0.45, 0.36], group: "town" },
  dumpster:         { use: "green dumpster", size: [1.6, 1.1, 1.0], group: "town" },
  bench:            { use: "park bench", size: [1.6, 0.8, 0.5], group: "town" },
  crate:            { use: "wooden crate", size: [0.6, 0.6, 0.6], group: "town" },
  stall:            { use: "market stall with striped awning and goods", size: [2.4, 2.5, 1.4], group: "market" },
  lanterns:         { use: "string of glowing lanterns (6 m)", size: [6, 3.0, 0.3], solid: false, group: "market" },
  table:            { use: "small table", size: [1.0, 0.75, 0.7], group: "market" },
  stool:            { use: "plastic stool", size: [0.35, 0.45, 0.35], group: "market" },
  cart:             { use: "food cart with umbrella and steam", size: [1.8, 2.2, 1.0], group: "market" },
  heli:             { use: "helicopter, rotor drawn as a motion-blur disc when spinning (spin: 1)", size: [2.0, 2.4, 6.5], group: "vehicle" },
  ball:             { use: "beach ball", size: [0.4, 0.4, 0.4], hold: true, group: "hand" },
  trophy:           { use: "gold trophy cup (hand prop: hold)", size: [0.3, 0.45, 0.3], hold: true, group: "hand" },
  flare:            { use: "red road flare with smoke (hand prop)", size: [0.1, 0.35, 0.1], hold: true, group: "hand" },
  hammer:           { use: "hammer (hand prop)", size: [0.16, 0.4, 0.06], hold: true, group: "hand" },
  scorecard:        { use: "judge's score card (hand prop, color sets the card)", size: [0.35, 0.3, 0.02], hold: true, group: "hand" },
  drink:            { use: "coconut / cup with a straw (hand prop)", size: [0.14, 0.25, 0.14], hold: true, group: "hand" },
};

// ---------- sets: a slab + its default props (all data). hole = a cut in the slab top (pool basin). castScale = toy-scale people ----------
export const SETS = {
  pool: { use: "neighbourhood swimming pool: diving board, lifeguard chair, deck chairs, palms", mood: "day", palette: "day", castScale: 1.2, waterY: -0.22,
    slab: { w: 11, d: 11, depth: 0.8, top: "#f3eddf", tile: true, side: "#c9bda9", hole: { x: 0.3, z: 0.4, w: 6.4, d: 4.0, depth: 1.5, wall: "#67bfc4" } },
    props: [
      { kind: "pool-water", at: [0.3, 0.4], id: "water" },
      { kind: "diving-board", at: [-3.75, 0.4], id: "board" },
      { kind: "pool-ladder", at: [3.2, -1.45], yaw: 180, id: "ladder" },
      { kind: "lifeguard-chair", at: [4.5, -2.6], yaw: -30, id: "guardchair" },
      { kind: "deck-chair", at: [-1.6, -3.35], yaw: 0, id: "chair1" }, { kind: "deck-chair", at: [-0.3, -3.35], yaw: 0, id: "chair2" },
      { kind: "umbrella", at: [-0.95, -4.2], id: "umbrella" },
      { kind: "palm", at: [-4.4, -4.3], id: "palm1" }, { kind: "palm", at: [4.4, -4.6], yaw: 60, id: "palm2" },
      { kind: "float-ring", at: [1.9, 1.6], id: "ring" }, { kind: "duck", at: [-0.6, -0.5], yaw: 40, id: "duck" },
      { kind: "towel", at: [2.0, -3.4], yaw: 80, id: "towel" }, { kind: "cooler", at: [1.1, -3.6], id: "cooler" },
      { kind: "fence", at: [-2.6, -5.3], id: "fence1" }, { kind: "fence", at: [1.6, -5.3], id: "fence2" },
      { kind: "plant", at: [-4.8, 4.6], id: "plant1" }, { kind: "plant", at: [4.8, 4.6], id: "plant2" },
      { kind: "banner", at: [0.3, -4.9], id: "banner" },
    ] },
  street: { use: "street corner: two-storey shop, road with crossing, lamp, car, cones (the zombie POC set, tidied)", mood: "dusk", palette: "dusk", castScale: 1.15,
    slab: { w: 12, d: 12, depth: 0.7, top: "#454a55", road: true, side: "#3c3936" },
    props: [
      { kind: "shop", at: [-2.0, -4.1], id: "shop" }, { kind: "lamp", at: [2.6, -1.6], id: "lamp" }, { kind: "car", at: [3.6, 2.6], yaw: 20, id: "car" },
      { kind: "barrel-fire", at: [-5.0, 0.3], id: "barrel" }, { kind: "cone", at: [0.9, 1.1], id: "cone1" }, { kind: "cone", at: [-1.6, 3.4], id: "cone2" },
      { kind: "dumpster", at: [4.6, -4.4], id: "dumpster" }, { kind: "bench", at: [-4.2, -1.3], id: "bench" }, { kind: "tree", at: [4.7, -1.4], id: "tree" },
    ] },
  market: { use: "night market plaza: three stalls, lantern strings, tables, food cart", mood: "party", palette: "neon", castScale: 1.2,
    slab: { w: 11, d: 11, depth: 0.7, top: "#8a7a6a", tile: true, side: "#3a2418" },
    props: [
      { kind: "stall", at: [-3.3, -3.4], id: "stall1" }, { kind: "stall", at: [0, -3.6], id: "stall2" }, { kind: "stall", at: [3.3, -3.4], id: "stall3" },
      { kind: "lanterns", at: [0, -2.0], id: "lanterns1" }, { kind: "lanterns", at: [0, 1.4], id: "lanterns2" },
      { kind: "table", at: [-2.2, 1.2], id: "table1" }, { kind: "stool", at: [-2.9, 1.2], id: "stool1" }, { kind: "stool", at: [-1.5, 1.2], id: "stool2" },
      { kind: "table", at: [1.8, 2.4], id: "table2" }, { kind: "stool", at: [1.1, 2.4], id: "stool3" }, { kind: "stool", at: [2.5, 2.4], id: "stool4" },
      { kind: "cart", at: [4.3, 0.6], yaw: -70, id: "cart" }, { kind: "crate", at: [-4.6, -0.6], id: "crate1" }, { kind: "crate", at: [-4.5, 0.1], yaw: 20, id: "crate2" },
      { kind: "plant", at: [-4.7, 4.5], id: "plant1" }, { kind: "bush", at: [4.5, 4.4], id: "bush1" },
    ] },
};

// ---------- FX (closed-form in time; unlit so they stay bright after the palette snap) ----------
export const FX = {
  splash:   { use: "water burst + foam + rings (auto on a jump that lands in water)", keys: ["at", "t", "power"] },
  ripples:  { use: "expanding rings on the water", keys: ["at", "t", "n"] },
  wake:     { use: "foam trail + rings behind a moving actor (swimmers)", keys: ["who", "from", "to"] },
  confetti: { use: "falling confetti over the slab", keys: ["t", "at", "n"] },
  smoke:    { use: "rising smoke puffs", keys: ["at", "from", "to"] },
  sparkle:  { use: "little star glints around a point (prizes, 'ding')", keys: ["at", "t", "n", "color"] },
};
// genhaha:75737766697d
