// scene.js — the clip as DATA . The engine (vx-kit.js) cuts every paper piece, headline chip, icon and photo from this; you never touch the engine.
//   theme   "american-retro" "swiss-modern" "punk-zine" "soviet-constructivist" "70s-groovy" "atomic-age" "paper-craft-cream"   (vx-themes.js: palette + paper cut + type)
//   shots[] { id (= captions.js SHOTS id), dur (seconds, used by vx-sync for a new shot), bg (index into the theme's backgrounds | token | #hex), deco "rays|dots|stripes|none",
//             cam "push_in|pull_out|pan|pan_l|tilt|tilt_d|parallax|static|element" (+ camAmt), enter "cut|slide|slide-up", build "assemble" (pieces fly in and snap together),
//             items:[…], events:[…] }
//   items   k:"head"  { text:"กาแฟ|ไม่ได้ให้พลัง" ("|" new line, space new chip), size, chips:[tokens] }      one paper chip per word, slightly tilted
//           k:"paper" { shape rect|circle|blob|hex|burst|star|arrow|tag|socket, w, h, color, text, size, tc, edge, border }
//           k:"photo" { src:"assets/img/x.png|jpg", w, h, tape 0|1|2, dots:true|token }   REAL image (photo / GPT cut-out): torn white border + shadow + tape, colours untouched — the recommended hero
//           k:"icon"  { name (cup moon sun brain bolt clock bed battery lock key magnifier check cross question heart drop bulb star bell chart zzz molecule eye shield ban wave arrowup arrowdown), size, color, ic }
//           k:"halftone" { w,h,shape rect|circle,dir r|l|u|d|c,color,dot,gap }  k:"news" { w,h,lines }  k:"tape" { w,h }  k:"stamp" { text,size,color }
//           all: id, x, y, rot, s, layer bg|mid|fg, z, at (time), out (time), anim pop|slam|drop|slide-l|slide-r|slide-u|slide-d|flip|fade|assemble|none,
//                motion bob|sway|flutter|pulse|spin|float|none (+ amp), color token a b c d paper ink white bg | #hex
//   events  { at, do:"shake" amp dur } { at, do:"confetti" x y n spread colors power dur } { at, do:"move" id x y rot s dur } { at, do:"hide|show|pulse|wiggle|color|flash" id … }
//   time    (`at`, `out`): a number = seconds from the shot start · "@key" · "@key:word" · "@key.end" · "end" · suffix +0.3 / -0.2
// Rules of the look: 3–5 s per picture, one idea per shot, the headline in the upper half, nothing important in the subtitle lane y 1345–1560 if the clip has subtitles.
// This starter has two shots; the demo (`vox-collage new <slug>`) has seven.
window.VX_SCENE = {
  theme: "american-retro",
  shots: [
    { id: "hook", dur: 4, bg: 0, cam: "push_in", build: "assemble", items: [
      { k: "paper", shape: "burst", w: 760, h: 760, x: 540, y: 960, color: "b", rot: 8 },
      { k: "icon", name: "cup", size: 420, x: 540, y: 1000, color: "paper", ic: "a" },
      { k: "head", text: "กาแฟ|ไม่ได้ให้พลัง", size: 100, x: 540, y: 560, anim: "slam", at: 0.5 },
      { k: "stamp", text: "ความจริง", x: 800, y: 1250, rot: -8, color: "ink", anim: "pop", at: 1.4 },
    ], events: [{ at: 0.9, do: "confetti", x: 540, y: 1000, n: 36 }] },
    { id: "next", dur: 4, bg: 2, cam: "pan", items: [
      { k: "icon", name: "brain", size: 380, x: 540, y: 960, color: "paper", ic: "b", anim: "pop", at: 0.2 },
      { k: "head", text: "สมองสะสม|อะดีโนซีน", size: 100, x: 540, y: 520, anim: "pop", at: 0.6 },
    ] },
  ],
};
// genhaha:529e22854d2a
