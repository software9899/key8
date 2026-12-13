// ax-schema.js — every valid NAME of the ascii-3d style (sets, object kinds, cams, events, overlays, looks) with a one-line hint.
// Read by ax-validate.js (in the page: red error card) and `ascii-3d sync` (--catalog / --lint). The engine (ax-*.mjs) implements each name.
(function () {
  const S = {
    sets: {
      space: "black space, star field that follows the camera; setOpt { warp: 0..1 | keyframes (star streaks), dust: true }",
      city: "night city blocks along -z with a road, grid and moving car lights; cam fly/chase works out of the box",
      "server-room": "corridor of server racks with blinking LEDs, cable trays and floor tiles along -z",
      terrain: "wire-mesh mountains (synthwave) with an optional sun; setOpt { sun: true, color }",
      tunnel: "data tunnel: rings and light rails along -z for fly-through shots",
      grid: "floor grid to the horizon, empty stage for objects / data bars",
      void: "nothing but black (titles, single objects); setOpt { rain: true } for falling glyph rain",
    },
    // R = rough radius in world units (the camera frames ~4.2 R away unless cam.dist is given)
    kinds: {
      ship: "spaceship, model: hero | raider | shuttle; flies along path / move and banks into turns (R 2.6)",
      probe: "deep-space probe (big dish, booms, RTGs) (R 4)",
      station: "capital ship / space station with towers, turrets and a reactor core (R 45)",
      satellite: "satellite with two solar wings (R 4)",
      planet: "sphere r (8); land: true continents, ring: true, wire: true lat/long cage (R r)",
      rocks: "asteroid field: count (30), spread (40) around pos (R spread)",
      cube: "box size (3); wire: true adds edges", sphere: "ball size (2)", ring: "torus size (4)",
      chip: "CPU chip with pins and traces (R 4.5)", server: "one server rack with blinking LEDs (R 3)",
      bars: "3D bar chart: values [..], labels [..] (drawn crisp over the bars), height (8), colors [..], grow { at, dur }",
      helix: "DNA double helix; turns (3), length (12) (R 6)", atom: "nucleus + three orbits with electrons (R 6)",
      lock: "padlock; open: 0..1 or keyframes lifts the shackle (R 3)",
      text3d: "3D slab of text (Thai or English) that can turn and fly; text, font thai|mono, size (3 = world height), depth (5 layers)",
      laser: "one bolt (or n bolts, gap s) from → to (object id or [x,y,z]) starting at `at`, travel dur (0.4 s)",
      beam: "a line with travelling pulses from → to (radio link, data link); pulses (6), travel (s per pulse, 1.2)",
      explosion: "fireball + shock ring + debris + flash light at pos or target, at, size (6), dur (1.3)",
    },
    camCommon: "every preset: target (object id | [x,y,z]), dist, height, fov (55), offset [x,y,z] added to the look point, shake, lift (0–0.2, view lifted by that share of the frame height; default 0.09 keeps the subject above the subtitles); or free { from: { pos, look, fov }, to: {…}, ease, at, dur }",
    models: { ship: ["hero", "raider", "shuttle"] },
    colors: { main: "the look's palette colour (neutral grey in 3D)", amber: "fire / warm", red: "enemy / alert", cyan: "hero / data", green: "go / ok", magenta: "synth", white: "hot white" },
    palettes: { green: [57, 255, 122], amber: [255, 184, 77], cyan: [96, 220, 255], white: [228, 236, 232], magenta: [255, 92, 214] },
    ramps: { classic: " .:-=+*#%@", soft: " .:-=+*", binary: " .:01", blocks: " .░▒▓█" },
    cells: [10, 12, 15, 18],
    cams: {
      still: "fixed: pos [x,y,z], look [x,y,z]", drift: "slow drift around look (default for void/space without objects)",
      orbit: "circle the target: dist, height, angle (deg), speed (deg/s)", chase: "behind the moving target: dist, height, side",
      front: "ahead of the target looking back at it", side: "beside the target, matching its speed", top: "straight down on the target",
      flyby: "camera parked beside the target's path, turning to follow it past", dolly: "move in from dist to `to` (dist) toward the target",
      fly: "fly forward along -z through the set: speed, height, x, z (start)", rise: "start low near the target and rise above it",
    },
    events: {
      explode: "{ at, target | pos, size, dur } fireball at the target, which then disappears",
      fire: "{ at, from, to, n (3), gap (0.12), color, dur } laser bolts from one object to another (or a point)",
      glitch: "{ at, dur (0.15) } glitch bands + RGB split", flash: "{ at, color, dur (0.5) } whole-screen glyph flash",
      shake: "{ at, amp (1), dur (0.6) } camera + glyph shake", show: "{ at, target } object appears", hide: "{ at, target } object disappears",
    },
    ui: {
      stat: "{ value | from, to, dec, unit, label, src, x, y, size, at, dur } big counting number (mono) + Thai label",
      term: "{ lines: [\"$ cmd\", \"> text\"], x, y, w, at, cps } terminal panel, typed line by line",
      label: "{ text, target (object id) | x, y, dx, dy, at } callout line from a 3D object to a tag",
      bar: "{ label, value (0-1), x, y, w, at, dur } progress bar [#####-----] 62%",
      tag: "{ text, x, y, kind: main|amber|red|cyan, size, at } small framed tag",
      src: "{ text, at } source line at the bottom of the safe area",
    },
    titleModes: { ascii: "letters built out of glyphs (Thai only when big: size ≥ 10 rows of cells)", crisp: "clean glowing text drawn on top" },
    fonts: ["thai", "mono"],
    outs: { glitch: "4-frame glitch cut (default)", cut: "hard cut", dissolve: "glyphs drop out / in", flash: "white glyph flash" },
    reveals: ["random", "scan", "type"],
    shotKeys: ["dur", "set", "setOpt", "cam", "objects", "events", "title", "ui", "hud", "subs", "out", "rain", "exposure", "glitch", "palette"],
    objectKeys: ["id", "kind", "model", "pos", "path", "move", "rot", "spin", "roll", "scale", "color", "face", "bank", "at", "until",
      "r", "land", "ring", "wire", "count", "spread", "size", "values", "labels", "height", "width", "colors", "grow", "turns", "length", "open", "text", "font", "depth",
      "from", "to", "n", "gap", "dur", "pulses", "travel", "target", "seed"],
    timeKeys: ["at", "until"],
  };
  if (typeof window !== "undefined") window.AX_SCHEMA = S;
  if (typeof module !== "undefined") module.exports = S;
})();
// genhaha:7522acb5ce63
