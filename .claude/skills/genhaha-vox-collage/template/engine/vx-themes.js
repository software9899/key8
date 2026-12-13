// vx-themes.js — theme presets for vox-collage (docs/48): DATA ONLY. A theme = a palette + the paper cut + the type treatment. scene.js picks one with `theme: "<name>"`.
//   bgs     one flat background colour per beat (shot.bg = index into this list, a palette token or a hex)
//   pal     named colours any item can use as a token: a b c d (theme colours) paper ink white
//   chips   which tokens the headline word-chips cycle through (a chip whose colour equals the shot background is skipped)
//   tilt    max random tilt of paper pieces in degrees · fixedTilt: every headline chip leans by this angle (constructivist diagonal)
//   edge    "torn" (rough tear) | "zig" (pinking shears) | "straight" (scissor cut)   amp: edge roughness px   border: white torn border around pieces
//   shadow  [dx, dy, alpha] flat offset shadow under every piece (no blur — keeps fast capture)
//   mix     headline chips get random size/weight variation (ransom-note look)
//   deco    default background decoration of a shot: "rays" | "dots" | "stripes" | "none"
//   sub     subtitle keyword colour
window.VX_THEMES = {
  "american-retro": {
    label: "1950s US ad, pulp", bgs: ["#d83a2b", "#f2b43a", "#1f6a8f", "#efe3c3", "#2f3b52"],
    pal: { a: "#d83a2b", b: "#f2b43a", c: "#1f6a8f", d: "#2f9e7a", paper: "#f4ead0", ink: "#1f1b1a", white: "#fbf7ec" },
    chips: ["paper", "a", "b", "c"], tilt: 3.5, edge: "torn", amp: 4, border: true, shadow: [7, 10, 0.3], mix: false, deco: "rays", sub: "#ffd23f",
  },
  "swiss-modern": {
    label: "Swiss / International Typographic", bgs: ["#f1efe8", "#16181d", "#e63a2e", "#d6d3c9"],
    pal: { a: "#e63a2e", b: "#16181d", c: "#bdb9ad", d: "#2d5fd0", paper: "#f7f5ef", ink: "#16181d", white: "#ffffff" },
    chips: ["white", "ink", "a", "c"], tilt: 0, edge: "straight", amp: 1.4, border: false, shadow: [5, 7, 0.16], mix: false, deco: "stripes", sub: "#ff5a4a",
  },
  "punk-zine": {
    label: "90s punk DIY ransom note", bgs: ["#f4f1ea", "#121212", "#ff2e88", "#f6e600"],
    pal: { a: "#ff2e88", b: "#f6e600", c: "#2b2b2b", d: "#14b8a6", paper: "#efe9db", ink: "#111111", white: "#ffffff" },
    chips: ["white", "ink", "a", "b", "paper"], tilt: 7, edge: "zig", amp: 5, border: false, shadow: [6, 8, 0.4], mix: true, deco: "dots", sub: "#f6e600",
  },
  "soviet-constructivist": {
    label: "Russian Constructivism", bgs: ["#cf2a24", "#e9dfc6", "#161616", "#a81f1a"],
    pal: { a: "#cf2a24", b: "#161616", c: "#e9dfc6", d: "#8a7f68", paper: "#ece2c8", ink: "#161616", white: "#f5efdc" },
    chips: ["ink", "c", "a", "paper"], tilt: 2, fixedTilt: -7, edge: "straight", amp: 2, border: false, shadow: [8, 8, 0.32], mix: false, deco: "rays", sub: "#f2d24a",
  },
  "70s-groovy": {
    label: "1970s mustard, rust, avocado", bgs: ["#e3a82c", "#c4531f", "#7e8d2e", "#f0dcae", "#5a3a24"],
    pal: { a: "#c4531f", b: "#e3a82c", c: "#7e8d2e", d: "#5a3a24", paper: "#f3e3b8", ink: "#3a2416", white: "#fbf1d6" },
    chips: ["paper", "a", "b", "c", "d"], tilt: 4, edge: "torn", amp: 3.2, border: true, shadow: [6, 9, 0.28], mix: false, deco: "dots", sub: "#ffe08a",
  },
  "atomic-age": {
    label: "1950s futurism", bgs: ["#1f8f94", "#f08a2c", "#efe6cb", "#14566b"],
    pal: { a: "#f08a2c", b: "#1f8f94", c: "#14566b", d: "#e24a3a", paper: "#f2e9cf", ink: "#10303a", white: "#fbf6e6" },
    chips: ["paper", "a", "b", "c"], tilt: 3, edge: "torn", amp: 3, border: true, shadow: [7, 10, 0.28], mix: false, deco: "rays", sub: "#ffd36a",
  },
  "paper-craft-cream": {
    label: "editorial paper craft, one accent", bgs: ["#efe6d3"],
    pal: { a: "#d4552b", b: "#9b968a", c: "#c8b48a", d: "#4a4742", paper: "#f8f2e4", ink: "#2a2825", white: "#fffaf0" },
    chips: ["white", "c", "a", "b"], tilt: 2, edge: "torn", amp: 3.6, border: true, shadow: [5, 8, 0.2], mix: false, deco: "none", sub: "#e8683a",
  },
};
// genhaha:529e22854d2a
